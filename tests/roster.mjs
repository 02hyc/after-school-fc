import assert from 'node:assert/strict'
import {profiles} from '../docs/profiles.js'
import {talents} from '../docs/talents.js'
import {career,loadCareer,titleOf} from '../docs/career.js'
import {createCup,validCup} from '../docs/cup.js'
import {groundOf,parks,venue} from '../docs/grounds.js'
import {friendVenue,defaultRules} from '../docs/friend-rules.js'
import {Match} from '../docs/match.js'

const original=['yukino','kazusa','setsuna','kurisu','okabe','mayuri','haruhi','yuki','rea','akira','meiya','sumika','natsume','mitsuha','ed','hachiman','asuna','kirito']
assert.deepEqual(talents.slice(0,18).map(t=>t.key),original)
const saved=original.map((_,id)=>({xp:200+id,goals:10+id}))
loadCareer(saved)
assert.deepEqual(career.slice(0,18).map(c=>c.goals),saved.map(c=>c.goals))
assert(career.slice(18).every(c=>c.xp===0))
assert(olderIsValid())
function olderIsValid(){
  const m=new Match(1).setRoster([16,17],'stars')
  return Match.restore(m.snapshot()).players.map(p=>p.hero).join(',')==='asuna,kirito'
}
const additions=['gojo','yuji','megumi','nobara']
const titles=new Set()
assert(parks.includes('academy'))
for(const [i,key] of additions.entries()){
  const id=18+i
  assert.equal(talents[id].key,key)
  assert.equal(profiles[id].work,'咒术回战')
  assert.equal(groundOf(id),'academy')
  const fixture=[{team:2,person:id},{team:7,person:0}]
  assert.equal(friendVenue(fixture,defaultRules).key,'academy')
  assert.equal(venue(groundOf(id)).title,'高专训练场')
  const cup=createCup(2,id)
  assert(validCup(JSON.parse(JSON.stringify(cup))))
  assert.equal(cup.avatars[cup.team],id)
  const m=new Match(1).setRoster([id,0],'breeze')
  assert.equal(Match.restore(m.snapshot()).players[0].hero,key)
  career[id].xp=100
  assert(titleOf(id))
  titles.add(titleOf(id))
}
assert.equal(titles.size,4)
console.log('PASS previous roster IDs and career saves, academy lineups, venues, cups and match snapshots')
