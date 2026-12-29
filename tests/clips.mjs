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
console.log('PASS '+talents.length+' skill and awakening comparisons, including timing, immunity and rebounds')
