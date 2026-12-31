// Short isolated practice situations. Both lanes start with identical club
// ratings, score, ball and controls. No live match or saved career is touched.
import {Match} from './match.js?v=1.14.0'
import {talents,kickReach,pickupRadius} from './talents.js?v=1.14.0'
import {rules} from './variants.js?v=1.14.0'
import {awakening} from './rhythm.js?v=items'

const neutral={pace:80,shot:80,air:80,defense:80,overall:80,style:'control'}
const hz=180
const hold=(m,p,ball)=>({
  x:p.x,y:p.y,vy:p.vy,vx:p.vx,kick:p.kick,power:p.power&&{...p.power},
  bx:ball.x,by:ball.y,bvx:ball.vx,bvy:ball.vy,angle:ball.angle,opponent:m.players[1].y,
  effect:ball.effect?.type,beat:ball.effect?.beat,pierced:ball.effect?.used,
  item:m.pickup?.type,ready:Math.max(0,p.ready)
})
const input=(dir=0)=>({kick:true,left:dir<0,right:dir>0})
const tips=[
  '迎球射门先停球，趁停球按后退改成挑射。',
  '趁球刚弹起按住前进和射门，被挡后再挑射。',
  '被追平或落后时重新开球，接下来 4 秒更快出脚。',
  '趁球下落时前进射门，低球到折点突然上扬。',
  '迎着来球后退射门，把球挑得更高。',
  '站稳后单按射门，弧线球飞得更快。',
  '场上有道具时跳跃，改变它的种类。',
  '迎着来球跳起头槌，把球截向前场。',
  '在己方半场迎球射门，大脚反击。',
  '向前跑出速度，再按射门打出弹射球。',
  '起跳上升时迎球凌空射门，弧线瞄向门框下。',
  '贴近对手前进射门，低射自动变为过顶挑射。',
  '越过中线后后退射门，挑出更低的短弧线。',
  '带着疾速连续射门，第一脚后更快补射。',
  '跳起后留下一道矮墙，自动弹回第一记低射。',
  '趁对手跳起时射门，从脚下穿过。',
  '向前跑足 0.16 秒再射门，伸脚更远，随后加速。',
  '射门被挡后按住射门，对手没跳时补一脚挑射。',
  '强劲来球进入身边时，无需按键就能弹回。',
  '前进射门，挥脚头 0.06 秒命中可穿过被动封堵。',
  '对方触球后，前进低射截断球路，继续向前冲刺。',
  '在己方半场单按射门，远射瞄准横梁下方。',
  '前进射门先弹一小下，第二次触地再高高弹起。',
  '迎着快速下落的球起脚，球停 0.12 秒再飞出。',
  '跳到半空迎球射门，用上挑弧线越过防守。',
  '越过中线后，松开方向长按射门，更早踢出第二脚。',
  '对拉时地面单按射门，球飞到七成处突然下坠。',
  '跳高后再射门，球重砸草地，弹起时调整速度。',
  '后退挑射后向前追球，对手反击时回到出脚位置。',
  '己方半场单按射门，无道具效果的对手减速 1 秒。',
  '在己方半场前进射门，弧线球绕过门将。',
  '落后一球时，单按射门打出快速弧线球。',
  '中线附近或前场，趁对方刚出脚迎球抢射。',
  '起跳上升时射门，打出快速的凌空平射。',
  '在己方半场后退挑射，拖慢对手回防的脚步。',
  '趁球刚弹起时前进射门，让球再次砸向草地。',
  '对方快球越过中线时自动减速，给回防争取时间。',
  '站在地面挡住低球，球会短暂停在脚边。',
  '接到对方的球时单按射门，按住前进加速追球。',
  '迎着来球前进射门，打出突然抬高的弧线球。',
  '对方起跳时前进射门，快速低射穿过脚下。',
  '距门线 530 以内后退挑射，再按前进加速追球。'
]

function scene(id,awake,option){
  const kind=talents[id].key
  const setup={kind,x:190,offset:54,up:22,vx:0,vy:0,dir:0,wind:0,seconds:.66,mode:'shot'}
  const set=values=>Object.assign(setup,values)
  switch(kind){
    case 'yukino':set({vx:-275,offset:awake?88:54,metric:awake?'reach':'trap',redirect:true});break
    case 'kazusa':set(awake?{bounce:true,wind:.31,dir:1,offset:80,metric:'reach',seconds:.35}:
      {bounce:true,wind:.09,mode:'chain',x:425,defender:259,dir:1,seconds:.77});break
    case 'setsuna':set({mode:'restart',x:263,seconds:.46,metric:awake?'duration':'cooldown'});break
    case 'kurisu':set({dir:1,vy:325,up:49,offset:awake?87:54,metric:awake?'reach':'turn',seconds:.81});break
    case 'okabe':set({x:400,vx:awake?0:-175,dir:-1,seconds:1.19,metric:'peak'});break
    case 'mayuri':set({running:awake});break
    case 'haruhi':set({mode:awake?'pickup':'reroll',seconds:1.07});break
    case 'yuki':set({head:true,vx:awake?0:-220,vy:150});break
    case 'rea':if(awake)set({mode:'resist',effect:option?'slow':'freeze',seconds:1.12})
               else set({vx:-310});break
    case 'akira':if(awake)set({mode:'race',seconds:1.17})
                 else set({dir:1,wind:.28});break
    case 'meiya':set({aerial:true,descending:awake,vx:awake?0:-280,up:30,offset:awake?95:55,metric:awake?'reach':'peak'});break
    case 'sumika':set({dir:1,defender:awake?270:183,metric:'peak',seconds:.77});break
    case 'natsume':set({x:awake?355:515,dir:-1,seconds:1.15,metric:'peak'});break
    case 'mitsuha':set({mode:'reload',buff:!awake,seconds:.45});break
    case 'ed':set({mode:'wall',metric:'wall',x:300,offset:190,up:19,seconds:awake?1.68:.67,feed:awake?1.08:0});break
    case 'hachiman':set({defender:415,jumping:!awake,seconds:.53});break
    case 'asuna':set({dir:1,wind:awake ? .12 : .24,seconds:.44,chase:true,metric:'advance'});break
    case 'kirito':set(awake?{mode:'reload',seconds:.45}:{x:445,dir:1,defender:184,mode:'second',seconds:.54});break
    case 'gojo':set(awake?{vx:-275,offset:116,metric:'reach',seconds:.38}:{mode:'pulse',vx:-rules.incoming-100,offset:180,up:40,metric:'pulse',seconds:.46});break
    case 'yuji':set({dir:1,offset:awake?110:54,vx:awake?-330:0,seconds:.47,timing:true,defender:295,metric:'pierce'});break
    case 'megumi':set({dir:1,chase:true,intercept:!awake,vx:awake?0:-190,metric:'advance',seconds:.64});break
    case 'nobara':set({x:awake?540:190,defender:awake?360:580,seconds:awake ? .55 : .88,goal:true,metric:awake?'finish':null});break
    case 'yui':set({dir:1,offset:awake?90:54,metric:awake?'reach':'rebound',seconds:awake ? .15 : .72});break
    case 'mikuru':set({up:47,vy:awake?-245:245,seconds:.52,metric:'pause'});break
    case 'kanna':set({aerial:true,up:8,vx:awake?0:-220,vy:awake?150:0,defender:495,goal:true,seconds:.94});break
    case 'nozomi':set({mode:'reload',x:awake?190:540,seconds:.32,pair:true});break
    case 'nanami':set({x:265,up:20,dir:awake?1:0,seconds:.91,metric:'ratio',rally:true});break
    case 'tohka':set({aerial:true,lowJump:awake,up:awake?18:28,offset:awake?90:55,
      seconds:awake ? .21 : .54,metric:awake?'reach':'rebound'});break
    case 'kurumi':set({x:165,defender:590,dir:awake?0:-1,chase:true,seconds:1.34,metric:'rewind'});break
    // Keep the ball clear of the frozen player's label even at the last frame.
    case 'yoshino':set({x:125,defender:565,seconds:.53,metric:'retreat'});break
    case 'kotori':set({x:awake?515:180,dir:1,defender:awake?365:700,goal:true,seconds:awake ? .49 : .92});break
    case 'tomori':set({behind:!awake,seconds:.57});break
    case 'anon':set({mode:'press',metric:'press',dir:1,x:awake?190:524,seconds:.67,defender:225});break
    case 'rana':set({aerial:true,descending:awake,up:25,offset:awake?84:54,seconds:awake ? .17 : .49,
      metric:awake?'reach':null});break
    case 'soyo':set({x:awake?505:170,dir:-1,defender:awake?220:408,seconds:.52,metric:'retreat'});break
    case 'taki':set({dir:1,bounce:!awake,wind:awake?0:.08,seconds:.44,metric:'rebound'});break
    case 'sakiko':set({mode:'gate',x:190,defender:535,metric:'gate',seconds:.54});break
    case 'mutsumi':set({mode:'control',metric:'control',vx:-375,offset:102,seconds:awake?.96:.39,repeat:awake?.56:0});break
    case 'uika':set({chase:true,intercept:!awake,vx:awake?0:-200,metric:'advance',seconds:.67});break
    case 'umiri':set({dir:1,vx:awake?0:-210,metric:'peak',seconds:.55});break
    case 'nyamu':set({dir:1,defender:205,jumping:!awake,seconds:.32});break
    case 'miku':set({x:354,dir:awake?0:-1,chase:true,metric:'advance',seconds:awake ? .78 : .44});break
  }
  return setup
}

function record(id,s,awake,bottom){
  const m=new Match(1,['speed','strike'],true,[neutral,neutral]).setRoster([id,(id+1)%talents.length],'clear')
  if(s.mode==='restart'){
    m.score=[awake?1:0,1]
    m.serve(1)
  }
  const [p,r]=m.players,b=m.ball
  const state=m.formState.players[0]
  // The ordinary reference uses the same avatar, without their unique skill.
  // When showing awakening, keep the normal talent in the reference lane.
  if(!bottom&&!awake)p.hero=undefined
  const hot=bottom&&awake
  const frames=[],kicks=[],bounces=[]
  const focus=Math.round(s.wind*hz)
  let special=-1, peak=0, reach=0, outcome='',cooldown=0,goalAt=0
  let mark=null,turn=-1,crossing=-1,rewind=-1,barrier=0,traps=0,reprise=0
  const steps=focus+Math.round(s.seconds*hz)
  p.x=s.x;r.x=s.defender?s.x+s.defender:910
  r.hero=undefined
  if(hot&&!s.repeat)Object.assign(m.rhythm[0],{used:true,seconds:awakening.duration})
  if(s.behind)m.score[1]=1
  if(s.intercept||s.rally)m.lastTouch=1
  if(s.running)p.vx=288
  if(s.head)Object.assign(p,{y:401,vy:s.descending?126:-228})
  if(s.aerial)Object.assign(p,{y:401,vy:s.descending?115:-236})
  if(s.lowJump)Object.assign(p,{y:433,vy:-415})
  if(s.jumping)Object.assign(r,{y:391,vy:-165})
  if(s.buff)p.power={type:'speed',life:4}
  Object.assign(b,{x:p.x+s.offset,y:p.y-s.up,vx:s.vx,vy:s.vy})
  if(s.mode==='restart')Object.assign(b,{x:315,y:426})
  if(s.mode==='press'||s.mode==='gate'){
    // The neutral opponent actually kicks. The game creates the reaction window.
    Object.assign(b,{x:r.x-52,y:423})
    if(s.mode==='press')Object.assign(p,{ready:.23,struck:true})
  }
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
    frame.awake=m.rhythm[0].seconds>0
    if(s.mode==='wall'&&state.barrier>0)frame.wall=state.wallX
    if(s.metric==='rewind'&&state.clock>0)frame.anchor=state.anchor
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
    let keys={},rival={}
    if(s.metric==='retreat')rival={right:true}
    if(s.mode==='wall'){
      keys={jump:k===0,left:k<27}
      if(k===Math.round(s.feed*hz))b.vx=-620
    }
    else if(s.mode==='control'){
      // A second identical feed shows whether the skill has recovered.
      if(s.repeat&&k===Math.round(s.repeat*hz)){
        if(hot)m.rhythm[0].energy=100
        Object.assign(b,{x:p.x+s.offset,y:p.y-s.up,vx:s.vx,vy:0})
      }
    }
    else if(s.mode==='gate'||s.mode==='press'){
      if(!k)rival=input(-1)
      if(s.mode==='press'&&k>0&&k<25){
        if(k===1)reach=kickReach(m,0,s.dir,false)
        keys=input(s.dir)
      }
    }
    else if(s.mode==='restart')keys=k===0?input():{}
    else if(s.mode==='chain'&&k>=focus&&kicks.length<2)keys=input(s.dir)
    else if(s.redirect&&k>0&&k<25)keys={left:true}
    else if(s.mode==='resist'||s.mode==='race')keys={right:true}
    else if(s.mode==='reroll')keys={jump:k===0}
    else if(s.mode==='reload'||s.mode==='second'){
      if(s.mode==='reload'&&!s.pair||kicks.length<2)keys=input(s.dir)
    }
    else if((k<focus&&!s.bounce)||(k>focus&&s.chase))keys={right:true}
    else if(k===focus&&!s.head&&s.mode==='shot')keys=input(s.dir)
    // A ball feeder for repeat-shot drills. Positions are sampled from the
    // live shot animation; the feed only replaces a ball that has left.
    if(s.mode==='reload'&&keys.kick&&k>0&&p.ready<=1/hz&&p.struck){
      Object.assign(b,{x:p.x+53,y:424,vx:0,vy:0,angle:0})
    }
    frames.push(still())
    const prev=frames[k],events=m.step(1/hz,keys,rival)
    if(k===0&&s.mode==='wall')barrier=state.barrier||0
    if(k===0&&s.mode==='restart')reprise=state.reprise||0
    if(b.effect?.x!=null)mark=b.effect.x
    if((prev.effect==='flip'||prev.effect==='sevenths')&&!b.effect&&b.vx>0)turn=k+1
    if(s.metric==='gate'&&prev.bx>480&&b.x<=480)crossing=k+1
    if(s.metric==='rewind'&&prev.x-p.x>20)rewind=k+1
    if(b.effect?.type==='trap'&&prev.effect!=='trap')traps++
    if(b.y===426&&prev.by<426&&b.vy<0&&kicks.length)bounces.push(k+1)
    if(k>=focus)peak=Math.max(peak,426-b.y)
    for(const e of events){
      if(e.type==='skill'&&e.player===0&&special<0)special=k+1
      if(e.type==='kick'&&e.player===0){
        kicks.push({tick:k+1,kind:e.kind,speed:Math.round(Math.abs(b.effect?.vx??b.vx)),vy:b.effect?.vy??b.vy})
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
  let rebound=0,ground=-1
  if(s.metric==='rebound'){
    ground=frames.findIndex((f,i)=>i>kicks[0].tick&&f.by>=426)
    if(ground>=0)rebound=Math.round(Math.max(...frames.slice(ground).map(f=>426-f.by)))
  }
  if(s.metric==='ratio'&&mark==null){
    const start=frames[kicks[0].tick].bx
    mark=start+(886-start)*.7
  }
  // The approach is shown with the ball already at the contact spot.
  if(s.wind&&!s.bounce)for(let k=0;k<focus;k++){
    frames[k].bx=frames[focus].bx
    frames[k].by=frames[focus].by
  }
  return {frames,focus,kicks,special,peak:Math.round(peak),rebound,ground,mark,reach,outcome,radius,cooldown,goalAt,
    turn,crossing,rewind,barrier,traps,reprise,bounces}
}

export function makeComparison(id,awake=false,option=0){
  const setup=scene(id,awake,option)
  const lanes=[false,true].map(bottom=>record(id,setup,awake,bottom))
  const {skill,awake:burst}=talents[id]
  return {setup,lanes,title:awake?burst.tag:skill,caption:awake?burst.detail:tips[id],hz}
}
