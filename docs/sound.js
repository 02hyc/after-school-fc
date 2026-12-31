// Music is loaded per ground. The mix and the loop clock live in a single
// AudioContext so both level controls work on touch Safari.
export const soundtrack={
  mygo:'雨落在第四拍',mujica:'月蚀序曲',miku:'海风采样',
  spirits:'黄昏的指针',
  academy:'帐落之前',
  youth:'海风单车',album:'积雪的琴房',gate:'高架桥下的霓虹',haruhi:'晴空加速',
  rea:'雾中的紫阳花',rain:'雨停前的咖啡',muv:'黄昏警戒线',cafe:'蝶影与方糖',
  sky:'彗星的倒影',steel:'山谷列车',sao:'穿过云海',school:'终场哨响之前'
}
const prefs={music:52,effects:80,muted:false}
export const settings=()=>({...prefs})
let ctx,master,musicBus,effectsBus,voice,track,waiting,loadTimer,retryAt=0
let gesture=false,away=document.hidden,paused=false,notice=()=>{},error=''
const buffers=new Map()
const level=v=>Math.round(Math.min(100,Math.max(0,v)))
export const silent=()=>prefs.muted||!(prefs.music||prefs.effects)
const wantsMusic=()=>gesture&&!away&&!paused&&!prefs.muted&&prefs.music>0&&track
function ramp(param,value,seconds=.055){
  const now=ctx.currentTime
  param.cancelScheduledValues(now)
  param.setValueAtTime(param.value,now)
  param.linearRampToValueAtTime(value,now+seconds)
}
function session(enabled){
  try{
    const mode=enabled?'playback':'auto'
    if(navigator.audioSession&&navigator.audioSession.type!==mode)navigator.audioSession.type=mode
  }catch{ /* Audio session policy differs across engines. */ }
}
function mix(){
  if(!ctx||ctx.state==='closed')return
  ramp(master.gain,away||prefs.muted?0:1,.024)
  ramp(effectsBus.gain,prefs.effects/100)
  ramp(musicBus.gain,paused?0:prefs.music*.0085,.13)
}
function create(){
  const Context=window.AudioContext||window.webkitAudioContext
  if(!Context)return false
  try{
    ctx=new Context()
    master=ctx.createGain();master.connect(ctx.destination)
    musicBus=ctx.createGain();musicBus.connect(master)
    effectsBus=ctx.createGain();effectsBus.connect(master)
    ctx.onstatechange=()=>{notice();if(ctx.state==='running')ensureTrack()}
    master.gain.value=0;mix()
    return true
  }catch{return false}
}
export function unlock(){
  if(away||document.hidden||silent())return
  gesture=true
  session(true)
  if(!ctx||ctx.state==='closed'){
    voice=null
    if(!create()){error='当前浏览器无法播放声音';notice();return}
  }
  if(ctx.state!=='running'){
    const current=ctx
    current.resume().then(()=>{
      if(current!==ctx||away)return
      mix();ensureTrack();notice()
    }).catch(()=>{if(ctx===current)notice()})
  }
  ensureTrack()
}
function fadeOld(seconds=.38){
  if(!voice)return
  const {source,fader}=voice
  voice=null
  ramp(fader.gain,0,seconds)
  source.stop(ctx.currentTime+seconds+.02)
}
function play(key,buffer){
  if(!wantsMusic()||track!==key||voice?.key===key||ctx?.state!=='running')return
  const source=ctx.createBufferSource(),fader=ctx.createGain()
  source.buffer=buffer
  source.loop=true
  source.connect(fader);fader.connect(musicBus)
  fader.gain.value=0
  const fading=!!voice
  fadeOld()
  source.onended=()=>{source.disconnect();fader.disconnect()}
  source.start()
  ramp(fader.gain,1,fading?.42:.17)
  voice={key,source,fader}
  error='';notice()
}
function ensureTrack(){
  if(!wantsMusic()||!ctx||waiting?.key===track||loadTimer||Date.now()<retryAt)return
  if(voice?.key===track)return
  const key=track
  if(buffers.has(key)){play(key,buffers.get(key));return}
  const job={key,controller:new AbortController()}
  waiting=job;notice()
  const timeout=setTimeout(()=>job.controller.abort(),16000)
  fetch(new URL('./audio/'+key+'.mp3',import.meta.url),{signal:job.controller.signal})
    .then(response=>{
      if(!response.ok)throw new Error('Missing soundtrack')
      return response.arrayBuffer()
    })
    .then(data=>ctx.decodeAudioData(data))
    .then(buffer=>{
      if(waiting!==job)return
      // Keep the most recent pair for the home and away switch.
      buffers.set(key,buffer)
      if(buffers.size>2)buffers.delete(buffers.keys().next().value)
      play(key,buffer)
    }).catch(()=>{
      if(waiting!==job)return
      error='配乐载入失败，点此重试'
      retryAt=Date.now()+8000
      fadeOld(.12)
    }).finally(()=>{
      clearTimeout(timeout)
      if(waiting===job){waiting=null;notice()}
    })
}
export function playGround(key){
  if(key===track||!Object.hasOwn(soundtrack,key))return
  track=key;error='';retryAt=0
  waiting?.controller.abort();waiting=null
  clearTimeout(loadTimer);loadTimer=null
  if(wantsMusic()){
    loadTimer=setTimeout(()=>{loadTimer=null;ensureTrack()},170)
  }
  notice()
}
export function retryMusic(){
  retryAt=0;error=''
  unlock();ensureTrack()
}
export function nowPlaying(){
  if(silent())return '已静音'
  if(!prefs.music)return '背景音乐已关闭'
  if(error)return error
  if(!ctx||ctx.state!=='running')return '轻触播放'
  if(voice?.key!==track)return '正在载入配乐…'
  return soundtrack[track]
}
export function pauseMusic(value){
  if(paused===value)return
  paused=value;mix()
  if(!value)ensureTrack()
}
export function configure(changes){
  for(const k of ['music','effects'])if(Number.isFinite(changes[k]))prefs[k]=level(changes[k])
  if(typeof changes.muted==='boolean')prefs.muted=changes.muted
  mix()
  if(silent())session(false)
  else unlock()
  if(prefs.music===0)fadeOld(.1)
  notice()
}
function background(){
  away=true
  if(ctx&&ctx.state!=='closed'){
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.setValueAtTime(0,ctx.currentTime)
    ctx.suspend().catch(()=>{})
  }
  session(false)
}
function foreground(){
  if(document.hidden)return
  away=false
  if(!gesture||silent())return
  unlock();mix()
  // Some mobile interruptions leave currentTime frozen while state says running.
  const current=ctx,t=current?.currentTime
  setTimeout(()=>{
    if(current&&current===ctx&&!away&&!silent()&&current.state==='running'&&current.currentTime===t){
      current.suspend().then(()=>{if(!away)unlock()}).catch(()=>{})
    }
  },480)
}
export function setupSound(saved,update){
  if(saved){
    for(const k of ['music','effects'])if(Number.isFinite(saved[k]))prefs[k]=level(saved[k])
    prefs.muted=!!saved.muted
  }
  notice=update
  // Touch user activation arrives on release, while mouse users can start on down.
  const activate=e=>{if(e.isTrusted)unlock()}
  for(const action of ['touchend','pointerup','click','keydown']){
    document.addEventListener(action,activate,{capture:true,passive:true})
  }
  document.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')activate(e)},{capture:true,passive:true})
  document.addEventListener('visibilitychange',()=>document.hidden?background():foreground())
  window.addEventListener('pagehide',background)
  window.addEventListener('pageshow',foreground)
  window.addEventListener('focus',foreground)
  notice()
}

// Keep short hits above the music on small phone speakers. Schedule them even
// during the initial resume so a first tap is heard as soon as the context starts.
const presets={
  thaw:[1550,520,.115,.095,'triangle'],immune:[570,1470,.2,.105,'sine'],
  power:[480,1360,.18,.12,'triangle'],ui:[640,825,.062,.075,'triangle'],
  jump:[240,555,.126,.085,'triangle'],kick:[285,62,.153,.32,'sine'],
  hit:[304,128,.1,.21,'sine'],bounce:[215,81,.11,.19,'sine'],
  post:[1030,562,.18,.11,'triangle'],goal:[565,1180,.5,.135,'triangle'],
  end:[1420,1190,.43,.078,'sine'],ready:[438,420,.09,.07,'square'],
  start:[899,888,.21,.075,'square']
}
export function sound(effect){
  if(!ctx||ctx.state==='closed'||away||prefs.muted||!prefs.effects)return
  if(effect==='awaken'){
    // A low impact and an upward sweep, routed through the effects slider.
    for(const [from,to,delay,life,volume,wave] of [[195,53,0,.28,.32,'sine'],[285,1730,.04,.48,.18,'triangle']]){
      const t=ctx.currentTime+delay,s=ctx.createOscillator(),g=ctx.createGain()
      s.type=wave;s.frequency.setValueAtTime(from,t);s.frequency.exponentialRampToValueAtTime(to,t+life)
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.025)
      g.gain.exponentialRampToValueAtTime(.0001,t+life)
      s.connect(g);g.connect(effectsBus);s.start(t);s.stop(t+life+.01)
    }
    return
  }
  const preset=presets[effect]
  if(!preset)return
  const [a,b,d,v,type]=preset,t=ctx.currentTime,s=ctx.createOscillator(),g=ctx.createGain()
  s.type=type;s.frequency.setValueAtTime(a,t);s.frequency.exponentialRampToValueAtTime(b,t+d)
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.006)
  g.gain.exponentialRampToValueAtTime(.0001,t+d)
  s.connect(g);g.connect(effectsBus);s.start(t);s.stop(t+d+.01)
}
