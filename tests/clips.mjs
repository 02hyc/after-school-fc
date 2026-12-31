import assert from 'node:assert/strict'
import {makeComparison} from '../docs/demo-scenes.js'
import {talents} from '../docs/talents.js'

// Each skill clip must actually trigger its own live mechanic. The reference
// player uses the same inputs and the same club with the talent switched off.
for(const [id,talent] of talents.entries()){
  for(const awakened of [false,true]){
    const {lanes,title,caption}=makeComparison(id,awakened)
    assert.equal(title,awakened?talent.awake.tag:talent.skill)
    assert(caption)
    const [ref,star]=lanes
    for(const lane of lanes){
      assert(lane.frames.length>24)
      for(const frame of lane.frames){
        for(const key of ['x','y','bx','by','kick','ready'])assert(Number.isFinite(frame[key]))
      }
    }
    if(!awakened){
      assert.equal(ref.special,-1,talent.key)
      assert(star.special>0,talent.key)
    }
    // Ignore the aura itself. The action must change too.
    const motion=l=>l.frames.map(({awake,...action})=>action)
    assert.notDeepEqual(motion(star),motion(ref),talent.key)
  }
}
const shots=(id,awakened=false)=>makeComparison(id,awakened).lanes
const [normal,counter]=shots(0)
assert.equal(counter.traps,1)
assert.equal(counter.frames.filter(f=>f.effect==='trap').length,18)
assert.equal(normal.kicks[0].kind,'normal')
assert.equal(counter.kicks[0].kind,'lob')
assert(counter.peak>normal.peak)
const [ordinary,chain]=shots(1)
assert.equal(chain.kicks[1].kind,'lob')
assert(chain.kicks[1].tick<ordinary.kicks[1].tick)
assert(chain.peak>ordinary.peak+100)
const [short,extended]=shots(1,true)
assert(short.special<0&&extended.special>0)
assert(!short.kicks.length&&extended.kicks.length===1)
const [kickoff,encore]=shots(2)
assert(Math.abs(encore.cooldown/kickoff.cooldown-.70)<1e-6)
assert.deepEqual(shots(2,true).map(l=>l.reprise.toFixed(1)),['4.0','4.8'])
const [lowBall,bend]=shots(3)
assert(bend.turn>bend.special&&bend.peak>lowBall.peak+70)
assert(bend.frames[bend.turn-1].bx>=bend.mark&&bend.frames[bend.turn-2].bx<bend.mark)
assert(bend.frames[bend.turn].bvy < -500)
assert.equal(shots(3,true)[1].reach-shots(3,true)[0].reach,16)
assert(shots(10)[1].peak>shots(10)[0].peak+80)
assert(shots(10,true)[1].special>0&&!shots(10,true)[0].kicks.length)
for(const hot of [false,true]){
  const [low,chip]=shots(11,hot)
  assert.equal(low.kicks[0].kind,'drive')
  assert.equal(chip.kicks[0].kind,'lob')
  assert(chip.peak>low.peak+120)
  const [ref,wall]=shots(14,hot)
  assert.equal(ref.barrier,hot?1.25:0)
  assert.equal(wall.barrier,hot?1.55:1.25)
  assert(ref.special<0&&wall.special>0)
  const k=wall.special
  assert(wall.frames[k-1].wall>wall.frames[k-1].x)
  assert(wall.frames[k-1].bvx<0&&wall.frames[k].bvx>0&&!wall.frames[k].wall)
  const [run,flash]=shots(16,hot)
  assert(flash.special>0&&run.special<0&&flash.reach-run.reach===34)
  assert(flash.frames.at(-1).x-run.frames.at(-1).x>30)
}
const [miss,pickup]=shots(6,true)
assert(!miss.outcome&&pickup.outcome)
for(const [option,kind] of ['freeze','slow'].entries()){
  const [base,immune]=makeComparison(8,true,option).lanes
  assert.equal(base.frames[0].power.type,kind)
  assert.equal(immune.frames[0].power,null)
  assert(immune.frames.at(-1).x>base.frames.at(-1).x)
}
for(const [id,awake] of [[13,false],[13,true],[17,false],[17,true]]){
  const [regular,accelerated]=shots(id,awake)
  assert(accelerated.kicks[1].tick<regular.kicks[1].tick)
}
assert.equal(shots(17)[1].kicks[1].kind,'lob')
const [body,pulse]=shots(18)
assert(!pulse.kicks.length&&pulse.special>0)
assert(pulse.frames[pulse.special-1].bvx < -950&&pulse.frames[pulse.special].bvx>0)
assert(pulse.frames.at(-1).bx>body.frames.at(-1).bx+150)
const [intercept,earlier]=shots(18,true)
assert.equal(earlier.reach-intercept.reach,16)
assert(earlier.kicks[0].tick<intercept.kicks[0].tick)
const [drive,flash]=shots(19)
assert(flash.kicks[0].tick/180<=.06&&flash.kicks[0].speed>drive.kicks[0].speed)
const [late,combo]=shots(19,true)
assert(late.kicks[0].tick/180>.06&&late.special<0&&combo.special>0)
for(const lane of [combo,flash])assert(lane.frames.some(f=>f.pierced)&&lane.frames.at(-1).bx>485)
for(const lane of [late,drive])assert(lane.frames.at(-1).bx<485)
for(const awake of [false,true]){
  const [jog,dash]=shots(20,awake)
  assert(jog.special<0&&dash.special>0&&dash.frames.at(-1).x>jog.frames.at(-1).x)
}
const [blocked,scored]=shots(21)
assert.equal(blocked.outcome,'被挡')
assert.equal(scored.outcome,'进球')
const [regular,earlyGoal]=shots(21,true)
assert(regular.special<0&&earlyGoal.special>0&&earlyGoal.goalAt>0&&earlyGoal.goalAt<regular.goalAt)
const [low,bounce]=shots(22)
assert.equal(bounce.reach-low.reach,12)
assert(bounce.kicks[0].vy>0&&bounce.rebound>low.rebound)
assert.equal(bounce.bounces.length,2)
const [one,two]=bounce.bounces
assert.equal(bounce.frames[one].bvy,-145)
assert.equal(bounce.frames[two].bvy,-520)
assert(bounce.frames[two].bvx<bounce.frames[two-1].bvx*.7)
const [shortSwing,firstTouch]=shots(22,true)
assert.equal(firstTouch.reach-shortSwing.reach,18)
assert(!shortSwing.kicks.length&&firstTouch.special>0)
for(const awake of [false,true]){
  const {setup,lanes:[arc,beam]}=makeComparison(23,awake)
  assert(awake?setup.vy < -100:setup.vy > 100)
  assert(arc.special<0&&beam.special>0&&beam.peak<arc.peak&&beam.kicks[0].speed>arc.kicks[0].speed)
  const held=beam.frames.filter(f=>f.effect==='pause')
  assert.equal(held.length,22)
  assert(held.every(f=>f.bx===held[0].bx&&f.by===held[0].by&&f.bvx===0))
  assert(beam.frames[beam.special+held.length].bvx>1000)
  const {setup:volley,lanes:[saved,chip]}=makeComparison(24,awake)
  assert(volley.aerial&&(awake?volley.vx===0:volley.vx < -105))
  assert(saved.special<0&&chip.special>0&&chip.peak>saved.peak)
  assert.equal(saved.outcome,'被挡')
  assert.equal(chip.outcome,'进球')
  const {setup:feed,lanes:[single,double]}=makeComparison(25,awake)
  assert(awake?feed.x<480:feed.x>480)
  assert(single.special<0&&double.special>0)
  assert.equal(double.kicks.length,2)
  assert.equal(double.cooldown,awake ? .045 : .09)
  assert(double.kicks[1].tick<single.kicks[1].tick)
  const {setup:ratio,lanes:[plain,split],hz}=makeComparison(26,awake)
  assert.equal(ratio.dir,awake?1:0)
  assert(plain.special<0&&split.special>0&&split.kicks[0].kind==='lob')
  const start=split.frames[split.kicks[0].tick].bx
  assert.equal(split.mark,start+(886-start)*.7)
  assert.equal(plain.mark,split.mark)
  assert.equal(plain.turn,-1)
  const last=split.frames[split.turn-1],next=split.frames[split.turn]
  assert(last.bx>=split.mark&&last.bx-split.mark<split.kicks[0].speed/hz)
  assert(last.by<300&&next.bvy>last.bvy&&next.bvx>1.11*last.bvx)
}
// The four spirit drills use the same trajectory and effect timing as a match.
const [volley,slam]=shots(27)
assert(slam.special>0&&slam.kicks[0].vy>volley.kicks[0].vy)
assert(slam.ground>0&&slam.ground<volley.ground&&slam.rebound>volley.rebound)
const [lowMiss,lowSlam]=shots(27,true)
assert(lowSlam.frames[0].y>410&&lowSlam.reach===lowMiss.reach+16)
assert(!lowMiss.kicks.length&&lowSlam.special>0&&lowSlam.kicks[0].vy>0)
for(const awake of [false,true]){
  const {setup:dash,lanes:[jog,haste]}=makeComparison(28,awake)
  assert.equal(dash.dir,awake?0:-1)
  assert(jog.special<0&&haste.special>0)
  assert.equal(jog.rewind,-1)
  assert(haste.rewind>haste.special)
  const origin=haste.frames[haste.special].anchor
  assert(haste.frames[haste.rewind-1].x-origin>45)
  assert(Math.abs(haste.frames[haste.rewind].x-origin)<1)
  const {lanes:[before,after]}=makeComparison(29,awake)
  assert.equal(before.frames[0].opponentX,after.frames[0].opponentX)
  assert.equal(before.frames.at(-1).opponentPower?.type,awake?'slow':undefined)
  assert.equal(after.frames.at(-1).opponentPower.type,awake?'freeze':'slow')
  assert(after.special>0&&before.frames.at(-1).opponentX>after.frames.at(-1).opponentX)
  // The first simulation tick moves both players before the kick connects.
  if(awake)assert.equal(after.frames.at(-1).opponentX,after.frames[after.special].opponentX)
  const {setup:fire,lanes:[ground,cannon]}=makeComparison(30,awake)
  assert(awake?fire.x>480:fire.x<480)
  assert(ground.special<0&&cannon.special>0&&cannon.peak>ground.peak)
  assert.equal(ground.outcome,'被挡')
  assert.equal(cannon.outcome,'进球')
}
// Both artist comparisons must isolate the named trigger, even when the
// ordinary player already has a passive and an unawakened skill.
const marks=talents.slice(31,42).map(t=>t.awake.symbol)
assert.equal(new Set(marks).size,11)
for(const awake of [false,true]){
  const demo=id=>{
    const {setup,lanes:[base,artist],hz}=makeComparison(id,awake)
    if(awake&&[36,37].includes(id))assert(base.special>0,setup.kind)
    else assert.equal(base.special,-1,setup.kind)
    assert(artist.special>0,setup.kind)
    return {setup,base,artist,hz}
  }
  const lamp=demo(31)
  assert.equal(lamp.setup.behind,!awake)
  assert(lamp.artist.kicks[0].speed>lamp.base.kicks[0].speed)
  const encore=demo(32)
  assert.equal(encore.setup.x>480,!awake)
  assert.equal(encore.artist.reach-encore.base.reach,31)
  assert.equal(encore.base.kicks.length,0)
  assert.equal(encore.artist.kicks[0].kind,'lob')
  assert(encore.artist.kicks[0].tick<=.2*encore.hz+1)
  assert.equal(encore.artist.cooldown,.095)
  const cat=demo(33)
  if(awake){
    assert(cat.artist.frames[0].vy>0)
    assert.equal(cat.artist.reach-cat.base.reach,22)
    assert.equal(cat.base.kicks.length,0)
  }else{
    assert(cat.artist.frames[0].vy<0)
    assert(cat.artist.kicks[0].vy<0&&cat.base.kicks[0].vy>0)
  }
  const bass=demo(34)
  assert.equal(bass.setup.x>480,awake)
  assert.equal(bass.artist.frames.at(-1).opponentPower.type,'slow')
  assert(bass.artist.frames.at(-1).opponentX<bass.base.frames.at(-1).opponentX)
  const beat=demo(35)
  assert.equal(beat.setup.bounce,!awake)
  assert(beat.artist.ground>0&&beat.artist.ground<beat.base.ground)
  assert(beat.artist.rebound>beat.base.rebound+30)
  const {artist,base}=demo(36)
  const factor=l=>Math.round(100*l.frames[l.crossing].bvx/l.frames[l.crossing-1].bvx)
  assert(artist.crossing>0&&artist.crossing===base.crossing)
  assert(artist.frames[artist.crossing-1].bx>480&&artist.frames[artist.crossing].bx<=480)
  assert.equal(factor(artist),awake?49:57)
  assert.equal(factor(base),awake?57:100)
  const muted=demo(37)
  assert.equal(muted.artist.traps,awake?2:1)
  assert.equal(muted.base.traps,awake?1:0)
  assert.equal(muted.artist.frames.filter(f=>f.effect==='trap').length,awake?66:33)
  if(awake)assert(muted.artist.frames.some(f=>f.awake&&f.effect==='trap'))
  const sun=demo(38)
  assert.equal(sun.setup.intercept,!awake)
  assert(sun.artist.frames.at(-1).x-sun.base.frames.at(-1).x>55)
  const wave=demo(39)
  assert.equal(wave.setup.vx<0,!awake)
  assert(wave.artist.peak-wave.base.peak>60)
  const flash=demo(40)
  assert.equal(flash.setup.jumping,!awake)
  assert(flash.artist.kicks[0].speed>flash.base.kicks[0].speed*1.2)
  const synth=demo(41)
  assert.equal(synth.setup.dir,awake?0:-1)
  assert(synth.artist.peak>180)
  assert(synth.artist.frames.at(-1).x-synth.base.frames.at(-1).x>(awake?120:35))
}
console.log('PASS '+talents.length+' skill and awakening comparisons, including timing, immunity and rebounds')
