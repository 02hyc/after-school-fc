// Repeat the same runs and shots on a neutral pitch with the same club.
import assert from 'node:assert/strict'
import {Match} from '../docs/match.js'
import {matchTeams} from '../docs/strength.js'
import {awakening,tickRhythm} from '../docs/rhythm.js'
import {talents,kickReach,pickupRadius} from '../docs/talents.js'
import {rules} from '../docs/variants.js'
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
close(sprint(scenario(16))/base,rules.runSpeed)
close(sprint(scenario(4),-1)/-base,1.24)
close(sprint(scenario(2,true))/base,rules.setsunaPace*awakening.speed)
close(sprint(scenario(9).setRoster([9,1],'rain'))/base,1.22)
close(sprint(scenario(6,true))/base,1.16)
const speed=shoot(scenario())
close(shoot(scenario(6,true))/speed,1.16)
close(shoot(scenario(6,false,courses('power')))/speed,1.14)
close(sprint(scenario(6,false,courses('sprint')))/base,1.12)
assert.equal(shoot(scenario(6),74,22,-300),0)
for(const [hot,x,canReach] of [[false,74,true],[false,86,false],[true,86,true]]){
  const stop=scenario(0,hot)
  const initial=shoot(stop,x,22,-300)
  assert.equal(initial,0)
  if(!canReach){
    assert(!stop.ball.effect)
    assert.equal(stop.ball.vx,-300)
    continue
  }
  assert.equal(stop.ball.effect.type,'trap')
  assert.equal(stop.ball.vx,0)
  for(let tick=0;tick<20&&stop.ball.effect;tick++)stop.advanceBall(false)
  close(stop.ball.vx,speed*(hot?awakening.shot:1))
  assert.equal(stop.rhythm[0].skills,1)
}
assert.equal(kickReach(Object.assign(scenario(3,true),{ball:{vy:150}}),0,1,false),92)
assert.equal(kickReach(scenario(10,true),0,1,true),94+rules.meiyaReach)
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

// The new passives apply only to the intended direction and type of shot.
for(const hot of [false,true]){
  const yui=scenario(22,hot)
  assert.equal(kickReach(yui,0,1,false),hot?96:78)
  assert.equal(kickReach(yui,0,0,false),66)
  assert.equal(kickReach(yui,0,1,true),66)
  close(shoot(yui)/shoot(scenario(6,hot)),rules.yuiKick/920)
  assert.equal(yui.ball.vy,420)
  const mikuru=scenario(23,hot)
  assert.equal(shoot(mikuru,52,40,0,250),0)
  close(mikuru.ball.effect.vx/speed,(rules.beam/920)*(hot?awakening.shot:1))
  assert.equal(mikuru.ball.effect.vy,-55)
  const kanna=scenario(24,hot),plain=scenario(6,hot)
  for(const m of [kanna,plain]){
    m.players[0].y=rules.kannaHeight-3
    shoot(m,52,22,-250)
  }
  close(kanna.ball.vx/plain.ball.vx,1.08)
  assert(kanna.ball.vy < -300 && plain.ball.vy > -300)
  const nozomi=scenario(25,hot)
  nozomi.players[0].x=550
  shoot(nozomi,52,22,0,0,0)
  const limit=hot?.045:.09
  close(nozomi.players[0].ready,limit)
  for(let n=1;n<Math.ceil(limit/dt);n++){
    nozomi.move(0,0,true)
    assert(nozomi.players[0].struck)
  }
  nozomi.move(0,0,true)
  assert(!nozomi.players[0].struck)
}
for(const i of [0,1]){
  const dir=i?-1:1
  const run=(id,sign=1,front=false,steps=36)=>{
    const m=scenario().setRoster(i?[6,id]:[id,6])
    const p=m.players[i]
    p.x=480+(front?110:-110)*dir
    for(let j=0;j<steps;j++)m.move(i,dir*sign,false)
    return p.vx
  }
  close(run(23)/run(6),1)
  close(run(23,-1)/run(6,-1),1.12)
  close(run(23,-1,false,1)/run(6,-1,false,1),1.5)
  close(run(24)/run(6),1)
  close(run(24,1,true)/run(6,1,true),1.15)
  close(run(24,-1,true)/run(6,-1,true),1)
  close(run(30,1,false,1)/run(6,1,false,1),1.5)
  close(run(30,-1,false,1)/run(6,-1,false,1),1)
  close(run(30)/run(6),1)
  close(run(32)/run(6),1)
  close(run(32,1,true)/run(6,1,true),1.12)
  close(run(32,1,true,1)/run(6,1,true,1),1.55)
  close(run(32,-1,true)/run(6,-1,true),1)
  close(run(34,-1)/run(6,-1),1.18)
  close(run(34,1)/run(6,1),1)
  close(run(38,1,false,1)/run(6,1,false,1),1.43)
  close(run(38,-1,false,1)/run(6,-1,false,1),1)
  close(run(39)/run(6),1.14)
  close(run(39,1,false,1)/run(6,1,false,1),1.28)
  close(run(39,1,true)/run(6,1,true),1)
  close(run(31)/run(6),1)
  const trailing=scenario().setRoster([31,31])
  trailing.score[1-i]=1
  for(let n=0;n<36;n++)trailing.move(i,dir,false)
  close(trailing.players[i].vx/run(6),1.19)
  const brake=(id,input)=>{
    const m=scenario().setRoster([id,id]),p=m.players[i]
    p.vx=dir*250
    m.move(i,dir*input,false)
    return 250-dir*p.vx
  }
  close(brake(26,0)/brake(6,0),1.85)
  close(brake(26,-1)/brake(6,-1),1)
  close(brake(26,1)/brake(6,1),1)
  close(brake(28,-1)/brake(6,-1),1.9)
  close(brake(28,0)/brake(6,0),1)
  close(brake(36,0)/brake(6,0),1.72)
  close(brake(36,-1)/brake(6,-1),1)
  close(brake(33,-1)/brake(6,-1),1)
  const airborne=id=>{
    const flight=scenario().setRoster([id,id])
    Object.assign(flight.players[i],{y:397,vx:dir*250})
    flight.move(i,-dir,false)
    return 250-dir*flight.players[i].vx
  }
  close(airborne(33)/airborne(6),1.75)
  const m=scenario().setRoster([25,25]),p=m.players[i]
  p.y=444.999
  m.gravity(p)
  close(p.recovery/m.attributes[i].recovery,.75)
  const drum=scenario().setRoster([35,35])
  drum.move(i,0,true)
  close(drum.players[i].ready/drum.attributes[i].reload,.82)
  const camera=scenario().setRoster([40,40])
  camera.players[i].y=444.999
  camera.gravity(camera.players[i])
  close(camera.players[i].recovery/camera.attributes[i].recovery,.64)
}

for(const i of [0,1])for(const hot of [false,true]){
  const dir=i?-1:1
  const game=id=>scenario(id,hot).setRoster([id,id])
  const heavy=game(27),frost=game(29)
  for(const m of [heavy,frost]) {
    if(hot)Object.assign(m.rhythm[i],{used:true,seconds:8})
    m.ball.vx=-dir*109
  }
  close(kickReach(heavy,i,0,true),hot?96:80)
  close(kickReach(heavy,i,0,false),66)
  close(kickReach(frost,i,0,true),66)
  close(kickReach(frost,i,0,false),81)
  frost.ball.vx=dir*109
  close(kickReach(frost,i,0,false),66)
  const cat=game(33),quiet=game(37),synth=game(41)
  if(hot)Object.assign(cat.rhythm[i],{used:true,seconds:8})
  close(kickReach(cat,i,0,true),hot?88:66)
  close(kickReach(cat,i,0,false),66)
  close(kickReach(synth,i,0,true),79)
  close(kickReach(synth,i,0,false),66)
  close(kickReach(quiet,i,0,false),66)
  quiet.ball.vx=-dir*230
  close(kickReach(quiet,i,0,false),80)
  close(kickReach(quiet,i,0,true),66)

  const volley=id=>{
    const m=game(id),p=m.players[i]
    if(hot)Object.assign(m.rhythm[i],{used:true,seconds:8})
    p.y=400
    Object.assign(m.ball,{x:p.x+dir*52,y:p.y-22,vx:0,vy:0})
    m.move(i,0,true)
    assert(m.shot(i))
    return m.ball
  }
  close(volley(27).vx/volley(6).vx,820/812)
  close(volley(27).vy,670)

  // Chase begins on switching back to forward. A speed or slow pickup takes
  // priority, then the same timed boost resumes if it hasn't expired.
  const chase=(id,effect,steps,back=false)=>{
    const m=game(id),p=m.players[i]
    if(hot)Object.assign(m.rhythm[i],{used:true,seconds:8})
    p.x=480-dir*110
    if(effect)p.power={type:effect,life:3}
    Object.assign(m.ball,{x:p.x+dir*52,y:p.y-22,vx:0,vy:0})
    m.lastTouch=1-i
    m.move(i,id===38?0:-dir,true)
    assert(m.shot(i))
    p.vx=0
    for(let n=0;n<steps;n++)m.move(i,back?-dir:dir,false)
    return p.vx
  }
  const ratio=(...args)=>chase(28,...args)/chase(6,...args)
  close(ratio(null,1),rules.kurumiGrip)
  close(ratio(null,45),rules.kurumiSpeed)
  close(ratio(null,45,true),1)
  close(ratio('speed',45),1)
  close(ratio('slow',45),1)
  close(ratio(null,Math.floor(180*rules.anchorRun)-1),rules.kurumiSpeed)
  close(ratio(null,145),1)
  close(ratio(null,170),1)
  for(const [id,boost] of [[38,1.36],[41,rules.mikuSpeed]]){
    const boosted=(...args)=>chase(id,...args)/chase(6,...args)
    close(boosted(null,45),boost)
    close(boosted(null,45,true),1)
    close(boosted('speed',45),1)
    close(boosted('slow',45),1)
    close(boosted(null,100),id===38||hot?boost:1)
    close(boosted(null,175),1)
  }
}

for(const hot of [false,true]){
  for(const dir of [-1,0,1]){
    const m=scenario(26,hot)
    m.lastTouch=1
    const vx=shoot(m,52,22,0,0,dir)
    if(dir===0||dir===1&&hot){
      const distance=886-m.ball.x
      close(vx,distance*1.043/Math.max(.66,Math.min(1.1,distance/rules.ratioV)))
      assert.equal(m.ball.effect.type,'sevenths')
      assert.equal(m.rhythm[0].skills,1)
    }else{
      close(vx,shoot(scenario(6,hot),52,22,0,0,dir))
      assert.equal(m.rhythm[0].skills,0)
    }
  }
  const air=scenario(26,hot)
  air.players[0].y-=25
  shoot(air,52,22,0,0,0)
  assert.equal(air.rhythm[0].skills,0)
}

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
