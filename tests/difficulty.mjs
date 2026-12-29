import assert from 'node:assert/strict'
import {Match} from '../docs/match.js'
import {matchTeams,ratings} from '../docs/strength.js'
import {applyTraining} from '../docs/training.js'

const levels=[-1,0,1,1.5,2,2.5]
const fixture=matchTeams([7,2],null,'rain',123,false)
const match=level=>new Match(level,['speed','strike'],true,fixture).setRoster([0,1],'rain')
const clone=value=>JSON.parse(JSON.stringify(value))

for(const level of levels){
  const game=match(level)
  game.score=[1,3]
  game.time=34
  const snap=clone(game.snapshot())
  assert.equal(snap.difficulty,level)
  const copy=Match.restore(snap).setTeams(fixture)
  assert.deepEqual(copy.plan,game.plan)
  assert.deepEqual(copy.score,game.score)
  assert.equal(copy.time,game.time)
}
const stages=levels.map(match)
for(let i=1;i<stages.length;i++){
  const slower=stages[i-1].plan, faster=stages[i].plan
  for(const k of ['speed','shoot','reading','jump'])assert(slower[k]<faster[k],k)
  for(const k of ['delay','error'])assert(slower[k]>faster[k],k)
}
// The intermediate tier should stay near the middle, even for an elite
// team at home or a low-rated team playing away in its preferred weather.
for(const club of ratings){
  const id=club.id, other=(id+1)%ratings.length
  for(const host of [id,other]){
    const pair=matchTeams([other,id],host,club.climate,13)
    const [regular,advanced,expert,master]=[1,1.5,2,2.5].map(level=>new Match(level,undefined,true,pair))
    assert.deepEqual(master.attributes,expert.attributes)
    assert(master.plan.speed<=1 && master.cpu.power<=1 && master.plan.delay>.08)
    for(const [source,fields] of [
      ['plan',['speed','shoot','reading','jump','delay','error']],
      ['cpu',['power','loft','finish']]
    ]){
      for(const k of fields){
        const start=regular[source][k],end=expert[source][k]
        assert((master[source][k]-end)*(end-start)>0,'Master '+k+' for team '+id)
        const fraction=(advanced[source][k]-start)/(end-start)
        assert(fraction>.40&&fraction<.60, 'Unbalanced '+k+' for team '+id)
      }
    }
  }
}
// A real opening under the keeper and a gap behind a rushing keeper
// call for opposite shots. Neither score nor user input is consulted.
for(const score of [[0,5],[5,0]]){
  for(const airborne of [false,true]){
    const m=match(2.5)
    m.score=score
    Object.assign(m.players[0],{x:275,y:airborne?385:445,vy:airborne?-120:0})
    Object.assign(m.players[1],{x:500,y:445})
    Object.assign(m.ball,{x:448,y:423,vx:50,vy:0})
    m.readPlay()
    assert(m.ai.shoot)
    assert.equal(m.ai.drive,airborne)
    assert.equal(m.ai.lob,!airborne)
    assert.deepEqual(Match.restore(clone(m.snapshot())).ai.cadence,m.ai.cadence)
  }
}
const game=match(2)
applyTraining(game,{training:[{id:'sprint'},{id:'power'}]})
game.score=[0,4]
game.time=13.5
game.players[0].power={type:'freeze',life:.85}
game.rhythm[0].energy=74
game.history=['lob','lob','lob']
game.ai.shoot=true
const before=clone(game.snapshot()),training=clone(game.attributes)
game.setDifficulty(1.5)
assert.equal(game.cpu.level,1.5)
assert.deepEqual(game.history,before.history)
assert.deepEqual(game.attributes,training)
assert.deepEqual(Match.restore(clone(game.snapshot())).setTeams(fixture).plan,stages[3].plan)
game.setDifficulty(-1)
assert.deepEqual(game.plan,stages[0].plan)
assert.deepEqual(game.attributes,training)
assert.equal(game.ai.shoot,false)
assert.deepEqual(game.history,[])
for(const k of ['score','ball','time','players','phase','rhythm','formState','roster','climate'])
  assert.deepEqual(clone(game.snapshot())[k],before[k])
game.serve(1)
game.step(.03,{})
game.step(.03,{left:true,kick:true})
assert.deepEqual(game.history,[],'coach does not track attacks')
assert.throws(()=>game.setDifficulty(3))
assert.throws(()=>Match.restore({...game.snapshot(),difficulty:15}))

// A set piece from the red side uses reduced CPU power but the exact same
// human kick regardless of the selected difficulty.
function restart(level,two){
  const g=match(level)
  g.serve(0)
  g.step(.02,{},two?{}:undefined)
  const restart=clone(g.restart)
  g.setDifficulty(1)
  g.setDifficulty(level)
  assert.deepEqual(g.restart,restart)
  g.ai.think=0
  const kick=g.step(1/180,{},two?{left:true,kick:true}:undefined).find(e=>e.type==='kick')
  assert(kick)
  assert.equal(kick.kind,two?'drive':'normal')
  return Math.abs(g.ball.vx)
}
const random=Math.random
try{
  Math.random=()=>.999
  const duo=levels.map(n=>restart(n,true))
  assert.equal(new Set(duo).size,1)
  const speeds=levels.map(n=>restart(n,false))
  assert(speeds.every((s,i)=>i===0||s>speeds[i-1]))
}finally{Math.random=random}
console.log('PASS six CPU levels, smooth progression for 52 teams, legacy IDs, training, restarts and multiplayer')
