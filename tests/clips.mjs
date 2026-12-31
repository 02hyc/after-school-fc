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
    assert.notDeepEqual(star.frames,ref.frames,talent.key)
  }
}
const shots=(id,awakened=false)=>makeComparison(id,awakened).lanes
const [normal,counter]=shots(0)
assert(counter.kicks[0].speed>normal.kicks[0].speed&&counter.peak<normal.peak)
const [short,extended]=shots(1,true)
assert(short.special<0&&extended.special>0)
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
const [intercept,earlier]=shots(18,true)
assert.equal(earlier.reach-intercept.reach,16)
assert(earlier.special>0&&earlier.special<intercept.special)
const [drive,flash]=shots(19)
assert(flash.kicks[0].tick/180<=.06&&flash.kicks[0].speed>drive.kicks[0].speed)
const [late,combo]=shots(19,true)
assert(late.kicks[0].tick/180>.06&&late.special<0&&combo.special>0)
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
const [shortSwing,firstTouch]=shots(22,true)
assert.equal(firstTouch.reach-shortSwing.reach,18)
assert(!shortSwing.kicks.length&&firstTouch.special>0)
for(const awake of [false,true]){
  const {setup,lanes:[arc,beam]}=makeComparison(23,awake)
  assert(awake?setup.vy < -100:setup.vy > 100)
  assert(arc.special<0&&beam.special>0&&beam.peak<arc.peak&&beam.kicks[0].speed>arc.kicks[0].speed)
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
  assert(plain.special<0&&split.special>0&&split.kicks[0].speed>plain.kicks[0].speed)
  const start=split.frames[split.kicks[0].tick].bx
  assert.equal(split.mark,start+(886-start)*.7)
  assert.equal(plain.mark,split.mark)
  assert(plain.ground>0&&split.ground>0)
  assert(Math.abs(plain.frames[plain.ground].bx-split.mark)>40)
  // The target is continuous, contact happens on the nearest simulation tick.
  assert(Math.abs(split.frames[split.ground].bx-split.mark)<=split.kicks[0].speed/(2*hz))
  assert(split.frames[split.ground+1].by<426)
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
  assert(haste.frames.at(-1).x-jog.frames.at(-1).x>70)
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
    assert.equal(base.special,-1,setup.kind)
    assert(artist.special>0,setup.kind)
    return {setup,base,artist,hz}
  }
  const lamp=demo(31)
  assert.equal(lamp.setup.behind,!awake)
  assert(lamp.artist.kicks[0].speed>lamp.base.kicks[0].speed)
  const encore=demo(32)
  assert.equal(encore.setup.x>480,!awake)
  assert(encore.artist.kicks[1].tick<encore.base.kicks[1].tick)
  assert.equal(encore.artist.cooldown,awake?.055:.1)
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
  const {setup,artist,base,hz}=demo(36)
  assert.equal(setup.dir,awake?1:0)
  assert(base.ground>0&&artist.ground>0)
  assert.equal(artist.mark,(artist.frames[artist.kicks[0].tick].bx+886)/2)
  assert(Math.abs(artist.frames[artist.ground].bx-artist.mark)<=artist.kicks[0].speed/(2*hz))
  assert(Math.abs(base.frames[base.ground].bx-artist.mark)>100)
  const muted=demo(37)
  assert.equal(muted.setup.running,awake)
  assert.equal(muted.setup.dir,awake?1:0)
  assert(muted.artist.peak<muted.base.peak&&muted.artist.kicks[0].speed>muted.base.kicks[0].speed)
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
