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
const alumni=profiles.slice(0,22).map((_,i)=>({xp:i*23+1}))
loadCareer(alumni)
assert.deepEqual(career.slice(0,22).map(c=>c.xp),alumni.map(c=>c.xp))
assert.equal(profiles.length,42)
assert.equal(talents.length,profiles.length)
for(const [id,key,world] of [[22,'yui','youth'],[23,'mikuru','haruhi'],[24,'kanna','cafe'],[25,'nozomi','cafe'],[26,'nanami','academy']]){
  assert.equal(talents[id].key,key)
  assert.equal(career[id].xp,0)
  assert.equal(groundOf(id),world)
  assert.equal(friendVenue([{team:2,person:id},{team:7,person:1}],defaultRules).key,world)
  const cup=createCup(2,id)
  assert(validCup(JSON.parse(JSON.stringify(cup))))
  assert.equal(cup.avatars[cup.team],id)
  const game=new Match(2.5).setRoster([id,1],'clear')
  assert.equal(Match.restore(game.snapshot()).players[0].hero,key)
  career[id].xp=100
  assert(titleOf(id))
  titles.add(titleOf(id))
}
assert.equal(titles.size,9)

const previous=profiles.slice(0,27).map((_,id)=>({xp:77+id,goals:5*id}))
loadCareer(previous)
assert.deepEqual(career.slice(0,27).map(c=>c.xp),previous.map(c=>c.xp))
const spirits=['tohka','kurumi','yoshino','kotori']
assert.deepEqual(talents.slice(27,31).map(t=>t.key),spirits)
assert.equal(parks.length,17)
for(const [offset,key] of spirits.entries()){
  const id=27+offset
  assert.equal(career[id].xp,0)
  assert.equal(profiles[id].work,'约会大作战')
  assert.equal(groundOf(id),'spirits')
  const players=[{team:2,person:id},{team:7,person:19}]
  assert.equal(friendVenue(players,defaultRules).title,'天宫市')
  assert.equal(friendVenue(players,{venue:'guest'}).key,'academy')
  assert.equal(friendVenue(players,{venue:'neutral',ground:'spirits'}).key,'spirits')
  const cup=createCup(2,id)
  assert(validCup(JSON.parse(JSON.stringify(cup))))
  assert.equal(cup.avatars[cup.team],id)
  const game=new Match(2.5).setRoster([id,19],'stars')
  assert.equal(Match.restore(game.snapshot()).players[0].hero,key)
  career[id].xp=100
  assert(titleOf(id))
  titles.add(titleOf(id))
}
assert.equal(titles.size,13)
const bands=['tomori','anon','rana','soyo','taki','sakiko','mutsumi','uika','umiri','nyamu','miku']
const saves=profiles.slice(0,31).map((p,i)=>({xp:51+i,goals:i*2}))
loadCareer(saves)
assert.deepEqual(career.slice(0,31).map(p=>p.xp),saves.map(p=>p.xp))
assert.deepEqual(talents.slice(31).map(t=>t.key),bands)
for(const [offset,key] of bands.entries()){
  const id=offset+31
  const ground=offset<5?'mygo':offset<10?'mujica':'miku'
  assert.equal(career[id].xp,0)
  assert.equal(groundOf(id),ground)
  const players=[{team:2,person:id},{team:1,person:0}]
  assert.equal(friendVenue(players,defaultRules).key,ground)
  assert.equal(friendVenue(players.reverse(),{venue:'guest'}).key,ground)
  assert.equal(friendVenue(players,{venue:'neutral',ground}).key,ground)
  const cup=createCup(2,id)
  assert.equal(cup.avatars[2],id)
  assert.equal(new Set(cup.avatars).size,36)
  assert(validCup(JSON.parse(JSON.stringify(cup))))
  const m=new Match(1).setRoster([id,0],venue(ground).climate)
  assert.equal(Match.restore(m.snapshot()).players[0].hero,key)
  career[id].xp=100
  assert(titleOf(id))
  titles.add(titleOf(id))
}
assert.equal(titles.size,24)
console.log('PASS 42 players, 17 venues, band and singer lineups, old IDs, saves, friend and cup matches')
