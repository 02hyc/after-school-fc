import assert from 'node:assert/strict'
import {readPattern, shotHistory, observeShot, adjustTarget, adjustJump} from '../docs/reading.js'
import {Match} from '../docs/match.js'
import {matchTeams} from '../docs/strength.js'

const kinds = ['lob', 'drive', 'volley', 'normal']
const context = {
  rival: {x: 372, y: 445}, ball: {x: 440, y: 390},
  space: 68, gap: 196, arriving: false, high: false
}
const high = {...context, high: true, rival: {x: 372, y: 399}, ball: {x: 440, y: 310}}
const target = 636
const labels = new Set()
for (const kind of kinds) {
  const other = kinds.find(k => k !== kind)
  const one = observeShot([], kind)
  const two = observeShot(one, kind)
  const three = observeShot(two, kind)
  assert.deepEqual(one, [kind])
  assert.equal(readPattern(one, 1), null)
  assert.equal(readPattern(two, .3), null)
  assert.equal(readPattern(two, .85).kind, kind)
  const read = readPattern(three, .85)
  assert(read.strength > readPattern(three, .3).strength)
  assert(read.strength > readPattern(two, .85).strength)
  assert(read.hint && read.label)
  labels.add(read.label)
  const change = observeShot(three,other)
  const weaker = readPattern(change, .85)
  assert.equal(weaker.kind, kind)
  assert(weaker.strength < .5 * read.strength)
  assert.equal(readPattern(observeShot(change, other), .85).kind, other)
  assert.equal(readPattern(observeShot(change, kind), .85), null)

  const shifted = adjustTarget(read, target, context)
  if (kind === 'lob' || kind === 'normal') assert(shifted > target)
  else assert(shifted < target)
  assert(Math.abs(adjustTarget(weaker, target, context) - target) < Math.abs(shifted - target))
  // No retreat or press when the ball is past us, on its way, or out of reach.
  for (const patch of [{gap:-30}, {arriving:true}, {space:320}]) {
    assert.equal(adjustTarget(read, target, {...context, ...patch}),target)
  }
  if(kind === 'drive') assert(adjustJump(read,.68,high) < .68)
  else assert(adjustJump(read,.68,{...high,arriving:true}) > .68)
  if(kind === 'volley') assert(adjustTarget(read,target,high) < shifted)
}
assert.equal(labels.size,4)
assert.equal(readPattern(['drive','lob','drive','lob','drive'],1),null)
assert.deepEqual([...kinds,...kinds].reduce(observeShot,[]),['normal', ...kinds])
for(const bad of [undefined,null,{},'lob',['lob','unexpected'],['__proto__'],['toString'],Array(6).fill('drive')]){
  assert.deepEqual(shotHistory(bad),[])
}
assert.equal(adjustTarget(null,target,context),target)
assert.equal(adjustJump(null,.62,context),.62)
console.log('Four counterplays, difficulty, decay and safe history passed.')

// Use the same ball and the same random draws to compare actual decisions.
// The CPU is Madrid, holding its usual line when no preference is known.
const fixture = matchTeams([7,2],null,'clear',0,false)
const create = () => new Match(1,['speed','strike'],true,fixture)
const prev = Math.random
try {
  Math.random = () => .5
  function direction(kind) {
    const game = create()
    Object.assign(game.players[0],context.rival)
    Object.assign(game.players[1],{x:target})
    Object.assign(game.ball,context.ball,{vx:-112,vy:0})
    if(kind)game.history = [kind,kind,kind]
    game.readPlay()
    return game.ai.dir
  }
  assert.equal(direction(null),0)
  assert.deepEqual(kinds.map(direction),[1,-1,-1,1])

  const miss = create()
  miss.step(1/60,{kick:true,left:true})
  assert.deepEqual(miss.history,[])
  // A trap alone reveals no shot. The return retains the original tap unless
  // the shooter changes direction during the control window.
  const special = create().setRoster([0,1])
  Object.assign(special.ball,{x:special.players[0].x+52,y:423,vx:-272,vy:0})
  const trap=special.step(1/180,{left:true,kick:true})
  assert(trap.some(e=>e.type==='skill'))
  assert(!trap.some(e=>e.type==='kick'))
  assert.deepEqual(special.history,[])
  const actual=special.step(.1,{}).find(e=>e.type==='kick')
  assert.equal(actual?.kind,'lob')
  assert.deepEqual(special.history,['lob'])

  // A close-range drive becomes a chip. Record the actual shot rather than
  // the keys the opposing controller cannot see.
  const chip=create().setRoster([11,1])
  chip.players[1].x=chip.players[0].x+150
  Object.assign(chip.ball,{x:chip.players[0].x+52,y:423,vx:0,vy:0})
  const converted=chip.step(1/180,{right:true,kick:true})
  assert.equal(converted.find(e=>e.type==='kick')?.kind,'lob')
  assert.deepEqual(chip.history,['lob'])

  function restart(game, a, b) {
    game.serve(1)
    game.step(1/60,{},b)
    return game.step(1/60,a,b)
  }
  const game=create()
  restart(game,{left:true})
  assert.deepEqual(game.history,[])
  for(let j=0;j<3;j++){
    const events=restart(game,{left:true,kick:true})
    assert.equal(events.find(e=>e.type==='kick')?.kind,'lob')
  }
  assert.deepEqual(game.history,['lob','lob','lob'])
  const save=game.snapshot()
  const copy=Match.restore(JSON.parse(JSON.stringify(save))).setTeams(fixture,1)
  assert.deepEqual(copy.history,game.history)
  assert.notEqual(copy.history,game.history)
  copy.serve(0)
  for(let j=0;j<90&&copy.restart;j++)copy.step(1/60,{})
  assert(!copy.restart)
  assert.deepEqual(copy.history,save.history)
  delete save.history
  assert.deepEqual(Match.restore(save).history,[])
  const duel=create()
  for(let j=0;j<3;j++)restart(duel,{right:true,kick:true},{})
  assert.deepEqual(duel.history,[])
  console.log('CPU movement, kick recognition, restart, saves and local duel passed.')
}finally{Math.random=prev}
