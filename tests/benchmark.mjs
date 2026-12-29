// Optional paired 60-second fixtures. Run node tests/benchmark.mjs 6 261230
// for 936 pairs. These are scripted opponents, not predictions of player win rates.
import assert from 'node:assert/strict'
import {Match} from '../docs/match.js'
import {matchTeams,legacyTrait,ratings} from '../docs/strength.js'
import {climates} from '../docs/grounds.js'
import {talents} from '../docs/talents.js'
const start=performance.now()
const batches=Number(process.argv[2]||1),seed=Number(process.argv[3]||261230)
assert(Number.isSafeInteger(batches)&&batches>0)
assert(Number.isSafeInteger(seed)&&seed>0&&seed<2147483647)
const rng=n=>()=>((n=n*48271%2147483647)/2147483647)
const schedule=rng(seed)
function shuffle(n){
  const a=Array.from({length:n},(_,i)=>i)
  for(let i=n-1;i>0;i--){
    const j=Math.floor(schedule()*(i+1))
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}

// Decisions use the visible ball and players only, never CPU inputs or internal plans.
// Sample every six frames (100 ms) and hold the resulting keys until the next update.
function keys(m,mode,salt){
  const [p,q]=m.players,b=m.ball
  const gap=b.x-p.x
  const t=Math.max(.04,Math.min(.19,Math.abs(gap)/1200))
  const x=b.x+b.vx*t,y=b.y+b.vy*t+630*t*t
  const high=y<345
  const close=gap>-15&&gap<125+Math.max(0,-b.vx*.11)
  const chance=close&&y>p.y-113
  const jump=p.y===445&&Math.abs(x-p.x)<103&&y>228&&y<362
  const restart=m.restart?.player===0
  let aim=x-(high?22:50),shot,block=jump,kick=chance||restart
  switch(mode){
    case 'chase':
      // Run up to challenge, usually drive through low balls.
      aim=x-24
      shot=restart?(salt<.7?1:0):1
      break
    case 'press':
      // Contest midfield, lift the ball behind a close opponent, and track lobs.
      if(b.vx<0&&b.y<295&&b.x>p.x)aim=Math.min(aim,b.x+b.vx*.45-45)
      shot=q.y<415?1:(q.x-b.x<205||salt<.34)?-1:salt<.68?0:1
      break
    case 'guard':
      // Sit near the line, clear with a lob, sometimes challenge outside the box.
      aim=Math.min(x-43,b.x<285?190:105)
      shot=salt<.78?-1:0
      block=jump&&x<275
      break
  }
  aim=Math.min(894,Math.max(63,aim))
  const dir=kick?shot:Math.abs(p.x-aim)>14?Math.sign(aim-p.x):0
  return {left:dir<0,right:dir>0,jump:block&&!restart,kick}
}
function play(f,level){
  // Left-side tactical variation has a separate stream. Extra CPU random calls do
  // not alter the left player's choices at a given frame.
  const select=rng(f.seed+1)
  const original=Math.random
  Math.random=rng(f.seed)
  try{
    const m=new Match(level,f.ids.map(legacyTrait),true,f.teams).setRoster(f.people,f.climate)
    assert.equal(m.cpu.level,level,'Requested difficulty is not available in this build')
    assert.equal(m.time,60)
    let frame=0,buttons={},kicks=0
    while(m.phase!=='end'){
      if(frame++>60*300)throw Error('Timeout in '+JSON.stringify(f))
      if(m.phase!=='play'||m.restart?.player===1)buttons={}
      else if((frame-1)%6===0)buttons=keys(m,f.mode,select())
      for(const e of m.step(1/60,buttons))if(e.type==='kick'&&e.player===1)kicks++
    }
    assert.equal(m.time,0)
    const [against,goals]=m.score
    return {goals,against,diff:goals-against,kicks}
  }finally{Math.random=original}
}
const all=[],modes=['chase','press','guard'],weather=Object.keys(climates)
for(let b=0;b<batches;b++)for(const mode of modes){
  // Rotate all 52 teams through BOTH positions once for each style.
  const a=shuffle(ratings.length),people=shuffle(talents.length)
  for(let i=0;i<a.length;i++){
    const ids=[a[i],a[(i+1)%a.length]]
    const climate=weather[Math.floor(schedule()*weather.length)]
    const seed=1+Math.floor(schedule()*2147483644)
    const teams=matchTeams(ids,null,climate,seed,true)
    const f={ids,teams,mode,seed,climate,people:[people[i%people.length],people[(i+7)%people.length]]}
    const expert=play(f,2),master=play(f,2.5)
    if(!i){
      assert.deepEqual(play(f,2),expert,'Non-repeatable expert result')
      assert.deepEqual(play(f,2.5),master,'Non-repeatable master result')
    }
    all.push({mode,expert,master})
  }
}
const avg=(rows,fn)=>rows.reduce((sum,x)=>sum+fn(x),0)/rows.length
const fix=x=>+x.toFixed(3)
function summary(rows,k){
  const games=rows.map(x=>x[k]),w=games.filter(x=>x.diff>0).length,d=games.filter(x=>x.diff===0).length
  return {matches:games.length,W:w,D:d,L:games.length-w-d,winPct:fix(100*w/games.length),
    goals:fix(avg(games,x=>x.goals)),against:fix(avg(games,x=>x.against)),GD:fix(avg(games,x=>x.diff)),
    kicks:fix(avg(games,x=>x.kicks))}
}
console.log('All results from CPU perspective. Seed',seed,'Batches',batches)
const table={}
for(const label of [...modes,'combined']){
  const rows=label==='combined'?all:all.filter(x=>x.mode===label)
  for(const level of ['expert','master'])table[label+' '+level]=summary(rows,level)
}
console.table(table)
const delta=all.map(x=>x.master.diff-x.expert.diff)
const mean=avg(delta,x=>x),se=Math.sqrt(avg(delta,x=>(x-mean)**2)/(all.length-1))
console.log({pairs:all.length,masterGDBetter:delta.filter(x=>x>0).length,
  unchanged:delta.filter(x=>x===0).length,worse:delta.filter(x=>x<0).length,
  meanPairedGD:fix(mean),se:fix(se),elapsedSeconds:fix((performance.now()-start)/1000)})
