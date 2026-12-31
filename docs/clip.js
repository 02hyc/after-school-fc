import {drawPlayer} from './sprites.js?v=bands42'
import {ballArt} from './art.js'
import {effect,pickup} from './effects.js?v=items'
import {drawAura} from './aura.js?v=bands42'
import {passiveClip} from './passive-demo.js?v=bands42'
import {makeComparison} from './demo-scenes.js?v=bands42'
import {talents} from './talents.js?v=bands42'
import {abilities} from './roster.js?v=bands42'
import {awakening} from './rhythm.js?v=items'
import {itemProfile} from './items.js'

const ball=ballArt()
const clipTime=4.25
const clamp=t=>Math.max(0,Math.min(1,t))
function label(c,value,x,y,size,color,w=142){
  c.fillStyle=color
  c.font='700 '+size+'px system-ui,"PingFang SC","Microsoft YaHei",sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  c.fillText(String(value),x,y,w)
}
function segment(c,x,y,x2,y2,width,color){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath()
  c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()
}
// Same ruler in both lanes. The white dot marks the actual first bounce.
function ratioScale(c,row,n,xOf,color,reduced,split){
  const start=xOf(row.frames[row.kicks[0].tick].bx),target=xOf(row.mark),end=xOf(886)
  const unit=(end-start)/10
  c.save()
  for(let i=0;i<10;i++){
    c.fillStyle=i<split?color:color+'50'
    c.fillRect(start+i*unit+1,100,unit-2,8)
  }
  label(c,split===5?'中点':'7 : 3',target,16,23,color)
  c.setLineDash([4,5]);segment(c,target,32,target,94,2,color+'a0');c.setLineDash([])
  segment(c,target,93,target,112,3,color)
  if(row.ground>=0&&n>=row.ground){
    const hit=xOf(row.frames[row.ground].bx)
    c.fillStyle='white';c.strokeStyle=color;c.lineWidth=3
    c.beginPath();c.arc(hit,94,5,0,Math.PI*2);c.fill();c.stroke()
    const age=(n-row.ground)/16
    if(!reduced&&age<1){
      c.globalAlpha=1-age
      c.beginPath();c.arc(hit,94,6+age*13,0,Math.PI*2);c.stroke()
    }
  }
  c.restore()
}
function result(s,row){
  const first=row.frames[0],last=row.frames.at(-1)
  if(s.metric==='reach')return [row.reach,'触球距离']
  if(s.metric==='peak')return [row.peak,'弧顶高度']
  if(s.metric==='rebound')return [row.rebound,'反弹高度']
  if(s.metric==='half'){
    const start=row.frames[row.kicks[0].tick].bx
    return [Math.round(100*(row.frames[row.ground].bx-start)/(886-start))+'%','首次落地']
  }
  if(s.metric==='retreat')return [Math.round(last.opponentX-first.opponentX),'回防距离']
  if(s.metric==='finish'&&row.goalAt)return [Math.round((row.goalAt-row.kicks[0].tick)*1000/hz)+' ms','入网用时']
  if(s.goal)return [row.kicks[0].speed,'球速 · '+row.outcome]
  if(s.mode==='race'||s.metric==='advance')return [Math.round(last.x-first.x),'前进距离']
  if(s.mode==='reroll')return [abilities[last.item][2],row.special<0?'原道具':'重构后']
  if(s.mode==='pickup')return [row.radius,row.outcome?'成功拾取':'擦身而过']
  if(s.mode==='resist')return [first.power?itemProfile(s.effect,'rea').seconds+' 秒':'免疫',abilities[s.effect][2]]
  if(s.mode==='second'||s.mode==='reload'){
    const gap=(row.kicks[1].tick-row.kicks[0].tick)/hz
    return [Math.round(gap*1000)+' ms',s.mode==='second'?'补射间隔':'出脚间隔']
  }
  if(s.head)return [Math.round(Math.abs(row.frames[1].bvx)),'头球初速']
  return [row.kicks[0]?.speed??'未击中','水平初速']
}
const hz=180
function actionClip(id,awake,option){
  const {setup:s,lanes,title,caption}=makeComparison(id,awake,option)
  const profile=talents[id].awake
  const noBall=s.mode==='race'||s.mode==='resist'
  const ratio=s.metric==='ratio'||s.metric==='half'
  const range=lanes.flatMap(l=>l.frames.map(f=>noBall?f.x:Math.max(f.x,f.bx,f.opponentX??0)))
  if(ratio)range.push(886)
  // A second feed replaces the first ball in the simulation. Leave space
  // for both balls while comparing the exact interval between the two kicks.
  if(s.pair)for(const row of lanes)range.push(s.x+s.offset+row.kicks[0].speed*s.seconds)
  const rightEdge=Math.max(...range,s.x+(s.defender||0),s.mode==='reroll'||s.mode==='pickup'?425:0)
  const stretch=Math.min(1.55,324/Math.max(145,rightEdge-s.x))
  const dy=(s.metric==='half'?34:ratio?45:61)/Math.max(ratio?20:s.goal?155:90,...lanes.map(l=>l.peak))
  const xOf=x=>156+(x-s.x)*stretch
  const yOf=y=>80-(426-y)*dy
  const metrics=lanes.map(l=>result(s,l))
  const length=Math.max(...lanes.map(l=>l.frames.length))
  function lane(c,row,bottom,t,reduced){
    const hot=awake&&bottom, f=clamp((t-.68)/2.83)
    const n=Math.min(row.frames.length-1,Math.round(f*(length-1)))
    const a=row.frames[n],active=row.special>0&&n>=row.special
    const color=bottom?(awake?'#955723':'#116753'):'#45617a'
    c.fillStyle=bottom?(awake?'#f8edda':'#dceee8'):'#e6edf1'
    c.fillRect(0,0,680,115)
    c.fillStyle=bottom?(awake?'#efddc0':'#c9e4d8'):'#d4e2ea'
    c.fillRect(0,94,680,21)
    segment(c,0,94,680,94,2,'#ffffffde')
    if(ratio)ratioScale(c,row,n,xOf,color,reduced,s.metric==='half'?5:7)
    else for(let x=130;x<525;x+=34)segment(c,x,94,x,101,2,'#ffffffc0')
    label(c,bottom?(awake?'觉醒':'球技'):(awake?'常态':'常规'),53,56,26,color,92)
    segment(c,103,23,103,87,2,'#24384f28')
    const [value,unit]=metrics[+bottom]
    label(c,value,598,42,29,color)
    label(c,unit,598,77,21,'#45576a')
    c.save();c.beginPath();c.rect(105,0,421,115);c.clip()
    const x=xOf(a.x),y=94-(445-a.y)*.31
    if(s.mode==='resist'||s.mode==='race'||s.chase)segment(c,156,100,x,100,5,color)
    if(s.metric==='reach'){
      segment(c,156,101,156+row.reach*stretch,101,5,color)
      segment(c,156+row.reach*stretch,93,156+row.reach*stretch,106,3,color)
      if(!s.vx){
        const mark=xOf(row.frames[0].bx)
        c.setLineDash([4,4]);segment(c,mark,42,mark,106,2,'#718a9c');c.setLineDash([])
      }
    }
    if(s.timing||s.kind==='gojo'&&awake){
      const contact=row.kicks[0].tick
      if(n>=contact){
        const action=s.timing?(active?'黑闪':'普通低射'):'触球'
        label(c,Math.round(contact*1000/hz)+' ms · '+action,364,23,22,color,254)
      }
    }
    if(s.timing){
      // Show the instant of contact against the swing window. A late hit
      // falls outside the first 60ms unless the player has awakened.
      const xAt=secs=>156+314*clamp(secs/.235)
      segment(c,156,103,470,103,6,'#3246602a')
      if(bottom||awake)segment(c,156,103,xAt(hot ? .213 : .06),103,6,profile.color)
      const mark=xAt(Math.min(n,row.kicks[0].tick)/hz)
      segment(c,mark,95,mark,111,4,active?profile.color:'#425369')
    }
    if(s.mode==='reload'){
      const [first,second]=row.kicks
      const progress=s.pair?clamp((n-first.tick)/(second.tick-first.tick)):1-clamp(a.ready/row.cooldown)
      if(s.pair)label(c,s.x>480?'对方半场':'己方半场',442,s.dir>0?22:79,21,color)
      segment(c,156,103,470,103,6,'#3246602a')
      segment(c,156,103,156+314*progress,103,6,color)
    }
    if(s.mode==='pickup'||s.mode==='reroll'){
      c.save();c.translate(xOf(425),44)
      if(s.mode==='pickup'){
        c.setLineDash([5,5]);c.strokeStyle=color;c.lineWidth=2.6
        c.beginPath();c.ellipse(0,0,row.radius*stretch,row.radius*.40,0,0,Math.PI*2);c.stroke();c.setLineDash([])
      }
      if(a.item)pickup(c,{x:0,y:0,type:a.item,life:2},reduced?0:t)
      c.restore()
    }
    if(!noBall&&s.mode!=='reroll'&&s.mode!=='reload'){
      let start=row.focus
      for(const kick of row.kicks)if(kick.tick<=n)start=kick.tick-1
      if(s.mode==='second'&&n>=row.kicks[1].tick)start=0
      c.beginPath()
      for(let i=start;i<=n;i++){
        const k=row.frames[i]
        const px=xOf(k.bx),py=yOf(k.by)
        if(i===start)c.moveTo(px,py);else c.lineTo(px,py)
      }
      c.lineCap='round';c.strokeStyle=hot?profile.color:color+'b0'
      c.lineWidth=hot?4:3;c.setLineDash([6,6]);c.stroke();c.setLineDash([])
    }
    if(s.goal||ratio){
      const post=xOf(886),bar=Math.max(8,yOf(297))
      c.fillStyle='#29455b28';c.fillRect(post,bar,514-post,94-bar)
      segment(c,post,bar,514,bar,4,'#fffefa')
      segment(c,514,bar,514,94,4,'#fffefa')
    }
    // The second sprite is a neutral blocker for close-range and rebound drills.
    if(s.metric==='retreat'){
      const start=xOf(row.frames[0].opponentX),end=xOf(a.opponentX)
      segment(c,start,103,end,103,5,color)
      segment(c,start,96,start,110,3,color)
      const power=a.opponentPower
      c.save();c.translate(end,94);c.scale(.65,.65)
      drawPlayer(c,1,0,0,92,{time:reduced?0:t,index:0,run:a.opponentVx/292})
      effect(c,{x:0,y:0,vx:a.opponentVx,power},1,reduced?0:t)
      c.restore()
      if(power)label(c,abilities[power.type][2],end,16,20,abilities[power.type][1],78)
    }else if(s.defender){
      c.save();c.globalAlpha=.74
      const lift=s.kind==='nyamu'?.64:.4
      drawPlayer(c,1,xOf(s.x+s.defender),94-(445-a.opponent)*lift,s.goal?40:s.kind==='nyamu'?48:72,{time:t,index:0,air:a.opponent<443})
      c.restore()
    }
    c.fillStyle='#22354d28';c.beginPath();c.ellipse(x,97,26,4,0,0,Math.PI*2);c.fill()
    c.save();c.translate(x,y);c.scale(.78,.78)
    const p={x:0,y:0,vx:a.vx,power:a.power}
    if(hot){
      c.save();c.translate(0,-445)
      drawAura(c,{players:[{...p,y:445}],rhythm:[{seconds:awakening.duration-t}],phase:'play'},0,t,profile,reduced)
      c.restore()
    }
    drawPlayer(c,0,0,0,94,{index:id,time:reduced||a.power?.type==='freeze'?0:t,run:a.vx/300,kick:a.kick,air:a.y<444,vy:a.vy})
    effect(c,p,0,reduced?0:t)
    c.restore()
    if(s.mode==='reload'){
      // Keep previously launched balls in flight as the next ball is fed.
      const shots=n?row.kicks:[{tick:0,speed:0,vy:0}]
      for(const k of shots){
        if(k.tick>n)break
        const dt=(n-k.tick)/hz
        const distance=k.speed*dt*(1-.0432*dt)
        const contact=row.frames[Math.max(0,k.tick-1)]
        const bx=xOf(contact.bx+distance)
        if(bx>516)continue
        const by=yOf(Math.min(426,contact.by+dt*(k.vy+630*(dt+1/hz))))
        c.save();c.translate(bx,by);c.rotate(dt*20)
        c.drawImage(ball,-14,-14,28,28);c.restore()
      }
    }else if(!noBall){
      // The short pre-contact lead-in shows the incoming direction.
      const lead=clamp(1-t/.68)
      const bx=xOf(a.bx)+Math.max(0,-s.vx)*.31*lead
      const lift=s.vy<0?yOf(a.by)-80:Math.min(s.vy*.13,yOf(a.by)-14)
      const by=yOf(a.by)-(s.bounce?58*lead*lead:lift*lead)
      c.save();c.translate(bx,by);c.rotate(a.angle+lead*2)
      c.drawImage(ball,-14,-14,28,28);c.restore()
    }
    if(active&&!reduced){
      const fade=clamp(1-(n-row.special)/22)
      c.globalAlpha=fade
      for(let i=-2;i<=2;i++){
        const q=i*.55,r=36+20*(1-fade)
        segment(c,x+Math.cos(q)*r,y-37+Math.sin(q)*r,x+Math.cos(q)*(r+14),y-37+Math.sin(q)*(r+14),3,profile.color)
      }
    }
    c.restore()
  }
  return {title,caption,duration:clipTime,options:s.mode==='resist'?['冰封','减速']:null,
    comparison:metrics.map(([v,u])=>u+' '+v).join(' / '),
    draw(c,t,reduced){
      lane(c,lanes[0],false,t,reduced)
      c.save();c.translate(0,121);lane(c,lanes[1],true,t,reduced);c.restore()
    }
  }
}

const modes=['被动','球技','觉醒']
export function clipMarkup(){
  return `<section class="film">
    <div class="filmBar"><div role="group" aria-label="选择演示">
      ${modes.map((mode,i)=>'<button data-mode="'+i+'">'+mode+'</button>').join('')}
    </div><button class="filmPause"></button><button class="filmReplay">重播</button></div>
    <div class="filmCanvas"><canvas width="1360" height="472" role="img"></canvas></div>
    <div class="filmTime"><small>同队对照</small><input type="range" min="0" max="1000" value="0" aria-label="演示进度"></div>
  </section>`
}
export function mountClip(article,id,mode,tap,changed){
  const canvas=article.querySelector('.filmCanvas canvas'),ctx=canvas.getContext('2d')
  const pause=article.querySelector('.filmPause'),seek=article.querySelector('.filmTime input')
  const buttons=article.querySelectorAll('[data-mode]')
  const variant=article.querySelector('.filmOptions')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let current,frame=0,playing=false,position=0,last=0
  function draw(){
    ctx.setTransform(2,0,0,2,0,0)
    ctx.clearRect(0,0,680,236)
    current.draw(ctx,position,reduced)
    const ratio=position/current.duration
    seek.value=Math.round(ratio*1000)
    seek.style.setProperty('--done',ratio*100+'%')
  }
  function step(now){
    if(!canvas.isConnected||!playing||article.closest('[hidden]'))return
    if(!document.hidden)position=(position+Math.min(.06,(now-last)/1000))%current.duration
    last=now;draw()
    frame=requestAnimationFrame(step)
  }
  function play(on){
    cancelAnimationFrame(frame)
    playing=on
    pause.textContent=on?'暂停':'播放'
    pause.setAttribute('aria-label',on?'暂停演示':'播放演示')
    if(on){last=performance.now();frame=requestAnimationFrame(step)}
  }
  function select(n,opt=0){
    mode=n
    changed(n)
    current=n===0?passiveClip(id,opt):actionClip(id,n===2,opt)
    for(const btn of buttons)btn.setAttribute('aria-pressed',String(Number(btn.dataset.mode)===n))
    article.querySelector('.filmTitle').textContent=current.title
    article.querySelector('.filmDesc').textContent=current.caption
    canvas.setAttribute('aria-label',modes[n]+'演示，'+current.title+'。'+current.caption.replace(/。$/,'')+(current.comparison?'。上下对比，'+current.comparison:''))
    variant.innerHTML=(current.options||[]).map((title,i)=>'<button data-variant="'+i+'" aria-pressed="'+(i===opt)+'">'+title+'</button>').join('')
    for(const btn of variant.children)btn.onclick=()=>{tap();select(mode,Number(btn.dataset.variant))}
    position=reduced?(id===8&&n===0&&opt!==1?1.1:current.duration*.68):0
    draw();play(!reduced)
  }
  for(const btn of buttons)btn.onclick=()=>{tap();select(Number(btn.dataset.mode))}
  pause.onclick=()=>{tap();play(!playing)}
  article.querySelector('.filmReplay').onclick=()=>{tap();position=0;draw();play(true)}
  seek.oninput=()=>{play(false);position=current.duration*Number(seek.value)/1000;draw()}
  select(mode)
  return ()=>play(false)
}
