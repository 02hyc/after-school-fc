import {useTalent,rules,ratioTarget,beatReady} from './talents.js?v=1.14.0'
export {rules}

const step=1/180,dir=i=>i?-1:1
const owner=(m,i,key)=>m.players[i].hero===key
const active=(m,i)=>m.formState.players[i].cooldown<=0&&m.players[i].power?.type!=='freeze'
const awake=(m,i)=>m.rhythm[i].seconds>0
const clamp=(a,b,x)=>Math.max(a,Math.min(b,x))
const heroes=new Set(['kazusa','yukino','yuji','gojo','mutsumi','sumika','kurisu','mikuru','kirito','tohka','meiya','asuna','miku','kanna','kurumi','nanami','anon','sakiko','setsuna','yui'])

// Multi-stage skills share the same launch path as ordinary shots. Power,
// awakening, speed limits and difficulty apply exactly once in finishShot.
export function variantShot(m,i,kind,v,preview,ordinary){
  const p=m.players[i],b=m.ball,s=m.formState.players[i],d=dir(i)
  if(!heroes.has(p.hero))return
  if(p.hero==='kazusa'&&s.encore>0&&s.beats>0){
    // Accent the return after a block. Preserve an explicit lob and allow
    // the player to keep a drive if the opponent has jumped.
    const second=kind==='drive' && m.players[1-i].y<405?'drive':'lob'
    Object.assign(v,ordinary(second,i,p,b))
    if(second==='lob'){
      const distance=Math.abs((i?74:886)-b.x)
      v.vx=dir(i)*clamp(140,660,distance*1.04/rules.beatArc)
      v.targetY=rules.beatY
    }
    if(!preview){
      s.beats--;s.encore=0
      if(s.beats)s.listen=1.12
    }
    return second
  }
  if(!active(m,i))return kind
  const start=seconds=>{if(!preview)useTalent(m,i,seconds)}
  switch(p.hero){
    case 'kanna':
      if(kind==='volley' && (b.vx*d < -105 || awake(m,i)) && p.y<=rules.kannaHeight){
        start(rules.kannaCd)
        v.targetY=rules.kannaY
        v.vx*=1.08
      }
      return kind
    case 'kurumi':
      if(kind==='lob'||(awake(m,i)&&kind!=='volley')){
        start()
        if(!preview){
          s.anchor=p.x
          s.clock=rules.anchorLife+(awake(m,i) ? .35 : 0)
          s.dash=rules.anchorRun
        }
      }
      return kind
    case 'nanami':{
      const gap=((i?74:886)-b.x)*d
      const turn=ratioTarget(b.x,i)
      if((kind==='normal'||(kind==='drive'&&awake(m,i)))&&turn!==null&&m.lastTouch!=null){
        start(rules.ratioCd)
        // The 7:3 cut is set at launch and never tracks the defender.
        const t=clamp(.66,1.10,gap/rules.ratioV)
        v.vx=d*gap*1.043/t
        v.vy=(282-b.y)/(.7*t)-630*(.7*t+step)
        v.effect={type:'sevenths',i,x:turn}
        return 'lob'
      }
      return kind
    }
    case 'anon':
      if(early(m,i)){
        if(!preview){
          useTalent(m,i,rules.anonCd)
          s.firstBeat=0
          p.ready=Math.min(.095,p.ready)
        }
        if(kind!=='volley' && kind!=='lob' && m.players[1-i].y>=415){
          Object.assign(v,ordinary('lob',i,p,b))
          return 'lob'
        }
      }
      return kind
    case 'kazusa':
      if(beatReady(m,i)){
        start()
        if(!preview){
          s.phrase=rules.phrase
          s.beats=awake(m,i)?2:1
          s.listen=1.12
          s.encore=0
        }
      }
      return kind
    case 'yuji':
      if(kind==='drive'&&(preview||awake(m,i)||p.swing>=.235-.06)){
        start()
        v.vx=d*Math.min(1450,Math.abs(v.vx)*1.27)
        v.vy=-86
        v.effect={type:'pierce',i,used:false}
      }
      return kind
    case 'kirito': {
      // The first kick is free choice. A real block or post starts the
      // return swing. A jumped opponent exposes the low line.
      if(s.follow>0){
        start()
        if(!preview)s.follow=0
        if(kind==='volley')return kind
        if(m.players[1-i].y<410 && kind!=='lob'){
          v.vx=d*1010*(p.attributes?.strike??1);v.vy=-48
          return 'drive'
        }
        const gap=Math.abs((i?74:886)-b.x)
        v.vx=d*clamp(150,640,gap*1.04/rules.kiritoArc)
        v.targetY=rules.bladeY
        return 'lob'
      }
      if(!preview)s.watch=.96
      return kind
    }
    case 'tohka':
      if(kind==='volley' && (awake(m,i)||p.y<=410)){
        start()
        v.vx=d*820*(p.attributes?.strike??1)
        v.vy=670
        v.effect={type:'slam',i}
      }
      return kind
    case 'meiya':
      if(kind==='volley' && (b.vx*d < -105 || awake(m,i)) && (p.vy<0 || awake(m,i))){
        start()
        v.vx=d*800*(p.attributes?.strike??1)
        v.targetY=rules.meiyaY
      }
      return kind
    case 'asuna':
      if(kind!=='volley' && s.flashWindow>0){
        start()
        if(!preview){
          s.dash=rules.asunaDash; s.flashWindow=0
          p.ready=Math.min(.09,p.ready)
        }
        if(kind==='drive')v.vx*=1.06
      }
      return kind
    case 'miku':
      if((kind==='lob'||(awake(m,i)&&kind==='normal')) && Math.abs((i?74:886)-b.x)<=rules.mikuRange){
        if(!preview){
          useTalent(m,i,rules.mikuCd)
          s.dash=rules.mikuDash*(awake(m,i)?2:1)
        }
        v.targetY=rules.mikuY
        v.vx=d*Math.max(135,Math.abs((i?74:886)-b.x)*1.04)
        return 'lob'
      }
      return kind
    case 'sumika':
      if(kind==='drive'&&Math.abs(p.x-m.players[1-i].x)<(awake(m,i)?320:rules.sumika)){
        start()
        Object.assign(v,ordinary('lob',i,p,b))
        return 'lob'
      }
      return kind
    case 'kurisu': {
      // Read only positions at contact. Never change a player's deliberate
      // chip, or spend the skill when there isn't room for two stages.
      const gap=((i?74:886)-b.x)*d, room=(m.players[1-i].x-b.x)*d
      if(b.vy>100 && kind!=='lob' && (kind!=='volley' || p.y>=rules.nearAir) &&
         gap>=rules.bendMin && room>=rules.bendMin){
        start()
        v.vx=d*832*(p.attributes?.strike??1);v.vy=94
        v.effect={type:'flip',i,x:b.x+d*Math.min(gap*rules.shift,room*rules.space)}
        return 'drive'
      }
      return kind
    }
    case 'yui':
      if(kind==='drive'){
        start()
        v.vx=d*rules.yuiKick*(p.attributes?.strike??1)
        v.vy=420
        v.effect={type:'dango',i,beat:0}
      }
      return kind
    case 'mikuru':
      if((b.vy>rules.mikuruFall||awake(m,i)&&b.vy < -100)&&kind!=='lob'){
        start(rules.mikuruCd)
        v.vx=d*Math.max(Math.abs(v.vx),rules.beam*(p.attributes?.strike??1))
        v.vy=-55
        v.effect={type:'pause',i,time:rules.delay}
        return 'drive'
      }
      return kind
    default:return kind
  }
}
export function early(m,i){
  const s=m.formState.players[i],p=m.players[i],d=dir(i)
  return owner(m,i,'anon') && active(m,i) && s.firstBeat>0 && m.lastTouch===1-i &&
    (awake(m,i)||(p.x-480)*d>-rules.pressZone) && m.ball.vx*d < -105
}
export function onRestart(m,i){
  if(owner(m,i,'setsuna')&&active(m,i)&&m.score[i]<=m.score[1-i]){
    useTalent(m,i)
    m.formState.players[i].reprise=rules.reprise+(awake(m,i) ? .8 : 0)
  }
}
// Ed's barrier is anchored to the spot he jumped from. It is a one-sided
// ground obstacle, never a displacement, freeze or automatic shot at goal.
export function wall(m,i){
  const p=m.players[i],s=m.formState.players[i]
  if(!owner(m,i,'ed') || !active(m,i))return
  s.barrier=rules.wallTime+(awake(m,i) ? .3 : 0)
  s.wallX=p.x+dir(i)*15
}
export function atWall(m,oldX){
  const b=m.ball
  if(!b.vx)return
  const i=b.vx<0?0:1,s=m.formState.players[i],d=dir(i)
  if(!(s.barrier>0)||!active(m,i))return
  const front=s.wallX+d*19
  if((oldX-front)*d>=0 && (b.x-front)*d<0 && b.y>=426-rules.wallHeight){
    s.barrier=0
    useTalent(m,i,rules.wallCd)
    m.deflected(1-i)
    b.effect=null;b.x=front;b.vx=d*rules.wallPace;b.vy=-rules.wallRise
    m.lastTouch=i;m.players[i].immunity=.10
    m.emit('hit',i)
  }
}
export function midline(m,oldX){
  const b=m.ball
  if((oldX<480&&b.x>=480)||(oldX>480&&b.x<=480)){
    const i=b.vx<0?0:1
    if(owner(m,i,'sakiko')&&active(m,i)&&m.lastTouch===1-i&&
       (m.players[i].x-480)*dir(i)<=0&&Math.abs(b.vx)>rules.gateMin){
      useTalent(m,i,rules.gateCd)
      b.vx*=rules.gateSpeed-(awake(m,i) ? .08 : 0)
    }
  }
}
export function afterKick(m,i,v){
  if(owner(m,1-i,'anon'))m.formState.players[1-i].firstBeat=rules.anonWindow
  const b=m.ball
  b.effect=v.effect
  if(v.effect?.type==='pause'){
    Object.assign(b.effect,{vx:b.vx,vy:b.vy})
    b.vx=b.vy=0
  }
}
export function rebound(m,i){
  const s=m.formState.players[i]
  if(s.listen>0&&s.beats>0){
    s.listen=0;s.encore=rules.encoreTime
    m.players[i].ready=0
  }
}
function place(m,i){
  const p=m.players[i],d=dir(i)
  // A pocket just ahead of the boot. Never move the ball through the goal.
  Object.assign(m.ball,{x:i?Math.max(56,p.x-49):Math.min(904,p.x+49),
    y:Math.min(426,p.y-22),vx:0,vy:0,spin:0})
}
function trap(m,i,release){
  const p=m.players[i],b=m.ball
  m.deflected(1-i)
  useTalent(m,i)
  m.lastTouch=i;m.formState.bounce=0
  b.effect={type:'trap',i,time:release ? .10 : .18,release,aim:p.strikeDir}
  p.ready=0;p.struck=release
  if(!release)p.swing=0
  place(m,i)
}
// Yukino needs to intercept a real ball with her foot. The same input is
// buffered for the return and can still be redirected before it leaves.
export function intercept(m,i,air){
  if(!owner(m,i,'yukino')||air||!active(m,i)||m.ball.vx*dir(i)>=-105)return false
  trap(m,i,true)
  return true
}
export function beforeContact(m,i){
  const b=m.ball,e=b.effect,d=dir(i),p=m.players[i]
  if(e?.type==='pierce'&&e.i!==i&&b.vx*d<0){
    if(!e.used){
      e.used=true;e.time=.28
      b.vx*=.60;b.vy*=.60
    }
    return false
  }
  if(e?.type==='trap')return false
  if(owner(m,i,'mutsumi')&&active(m,i)&&p.y===445 && b.y>=p.y-rules.maxHeight&&b.vx*d < -105 && (b.x-p.x)*d>=-4){
    trap(m,i,false)
    return true
  }
  b.effect=null
}
export function pulse(m){
  const b=m.ball
  for(let i=0;i<2;i++){
    if(!owner(m,i,'gojo')||!active(m,i))continue
    const p=m.players[i],d=dir(i)
    if(d*b.vx >= -rules.incoming || (b.x-p.x)*d < -10)continue
    if(Math.hypot(b.x-p.x,b.y-(p.y-38))>115)continue
    m.deflected(1-i)
    useTalent(m,i)
    b.effect=null
    b.vx=d*710;b.vy=-410;b.spin=16*d
    p.immunity=.1;p.struck=true
    m.lastTouch=i;m.formState.bounce=0
    return true
  }
  return false
}
// True only when a held or suspended ball must not integrate this step.
// The opposing player can still take the ball with a real kick.
export function beforeFlight(m,single){
  const b=m.ball,e=b.effect
  if(!e)return false
  const i=e.i,p=m.players[i],d=dir(i)
  if(e.type==='trap'){
    if(p.power?.type==='freeze'){b.effect=null;return false}
    e.time-=step
    place(m,i)
    if(e.release&&e.time<=1e-9){
      b.effect=null
      p.strikeDir=p.dir||e.aim;p.struck=false;p.swing=.235
      p.ready=(p.attributes?.reload??.275)*(awake(m,i) ? .8 : 1)
      m.shot(i,single)
      return true
    }
    if(!e.release&&m.shot(i,single))return true
    if(m.shot(1-i,single))return true
    if(e.time<=1e-9)b.effect=null
    return true
  }
  if(e.type==='pause'){
    e.time-=step
    if(e.time>1e-9){
      if(!m.shot(1-i,single)){
        const r=m.players[1-i]
        m.collide(1-i,r.x,r.y-59,31,true)||m.collide(1-i,r.x,r.y-28,21,false)||m.collide(1-i,r.x-d*6,r.y-11,15,false)
      }
      return true
    }
    b.vx=e.vx;b.vy=e.vy;b.effect=null
  }
  if(e.type==='sevenths'&&d*(b.x-e.x)>=0){
    const left=d*((i?74:886)-b.x)
    b.vx=d*Math.min(1450,Math.abs(b.vx)*1.12)
    const flight=Math.max(.075,step*Math.log1p(-.00048*left/(step*Math.abs(b.vx)))/Math.log(.99952))
    b.vy=clamp(-790,790,(rules.ratioY-b.y)/flight-630*(flight+step))
    b.effect=null
  }
  if(e.type==='flip'&&d*(b.x-e.x)>=0){
    b.vy=-rules.rise;b.vx*=rules.flipPace;b.effect=null
  }
  if(e.type==='pierce'&&e.used){
    e.time-=step
    if(e.time<=0||d*(b.x-m.players[1-i].x)>52||b.vx*d<=0)b.effect=null
  }
  return false
}


// Same first/second bounce in live play, practice aim and the skill clips.
export function groundEffect(b){
  const e=b.effect
  if(!e)return
  if(e.type==='dango'){
    if(e.beat===0){
      e.beat=1
      b.vy=-rules.smallHop
    }else{
      b.vy=-rules.yuiRise
      b.vx*=rules.yuiPace
      b.effect=null
    }
  }else if(e.type==='slam'){
    const distance=Math.abs((e.i?74:886)-b.x)
    b.vy=-rules.tohkaV
    b.vx=dir(e.i)*clamp(320,Math.abs(b.vx),distance*1.033/rules.bounceTime)
    b.effect=null
  }
}
