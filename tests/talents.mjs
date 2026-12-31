// Deterministic practice situations exercise both sides of the pitch.
import assert from 'node:assert/strict'
import {Match} from '../docs/match.js'
import {talents,ratioTarget} from '../docs/talents.js'
import {rules} from '../docs/variants.js'
import {contestants,launch} from './variants.mjs'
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
// Use the real activation paths, including delayed release, passive interception
// and the opponent's prior kick. Each player must account for one skill event.
function trigger(id,i){
  const dir=i?-1:1,forward=i?'left':'right',back=i?'right':'left'
  if(contestants.includes(id)){
    const sample=launch(id,i)
    if(id===14){
      sample.expectSkill(0)
      for(let n=0;n<150&&!skills(sample.events).length;n++)sample.step({[back]:true})
    }
    sample.expectSkill()
    return sample
  }
  const m=setup(id,i),p=m.players[i],r=m.players[1-i]
  let keys={kick:true,[forward]:true}
  place(m,i,52,22,-272)
  switch(id){
    case 4: keys={kick:true,[back]:true};break
    case 5: keys={kick:true};break
    case 6:
      keys={jump:true}
      m.pickup={type:'speed',x:480,y:260,life:3}
      break
    case 7:
      p.y-=28;p.vy=-180
      place(m,i,45,74,-240)
      keys={}
      break
    case 9: p.vx=215*dir;break
    case 12:
      keys={kick:true,[back]:true}
      p.x+=dir*320
      place(m,i,52,22)
      break
    case 13: p.power={type:'strike',life:3};break
    case 15: r.y-=60;break
    case 20: m.lastTouch=1-i;break
    case 21: place(m,i,74,22);keys={kick:true};break
    case 25:
      p.x+=dir*320
      place(m,i,52,22)
      keys={kick:true}
      break
    case 29: keys={kick:true};place(m,i,78,24,-195);break
    case 31: m.score[1-i]=1;keys={kick:true};break
    case 33: Object.assign(p,{y:402,vy:-260});place(m,i,52,24);break
    case 34: keys={kick:true,[back]:true};break
    case 35: m.formState.bounce=.29;break
    case 38: m.lastTouch=1-i;keys={kick:true};break
    case 40: r.y-=65;break
  }
  const events=step(m,i,keys)
  if(id===6)assert.notEqual(m.pickup.type,'speed')
  else{
    assert(m.ball.vx*dir>0,talents[id].skill)
    if(id===4)assert(m.ball.vy < -500)
    if(id===13)assert(p.ready<.1)
    if(id===20)assert.equal(m.formState.players[i].dash,.75)
    if(id===21)assert(m.ball.vy < -475)
    if(id===25)assert.equal(p.ready,.09)
    if(id===29||id===34)assert.equal(r.power?.type,'slow')
    if(id===30)assert(m.ball.vy < -340)
    if(id===31)assert(m.ball.vx*dir>800 && m.ball.vy < -300)
    if(id===33)assert.equal(m.ball.vy,-128)
    if(id===35)assert.equal(m.ball.vy,458)
    if(id===38)assert.equal(m.formState.players[i].dash,.8)
    if(id===39)assert(m.ball.vy < -275)
    if(id===40)assert.equal(m.ball.vy,-30)
    if(id!==7)assert(events.some(e=>e.type==='kick'&&e.player===i))
  }
  return {m,events}
}
for(const i of [0,1])for(const [id,talent] of talents.entries()){
  const {m,events}=trigger(id,i)
  const f=m.formState.players[i]
  assert.deepEqual(skills(events).map(e=>[e.player,e.name]),[[i,talent.skill]],talent.skill)
  assert(f.cooldown>0)
  const snap=JSON.parse(JSON.stringify(m.snapshot()))
  const replay=Match.restore(snap).setTeams(teams).setRoster(m.roster,m.climate)
  assert.deepEqual(replay.formState,m.formState,talent.key)
  assert.deepEqual(replay.ball.effect??null,m.ball.effect??null,talent.key)
  assert.equal(replay.players[i].hero,talent.key)
  replay.serve(1-i)
  assert.equal(replay.players[i].hero,talent.key)
  assert.equal(replay.formState.players[i].cooldown,f.cooldown)
  assert.equal(replay.formState.players[i].dash,0)
  assert.equal(replay.formState.players[i].follow,0)
  assert(!replay.ball.effect)
}

// Check awakenings with the same controls and a separate cooldown control.
// Automatic reception and midfield damping also work before awakening.
for(const i of [0,1])for(const id of [31,32,33,34,35,36,37,38,39,40,41]){
  const dir=i?-1:1
  for(const state of ['normal','awake','cooldown']){
    const m=setup(id,i),p=m.players[i],f=m.formState.players[i]
    if(state!=='normal')Object.assign(m.rhythm[i],{used:true,seconds:8})
    if(state==='cooldown')f.cooldown=1
    const keys={kick:true}
    if([32,35,39,40].includes(id))keys[i?'left':'right']=true
    if(id===33)Object.assign(p,{y:400,vy:160})
    if(id===34){p.x+=320*dir;keys[i?'right':'left']=true}
    if(id===35)m.formState.bounce=.17
    if(id===38)m.lastTouch=i
    if(id===41)p.x=480-90*dir
    place(m,i,52,23)
    if(id===32){
      // Win an early interception from the defensive half only while awakened.
      m.players[1-i].x=p.x+(52+66+rules.anonReach-1)*dir
      p.ready=.20;p.struck=true
      place(m,1-i,52,22)
      assert(step(m,1-i,{kick:true,[i?'right':'left']:true}).some(e=>e.type==='kick'))
    }
    if(id===36){
      m.lastTouch=1-i
      Object.assign(m.ball,{x:480+dir,y:340,vx:-dir*550,vy:0})
    }
    if(id===37)place(m,i,38,23,-330)
    const passive=id===36||id===37
    const events=step(m,i,passive?{}:keys)
    const expected=Number(state==='awake'||(passive&&state==='normal'))
    assert.equal(skills(events).length,expected,talents[id].key+' '+state)
    assert.equal(m.rhythm[i].skills,expected)
    if(!passive)assert.equal(events.some(e=>e.type==='kick'&&e.player===i),id!==32||!!expected)
    if(id===32)assert(state==='awake'?p.ready<=.10:p.ready>.15)
    if(id===34)assert.equal(m.players[1-i].power?.type,state==='awake'?'slow':undefined)
    if(id===36){
      const factor=expected?rules.gateSpeed-(state==='awake'?.08:0):1
      assert(Math.abs(m.ball.vx+dir*550*.99952*factor)<1e-6)
    }
    if(id===37)assert.equal(m.ball.effect?.type,expected?'trap':undefined)
    if(id===38||id===41)assert.equal(f.dash,state==='awake' ? (id===38 ? .8 : rules.mikuDash*2) : 0)
  }
}

// Aiming at a set piece must not consume a skill, start a dash, or slow
// the opponent. Compare the actual first frame with the computed preview.
for(const i of [0,1])for(const hot of [false,true])for(const id of [31,32,33,34,35,36,37,38,39,40,41]){
  const m=setup(id,i),dir=i?-1:1
  m.serve(1-i)
  if(hot)Object.assign(m.rhythm[i],{used:true,seconds:8})
  let shot='normal'
  if(id===33)shot='volley'
  if(id===34||id===41&&!hot)shot='lob'
  if([32,35,39,40].includes(id)||id===36&&hot)shot='drive'
  const keys={kick:true}
  if(shot==='volley')keys.jump=true
  if(shot==='drive')keys[i?'left':'right']=true
  if(shot==='lob')keys[i?'right':'left']=true
  const before=m.snapshot(),forecast=m.previewShot(shot)
  assert.deepEqual(m.snapshot(),before)
  const events=step(m,i,keys)
  assert.deepEqual({vx:m.ball.vx,vy:m.ball.vy},forecast,talents[id].key)
  const restartEligible=![32,36,37,41].includes(id)
  if(hot||!restartEligible)assert.equal(skills(events).length,Number(hot&&restartEligible),talents[id].key)
  if(id===34)assert.equal(m.players[1-i].power?.total,1.2)
  if(id===41)assert.equal(m.formState.players[i].dash,0,'restart lies outside casting range')
  m.players[1-i].y=180
  const post=i?74:886
  const target=({31:374,39:367})[id]
  if(target&&skills(events).length){
    for(let n=0;n<240&&(m.ball.x-post)*dir<0;n++)m.advanceBall(false)
    assert((m.ball.x-post)*dir>=0)
    assert(Math.abs(m.ball.y-target)<4,talents[id].key)
  }
}

// Game effects are conditional: no low counter on a stationary ball, no
// deficit boost when tied, no bonus after a mistimed bounce or failed sprint.
for(const id of [0,1,2,3,4,7,8,9,10,11,12,13,14,15,16,17,18,20,21,23,24,25,26,27,28,29]){
  const m=setup(id)
  place(m,0,52,22)
  assert.equal(skills(step(m,0,{kick:true,right:true})).length,0)
}

// Preview the entire roster on both sides. Several shots now queue effects,
// but a preview is still a velocity-only value and cannot mutate the game.
for(const [id,talent] of talents.entries())for(const i of [0,1])for(const hot of [false,true]){
  for(const kind of ['normal','drive','lob','volley']){
    const m=setup(id,i)
    m.score[1-i]=1
    m.serve(1-i)
    if(hot)Object.assign(m.rhythm[i],{used:true,seconds:8})
    const keys={kick:true,jump:kind==='volley'}
    if(kind==='drive')keys[i?'left':'right']=true
    if(kind==='lob')keys[i?'right':'left']=true
    const before=m.snapshot(),preview=m.previewShot(kind)
    assert.deepEqual(m.snapshot(),before)
    const events=step(m,i,keys)
    assert(events.some(e=>e.type==='kick'&&e.player===i))
    assert.deepEqual(preview,{vx:m.ball.vx,vy:m.ball.vy},talent.key+' '+kind)
  }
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

// The cut is now an airborne turn on a rally, not a ground bounce.
// It must be scheduled from the exact launch point and cancel on a clearance.
function checkRatio(m,i){
  const b=m.ball,start=b.x,post=i?74:886,dir=i?-1:1
  const target=start+(post-start)*.7
  assert.equal(ratioTarget(start,i),target)
  assert.equal(b.effect?.type,'sevenths')
  assert.equal(b.effect.x,target)
  m.players[1-i].y=180
  for(let n=0;n<400;n++){
    const before=b.x
    m.advanceBall(false)
    if(!b.effect){
      assert((before-target)*dir>=-1e-8 && Math.abs(before-target)<=1540*tick+.001)
      assert(b.vx*dir>0&&Math.abs(b.vx)<=1540)
      return
    }
  }
  assert.fail('Expected a turn at the seven-tenths mark')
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
  assert.equal(skills(step(m,i,keys)).length,0,'no rally skill on a restart')
  assert.deepEqual({vx:m.ball.vx,vy:m.ball.vy},v)
  assert(!m.ball.effect)
  const rally=setup(26,i)
  rally.lastTouch=1-i
  if(awake)Object.assign(rally.rhythm[i],{used:true,seconds:8})
  if(strong)rally.players[i].power={type:'strike',life:3}
  place(rally,i,52,22)
  assert.equal(skills(step(rally,i,keys)).length,Number(awake||!drive))
  if(awake||!drive)checkRatio(rally,i)
}
for(const i of [0,1])for(const distance of [119,120,rules.ratioRange-1,rules.ratioRange,340,785])for(const up of [19,45]){
  const m=setup(26,i)
  m.players[i].x=(i?74:886)+(i?1:-1)*(distance+52)
  m.players[1-i].x=i?33:927
  m.lastTouch=1-i
  place(m,i,52,up)
  assert.equal(skills(step(m,i,{kick:true})).length,Number(distance>=rules.ratioRange))
  if(distance>=rules.ratioRange)checkRatio(m,i)
  else assert.equal(ratioTarget(m.ball.x,i),null)
}
for(const level of [-1,0,1,1.5,2,2.5])for(const drive of [false,true]){
  const m=setup(26,1)
  m.setDifficulty(level)
  m.players[1].x=915
  m.lastTouch=0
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
  if(id===27||id===24)m.players[i].y-=50
  place(m,i,52,22,-250,id===23?230:0)
  const keys={kick:true}
  if(id===28)keys[i?'right':'left']=true
  else if(![21,25,26,29].includes(id))keys[i?'left':'right']=true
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
  if(id===24)m.players[i].y=400
  place(m,i,id===22?88:52,25,0,id===23?-240:0)
  const keys={kick:true}
  if(id===22)keys[i?'left':'right']=true
  const events=step(m,i,keys)
  assert.equal(skills(events).length,Number(awake),talents[id].awake.tag)
  if(id===22 && awake){
    assert(step(m,i,{}).every(e=>e.type!=='skill'))
    for(let n=0;n<6 && m.ball.vy>0;n++)step(m,i,{})
    assert.equal(m.ball.vy,-rules.smallHop)
    assert(m.ball.vx*dir>0)
    for(let n=0;n<90&&m.ball.effect;n++)step(m,i,{})
    assert.equal(m.ball.vy,-rules.yuiRise)
    assert(m.formState.bounce>0)
  }
  if(id===24 && awake){
    m.players[1-i].x=m.players[i].x+dir*310
    const post=i?74:886
    for(let n=0;n<270&&(m.ball.x-post)*dir<0;n++)m.step(tick,{},{})
    assert((m.ball.x-post)*dir>=0)
    assert(Math.abs(m.ball.y-rules.kannaY)<3)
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
  if(id===28){
    assert.equal(m.formState.players[i].dash,rules.anchorRun)
    assert.equal(m.formState.players[i].clock,rules.anchorLife+(hot?.35:0))
  }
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

// Recreate a 1.13 shooter's pending second swing. Version 2 had exactly
// these five player timers, no ball.effect, and no per-skill additions.
const legacy=setup(17)
legacy.score=[3,2]
legacy.time=24
legacy.climate='rain'
place(legacy,0,52,22,-185,36)
step(legacy,0,{right:true,kick:true})
const save=JSON.parse(JSON.stringify(legacy.snapshot()))
assert.equal(save.version,2)
delete save.ball.effect
save.formState.players=save.formState.players.map(({cooldown,rush,dash,watch,follow})=>
  ({cooldown,rush,dash,watch,follow}))
assert(save.formState.players[0].watch>0)
const loaded=Match.restore(save).setTeams(teams)
assert.deepEqual(loaded.snapshot(),save)
const rival=loaded.players[1]
place(loaded,1,36,11,-547)
assert(loaded.collide(1,rival.x-6,rival.y-11,15,false))
assert(loaded.formState.players[0].follow>0)
place(loaded,0,72,22,-342)
assert.equal(skills(step(loaded,0,{right:true,kick:true}))[0].name,talents[17].skill)
console.log(talents.length+' unique talents triggered on both sides; conditional effects, mirrored controls and saved timers passed.')
