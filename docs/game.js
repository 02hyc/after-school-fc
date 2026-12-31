import {setupSound,settings,configure,silent,nowPlaying,retryMusic,playGround,pauseMusic,unlock,sound} from './sound.js?v=bands42'
import {cupTeams,matchTeams} from './strength.js?v=bands42'
import {quickReport} from './report.js?v=bands42'
import { Match } from './match.js?v=1.14.0'
import {drawAura,drawShotTrail} from './aura.js?v=bands42'
import {talents,pickupRadius} from './talents.js?v=1.14.0'
import {awakening,awakeningText} from './rhythm.js?v=items'
import { drawPlayer,ready } from './sprites.js?v=bands42'
import {coast,scenery,fetchScene} from './coast.js?v=bands42'
import {localVenue,cupVenue,glyph,validSite,validWeather,venueText,venue} from './grounds.js?v=bands42'
import {setupViewport,gameRect,gamePoint,touchControls} from './viewport.js?v=layout1111'
import {sizeMatch,pitchFit} from './match-layout.js?v=layout1111'
import {makeLink,makePlayback,inviteCode} from './friend-link.js?v=1.14.0'
import {makeLobby} from './friend-lobby.js?v=bands42'
import {friendVenue} from './friend-rules.js?v=bands42'
import {drawPreview,openPicker,hidePicker} from './venue-picker.js?v=bands42'
import {squads,names,abilities,teamLabel,shortName,badge} from './roster.js?v=bands42'
import {titles,createCup,validCup,nextOpponent,completeRound,standings} from './cup.js?v=bands42'
import {showPicker,showHub,showStandings,firstLeg,cupIcon} from './league.js?v=1.14.0'
import {showShootout,showFriendShootout} from './shootout.js?v=bands42'
import {combo,pickup,effect,aim,breakIce,fieldSkills} from './effects.js?v=1.14.0'
import {itemDemoMarkup,mountItemDemo} from './item-demo.js?v=1.14.0'
import {itemProfile} from './items.js'
import { ballArt, goal } from './art.js?v=motion'
import {career,loadCareer,award,levelOf} from './career.js?v=bands42'
import {readPattern} from './reading.js'
import {lanes,offer,counts,train,trainingDue,restoreCourses,applyTraining,trainingGains} from './training.js?v=impact'
import {paintPortraits,playerPage,receipt,duelCard,trainingCards,encounters,pairing,readAlbum,albumMarkup} from './journal.js?v=1.14.0'

const $=id=>document.getElementById(id)
const canvas=$('screen'), ctx=canvas.getContext('2d',{alpha:false})
const {round,min,max,sin,cos,PI,abs,random}=Math
const ball=ballArt()
let teams=[2,7],people=[0,1],loaded=false
let cup=null,mid=null,touring=false,period=0,liveTeams=[],liveRound=0,storeOK=true,lastSaved=0
let site='home',climate='auto',park,fromQuick=null
let album=readAlbum(),returnPanel=null,opponentRead=null
let challenge=null,online=null
const exhibition=()=>online?.park??challenge?.venue??localVenue(people,site,climate)
function exhibitionTeams(){
  // A manually selected ground is neutral. Exhibition and practice share the
  // same conditions without rolling form when either player opens the picker.
  const host=challenge?null:site==='home'?teams[0]:site==='away'?teams[1]:null
  return matchTeams(teams,host,exhibition().climate,0,false)
}
let practice=false,resetAfter=0,stopDemo=null
const aiOptions=[
  [-1,'陪练','出脚慢，不预判球路'],
  [0,'新手','较少上抢，适合入门'],
  [1,'普通','主动争球，识别惯用球路'],
  [1.5,'进阶','快速回防，伺机反击'],
  [2,'高手','紧逼抢断，擅长挑射'],
  [2.5,'大师','抢高点，趁你起跳打低射']
]
const levelName=id=>aiOptions.find(([key])=>key===id)[1]
const aiLevels=aiOptions.map(([id])=>id)
const modes=touchControls?aiLevels:[...aiLevels,3]
// Keep the last CPU level independently of local two-player mode (ID 3).
let aiLevel=0,mode=0,savedMix=null, stats={wins:0,games:0,goals:0,streak:0,best:0,cups:0}
const lineup=()=>online?.teams??(touring?liveTeams:teams)
const indexOf=side=>online?.ids[side]??(touring?cup.avatars[liveTeams[side]]:(challenge?.ids??people)[side])
const duo=()=>!online&&!practice&&!touring&&mode===3
const clickTone=()=>sound('ui')
const duoIds=(arr,max)=>Array.isArray(arr)&&arr.length===2&&arr[0]!==arr[1]&&arr.every(i=>Number.isInteger(i)&&i>=0&&i<max)
function readState(){
  try{
    const data=JSON.parse(localStorage.getItem('afc.v1'))
    if(!data)return
    const previous=data.aiLevel??data.mode
    if(aiLevels.includes(previous))aiLevel=previous
    mode=data.mode===3&&!touchControls?3:aiLevel
    if(data.schema===2&&duoIds(data.teams,squads.length))teams=data.teams
    else if(duoIds(data.teams,16))teams=data.teams.map(i=>i+36)
    if(duoIds(data.people,names.length))people=data.people
    else if(data.avatar===1)people=[1,0]
    if(validSite(data.site))site=data.site
    if(validWeather(data.climate))climate=data.climate
    savedMix=data.mix||{muted:!!data.muted}
    loadCareer(data.career)
    album=readAlbum(data.album)
    for(const k of Object.keys(stats))if(Number.isSafeInteger(data.stats?.[k])&&data.stats[k]>=0)stats[k]=data.stats[k]
    if(validCup(data.cup)){
      cup=data.cup
      restoreCourses(cup)
      // Retain the saved fixtures and match but drop the retired wardrobe flag.
      delete cup.wear
    }
    if(cup?.status==='active'&&data.mid?.round===cup.round&&[0,1,2].includes(data.mid.period)){
      const state=Match.restore(data.mid.match)
      if(!state.allowDraw)return
      const kicks=data.mid.shootout
      if(state.phase!=='end'&&!kicks||state.phase==='end'&&Array.isArray(kicks?.shots)&&kicks.shots.every(x=>x===1||x===0)){
        mid={round:cup.round,period:data.mid.period,match:state.snapshot(),shootout:kicks||null}
      }
    }
  }catch{}
}
readState()
function save(){
  try{
    localStorage.setItem('afc.v1',JSON.stringify({schema:2,stats,career,album,mix:settings(),mode,aiLevel,teams,people,cup,mid,site,climate}))
    storeOK=true
  }catch{storeOK=false}
}
function checkpoint(){
  if(touring&&game&&game.phase!=='end'&&cup.status==='active'){
    mid={round:liveRound,period,match:game.snapshot(),shootout:null}
    save();lastSaved=performance.now()
  }
}

let game=null,dialog='',remaining=0,announcement=0,fx=[],trail=[],lastFrame=0
let trailOwner=null,tryAwake=false
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let W,H,S,ox,oy,base,pitch,area,menuHeight,menuY,menuMid,blobR,spread
let screenBallY=y=>y
function updateSoundUI(){
  $('audio').classList.toggle('muted',silent())
  $('audio').setAttribute('aria-label',silent()?'声音设置，已静音':'声音设置')
  if(dialog!=='sound')return
  const mix=settings()
  const control=$('trackTitle')
  if(!control)return
  control.textContent=nowPlaying()
  for(const name of ['music','effects']){
    const value=mix.muted?0:mix[name]
    const input=$('vol-'+name)
    input.value=value;input.style.setProperty('--level',value+'%')
    $('num-'+name).textContent=value+'%'
  }
  const btn=$('actions').lastElementChild
  btn.textContent=silent()?'恢复声音':'全部静音'
}
setupSound(savedMix,updateSoundUI)
function returnSound(){
  closeBox()
  if(game)pause()
}
function soundSettings(){
  clickTone()
  const sliders=[['music','背景音乐'],['effects','比赛音效']].map(([key,label])=>
    '<label class="mixRow" for="vol-'+key+'"><span>'+label+'</span><input type="range" id="vol-'+key+'" aria-label="'+label+'" min="0" max="100" step="1"><output id="num-'+key+'"></output></label>').join('')
  const track='<div class="trackLine"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 16V5l12-2v11M8 8l12-2"/><ellipse cx="5" cy="17" rx="3" ry="2.5"/><ellipse cx="17" cy="15" rx="3" ry="2.5"/></svg><span>'+park.title+'</span><button id="trackTitle"></button></div>'
  box('sound','声音设置',track+sliders,[['完成',returnSound],['全部静音',()=>{
    const mix=settings()
    if(silent())configure({muted:false,...(!mix.music&&!mix.effects?{music:52,effects:80}:{})})
    else configure({muted:true})
    save();sound('ui')
  }]])
  pauseMusic(false)
  $('trackTitle').onclick=()=>{if(!silent()&&settings().music)retryMusic()}
  for(const key of ['music','effects']){
    const el=$('vol-'+key)
    el.oninput=()=>{
      const wasMuted=settings().muted
      configure({...(wasMuted?{music:0,effects:0}:{}),muted:false,[key]:Number(el.value)})
      save()
    }
    el.onchange=()=>{if(key==='effects')sound('kick')}
  }
  updateSoundUI()
}
$('audio').onclick=soundSettings
function levelLabel(){
  $('difficulty').querySelector('span').textContent='难度 · '+levelName(aiLevel)
  $('difficulty').setAttribute('aria-label','全局难度，当前'+levelName(aiLevel))
}
function applyLevel(value){
  if(!aiLevels.includes(value))return
  aiLevel=value
  if(mode!==3||!game)mode=value
  if(game&&!duo()&&!practice&&game.phase!=='end'){
    game.setDifficulty(value)
    opponentRead=readPattern(game.history,game.plan?.reading)?.kind
  }
  levelLabel()
  if(touring&&game?.phase!=='end')checkpoint()
  else save()
}
function difficultyPanel(){
  const from=dialog
  clickTone()
  let selected=aiLevel
  if(from==='club')$('clubPanel').hidden=true
  returnPanel=from==='club'?hub:from==='pause'?returnGuide:closeBox
  const rows=aiOptions.map(([id,label,desc],index)=>{
    const bars=aiOptions.map((_,n)=>'<i class="'+(n<=index?'lit':'')+'"></i>').join('')
    return '<button data-difficulty="'+id+'" aria-pressed="'+(selected===id)+'"><span class="levelBars" aria-hidden="true">'+bars+'</span><b>'+label+'</b><span>'+desc+'</span></button>'
  }).join('')
  box('difficulty','全局难度','<div class="levelList">'+rows+'</div><p class="levelNote">快速对战、特别对决和欧冠共用，暂停时也可调整。</p>',
    [['保存难度',()=>{applyLevel(selected);returnPanel()}],['取消',returnPanel]])
  const list=$('copy').querySelectorAll('[data-difficulty]')
  for(const btn of list)btn.onclick=()=>{
    clickTone();selected=Number(btn.dataset.difficulty)
    for(const item of list)item.setAttribute('aria-pressed',String(item===btn))
  }
}
$('difficulty').onclick=difficultyPanel
levelLabel()
function badges(){
  const label=cup?.status==='active'?(!mid&&trainingDue(cup)?'欧冠训练':'继续欧冠'):'欧冠之路'
  $('enterCup').querySelector('span').textContent=label
  $('enterCup').setAttribute('aria-label',label)
  teams.forEach((id,i)=>{
    const btn=$('team'+i)
    btn.innerHTML='<b>'+badge(id)+'<span>'+shortName(id)+'</span></b><small>'+names[people[i]]+'</small>'
    btn.classList.toggle('long',shortName(id).length>4)
    btn.setAttribute('aria-label','更换'+(i?'客':'主')+'队，当前为'+squads[id][1]+'，'+names[people[i]])
    btn.onclick=()=>select(i)
  })
}
badges()
function resize(){
  W=canvas.clientWidth;H=canvas.clientHeight
  if(!W||!H)return
  let d=min(window.devicePixelRatio||1,2,3200/max(W,H))
  canvas.width=round(W*d);canvas.height=round(H*d)
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
  ctx.imageSmoothingEnabled=true
  const next=game&&touring?cupVenue(cup,liveRound):exhibition()
  if(park?.key!==next.key||park?.climate!==next.climate){
    $('field').classList.toggle('night',next.night)
    $('field').dataset.ground=next.key
    $('field').dataset.weather=next.climate
    $('groundButton').innerHTML=glyph(next.climate)+'<span>球场</span>'
    $('groundButton').title=next.title+' · '+next.condition
    $('groundButton').setAttribute('aria-label','球场与天气，'+$('groundButton').title)
    park=next
    playGround(park.key)
  }
  area=gameRect($('safe'))
  const tall=H>=W
  if(!game){
    const pickTop=gameRect($('pick')).top, margin=min(16,area.height*.021)
    if($('field').hasAttribute('data-compact')){
      // Align the canvas and its tap targets to the real columns, even when
      // a notch leaves the safe area off-centre or Safari zooms the page.
      const a=gameRect($('team0')), b=gameRect($('team1'))
      menuMid=(a.left+a.width/2+b.left+b.width/2)/2
      spread=menuMid-a.left-a.width/2
      menuY=min(area.top+area.height*.73,pickTop-margin)
      menuHeight=min(area.height*.37,spread*.92,(menuY-gameRect($('tools')).bottom)*.87)
    }else{
      menuMid=W/2
      menuY=tall?pickTop-$('team0').offsetHeight-2.3*margin:min(area.top+area.height*.739,pickTop-area.height*.018)
      menuHeight=min((menuY-area.top)*(tall?.53:.54),W*.443)
      spread=tall?W*.246:min(W*.287,max(W*.24,menuHeight*.99))
      for(let i=0;i<2;i++){
        $('team'+i).style.top=menuY-area.top+margin+'px'
        $('team'+i).style.left=(menuMid-area.left+(i?spread:-spread))+'px'
      }
    }
    blobR=min(W*.046,menuHeight*.121)
    pitch=coast(W,H,menuY,park)
  }else{
    const ceiling=area.top+sizeMatch($('match'),area)
    // Keep even the outer stroke of the posts and the players' shadows
    // above the mobile buttons, accounting for the actual safe-area insets.
    let ground=area.top+area.height*(tall && touchControls ? .67 : .817)
    if(touchControls)ground=min(ground,gameRect($('pad')).top-max(11,area.height*.04))
    const frame=pitchFit(area,ground,ceiling)
    if(S!==frame.scale||oy!==frame.top)trail=[]
    S=frame.scale;ox=frame.left;oy=frame.top
    base=ground;screenBallY=frame.ballY
    pitch=coast(W,H,base,park)
  }
}
const paintBall=(x,y,r,angle)=>{
  ctx.save();ctx.translate(round(x),round(y));ctx.rotate(angle);ctx.drawImage(ball,-r,-r,r*2,r*2);ctx.restore()
}
function shadow(x,y,r){
  ctx.save()
  ctx.translate(x,y);ctx.scale(1,.18)
  const gradient=ctx.createRadialGradient(0,0,0,0,0,r)
  gradient.addColorStop(0,'#1e292992');gradient.addColorStop(.55,'#26362650');gradient.addColorStop(1,'#162e2400')
  ctx.fillStyle=gradient;ctx.fillRect(-r,-r,r*2,r*2)
  ctx.restore()
}
function menuFrame(t){
  const mid=menuMid
  for(let team=0;team<2;team++){
    const x=mid+(team?spread:-spread)
    shadow(x,menuY,menuHeight*.385)
    drawPlayer(ctx,team,x,menuY,menuHeight,{time:t,index:indexOf(team),mood:'intro'})
  }
  const lift=abs(sin(t*1.72))**.85
  shadow(mid,menuY,blobR*(1.18-.2*lift))
  paintBall(mid,menuY-blobR-(.06+lift*.47)*blobR,blobR,t*.42)
}
function burst(x,y,num,goal=false){
  for(let i=0;i<num;i++){
    let a=random()*PI*2,v=goal?120+random()*560:70+random()*140
    fx.push({x,y,dx:cos(a)*v,dy:sin(a)*v-(goal?310:72),life:goal?1.55:.15+random()*.12,
      color:(goal?['#ff5e4c','#28b9ff','#fff69b','#ffdd38','#fff']:['#ffbd35','#ffed66','#ffffff'])[i%(goal?5:3)],size:goal?6:5})
  }
}
function playerMark(x,y,team){
  ctx.beginPath();ctx.moveTo(x-10,y);ctx.lineTo(x,y+12);ctx.lineTo(x+10,y);ctx.closePath()
  ctx.fillStyle=team?'#b74536':'#2555aa';ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.fill();ctx.stroke()
}
function matchFrame(t,dt){
  ctx.save();ctx.translate(ox,oy);ctx.scale(S,S)
  const {players,ball:b,phase,scorer}=game
  for(let team=0;team<=1;team++)goal(ctx,team,ox/S)
  if(game.pickup)pickup(ctx,game.pickup,t,game.lastTouch==null?undefined:pickupRadius(game,game.lastTouch))
  if(practice&&game.restart&&!remaining){
    const {player}=game.restart
    if(!player||duo())aim(ctx,game,game.restartKind(read(player)),t,screenBallY)
  }
  shadow(b.x,445,12+7*b.y/445)
  const landing=game.landingHint(online?.side??0)??(duo()?game.landingHint(1):null)
  if(landing!=null){
    ctx.save();ctx.translate(landing,444)
    ctx.strokeStyle='#203d59';ctx.lineWidth=6
    ctx.beginPath();ctx.ellipse(0,0,23,5,0,0,PI*2);ctx.stroke()
    ctx.strokeStyle='#ffeda3';ctx.lineWidth=3;ctx.stroke()
    ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(0,-38);ctx.stroke()
    ctx.restore()
  }
  for(let p of players)shadow(p.x,445,23+10*p.y/445)
  fieldSkills(ctx,game,t,reducedMotion.matches)
  if(!reducedMotion.matches)for(const burst of iceBursts){
    if(burst)breakIce(ctx,burst.x,burst.y,burst.age,burst.immune)
  }
  const chargedTrail=trailOwner!==null&&game.rhythm[trailOwner].seconds>0
  const ballY=screenBallY(b.y)
  if(chargedTrail)drawShotTrail(ctx,{x:b.x,y:ballY},trail,talents[indexOf(trailOwner)].awake,reducedMotion.matches)
  for(let i=0;i<2;i++){
    if(game.rhythm[i].seconds>0)drawAura(ctx,game,i,t,talents[indexOf(i)].awake,reducedMotion.matches)
  }
  for(let i=0;i<2;i++){
    let p=players[i]
    let mood=phase==='goal'?scorer===i?'win':'lose':'play'
    const frozen=p.power?.type==='freeze'
    let jump=mood==='win'?abs(sin(game.delay*8))*19:0
    if(!reducedMotion.matches&&mood==='win'&&levelOf(indexOf(i))>=5){
      ctx.save();ctx.translate(p.x,p.y-40-jump)
      for(let j=0;j<6;j++){
        const a=t*2+j*PI/3,x=49*cos(a),y=52*sin(a),r=4+3*sin(t*6+j*2)
        ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x,y-1.55*r)
        ctx.lineTo(x+r,y);ctx.lineTo(x,y+1.55*r)
        ctx.fillStyle=j%2?'#fffce8':'#ffdb88';ctx.fill()
      }
      ctx.restore()
    }
    drawPlayer(ctx,i,p.x,p.y-jump,92,{time:frozen?0:t,index:indexOf(i),vy:p.vy,kick:p.kick,run:p.vx/292,air:p.y<444,mood})
    effect(ctx,p,i,t)
    if(p.kick>.2){
      ctx.beginPath();ctx.arc(p.x,p.y-26,40,i?.87*PI:.02*PI,i?1.24*PI:.39*PI)
      ctx.strokeStyle='rgba(255,245,208,'+p.kick*.9+')';ctx.lineWidth=4;ctx.stroke()
    }
    if(phase==='play'&&(i===(online?.side??0)||duo()))playerMark(p.x,p.y-119+2*sin(t*4),i)
  }
  for(let i=0;!chargedTrail&&i<trail.length;i++){
    let part=trail[i]
    ctx.fillStyle='rgba(255,249,151,'+(.10+i*.063)+')'
    let r=6+i*2;ctx.fillRect(part.x-r,part.y-r,2*r,2*r)
  }
  if(!practice&&game.restart&&!remaining){
    // An unobtrusive possession timer at the restart spot.
    ctx.beginPath()
    ctx.arc(b.x,b.y,24,-PI/2,-PI/2+2*PI*game.restart.life/4)
    ctx.lineWidth=3.5;ctx.strokeStyle='#fff1ab';ctx.stroke()
  }
  paintBall(b.x,ballY,19,b.angle)
  for(let team=0;team<2;team++)goal(ctx,team,ox/S,true)
  for(let p of fx){
    ctx.fillStyle=p.color;ctx.fillRect(round(p.x),round(p.y),p.size,p.life>.3?11:p.size)
    p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=880*dt;p.life-=dt
  }
  fx=fx.filter(p=>p.life>0)
  ctx.restore()
}
function setCall(label='',big=false,duration=0){
  $('call').textContent=label;$('call').classList.toggle('big',big);announcement=duration
  $('matchHud').classList.toggle('calling',!!label)
  $('matchHud').classList.toggle('celebrating',!!label&&game?.phase==='goal')
}
const tech=[...$('tech').querySelectorAll('span')],popTimers=[0,0]
const iceBursts=[null,null]
const awakenings=[0,1].map(i=>{
  const panel=document.createElement('aside')
  panel.className='awakePanel side'+i
  panel.hidden=true
  panel.innerHTML='<canvas width="130" height="146" aria-hidden="true"></canvas><div><em>觉醒</em><strong></strong></div><time></time><i></i>'
  tech[i].before(panel)
  return {panel,canvas:panel.firstElementChild,name:panel.querySelector('strong'),time:panel.querySelector('time')}
})
function showAwakening(i,form){
  const {panel,canvas,name,time}=awakenings[i]
  const active=form.seconds>0&&game.phase!=='end'
  if(!active){
    if(!panel.hidden)panel.hidden=true
    return
  }
  if(panel.hidden||panel.dataset.player!==String(indexOf(i))){
    const id=indexOf(i),profile=talents[id].awake
    panel.dataset.player=id
    panel.style.setProperty('--accent',profile.color)
    panel.style.setProperty('--glow',profile.light)
    name.textContent=profile.tag
    panel.setAttribute('aria-label',names[id]+'觉醒 · '+profile.tag)
    const c=canvas.getContext('2d')
    c.clearRect(0,0,130,146)
    drawPlayer(c,i,65,145,139,{index:id,time:.25,mood:'win'})
    panel.hidden=false
  }
  const label=(Math.ceil(form.seconds*10)/10).toFixed(1)+'s'
  if(time.textContent!==label){
    time.textContent=label
    panel.style.setProperty('--leftTime',form.seconds/awakening.duration)
    panel.classList.toggle('finishing',form.seconds<=2)
  }
}
function pop(i,text,color,duration=720){
  const el=tech[i]
  el.textContent=text;el.style.background=color
  popTimers[i]=duration/1000
}
function clearPops(){
  tech.forEach((e,i)=>{iceBursts[i]=null;popTimers[i]=0;e.textContent=''})
}
function tickFeedback(dt){
  for(let i=0;i<2;i++){
    if(popTimers[i]>0&&(popTimers[i]-=dt)<=0)tech[i].textContent=''
    if(iceBursts[i]&&(iceBursts[i].age+=dt)>=.36)iceBursts[i]=null
  }
}
function setText(el,txt){if(el.textContent!==txt)el.textContent=txt}
function restartUI(){
  const r=game.restart
  const show=practice&&!!r&&!remaining
  const bar=$('kickInfo')
  if(bar.hidden===show)bar.hidden=!show
  if(!show)return
  const i=r.player
  setText($('kickSide'),'定位球练习　·　'+combo[game.restartKind(read(i))])
  setText($('kickGuide'),pressed(i+'kick')?'松开射门，再按一次':'左挑射 · 右低射 · 跳起凌空')
}
// A neutral final has a single shared caption. Reserve both timer slots even
// when only one side has a pickup so the caption always stays on centre.
function finalContext(){
  const caption=$('matchContext')
  const active=touring&&liveRound===16
  if(active === caption.hidden)caption.hidden = !active
  if(!active)return
  const extra=period===1?'上':period===2?'下':''
  const full='决赛'+(extra?'加时'+extra+'半场':'')+' · 中立场 · '+park.title
  const brief=extra?'决赛 · 加时'+extra:'决赛 · 中立场'
  if(caption.getAttribute('aria-label')!==full){
    caption.setAttribute('aria-label',full)
    caption.firstElementChild.textContent=full
    caption.lastElementChild.textContent=brief
  }
}
function hud(){
  restartUI()
  finalContext()
  const {score,time,overtime}=game,sec=Math.ceil(time)
  for(let i=0;i<2;i++){
    const perk=game.players[i].power,badge=$('b'+i)
    const form=game.rhythm[i]
    const meter=$(i?'red':'blue')
    showAwakening(i,form)
    const fill=round(form.seconds>0?form.seconds/awakening.duration*100:form.energy)+'%'
    if(meter.style.getPropertyValue('--charge')!==fill)meter.style.setProperty('--charge',fill)
    meter.classList.toggle('activeForm',form.seconds>0)
    meter.classList.toggle('spent',!form.seconds&&(form.used||practice))
    let info=i===0&&!touring&&!practice?'快速对战':''
    if(online)info=i===online.side?(ping==null?'我方':'我方 '+ping+' ms'):(i?'好友 · 右':'好友 · 左')
    if(online?.period&&i!==online.side)info=online.period===1?'加时上半场':'加时下半场'
    if(touring&&liveRound<16){
      if(i===0)info=period?'加时'+(period===1?'上':'下')+'半场':liveRound<8?'欧冠 · 第 '+(liveRound+1)+'/8 轮':titles[liveRound]
      else if(liveRound>=9&&liveRound%2){
        const prev=firstLeg(cup,liveRound)
        info='总比分 '+(prev[0]+score[0])+' – '+(prev[1]+score[1])
      }else info=cup.rounds[liveRound].find(m=>m.a===cup.team).home===cup.team?'主场':'客场'
    }
    // Never show zero while an effect is still active. Short freezes need
    // the second decimal to distinguish resistance from a full freeze.
    let txt=info
    if(perk){
      const freeze=perk.type==='freeze',scale=freeze?100:10
      const left=(Math.max(1,Math.ceil(perk.life*scale-1e-8))/scale).toFixed(freeze?2:1)
      txt=abilities[perk.type][2]+' '+left+'s'
      const total=perk.total??itemProfile(perk.type,game.players[i].hero,game.players[i].attributes?.resistant).seconds
      badge.style.setProperty('--remaining',min(1,perk.life/total))
    }
    const freeze=perk?.type==='freeze'
    if(i===(online?.side??0)){
      for(const btn of padButtons){
        const resting=btn.dataset.bind.endsWith('jump')&&game.players[i].recovery>0
        btn.classList.toggle('frozen',freeze)
        btn.classList.toggle('recover',!!resting)
      }
    }
    if(badge.textContent!==txt){
      badge.classList.toggle('timed',!!perk)
      badge.style.backgroundColor=perk?abilities[perk.type][1]:''
      badge.classList.toggle('stage',!perk&&!!info)
      badge.textContent=txt
    }
    const el=$('s'+i)
    if(el.textContent!==String(score[i]))el.textContent=score[i]
  }
  const label=practice?'练习':overtime?'加时':sec>59?'1:00':'0:'+String(sec).padStart(2,'0')
  if($('clock').textContent!==label)$('clock').textContent=label
  $('clock').classList.toggle('urgent',sec<=10)
}
function event(e){
  sound(e.type)
  switch(e.type){
    case 'skill':
      pop(e.player,e.name,e.player?'#974e47':'#205985',960)
      burst(e.x,e.y-40,9)
      break
    case 'immune':
      iceBursts[e.player]={x:e.x,y:e.y,age:0,immune:true}
      pop(e.player,e.cleared?'解除减速':'免疫'+abilities[e.kind][2],'#743861',920)
      break
    case 'expired':
      if(e.kind==='freeze'){
        iceBursts[e.player]={x:e.x,y:e.y,age:0}
        pop(e.player,'已解冻','#236981',460)
        sound('thaw')
      }
      break
    case 'power':{
      burst(e.x,e.y,19)
      const label=abilities[e.kind][2]
      let message=label
      if(e.percent<0)message=label+' −'+Math.abs(e.percent)+'%'
      else if(e.percent>0)message=label+' +'+(e.seconds-e.base)+'秒'
      else if(e.extended&&e.source===e.player)message='远距'+label
      if(e.extended&&e.source!==e.player)pop(e.source,'远距拾取','#2b5976')
      pop(e.player,message,abilities[e.kind][1],e.kind==='freeze'?e.seconds*1000:960)
      break
    }
    case 'kick':
      burst(e.x,e.y,12)
      if(e.kind&&practice&&!game.events.some(a=>a.type==='skill'))pop(e.player,combo[e.kind],'#244665')
      if(!online&&!e.player&&!duo()&&!practice){
        const read=readPattern(game.history,game.plan?.reading)
        if(read&&opponentRead!==read.kind)pop(1,read.label,'#894b43',1300)
        opponentRead=read?.kind
      }
      break
    case 'hit':case 'post':burst(e.x,e.y,7);break
    case 'goal':
      clearPops();setCall(shortName(lineup()[e.player])+'进球！')
      burst(e.x,360,85,true);burst(480,250,46,true)
      break
    case 'serve':
      setCall();fx=[];trail=[];clearPops()
      if(practice)resetDrill()
      break
    case 'overtime':setCall('加时 · 一球决胜',false,1.45);break
    case 'end':finish(e.player);break
  }
}
function advance(dt){
  tickFeedback(dt)
  if(announcement>0&&(announcement-=dt)<=0)setCall()
  if(online){
    if(!remaining&&game.phase!=='end'){
      online.playback.input(read(0))
      online.playback.draw(performance.now())
      trackBall()
    }
    taps.clear()
    return
  }
  if(remaining>0){
    const prev=Math.ceil(remaining/.58)
    remaining=max(0,remaining-dt)
    const n=Math.ceil(remaining/.58)
    if(prev!==n){
      if(n){setCall(n,true);sound('ready')}
      else{if(game.restart)setCall();else setCall('开球！',false,.43);sound('start')}
    }
    return
  }
  if(practice){
    if(game.restart)game.restart.life=4
    else if(game.phase==='play'&&(resetAfter-=dt)<=0)resetDrill()
  }
  const events=game.step(dt,read(0),duo()?read(1):practice?{}:undefined)
  taps.clear()
  for(const e of events)event(e)
  if(game.phase==='end'||dialog)return
  if(touring&&(performance.now()-lastSaved>1000||events.some(e=>e.type==='goal'||e.type==='serve')))checkpoint()
  trackBall()
  hud()
}
function trackBall(){
  const b=game.ball
  if(trailOwner!==game.lastTouch){trailOwner=game.lastTouch;trail=[]}
  const glowing=trailOwner!==null&&game.rhythm[trailOwner].seconds>0
  if(abs(b.vx)>(glowing?180:590)&&game.phase==='play'){
    trail.push({x:b.x,y:screenBallY(b.y)});if(trail.length>(glowing?8:5))trail.shift()
  }else trail.shift()
}
function loop(now){
  const dt=min(.05,max(0,(now-lastFrame)/1000))
  lastFrame=now
  if(dialog==='grounds')drawPreview(now/1000)
  if(!dialog&&pitch&&!reconnecting){
    const t=now/1000
    if(game)advance(dt)
    pitch(ctx,t)
    if(game)matchFrame(t,dt)
    else menuFrame(t)
  }
  requestAnimationFrame(loop)
}

// Multitouch controls. Keep a pointer per finger and allow sliding between keys.
const held=new Map(), keys=new Set(), taps=new Set()
const bindings={
  KeyA:'0left',KeyD:'0right',KeyW:'0jump',KeyF:'0kick',Space:'0kick',
  ArrowLeft:'1left',ArrowRight:'1right',ArrowUp:'1jump',Slash:'1kick',ArrowDown:'1kick',Enter:'1kick'
}
const directions={
  left:'<svg viewBox="0 0 24 24"><path fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M11 5l-7 7 7 7M4 12h16"/></svg>',
  right:'<svg viewBox="0 0 24 24"><path fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M13 5l7 7-7 7m7-7H4"/></svg>'
}
const labels={left:'向左',right:'向右',jump:'跳跃',kick:'射门'}
let padButtons=[]
function preparePad(){
  const pad=$('pad')
  $('guide').textContent=practice&&!touchControls?'方向键瞄准　 ↑ 跳跃　 空格射门':''
  if(!touchControls||padButtons.length)return
  pad.hidden=false
  for(const set of [['left','right'],['jump','kick']]){
    const group=document.createElement('div')
    group.className='padgroup'
    for(let move of set){
      const btn=document.createElement('button')
      btn.className='chunk '+(directions[move]?'direction':move==='jump'?'jump':'gold')
      btn.setAttribute('aria-label',labels[move])
      btn.dataset.bind='0'+move;btn.innerHTML=directions[move]||labels[move]
      group.appendChild(btn)
      padButtons.push(btn)
    }
    pad.appendChild(group)
  }
}
function pressed(name){return keys.has(name)||[...held.values()].includes(name)}
function read(side){
  const value=k=>pressed(side+k)||taps.has(side+k)
  return {left:value('left'),right:value('right'),jump:value('jump'),kick:value('kick')}
}
function light(){
  for(const btn of padButtons)btn.classList.toggle('held',pressed(btn.dataset.bind))
  if(online&&game&&!dialog&&!reconnecting&&!remaining&&game.phase!=='end')online.playback.input(read(0))
}
const thumbs=new Map()
function release(){held.clear();keys.clear();taps.clear();thumbs.clear();light()}
// Inset controls visually, but let a finger land anywhere in the narrow gaps.
// Use native screen coordinates so portrait-rotated phones behave identically.
function hitButton(e,group){
  const margin=e.pointerType==='mouse'?0:12
  let best=null,nearest=Infinity
  for(const btn of (group||$('pad')).querySelectorAll('[data-bind]')){
    const r=btn.getBoundingClientRect()
    if(e.clientX<r.left-margin||e.clientX>r.right+margin||
       e.clientY<r.top-margin||e.clientY>r.bottom+margin)continue
    const distance=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)
    if(distance<nearest){best=btn;nearest=distance}
  }
  return best
}
function updateThumb(e,btn){
  const action=btn?.dataset.bind
  if(held.get(e.pointerId)===action)return
  if(action){
    held.set(e.pointerId,action)
    if(!remaining)taps.add(action)
  }else held.delete(e.pointerId)
  light()
}
$('pad').addEventListener('pointerdown',e=>{
  if(dialog||!game||e.button!==0)return
  const btn=hitButton(e)
  if(!btn)return
  e.preventDefault()
  $('pad').setPointerCapture(e.pointerId)
  thumbs.set(e.pointerId,btn.parentElement)
  updateThumb(e,btn)
})
$('pad').addEventListener('pointermove',e=>{
  const group=thumbs.get(e.pointerId)
  if(group)updateThumb(e,hitButton(e,group))
})
for(const type of ['pointerup','pointercancel','lostpointercapture']){
  window.addEventListener(type,e=>{
    thumbs.delete(e.pointerId)
    if(held.delete(e.pointerId))light()
  })
}
function binding(code){
  let key=bindings[code]
  return key&&!duo()?'0'+key.slice(1):key
}
window.addEventListener('keydown',e=>{
  if(reconnecting){
    if(e.target!==$('linkLeave')||e.repeat||!['Tab','Enter','Space'].includes(e.code))e.preventDefault()
    e.stopImmediatePropagation()
    return
  }
  if(e.metaKey||e.altKey||e.ctrlKey)return
  unlock()
  if(dialog){
    if(e.code==='Escape'&&!e.repeat){e.preventDefault();if(dialog==='grounds')returnPicker()
      else if(dialog==='friends'){if(!lobby.closeSettings())leaveFriend()}
      else if(dialog==='friendPens')return
      else if(dialog==='friendPause')link.send({t:'resume'})
      else if(dialog==='end'&&online)returnToRoom()
      else if(dialog==='club')$('clubPanel').querySelector('.return')?.click()
      else if(dialog==='end')touring?hub():home()
      else if(dialog==='reset')hub()
      else if(dialog==='guide'||dialog==='help'||dialog==='items')returnGuide()
      else if(dialog==='sound')returnSound()
      else if(dialog==='training')hub()
      else if(dialog==='quick'&&challenge)showAlbum()
      else if(dialog==='duel'||dialog==='development'||dialog==='difficulty')returnPanel()
      else if(dialog==='log'||dialog==='album')records()
      else if(dialog==='release')dismissNotes()
      else closeBox()}
    return
  }
  if(!game){
    if(['Enter','Space'].includes(e.code)&&document.activeElement?.tagName!=='BUTTON'){
      e.preventDefault();if(!e.repeat&&loaded)hub()
    }
    return
  }
  if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();if(!e.repeat)pause();return}
  const k=binding(e.code)
  if(k){
    e.preventDefault()
    if(!e.repeat){
      keys.add(k);if(!remaining)taps.add(k);light()
    }
  }
})
window.addEventListener('keyup',e=>{if(keys.delete(binding(e.code)))light()})
document.addEventListener('contextmenu',e=>e.preventDefault())
document.addEventListener('touchmove',e=>{
  if(!e.target.closest?.('.tabBody,.workList,.tourGrid,.reading,#box'))e.preventDefault()
},{passive:false})

function returnPicker(){
  const level=fromQuick
  fromQuick=null
  closeBox();resize()
  if(level!==null)quickSetup(level)
}
function grounds(level=null){
  if(!loaded)return
  clickTone()
  fromQuick=level
  panelMode()
  dialog='grounds'
  openPicker({people,site,climate,tap:clickTone,cancel:returnPicker,commit:(place,sky)=>{
    site=place;climate=sky;save();clickTone();returnPicker()
  }})
}
$('groundButton').onclick=()=>grounds()
function quickSetup(level=mode){
  if(!loaded)return
  clickTone()
  const profiles=exhibitionTeams()
  const ids=challenge?.ids??people
  const row=teams.map((team,i)=>'<div class="quickSide"><canvas width="168" height="180" aria-label="'+names[ids[i]]+'"></canvas><b>'+teamLabel(team)+'</b>'+quickReport(profiles[i])+'</div>').join('')
  const choices=modes.map(id=>'<button data-level="'+id+'">'+(id===3?'同屏双人':levelName(id))+'</button>').join('')
  let chosen=level
  const pair=pairing(ids)
  const pitchInfo=challenge?'<div class="quickPark fixedVenue">'+venueText(exhibition())+'</div>':
    '<button class="quickPark" aria-label="更换球场与天气">'+venueText(exhibition())+'</button>'
  box('quick',challenge?pair[1]:'快速对战','<div class="quickRow">'+row+'</div><div class="levels">'+choices+'</div><div class="quickLinks">'+pitchInfo+'<button id="duelOpen">'+(pair&&!challenge?pair[1]:'球员对位')+' ›</button></div><small>'+(challenge?names[ids[0]]+'　×　'+names[ids[1]]:'单场比赛，不计入欧冠积分。')+'</small>',
    [['开始对战',()=>{mode=chosen;if(chosen!==3)applyLevel(chosen);else save();start()}],['返回',challenge?showAlbum:closeBox]])
  $('copy').querySelectorAll('.quickSide canvas').forEach((el,i)=>{
    drawPlayer(el.getContext('2d'),i,84,174,166,{index:ids[i],time:.4,mood:'intro'})
  })
  const buttons=$('copy').querySelectorAll('[data-level]')
  const chooseLevel=i=>{
    chosen=i
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(i===Number(b.dataset.level))))
    if(!touchControls)$('copy').querySelector(':scope > small').innerHTML=keyGuide(i===3)
  }
  buttons.forEach(b=>b.onclick=()=>{chooseLevel(Number(b.dataset.level));clickTone()})
  chooseLevel(modes.includes(level)?level:aiLevel)
  if(!challenge)$('copy').querySelector('.quickPark').onclick=()=>grounds(chosen)
  $('duelOpen').onclick=()=>openDuel(()=>quickSetup(chosen))
}
// A held shot can produce a native button click after the whistle. Keep mouse,
// pen and touch clicks, even on browsers that still report them as MouseEvents.
const clickToPlay=play=>event=>{
  if(event.pointerType||event.detail>0)play()
}
function box(type,heading,html,buttons){
  stopDemo?.();stopDemo=null
  release();dialog=type
  $('safe').inert=true
  $('box').classList.toggle('mixer',type==='sound')
  $('box').classList.toggle('manual',type==='help'||type==='guide')
  $('box').classList.toggle('quick',type==='quick')
  $('box').classList.toggle('cupPause',type==='pause'&&touring)
  $('box').dataset.view=type
  $('heading').textContent=heading;$('copy').innerHTML=html;$('actions').innerHTML=''
  if(type==='end'&&!online&&!duo()&&aiLevel>-1&&game.score[1]-game.score[0]>=4){
    // A lopsided result offers a shortcut, never a forced handicap.
    const easier=aiLevel<=1&&game.score[1]-game.score[0]>=8?-1:aiLevels[aiLevels.indexOf(aiLevel)-1]
    const button=document.createElement('button')
    button.id='easeNext'
    button.textContent='下场改用「'+levelName(easier)+'」'
    button.onclick=clickToPlay(()=>{
      applyLevel(easier)
      clickTone()
      button.textContent='全局难度已调至「'+levelName(easier)+'」'
      button.disabled=true
    })
    $('copy').append(button)
  }
  buttons.forEach(([label,fn,pointerOnly],i)=>{
    const button=document.createElement('button')
    button.className=i?'chunk':'chunk gold'
    button.textContent=label
    const activate=()=>{if(type!=='sound')sound('ui');fn(button)}
    button.onclick=pointerOnly?clickToPlay(activate):activate
    $('actions').appendChild(button)
  })
  $('veil').hidden=false
  $('box').scrollTop=0
  $('copy').scrollTop=0
  paintPortraits($('copy'))
  if(type!=='end'&&type!=='training'&&type!=='friendPause')$('actions').firstChild.focus({preventScroll:true})
}
function closeBox(){
  stopDemo?.();stopDemo=null
  pauseMusic(false)
  if(park)playGround(park.key)
  if(dialog==='grounds')hidePicker()
  $('clubPanel').hidden=true;$('shootout').hidden=true;
  $('safe').inert=false;dialog='';$('veil').hidden=true;release()
  document.activeElement?.blur();lastFrame=performance.now()
}
function panelMode(){
  closeBox()
  const t=performance.now()/1000
  if(pitch){pitch(ctx,t);menuFrame(t)}
  dialog='club'
  $('safe').inert=true
}
function select(side){
  if(!loaded)return
  clickTone();panelMode()
  showPicker({side,teamId:teams[side],personId:people[side],isCup:false,
    tap:clickTone,cancel:closeBox,accept:(target,person)=>{
      if(teams[1-side]===target)teams[1-side]=teams[side]
      if(people[1-side]===person)people[1-side]=people[side]
      teams[side]=target;people[side]=person
      clickTone();save();badges();closeBox();resize()
    }})
}
function signUp(){
  panelMode()
  showPicker({side:0,teamId:cup?.team??(teams[0]<36?teams[0]:2),personId:cup?.avatar??people[0],isCup:true,
    tap:clickTone,cancel:()=>cup?hub():home(),accept:(id,person)=>{
      function enroll(){
        cup=createCup(id,person);mid=null
        save();hub()
      }
      clickTone()
      if(cup?.status==='active'){
        $('clubPanel').hidden=true
        box('reset','重新报名？','<p>报名后将替换'+squads[cup.team][1]+'的本届进度。</p>',[['保留原进度',hub],['确认重新报名',enroll]])
      }else enroll()
    }})
}
function hub(){
  if(!cup)return signUp()
  const justPlayed=touring&&dialog==='end'?liveRound:null
  home();panelMode()
  fetchScene(cupVenue(cup))
  const play=()=>!mid&&trainingDue(cup)?trainingRoom():kickoff(true)
  showHub(cup,mid,{justPlayed,tap:clickTone,stored:storeOK,leave:home,reset:signUp,
    level:levelName(aiLevel),chooseDifficulty:difficultyPanel,
    play:cup.round>0&&!mid?clickToPlay(play):play})
}
$('enterCup').onclick=()=>{if(loaded){clickTone();hub()}}
$('screen').addEventListener('click',pickSide)
$('menu').addEventListener('click',pickSide)
function pickSide(e){
  if(!loaded||dialog||game||e.target.closest('button'))return
  const {x,y}=gamePoint(e.clientX,e.clientY)
  if(y<menuY-menuHeight||y>menuY)return
  if(abs(abs(x-menuMid)-spread)<menuHeight*.43)select(x>menuMid?1:0)
}
function returnGuide(){closeBox();if(game)pause()}
function openDuel(back){
  returnPanel=back;clickTone()
  box('duel','球员对位',duelCard([indexOf(0),indexOf(1)],game,touring?cup:null),
    [['返回',back],['成长与觉醒',()=>development(()=>openDuel(back))]])
}
function development(back){
  returnPanel=back
  box('development','成长与觉醒',
    '<div class="rulesList"><p><b>球技</b>选人时打开「球技与档案」查看演示。触距是能踢到球的距离，足球直径为 38。长按射门可连续补射。遇到黑闪要主动出脚解围，遇到矮墙就后退挑射。除陪练外，电脑会针对重复射门调整防线。</p>'+
    '<p><b>觉醒</b>射门、门前拦截、中框、球技、道具和失球会累积能量。队名下的能量条满后，自动觉醒，每队每场一次。'+awakeningText+'，并立即刷新球技。冻结、进球庆祝和等待定位球时不倒计时。暂停后打开「球员对位」可查看专属增益。</p>'+
    '<p><b>欧冠训练</b>每踢完两场且仍在参赛，就能三选一。同类训练两次额外解锁专长。新赛季清空训练，直通轮不计场次。百分比逐项相乘，触距按距离相加。球队评分单独计算。</p>'+
    '<p><b>球员生涯</b>踢完比赛获得经验，进球、胜利、球技等有额外奖励。等级跨届保留，只影响称号和庆祝。在首页的战绩里查看。</p></div>',
    [['返回',back]])
}
function keyGuide(two){
  return two?'左方 A D 移动，W 跳跃，F 射门<br>右方 ← → 移动，↑ 跳跃，↓ 射门':'← → 移动，↑ 跳跃，空格射门'
}
// The same buttons and keyboard actions serve wide screens and small fields.
const guideIcons=[
  'M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2M9 10a3.5 3.5 0 1 1 0-7 3.5 3.5 0 1 1 0 7M16 4q5 3 0 6m2 4q4 1 3 6',
  'M13 2 4 14h7l-1 8 10-13h-8z',
  'm4 7 8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4m-8 4v10M8 5l8 4',
  'M6 4h12v4q0 7-6 7T6 8Zm6 11v5m-4 1h8M6 6H2q0 6 5 6m11-6h4q0 6-5 6',
  'M3 20h18M6 16v-6m6 6V4m6 12v-4',
  'M20 12H4m7-7-7 7 7 7'
]
const notes=$('releaseNotes')
const contentVersion=notes.dataset.version
let notesFromGuide=false

function dismissNotes(){
  if(notesFromGuide){
    showInfo()
    $('releaseLink').focus({preventScroll:true})
  }else closeBox()
}

function showNotes(fromGuide){
  notesFromGuide=fromGuide
  box('release','更新日志',notes.innerHTML,[[fromGuide?'返回玩法':'知道了',dismissNotes]])
  const version=document.createElement('span')
  version.textContent='v'+contentVersion
  $('heading').append(version)
}

function showUpdateOnce(){
  // Only the installed content has this origin. The online friend lobby
  // is also a WebView, but it must be free to open an invitation immediately.
  if(location.origin!=='https://appassets.androidplatform.net'||location.pathname!=='/assets/index.html')return
  if(document.hidden){
    document.addEventListener('visibilitychange',showUpdateOnce,{once:true})
    return
  }
  if(!loaded||game||dialog||room||inviteCode()||$('menu').hidden||$('safe').inert)return
  const key='afc.release.seen.'+contentVersion
  try{
    if(localStorage.getItem(key))return
  }catch{return} // The manual entry still works when storage is disabled.
  showNotes(false)
  // Mark on presentation, including when the user exits via Android Back
  // or closes the app. Never alter the season or the career save.
  try{localStorage.setItem(key,'1')}catch{}
}

function showInfo(){
  sound('ui')
  const first=duo()?'朝对方球门移动就是前进。':'守左门，向右进攻。'
  const note=touchControls?'长按射门可连续出脚。':keyGuide(duo())
  const shots=[
    ['前进','趁对手跳起，贴地低射','M4 17 Q20 13 44 16'],
    ['后退','挑过头顶，落向门前','M4 17 Q22 -12 44 17'],
    ['跳跃','空中接球，凌空抽射','M4 6 L44 16'],
    ['单按','中等高度的弧线球','M4 17 Q20 1 44 10']
  ].map(([move,description,path])=>
    '<b>'+(move==='单按'?'<i>单按</i>　':'<kbd>'+move+'</kbd>＋')+'<kbd>射门</kbd></b>'+
    '<svg aria-hidden="true" viewBox="0 0 48 22"><path d="M1 20H47" opacity=".22"/><path stroke-dasharray="2 3" d="'+path+'"/><circle cx="4" cy="'+(move==='跳跃'?6:17)+'" r="2.3"/></svg>'+
    '<span>'+description+'</span>'
  ).join('')
  box('guide','射门技巧',
    '<p class="instructions"><em>'+first+'</em> '+note+'</p><div class="moveList">'+shots+'</div>'+
    '<p class="note">丢球方发定位球，4 秒后自动开球。<span>球技会改变球路，练习可切换觉醒。</span></p>',
    [...(game?[]:[['定位球练习',drill]]),['球员对位',()=>openDuel(showInfo)],['成长与觉醒',()=>development(showInfo)],['场上道具',itemGuide],['欧冠赛制',rules],['球队实力',strengthGuide],['返回',returnGuide]])
  const links=$('actions').querySelectorAll('button')
  if(!game){
    const link=document.createElement('button')
    link.id='releaseLink'
    link.textContent='更新日志'
    link.onclick=()=>{clickTone();showNotes(true)}
    $('heading').append(link)
  }
  links.forEach((link,i)=>{
    const index=i+guideIcons.length-links.length
    link.classList.add(index<0?'practiceLink':index===guideIcons.length-1?'guideBack':'guideTopic')
    const path=index<0?'M7 4 20 12 7 20Z':guideIcons[index]
    link.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>')
  })
}
function strengthGuide(){
  box('help','球队实力','<p><em>球队评分是四项能力的平均值，单项上限 99。球员被动、训练与觉醒另计，详见球员对位。</em></p><p>速度决定跑动和加速，射门影响球速与出脚间隔，弹跳影响起跳和头球，防守影响急停与落地恢复。</p><p>主队享受主场加成。碰到擅长的天气，客队也能加成。自选球场和欧冠决赛没有主场加成。</p><p>欧冠每场有状态起伏，基础实力落后至少 8 分的球队还可能爆发。状态在赛前确定，读档不会重抽。</p>',[['返回玩法',showInfo]])
}
function itemGuide(){
  box('items','场上道具',itemDemoMarkup(),[['返回玩法',showInfo],['返回',returnGuide]])
  stopDemo=mountItemDemo($('copy'),clickTone)
}
function drill(){
  practice=true
  tryAwake=false
  kickoff()
  remaining=0
  resetDrill()
  hud()
}
function resetDrill(){
  // Reuse live restart physics and controls without touching saved matches or stats.
  game.serve(1);game.time=60;game.nextPickup=8;game.clearPowers()
  for(const player of game.rhythm)Object.assign(player,{energy:0,seconds:0,used:true})
  if(tryAwake)game.rhythm[0].seconds=awakening.duration
  $('tryBurst').textContent=tryAwake?'切回常态':'试用觉醒'
  $('tryBurst').setAttribute('aria-pressed',String(tryAwake))
  for(const player of game.formState.players)player.cooldown=0
  resetAfter=2.35;trail=[];fx=[];setCall();clearPops()
}
$('tryBurst').onclick=()=>{
  if(!practice||dialog||!game?.restart)return
  tryAwake=!tryAwake
  resetDrill();hud()
  sound(tryAwake?'awaken':'ui')
}
function rules(){
  box('help','2026/27 欧冠','<p>选择俱乐部和球员后，阵容锁定至本届结束。8 轮联赛，胜 3 分，平 1 分。</p><p>前 8 名直通十六强，第 9 至 24 名踢附加赛。其余球队出局。</p><p>决赛单场，其余淘汰赛踢主客场两回合。总比分相同，加时上下半场各 10 秒，仍平则点球决胜。</p>',[['返回玩法',showInfo]])
}
$('help').onclick=showInfo
function showAlbum(){
  if(challenge){
    challenge=null
    if(!game){resize();panelMode()}
    playGround(exhibition().key)
  }
  box('album','纪念册',albumMarkup(album),[['返回战绩',records]])
  for(const btn of $('copy').querySelectorAll('[data-encounter]'))btn.onclick=()=>{
    const [ids,,,weather]=encounters[Number(btn.dataset.encounter)]
    challenge={ids,venue:localVenue(ids,'home',weather)}
    fetchScene(challenge.venue)
    playGround(challenge.venue.key)
    quickSetup()
  }
}
function records(){
  sound('ui')
  box('records','单人战绩','<div class="stats"><div><strong>'+stats.games+'</strong>场次</div><div><strong>'+stats.wins+'</strong>胜场</div><div><strong>'+stats.goals+'</strong>进球</div></div><p>最佳连胜　<em>'+stats.best+'</em> 场　奖杯 <em>'+stats.cups+'</em> 座</p><p>战绩保存在这台设备上</p>',[['球员生涯',()=>playerLog(cup?.avatar??people[0])],['纪念册',showAlbum],['返回',closeBox]])
}
$('records').onclick=records
$('records').title='战绩与球员生涯'
function playerLog(id){
  box('log','球员生涯',playerPage(id),[['返回战绩',records]])
  for(const el of $('copy').querySelectorAll('[data-log]'))el.onclick=()=>{clickTone();playerLog(+el.dataset.log)}
}
function trainingRoom(){
  if(mid||!trainingDue(cup))return hub()
  // Freeze the existing pitch; switching to the home scene here would clear it.
  $('clubPanel').hidden=true
  let selected
  box('training','赛间训练',trainingCards(cup),[['确认训练',()=>{
    if(!selected||!train(cup,selected.id))return
    save();hub()
  },true],['返回赛程',hub]])
  const confirm=$('actions').firstChild,rows=offer(cup),n=counts(cup)
  confirm.disabled=true
  const buttons=[...$('copy').querySelectorAll('[data-course]')]
  buttons.forEach((btn,i)=>btn.onclick=()=>{
    clickTone()
    selected=rows[i]
    const lane=lanes[selected.lane]
    buttons.forEach(el=>el.setAttribute('aria-pressed',String(el===btn)))
    const before=trainingGains(cup)
    const changes=trainingGains(cup,selected.id).flatMap(g=>{
      const prev=before.find(v=>v.key===g.key)?.value
      if(prev===g.value)return []
      return [g.label+' '+(prev??(g.key==='blockReach'?'0':'0%'))+' → '+g.value]
    })
    const tip=$('lessonTip')
    tip.innerHTML='<b>'+changes.join('　')+'</b><small>'+(n[selected.lane]===1?'本次解锁':n[selected.lane]>=2?'已解锁':'同类两次解锁')+'「'+lane.advanced+'」 · '+lane.effect+'</small>'
    confirm.disabled=false
  })
}
// Online friendlies have a separate lineup and lifecycle. They never overwrite
// a saved cup, record single-player wins or grant career rewards.
let room=null,ping=null,editing=false
let reconnecting=false, recoveryTimer
const link=makeLink(friendPacket,friendLost,connectionStatus)
function connectionStatus(status){
  clearInterval(recoveryTimer)
  reconnecting=!!status
  $('reconnect').hidden=!status
  if(!status)return
  if(online?.shootout){
    online.shootout.stop()
    online.shootout=null
  }
  release()
  ping=null
  $('linkTitle').textContent=status.local?'正在重新连接':'等待好友重连'
  $('linkDetail').textContent=online&&dialog!=='end'?'对局已暂停，请保留当前页面。':'房间已保留，请保留当前页面。'
  const update=()=>setText($('linkTime'),Math.max(0,Math.ceil((status.until-Date.now())/1000))+' 秒')
  update()
  recoveryTimer=setInterval(update,500)
}
$('linkLeave').onclick=leaveFriend
const lobby=makeLobby({
  create:mode=>connectFriend('create',undefined,mode),
  join:code=>connectFriend('join',code),
  leave:leaveFriend,
  ready:ready=>{clickTone();link.send({t:'ready',ready,revision:room.revision})},
  rules:rules=>{clickTone();link.send({t:'rules',rules})},
  edit:editFriend,
  copyCode:()=>shareRoom(false),
  copyLink:()=>shareRoom(true)
})
function lobbyMode(){
  online?.shootout?.stop()
  online=null;editing=false
  home();panelMode();dialog='friends'
}
function openFriends(){
  if(!loaded)return
  lobbyMode()
  lobby.open(inviteCode())
}
function connectFriend(t,code,mode){
  unlock();clickTone()
  const seat=t==='create'?0:1
  lobby.busy(code?'正在加入房间…':mode==='shootout'?'正在创建点球房…':'正在创建房间…')
  ping=null
  link.connect({t,code,mode,team:teams[seat],person:people[seat],rulesVersion:1,supportsShootout:true,rosterSize:names.length})
}
function clearInvite(){
  if(inviteCode())history.replaceState(history.state,'',location.pathname+location.search)
}
function leaveFriend(){
  online?.shootout?.stop()
  link.leave();room=null;online=null;editing=false
  lobby.hide();clearInvite();home()
}
function friendLost(message){
  link.close();room=null
  clearInvite()
  if(online&&dialog==='end'){
    // The other player may leave before we have read the final score.
    $('actions').firstElementChild.remove()
    $('actions').lastElementChild.classList.add('gold')
    $('actions').lastElementChild.textContent='返回主菜单'
    $('copy').querySelector('p').textContent+=' · 房间已关闭'
    return
  }
  lobbyMode();lobby.error(message)
}
function showFriendRoom(message){
  if(!room||editing)return
  lobby.waiting({...room,ping,message})
}
async function shareRoom(asLink){
  if(!room)return
  const code=room.code
  const text=asLink?location.origin+location.pathname+'?v='+contentVersion+'#room='+code:code
  try{
    await navigator.clipboard.writeText(text)
    if(room?.code===code&&dialog==='friends'&&!online)showFriendRoom(asLink?'邀请链接已复制，发给好友即可。':'房间码已复制。')
  }catch{
    if(room?.code===code&&dialog==='friends'&&!online)window.prompt(asLink?'复制邀请链接':'复制房间码',text)
  }
}
function editFriend(){
  const {side,players}=room
  if(players[side].ready)return
  editing=true
  lobby.hide();panelMode()
  function back(){
    editing=false
    closeBox();dialog='friends';$('safe').inert=true;playGround(park.key)
    showFriendRoom()
  }
  showPicker({side,teamId:players[side].team,personId:players[side].person,isCup:false,
    tap:clickTone,cancel:back,accept:(team,person)=>{link.send({t:'edit',team,person});back()}})
}
function returnToRoom(){
  if(!online)return
  if(!room)return leaveFriend()
  lobbyMode();lobby.busy('正在返回房间…');link.send({t:'lobby'})
}
function friendPenalties(msg){
  if(!online||msg.matchId!==online.matchId)return
  if(!online.shootout){
    dialog='friendPens'
    release();clearPops();setCall()
    $('safe').inert=true;$('shootout').hidden=false
    online.shootout=showFriendShootout({
      root:$('shootout'),sound,park,teams:online.teams,avatars:online.ids,side:online.side,
      onPick:(turn,dir)=>link.send({t:'penalty',matchId:msg.matchId,turn,dir}),
      onExit:leaveFriend
    })
  }
  online.shootout.update(msg)
}
function finishShootout(msg){
  if(online?.mode!=='shootout'||online.matchId!==msg.matchId||dialog==='end')return
  online.shootout?.stop()
  online.shootout=null
  const {pens,shots,winner}=msg
  const roundNo=Math.ceil(shots.length/2),first=Math.max(0,roundNo-5)
  const team=i=>{
    const marks=Array.from({length:5},(_,j)=>{
      const shot=shots[(first+j)*2+i]
      return '<i class="'+(shot==null?'':shot?'hit':'miss')+'"></i>'
    }).join('')
    return '<div><b>'+teamLabel(online.teams[i])+'</b><div class="pk-history" aria-hidden="true">'+marks+'</div></div>'
  }
  const score='<div class="pk-result">'+team(0)+'<strong>'+pens.join(' : ')+'</strong>'+team(1)+'</div>'
  const note='点球大战 · '+(online.side?'你是右方':'你是左方')+(roundNo>5?' · 第 '+roundNo+' 轮决胜':'')
  pitch(ctx,performance.now()/1000)
  sound('end')
  box('end',winner===online.side?'你赢了！':'惜败',score+'<p>'+note+'</p>',
    [['返回房间',returnToRoom,true],['退出房间',leaveFriend,true]])
}
function friendPacket(msg){
  switch(msg.t){
    case 'pong':
      ping=Math.round(performance.now()-msg.n)
      lobby.latency(ping)
      break
    case 'room':{
      const changed=room&&room.revision!==msg.revision
      room=msg
      clearInvite()
      const nextPark=friendVenue(room.players,room.rules??undefined)
      if(nextPark)fetchScene(nextPark)
      showFriendRoom(changed?'对局已更新，请重新准备。':undefined)
      break
    }
    case 'start':
      if(msg.recovered){
        online?.shootout?.stop()
        game=null
        clearPops();setCall();trail=[];fx=[]
        $('match').hidden=true
      }
      lobby.hide();closeBox()
      online={mode:msg.mode,side:room.side,matchId:msg.matchId,period:0,teams:msg.players.map(p=>p.team),
        ids:msg.players.map(p=>p.person),park:venue(msg.key,msg.climate),count:0,recovered:msg.recovered}
      if(msg.mode==='shootout'){
        dialog='friendPens'
        $('safe').inert=true
        $('field').classList.add('pkOnly')
        resize()
      }else online.playback=makePlayback(msg,room.side,link.send)
      if(!msg.recovered)sound('ready')
      break
    case 'penalty':
      friendPenalties(msg)
      break
    case 'penaltyEnd':
      finishShootout(msg)
      break
    case 'frame':
      if(!online?.playback)return
      if(msg.pens){
        online.pens=msg.pens
        online.shootout?.stop()
        online.shootout=null
        $('shootout').hidden=true
      }
      const first=!game
      game=online.playback.sync(msg,ping)
      if(first){
        displayMatch()
        if(online.recovered)setCall()
      }
      remaining=msg.wait/1000
      if(msg.period&&msg.period!==online.period){
        online.period=msg.period
        release();clearPops();fx=[];trail=[];trailOwner=null
        sound('ready')
      }
      const count=Math.ceil(remaining)
      if(online.count!==count){
        online.count=count
        if(count&&online.period)setCall((online.period===1?'加时上半场':'加时下半场')+' · '+count)
        else if(count)setCall(count,true)
        else{setCall('开球！',false,.43);sound('start')}
      }
      if(msg.paused){
        if(dialog!=='friendPause'){
          pauseMusic(true)
          const {fps,gap}=online.playback.stats()
          const metrics=[ping!=null&&'本机往返 '+ping+' ms',fps&&'画面 '+fps+' FPS',gap&&'最长收包间隔 '+gap+' ms'].filter(Boolean)
          const detail=metrics.length?'<small>'+metrics.join(' · ')+'</small>':''
          box('friendPause','双方已暂停','<p>好友对战　'+game.score.join(' : ')+'</p>'+detail,
            [['继续比赛',()=>link.send({t:'resume'}),true],['退出房间',leaveFriend,true]])
        }
        return
      }
      if(dialog==='friendPause')closeBox()
      for(const e of msg.events)event(e)
      if(game.phase==='end'&&dialog!=='end'){
        const [a,b]=online.pens||game.score
        finish(a===b?null:a>b?0:1)
      }
      hud()
      break
  }
}
$('friends').onclick=()=>{clickTone();openFriends()}
window.addEventListener('hashchange',()=>{
  if(loaded&&!room&&!game&&!dialog&&inviteCode())openFriends()
})
// Navigating into the back/forward cache is not a request to leave the room.
window.addEventListener('pagehide',link.suspend)
window.addEventListener('pageshow',link.wake)
window.addEventListener('offline',link.suspend)
window.addEventListener('online',link.wake)

function home(){
  $('field').classList.remove('pkOnly')
  challenge=null
  closeBox();game=null;touring=false;practice=false;period=0;liveTeams=[]
  $('match').hidden=true;$('menu').hidden=false;$('tools').hidden=false
  badges();resize()
}
function start(){if(loaded)kickoff(false)}
function prepareMatch(match){
  const ground=touring?cupVenue(cup,liveRound):exhibition()
  match.setRoster([indexOf(0),indexOf(1)],ground.climate)
  return touring?applyTraining(match,cup):match
}
function newGame(){
  const levels=touring?cupTeams(cup,liveRound):exhibitionTeams()
  return prepareMatch(new Match(aiLevel,lineup().map(i=>squads[i][2]),touring,levels))
}
function kickoff(champions=false){
  if(champions&&!mid&&trainingDue(cup))return trainingRoom()
  unlock();closeBox();clearPops()
  touring=champions
  if(touring){
    liveRound=cup.round
    liveTeams=[cup.team,nextOpponent(cup)]
  }
  period=touring&&mid?mid.period:0
  game=touring&&mid?prepareMatch(Match.restore(mid.match).setTeams(cupTeams(cup,liveRound)).setDifficulty(aiLevel)):newGame()
  opponentRead=readPattern(game.history,game.plan?.reading)?.kind
  displayMatch()
  if(touring&&mid?.shootout){
    setCall();pitch(ctx,0);matchFrame(0,0)
    return penalties()
  }
  sound('ready')
  checkpoint()
}
function displayMatch(){
  $('match').hidden=false;$('menu').hidden=true;$('tools').hidden=true
  for(let i=0;i<2;i++){
    const el=$(i?'red':'blue')
    el.classList.toggle('long',shortName(lineup()[i]).length>4)
    el.innerHTML=teamLabel(lineup()[i])
  }
  preparePad()
  for(const {panel} of awakenings)panel.hidden=true
  $('matchHud').classList.toggle('isPractice',practice)
  remaining=1.74;fx=[];trail=[];trailOwner=null;resize();hud();setCall(3,true)
}
$('start').onclick=()=>quickSetup()
function pauseStandings(){
  closeBox();pauseMusic(true)
  dialog='club'
  $('safe').inert=true
  showStandings(cup,mid,{resume:closeBox,backToPause:returnGuide,tap:clickTone})
}
function pause(){
  if(reconnecting||!game||dialog||game.phase==='end')return
  if(online){link.send({t:'pause'});return}
  checkpoint()
  pauseMusic(true)
  if(practice){
    box('pause','定位球练习','<p>练习不限时，不计入战绩。</p>',[['继续练习',closeBox],['声音设置',soundSettings],['返回主菜单',home]])
    return
  }
  const title=touring?titles[liveRound]:duo()?'同屏双人':'快速对战'
  const saveExit=()=>{checkpoint();hub()}
  const soundButton=['声音设置',soundSettings]
  const buttons=touring?[['继续比赛',closeBox],['积分榜',pauseStandings],['玩法',showInfo],soundButton,[storeOK?'保存并退出':'返回赛程',saveExit]]:
    [['继续比赛',closeBox],['玩法',showInfo],['重新开始',start],soundButton,['返回主菜单',home]]
  const read=readPattern(game.history,game.plan?.reading)
  const tactic=read?'对手正在'+read.label+' · 查看对位':'球员对位与球技'
  const level=duo()?'':'<button id="pauseDifficulty">难度 · '+levelName(aiLevel)+'</button>'
  box('pause','比赛暂停','<div class="pausePark">'+venueText(park)+'</div><p><em>'+title+'</em>　 '+game.score.join(' : ')+'</p><div class="pauseLinks"><button id="pauseDuel">'+tactic+' ›</button>'+level+'</div>',buttons)
  $('pauseDuel').onclick=()=>openDuel(returnGuide)
  if(!duo())$('pauseDifficulty').onclick=difficultyPanel
}
$('pause').onclick=()=>{sound('ui');pause()}
function record(winner){
  stats.games++;stats.goals+=game.score[0]
  if(winner===0){stats.wins++;stats.streak++;stats.best=max(stats.streak,stats.best)}
  else stats.streak=0
}
function finish(winner){
  if(online){
    setCall();hud()
    const result=winner==null?'握手言和':winner===online.side?'你赢了！':'惜败'
    const note=online.side?'你是右方':'你是左方'
    const stage=online.period?'加时赛后':'好友对战'
    const shootout=online.pens?'<p><em>点球大战　'+online.pens.join(' : ')+'</em></p>':''
    box('end',result,'<strong>'+game.score.join(' : ')+'</strong><p>'+stage+' · '+note+'</p>'+shootout,
      [['返回房间',returnToRoom,true],['退出房间',leaveFriend,true]])
    return
  }
  if(touring){
    const total=totals()
    const decisive=liveRound===16||(liveRound>=9&&liveRound%2)
    if(decisive&&(period===1||total[0]===total[1])){
      if(period<2){
        const old=game
        period++
        game=newGame();game.score=[...old.score];game.time=10
        game.rhythm=old.rhythm;game.history=old.history
        game.formState.players.forEach((p,i)=>{p.cooldown=old.formState.players[i].cooldown})
        fx=[];trail=[];remaining=1.74;release();hud()
        setCall(period===1?'加时上半场':'加时下半场')
        checkpoint()
      }else penalties()
      return
    }
    settleCup()
    return
  }
  if(!duo())record(winner)
  const earned=settlePlayers(winner)
  save()
  const heading=duo()?shortName(teams[winner])+'获胜':winner?'惜败':'你赢了！'
  setCall();hud()
  const detail=challenge?pairing(challenge.ids)[1]:duo()?'同屏双人 · 单场结束':'快速对战 · 不计入欧冠积分'
  box('end',heading,'<strong>'+game.score.join(' : ')+'</strong><p><em>'+detail+'</em></p>'+earned,[['再来一局',start,true],[cup?.status==='active'?'继续欧冠':'欧冠之路',()=>{home();hub()}],['返回主菜单',home]])
}
function settlePlayers(winner,champion=false,upset=false,pens=null){
  const ids=[indexOf(0),indexOf(1)]
  const pair=pairing(ids)
  const number=encounters.indexOf(pair)
  const discovery=pair&&!album.encounters.includes(number)
  if(discovery)album.encounters.push(number)
  if(champion){
    album.cups.unshift({team:liveTeams[0],rival:liveTeams[1],id:ids[0],score:[...game.score],pens})
    album.cups.length=min(5,album.cups.length)
  }
  const rewards=(duo()?[0,1]:[0]).map(i=>receipt(award(ids[i],game.score[i],winner===i,game.rhythm[i].skills,champion,upset)))
  return '<div class="receipts">'+rewards.join('')+'</div>'+(discovery?'<div class="discovery">纪念册新增 · '+pair[1]+'</div>':'')
}
function totals(){
  const prior=firstLeg(cup,liveRound)
  return game.score.map((n,i)=>n+prior[i])
}
function penalties(){
  dialog='penalties';release()
  $('safe').inert=true;$('shootout').hidden=false
  if(!mid?.shootout){
    mid={round:liveRound,match:game.snapshot(),period,shootout:{shots:[]}}
    save()
  }
  showShootout({root:$('shootout'),sound,park,state:mid.shootout,teams:liveTeams,avatars:liveTeams.map(id=>cup.avatars[id]),
    onSave:s=>{mid.shootout=s;save()},
    onFinish:pens=>{$('shootout').hidden=true;settleCup(pens)},
    onExit:hub})
}
function settleCup(pens=null){
  const r=liveRound,score=game.score,total=totals()
  const [mine,theirs]=cupTeams(cup,r)
  const decisive=r===16||r>=9&&r%2===1
  const deciding=pens||(decisive?total:score)
  const upset=deciding[0]>deciding[1]&&theirs.base-mine.base>=8
  const played=pens||score
  const result=played[0]===played[1]?null:played[0]>played[1]?0:1
  completeRound(cup,score,pens)
  record(result)
  mid=null
  const champion=cup.status==='champion'
  if(champion)stats.cups++
  const earned=settlePlayers(result,champion,upset,pens)
  save()
  let headline=result===null?'握手言和':result?'本场告负':'本场获胜'
  let detail=''
  if(r<8){
    const table=standings(cup),rank=table.findIndex(t=>t.team===cup.team)
    detail='欧冠联赛 '+(r+1)+'/8　·　'+table[rank].points+' 分　·　第 '+(rank+1)+' 名'
    if(r===7)headline=rank<8?'直通十六强':rank<24?'晋级附加赛':'联赛阶段出局'
  }else if(r%2===0&&r<16){
    headline='首回合结束';detail='次回合结束后按总比分决胜。'
  }else{
    headline=champion?'欧冠冠军！':cup.status==='out'?'遗憾出局':'成功晋级！'
    detail=(r<16?'总比分 '+total.join(' – '):'决赛')+(pens?'　点球 '+pens.join(' – '):'')
  }
  if(upset){
    if(r<7)headline='爆冷取胜！'
    else if(r>=9&&decisive&&!champion)headline='爆冷晋级！'
  }
  setCall();hud()
  const winners=champion?'<p>'+teamLabel(cup.team)+'　·　'+names[cup.avatar]+'</p>':''
  // Training and kickoff belong to the fixture preview, never the result screen.
  const buttons=cup.status==='active'?[['查看对局',hub]]:[['查看赛果',hub],['返回主菜单',home]]
  box('end',headline,(champion?cupIcon:'')+'<strong>'+score.join(' : ')+'</strong><p><em>'+detail+'</em></p>'+winners+earned,buttons)
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){release();pause()}
  else link.wake()
})
window.addEventListener('pagehide',checkpoint)
window.addEventListener('blur',()=>{release();pause()})
setupViewport(()=>{
  resize()
  if(dialog&&pitch){const t=performance.now()/1000;pitch(ctx,t);if(game)matchFrame(t,0);else if(online?.mode!=='shootout')menuFrame(t)}
})
Promise.all([ready,scenery,fetchScene(exhibition())]).then(()=>{
  loaded=true;$('field').classList.remove('wait');$('load').hidden=true
  resize();requestAnimationFrame(loop)
  if(inviteCode())openFriends()
  else requestAnimationFrame(showUpdateOnce)
}).catch(()=>{
  $('load').textContent='素材加载失败，点此重试'
  $('load').onclick=()=>location.reload()
})
