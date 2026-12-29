import assert from 'node:assert/strict'
import {createCup, completeRound, validCup} from '../docs/cup.js'
import {reviewState, roundMatches, fixtures, ties, tree} from '../docs/results.js'

const cup=createCup(7,22)
assert.equal(reviewState(cup).tab,3)
assert.match(tree(cup,0,''),/对阵尚未确定/)
const playerTie=(state,stage)=>ties(state,stage).find(t=>t.first.a===state.team)
const clone=value=>JSON.parse(JSON.stringify(value))

// Every club plays once per round. The away player's goals belong on the right.
let awayGames=0
for(let r=0;r<8;r++){
  assert(roundMatches(cup,r).every(row=>row.score===null))
  assert.equal((fixtures(cup,r).match(/>VS</g)||[]).length,18)
  completeRound(cup,[10,2])
  const before=clone(cup)
  const matches=roundMatches(cup,r)
  assert.equal(matches.length,18)
  assert.equal(new Set(matches.flatMap(row=>[row.home,row.away])).size,36)
  assert(matches[0].mine)
  for(const {a,b,score,home} of cup.rounds[r]){
    const row=matches.find(row=>row.home===home)
    assert.equal(row.away,a===home?b:a)
    assert.deepEqual(row.score,home===a?score:[score[1],score[0]])
    if(row.mine&&home!==a)awayGames++
  }
  assert.deepEqual(cup,before)
  assert.deepEqual(reviewState(cup,null,r),{tab:0,ko:r===7?1:0,round:r})
}
assert.equal(awayGames,4)
assert.equal(cup.round,10) // top eight bypass both play-off legs
assert.deepEqual(reviewState(cup),{tab:2,ko:1,round:7})
assert.equal(playerTie(cup,1).total,null)
assert.equal(playerTie(cup,1).victor,null)
completeRound(cup,[3,1])
const half=playerTie(cup,1)
assert.deepEqual(half.total,[3,1])
assert.notEqual(half.first.home,half.second.home)
assert.equal(half.second.score,null)
assert.equal(half.victor,null)
assert.equal(reviewState(cup,{round:11}).ko,1)

const eliminated=clone(cup)
completeRound(eliminated,[1,3],[3,5])
assert.equal(eliminated.status,'out')
assert.equal(reviewState(eliminated).ko,1)
assert.equal(playerTie(eliminated,1).victor,half.first.b)
completeRound(cup,[1,3],[5,3])
const tie=playerTie(cup,1)
assert.deepEqual(tie.first.score,[3,1])
assert.deepEqual(tie.second.score,[1,3])
assert.deepEqual(tie.total,[4,4])
assert.deepEqual(tie.pens,[5,3])
assert.equal(tie.victor,cup.team)
assert.equal(reviewState(cup,null,11).ko,1)
assert.equal(reviewState(cup).ko,2)
assert.match(tree(cup,1,''),/点球 5 – 3/)

while(cup.round<16)completeRound(cup,[2,0])
completeRound(cup,[1,1],[4,3])
assert.equal(cup.status,'champion')
assert.equal(reviewState(cup).ko,4)
const saved=clone(cup)
const final=playerTie(cup,4)
assert.equal(final.second,null)
assert.deepEqual(final.total,[1,1])
assert.deepEqual(final.pens,[4,3])
assert.doesNotMatch(tree(cup,4,''),/首回合|次回合/)
assert.match(fixtures(cup,'mine'),/点 4 – 3/)
assert.deepEqual(cup,saved)
assert(validCup(cup))
console.log('PASS 144 league matches, home and away scores, knockout review, penalty decisions and single-leg final')
