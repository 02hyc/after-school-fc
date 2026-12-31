// Timed effects and control recovery on both ends of the pitch.
import assert from 'node:assert/strict'
import {Match} from '../docs/match.js'
import {matchTeams} from '../docs/strength.js'
import {applyTraining} from '../docs/training.js'
import {itemProfile} from '../docs/items.js'

const fixture=matchTeams([2,7],null,'clear',0,false)
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' vs '+b)
function setup(id=8,side=0,trained=false){
  const m=new Match(1,['speed','strike'],true,fixture).setRoster(side?[0,id]:[id,1])
  if(trained)applyTraining(m,{training:[{id:'brake'},{id:'recover'}]})
  return m
}
function collect(m,side,kind){
  m.lastTouch=['freeze','slow'].includes(kind)?1-side:side
  m.pickup={x:m.ball.x,y:m.ball.y,type:kind,life:3}
  m.events=[]
  m.updatePowers()
  return m.events[0]
}
for(const [kind,base] of [['freeze',1.5],['slow',4]]){
  for(const [id,trained,multiplier] of [[0,false,1],[0,true,.6],[8,false,.45],[8,true,.27]]){
    const m=setup(id,0,trained)
    const event=collect(m,0,kind)
    assert.equal(event.percent,Math.round(multiplier*100)-100)
    assert.equal(event.type,'power')
    close(event.seconds,base*multiplier)
    const p=m.players[0]
    close(p.power.life,base*multiplier)
    close(itemProfile(kind,p.hero,trained).seconds,p.power.life)
    const saved=Match.restore(m.snapshot()).setTeams(fixture)
    assert.deepEqual(saved.players[0].power,p.power)
  }
  const awake=setup()
  awake.rhythm[0].seconds=5
  awake.rhythm[0].used=true
  collect(awake,0,'strike')
  const block=collect(awake,0,kind)
  assert.equal(block.type,'immune')
  assert.equal(block.kind,kind)
  assert.equal(awake.players[0].power.type,'strike','blocking keeps the previous buff')
}
const purge=setup()
collect(purge,0,'slow')
purge.rhythm[0].energy=100
assert(purge.step(1/60,{},{}).some(e=>e.type==='immune'&&e.cleared))
assert.equal(purge.players[0].power,null)
for(const kind of ['speed','strike']){
  const m=setup(13)
  assert.equal(collect(m,0,kind).seconds,6)
  m.clearPowers()
  assert.equal(m.players[0].power,null)
}

// A late tap should be honoured once. A tap well before thaw should expire.
function thaw(side,role,trained,action,air,fps,tap){
  const game=setup(role,side,trained),p=game.players[side]
  if(air)Object.assign(p,{y:350,vy:-206})
  const seconds=collect(game,side,'freeze').seconds
  let count=0,expired=0
  for(let frame=0;frame/fps<seconds+1;frame++){
    const remaining=seconds-frame/fps
    const press=tap==='hold'||(tap==='late'?remaining<=.08&&remaining>=.02:remaining>.2&&remaining<=.3)
    const keys={[action]:press}
    Object.assign(game.ball,{x:p.x+(side?-52:52),y:p.y-22,vx:0,vy:0})
    const events=game.step(1/fps,side?{}:keys,side?keys:{})
    for(const e of events){
      if(e.type==='expired'&&e.kind==='freeze'&&e.player===side)expired++
      if(e.type!==action||e.player!==side)continue
      assert(!p.power)
      if(!count)assert((frame+1)/fps<=seconds+1/fps+1/180+1e-7)
      count++
    }
    if(p.power)assert.equal(p.vx,0)
  }
  assert.equal(expired,1)
  if(tap==='early')assert.equal(count,0)
  else if(action==='jump'||tap==='late')assert.equal(count,1)
  else assert(count>=1)
}
for(const i of [0,1])for(const id of [0,8])for(const trained of i?[false]:[false,true])
  for(const action of ['jump','kick'])for(const air of [false,true])
    for(const fps of [30,60,120,180])for(const tap of ['early','late','hold'])
      thaw(i,id,trained,action,air,fps,tap)

function shot(id,strong,dir){
  const m=setup(id),p=m.players[0]
  Object.assign(m.ball,{x:p.x+52,y:p.y-22,vx:-330,vy:0})
  if(strong)collect(m,0,'strike')
  p.swing=.18;p.strikeDir=dir
  assert(m.shot(0))
  if(id===0){
    assert.equal(m.ball.effect.type,'trap')
    assert.equal(m.ball.vx,0)
    for(let n=0;n<25&&m.ball.effect;n++)m.advanceBall(false)
    assert.equal(m.rhythm[0].shots,1)
    assert.equal(m.rhythm[0].skills,1)
  }
  assert(m.ball.vx>0)
  return m.ball
}
for(const id of [0,8,6]){
  const plain=shot(id,false,0),strong=shot(id,true,0)
  close(strong.vx,plain.vx*1.18)
  close(strong.vy,plain.vy)
}
assert.deepEqual(shot(6,true,-1),shot(6,false,-1),'lob landing remains predictable')
// A short skill debuff differs from a full pickup in duration only. No bonus
// item energy, duplicate pickups or overwritten powers.
for(const i of [0,1])for(const hot of [false,true])for(const attacker of [29,34]){
  const dir=i?-1:1, target=1-i
  const freezes=attacker===29&&hot
  function cast(receiver,trained=false,defendingAwake=false,power=null){
    const m=setup(receiver,target)
    m.setRoster(i?[receiver,attacker]:[attacker,receiver])
    const caster=m.players[i],r=m.players[target]
    r.attributes.resistant=trained
    if(hot)Object.assign(m.rhythm[i],{seconds:8,used:true})
    if(defendingAwake)Object.assign(m.rhythm[target],{seconds:8,used:true})
    Object.assign(r,{power,vx:-dir*240,swing:.16,kick:.45,shotBuffer:.12,jumpBuffer:.09})
    Object.assign(m.ball,{x:caster.x+52*dir,y:423,vx:0,vy:0})
    caster.swing=.18
    if(attacker===34)caster.strikeDir=-dir
    assert(m.shot(i))
    assert(!m.events.some(e=>e.type==='power'))
    return m
  }
  for(const [id,trained,multiplier] of [[1,false,1],[1,true,.6],[8,false,.45],[8,true,.27]]){
    const m=cast(id,trained),r=m.players[target],effect=r.power
    assert.equal(m.rhythm[i].skills,1)
    close(m.rhythm[i].energy,hot?0:16)
    assert.equal(effect.type,freezes?'freeze':'slow')
    const seconds=(attacker===34 ? 1.2 : freezes ? .55 : 1)*multiplier
    close(effect.life,seconds)
    close(effect.total,seconds)
    if(freezes)for(const key of ['vx','swing','kick','shotBuffer','jumpBuffer'])close(r[key],0)
    const snapshot=JSON.parse(JSON.stringify(m.snapshot()))
    const resumed=Match.restore(snapshot).setTeams(fixture)
    assert.deepEqual(resumed.players[target].power,effect)
    snapshot.players[target].power.total=0
    assert.throws(()=>Match.restore(snapshot))
    for(let n=1;n<Math.ceil(seconds*180-1e-7);n++)resumed.updatePowers()
    assert(resumed.players[target].power)
    resumed.updatePowers()
    assert.equal(resumed.players[target].power,null)
    assert.equal(resumed.events.filter(e=>e.type==='expired').length,1)
  }
  const blocked=cast(8,false,true)
  assert.equal(blocked.players[target].power,null)
  assert(blocked.events.some(e=>e.type==='immune'&&e.player===target))
  for(const type of ['speed','strike','freeze','slow']){
    const m=cast(1,false,false,{type,life:1.25})
    assert.deepEqual(m.players[target].power,{type,life:1.25})
    assert.equal(m.rhythm[i].skills,0)
    assert.equal(m.formState.players[i].cooldown,0)
  }
}
console.log('PASS debuff stacking, immunity, 288 thaw cases and single application of strong shot')
