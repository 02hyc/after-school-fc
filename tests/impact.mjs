// Repeat the same runs and shots on a neutral pitch with the same club.
import assert from 'node:assert/strict'
import {Match} from '../docs/match.js'
import {matchTeams} from '../docs/strength.js'
import {awakening,tickRhythm} from '../docs/rhythm.js'
import {talents,kickReach,pickupRadius} from '../docs/talents.js'
import {applyTraining,trainingGains} from '../docs/training.js'

const dt=1/180
const teams=matchTeams([2,7],null,'clear',0,false)
const close=(actual,expected)=>assert(Math.abs(actual-expected)<1e-6,actual+' vs '+expected)
const courses=(...ids)=>({training:ids.map((id,i)=>({id,after:2*(i+1)}))})
function scenario(id=6,hot=false,cup=courses()){
  const m=new Match(1,['speed','jump'],true,teams).setRoster([id,1])
  applyTraining(m,cup)
  if(hot){
    m.rhythm[0].energy=100
    m.formState.players[0].cooldown=1
    tickRhythm(m,dt)
    assert.equal(m.formState.players[0].cooldown,0)
    assert.equal(m.rhythm[0].seconds,8)
  }
  return m
}
function sprint(m,dir=1){
  const p=m.players[0]
  for(let j=0;j<36;j++)m.move(0,dir,false)
  return p.vx
}
function shoot(m,x=52,y=22,vx=0,vy=0,dir=1){
  const p=m.players[0]
  Object.assign(m.ball,{x:p.x+x,y:p.y-y,vx,vy})
  m.move(0,dir,true)
  return m.shot(0) ? m.ball.vx : 0
}
const base=sprint(scenario())
close(sprint(scenario(16))/base,1.14)
close(sprint(scenario(4),-1)/-base,1.24)
close(sprint(scenario(2,true))/base,1.22*awakening.speed)
close(sprint(scenario(9).setRoster([9,1],'rain'))/base,1.22)
close(sprint(scenario(6,true))/base,1.16)
const speed=shoot(scenario())
close(shoot(scenario(6,true))/speed,1.16)
close(shoot(scenario(6,false,courses('power')))/speed,1.14)
close(sprint(scenario(6,false,courses('sprint')))/base,1.12)
assert.equal(shoot(scenario(6),74,22,-300),0)
assert(shoot(scenario(0),74,22,-300)>speed)
assert.equal(shoot(scenario(0),86,22,-300),0)
assert(shoot(scenario(0,true),86,22,-300)>speed)
assert.equal(kickReach(Object.assign(scenario(3,true),{ball:{vy:150}}),0,1,false),92)
assert.equal(kickReach(scenario(10,true),0,1,true),94)
assert.equal(kickReach(scenario(12,true),0,-1,false),86)
assert.equal(pickupRadius(scenario(6,true),0),105)
for(const hot of [false,true]){
  const m=scenario(1,hot)
  m.formState.bounce=.1
  shoot(m)
  assert.equal(m.rhythm[0].skills,Number(hot))
  const k=scenario(17,hot)
  shoot(k)
  close(k.players[0].ready,k.attributes[0].reload*.84*(hot ? .8*.70 : 1))
}
const freeze=scenario(8,true)
freeze.pickup={x:freeze.ball.x,y:freeze.ball.y,type:'freeze',life:3}
freeze.lastTouch=1;freeze.updatePowers()
assert.equal(freeze.players[0].power,null)
assert(freeze.events.some(e=>e.type==='immune'))
const m=scenario(6,true)
m.players[0].power={type:'freeze',life:1}
tickRhythm(m,.6)
assert.equal(m.rhythm[0].seconds,8)
m.players[0].power=null
tickRhythm(m,.5)
const snap=JSON.parse(JSON.stringify(m.snapshot()))
assert.equal(Match.restore(snap).rhythm[0].seconds,7.5)
assert.equal(new Set(talents.map(t=>t.awake.tag)).size,talents.length)

// The four additional talents depend on field position, timing or possession.
for(const hot of [false,true]){
  const gojo=scenario(18,hot)
  assert.equal(kickReach(gojo,0,0,false),hot?98:82)
  assert.equal(kickReach(gojo,0,0,true),66)
  gojo.players[0].x=550
  assert.equal(kickReach(gojo,0,0,false),66)
  shoot(gojo,52,22,-300)
  assert.equal(gojo.rhythm[0].skills,0)
  const late=scenario(19,hot)
  Object.assign(late.players[0],{swing:.16,strikeDir:1})
  Object.assign(late.ball,{x:late.players[0].x+55,y:424})
  assert(late.shot(0))
  assert.equal(late.rhythm[0].skills,Number(hot))
  const shadow=scenario(20,hot)
  shadow.lastTouch=0
  shoot(shadow)
  assert.equal(shadow.formState.players[0].dash,hot?.75:0)
  const nail=scenario(21,hot)
  assert.equal(kickReach(nail,0,0,false),78)
  assert.equal(kickReach(nail,0,1,false),66)
  assert.equal(kickReach(nail,0,0,true),66)
  nail.players[0].x=535
  assert.equal(kickReach(nail,0,0,false),66)
  shoot(nail,52,22,0,0,0)
  assert.equal(nail.rhythm[0].skills,Number(hot))
}
const early=scenario(19)
close(shoot(early)/speed,1.27)
early.players[0].y=444.999
early.gravity(early.players[0])
close(early.players[0].recovery/early.attributes[0].recovery,.7)
close(sprint(scenario(20))/base,1.2)
const noChase=scenario(20)
noChase.ball.x=noChase.players[0].x+70
close(sprint(noChase)/base,1)
const chase=scenario(20)
chase.lastTouch=1
shoot(chase)
close(sprint(chase)/base,1.30)
chase.players[0].power={type:'slow',life:2}
close(sprint(chase)/base,.4)

const current=courses('power','chain','sprint','brake')
const preview=trainingGains(current,'finish')
assert.equal(current.training.length,4)
const committed=courses('power','chain','sprint','brake','finish')
assert.deepEqual(preview,trainingGains(committed))
assert.equal(preview.find(g=>g.key==='strike').value,'+22%')
assert.equal(preview.find(g=>g.key==='reload').value,'−37%')
assert.equal(preview.find(g=>g.key==='blockReach').value,'+10')
const stacked=scenario(6,true,committed)
close(stacked.attributes[0].reload/scenario().attributes[0].reload,.8*.90*.88)
assert(shoot(stacked)>1170)
const post=scenario()
Object.assign(post.ball,{x:79.5,y:319.75,vx:1540,vy:-790})
post.boundaries()
assert(Math.abs(post.ball.vx)<=1540)
Match.restore(post.snapshot())
console.log('PASS passives, awakening, frozen clocks, course preview, stacked shots and crossbar rebounds')
