import assert from 'node:assert/strict'
import {Match} from '../docs/match.js'
import {matchTeams} from '../docs/strength.js'

const dt=1/180
const fixture=matchTeams([2,7],null,'clear',0,false)
const create=(level=2)=>new Match(level,['speed','strike'],true,fixture)
const copy=game=>Match.restore(JSON.parse(JSON.stringify(game.snapshot()))).setTeams(fixture)

function serve(game,duo=false){
  game.serve(0)
  game.ai.think=0
  const kick=game.step(dt,{},duo?{kick:true,right:true}:undefined).find(e=>e.type==='kick')
  return kick.kind
}

const original=Math.random
try {
  // A low or high random stream must not cause an endless streak of
  // missed chances, repeated high set pieces or missed defensive jumps.
  for(const value of [.01,.99]){
    Math.random=()=>value
    const game=create()
    const kinds=Array.from({length:18},()=>serve(game))
    assert(kinds.includes('lob')&&kinds.includes('normal'))
    assert(kinds.every((k,i)=>k!=='lob'||kinds[i-1]!=='lob'))
    const resumed=copy(game)
    assert.deepEqual(game.ai.cadence,resumed.ai.cadence)
    assert.notEqual(game.ai.cadence,resumed.ai.cadence)
    for(let i=0;i<14;i++)assert.equal(serve(game),serve(resumed))
    const bad=game.snapshot()
    bad.ai.cadence.jump=-1
    assert.throws(()=>Match.restore(bad))

    // Same position and observed events produce the same decisions,
    // independently of the goal difference.
    const reverse=copy(game)
    game.score=[0,7];reverse.score=[7,0]
    let missed=false,kicks=0
    for(let i=0;i<20;i++){
      for(const g of [game,reverse]){
        Object.assign(g.players[1],{x:535,y:445,vx:0,vy:0})
        Object.assign(g.ball,{x:482,y:420,vx:140,vy:0})
        g.readPlay()
        assert(Math.abs(g.ai.think/g.plan.delay-1)<.04)
      }
      assert.deepEqual(game.ai,reverse.ai)
      if(game.ai.shoot)kicks++
      assert(!(missed&&!game.ai.shoot))
      missed=!game.ai.shoot
    }
    assert(kicks>12&&kicks<20)
    const jumps=[]
    for(let i=0;i<16;i++){
      Object.assign(game.players[1],{x:535,y:445,vx:0,vy:0,jumpBuffer:0})
      Object.assign(game.ball,{x:400,y:415,vx:700,vy:-735})
      game.ai.jumpWait=0
      game.readPlay()
      jumps.push(game.players[1].jumpBuffer>0)
    }
    assert(jumps.includes(false))
    assert(jumps.every((ok,i)=>!i||ok||jumps[i-1]))
    const duel=create()
    // A human using keyboard 2 is still free to repeat the same shot.
    for(let i=0;i<5;i++){
      assert.equal(serve(duel,true),'lob')
      duel.held[1].kick=false
    }
    assert.equal(duel.ai.cadence,null)
    for(const level of [-1,0,1,1.5]){
      const lower=create(level)
      lower.readPlay()
      serve(lower)
      assert.equal(lower.ai.cadence,null)
    }
  }
  const legacy=create().snapshot()
  delete legacy.ai.cadence
  const upgraded=Match.restore(legacy).setTeams(fixture)
  assert.equal(upgraded.ai.cadence,null)
  upgraded.readPlay()
  assert(upgraded.ai.cadence)
} finally { Math.random=original }
console.log('PASS expert decision cadence, restart variety, save migration, score independence and two-player isolation')
