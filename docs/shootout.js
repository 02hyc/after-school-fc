import {clubs,crest} from './badges.js'
import {drawPlayer} from './sprites.js'
import {ballArt} from './art.js'
import {coast} from './coast.js'

const {PI, min, max, sin, round, floor}=Math
const cap=x=>min(1,max(0,x))
const results=shots=>shots.reduce((a,g,i)=>{a[i%2]+=g;return a},[0,0])
function decided(shots){
  const n=shots.length,[a,b]=results(shots)
  if(n>=10)return n%2===0 && a!==b
  return a>b+5-floor(n/2) || b>a+5-Math.ceil(n/2)
}

// Keep only committed results. Closing during a dive never rerolls the kick.
export function showShootout({root,sound,park,state,teams,avatars,onSave,onFinish,onExit}){
  let pitch=null, lastView=''
  const shots=[]
  if(Array.isArray(state?.shots))for(const goal of state.shots){
    if((goal!==0&&goal!==1)||decided(shots))break
    shots.push(goal)
  }
  const team=i=>'<div class="pk-team"><span>'+crest(teams[i])+clubs[teams[i]][3]+'</span><div class="pk-marks"></div></div>'
  root.innerHTML=`
    <canvas aria-hidden="true"></canvas>
    <button class="pk-back" aria-label="保存并返回赛事" title="保存并返回赛事"><svg viewBox="0 0 24 24"><path d="M10 5l-7 7 7 7m-7-7h17"/></svg></button>
    <div class="pk-board">${team(0)}<div class="pk-tally"><small></small><b></b></div>${team(1)}</div>
    <div class="pk-instruction" role="status"></div>
    <div class="pk-options"><button>左路</button><button>中路</button><button>右路</button></div>`
  const find=q=>root.querySelector(q)
  const canvas=find('canvas'), ctx=canvas.getContext('2d')
  const marks=[...root.querySelectorAll('.pk-marks')]
  const buttons=[...root.querySelectorAll('.pk-options button')]
  const prompt=find('.pk-instruction'),ball=ballArt()
  let frame,closed=false,action=null,goalBox=null
  const live=()=>!closed&&canvas.parentNode===root&&!root.hidden
  function stop(){
    closed=true
    cancelAnimationFrame(frame)
    document.removeEventListener('keydown',keyboard,true)
  }
  function leave(){
    if(!live())return
    stop()
    onSave({shots:shots.slice()})
    onExit()
  }
  find('.pk-back').onclick=leave
  function keyboard(e){
    if(!live()||e.ctrlKey||e.altKey||e.metaKey)return
    const keys={ArrowLeft:-1,ArrowRight:1,ArrowUp:0,ArrowDown:0,Digit1:-1,Digit2:0,Digit3:1}
    if(e.code!=='Escape'&&!Object.hasOwn(keys,e.code))return
    e.preventDefault();e.stopImmediatePropagation()
    if(!e.repeat)e.code==='Escape'?leave():choose(keys[e.code])
  }
  document.addEventListener('keydown',keyboard,true)
  function update(){
    const n=shots.length, roundNo=floor(n/2)+1, start=max(0,roundNo-5)
    const save=n%2===1
    find('.pk-tally small').textContent=(n<10?'点球':'决胜')+' · 第 '+roundNo+' 轮'
    find('.pk-tally b').textContent=results(shots).join(' – ')
    marks.forEach((row,i)=>{
      row.innerHTML=Array.from({length:5},(_,j)=>{
        const k=2*(start+j)+i
        return '<i class="'+(k<n?shots[k]?'pk-hit':'pk-miss':k===n?'pk-now':'')+'"></i>'
      }).join('')
    })
    prompt.textContent=save?'你来守门，选择扑救方向':'你来主罚，选择射门方向'
    delete prompt.dataset.goal
    for(const b of buttons){b.disabled=false;b.classList.remove('pk-active')}
  }
  function choose(dir){
    if(!live()||action||decided(shots))return
    const shooter=shots.length%2,cpu=floor(Math.random()*3)-1
    const goal=dir!==cpu
    sound('kick')
    action={shooter,shot:shooter?cpu:dir,dive:shooter?dir:cpu,goal,start:performance.now(),shown:false}
    shots.push(Number(goal))
    for(const b of buttons)b.disabled=true
    buttons[dir+1].classList.add('pk-active')
    onSave({shots:shots.slice()})
  }
  buttons.forEach((b,i)=>b.onclick=()=>choose(i-1))
  canvas.onclick=e=>{
    if(!goalBox)return
    const {x,y,w,h}=goalBox
    const px=e.offsetX-x,py=e.offsetY-y
    if(px>=0&&py>=0&&px<w&&py<h)choose(floor(3*px/w)-1)
  }
  function paint(now,age){
    const W=canvas.clientWidth,H=canvas.clientHeight,dpr=min(window.devicePixelRatio||1,2)
    if(!W||!H)return
    if(canvas.width!==round(W*dpr)||canvas.height!==round(H*dpr)){
      canvas.width=round(W*dpr);canvas.height=round(H*dpr)
    }
    const top=prompt.offsetTop+prompt.offsetHeight,low=find('.pk-options').offsetTop
    const gap=max(24,low-top)
    const w=min(W*.875,gap*1.69),h=w*.343,x=(W-w)/2
    const y=top+(gap-h-w*.213)*.52,base=y+h
    const r=.052*w,spot=low-max(r*1.5,gap*.106)
    goalBox={x,y,w,h}
    ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
    ctx.clearRect(0,0,W,H)
    const view=[W,H,base].join('/')
    if(!pitch||lastView!==view){
      lastView=view
      pitch=coast(W,H,base,park,true)
    }
    pitch(ctx,now/1000)
    const shadow=(cx,cy,r)=>{
      ctx.fillStyle='#203d3d44';ctx.beginPath();ctx.ellipse(cx,cy,r,.22*r,0,0,PI*2);ctx.fill()
    }
    ctx.fillStyle='#fffbdd99';ctx.fillRect(0,base,W,h*.016)
    ctx.beginPath()
    ctx.moveTo(x-w*.088,base);ctx.lineTo(x-w*.17,base+h*.25)
    ctx.lineTo(x+w*1.17,base+h*.25);ctx.lineTo(x+w*1.088,base)
    ctx.lineWidth=h*.016;ctx.strokeStyle='#fffbdd8a';ctx.stroke()
    const a=action,flight=cap(age/.47),land=cap((age-.47)/.49)
    const dir=a?.shot||0,dive=a?.dive||0,goal=a?.goal
    const wobble=goal?sin(PI*land)*(.035*h):0
    ctx.save()
    ctx.translate(x,y);ctx.scale(w/600,h/206)
    ctx.fillStyle='#152e4655';ctx.fillRect(0,0,600,206)
    ctx.beginPath()
    for(let k=0;k<=600;k+=15){
      ctx.moveTo(k,0);ctx.quadraticCurveTo(k+(300-k)*.06,100,k+(300-k)*.072,185)
      ctx.lineTo(k,206)
    }
    for(let k=0;k<=185;k+=14){
      ctx.moveTo(0,k);ctx.quadraticCurveTo(300,k+14+wobble,600,k)
    }
    ctx.strokeStyle='#fffff8ae';ctx.lineWidth=1.4;ctx.stroke()
    ctx.lineJoin='round'
    for(const [width,col] of [[13,'#364655'],[10,'#b2c0c7'],[6,'#fffdf4']]){
      ctx.beginPath();ctx.moveTo(0,206);ctx.lineTo(0,0);ctx.lineTo(600,0);ctx.lineTo(600,206)
      ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke()
    }
    ctx.restore()
    // The goalkeeper commits a fraction after the strike and lands on the grass.
    const jump=cap((age-.055)/.445),reach=1-(1-jump)**2
    const dx=W/2+dive*w*.305*reach
    const dy=base-h*(.35+(dive ? .27 : .17)*sin(PI*jump*.68)*(1-land)-land*.05)
    const keeper=1-(a?.shooter??shots.length%2)
    shadow(dx,base,w*.114)
    ctx.save();ctx.translate(dx,dy);ctx.rotate(dive*reach*(.86+.29*land))
    drawPlayer(ctx,keeper,0,h*.36,h*.72,{index:avatars[keeper],time:now/1000,air:jump>0&&land<.8,vy:-480+740*jump})
    ctx.restore()
    const p=1-(1-flight)**1.45
    const bx=W/2+dir*w*.336*p*(1-(goal?0:.54)*land)
    const target=base-h*.56
    const by=spot+(target-spot)*p-sin(PI*p)*h*.31+(goal?h*.40*land*land:-sin(PI*land)*h*.39+(spot-target)*land*.55)
    const size=r*(1-.49*p+(goal ? 0 : .33*land))
    shadow(bx,(spot+r)*(1-p)+(base+(goal?0:land*(spot-base)*.66))*p,size*.84)
    ctx.save();ctx.translate(bx,by);ctx.rotate((dir||1)*p*6-land*2.6)
    ctx.drawImage(ball,-size,-size,size*2,size*2);ctx.restore()
  }
  function step(now){
    if(!live()){stop();return}
    const age=action?max(0,now-action.start)/1000:0
    if(action&&age>.47&&!action.shown){
      const {shooter,goal}=action
      action.shown=true
      sound(goal?'goal':'hit')
      prompt.textContent=shooter?(goal?'对手进球了':'扑出来了！'):(goal?'进球！':'被扑出了')
      prompt.dataset.goal=String(!!shooter!==goal)
      find('.pk-tally b').textContent=results(shots).join(' – ')
    }
    if(action&&age>1.22){
      action=null
      if(!decided(shots))update()
    }
    if(!action&&decided(shots)){
      stop();onFinish(results(shots));return
    }
    paint(now,age)
    frame=requestAnimationFrame(step)
  }
  update()
  frame=requestAnimationFrame(step)
  return stop
}
