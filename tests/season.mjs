import assert from 'node:assert/strict'
import {createCup,completeRound,validCup} from '../docs/cup.js'
import {cupTeams,matchTeams} from '../docs/strength.js'
import {Match} from '../docs/match.js'
import {tickRhythm} from '../docs/rhythm.js'
import {trainingDue,gamesPlayed,offer,train,restoreCourses,applyTraining,counts} from '../docs/training.js'
import {levelOf,progressOf,award,career,loadCareer,titleOf} from '../docs/career.js'

const clone=x=>JSON.parse(JSON.stringify(x))
const teamPair=matchTeams([2,1],null,'clear',0,false)
const friendly=()=>new Match(1,['speed','strike'],true,teamPair).setRoster([0,1],'clear')
function season(route,playoff){
  const cup=createCup(2,0)
  let awards=0
  while(cup.status==='active'){
    const n=gamesPlayed(cup)
    if(trainingDue(cup)){
      const options=offer(cup)
      assert.equal(options.length,3)
      assert.equal(new Set(options.map(t=>t.id)).size,3)
      const copy=clone(cup)
      restoreCourses(copy)
      assert.deepEqual(offer(copy),options)
      const choice=options.find(o=>o.lane===route)||options[0]
      assert(!train(cup,'invalid'))
      assert(train(cup,choice.id))
      assert(!train(cup,choice.id),'no duplicate training from the same award')
      assert.equal(cup.training.at(-1).after,n)
      awards++
    }
    const pair=cupTeams(cup),game=new Match(1,undefined,true,pair).setRoster([0,1])
    applyTraining(game,cup)
    game.step(.02,{right:true,kick:true})
    const reload=Match.restore(clone(game.snapshot())).setTeams(pair)
    applyTraining(reload,cup)
    assert.deepEqual(reload.players[0].attributes,game.players[0].attributes)
    assert.deepEqual(reload.players[1].attributes,new Match(1,undefined,true,pair).players[1].attributes)
    assert.equal(reload.players[0].attributes.fastBreak,counts(cup)[0]>=2)
    assert.equal(reload.players[0].attributes.resistant,counts(cup)[2]>=2)
    const score=playoff&&cup.round<8?(cup.round<4?[3,2]:[2,3]):[8,0]
    completeRound(cup,score)
    assert(validCup(cup))
  }
  assert(!trainingDue(cup))
  assert.equal(awards,Math.floor(gamesPlayed(cup)/2))
  assert.equal(awards,new Set((cup.training||[]).map(c=>c.id)).size)
  return [awards,gamesPlayed(cup)]
}
const original=Math.random
let seed=52187
Math.random=()=>((seed=seed*48271%2147483647)/2147483647)
try{
  for(let lane=0;lane<3;lane++){
    assert.deepEqual(season(lane,false),[7,15])
    let route
    for(let t=0;t<20;t++){route=season(lane,true);if(route[1]===17)break}
    assert.deepEqual(route,[8,17])
  }
  const legacy=createCup(0,1)
  for(let i=0;i<6;i++)completeRound(legacy,[8,1])
  restoreCourses(legacy)
  assert(trainingDue(legacy))
  const options=offer(legacy)
  assert(train(legacy,options[0].id))
  legacy.training.push({id:'broken',after:8})
  restoreCourses(legacy)
  assert.equal(legacy.training.length,1)
  assert(!trainingDue(legacy))
  const snap=friendly().snapshot()
  for(const k of ['formState','roster','climate','history','rhythm'])delete snap[k]
  const g=Match.restore(snap).setTeams(teamPair).setRoster([7,3])
  assert.equal(g.time,60)
  assert.equal(g.players[1].hero,'kurisu')
  for(let j=0;j<9;j++)g.emit('skill',0)
  g.emit('kick',0)
  g.emit('goal',1)
  assert.equal(g.rhythm[0].energy,100)
  g.serve(1);g.score=[0,1]
  g.step(.04,{})
  assert.equal(g.rhythm[0].seconds,0,'restarts preserve charge')
  g.step(.04,{kick:true})
  assert(g.rhythm[0].seconds>5.9)
  const resumed=Match.restore(clone(g.snapshot())).setTeams(teamPair)
  assert.deepEqual(resumed.rhythm,g.rhythm)
  const cold=friendly(),hot=friendly()
  hot.rhythm[0].seconds=2
  for(const m of [cold,hot]){
    m.formState.players[0].cooldown=1
    m.move(0,1,true)
  }
  assert(hot.players[0].vx>cold.players[0].vx&&hot.players[0].ready<cold.players[0].ready)
  assert(hot.formState.players[0].cooldown<cold.formState.players[0].cooldown)
  for(let j=0;j<1100;j++)tickRhythm(resumed,1/180)
  for(let j=0;j<30;j++)resumed.emit('kick',0)
  assert(resumed.rhythm[0].used&&resumed.rhythm[0].seconds===0&&resumed.rhythm[0].energy===0)
  assert.equal(resumed.rhythm[1].used,false)
  loadCareer()
  const before=friendly().attributes
  for(let i=0;i<80;i++)award(0,3,true,4,i===1,i===3)
  assert.equal(levelOf(0),20)
  assert.equal(career[0].cups,1)
  assert.equal(levelOf(1),1)
  const copy=clone(career)
  loadCareer(copy)
  assert.deepEqual(career,copy)
  assert(titleOf(0).includes('传奇'))
  assert(progressOf(0).earned===progressOf(0).needed)
  assert.deepEqual(friendly().attributes,before)
  loadCareer([{xp:-1000,games:NaN,goals:'bad'}])
  assert.equal(levelOf(0),1)
  console.log('PASS 15/17-game paths, training, no re-rolls, career, legacy saves and one awakening per match')
}finally{Math.random=original}
