import assert from 'node:assert/strict'
import {once} from 'node:events'
import {test} from 'node:test'
import {WebSocket} from 'ws'
import {createFriendServer} from './index.mjs'
import {Round, ShootoutRound, HZ, defaultRules, validRules} from './round.mjs'
import {Shootout} from './shootout.mjs'

const origin = 'https://example.test'
const pick = {team:2, person:0}
const create = {t:'create', ...pick}

test('60 Hz two-human simulation, buffered taps, stale input and final snapshot', () => {
  const round = new Round([pick, pick])
  assert.equal(round.frame().wait, 3000)
  assert.equal(round.start.key, 'youth')
  let frames = 0
  for (let i = 0; i < HZ * 3; i++) if (round.step(0)) frames++
  assert.equal(frames, 90)
  assert.equal(round.frame().wait, 0)
  assert.equal(round.game.time, 60)
  round.input(0, 1, 2, 0)
  round.input(1, 2, 4 | 8, 0)
  round.input(1, 3, 0, 1)
  round.input(1, 2, 1, 2)
  const live = round.step(12)
  assert.deepEqual(live.ack, [1,3])
  assert.deepEqual(live.held[1], {jump:true, kick:true})
  assert(live.events.some(e => e.type === 'jump' && e.player === 1))
  assert.equal(live.state.players[1].vx, 0)
  assert(live.state.players[0].vx > 0)
  round.step(25)
  assert.deepEqual(round.game.held[1], {jump:false, kick:false})
  for (let i = 0; i < 12; i++) round.step(520 + i * 17)
  assert.equal(round.game.players[0].vx, 0)
  const paused = round.setPaused(true)
  round.input(1, 4, 1, 900)
  round.step(1000)
  assert.deepEqual(paused, round.frame())
  round.setPaused(false)
  round.game.score = [2,1]
  round.game.time = .001
  const end = round.step(1100)
  assert.equal(end.state.phase, 'end')
  assert(end.events.some(e => e.type === 'end' && e.player === 0))
  assert.equal(round.step(1110), null)
})

async function harness(t) {
  const server = createFriendServer(origin, null)
  const clients = []
  t.after(async () => {
    clients.forEach(ws => ws.terminate())
    await new Promise(resolve => server.close(resolve))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = '127.0.0.1:' + server.address().port
  const url = 'ws://' + base + '/afc/ws'
  async function connect(perMessageDeflate=true) {
    const ws = new WebSocket(url, {origin, perMessageDeflate})
    clients.push(ws)
    const queue = []
    const readers = []
    ws.on('message', raw => {
      const msg = JSON.parse(raw)
      const reader = readers.shift()
      if (reader) reader(msg)
      else queue.push(msg)
    })
    await once(ws, 'open')
    return {
      ws, queue,
      send: message => ws.send(JSON.stringify(message)),
      async next(kind) {
        const msg = queue.shift() || await new Promise(resolve => readers.push(resolve))
        assert.equal(msg.t, kind)
        return msg
      }
    }
  }
  return {url, connect, health:'http://' + base + '/afc/health'}
}

test('HTTP health, origin, invalid selections and missing code', {timeout:5000}, async t => {
  const {url, health, connect} = await harness(t)
  assert.deepEqual(await (await fetch(health,{headers:{connection:'close'}})).json(), {ok:true})
  const rejected = new WebSocket(url, {origin:'https://other.example'})
  await assert.rejects(once(rejected, 'open'), /403/)
  const client = await connect()
  client.send({...create, person:9999})
  await client.next('error')
  const absent = await connect()
  absent.send({t:'join', ...pick, code:'ABCDEFGH'})
  await absent.next('error')
})

test('peers with and without compression see identical snapshots and heartbeat replies', {timeout:5000}, async t => {
  const {connect}=await harness(t)
  const host=await connect(), guest=await connect(false)
  assert.equal(host.ws.extensions,'permessage-deflate')
  assert.equal(guest.ws.extensions,'')
  host.send(create)
  const {code}=await host.next('room')
  guest.send({...pick,t:'join',code})
  for(const peer of [host,guest])await peer.next('room')
  host.send({t:'ready',ready:true})
  for(const peer of [host,guest])await peer.next('room')
  guest.send({t:'ready',ready:true})
  for(const peer of [host,guest])await peer.next('start')
  for(let i=0;i<4;i++)assert.deepEqual(await host.next('frame'),await guest.next('frame'))
  host.send({t:'pause'})
  while(!(await host.next('frame')).paused){}
  while(!(await guest.next('frame')).paused){}
  for(const peer of [host,guest]){
    peer.send({t:'ping',n:123})
    assert.deepEqual(await peer.next('pong'),{t:'pong',n:123})
  }
})

test('private room, synchronized game, pause, end, explicit rematch and leave', {timeout:8000}, async t => {
  const {connect} = await harness(t)
  const host = await connect(), guest = await connect()
  host.send(create)
  const room = await host.next('room')
  assert.match(room.code, /^[A-HJ-NP-Z2-9]{8}$/)
  assert.equal(room.side, 0)
  assert.equal(room.players[1], null)
  host.send({t:'ping', n:101})
  assert.deepEqual(await host.next('pong'), {t:'pong', n:101})
  host.send({t:'ready', ready:true})
  assert.equal((await host.next('room')).players[0].ready, true)
  const join = {t:'join', ...pick, code:room.code.toLowerCase()}
  guest.send(join)
  assert.equal((await guest.next('room')).side, 1)
  await host.next('room')
  const extra = await connect()
  extra.send(join)
  await extra.next('error')
  guest.send({t:'edit', team:17, person:10})
  const updated = await guest.next('room')
  assert.equal(updated.players[1].person, 10)
  assert.deepEqual((await host.next('room')).players, updated.players)
  guest.send({t:'ready', ready:true})
  assert.deepEqual(await host.next('start'), await guest.next('start'))
  assert.deepEqual(await host.next('frame'), await guest.next('frame'))
  host.send({t:'pause'})
  let paused
  do {
    paused = await guest.next('frame')
    assert.deepEqual(paused, await host.next('frame'))
  } while (!paused.paused)
  // Advance only this test's round to a live last tick after resuming.
  const original = Round.prototype.step
  t.after(() => { Round.prototype.step = original })
  Round.prototype.step = function(now) {
    this.countdown = 0
    this.game.time = .001
    this.game.score = [1,0]
    return original.call(this, now)
  }
  guest.send({t:'resume'})
  assert.equal((await guest.next('frame')).paused, false)
  await host.next('frame')
  const result = await guest.next('frame')
  assert.deepEqual(result, await host.next('frame'))
  assert.equal(result.state.phase, 'end')
  Round.prototype.step = original
  guest.send({t:'lobby'})
  assert((await guest.next('room')).players.every(p => !p.ready))
  guest.send({t:'ready', ready:true})
  await guest.next('room')
  host.send({t:'ping', n:123})
  assert.equal((await host.next('pong')).n, 123)
  host.send({t:'lobby'})
  assert.equal((await guest.next('room')).players[0].ready, false)
  await host.next('room')
  host.send({t:'ready', ready:true})
  await host.next('start')
  await guest.next('start')
  assert.deepEqual((await guest.next('frame')).state.score, [0,0])
  host.ws.close()
  while (guest.queue[0]?.t === 'frame') guest.queue.shift()
  await guest.next('left')
})

const guests=[pick,{team:7,person:1}]
const configured={...create,rulesVersion:1}

for(const [size,oldSize,roster,ground] of [
  [22,undefined,[20,21],'academy'],
  [26,22,[24,25],'cafe'],
  [27,26,[26,19],'academy'],
  [31,27,[29,30],'spirits'],
  [42,31,[41,38],'miku']
]){
  test('roster '+size+' reaches both players and rejects older clients',{timeout:5000},async t=>{
    const {connect}=await harness(t)
    const host=await connect(),guest=await connect(),old=await connect()
    const first=size===42?31:size===31?27:size===22?18:22
    host.send({...configured,rosterSize:size,person:first})
    const {code}=await host.next('room')
    old.send({...configured,t:'join',code,rosterSize:oldSize})
    assert.match((await old.next('error')).message,/名单版本不同/)
    guest.send({...configured,t:'join',code,team:7,rosterSize:size,person:first+1})
    for(const client of [host,guest])assert.deepEqual((await client.next('room')).players.map(p=>p.person),[first,first+1])
    host.send({t:'edit',team:2,person:roster[0]})
    for(const client of [host,guest])await client.next('room')
    guest.send({t:'edit',team:7,person:roster[1]})
    for(const client of [host,guest])assert.deepEqual((await client.next('room')).players.map(p=>p.person),roster)
    host.send({t:'ready',revision:2,ready:true})
    for(const client of [host,guest])await client.next('room')
    guest.send({t:'ready',revision:2,ready:true})
    for(const client of [host,guest]){
      assert.equal((await client.next('start')).key,ground)
      assert.deepEqual((await client.next('frame')).state.roster,roster)
    }
  })
}

test('shootout-only round goes straight to kicks, ends once and needs no match clock',()=>{
  const round=new ShootoutRound(guests,{...defaultRules,venue:'guest'},7,0)
  assert.equal(round.start.mode,'shootout')
  assert.equal(round.start.wait,0)
  assert.equal(round.start.key,'album')
  assert.equal(round.game,undefined)
  const pk=round.shootout
  let packet=pk.packet(0)
  for(let turn=0;turn<6;turn++){
    assert.equal(packet.t,'penalty')
    assert.equal(packet.phase,'pick')
    assert.equal(packet.turn,turn)
    const now=turn*1600
    const hidden=pk.pick(0,{matchId:7,turn,dir:1},now)
    assert.equal(hidden.result,null)
    const reveal=pk.pick(1,{matchId:7,turn,dir:turn%2?1:0},now)
    assert.equal(reveal.result.shooter,turn%2)
    packet=round.step(now+1600)
  }
  assert.deepEqual(packet,{t:'penaltyEnd',matchId:7,pens:[3,0],shots:[1,0,1,0,1,0],winner:0})
  assert(round.done)
  assert.equal(round.step(12000),null)
})

test('shootout invite keeps mode, room revision and private picks without a match frame', {timeout:5000}, async t=>{
  const {connect}=await harness(t)
  const host=await connect(),outdated=await connect(),guest=await connect()
  host.send({...configured,mode:'shootout',supportsShootout:true})
  const {mode,code}=await host.next('room')
  assert.equal(mode,'shootout')
  const join={...guests[1],rulesVersion:1,t:'join',code}
  outdated.send(join)
  assert.match((await outdated.next('error')).message,/新版/)
  guest.send({...join,supportsShootout:true})
  for(const peer of [host,guest])assert.equal((await peer.next('room')).mode,'shootout')
  host.send({t:'rules',rules:{...defaultRules,venue:'neutral',ground:'sao',penalties:false}})
  for(const peer of [host,guest]){
    const view=await peer.next('room')
    assert.equal(view.mode,'shootout')
    assert.deepEqual(view.rules,{venue:'neutral',ground:'sao',extraTime:false,penalties:true})
  }
  host.send({t:'ready',revision:1,ready:true})
  for(const peer of [host,guest])await peer.next('room')
  guest.send({t:'ready',revision:1,ready:true})
  for(const peer of [host,guest]){
    const start=await peer.next('start')
    assert.equal(start.mode,'shootout')
    assert.equal(start.key,'sao')
    assert.equal((await peer.next('penalty')).turn,0)
  }
  host.send({t:'input',n:1,mask:8})
  host.send({t:'penalty',matchId:1,turn:0,dir:-1})
  const first=await host.next('penalty')
  assert.deepEqual(first,await guest.next('penalty'))
  assert.deepEqual(first.locked,[true,false])
  assert.equal(first.result,null)
  guest.send({t:'penalty',matchId:1,turn:0,dir:1})
  for(const peer of [host,guest])assert.deepEqual((await peer.next('penalty')).pens,[1,0])
  guest.ws.close()
  await host.next('left')
})

test('host selects home advantage by seat, neutral picks map and rejects invalid options',()=>{
  const match=rules=>new Round(guests,{...defaultRules,...rules})
  for(const bad of [null,{}, {...defaultRules,venue:'away'}, {...defaultRules,ground:'__proto__'}, {...defaultRules,extraTime:1}]){
    assert.equal(validRules(bad),false)
  }
  assert(validRules(defaultRules))
  assert.equal(match({}).start.key,'youth')
  const away=match({venue:'guest'})
  assert.equal(away.start.key,'album')
  assert.equal(away.start.climate,'snow')
  assert.deepEqual(away.levels.map(t=>t.isHome),[false,true])
  const mirror=new Round([pick,pick],defaultRules)
  assert(mirror.levels[0].homeGain>0)
  assert.equal(mirror.levels[1].homeGain,0)
  const neutral=match({venue:'neutral',ground:'sao'})
  assert.equal(neutral.start.key,'sao')
  assert(neutral.levels.every(t=>!t.isHome&&t.homeGain===0))
  const old=new Round(guests,null)
  assert.equal(old.game.allowDraw,false)
  assert(old.levels.every(t=>!t.isHome))
})

test('only the host may update rules and stale ready clicks cannot start the room', {timeout:5000},async t=>{
  const {connect}=await harness(t)
  const host=await connect(),guest=await connect()
  host.send(configured)
  const first=await host.next('room')
  assert.deepEqual(first.rules,defaultRules)
  guest.send({...guests[1],t:'join',rulesVersion:1,code:first.code})
  await guest.next('room');await host.next('room')
  const settings={...defaultRules,venue:'neutral',ground:'gate',extraTime:false}
  guest.send({t:'rules',rules:settings})
  host.send({t:'rules',rules:{...settings,venue:'unknown'}})
  guest.send({t:'ready',revision:0,ready:true})
  for(const client of [host,guest]){
    const view=await client.next('room')
    assert(view.players[1].ready)
    assert.deepEqual(view.rules,defaultRules)
  }
  host.send({t:'rules',rules:settings})
  for(const client of [host,guest]){
    const view=await client.next('room')
    assert.deepEqual(view.rules,settings)
    assert.equal(view.revision,1)
    assert(view.players.every(p=>!p.ready))
  }
  guest.send({t:'ready',revision:0,ready:true})
  for(const client of [host,guest])assert(!(await client.next('room')).players[1].ready)
  host.send({t:'ready',revision:1,ready:true})
  for(const client of [host,guest])assert((await client.next('room')).players[0].ready)
  guest.send({t:'edit',team:40,person:3})
  for(const client of [host,guest])assert(!(await client.next('room')).players[0].ready)
  host.send({t:'ready',revision:2,ready:true})
  for(const client of [host,guest])await client.next('room')
  guest.send({t:'ready',revision:2,ready:true})
  for(const client of [host,guest]){
    const start=await client.next('start')
    assert.equal(start.key,'gate')
    assert.deepEqual(start.rules,settings)
    assert.equal((await client.next('frame')).period,0)
  }
})

function whistle(round,score){
  round.countdown=0
  round.game.time=.001
  round.game.score=score
  return round.step(100)
}

test('regulation and both halves obey independent switches without golden goals',()=>{
  for(const extraTime of [true,false])for(const penalties of [true,false]){
    const rules={...defaultRules,extraTime,penalties}
    const decisive=new Round(guests,rules)
    assert.equal(whistle(decisive,[1,3]).events.at(-1).player,1)
    assert(decisive.done)
    const match=new Round(guests,rules)
    let msg=whistle(match,[2,2])
    if(extraTime){
      assert.equal(msg.period,1)
      assert.equal(msg.state.time,10)
      assert.equal(msg.wait,2000)
      assert.deepEqual(msg.state.score,[2,2])
      msg=whistle(match,[3,2])
      assert.equal(msg.period,2)
      assert.equal(msg.state.time,10)
      assert.deepEqual(msg.state.score,[3,2])
      msg=whistle(match,[3,3])
      const win=new Round(guests,rules)
      whistle(win,[0,0]);whistle(win,[1,0])
      assert.equal(whistle(win,[1,0]).events.at(-1).player,0)
      assert(win.done)
    }
    if(penalties){
      assert.equal(msg.phase,'pick')
      assert(!match.done)
      assert.deepEqual(msg.score,extraTime?[3,3]:[2,2])
    }else{
      assert.equal(msg.state.phase,'end')
      assert.equal(msg.events.at(-1).player,null)
      assert(match.done)
    }
  }
})

test('shootout hides choices, rejects duplicates and settles a 3-0 early win once',()=>{
  const match=new Round(guests,{...defaultRules,extraTime:false},53)
  let packet=whistle(match,[1,1])
  let now=100
  for(let turn=0;turn<6;turn++){
    assert.equal(packet.turn,turn)
    const p=match.shootout
    const choice={turn,matchId:53,dir:0}
    assert.equal(p.pick(0,{...choice,matchId:52},now),null)
    assert.equal(p.pick(0,{...choice,dir:2},now),null)
    assert.equal(p.pick(0,{...choice,turn:turn-1},now),null)
    const lock=p.pick(0,choice,now)
    assert.deepEqual(lock.locked,[true,false])
    assert.equal(lock.result,null)
    assert(!('picks' in lock))
    assert.equal(p.pick(0,{...choice,dir:1},now),null)
    const reveal=p.pick(1,{...choice,dir:turn%2?0:1},now)
    assert.equal(reveal.result.goal,turn%2===0)
    assert.equal(reveal.phase,'reveal')
    assert.equal(match.step(now+1599),null)
    now+=1600
    packet=match.step(now)
  }
  assert(match.done)
  assert.deepEqual(packet.state.score,[1,1])
  assert.deepEqual(packet.pens,[3,0])
  assert.equal(packet.events[0].player,0)
  assert.equal(match.step(now+5),null)
})

test('sudden death requires equal attempts, timeout preserves existing picks',()=>{
  const pk=new Shootout(0,[0,0],8)
  for(let turn=0;turn<12;turn++){
    const now=turn*1600
    pk.pick(0,{turn,matchId:8,dir:-1},now)
    pk.pick(1,{turn,matchId:8,dir:turn===11?0:-1},now)
    assert.equal(pk.finished,false)
    pk.step(now+1600)
    assert.equal(pk.finished,turn===11)
  }
  assert.deepEqual(pk.pens,[0,1])
  const next=new Shootout(0,[1,1],1)
  next.pick(0,{turn:0,matchId:1,dir:0},1000)
  assert.equal(next.step(14999).phase,'pick')
  assert.equal(next.pick(1,{turn:0,matchId:1,dir:0},15000),null)
  assert.equal(next.step(15000).result.shot,0)
  assert.equal(next.step(16600).turn,1)
})
