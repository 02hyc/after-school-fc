import assert from 'node:assert/strict'
import {once} from 'node:events'
import {test} from 'node:test'
import {setTimeout as wait} from 'node:timers/promises'
import {WebSocket} from 'ws'
import {createFriendServer} from './index.mjs'
import {Round, ShootoutRound} from './round.mjs'

const origin='https://example.test'
const options={timeout:7000}
const picks=[{team:2,person:0},{team:7,person:1}]
const request={recover:1,rulesVersion:1,supportsShootout:true,rosterSize:31}

// Use a fresh loopback listener for each case. Keep messages in wire order.
// Report packet types on failure without printing seat credentials.
async function pair(t,{mode='match',graceMs=3000}={}){
  const server=createFriendServer(origin,null,{graceMs})
  const sockets=[]
  t.after(async()=>{
    for(const ws of sockets)ws.terminate()
    await new Promise(done=>server.close(done))
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  async function connect(){
    const url='ws://127.0.0.1:'+server.address().port+'/afc/ws'
    const ws=new WebSocket(url,{origin,perMessageDeflate:sockets.length%2===0})
    sockets.push(ws)
    const queue=[]
    ws.on('message',raw=>queue.push(JSON.parse(raw)))
    ws.on('close',()=>queue.push({t:'closed'}))
    await once(ws,'open')
    async function next(kind,skip=[]){
      for(;;){
        if(!queue.length)await new Promise(resolve=>{
          const ready=()=>{ws.off('message',ready);ws.off('close',ready);resolve()}
          ws.once('message',ready)
          ws.once('close',ready)
        })
        const packet=queue.shift()
        if(skip.includes(packet.t))continue
        assert.equal(packet.t,kind)
        return packet
      }
    }
    const send=data=>ws.send(JSON.stringify(data))
    const ping=async()=>{
      send({t:'ping',n:42})
      assert.equal((await next('pong')).n,42)
    }
    return {send,next,ping,drop:()=>ws.terminate(),closed:()=>next('closed',['frame','penalty','error'])}
  }
  const host=await connect(),guest=await connect()
  host.send({...request,t:'create',...picks[0],mode})
  const initial=await host.next('room')
  const {code}=initial
  const join={...request,t:'join',...picks[1],code}
  guest.send(join)
  const seats=await Promise.all([host.next('room'),guest.next('room')])
  for(const [side,seat] of seats.entries()){
    assert.equal(seat.side,side)
    assert(typeof seat.token==='string'&&seat.token.length>0)
    assert(!JSON.stringify(seat).includes(seats[1-side].token))
  }
  async function start(){
    const ready={t:'ready',ready:true,revision:seats[0].revision}
    host.send(ready)
    await Promise.all([host.next('room'),guest.next('room')])
    guest.send(ready)
    const first=await host.next('start')
    assert.deepEqual(await guest.next('start'),first)
    assert(!seats.some(seat=>JSON.stringify(first).includes(seat.token)))
    const kind=mode==='shootout'?'penalty':'frame'
    const state=await host.next(kind)
    assert.deepEqual(await guest.next(kind),state)
    return first
  }
  function ticket(side){
    return {t:'rejoin',code,token:seats[side].token}
  }
  async function restore(side){
    const replacement=await connect()
    replacement.send(ticket(side))
    const status=await replacement.next('restored')
    assert(!JSON.stringify(status).includes(seats[1-side].token))
    return replacement
  }
  return {host,guest,connect,start,restore,ticket,join,seats}
}

async function disconnected(other,side){
  const msg=await other.next('waiting',['frame','penalty'])
  assert.equal(msg.side,side)
  assert(msg.remaining>0)
}

async function backInGame(peer,start,kind='frame'){
  await peer.next('connected',['waiting'])
  const again=await peer.next('start')
  assert.equal(again.matchId,start.matchId)
  assert.deepEqual(again.players,start.players)
  assert.equal(again.key,start.key)
  return peer.next(kind)
}

test('an unexpected drop freezes live play, keeps the score and resumes the same match',options,async t=>{
  // Seed a real in-progress score without waiting for random goals.
  const original=Round.prototype.step
  let match
  t.after(()=>{Round.prototype.step=original})
  Round.prototype.step=function(now){
    if(!match){
      match=this
      this.countdown=0
      this.game.score=[4,3]
      this.game.time=29
    }
    return original.call(this,now)
  }
  const {host,guest,start,restore}=await pair(t)
  const initial=await start()
  guest.send({t:'input',n:17,mask:1})
  while((await host.next('frame')).ack[1]!==17){}
  guest.drop()
  await disconnected(host,1)
  const tick=match.tick,time=match.game.time
  await wait(130)
  assert.equal(match.tick,tick)
  assert.equal(match.game.time,time)
  const replacement=await restore(1)
  const frame=await backInGame(replacement,initial)
  assert.deepEqual(frame.state.score,[4,3])
  assert.equal(frame.state.time,time)
  assert.equal(frame.tick,tick)
  assert(!frame.paused)
  await host.next('connected',['waiting'])
  const other=await host.next('frame',['start'])
  assert.equal(other.tick,frame.tick)
  assert.deepEqual(other.state,frame.state)
  const later=await replacement.next('frame')
  assert(later.tick>tick&&later.state.time<time)
})

test('a burst of queued inputs and repeated focus changes keep the room open',options,async t=>{
  const {host,guest,start}=await pair(t)
  await start()
  for(let n=1;n<=200;n++)guest.send({t:'input',n,mask:n%2})
  for(let i=0;i<15;i++)guest.send({t:'pause'})
  guest.send({t:'ping',n:57})
  let pause
  do{pause=await guest.next('frame')}while(!pause.paused)
  assert.equal((await guest.next('pong')).n,57)
  guest.send({t:'leave'})
  await host.next('left',['frame'])
})

test('a pre-existing manual pause survives a host reconnect',options,async t=>{
  const {host,guest,start,restore}=await pair(t)
  const initial=await start()
  host.send({t:'pause'})
  let pause
  do{pause=await guest.next('frame')}while(!pause.paused)
  host.drop()
  await disconnected(guest,0)
  const replacement=await restore(0)
  const resumed=await backInGame(replacement,initial)
  assert(resumed.paused)
  assert.equal(resumed.tick,pause.tick)
  assert.equal(resumed.wait,pause.wait)
  await replacement.ping()
  replacement.send({t:'resume'})
  assert.equal((await replacement.next('frame')).paused,false)
})

test('late high-sequence inputs cannot overrule fresh controls after a connection swap',options,async t=>{
  const original=Round.prototype.step
  t.after(()=>{Round.prototype.step=original})
  Round.prototype.step=function(now){
    this.countdown=0
    return original.call(this,now)
  }
  const {host,start,restore}=await pair(t)
  const initial=await start()
  host.send({t:'input',n:119,mask:0})
  while((await host.next('frame')).ack[0]!==119){}
  let epoch=initial.epoch
  for(let i=0;i<2;i++){
    // The guest has replaced its transport, but the host may still send a
    // command before receiving the new start. This is the old right arrow.
    await restore(1)
    host.send({t:'input',n:120,mask:2,epoch})
    await host.next('connected',['frame'])
    const next=await host.next('start')
    assert.equal(next.matchId,initial.matchId)
    assert(next.epoch>(epoch??0))
    epoch=next.epoch
    assert.equal((await host.next('frame')).ack[0],0)
    host.send({t:'input',n:1,mask:1,epoch})
    let frame
    do{frame=await host.next('frame')}while(frame.ack[0]===0)
    assert.equal(frame.ack[0],1)
    assert(frame.state.players[0].vx<0)
  }
})

test('both seats can return after a simultaneous outage, without starting early',options,async t=>{
  const {host,guest,start,restore}=await pair(t)
  const initial=await start()
  host.drop()
  await disconnected(guest,0)
  guest.drop()
  await guest.closed()
  const one=await restore(0)
  await disconnected(one,1)
  const two=await restore(1)
  const frames=await Promise.all([backInGame(one,initial),backInGame(two,initial)])
  assert.deepEqual(frames[0],frames[1])
  assert(!frames[0].paused)
})

test('room code and invalid ticket cannot take a reserved guest seat',options,async t=>{
  const {host,guest,restore,connect,ticket,join,seats}=await pair(t)
  guest.drop()
  await disconnected(host,1)
  for(const msg of [join,{...ticket(1),token:'invalid-ticket'}]){
    const stranger=await connect()
    stranger.send(msg)
    const failure=await stranger.next('error')
    assert(!seats.some(s=>JSON.stringify(failure).includes(s.token)))
  }
  const replacement=await restore(1)
  await replacement.next('connected',['waiting'])
  const room=await replacement.next('room')
  assert.equal(room.side,1)
  assert.deepEqual(room.players,seats[1].players)
  assert.equal(room.revision,seats[1].revision)
  assert.deepEqual(room.rules,seats[1].rules)
})

test('an old socket closing after replacement cannot evict the new occupant',options,async t=>{
  const {host,guest,restore}=await pair(t)
  const next=await restore(1)
  await guest.closed()
  await next.next('connected',['waiting'])
  await next.next('room')
  next.send({t:'edit',team:5,person:23})
  const changed=await next.next('room')
  assert.equal(changed.players[1].person,23)
  let view
  do{view=await host.next('room',['waiting','connected'])}while(view.revision<changed.revision)
  assert.deepEqual(view.players,changed.players)
  await next.ping()
})

test('an explicit leave closes the room immediately, without a reconnect prompt',options,async t=>{
  const {host,guest,start,connect,ticket}=await pair(t)
  await start()
  guest.send({t:'leave'})
  await host.next('left',['frame'])
  const stale=await connect()
  stale.send(ticket(1))
  await stale.next('error')
})

test('expiration reports a reconnect timeout and rejects the old ticket',options,async t=>{
  const {host,guest,connect,ticket}=await pair(t,{graceMs:150})
  guest.drop()
  await disconnected(host,1)
  assert.match((await host.next('error',['waiting'])).message,/重连超时/)
  const late=await connect()
  late.send(ticket(1))
  await late.next('error')
})

test('shootout retains the hidden locked choice, remaining time, and exactly one goal',options,async t=>{
  const {host,guest,start,restore}=await pair(t,{mode:'shootout'})
  const initial=await start()
  const shot={t:'penalty',turn:0,matchId:initial.matchId,dir:1}
  host.send(shot)
  const locked=await guest.next('penalty')
  assert.deepEqual(locked.locked,[true,false])
  const before=performance.now()
  host.drop()
  await disconnected(guest,0)
  const frozenAt=performance.now()
  await wait(350)
  const frozenFor=performance.now()-frozenAt
  const next=await restore(0)
  const state=await backInGame(next,initial,'penalty')
  await guest.next('connected',['waiting'])
  const other=await guest.next('penalty',['start'])
  for(const view of [locked,state,other]){
    assert.deepEqual(view.locked,[true,false])
    assert.equal(view.turn,0)
    assert.equal(view.result,null)
    for(const key of ['picks','dir','shot','dive'])assert(!Object.hasOwn(view,key))
  }
  assert(state.remaining<=locked.remaining+5)
  assert(locked.remaining-state.remaining<performance.now()-before-frozenFor+100)
  next.send({...shot,dir:-1})
  guest.send({...shot,dir:-1})
  const reveal=await next.next('penalty')
  assert.deepEqual(reveal.result,{shooter:0,shot:1,dive:-1,goal:true})
  assert.deepEqual(reveal.pens,[1,0])
  assert.deepEqual(reveal.shots,[1])
})

// Skip only the elapsed game time. The actual final packet, room transition
// and all subsequent reconnections run through the public WebSocket protocol.
async function finishedRoom(t,mode){
  const proto=mode==='shootout'?ShootoutRound.prototype:Round.prototype
  const step=proto.step
  t.after(()=>{proto.step=step})
  proto.step=function(now){
    proto.step=step
    if(this.shootout){
      Object.assign(this.shootout,{
        shots:[1,0,1,0,1,0],pens:[3,0],result:{shooter:1,shot:0,dive:0,goal:false},until:now
      })
    }else{
      this.countdown=0
      this.game.score=[3,1]
      this.game.time=.001
    }
    return step.call(this,now)
  }
  const room=await pair(t,{mode})
  const initial=await room.start()
  const kind=mode==='shootout'?'penaltyEnd':'frame'
  const result=await room.host.next(kind)
  assert.deepEqual(await room.guest.next(kind),result)
  if(mode==='shootout')assert.deepEqual(result.pens,[3,0])
  else assert.equal(result.state.phase,'end')
  return {...room,initial,result,kind}
}

for(const mode of ['match','shootout']){
  test(mode+' results are restored only to the returning player',options,async t=>{
    const {host,guest,initial,restore,result,kind}=await finishedRoom(t,mode)
    guest.drop()
    await disconnected(host,1)
    const next=await restore(1)
    assert.deepEqual(await backInGame(next,initial,kind),result)
    await host.next('connected')
    // The host has already seen the result. No duplicate end or new match.
    await host.ping()
  })
}

test('one player can be back in the lobby while the other recovers the result',options,async t=>{
  const {host,guest,initial,result,restore}=await finishedRoom(t,'match')
  host.send({t:'lobby'})
  const lobby=await host.next('room')
  const ready={t:'ready',ready:true,revision:lobby.revision}
  host.send(ready)
  assert((await host.next('room')).players[0].ready)
  guest.drop()
  await disconnected(host,1)
  const nextGuest=await restore(1)
  assert.deepEqual(await backInGame(nextGuest,initial),result)
  await host.next('connected')
  assert((await host.next('room')).players[0].ready)
  // Now detach the lobby player. The player still reading the result must
  // not be pulled into the lobby or shown another copy of the result.
  host.drop()
  await disconnected(nextGuest,0)
  const nextHost=await restore(0)
  await nextHost.next('connected')
  assert((await nextHost.next('room')).players[0].ready)
  await nextGuest.next('connected')
  await nextGuest.ping()
  nextGuest.send({t:'lobby'})
  for(const peer of [nextHost,nextGuest]){
    const view=await peer.next('room')
    assert.deepEqual(view.players.map(p=>p.ready),[true,false])
  }
  nextGuest.send(ready)
  for(const peer of [nextHost,nextGuest]){
    assert.equal((await peer.next('start')).matchId,initial.matchId+1)
    assert.deepEqual((await peer.next('frame')).state.score,[0,0])
  }
})
