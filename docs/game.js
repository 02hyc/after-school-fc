import {setupSound,settings,configure,silent,nowPlaying,retryMusic,playGround,pauseMusic,unlock,sound} from './sound.js'
import {cupTeams,matchTeams} from './strength.js'
import {quickReport} from './report.js'
import { Match } from './match.js'
import { drawPlayer,ready } from './sprites.js'
import {coast,scenery,fetchScene} from './coast.js'
import {localVenue,cupVenue,glyph,validSite,validWeather,venueText} from './grounds.js'
import {setupViewport,gameRect,gamePoint,touchControls} from './viewport.js'
import {drawPreview,openPicker,hidePicker} from './venue-picker.js'
import {squads,names,abilities,teamLabel,shortName} from './roster.js'
import {titles,createCup,validCup,nextOpponent,completeRound,standings} from './cup.js'
import {showPicker,showHub,showStandings,firstLeg,cupIcon} from './league.js'
import {showShootout} from './shootout.js'
import {combo,pickup,effect,aim,iconSVG} from './effects.js'
import { ballArt, goal } from './art.js'

const $=id=>document.getElementById(id)
const canvas=$('screen'), ctx=canvas.getContext('2d',{alpha:false})
const {round,min,max,sin,cos,PI,abs,random}=Math
const ball=ballArt()
let teams=[2,7],people=[0,1],loaded=false
let cup=null,mid=null,touring=false,period=0,liveTeams=[],liveRound=0,storeOK=true,lastSaved=0
let site='home',climate='auto',park,fromQuick=null
const exhibition=()=>localVenue(people,site,climate)
function exhibitionTeams(){
  // A manually selected ground is neutral. Exhibition and practice share the
  // same conditions without rolling form when either player opens the picker.
  const host=site==='home'?teams[0]:site==='away'?teams[1]:null
  return matchTeams(teams,host,exhibition().climate,0,false)
}
let practice=false,resetAfter=0
const modes=['人机 · 新手','人机 · 普通','人机 · 高手']
if(!touchControls)modes.push('同屏双人')
const validMode=value=>Number.isInteger(value)&&value>=0&&value<modes.length?value:1
let mode=1,savedMix=null, stats={wins:0,games:0,goals:0,streak:0,best:0,cups:0}
const lineup=()=>touring?liveTeams:teams
const indexOf=side=>touring?cup.avatars[liveTeams[side]]:people[side]
const duo=()=>!practice&&!touring&&mode===3
const clickTone=()=>sound('ui')
const duoIds=(arr,max)=>Array.isArray(arr)&&arr.length===2&&arr[0]!==arr[1]&&arr.every(i=>Number.isInteger(i)&&i>=0&&i<max)
function readState(){
  try{
    const data=JSON.parse(localStorage.getItem('afc.v1'))
    if(!data)return
    mode=validMode(data.mode)
    if(data.schema===2&&duoIds(data.teams,squads.length))teams=data.teams
    else if(duoIds(data.teams,16))teams=data.teams.map(i=>i+36)
    if(duoIds(data.people,names.length))people=data.people
    else if(data.avatar===1)people=[1,0]
    if(validSite(data.site))site=data.site
    if(validWeather(data.climate))climate=data.climate
    savedMix=data.mix||{muted:!!data.muted}
    for(const k of Object.keys(stats))if(Number.isSafeInteger(data.stats?.[k])&&data.stats[k]>=0)stats[k]=data.stats[k]
    if(validCup(data.cup)){
      cup=data.cup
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
    localStorage.setItem('afc.v1',JSON.stringify({schema:2,stats,mix:settings(),mode,teams,people,cup,mid,site,climate}))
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
let W,H,S,ox,oy,base,pitch,area,menuHeight,menuY,blobR,spread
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
function badges(){
  const label=cup?.status==='active'?'继续欧冠':'欧冠之路'
  $('enterCup').querySelector('span').textContent=label
  $('enterCup').setAttribute('aria-label',label)
  teams.forEach((id,i)=>{
    const btn=$('team'+i)
    btn.innerHTML='<b>'+teamLabel(id)+'</b><small>'+names[people[i]]+'</small>'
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
  const pickTop=gameRect($('pick')).top
  if(!game){
    const tag=$('team0').offsetHeight
    const safeHeight=area.height
    const compact=H>=W
    const margin=min(16,safeHeight*.021)
    menuY=compact?pickTop-tag-2.3*margin:min(area.top+safeHeight*.739,pickTop-safeHeight*.018)
    const free=menuY-area.top
    menuHeight=min(free*(compact?.53:.54),W*.443)
    spread=compact?W*.246:min(W*.287,max(W*.24,menuHeight*.99))
    const y=menuY-area.top+margin
    for(let i=0;i<2;i++){
      $('team'+i).style.top=y+'px'
      $('team'+i).style.left=(W*.5-area.left+(i?spread:-spread))+'px'
    }
    // Center the lettering in the sky. On narrow screens it fits better
    // below the two toolbar groups than in the gap between them.
    const logo=$('brand'),sky=free-menuHeight
    const left=gameRect($('groundButton')),right=gameRect($('tools'))
    const gap=max(8,margin)
    const middle=area.width-2*(max(left.right-area.left,area.right-right.left)+gap)
    const below=max(left.bottom,right.bottom)-area.top+gap
    const across=min(middle,area.width*.48,sky*1.9)
    const stacked=min(area.width*.74,(sky-below)*2.1)
    const top=stacked>across&&(tall||middle<area.width*.42)?below:0
    logo.style.width=max(1,top?stacked:across)+'px'
    logo.style.top=(top+max(0,(sky-top-logo.offsetHeight)*.5))+'px'
    blobR=min(W*.046,menuHeight*.121)
    pitch=coast(W,H,menuY,park)
  }else{
    // Keep even the outer stroke of the posts and the players' shadows
    // above the mobile buttons, accounting for the actual safe-area insets.
    let ground=area.top+area.height*(tall && touchControls ? .67 : .817)
    if(touchControls)ground=min(ground,gameRect($('pad')).top-max(11,area.height*.04))
    S=min((W-(area.left+W-area.right)*.5)/960,(ground-area.top)/445)
    ox=(W-S*960)/2
    base=ground;oy=ground-445*S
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
  const mid=W/2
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
  if(game.pickup)pickup(ctx,game.pickup,t)
  if(practice&&game.restart&&!remaining){
    const {player}=game.restart
    if(!player||duo())aim(ctx,game,game.restartKind(read(player)),t)
  }
  shadow(b.x,445,12+7*b.y/445)
  for(let p of players)shadow(p.x,445,23+10*p.y/445)
  for(let i=0;i<2;i++){
    let p=players[i]
    let mood=phase==='goal'?scorer===i?'win':'lose':'play'
    const frozen=p.power?.type==='freeze'
    let jump=mood==='win'?abs(sin(game.delay*8))*19:0
    drawPlayer(ctx,i,p.x,p.y-jump,92,{time:frozen?0:t,index:indexOf(i),vy:p.vy,kick:p.kick,run:p.vx/292,air:p.y<444,mood})
    effect(ctx,p,i,t)
    if(p.kick>.2){
      ctx.beginPath();ctx.arc(p.x,p.y-26,40,i?.87*PI:.02*PI,i?1.24*PI:.39*PI)
      ctx.strokeStyle='rgba(255,245,208,'+p.kick*.9+')';ctx.lineWidth=4;ctx.stroke()
    }
    if(phase==='play'&&(!i||duo()))playerMark(p.x,p.y-119+2*sin(t*4),i)
  }
  for(let i=0;i<trail.length;i++){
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
  paintBall(b.x,b.y,19,b.angle)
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
}
const tech=[...$('tech').children],popTimers=[0,0]
function pop(i,text,color){
  const el=tech[i]
  el.textContent=text;el.style.background=color
  clearTimeout(popTimers[i]);popTimers[i]=setTimeout(()=>{el.textContent=''},660)
}
function clearPops(){
  tech.forEach((e,i)=>{clearTimeout(popTimers[i]);e.textContent=''})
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
  setText($('kickGuide'),pressed(i+'kick')?'松开射门，再按一次':'向左挑射　向右低射　起跳凌空')
}
function hud(){
  restartUI()
  const {score,time,overtime}=game,sec=Math.ceil(time)
  for(let i=0;i<2;i++){
    const perk=game.players[i].power,badge=$('b'+i)
    let info=i===0&&!touring&&!practice?'快速对战':''
    if(touring){
      if(i===0)info=period?'加时'+(period===1?'上':'下')+'半场':liveRound<8?'欧冠 · 第 '+(liveRound+1)+'/8 轮':titles[liveRound]
      else if(liveRound>=9&&liveRound<16&&liveRound%2){
        const prev=firstLeg(cup,liveRound)
        info='总比分 '+(prev[0]+score[0])+' – '+(prev[1]+score[1])
      }else if(liveRound<16)info=cup.rounds[liveRound].find(m=>m.a===cup.team).home===cup.team?'主场':'客场'
    }
    const txt=perk?abilities[perk.type][2]+' '+(perk.type==='freeze'?perk.life.toFixed(1):Math.ceil(perk.life))+'s':info
    const freeze=perk?.type==='freeze'
    if(i===0){
      for(const btn of padButtons){
        const resting=btn.dataset.bind.endsWith('jump')&&game.players[i].recovery>0
        btn.classList.toggle('frozen',freeze)
        btn.classList.toggle('recover',!!resting)
      }
    }
    if(badge.textContent!==txt){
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
    case 'power':
      burst(e.x,e.y,19)
      pop(e.player,abilities[e.kind][2],abilities[e.kind][1])
      break
    case 'kick':
      burst(e.x,e.y,12)
      if(e.kind&&practice)pop(e.player,combo[e.kind],'#244665')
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
  if(announcement>0&&(announcement-=dt)<=0)setCall()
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
  const b=game.ball
  if(abs(b.vx)>590&&game.phase==='play'){
    trail.push({x:b.x,y:b.y});if(trail.length>5)trail.shift()
  }else trail.shift()
  hud()
}
function loop(now){
  const dt=min(.05,max(0,(now-lastFrame)/1000))
  lastFrame=now
  if(dialog==='grounds')drawPreview(now/1000)
  if(!dialog&&pitch){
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
  if(e.metaKey||e.altKey||e.ctrlKey)return
  unlock()
  if(dialog){
    if(e.code==='Escape'&&!e.repeat){e.preventDefault();if(dialog==='grounds')returnPicker()
      else if(dialog==='club')$('clubPanel').querySelector('.return')?.click()
      else if(dialog==='end')touring?hub():home()
      else if(dialog==='reset')hub()
      else if(dialog==='help')returnGuide()
      else if(dialog==='sound')returnSound()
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
  if(!e.target.closest?.('.tabBody,.reading,#box'))e.preventDefault()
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
  const row=teams.map((team,i)=>'<div class="quickSide"><canvas width="168" height="180" aria-label="'+names[people[i]]+'"></canvas><b>'+teamLabel(team)+'</b>'+quickReport(profiles[i])+'</div>').join('')
  const choices=modes.map((name,i)=>'<button data-level="'+i+'">'+name.replace('人机 · ','')+'</button>').join('')
  let chosen=level
  box('quick','快速对战','<div class="quickRow">'+row+'</div><div class="levels">'+choices+'</div><button class="quickPark" aria-label="更换球场与天气">'+venueText(exhibition())+'</button><small>单场比赛，不计入欧冠积分。</small>',
    [['开始对战',()=>{mode=chosen;save();start()}],['返回',closeBox]])
  $('copy').querySelectorAll('.quickSide canvas').forEach((el,i)=>{
    drawPlayer(el.getContext('2d'),i,84,174,166,{index:people[i],time:.4,mood:'intro'})
  })
  const buttons=$('copy').querySelectorAll('[data-level]')
  const chooseLevel=i=>{
    chosen=i
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
    if(!touchControls)$('copy').querySelector(':scope > small').innerHTML=keyGuide(i===3)
  }
  buttons.forEach((b,i)=>b.onclick=()=>{chooseLevel(i);clickTone()})
  chooseLevel(validMode(level))
  $('copy').querySelector('.quickPark').onclick=()=>grounds(chosen)
}
// A held shot can produce a native button click after the whistle. Keep mouse,
// pen and touch clicks, even on browsers that still report them as MouseEvents.
const clickToPlay=play=>event=>{
  if(event.pointerType||event.detail>0)play()
}
function box(type,heading,html,buttons){
  release();dialog=type
  $('safe').inert=true
  $('box').classList.toggle('mixer',type==='sound')
  $('box').classList.toggle('manual',type==='help')
  $('box').classList.toggle('quick',type==='quick')
  $('box').classList.toggle('cupPause',type==='pause'&&touring)
  $('heading').textContent=heading;$('copy').innerHTML=html;$('actions').innerHTML=''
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
  if(type!=='end')$('actions').firstChild.focus({preventScroll:true})
}
function closeBox(){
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
  home();panelMode()
  fetchScene(cupVenue(cup))
  const play=()=>kickoff(true)
  showHub(cup,mid,{tap:clickTone,stored:storeOK,leave:home,reset:signUp,
    play:cup.round>0&&!mid?clickToPlay(play):play})
}
$('enterCup').onclick=()=>{if(loaded){clickTone();hub()}}
$('screen').addEventListener('click',pickSide)
$('menu').addEventListener('click',pickSide)
function pickSide(e){
  if(!loaded||dialog||game||e.target.closest('button'))return
  const {x,y}=gamePoint(e.clientX,e.clientY)
  if(y<menuY-menuHeight||y>menuY)return
  if(abs(abs(x-W/2)-spread)<menuHeight*.43)select(x>W/2?1:0)
}
function returnGuide(){closeBox();if(game)pause()}
function keyGuide(two){
  return two?'左方 A D 移动，W 跳跃，F 射门<br>右方 ← → 移动，↑ 跳跃，↓ 射门':'← → 移动，↑ 跳跃，空格射门'
}
function showInfo(){
  sound('ui')
  const first=duo()?'同屏双人各守一侧，朝对方球门的方向是前进。':'你守左门，往右进攻。点球员可换人。'
  const note=touchControls?'左手按方向，右手点射门。长按可以连续出脚。':keyGuide(duo())
  box('help','玩法','<p><em>'+first+'</em></p><p>'+note+'</p><div class="moveList"><b>前进＋射门</b><span>低平劲射，穿过脚下</span><b>后退＋射门</b><span>挑过头顶，落向门前</span><b>跳跃＋射门</b><span>空中接球，凌空抽射</span><b>单按射门</b><span>中等高度的弧线球</span></div><p class="note">丢球方发定位球，4 秒后自动开球。练习时不限时，可以预览球路。</p>',[...(game?[]:[['定位球练习',drill]]),['场上道具',itemGuide],['欧冠赛制',rules],['球队实力',strengthGuide],['返回',returnGuide]])
}
function strengthGuide(){
  box('help','球队实力','<p><em>本场实力是四项能力的平均值，单项上限 99。</em></p><p>速度决定跑动和加速，射门影响球速与出脚间隔，弹跳影响起跳和头球，防守影响急停与落地恢复。</p><p>主队享受主场加成。碰到擅长的天气，客队也能加成。自选球场和欧冠决赛没有主场加成。</p><p>欧冠每场有状态起伏，基础实力落后至少 8 分的球队还可能爆发。状态在赛前确定，读档不会重抽。</p>',[['返回玩法',showInfo]])
}
function itemGuide(){
  const items=[['freeze','冰封','对手无法移动、跳跃或射门，持续 1.5 秒。'],['speed','疾速','自己的跑速升到 170%，持续 4 秒。'],['slow','减速','对手的跑速降到 40%，持续 4 秒。'],['strike','强射','提升自己的射门速度，持续 4 秒。']]
  box('help','场上道具','<p>用球打中道具，最后触球方发动效果。</p><div class="itemList">'+items.map(([key,title,text])=>'<div>'+iconSVG(key)+'<b>'+title+'</b><span>'+text+'</span></div>').join('')+'</div><p class="note">新效果会覆盖旧效果，进球后双方恢复正常。</p>',[['返回玩法',showInfo],['返回',returnGuide]])
}
function drill(){
  practice=true
  kickoff()
  remaining=0
  resetDrill()
  hud()
}
function resetDrill(){
  // Reuse live restart physics and controls without touching saved matches or stats.
  game.serve(1);game.time=60;game.nextPickup=8;game.clearPowers()
  resetAfter=2.35;trail=[];fx=[];setCall();clearPops()
}
function rules(){
  box('help','2026/27 欧冠','<p>选择俱乐部和球员后，阵容锁定至本届结束。8 轮联赛，胜 3 分，平 1 分。</p><p>前 8 名直通十六强，第 9 至 24 名踢附加赛。其余球队出局。</p><p>决赛单场，其余淘汰赛踢主客场两回合。总比分相同，加时上下半场各 10 秒，仍平则点球决胜。</p>',[['返回玩法',showInfo]])
}
$('help').onclick=showInfo
$('records').onclick=()=>{
  sound('ui')
  box('records','单人战绩','<div class="stats"><div><strong>'+stats.games+'</strong>场次</div><div><strong>'+stats.wins+'</strong>胜场</div><div><strong>'+stats.goals+'</strong>进球</div></div><p>最佳连胜　<em>'+stats.best+'</em> 场　奖杯 <em>'+stats.cups+'</em> 座</p><p>战绩保存在这台设备上</p>',[['返回',closeBox]])
}
function home(){
  closeBox();game=null;touring=false;practice=false;period=0;liveTeams=[]
  $('match').hidden=true;$('menu').hidden=false;$('tools').hidden=false
  badges();resize()
}
function start(){if(loaded)kickoff(false)}
function difficulty(){
  if(!touring)return mode
  // No rookie rounds in Europe. Elite knockout opponents and the last
  // two stages receive the fastest tactical reads.
  if(liveRound<8)return 1
  return (liveRound>=14||cupTeams(cup,liveRound)[1].overall>=90)?2:1
}
function newGame(){
  const levels=touring?cupTeams(cup,liveRound):exhibitionTeams()
  return new Match(difficulty(),lineup().map(i=>squads[i][2]),touring,levels)
}
function kickoff(champions=false){
  unlock();closeBox();clearPops()
  touring=champions
  if(touring){
    liveRound=cup.round
    liveTeams=[cup.team,nextOpponent(cup)]
  }
  period=touring&&mid?mid.period:0
  game=touring&&mid?Match.restore(mid.match).setTeams(cupTeams(cup,liveRound),difficulty()):newGame()
  $('match').hidden=false;$('menu').hidden=true;$('tools').hidden=true
  for(let i=0;i<2;i++){
    const el=$(i?'red':'blue')
    el.classList.toggle('long',shortName(lineup()[i]).length>4)
    el.innerHTML=teamLabel(lineup()[i])
  }
  preparePad()
  remaining=1.74;fx=[];trail=[];hud();setCall(3,true);resize()
  if(touring&&mid?.shootout){
    setCall();pitch(ctx,0);matchFrame(0,0)
    return penalties()
  }
  sound('ready')
  checkpoint()
}
$('start').onclick=()=>quickSetup()
function pauseStandings(){
  closeBox();pauseMusic(true)
  dialog='club'
  $('safe').inert=true
  showStandings(cup,mid,{resume:closeBox,backToPause:returnGuide,tap:clickTone})
}
function pause(){
  if(!game||dialog||game.phase==='end')return
  checkpoint()
  pauseMusic(true)
  if(practice){
    box('pause','定位球练习','<p>练习不限时，不计入战绩。</p>',[['继续练习',closeBox],['声音设置',soundSettings],['返回主菜单',home]])
    return
  }
  const title=touring?titles[liveRound]:modes[mode]
  const saveExit=()=>{checkpoint();hub()}
  const soundButton=['声音设置',soundSettings]
  const buttons=touring?[['继续比赛',closeBox],['积分榜',pauseStandings],['玩法',showInfo],soundButton,[storeOK?'保存并退出':'返回赛程',saveExit]]:
    [['继续比赛',closeBox],['玩法',showInfo],['重新开始',start],soundButton,['返回主菜单',home]]
  box('pause','比赛暂停','<div class="pausePark">'+venueText(park)+'</div><p><em>'+title+'</em>　 '+game.score.join(' : ')+'</p>',buttons)
}
$('pause').onclick=()=>{sound('ui');pause()}
function record(winner){
  stats.games++;stats.goals+=game.score[0]
  if(winner===0){stats.wins++;stats.streak++;stats.best=max(stats.streak,stats.best)}
  else stats.streak=0
}
function finish(winner){
  if(touring){
    const total=totals()
    const decisive=liveRound===16||(liveRound>=9&&liveRound%2)
    if(decisive&&(period===1||total[0]===total[1])){
      if(period<2){
        const old=game.score
        period++
        game=newGame();game.score=[...old];game.time=10
        fx=[];trail=[];remaining=1.74;release();hud()
        setCall(period===1?'加时上半场':'加时下半场')
        checkpoint()
      }else penalties()
      return
    }
    settleCup()
    return
  }
  if(!duo()){record(winner);save()}
  const heading=duo()?shortName(teams[winner])+'获胜':winner?'惜败':'你赢了！'
  setCall();hud()
  const detail=duo()?'同屏双人 · 单场结束':'快速对战 · 不计入欧冠积分'
  box('end',heading,'<strong>'+game.score.join(' : ')+'</strong><p><em>'+detail+'</em></p>',[['再来一局',start,true],[cup?.status==='active'?'继续欧冠':'欧冠之路',()=>{home();hub()}],['返回主菜单',home]])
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
  save()
  let headline=result===null?'握手言和':result?'本场告负':'本场获胜'
  let detail=''
  if(r<8){
    const table=standings(cup),rank=table.findIndex(t=>t.team===cup.team)
    detail='欧冠联赛 '+(r+1)+'/8　·　'+table[rank].points+' 分　·　第 '+(rank+1)+' 名'
    if(r===7)headline=rank<8?'直通十六强':rank<24?'晋级附加赛':'联赛阶段出局'
  }else if(r%2===0&&r<16){
    headline='首回合结束';detail='下一场为次回合，按总比分决胜。'
  }else{
    headline=champion?'欧冠冠军！':cup.status==='out'?'遗憾出局':'成功晋级！'
    detail=(r<16?'总比分 '+total.join(' – '):'决赛')+(pens?'　点球 '+pens.join(' – '):'')
  }
  if(upset){
    if(r<7)headline='爆冷取胜！'
    else if(r>=9&&decisive&&!champion)headline='爆冷晋级！'
  }
  setCall();hud()
  const next=cup.status==='active'?'<p>下一场　'+teamLabel(nextOpponent(cup))+'</p>':champion?'<p>'+teamLabel(cup.team)+'　·　'+names[cup.avatar]+'</p>':''
  const buttons=cup.status==='active'?[[cup.round<8?'踢第 '+(cup.round+1)+' 轮':'下一场',()=>kickoff(true),true],['查看赛程',hub]]:[['查看赛果',hub],['返回主菜单',home]]
  box('end',headline,(champion?cupIcon:'')+'<strong>'+score.join(' : ')+'</strong><p><em>'+detail+'</em></p>'+next,buttons)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){release();pause()}})
window.addEventListener('pagehide',checkpoint)
window.addEventListener('blur',()=>{release();pause()})
setupViewport(()=>{
  resize()
  if(dialog&&pitch){const t=performance.now()/1000;pitch(ctx,t);if(game)matchFrame(t,0);else menuFrame(t)}
})
Promise.all([ready,scenery,fetchScene(exhibition())]).then(()=>{
  loaded=true;$('field').classList.remove('wait');$('load').hidden=true
  resize();requestAnimationFrame(loop)
}).catch(()=>{
  $('load').textContent='素材加载失败，点此重试'
  $('load').onclick=()=>location.reload()
})
