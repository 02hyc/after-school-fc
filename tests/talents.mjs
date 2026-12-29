// Deterministic practice situations exercise both sides of the pitch.
import assert from 'node:assert/strict'
import {Match} from '../docs/match.js'
import {talents} from '../docs/talents.js'
import {profiles} from '../docs/profiles.js'
import {matchTeams} from '../docs/strength.js'

const tick = 1/180, floor = 445
assert.equal(talents.length, profiles.length)
assert.equal(new Set(talents.map(t => t.skill)).size, profiles.length)
assert.equal(new Set(talents.map(t => t.key)).size, profiles.length)
const teams = matchTeams([0,1],null,'clear',0,false)
function setup(id, i=0, weather='clear') {
  const m = new Match(1, ['speed','strike'], true, teams)
  m.setRoster(i ? [0,id] : [id,1], weather)
  m.players[i].x = i ? 680 : 280
  return m
}
function place(m,i,dx,dy,vx=0,vy=0) {
  const p=m.players[i], dir=i?-1:1
  Object.assign(m.ball,{x:p.x+dir*dx, y:p.y-dy, vx:vx*dir, vy})
}
function step(m,i,keys) {
  return m.step(tick,i?{}:keys,i?keys:{})
}
function skills(events) {
  return events.filter(e=>e.type==='skill')
}
for(let i=0; i<2; ++i){
  const dir=i?-1:1
  const forward = i?'left':'right', back = i?'right':'left'
  for(const [id,talent] of talents.entries()){
    const m=setup(id,i),p=m.players[i],r=m.players[1-i]
    let keys={kick:true,[forward]:true}
    place(m,i,52,22,-272)
    switch(id){
      case 1:
        place(m,i,52,18,-120,220)
        m.boundaries()
        break
      case 2: m.score[1-i]=1;break
      case 3:
        place(m,i,52,48,0,245)
        assert(m.landingHint(i)!==null)
        break
      case 4: keys={kick:true,[back]:true};break
      case 5: keys={kick:true};break
      case 6:
        keys={jump:true}
        m.pickup={type:'speed',x:480,y:260,life:3}
        break
      case 7: case 14:
        p.y-=28;p.vy=-180
        place(m,i,45,74,-240)
        keys={}
        break
      case 9: p.vx=215*dir;break
      case 10: keys.jump=true;break
      case 11: r.x=p.x+dir*128;break
      case 12:
        keys={kick:true,[back]:true}
        p.x+=dir*320
        place(m,i,52,22)
        break
      case 13: p.power={type:'strike',life:3};break
      case 15: r.y-=60;break
      case 16:
        place(m,i,55,320)
        for(let n=0;n<95;n++)step(m,i,{[forward]:true})
        place(m,i,55,22)
        break
      case 17:
        assert.equal(skills(step(m,i,keys)).length,0)
        assert(p.ready>0)
        // A real collision with the opponent releases the second swing.
        place(m,1-i,36,11,-547)
        assert(m.collide(1-i,r.x-dir*6,r.y-11,15,false))
        assert.equal(p.ready,0)
        place(m,i,50,22,-342)
        break
      case 18: place(m,i,77,22,-300);keys={kick:true};break
      case 19: place(m,i,52,22,0);break
      case 20: m.lastTouch=1-i;break
      case 21: place(m,i,74,22);keys={kick:true};break
    }
    const events=step(m,i,keys),f=m.formState.players[i]
    assert.deepEqual(skills(events).map(e=>[e.player,e.name]),[[i,talent.skill]],talent.skill)
    assert(f.cooldown>0)
    if(id===6)assert.notEqual(m.pickup.type,'speed')
    else {
      assert(m.ball.vx*dir>0,talent.skill)
      if(id===1)assert(m.ball.vy>225)
      if(id===4)assert(m.ball.vy < -500)
      if(id===10)assert(m.ball.vy > 0)
      if(id===13)assert(p.ready<.1)
      if(id===16)assert(f.dash>.6)
      if(id===18)assert.equal(m.ball.vy,-254)
      if(id===19)assert(m.ball.vx*dir>1150)
      if(id===20)assert.equal(f.dash,.75)
      if(id===21)assert(m.ball.vy < -475)
      if(![7,14].includes(id))assert(events.some(e=>e.type==='kick'))
    }
    const snap=JSON.parse(JSON.stringify(m.snapshot()))
    const replay=Match.restore(snap).setTeams(teams).setRoster(m.roster,m.climate)
    assert.deepEqual(replay.formState,m.formState)
    assert.equal(replay.players[i].hero,talent.key)
    replay.serve(1-i)
    assert.equal(replay.players[i].hero,talent.key)
    assert.equal(replay.formState.players[i].cooldown,f.cooldown)
    assert.equal(replay.formState.players[i].dash,0)
    assert.equal(replay.formState.players[i].follow,0)
  }
}

// Game effects are conditional: no low counter on a stationary ball, no
// deficit boost when tied, no bonus after a mistimed bounce or failed sprint.
for(const id of [0,1,2,3,4,7,8,9,10,11,12,13,14,15,16,17,18,20,21]){
  const m=setup(id)
  place(m,0,52,22)
  assert.equal(skills(step(m,0,{kick:true,right:true})).length,0)
}

// The restart guide, launch and ballistic arc must agree, even after multipliers.
for(const i of [0,1])for(const awake of [false,true])for(const strong of [false,true]){
  const m=setup(21,i)
  m.serve(1-i)
  if(awake)Object.assign(m.rhythm[i],{used:true,seconds:8})
  if(strong)m.players[i].power={type:'strike',life:4}
  const initial=m.snapshot(),v=m.previewShot('normal')
  assert.deepEqual(m.snapshot(),initial)
  assert.equal(skills(step(m,i,{kick:true})).length,1)
  assert.equal(m.ball.vx,v.vx)
  assert.equal(m.ball.vy,v.vy)
  // Put the keeper behind the line to observe the unopposed shot.
  m.players[1-i].x=i?33:927
  const dir=i?-1:1,post=i?74:886
  for(let n=0;n<270&&(m.ball.x-post)*dir<0;n++)m.step(tick,{},{})
  assert((m.ball.x-post)*dir>=0)
  assert(Math.abs(m.ball.y-336)<2)
}

for(const i of [0,1])for(const id of [18,19,20,21]){
  const m=setup(id,i)
  m.formState.players[i].cooldown=1
  m.lastTouch=1-i
  place(m,i,52,22,-250)
  const keys=id===21?{kick:true}:{kick:true,[i?'left':'right']:true}
  const events=step(m,i,keys)
  assert.equal(skills(events).length,0)
  assert(events.some(e=>e.type==='kick'))
}
function getItem(id, type, dx=0){
  const m=setup(id)
  m.lastTouch=type==='freeze'||type==='slow'?1:0
  m.pickup={type,x:m.ball.x+dx,y:m.ball.y,life:3}
  m.updatePowers()
  return m.players[0].power?.life
}
assert.equal(getItem(6,'speed',50),4)
assert.equal(getItem(0,'speed',50),undefined)
assert.equal(getItem(8,'slow'),1.8)
assert(Math.abs(getItem(8,'freeze')-.675)<1e-9)
assert.equal(getItem(13,'speed'),6)
assert.equal(getItem(13,'strike'),6)
const sprint=(id,weather,behind=false)=>{
  const m=setup(id,0,weather)
  if(behind)m.score[1]=1
  for(let n=0;n<40;n++)step(m,0,{right:true})
  return m.players[0].vx
}
assert(sprint(9,'rain')>sprint(9,'clear'))
assert(sprint(2,'clear',true)>sprint(2,'clear'))
const g=setup(1)
const old=g.snapshot()
for (const key of ['formState','roster','climate'])delete old[key]
const upgraded=Match.restore(old).setTeams(teams).setRoster([1,9],'rain')
assert.equal(upgraded.players[0].hero,'kazusa')
assert.equal(upgraded.formState.bounce,0)
const s=g.snapshot()
s.formState.players[0].dash=999
assert.throws(()=>Match.restore(s))
console.log(talents.length+' unique talents triggered on both sides; conditional effects, mirrored controls and saved timers passed.')
