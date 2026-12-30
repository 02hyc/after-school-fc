// Deterministic practice situations exercise both sides of the pitch.
import assert from 'node:assert/strict'
import {Match} from '../docs/match.js'
import {talents,ratioTarget} from '../docs/talents.js'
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
      case 22: place(m,i,76,22);break
      case 23: place(m,i,52,40,0,200);break
      case 24: keys.jump=true;break
      case 25:
        p.x+=dir*320
        place(m,i,52,22)
        keys={kick:true}
        break
      case 26: keys={kick:true};break
      case 27:
        p.y-=50
        place(m,i,78,24)
        break
      case 28: keys={kick:true,[back]:true};break
      case 29: keys={kick:true};place(m,i,78,24,-195);break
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
      if(id===22)assert.equal(m.ball.vy,420)
      if(id===23)assert.equal(m.ball.vy,-55)
      if(id===24)assert(m.ball.vy < -450)
      if(id===25)assert.equal(p.ready,.09)
      if(id===27)assert.equal(m.ball.vy,490)
      if(id===28)assert.equal(f.dash,.70)
      if(id===29)assert.equal(r.power?.type,'slow')
      if(id===30)assert(m.ball.vy < -340)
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
for(const id of [0,1,2,3,4,7,8,9,10,11,12,13,14,15,16,17,18,20,21,23,24,25,26,27,28,29]){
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

// Sample the *first* contact with the pitch, not a predicted landing hint.
function checkRatio(m,i){
  const b=m.ball,start=b.x,post=i?74:886
  const target=start+(post-start)*.7, tolerance=Math.abs(b.vx)*tick/2+.001
  assert.equal(ratioTarget(start,i),target)
  m.players[1-i].x=i?33:927
  for(let n=0;n<240;n++){
    m.advanceBall(false)
    if(b.y===floor-19){
      assert(b.vy<=0)
      assert(Math.abs(b.x-target)<=tolerance,'ratio mark '+target+', first bounce '+b.x)
      return
    }
  }
  assert.fail('Expected a bounce before the goal')
}
for(const i of [0,1])for(const awake of [false,true])for(const drive of [false,true])for(const strong of [false,true]){
  const m=setup(26,i)
  m.serve(1-i)
  if(awake)Object.assign(m.rhythm[i],{used:true,seconds:8})
  if(strong)m.players[i].power={type:'strike',life:3}
  const keys={kick:true,[i?'left':'right']:drive}
  const before=m.snapshot(),v=m.previewShot(drive?'drive':'normal')
  assert.deepEqual(before,m.snapshot())
  assert.deepEqual(Object.keys(v).sort(),['vx','vy'])
  assert.equal(skills(step(m,i,keys)).length,Number(awake||!drive))
  assert.deepEqual({vx:m.ball.vx,vy:m.ball.vy},v)
  if(awake||!drive)checkRatio(m,i)
}
for(const i of [0,1])for(const distance of [119,120,340,785])for(const up of [19,45]){
  const m=setup(26,i)
  m.players[i].x=(i?74:886)+(i?1:-1)*(distance+52)
  m.players[1-i].x=i?33:927
  place(m,i,52,up)
  assert.equal(skills(step(m,i,{kick:true})).length,Number(distance>=120))
  if(distance>=120)checkRatio(m,i)
}
for(const level of [-1,0,1,1.5,2,2.5])for(const drive of [false,true]){
  const m=setup(26,1)
  m.setDifficulty(level)
  m.players[1].x=915
  if(drive)Object.assign(m.rhythm[1],{used:true,seconds:8})
  m.ai.drive=drive
  place(m,1,52,19)
  m.move(1,drive?-1:0,true)
  assert(m.shot(1,true))
  assert.equal(skills(m.events).length,1)
  checkRatio(m,1)
}

for(const i of [0,1])for(const id of [18,19,20,21,22,23,24,25,26,27,28,29,30]){
  const m=setup(id,i)
  m.formState.players[i].cooldown=1
  m.lastTouch=1-i
  if(id===25)m.players[i].x=i?360:600
  if(id===27)m.players[i].y-=50
  place(m,i,52,22,-250,id===23?230:0)
  const keys={kick:true}
  if(id===28)keys[i?'right':'left']=true
  else if(![21,25,26,29].includes(id))keys[i?'left':'right']=true
  if(id===24)keys.jump=true
  const events=step(m,i,keys)
  assert.equal(skills(events).length,0)
  assert(events.some(e=>e.type==='kick'))
  if(id===28)assert.equal(m.formState.players[i].dash,0)
  if(id===29)assert.equal(m.players[1-i].power,null)
  if(id===25)assert(m.players[i].ready>.2)
}

// Mirror the four awakening-only situations: long reach, rising ball,
// unopposed volley, and a neutral shot in the player's own half.
for(const i of [0,1])for(const awake of [false,true])for(const id of [22,23,24,25]){
  const m=setup(id,i), dir=i?-1:1
  if(awake)Object.assign(m.rhythm[i],{used:true,seconds:8})
  place(m,i,id===22?88:52,25,0,id===23?-240:0)
  const keys={kick:true}
  if(id===22)keys[i?'left':'right']=true
  if(id===24)keys.jump=true
  const events=step(m,i,keys)
  assert.equal(skills(events).length,Number(awake),talents[id].awake.tag)
  if(id===22 && awake){
    assert(step(m,i,{}).every(e=>e.type!=='skill'))
    for(let n=0;n<6 && m.ball.vy>0;n++)step(m,i,{})
    assert(m.ball.vy < -270 && m.ball.vx*dir>900)
    assert(m.formState.bounce>0)
  }
  if(id===24 && awake){
    m.players[1-i].x=i?33:927
    const post=i?74:886
    for(let n=0;n<270&&(m.ball.x-post)*dir<0;n++)m.step(tick,{},{})
    assert((m.ball.x-post)*dir>=0)
    assert(Math.abs(m.ball.y-342)<2)
  }
  if(id===25)assert(awake?m.players[i].ready===.045:m.players[i].ready>.2)
}
// Practice must forecast the same ball without starting a live dash or
// debuff. The first frame of the actual restart should carry the effect.
for(const i of [0,1])for(const hot of [false,true])for(const id of [28,29,30]){
  const m=setup(id,i),dir=i?-1:1
  m.serve(1-i)
  if(hot)Object.assign(m.rhythm[i],{used:true,seconds:8})
  const before=m.snapshot()
  const forecast=m.previewShot(id===30?'drive':id===28&&!hot?'lob':'normal')
  assert.deepEqual(m.snapshot(),before)
  const keys={kick:true}
  if(id===30)keys[i?'left':'right']=true
  if(id===28&&!hot)keys[i?'right':'left']=true
  const events=step(m,i,keys)
  assert.equal(skills(events).length,1)
  assert.deepEqual({vx:m.ball.vx,vy:m.ball.vy},forecast)
  if(id===28)assert.equal(m.formState.players[i].dash,hot ? .85 : .70)
  if(id===29)assert.equal(m.players[1-i].power.type,hot?'freeze':'slow')
  if(id===30){
    m.players[1-i].x=i?33:927
    const post=i?74:886
    for(let n=0;n<270&&(m.ball.x-post)*dir<0;n++)m.step(tick,{},{})
    assert((m.ball.x-post)*dir>=0)
    assert(Math.abs(m.ball.y-335)<3)
  }
}
for(const i of [0,1])for(const hot of [false,true]){
  const dir=i?-1:1
  const smash=setup(27,i)
  if(hot)Object.assign(smash.rhythm[i],{used:true,seconds:8})
  smash.players[i].y=floor-16
  place(smash,i,52,18)
  assert.equal(skills(step(smash,i,{kick:true})).length,Number(hot))
  const fire=setup(30,i)
  if(hot)Object.assign(fire.rhythm[i],{used:true,seconds:8})
  fire.players[i].x=480+70*dir
  place(fire,i,52,22)
  assert.equal(skills(step(fire,i,{kick:true,[i?'left':'right']:true})).length,Number(hot))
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
