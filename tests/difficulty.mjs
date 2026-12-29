import assert from 'node:assert/strict'
import {Match} from '../docs/match.js'
import {matchTeams} from '../docs/strength.js'
import {applyTraining} from '../docs/training.js'

const levels=[-1,0,1,2]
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
const game=match(2)
applyTraining(game,{training:[{id:'sprint'},{id:'power'}]})
game.score=[0,4]
game.time=13.5
game.players[0].power={type:'freeze',life:.85}
game.rhythm[0].energy=74
game.history=['lob','lob','lob']
game.ai.shoot=true
const before=clone(game.snapshot()),training=clone(game.attributes)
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
console.log('PASS four CPU levels, legacy IDs, mid-match changes, training, restarts and local multiplayer')
