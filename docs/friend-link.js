import {Match} from './match.js?v=film1'
import {matchTeams} from './strength.js'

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

// Only predict the local avatar. The shared ball, item effects, goals and
// whistle always come from the same server. No speculative sounds or scores.
export function makePlayback(start,side,send){
  const levels=matchTeams(start.players.map(p=>p.team),null,start.climate,0,false)
  let mask=-1,n=0,sent=0,ackMask=0,queue=[],model,view,origin,received,played,local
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
    const {state,held,ack,paused,wait}=packet
    received=played=performance.now()
    while(queue.length&&queue[0].n<=ack[side])ackMask=queue.shift().mask
    view=Match.restore(state).setTeams(levels)
    view.events=packet.events
    if(paused||wait||state.phase!=='play'){
      queue=[];mask=-1;ackMask=0;model=null
      return view
    }
    origin=[...view.players,view.ball].map(({x,y,vx,vy,angle})=>({x,y,vx,vy,angle}))
    model=Match.restore(state).setTeams(levels)
    model.held=held
    local=model.players[side]
    local.shotBuffer=state.players[side].shotBuffer
    local.jumpBuffer=state.players[side].jumpBuffer
    // Each authoritative frame already incorporates the acknowledged buttons.
    // Replay recent transitions only, bounding correction work on slow links.
    let at=received-Math.min(100,Math.max(0,rtt||0)),bits=ackMask
    for(const event of queue){
      const when=Math.max(at,event.at)
      if(when>at)predict((when-at)/1000,bits)
      at=when;bits=event.mask
    }
    if(at<received)predict((received-at)/1000,bits)
    return view
  }
  function draw(now){
    if(!model)return
    const age=Math.max(0,now-received)
    if(age<150&&now>played)predict(Math.min(1/30,(now-played)/1000),Math.max(0,mask))
    played=now
    const self=view.players[side]
    if(model.phase==='play'&&model.players[side]===local){
      self.x=local.x;self.y=local.y;self.vx=local.vx;self.vy=local.vy;self.kick=local.kick
    }
    const dt=Math.min(age,33)/1000
    for(const i of [1-side,2]){
      const o=origin[i],obj=i===2?view.ball:view.players[i]
      obj.x=Math.max(0,Math.min(960,o.x+o.vx*dt))
      obj.y=Math.min(i===2?426:445,o.y+o.vy*dt)
      if(i===2)obj.angle=o.angle+obj.spin*dt
    }
  }
  return {input,sync,draw}
}
