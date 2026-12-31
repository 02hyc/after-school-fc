// Short isolated practice situations. Both lanes start with identical club
// ratings, score, ball and controls. No live match or saved career is touched.
import {Match} from './match.js?v=bands42'
import {talents,kickReach,pickupRadius,ratioTarget} from './talents.js?v=bands42'
import {awakening} from './rhythm.js?v=items'

const neutral={pace:80,shot:80,air:80,defense:80,overall:80,style:'control'}
const hz=180
const hold=(m,p,ball)=>({
  x:p.x,y:p.y,vy:p.vy,vx:p.vx,kick:p.kick,power:p.power&&{...p.power},
  bx:ball.x,by:ball.y,bvx:ball.vx,angle:ball.angle,opponent:m.players[1].y,
  item:m.pickup?.type,ready:Math.max(0,p.ready)
})
const input=(dir=0)=>({kick:true,left:dir<0,right:dir>0})
const tips=[
  '迎着地面来球按射门，压低反击的球路。',
  '等球刚刚触地时起脚，抢在反弹前抽射。',
  '落后一球时前进射门，球速更快，反弹更高。',
  '看准落点，对下落的球起脚，打出低球。',
  '迎着来球后退射门，把球挑得更高。',
  '站稳后单按射门，弧线球飞得更快。',
  '场上有道具时跳跃，改变它的种类。',
  '迎着来球跳起头槌，把球截向前场。',
  '在己方半场迎球射门，大脚反击。',
  '向前跑出速度，再按射门打出弹射球。',
  '跳起凌空抽射，把球向下压。',
  '贴住防守球员前进射门，近距离重炮。',
  '越过中线后后退射门，挑出更低的短弧线。',
  '带着疾速连续射门，第一脚后更快补射。',
  '起跳上升时头球，直接向下砸。',
  '趁对手跳起时射门，从脚下穿过。',
  '向前跑足 0.35 秒再低射，踢完继续加速。',
  '第一脚被挡后继续按射门，抢到反弹球。',
  '在己方半场迎球起脚，用「赫」将来球高速弹回。',
  '前进时贴近球再射门，在出脚最初 0.06 秒命中。',
  '对方触球后，前进低射截断球路，继续向前冲刺。',
  '在己方半场单按射门，远射瞄准横梁下方。',
  '在地面前进射门，让球先砸向草地，再弹起来。',
  '等球落到脚边再射门，打出贴地的快速平射。',
  '跳起迎着来球射门，用上挑弧线越过防守。',
  '越过中线后，松开方向长按射门，更早踢出第二脚。',
  '在地面单按射门，球飞过七格后触地，弹向球门。',
  '跳到高处再射门，球砸向草地后高高弹起。',
  '后退挑射后，按住前进，获得 0.7 秒追击加速。',
  '己方半场单按射门，无道具效果的对手减速 1 秒。',
  '在己方半场前进射门，弧线球绕过门将。',
  '落后一球时，单按射门打出快速弧线球。',
  '过中线后按住前进和射门，抢先补上第二脚。',
  '起跳上升时射门，打出快速的凌空平射。',
  '在己方半场后退挑射，拖慢对手回防的脚步。',
  '趁球刚弹起时前进射门，让球再次砸向草地。',
  '己方半场单按射门，球在到门线的一半处落地。',
  '站稳后单按射门，贴草地快速出球。',
  '接到对方的球时单按射门，按住前进加速追球。',
  '迎着来球前进射门，打出突然抬高的弧线球。',
  '对方起跳时前进射门，快速低射穿过脚下。',
  '后退挑射，再按住前进，追上自己的弧线球。'
]

function scene(id,awake,option){
  const kind=talents[id].key
  const setup={kind,x:190,offset:54,up:22,vx:0,vy:0,dir:0,wind:0,seconds:.66,mode:'shot'}
  const set=values=>Object.assign(setup,values)
  switch(kind){
    case 'yukino':set({vx:-275,offset:awake?88:54,metric:awake?'reach':null});break
    case 'kazusa':set({bounce:true,wind:awake ? .31 : .09});break
    case 'setsuna':set({behind:!awake,dir:1});break
    case 'kurisu':set({vy:325,up:49,offset:awake?87:54,metric:awake?'reach':null});break
    case 'okabe':set({x:400,vx:awake?0:-175,dir:-1,seconds:1.19,metric:'peak'});break
    case 'mayuri':set({running:awake});break
    case 'haruhi':set({mode:awake?'pickup':'reroll',seconds:1.07});break
    case 'yuki':set({head:true,vx:awake?0:-220,vy:150});break
    case 'rea':if(awake)set({mode:'resist',effect:option?'slow':'freeze',seconds:1.12})
               else set({vx:-310});break
    case 'akira':if(awake)set({mode:'race',seconds:1.17})
                 else set({dir:1,wind:.28});break
    case 'meiya':set({aerial:true,up:30,offset:awake?89:55,metric:awake?'reach':null});break
    case 'sumika':set({dir:1,defender:awake?246:152,seconds:awake ? .33 : .22});break
    case 'natsume':set({x:awake?355:515,dir:-1,seconds:1.15,metric:'peak'});break
    case 'mitsuha':set({mode:'reload',buff:!awake,seconds:.45});break
    case 'ed':set({head:true,descending:awake,vx:-190,vy:310});break
    case 'hachiman':set({defender:415,jumping:!awake,seconds:.53});break
    case 'asuna':set({dir:1,wind:awake ? .20 : .46,seconds:.63,chase:true});break
    case 'kirito':set(awake?{mode:'reload',seconds:.45}:{dir:1,defender:139,mode:'second',seconds:.32});break
    case 'gojo':set({vx:-275,offset:awake?92:54,metric:awake?'reach':null,seconds:.56});break
    case 'yuji':set({dir:1,offset:awake?110:54,vx:awake?-330:0,seconds:.47,timing:true});break
    case 'megumi':set({dir:1,chase:true,intercept:!awake,vx:awake?0:-190,metric:'advance',seconds:.64});break
    case 'nobara':set({x:awake?540:190,defender:awake?360:580,seconds:awake ? .55 : .88,goal:true,metric:awake?'finish':null});break
    case 'yui':set({dir:1,offset:awake?90:54,metric:awake?'reach':'rebound',seconds:awake ? .15 : .49});break
    case 'mikuru':set({up:47,vy:awake?-245:245,seconds:.44});break
    case 'kanna':set({aerial:true,up:8,vx:awake?0:-220,vy:awake?150:0,defender:495,goal:true,seconds:.94});break
    case 'nozomi':set({mode:'reload',x:awake?190:540,seconds:.32,pair:true});break
    case 'nanami':set({x:awake?128:265,up:20,dir:awake?1:0,seconds:awake ? .50 : .775,metric:'ratio'});break
    case 'tohka':set({aerial:true,lowJump:awake,up:awake?18:28,offset:awake?90:55,
      seconds:awake ? .21 : .54,metric:awake?'reach':'rebound'});break
    case 'kurumi':set({dir:awake?0:-1,chase:true,seconds:awake ? .85 : .70,metric:'advance'});break
    // Keep the ball clear of the frozen player's label even at the last frame.
    case 'yoshino':set({x:125,defender:565,seconds:.53,metric:'retreat'});break
    case 'kotori':set({x:awake?515:180,dir:1,defender:awake?365:700,goal:true,seconds:awake ? .49 : .92});break
    case 'tomori':set({behind:!awake,seconds:.57});break
    case 'anon':set({mode:'reload',dir:1,x:awake?190:524,seconds:.32,pair:true});break
    case 'rana':set({aerial:true,descending:awake,up:25,offset:awake?84:54,seconds:awake ? .17 : .49,
      metric:awake?'reach':null});break
    case 'soyo':set({x:awake?505:170,dir:-1,defender:awake?220:408,seconds:.52,metric:'retreat'});break
    case 'taki':set({dir:1,bounce:!awake,wind:awake?0:.08,seconds:.44,metric:'rebound'});break
    case 'sakiko':set({dir:awake?1:0,seconds:.82,metric:'half'});break
    case 'mutsumi':set({running:awake,dir:awake?1:0,seconds:.48});break
    case 'uika':set({chase:true,intercept:!awake,vx:awake?0:-200,metric:'advance',seconds:.67});break
    case 'umiri':set({dir:1,vx:awake?0:-210,metric:'peak',seconds:.55});break
    case 'nyamu':set({dir:1,defender:205,jumping:!awake,seconds:.32});break
    case 'miku':set({dir:awake?0:-1,chase:true,metric:'advance',seconds:awake ? .78 : .44});break
  }
  return setup
}

function record(id,s,awake,bottom){
  const m=new Match(1,['speed','strike'],true,[neutral,neutral]).setRoster([id,(id+1)%talents.length],'clear')
  const [p,r]=m.players,b=m.ball
  // The ordinary reference uses the same avatar, without their unique skill.
  // When showing awakening, keep the normal talent in the reference lane.
  if(!bottom&&!awake)p.hero=undefined
  const hot=bottom&&awake
  const frames=[],kicks=[]
  const focus=Math.round(s.wind*hz)
  let special=-1, peak=0, reach=0, outcome='',cooldown=0,goalAt=0
  const steps=focus+Math.round(s.seconds*hz)
  p.x=s.x;r.x=s.defender?s.x+s.defender:910
  r.hero=undefined
  if(hot)Object.assign(m.rhythm[0],{used:true,seconds:awakening.duration})
  if(s.behind)m.score[1]=1
  if(s.intercept)m.lastTouch=1
  if(s.running)p.vx=288
  if(s.head)Object.assign(p,{y:401,vy:s.descending?126:-228})
  if(s.aerial)Object.assign(p,{y:401,vy:s.descending?115:-236})
  if(s.lowJump)Object.assign(p,{y:433,vy:-415})
  if(s.jumping)Object.assign(r,{y:391,vy:-165})
  if(s.buff)p.power={type:'speed',life:4}
  Object.assign(b,{x:p.x+s.offset,y:p.y-s.up,vx:s.vx,vy:s.vy})
  if(s.wind&&!s.bounce)Object.assign(b,{x:p.x+345,y:426,vx:0,vy:0})
  if(s.bounce){
    b.y=427;b.vy=168
    m.boundaries()
  }
  if(s.mode==='reroll'||s.mode==='pickup'){
    m.pickup={x:425,y:336,type:'strike',life:4}
    Object.assign(b,{x:248,y:426,vx:s.mode==='pickup'?484:0,vy:0})
    if(s.mode==='pickup')m.lastTouch=0
  }
  if(s.mode==='resist'||s.mode==='race'){
    Object.assign(b,{x:826,y:426,vx:0,vy:0})
    if(s.mode==='resist'){
      m.pickup={x:826,y:426,type:s.effect,life:4}
      m.lastTouch=1;m.updatePowers()
    }
  }
  const still=()=>{
    const frame=hold(m,p,b)
    if(s.metric==='retreat'){
      frame.opponentX=r.x
      frame.opponentVx=r.vx
      frame.opponentPower=r.power&&{...r.power}
    }
    return frame
  }
  for(let k=0;k<=steps;k++){
    if(k===focus&&s.wind&&!s.bounce){
      b.x=p.x+s.offset;b.y=p.y-s.up
    }
    if(k===focus){
      if(s.head)Object.assign(b,{x:p.x+44,y:p.y-74,vx:s.vx,vy:s.vy})
      reach=kickReach(m,0,s.dir,!!s.aerial)
    }
    let keys={}
    if(s.mode==='resist'||s.mode==='race')keys={right:true}
    else if(s.mode==='reroll')keys={jump:k===0}
    else if(s.mode==='reload'||s.mode==='second'){
      if(!s.pair||kicks.length<2)keys=input(s.dir)
    }
    else if((k<focus&&!s.bounce)||(k>focus&&s.chase))keys={right:true}
    else if(k===focus&&!s.head&&s.mode==='shot')keys=input(s.dir)
    // A ball feeder for repeat-shot drills. Positions are sampled from the
    // live shot animation; the feed only replaces a ball that has left.
    if(s.mode==='reload'&&keys.kick&&k>0&&p.ready<=1/hz&&p.struck){
      Object.assign(b,{x:p.x+53,y:424,vx:0,vy:0,angle:0})
    }
    frames.push(still())
    // In the ice drill both opponents try to retreat from the same instant.
    const events=m.step(1/hz,keys,s.metric==='retreat'?{right:true}:{})
    if(k>=focus)peak=Math.max(peak,426-b.y)
    for(const e of events){
      if(e.type==='skill'&&e.player===0&&special<0)special=k+1
      if(e.type==='kick'&&e.player===0){
        kicks.push({tick:k+1,speed:Math.round(Math.abs(b.vx)),vy:b.vy})
        if(kicks.length===1)cooldown=p.ready
      }
      if(e.type==='power')outcome=e.kind
      if(s.goal&&e.type==='goal'){outcome='进球';goalAt=k+1}
      if(s.goal&&e.type==='hit'&&e.player===1)outcome='被挡'
    }
    if(m.phase!=='play'){frames.push(still());break}
  }
  const radius=pickupRadius(m,0)
  // Exclude the height of the incoming ball from the rebound measurement.
  let rebound=0,ground=-1,mark=null
  if(s.metric==='rebound'||s.metric==='ratio'||s.metric==='half'){
    ground=frames.findIndex((f,i)=>i>kicks[0].tick&&f.by>=426)
    if(ground>=0)rebound=Math.round(Math.max(...frames.slice(ground).map(f=>426-f.by)))
    if(s.metric==='ratio')mark=ratioTarget(frames[kicks[0].tick].bx)
    if(s.metric==='half')mark=(frames[kicks[0].tick].bx+886)/2
  }
  // The approach is shown with the ball already at the contact spot.
  if(s.wind&&!s.bounce)for(let k=0;k<focus;k++){
    frames[k].bx=frames[focus].bx
    frames[k].by=frames[focus].by
  }
  return {frames,focus,kicks,special,peak:Math.round(peak),rebound,ground,mark,reach,outcome,radius,cooldown,goalAt}
}

export function makeComparison(id,awake=false,option=0){
  const setup=scene(id,awake,option)
  const lanes=[false,true].map(bottom=>record(id,setup,awake,bottom))
  const {skill,awake:burst}=talents[id]
  return {setup,lanes,title:awake?burst.tag:skill,caption:awake?burst.detail:tips[id],hz}
}
