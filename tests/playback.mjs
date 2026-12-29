import assert from 'node:assert/strict'
import {Round} from '../server/round.mjs'

// Drive both clocks independently; no wall-clock sleeps or WebSocket required.
let now=0
globalThis.location=new URL('http://127.0.0.1/')
Object.defineProperty(globalThis,'performance',{value:{now:()=>now}})
const {makePlayback}=await import('../docs/friend-link.js')
const players=[{team:2,person:0},{team:7,person:1}]

for(const hz of [60,120]){
  const round=new Round(players)
  round.countdown=0
  const playback=makePlayback(round.start,0,()=>{})
  const frames=[]
  // Preserve the order of a TCP burst without pretending frames arrive evenly.
  for(let i=0;i<90;i++){
    round.tick=180+2*i
    Object.assign(round.game.ball,{x:100+7*i,y:200,vx:210,vy:0})
    Object.assign(round.game.players[1],{x:750-6*i,vx:-180})
    const late=[0,5,-4,3,-2,55,4,-3][i%8]
    const due=Math.max(frames.at(-1)?.due??0,i*1000/30+20+late)
    frames.push({due,message:round.frame()})
  }
  let view,prior,errors=0,samples=0
  for(let i=0;i<hz*2.8;i++){
    const paint=i*1000/hz
    while(frames.length&&frames[0].due<=paint){
      const {due,message}=frames.shift()
      now=due;view=playback.sync(message,40)
    }
    if(!view)continue
    now=paint
    playback.input({left:false,right:false,kick:false,jump:false})
    playback.draw(now)
    if(prior&&paint>500){
      const ratio=(view.ball.x-prior.x)*hz/210
      assert(ratio>=0)
      if(Math.abs(ratio-1)>.5)errors++
      assert(view.players[1].x<=prior.remote)
      samples++
    }
    prior={x:view.ball.x,remote:view.players[1].x}
  }
  assert(errors/samples<.10, 'uneven ball movement at '+hz+' Hz')
  assert.equal(playback.stats().fps,hz)
  assert(playback.stats().gap>60)
  playback.sync(round.setPaused(true),40)
  now+=2000
  view=playback.sync(round.setPaused(false),40)
  playback.draw(now)
  assert.equal(view.ball.x,round.game.ball.x)
  assert.equal(playback.stats().gap,0)
  playback.input({left:false,right:false,jump:true,kick:false})
  playback.draw(now+1000/hz)
  assert(view.players[0].y<445)
  assert.deepEqual(view.score,[0,0])
}
console.log('PASS 60/120 Hz burst playback, input response and pause reset')
