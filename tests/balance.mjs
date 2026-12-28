// Run with node tests/balance.mjs. No browser, profile, or network required.
import assert from 'node:assert/strict'
import {Match} from '../docs/match.js'
import {completeRound,createCup,simulateScore,validCup} from '../docs/cup.js'
import {cupTeams,matchTeams,ratings,metrics,styles} from '../docs/strength.js'
import {cupVenue} from '../docs/grounds.js'
import {squads} from '../docs/roster.js'

assert.equal(ratings.length,52)
assert.equal(ratings.length,squads.length)
assert.equal(new Set(ratings.map(t=>metrics.map(k=>t[k]).join(','))).size,52)
for(const t of ratings){
  assert(styles[t.style])
  assert(metrics.every(key=>t[key]>=60&&t[key]<=99))
  const home=matchTeams([t.id,(t.id+1)%52],t.id,t.climate,0,false)[0]
  assert(home.homeGain>0&&home.weatherGain>0)
  assert.equal(home.base+home.homeGain+home.weatherGain,home.overall)
}
const rng=seed=>()=>((seed=seed*48271%2147483647)/2147483647)
function trials(host,climate){
  const fixture=matchTeams([20,1],host,climate,0,false)
  const rand=rng(2107),n=100000
  let wins=0
  for(let i=0;i<n;i++){
    const [a,b]=simulateScore(fixture,false,rand)
    if(a>b)wins++
  }
  return wins/n
}
const neutral=trials(null,'rain'),home=trials(20,'rain'),snow=trials(20,'snow')
assert(neutral>0&&neutral<home&&home<snow&&snow<.5)
console.log('Bodø wins vs Bayern, same seeds, form off:',{neutral,home,snow})

const original=Math.random
try{
  Math.random=rng(832211)
  let rounds=0,surges=0
  for(let team=0;team<36;team++){
    const cup=createCup(team,team%18)
    while(cup.status==='active'){
      const pair=cupTeams(cup),copy=JSON.parse(JSON.stringify(cup))
      assert.deepEqual(cupTeams(copy),pair)
      const v=cupVenue(cup)
      for(const side of pair){
        assert.equal(side.base+side.homeGain+side.weatherGain+side.formGain+side.surgeGain,side.overall)
        assert.equal(side.weatherMatch,side.climate===v.climate)
        if(side.surgeGain)surges++
      }
      if(cup.round===16)assert(pair.every(t=>!t.isHome&&t.homeGain===0))
      else assert.equal(pair.filter(t=>t.isHome).length,1)
      const match=new Match(1,pair.map(t=>squads[t.id][2]),true,pair)
      for(let i=0;i<90;i++)match.step(1/60,{right:true,kick:true})
      const snap=JSON.parse(JSON.stringify(match.snapshot()))
      const restored=Match.restore(snap).setTeams(cupTeams(copy),1)
      assert.equal(restored.time,match.time)
      assert.deepEqual(restored.attributes,match.attributes)
      assert.deepEqual(restored.plan,match.plan)
      restored.serve(1)
      assert.deepEqual(restored.players.map(p=>p.attributes),match.attributes)
      const r=cup.round
      completeRound(cup,[8,1])
      assert.deepEqual(cup.rounds[r].find(g=>g.a===team).score,[8,1])
      assert(validCup(cup));rounds++
    }
    assert.equal(cup.champion,team)
  }
  assert(surges>0)
  console.log('Tournament, fixture, snapshot and neutral-final checks passed.',{rounds,surges})
}finally{Math.random=original}
