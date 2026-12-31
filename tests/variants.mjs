// Play the same isolated scenarios from both ends of the field. Both sides
// have controllers so automatic AI choices never obscure a test input.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {Match} from '../docs/match.js'
import {kickReach,talents} from '../docs/talents.js'
import {rules} from '../docs/variants.js'

const club={pace:80,shot:80,air:80,defense:80,overall:80,style:'control'}
const dt=1/180
const kick={kick:true}
export const contestants=[0,1,2,3,10,11,14,16,17,18,19,22,23,24,26,27,28,32,36,37,41]
function reach(s,aim=1,air=false){
  return kickReach(s.m,s.sign<0?1:0,aim,air)
}
function close(a,b,reason='numeric comparison'){
  assert.ok(Math.abs(a-b)<1e-6,reason+' ('+a+' vs '+b+')')
}
// Interpolate a pitch coordinate between full simulation frames. Position a
// stationary defender away from the shot's path for the target-height tests.
function crossing(s){
  const goal=s.sign<0?74:886
  for(let n=0;n<280;n++){
    const {x,y}=s.b
    s.step()
    if((s.b.x-goal)*s.sign>=0)return y+(goal-x)/(s.b.x-x)*(s.b.y-y)
  }
  throw Error('shot failed to reach the expected plane')
}
function setup(id,side=0,cd=0,restart=null){
  const sign=side?-1:1
  const m=new Match(1,['speed','speed'],true,[club,club]).setRoster(side?[6,id]:[id,6])
  if(restart){
    m.score[side]=restart.own
    m.score[1-side]=restart.other
    m.serve(restart.scored?side:1-side)
  }
  const p=m.players[side],q=m.players[1-side],b=m.ball
  const f=m.formState.players[side]
  if(!restart){
    p.x=480-220*sign
    q.x=480+390*sign
    m.lastTouch=1-side
  }
  f.cooldown=cd
  const events=[]
  const drive={kick:true,[side?'left':'right']:true}
  const lob={kick:true,[side?'right':'left']:true}
  function place(x=52,y=23,vx=0,vy=0){
    Object.assign(b,{x:p.x+sign*x,y:p.y-y,vx:sign*vx,vy})
  }
  function step(a={},d={}){
    events.push(...(side?m.step(dt,d,a):m.step(dt,a,d)))
    assert.ok([b.x,b.y,b.vx,b.vy].every(Number.isFinite))
  }
  function wait(n,a={},d={}){
    for(let k=0;k<n;k++)step(a,d)
  }
  function expectSkill(count=1){
    assert.deepEqual(events.filter(e=>e.type==='skill').map(e=>[e.player,e.name]),
      Array.from({length:count},()=>[side,talents[id].skill]),talents[id].key)
    assert.equal(m.rhythm[side].skills,count)
    if(count)assert.ok(f.cooldown>0)
  }
  function shots(i=side){return events.filter(e=>e.type==='kick'&&e.player===i)}
  function gap(dx){q.x=p.x+dx*sign}
  if(!restart)place()
  return {m,p,q,b,sign,f,drive,lob,gap,place,step,wait,expectSkill,shots,events}
}

// Let the other human slot kick a fresh ball. Assign no touched-by or
// shot metadata here: the normal physics code must produce those.
function opponentDrive(s){
  Object.assign(s.b,{x:s.q.x-52*s.sign,y:423,vx:0,vy:0})
  s.step({},s.lob)
  assert.ok(s.shots(s.sign===1?1:0).length>0)
}
function contest(s,front=true){
  s.p.x=480+(front?90:-rules.pressZone-10)*s.sign
  s.gap(52+66+rules.anonReach-1)
  s.p.ready=.23
  s.p.struck=true
  opponentDrive(s)
}
function across(s,front=false){
  s.p.x=480+(front?75:-220)*s.sign
  if(front)Object.assign(s.p,{y:315,vy:-160}) // over the shot, no earlier block
  s.q.x=480+245*s.sign
  opponentDrive(s)
  let n=0
  while((s.b.x-480)*s.sign>0&&n++<80)s.step()
  assert.ok(n<80,'the rival drive crossed midfield')
}
function arm(s,id){
  switch(id){
    case 14:s.place(190,40,-350);s.step({jump:true});break
    case 22:s.step(s.drive);break
    case 1:s.place(52,18,0,210);s.m.boundaries();s.step(s.drive);break
    case 0:s.place(52,23,-300);s.step(kick);break
    case 19:s.step(s.drive);break
    case 18:s.place(98,40,-rules.incoming-100);s.step();break
    case 37:s.place(45,21,-330);s.wait(5);break
    case 11:s.gap((165+rules.sumika)/2);s.step(s.drive);break
    case 10:Object.assign(s.p,{y:394,vy:-165});s.place(55,24,-330);s.step(kick);break
    case 16:s.f.rush=rules.asunaRush;s.p.vx=s.sign*237;s.place(66+rules.asunaReach);s.step(s.drive);break
    case 17:s.gap(142);s.step(s.drive);break
    case 27:Object.assign(s.p,{y:388,vy:-120});s.place(55,24);s.step(kick);break
    case 41:{
      // Sample inside the optional casting range, independent of which goal is attacked.
      const gap=Math.min(574,rules.mikuRange-10)
      s.p.x=(s.sign>0?886:74)-(gap+52)*s.sign
      s.place()
      s.step(s.lob)
      break
    }
    case 3:case 23:s.place(52,36,0,Math.max(230,rules.mikuruFall+25));s.step(kick);break
    case 24:{
      Object.assign(s.p,{y:Math.min(394,rules.kannaHeight-3),vy:-165})
      s.place(55,24,-Math.max(330,(105)+25))
      s.step(kick)
      break
    }
    case 26:s.step(kick);break
    case 28:s.step(s.lob);break
    case 32:contest(s);s.step(s.drive);break
    case 36:across(s);break
    case 2:s.step(kick);break
  }
}
// The roster-wide tests reuse the release fixture for each updated skill.
export function launch(id,i){
  const restart=id===2?{own:0,other:1}:null
  const s=setup(id,i,0,restart)
  arm(s,id)
  if(id===17){
    s.expectSkill(0)
    assert.equal(s.shots().length,1)
    for(let n=0;n<65&&s.f.follow<=0;n++)s.step()
    assert.ok(s.f.follow>0,'real rebound opens a second swing')
    assert.equal(s.p.ready,0)
    s.place(66+rules.kiritoReach,22,-225)
    s.step(s.drive)
  }
  return s
}
function scenario(id,i){
  const restart=id===2?{own:0,other:1}:null
  const blocked=setup(id,i,1,restart)
  arm(blocked,id)
  blocked.expectSkill(0)
  assert.ok(!blocked.b.effect,'no ball effect during cooldown')
  if(id===0||id===37){
    const duel=setup(id,i)
    duel.gap(113)
    arm(duel,id)
    duel.step({},kick)
    assert.equal(duel.shots(1-i).length,1,'active opponent can tackle a held ball')
    assert.equal(duel.m.lastTouch,1-i)
    assert.ok(!duel.b.effect,'tackle releases possession')
  }
  if(id===3||id===23){
    const chosen=setup(id,i)
    chosen.place(52,36,0,Math.max(230,rules.mikuruFall+25))
    chosen.step(chosen.lob)
    chosen.expectSkill(0)
    assert.equal(chosen.shots()[0].kind,'lob','preserve a deliberate lob')
  }
  const s=launch(id,i)
  s.expectSkill(id===14?0:1)
  const {m,p,q,b,sign,step,wait,shots}=s
  switch(id){
    case 1:{
      // Before contact with the floor: only a sufficiently fast falling ball
      // inside the upbeat band opens the reach and cancellation window.
      {
        for(const [offset,vy,eligible] of [[-1,160,true],[2,160,false],[-1,-160,false],[-1,80,false]]){
          const early=setup(id,i)
          early.place(66+rules.firstReach-1,19+rules.upbeat+offset,0,vy)
          early.p.ready=.19
          early.p.struck=true
          assert.equal(early.m.formState.bounce,0)
          assert.equal(reach(early),66+(eligible?rules.firstReach:0))
          early.step(early.drive)
          const wants=Number(eligible)
          early.expectSkill(wants)
          assert.equal(early.shots().length,wants)
          assert.ok(!early.events.some(e=>e.type==='bounce'),'upbeat is before the turf collision')
          if(wants)close(early.f.phrase,rules.phrase)
        }
        const choose=setup(id,i)
        choose.place(52,19+rules.upbeat-1,0,175)
        choose.step(choose.lob)
        choose.expectSkill()
        assert.equal(choose.shots()[0].kind,'lob','manual lob preserved on the first beat')
      }
      // An early shot cancels an occupied boot only on a genuine rebound.
      for(const bouncing of [false,true]){
        const rush=setup(id,i)
        rush.p.ready=.19
        rush.p.struck=true
        if(bouncing){
          rush.place(66+rules.firstReach-1,18,0,210)
          rush.m.boundaries()
        }
        rush.step(rush.drive)
        rush.expectSkill(Number(bouncing))
        assert.equal(rush.shots().length,Number(bouncing))
        if(!bouncing)assert.ok(rush.p.ready>0)
      }
      const beat=setup(id,i)
      beat.place(52,18,0,210)
      beat.m.boundaries()
      assert.equal(reach(beat,1),66+rules.firstReach)
      beat.step(beat.drive);beat.expectSkill()
      close(beat.f.phrase,rules.phrase)
      const phraseReach=rules.phrase>0?rules.phraseReach:0
      assert.equal(reach(beat),66+phraseReach)
      beat.m.deflected(i)
      assert.equal(reach(beat,1),66+rules.encoreReach,'encore replaces rather than adds to the phrase bonus')
      close(beat.f.encore,rules.encoreTime,'follow-up window')
      beat.place(66+rules.encoreReach-1,22,-115)
      beat.gap(324)
      beat.step(beat.lob)
      assert.equal(beat.shots()[1].kind,'lob','keep deliberate chip on the second touch')
      assert.equal(beat.f.encore,0)
      assert.equal(reach(beat),66+phraseReach,'phrase remains after the encore is spent')
      if(rules.beatArc){
        const dist=Math.abs((i?74:886)-beat.b.x)
        close(beat.b.vx*sign,Math.max(140,Math.min(660,dist*1.04/rules.beatArc)),'second shot speed')
        assert.ok(Math.abs(crossing(beat)-rules.beatY)<.1,'configured follow-up goal height')
      }
      const jumping=setup(id,i)
      arm(jumping,id)
      jumping.m.deflected(i)
      jumping.place(66+rules.encoreReach-1,22,-115)
      Object.assign(jumping.q,{y:385,vy:-50})
      jumping.step(jumping.drive)
      assert.equal(jumping.shots()[1].kind,'drive')
      const late=setup(id,i)
      arm(late,id)
      late.m.deflected(i)
      for(let n=0;n<Math.ceil(rules.encoreTime/dt)+1;n++)late.m.move(i,0,false)
      assert.equal(reach(late),66+(late.f.phrase>0?phraseReach:0),'fall back to the remaining phrase bonus')
      for(let n=0;n<Math.ceil(rules.phrase/dt)+1;n++)late.m.move(i,0,false)
      assert.equal(reach(late),66,'normal reach after both windows expire')
      assert.equal(shots().length,1)
      s.gap(142)
      let returned=false
      for(let j=0;j<70&&shots().length===1;j++){
        step(kick)
        if(m.lastTouch===1-i&&b.vx*sign<0)returned=true
      }
      assert.ok(returned,'contact and deflection before another shot')
      assert.equal(shots().length,2,'held kick releases the follow-up')
      {
        assert.equal(shots()[1].kind,'lob')
        assert.ok(b.vy<0)
      }
      assert.equal(s.f.beats,0)
      const awake=setup(id,i)
      Object.assign(awake.m.rhythm[i],{used:true,seconds:8})
      awake.gap(142)
      arm(awake,id)
      for(let n=0;n<65&&awake.shots().length===1;n++)awake.step(kick)
      assert.equal(awake.shots()[1].kind,'lob')
      assert.equal(awake.f.beats,1,'awakening gives one further opportunity')
      break
    }
    case 0:{
      assert.ok(Math.abs(b.vx)<50,'settle the intercepted ball')
      assert.ok(Math.abs(b.x-p.x)<80)
      wait(30,kick)
      assert.ok(b.vx*sign>0)
      assert.equal(shots().length,1,'strike once after settling')
      const redirected=setup(id,i)
      arm(redirected,id)
      redirected.wait(21,redirected.lob)
      assert.equal(redirected.shots()[0].kind,'lob','aim can change during interception')
      break
    }
    case 19:{
      const clean=setup(id,i)
      arm(clean,id)
      s.gap(200)
      let pierced=false
      for(let j=0;j<36;j++){
        step()
        clean.step()
        if(b.vx*sign<clean.b.vx*sign-.01){
          close(b.vx/clean.b.vx,.6,'first block scales speed')
          pierced=true
          break
        }
      }
      assert.ok(pierced)
      const initial=b.vx
      wait(20)
      assert.ok((b.x-q.x)*sign>0&&b.vx/initial>.8,'cross the whole blocker only once')
      const clear=setup(id,i)
      clear.gap(200)
      arm(clear,id)
      clear.wait(22,{},kick)
      assert.equal(clear.shots(1-i).length,1)
      assert.ok(clear.b.vx*sign<0,'a defender who kicks cleanly can still clear')
      // A standing keeper is vulnerable to a skill but a timed kick still clears it.
      for(const enabled of [false,true])for(const active of [false,true]){
        const deep=setup(id,i)
        if(!enabled)deep.f.cooldown=1
        deep.p.x=i?388:572
        deep.q.x=i?33:927
        deep.place()
        arm(deep,id)
        let pressed=false
        for(let n=0;n<220&&deep.m.phase==='play'&&!deep.shots(1-i).length;n++){
          const fire=active&&!pressed&&Math.abs(deep.b.x-deep.q.x)<145
          deep.step({},fire?kick:{})
          pressed=pressed||fire
        }
        assert.equal(deep.m.scorer,enabled&&!active?i:null)
        assert.equal(deep.shots(1-i).length,Number(active))
      }
      break
    }
    case 18:{
      assert.ok(b.vx*sign>0,'automatic range interception')
      assert.ok(Math.abs(b.x-p.x)>reach(s))
      const far=setup(id,i)
      far.place(210,40,-rules.incoming-100)
      far.step()
      far.expectSkill(0)
      assert.ok(far.b.vx*sign<0)
      const slow=setup(id,i)
      slow.place(98,40,-rules.incoming)
      slow.step()
      slow.expectSkill(0)
      assert.ok(slow.b.vx*sign<0)
      break
    }
    case 37:{
      assert.ok(Math.abs(b.vx)<50&&Math.abs(b.x-p.x)<75,'bring incoming ball under control')
      assert.equal(shots().length,0)
      wait(6)
      assert.ok(Math.abs(b.x-p.x)<75)
      wait(20,kick)
      assert.equal(shots().length,1)
      assert.ok(b.vx*sign>0)
      const high=setup(id,i)
      high.place(45,rules.maxHeight+2,-375)
      high.wait(5)
      high.expectSkill(0)
      assert.ok(high.m.lastTouch===i,'high ball was actually contacted')
      const atLimit=setup(id,i)
      atLimit.place(45,rules.maxHeight,-330)
      atLimit.wait(5)
      atLimit.expectSkill()
      const jumping=setup(id,i)
      Object.assign(jumping.p,{y:402,vy:-195})
      jumping.place(45,21,-330);jumping.wait(5)
      jumping.expectSkill(0)
      assert.ok(jumping.m.lastTouch===i,'airborne player actually contacted a ball')
      break
    }
    case 11:{
      assert.equal(shots()[0].kind,'lob')
      assert.ok(b.vy<0)
      const first=setup(id,i)
      first.gap(rules.sumika-2)
      assert.equal(kickReach(first.m,i,1,false),66+rules.sumikaReach)
      first.place(66+rules.sumikaReach-1)
      first.step(first.drive)
      first.expectSkill()
      const outside=setup(id,i)
      outside.gap(rules.sumika+2)
      outside.step(outside.drive)
      outside.expectSkill(0)
      assert.equal(outside.shots()[0].kind,'drive','outside the range, keep a drive')
      const far=setup(id,i)
      far.step(far.drive)
      far.expectSkill(0)
      assert.equal(far.shots()[0].kind,'drive')
      break
    }
    case 10:{
      assert.ok(b.vy<0,'upwards interception')
      assert.ok(b.vx*sign>0)
      const stretch=setup(id,i)
      Object.assign(stretch.p,{y:394,vy:-165})
      stretch.place(74+rules.meiyaReach,24,-330)
      assert.equal(kickReach(stretch.m,i,0,true),74+rules.meiyaReach)
      stretch.step(kick)
      stretch.expectSkill()
      const plain=setup(id,i)
      Object.assign(plain.p,{y:394,vy:-165})
      plain.place(55,24,0)
      plain.step(kick)
      plain.expectSkill(0)
      assert.equal(plain.shots()[0].kind,'volley')
      assert.equal(plain.b.vy,blocked.b.vy,'ordinary volley trajectory unchanged')
      const dropping=setup(id,i)
      Object.assign(dropping.p,{y:394,vy:165})
      dropping.place(74+rules.meiyaReach,24,-330)
      dropping.step(kick)
      dropping.expectSkill(0)
      assert.equal(dropping.shots()[0].kind,'volley','descending interception retains reach')
      assert.ok(dropping.b.vy>0,'no upward launch while descending')
      s.gap(320)
      assert.ok(Math.abs(crossing(s)-rules.meiyaY)<.1,'interception aims at configured height')
      break
    }
    case 16:{
      assert.equal(blocked.shots().length,0,'extended reach requires a ready skill')
      assert.equal(s.f.dash,rules.asunaDash,'chase starts immediately')
      assert.equal(shots()[0].kind,'drive')
      const running=setup(id,i)
      running.place(260,290)
      const run={[i?'left':'right']:true}
      running.wait(Math.ceil(rules.asunaRush/dt)+2,run)
      assert.equal(kickReach(running.m,i,1,false),66+rules.asunaReach)
      running.place(66+rules.asunaReach)
      running.step(running.drive)
      running.expectSkill()
      for(const aim of ['normal','lob','drive']){
        const redirect=setup(id,i)
        redirect.place(260,290)
        redirect.wait(Math.ceil(rules.asunaRush/dt)+2,run)
        // A held forward direction lingers in the engine's 0.14 s aim buffer.
        // For a genuinely neutral shot wait it out, while still in the grace window.
        const neutralFrames=Math.ceil(.14/dt)+1
        if(aim==='normal' && rules.grace<=neutralFrames*dt)continue
        redirect.wait(aim==='normal'?neutralFrames:4)
        assert.equal(redirect.f.rush,0)
        assert.equal(reach(redirect,aim==='lob'?-1:0),66+rules.asunaReach)
        redirect.place(66+rules.asunaReach-2)
        if(aim==='drive')Object.assign(redirect.q,{y:396,vy:-110})
        redirect.step(aim==='normal'?kick:redirect[aim])
        redirect.expectSkill()
        assert.equal(redirect.shots()[0].kind,aim,'preserve normal, lob and low against jumpers')
      }
      const expired=setup(id,i)
      expired.place(260,290)
      expired.wait(Math.ceil(rules.asunaRush/dt)+2,run)
      expired.wait(Math.ceil(rules.grace/dt)+1)
      assert.equal(reach(expired),66,'a lapsed grace window cannot extend reach')
      const short=setup(id,i)
      short.place(66+rules.asunaReach)
      short.step(short.drive)
      short.expectSkill(0)
      assert.equal(short.shots().length,0,'no early touch without sprint')
      wait(24,run)
      blocked.wait(24,run)
      if(rules.followSpeed>1)assert.ok(sign*(p.vx-blocked.p.vx)>0,'boost is forward only')
      // Compare otherwise identical runs before and after the extra touch.
      // Turning should change both initial braking and eventual reverse speed.
      for(const afterShot of [false,true]){
        const runner=setup(id,i),ref=setup(id,i)
        const stride=(d)=>{
          for(const probe of [runner,ref])probe.m.move(i,d*sign,false)
        }
        for(let n=0;n<Math.ceil(rules.asunaRush/dt)+8;n++)stride(1)
        if(afterShot){
          for(const probe of [runner,ref]){
            probe.place()
            probe.step(probe.drive)
            probe.expectSkill()
            assert.equal(probe.f.flashWindow,0)
          }
        }
        const speed=runner.p.vx*sign
        close(speed,ref.p.vx*sign)
        ref.f.dash=ref.f.flashWindow=0
        stride(-1)
        close((speed-runner.p.vx*sign)/(speed-ref.p.vx*sign),rules.turnGrip*(afterShot?1:1.45),'turn grip')
        const duration=afterShot?rules.asunaDash:rules.grace
        for(let n=1;n<Math.floor(duration*.85/dt);n++)stride(-1)
        assert.ok(runner.p.vx*sign<0)
        close(runner.p.vx/ref.p.vx,rules.turnSpeed,'recovery run speed')
        assert.ok((runner.p.x-ref.p.x)*sign<=0,'stronger recovery run gains ground')
        for(let n=0;n<Math.ceil(duration/dt)+25;n++)stride(-1)
        close(runner.p.vx,ref.p.vx,'no permanent speed bonus after recovery')
      }
      break
    }
    case 17:{
      assert.equal(shots().length,2)
      assert.equal(shots()[1].kind,'lob','second swing chips a grounded keeper')
      assert.ok(b.vy<0)
      assert.equal(s.f.follow,0)
      const post=setup(id,i)
      post.step(post.drive)
      post.expectSkill(0)
      Object.assign(post.b,{x:i?92:868,y:297,vx:sign*520,vy:0})
      post.m.boundaries()
      assert.ok(post.f.follow>0,'a real post hit also opens the second swing')
      assert.equal(post.p.ready,0)
      assert.equal(kickReach(post.m,i,1,false),66+rules.kiritoReach)
      Object.assign(post.q,{y:389,vy:-110})
      post.place(66+rules.kiritoReach,22,-225);post.step(post.drive)
      post.expectSkill()
      assert.equal(post.shots()[1].kind,'drive','second swing goes low under a jumping keeper')
      assert.ok(post.b.vx*sign>0&&Math.abs(post.b.vy)<Math.abs(b.vy))
      const first=setup(id,i)
      first.place(66+rules.kiritoReach,22,-225)
      first.step(first.drive)
      assert.equal(first.shots().length,0,'no extended reach without a deflection')
      const volley=setup(id,i)
      volley.f.follow=.4
      Object.assign(volley.p,{y:396,vy:-120})
      assert.equal(reach(volley,1,true),66+rules.kiritoReach)
      volley.place(66+rules.kiritoReach,22,-225)
      volley.step(volley.drive)
      volley.expectSkill()
      assert.equal(volley.shots()[0].kind,'volley','airborne follow-up gains reach only')
      s.gap(320)
      assert.ok(Math.abs(crossing(s)-rules.bladeY)<.1,'grounded follow-up target height')
      break
    }
    case 27:{
      assert.ok(b.vy>blocked.b.vy,'slam comes down first')
      function bounce(probe,first=true){
        const ball=probe.b
        for(let t=0;t<210;t++){
          const prev=ball.vx,prevY=ball.vy
          probe.step()
          if(!probe.m.events.some(e=>e.type==='bounce'))continue
          const limit=Math.abs(prev)*.99952*.954
          const range=Math.abs((i?74:886)-ball.x)
          const target=range*1.033/rules.bounceTime
          const expected=first?Math.max(320,Math.min(target,limit)):limit
          close(ball.vx*sign,expected,'horizontal velocity after turf friction')
          assert.ok(Math.abs(ball.vx)<=limit+1e-6&&Math.abs(ball.vx)<=1540)
          close(-ball.vy,first?rules.tohkaV:(prevY+1260*dt)*.715,'vertical rebound')
          assert.ok(!ball.effect)
          return {limit,target}
        }
        assert.fail('expected natural bounce')
      }
      bounce(s)
      // Far out the computed pace would exceed the post-impact speed, while
      // a close-range slam should retain the minimum speed.
      for(const x of [63,660]){
        const test=setup(id,i)
        test.p.x=i?960-x:x
        if(x===63)test.gap(420)
        arm(test,id)
        const {limit,target}=bounce(test)
        assert.ok(x===63?target>limit:target<320)
        if(x===63)bounce(test,false)
      }
      wait(32)
      assert.ok(b.y<426)
      const tackled=setup(id,i)
      tackled.gap(139)
      arm(tackled,id)
      tackled.wait(18,{},kick)
      assert.equal(tackled.shots(1-i).length,1,'keeper clears the slam before it lands')
      const low=setup(id,i)
      low.step(kick)
      low.expectSkill(0)
      break
    }
    case 41:{
      assert.equal(shots()[0].kind,'lob')
      assert.equal(s.f.dash,rules.mikuDash)
      assert.equal(s.f.cooldown,rules.mikuCd)
      const midpoint=Math.abs((i?74:886)-b.x)/2+52
      s.gap(midpoint)
      const run={[i?'left':'right']:true}
      wait(40,run)
      close(sign*p.vx,292*p.attributes.speed*rules.mikuSpeed,'chasing speed')
      assert.ok(Math.abs(crossing(s)-rules.mikuY)<.1)
      if(rules.mikuRange<733){
        const wide=setup(id,i)
        wide.p.x=(i?74:886)-sign*(rules.mikuRange+62)
        wide.place();wide.step(wide.lob)
        wide.expectSkill(0)
        assert.equal(wide.shots()[0].kind,'lob','outside skill range the normal lob still works')
      }
      break
    }
    case 3:{
      const mark=b.effect.x
      const rival=q.x
      const gap=sign*((i?74:886)-b.x)
      close(sign*(mark-b.x),Math.min(rules.shift*gap,rules.space*sign*(rival-b.x)),'fixed turn mark')
      q.x+=sign*10
      for(let n=0;n<150&&b.effect;n++){
        const x=sign*(b.x-mark),vx=b.vx
        step()
        if(!b.effect){
          assert.ok(x>=0&&x<7)
          close(b.vy,7-rules.rise,'jump in velocity begins only at mark')
          close(b.vx,vx*rules.flipPace*.99952,'horizontal component after the turn')
        }
      }
      assert.ok(b.vy<0&&b.vx*sign>0)
      assert.ok(!b.effect)
      const closeup=setup(id,i)
      closeup.gap(52+rules.bendMin-8)
      arm(closeup,id)
      closeup.expectSkill(0)
      assert.equal(closeup.shots()[0].kind,'normal')
      {
        const threshold=rules.nearAir
        const aerial=setup(id,i)
        Object.assign(aerial.p,{y:Math.min(392,threshold-5),vy:-115})
        arm(aerial,id);aerial.expectSkill(0)
        assert.equal(aerial.shots()[0].kind,'volley')
        if(threshold<439){
          // Counter exactly one frame of player gravity at the y boundary.
          for(const y of [threshold,threshold-1]){
            const low=setup(id,i)
            Object.assign(low.p,{y,vy:-1580*dt})
            arm(low,id)
            close(low.p.y,y)
            low.expectSkill(Number(y===threshold))
            assert.equal(low.shots()[0].kind,y===threshold?'drive':'volley')
          }
        }
      }
      const cleared=setup(id,i)
      arm(cleared,id)
      cleared.q.x=cleared.b.x+sign*58
      cleared.step({},kick)
      assert.equal(cleared.shots(1-i).length,1)
      assert.ok(!cleared.b.effect,'opposing kick cancels the turn')
      cleared.wait(55)
      assert.ok(!cleared.b.effect)
      break
    }
    case 14:{
      assert.ok(p.y<445)
      const start=p.x,wall=start+sign*15,front=wall+sign*19
      const back={[i?'right':'left']:true}
      assert.ok(s.events.some(e=>e.type==='jump'&&e.player===i))
      close(s.f.barrier,rules.wallTime)
      close(s.f.cooldown,0,'jump cost')
      let elapsed=0
      while(s.f.barrier>0&&elapsed<Math.ceil(rules.wallTime/dt)){
        step(back)
        elapsed++
        close(s.f.wallX,wall,'the wall stays at takeoff')
        if(s.f.barrier>0){
          assert.equal(s.f.cooldown,0)
          assert.equal(m.rhythm[i].skills,0)
        }
      }
      assert.ok((start-p.x)*sign>30,'jumper moved independently of the wall')
      s.expectSkill()
      assert.equal(s.f.barrier,0)
      close(s.f.cooldown,rules.wallCd,'cooldown starts on the designated frame')
      assert.equal(m.lastTouch,i)
      assert.equal(m.events.filter(e=>e.type==='skill'&&e.player===i).length,1)
      close(b.x,front)
      close(b.vx,sign*rules.wallPace)
      close(b.vy,-rules.wallRise)
      // Feed a second low ball at the former wall while the jumper is away.
      Object.assign(b,{x:front+sign,y:419,vx:-sign*520,vy:0})
      step()
      assert.ok((b.x-front)*sign<0&&b.vx*sign<0)
      assert.equal(s.f.barrier,0)
      const high=setup(id,i)
      high.place(125,250,-650,-100)
      high.step({jump:true});high.wait(42)
      high.expectSkill(0)
      assert.ok(high.f.barrier>0)
      assert.ok(high.b.vx*sign<0,'high shot passes')
      assert.ok((high.b.x-high.p.x)*sign<0)
      const timeout=setup(id,i)
      timeout.place(290,19)
      timeout.step({jump:true})
      timeout.wait(Math.ceil(rules.wallTime/dt)+1,back)
      assert.ok(timeout.f.barrier<=0)
      Object.assign(timeout.b,{x:front+sign,y:419,vx:-sign*520,vy:0})
      timeout.step()
      assert.ok(timeout.b.vx*sign<0,'expired wall cannot block')
      timeout.expectSkill(0)
      // Check both sides of the height cutoff, and the one-way rule.
      for(const [height,direction,block] of [[rules.wallHeight-1,-1,true],[rules.wallHeight+1,-1,false],[8,1,false]]){
        const cut=setup(id,i)
        cut.place(300,19)
        cut.step({jump:true})
        cut.wait(45,back)
        Object.assign(cut.b,{x:front-sign*direction,y:426-height,vx:520*sign*direction,vy:-7})
        cut.step()
        assert.equal(cut.b.vx*sign>0,direction>0||block)
        cut.expectSkill(Number(block))
      }
      break
    }
    case 22:{
      assert.equal(b.effect.type,'dango')
      close(b.vx*sign,rules.yuiKick*p.attributes.strike,'first kick speed')
      for(let n=0;n<35&&b.effect?.beat===0;n++)step()
      close(b.vy,-rules.smallHop,'short bounce')
      assert.equal(b.effect.beat,1)
      for(let n=0;n<95&&b.effect;n++){
        const vx=b.vx
        step()
        if(!b.effect)close(b.vx,vx*.99952*.954*rules.yuiPace,'pace change at second contact')
      }
      close(b.vy,-rules.yuiRise,'high second bounce')
      assert.ok(!b.effect)
      Object.assign(b,{y:427,vy:175})
      m.boundaries()
      close(b.vy,-175*.715,'third bounce reverts to ordinary restitution')
      const intercepted=setup(id,i)
      intercepted.gap(168)
      arm(intercepted,id)
      intercepted.wait(70,{},kick)
      assert.ok(intercepted.events.some(e=>e.type==='bounce'))
      assert.ok(intercepted.shots(1-i).length>0)
      assert.ok(!intercepted.b.effect)
      const first=setup(id,i)
      first.gap(113)
      arm(first,id)
      first.step({},kick)
      assert.equal(first.shots(1-i).length,1)
      first.wait(60)
      assert.ok(!first.b.effect,'early interception cancels both bounces')
      break
    }
    case 23:{
      const start=b.x
      close(s.f.cooldown,rules.mikuruCd,'delayed shot cooldown')
      close(s.b.effect.time,rules.delay,'delayed shot hold time')
      close(sign*s.b.effect.vx,rules.beam*p.attributes.strike,'stored beam launch speed')
      const slow=setup(id,i)
      slow.place(52,36,0,rules.mikuruFall-10)
      slow.step(kick)
      slow.expectSkill(0)
      wait(Math.max(1,Math.floor(rules.delay/dt/2)))
      assert.ok(Math.abs(b.x-start)<1,'brief pause')
      wait(Math.ceil(rules.delay/dt)+8)
      assert.ok(b.vx*sign>0&&Math.abs(b.x-start)>25,'accelerate out of the pause')
      const clear=setup(id,i)
      clear.gap(113)
      arm(clear,id)
      clear.step({},s.drive)
      assert.equal(clear.shots(1-i).length,1)
      assert.ok(clear.b.vx*sign<0,'defender returns the stopped ball')
      clear.wait(36)
      // The clearance itself may rebound. It must never resume the delayed shot.
      assert.ok(!clear.b.effect)
      break
    }
    case 24:{
      assert.equal(shots()[0].kind,'volley')
      close(s.f.cooldown,rules.kannaCd)
      s.gap(320)
      assert.ok(Math.abs(crossing(s)-rules.kannaY)<.1,'configured aerial target')
      if(rules.kannaHeight<435){
        const shallow=setup(id,i)
        Object.assign(shallow.p,{y:rules.kannaHeight+5,vy:-165})
        shallow.place(55,24,-Math.max(330,(105)+25));shallow.step(kick)
        shallow.expectSkill(0)
      }
      const slow=setup(id,i)
      Object.assign(slow.p,{y:Math.min(394,rules.kannaHeight-3),vy:-165})
      slow.place(55,24,-(105)+4)
      slow.step(kick)
      slow.expectSkill(0)
      for(const air of [false,true]){
        const miss=setup(id,i)
        if(air)Object.assign(miss.p,{y:394,vy:-165})
        miss.place(55,24,air?0:-300)
        miss.step(kick)
        miss.expectSkill(0)
      }
      break
    }
    case 26:{
      const start=b.x,range=(i?74:886)-start
      close(s.f.cooldown,rules.ratioCd)
      close(b.effect.x,start+.70*range,'turn mark placed at contact')
      s.gap(320)
      let dropAt=null
      for(let n=0;n<200&&m.phase==='play';n++){
        const prev=b.vy,prevX=b.x
        step()
        const fraction=(b.x-start)/range
        if(b.vy-prev>1260*dt+1){
          assert.equal(dropAt,null,'only one turn')
          dropAt=(prevX-start)/range
          assert.ok(Math.abs(dropAt-.70)<=Math.abs((b.x-prevX)/range)+1e-6,'turn at 70%')
          assert.ok(b.vy>0)
        }
        if(fraction>.77)break
      }
      assert.ok(dropAt!==null,'high arc must turn down')
      assert.ok(!b.effect)
      assert.ok(Math.abs(crossing(s)-rules.ratioY)<.1,'second-stage target')
      const clear=setup(id,i)
      clear.gap(111)
      arm(clear,id)
      clear.step({},kick)
      assert.equal(clear.shots(1-i).length,1,'defender cuts off the ball before the turn')
      assert.ok(!clear.b.effect)
      clear.wait(60)
      const closeIn=setup(id,i)
      closeIn.p.x=(i?74:886)-sign*(rules.ratioRange+50)
      closeIn.place()
      closeIn.step(kick)
      closeIn.expectSkill(0)
      const choice=setup(id,i)
      choice.step(choice.lob)
      choice.expectSkill(0)
      assert.equal(choice.shots()[0].kind,'lob')
      const restart=setup(id,i,0,{own:0,other:1})
      restart.step(kick)
      restart.expectSkill(0)
      assert.equal(restart.shots().length,1)
      break
    }
    case 28:{
      assert.equal(shots()[0].kind,'lob')
      const anchor=p.x
      close(s.f.anchor,anchor)
      close(s.f.clock,rules.anchorLife)
      close(s.f.dash,rules.anchorRun)
      const run={[i?'left':'right']:true}
      const runSteps=Math.ceil((rules.anchorDistance/260+.14)/dt)
      wait(runSteps,run)
      assert.ok((p.x-anchor)*sign>=rules.anchorDistance)
      assert.ok(s.f.clock>0)
      opponentDrive(s)
      wait(2)
      assert.ok(Math.abs(p.x-anchor)<7,'return to the saved position')
      assert.ok(b.vx*sign<0,'returning does not erase a shot')
      assert.equal(s.f.clock,0)
      wait(Math.max(64,runSteps),run)
      assert.ok((p.x-anchor)*sign>=rules.anchorDistance)
      opponentDrive(s);wait(2)
      assert.ok((p.x-anchor)*sign>=rules.anchorDistance,'the anchor is single-use')
      const noRun=setup(id,i)
      arm(noRun,id)
      const still=noRun.p.x
      noRun.p.x+=(rules.anchorDistance/2)*sign
      opponentDrive(noRun)
      noRun.wait(2)
      assert.ok(Math.abs(noRun.p.x-still)>rules.anchorDistance/4,'too little progress to recall')
      for(const frozen of [false,true]){
        const cancel=setup(id,i)
        arm(cancel,id)
        cancel.p.x+=sign*(rules.anchorDistance+8)
        if(frozen)cancel.m.applyPower(i,'freeze',.1)
        const frames=frozen?1:Math.ceil(rules.anchorLife/dt)+1
        for(let n=0;n<frames;n++)cancel.m.move(i,0,false)
        assert.ok(cancel.f.clock<=0,'anchor lost on timeout or freeze')
        opponentDrive(cancel)
        cancel.wait(3)
        assert.ok((cancel.p.x-cancel.f.anchor)*sign>0)
      }
      break
    }
    case 32:{
      assert.equal(shots().length,1,'challenge during normal shooting cooldown')
      assert.equal(shots()[0].kind,'lob')
      assert.equal(m.lastTouch,i)
      close(s.f.cooldown,rules.anonCd)
      assert.equal(s.f.firstBeat,0)
      assert.equal(blocked.shots().length,0)
      const own=setup(id,i)
      contest(own,false)
      own.step(own.drive)
      own.expectSkill(0)
      assert.equal(own.shots().length,0,'cannot cut in from the defensive half')
      const high=setup(id,i)
      contest(high)
      Object.assign(high.q,{y:395,vy:-160})
      high.step(high.drive)
      high.expectSkill()
      assert.equal(high.shots()[0].kind,'drive','a jumping opponent leaves the low shot open')
      const noKick=setup(id,i)
      noKick.p.x=480+sign*90
      noKick.place(66+rules.anonReach-1,22,-300)
      noKick.p.ready=.2
      noKick.step(noKick.drive)
      noKick.expectSkill(0)
      assert.equal(noKick.shots().length,0,'last touch alone cannot start the challenge')
      const late=setup(id,i)
      late.p.x=480+sign*(10-rules.pressZone)
      opponentDrive(late)
      close(late.f.firstBeat,rules.anonWindow)
      assert.equal(reach(late),66+rules.anonReach)
      late.wait(Math.ceil(rules.anonWindow/dt)+1)
      assert.ok(late.f.firstBeat<=0&&late.b.vx*sign<0)
      assert.equal(reach(late),66)
      late.p.ready=.2
      late.place(66+rules.anonReach-1,22,-300)
      late.step(late.drive)
      late.expectSkill(0)
      assert.equal(late.shots().length,0,'no cancellation outside the intercept window')
      for(const aim of ['lob','normal']){
        const prompt=setup(id,i)
        contest(prompt)
        prompt.step(aim==='lob'?prompt.lob:kick)
        prompt.expectSkill()
        assert.equal(prompt.shots()[0].kind,'lob',
          'intercepting a standing rival produces a chip')
      }
      break
    }
    case 36:{
      assert.ok(b.vx*sign<0&&Math.abs(b.vx)<Math.abs(blocked.b.vx),'slower incoming ball')
      close(b.vx/blocked.b.vx,rules.gateSpeed,'horizontal multiplier')
      close(s.f.cooldown,rules.gateCd)
      assert.equal(m.rhythm[i].skills,1)
      assert.equal(m.lastTouch,1-i)
      assert.equal(shots().length,0)
      for(const key of ['x','y','vx','vy','power']){
        assert.deepEqual(p[key],blocked.p[key])
        assert.deepEqual(q[key],blocked.q[key])
      }
      close(b.vy,blocked.b.vy,'no vertical impulse')
      const forward=setup(id,i)
      across(forward,true)
      forward.expectSkill(0)
      for(const slow of [false,true]){
        const excluded=setup(id,i)
        excluded.m.lastTouch=slow?1-i:i
        Object.assign(excluded.b,{x:480+.2*sign,y:420,vx:-sign*(rules.gateMin+(slow?-5:250)),vy:0})
        excluded.step()
        assert.ok((excluded.b.x-480)*sign<0)
        excluded.expectSkill(0)
      }
      const own=setup(id,i)
      own.step(own.drive)
      own.wait(43)
      assert.ok((own.b.x-480)*sign>0)
      own.expectSkill(0)
      break
    }
    case 2:{
      assert.equal(shots().length,1,'restart')
      close(s.f.reprise,rules.reprise-dt)
      assert.equal(reach(s),66+rules.repriseReach)
      assert.equal(reach(s,1,true),66,'only ground shots get extra reach')
      close(p.ready/blocked.p.ready,rules.repriseReload,'shortened cooldown after conceding')
      const expired=setup(id,i,0,restart)
      expired.step(kick)
      for(let n=0;n<Math.ceil(rules.reprise/dt)+1;n++)expired.m.move(i,0,false)
      assert.ok(expired.f.reprise<=0)
      assert.equal(reach(expired),66)
      expired.m.move(i,0,true)
      close(expired.p.ready,expired.p.attributes.reload,'restored ordinary swing cooldown')
      const tied=setup(id,i,0,{own:1,other:1})
      tied.wait(10)
      tied.expectSkill(0)
      assert.equal(reach(tied),66,'no trigger before the restart')
      tied.step(tied.drive)
      tied.expectSkill()
      tied.m.serve(i)
      assert.equal(reach(tied),66,'no carry-over after the next goal')
      const ahead=setup(id,i,0,{own:2,other:1})
      ahead.step(ahead.drive)
      ahead.expectSkill(0)
      assert.equal(reach(ahead),66)
      const scored=setup(id,i,0,{own:1,other:1,scored:true})
      scored.step({},kick)
      scored.expectSkill(0)
      assert.equal(reach(scored),66)
      for(const dir of [sign,-sign]){
        const behind=setup(id,i),even=setup(id,i)
        behind.m.score[1-i]=1
        for(let n=0;n<42;n++){
          behind.m.move(i,dir,false)
          even.m.move(i,dir,false)
        }
        const ratio=rules.setsunaPace*(dir===sign?1:rules.returnSpeed)
        close(behind.p.vx/even.p.vx,ratio,'trailing run speed for each direction')
      }
      break
    }
  }
  s.expectSkill()
}

// Round-trip a live ball, not just the initial velocity. Check the events and
// the resulting trajectory on every tick following a save. No keys are held
// across a resume; both copies receive the same fresh input after one tick.
function resume(id,i){
  const s=launch(id,i)
  const {m}=s
  if(id===19){
    s.gap(200)
    for(let n=0;n<40&&!s.b.effect?.used;n++)s.step()
    assert.ok(s.b.effect.used,'save mid-penetration')
  }
  if(id===22){
    for(let n=0;n<35&&!s.b.effect?.beat;n++)s.step()
    assert.equal(s.b.effect?.beat,1,'save between bounces')
  }
  if(id===32){
    // First-beat permission is conferred by the opponent before the return.
    const armed=setup(id,i)
    contest(armed)
    const armedCopy=Match.restore(JSON.parse(JSON.stringify(armed.m.snapshot()))).setTeams([club,club])
    assert.equal(armedCopy.formState.players[i].firstBeat,rules.anonWindow)
    assert.equal(kickReach(armedCopy,i,1,false),66+rules.anonReach)
  }
  const saved=JSON.parse(JSON.stringify(m.snapshot()))
  const copy=Match.restore(saved).setTeams([club,club])
  assert.deepEqual(copy.events,[])
  assert.deepEqual(copy.formState,m.formState)
  assert.deepEqual(copy.ball.effect??null,m.ball.effect??null)
  for(let n=0;n<120;n++){
    const keys=n>0&&[1,37].includes(id)?kick:{}
    const defender=id===14?{[i?'right':'left']:true}:keys
    const action=n===0?{}:defender
    const inputs=i?[{},action]:[action,{}]
    // A contested ball may pop in a random direction.
    const state=seed
    const events=m.step(dt,...inputs)
    seed=state
    assert.deepEqual(copy.step(dt,...inputs),events,talents[id].key+' events '+n)
    assert.deepEqual(copy.snapshot(),m.snapshot(),talents[id].key+' resume '+n)
  }
}

function invalidSaves(){
  for(const [id,patch] of [
    [0,{aim:2}],[3,{x:961}],[19,{used:true,time:4}],[22,{beat:2}],
    [23,{vx:1541}],[26,{i:-1}],[27,{type:'unknown'}],[37,{time:-1}]
  ]){
    const bad=launch(id,0).m.snapshot()
    Object.assign(bad.ball.effect,patch)
    assert.throws(()=>Match.restore(bad))
  }
  for(const [id,patch] of [
    [1,{beats:3}],[2,{reprise:60}],[14,{wallX:-1}],[16,{flashWindow:90}],
    [28,{anchor:961}],[32,{firstBeat:-1}]
  ]){
    const bad=launch(id,0).m.snapshot()
    Object.assign(bad.formState.players[0],patch)
    assert.throws(()=>Match.restore(bad))
  }
}

let seed=402357
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const original=Math.random
  Math.random=()=>((seed=seed*48271%2147483647)/2147483647)
  try{
    for(const i of [0,1])for(const id of contestants){
      try{scenario(id,i);resume(id,i)}
      catch(err){console.error('FAIL',i,talents[id].key,err);process.exitCode=1}
    }
    invalidSaves()
    if(!process.exitCode)console.log('PASS '+contestants.length+' skills on both sides: contact, timing, interceptions and live resumes')
  }finally{Math.random=original}
}
