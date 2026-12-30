import {Match} from './match.js?v=spirits31'
import {friendTeams} from './friend-rules.js?v=spirits31'

// The public builds always use the same TLS endpoint. Only local development
// connects to a loopback server; invite URLs cannot change the endpoint.
const endpoint=['localhost','127.0.0.1'].includes(location.hostname)
  ? 'ws://127.0.0.1:18690/afc/ws' : 'wss://111.229.226.15/afc/ws'
const controls=mask=>({left:!!(mask&1),right:!!(mask&2),jump:!!(mask&4),kick:!!(mask&8)})
const encode=k=>Number(k.left)+2*Number(k.right)+4*Number(k.jump)+8*Number(k.kick)
export const inviteCode=()=>location.hash.match(/^#room=([A-HJ-NP-Z2-9]{8})$/i)?.[1].toUpperCase()

export function makeLink(onPacket,onLost){
  let socket,heartbeat,deadline
  function close(){
    clearInterval(heartbeat);clearTimeout(deadline)
    const old=socket
    socket=null
    old?.close()
  }
  function fail(message){close();onLost(message)}
  function send(data){
    if(socket?.readyState!==WebSocket.OPEN)return
    if(socket.bufferedAmount>65536)return fail('网络拥堵，请重新连接。')
    socket.send(JSON.stringify(data))
  }
  function connect(request){
    close()
    let ws
    try{ws=socket=new WebSocket(endpoint)}
    catch{return fail('当前网络无法连接，请稍后重试。')}
    let seen=performance.now()
    deadline=setTimeout(()=>fail('连接超时，请检查网络。'),10000)
    const ping=()=>send({t:'ping',n:performance.now()})
    ws.onopen=()=>{
      if(socket!==ws)return
      send(request);ping()
      heartbeat=setInterval(()=>{
        if(performance.now()-seen>11000)return fail('网络连接中断，房间已关闭。')
        ping()
      },2000)
    }
    ws.onmessage=({data})=>{
      if(socket!==ws)return
      seen=performance.now()
      try{
        const msg=JSON.parse(data)
        if(msg.t==='room')clearTimeout(deadline)
        if(msg.t==='left')return fail('好友已离开，房间已关闭。')
        if(msg.t==='error')return fail(msg.message)
        onPacket(msg)
      }catch(err){
        console.error(err)
        fail('本局同步失败，请重新创建房间。')
      }
    }
    ws.onclose=()=>{if(socket===ws)fail('与服务器的连接已断开。')}
  }
  return {connect,send,close}
}

// Snapshots are generated on a 60 Hz server clock, usually every other tick.
// The browser can deliver several in a single task. Advance in server time,
// never in the (uneven) time between message callbacks.
const TICK=1000/60
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
const mix=(a,b,t)=>a+(b-a)*t

function motionClock(){
  let offset,late=0,cursor,lastFrame,lastArrival
  const samples=[]
  function clear(){
    samples.length=0
    offset=cursor=lastFrame=lastArrival=undefined
    late=0
  }
  function add(t,now,player,ball){
    if(lastArrival!=null&&now-lastArrival>240)clear()
    const lag=now-t
    // Estimate the low-delay path. Let it drift up gradually, so delayed
    // packets don't push the playhead backwards or reset our prediction.
    offset=offset==null?lag:Math.min(lag,offset+(now-lastArrival)*.015)
    lastArrival=now
    late=mix(late,Math.min(65,lag-offset),.12)
    samples.push({t,player,ball})
    if(samples.length>9)samples.shift()
    return t+offset
  }
  function render(now,player,ball){
    const newest=samples.at(-1)
    if(!newest)return
    const dt=now-lastFrame
    const target=now-offset-clamp(6+late*1.15,6,34)
    if(cursor==null||dt>180||target-cursor>180){
      cursor=target
    }else{
      // Slightly change playback speed instead of pausing to refill a buffer.
      const error=target-(cursor+dt)
      cursor+=Math.max(0,dt+clamp(error*.09,-dt*.09,dt*.14))
    }
    lastFrame=now
    cursor=Math.min(cursor,newest.t+58)
    while(samples.length>1&&samples[1].t<=cursor)samples.shift()
    const [a,b]=samples
    if(b){
      const f=clamp((cursor-a.t)/(b.t-a.t),0,1)
      player.x=mix(a.player.x,b.player.x,f)
      player.y=mix(a.player.y,b.player.y,f)
      player.kick=mix(a.player.kick,b.player.kick,f)
      ball.x=mix(a.ball.x,b.ball.x,f)
      ball.y=mix(a.ball.y,b.ball.y,f)
      ball.angle=mix(a.ball.angle,b.ball.angle,f)
    }else{
      // Bridge a late frame for at most a few ticks. Only the server can
      // change possession, trigger a pickup, bounce the ball or award a goal.
      const seconds=Math.max(0,cursor-a.t)/1000
      player.x=clamp(a.player.x+a.player.vx*seconds,33,927)
      player.y=Math.min(445,a.player.y+a.player.vy*seconds+790*seconds*seconds)
      ball.x=clamp(a.ball.x+a.ball.vx*seconds,0,960)
      ball.y=clamp(a.ball.y+a.ball.vy*seconds+630*seconds*seconds,19,426)
      ball.angle=a.ball.angle+a.ball.spin*seconds
    }
  }
  return {clear,add,render}
}

// Local controls are predicted immediately. Never let a predicted goal,
// pickup, sound or match result overwrite an authoritative one.
export function makePlayback(start,side,send){
  const levels=friendTeams(start.players,start.rules,start.climate)
  const clock=motionClock()
  let mask=-1,n=0,sent=0,ackMask=0,queue=[],model,view,received,played,local
  let pending,previous,lead,wasPaused=false
  // Local only. Compute diagnostics on pause without touching the HUD per paint.
  const paints=[],arrivals=[]
  function stats(){
    const cutoff=performance.now()-5000
    const frames=paints.filter(t=>t>=cutoff)
    const duration=frames.at(-1)-frames[0]
    const fps=duration>=500?Math.round((frames.length-1)*1000/duration):null
    let gap=0
    for(let j=1;j<arrivals.length;j++){
      if(arrivals[j]>=cutoff)gap=Math.max(gap,arrivals[j]-arrivals[j-1])
    }
    return {fps,gap:Math.round(gap)}
  }
  function input(keys){
    const next=encode(keys),now=performance.now()
    if(mask===next&&now-sent<100)return
    mask=next;sent=now
    const packet={t:'input',n:++n,mask}
    queue.push({n,mask,at:now})
    if(queue.length>120)queue.shift()
    send(packet)
  }
  function predict(dt,bits){
    const k=controls(bits)
    model.step(dt,side===0?k:{},side===1?k:{})
  }
  function sync(packet,rtt){
    const {state,ack,paused,wait}=packet
    const now=performance.now()
    if(wasPaused&&!paused)paints.length=arrivals.length=0
    wasPaused=paused
    if(!paused&&!wait){
      arrivals.push(now)
      if(arrivals.length>640)arrivals.splice(0,320)
    }
    while(queue.length&&queue[0].n<=ack[side])ackMask=queue.shift().mask
    view=Match.restore(state).setTeams(levels)
    view.events=packet.events
    if(paused||wait||state.phase!=='play'){
      queue=[];mask=-1;ackMask=0
      model=pending=previous=null
      clock.clear()
      return view
    }
    const delay=clamp(rtt||0,0,100)
    // Keep the real ping for the HUD. Slew only the prediction horizon.
    lead=lead==null?delay:lead+clamp(delay-lead,-2,2)
    if(now-received>240||packet.events.some(e=>e.type==='serve'))previous=null
    received=now
    const at=clock.add(packet.tick*TICK,now,state.players[1-side],state.ball)
    // Defer the second simulation until paint. A burst only needs one replay.
    pending={state,held:packet.held,at:at-lead}
    return view
  }
  function replay(now){
    const {state,held}=pending
    model=Match.restore(state).setTeams(levels)
    model.held=held
    local=model.players[side]
    local.shotBuffer=state.players[side].shotBuffer
    local.jumpBuffer=state.players[side].jumpBuffer
    let at=clamp(pending.at,now-140,now),bits=ackMask
    for(const event of queue){
      // Give a fresh press one physics substep even if it arrived just before paint.
      const when=Math.max(at,Math.min(event.at,now-TICK/3))
      if(when>at)predict((when-at)/1000,bits)
      at=when;bits=event.mask
    }
    if(at<now)predict((now-at)/1000,bits)
    pending=null
    played=now
  }
  function draw(now){
    paints.push(now)
    if(paints.length>2400)paints.splice(0,1000)
    if(!pending&&!model)return
    clock.render(now,view.players[1-side],view.ball)
    if(now-received>150)return
    if(pending)replay(now)
    else if(now>played)predict(Math.min(1/30,(now-played)/1000),Math.max(0,mask))
    played=now
    if(model.phase!=='play'||model.players[side]!==local){previous=null;return}
    const self=view.players[side]
    const elapsed=previous?now-previous.at:Infinity
    let {x,y}=local
    // Smooth only the small correction left over after movement, not the
    // input itself. Hard contacts, landings and restarts take priority.
    if(elapsed>0&&elapsed<65&&!view.restart&&self.power?.type!=='freeze'){
      const dx=previous.x+local.vx*elapsed/1000-x
      const dy=previous.y+local.vy*elapsed/1000-y
      const decay=Math.exp(-elapsed/26)
      if(Math.abs(dx)<28)x+=dx*decay
      if(Math.abs(dy)<26&&y<445)y+=dy*decay
    }
    self.x=clamp(x,33,927);self.y=Math.min(445,y)
    self.vx=local.vx;self.vy=local.vy;self.kick=local.kick
    previous={x:self.x,y:self.y,at:now}
  }
  return {input,sync,draw,stats}
}
