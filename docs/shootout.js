import {teamLabel} from './roster.js?v=spirits31'
import {drawPlayer} from './sprites.js?v=spirits31'
import {ballArt} from './art.js'
import {coast} from './coast.js?v=spirits31'

const {PI, min, max, sin, round, floor}=Math
const cap=x=>min(1,max(0,x))
const results=shots=>shots.reduce((a,g,i)=>{a[i%2]+=g;return a},[0,0])
function decided(shots){
  const n=shots.length,[a,b]=results(shots)
  if(n>=10)return n%2===0 && a!==b
  return a>b+5-floor(n/2) || b>a+5-Math.ceil(n/2)
}

export function showShootout(options){
  return shootout(options,false).stop
}
export function showFriendShootout(options){
  return shootout(options,true)
}

// The cup keeps committed results in the save. In a friend room the server
// alone decides the turn, both directions, and when the series is over.
function shootout({root,sound,park,state,teams,avatars,onSave,onFinish,onExit,side=0,onPick},online){
  let pitch=null, lastView=''
  let shots=[]
  if(!online&&Array.isArray(state?.shots))for(const goal of state.shots){
    if((goal!==0&&goal!==1)||decided(shots))break
    shots.push(goal)
  }
  const team=i=>'<div class="pk-team"><span>'+teamLabel(teams[i])+'</span><div class="pk-marks"></div></div>'
  const exitLabel=online?'退出房间':'保存并返回赛事'
  root.hidden=false
  root.classList.toggle('pk-online',online)
  root.innerHTML=`
    <canvas aria-hidden="true"></canvas>
    <button class="pk-back" aria-label="${exitLabel}" title="${exitLabel}"><svg viewBox="0 0 24 24"><path d="M10 5l-7 7 7 7m-7-7h17"/></svg></button>
    <div class="pk-board">${team(0)}<div class="pk-tally"><small></small><b></b></div>${team(1)}</div>
    <div class="pk-instruction" role="status"></div>
    <div class="pk-options"><button data-dir="-1">左路</button><button data-dir="0">中路</button><button data-dir="1">右路</button></div>
    ${online?`<div class="pk-timer"><b></b><span>超时随机</span></div>
    <div class="pk-exit" role="alertdialog" aria-modal="true" aria-labelledby="pk-question" hidden>
      <div><strong id="pk-question">退出会关闭双方的房间</strong>
      <button class="pk-exit-cancel">继续点球</button><button class="pk-exit-confirm">退出房间</button></div>
    </div>`:''}`
  const find=q=>root.querySelector(q)
  const canvas=find('canvas'), ctx=canvas.getContext('2d')
  const marks=[...root.querySelectorAll('.pk-marks')]
  const buttons=[...root.querySelectorAll('.pk-options button')]
  const prompt=find('.pk-instruction'),ball=ballArt()
  const controls=find('.pk-options')
  const clock=find('.pk-timer'),exit=find('.pk-exit'),back=find('.pk-back')
  let frame,closed=false,action=null,goalBox=null
  let turn=-1,locked=false,expires=0,lastSecond=-1
  const live=()=>!closed&&canvas.parentNode===root&&!root.hidden
  function stop(){
    if(closed)return
    closed=true
    cancelAnimationFrame(frame)
    document.removeEventListener('keydown',keyboard,true)
    if(online&&canvas.parentNode===root){
      root.hidden=true;root.classList.remove('pk-online')
      delete root.dataset.turn;delete root.dataset.role;delete root.dataset.phase
      root.replaceChildren()
    }
  }
  function leave(){
    if(!live())return
    if(online){
      exit.hidden=!exit.hidden
      back.inert=find('.pk-options').inert=!exit.hidden
      if(!exit.hidden)find('.pk-exit-cancel').focus({preventScroll:true})
      else back.focus({preventScroll:true})
      return
    }
    stop()
    onSave({shots:shots.slice()})
    onExit()
  }
  back.onclick=leave
  if(online){
    find('.pk-exit-cancel').onclick=leave
    find('.pk-exit-confirm').onclick=()=>{stop();onExit()}
    root.querySelectorAll('.pk-team')[side].classList.add('pk-mine')
    for(const b of buttons)b.disabled=true
  }
  function keyboard(e){
    if(!live()||e.ctrlKey||e.altKey||e.metaKey)return
    const keys={ArrowLeft:-1,ArrowRight:1,ArrowUp:0,ArrowDown:0,Digit1:-1,Digit2:0,Digit3:1}
    if(e.code!=='Escape'&&!Object.hasOwn(keys,e.code)){
      if(online&&e.repeat&&['Enter','Space','NumpadEnter'].includes(e.code))e.preventDefault()
      return
    }
    e.preventDefault();e.stopImmediatePropagation()
    if(!e.repeat)e.code==='Escape'?leave():choose(keys[e.code])
  }
  document.addEventListener('keydown',keyboard,true)
  function board(n,showResult=false){
    const roundNo=floor(n/2)+1, start=max(0,roundNo-5)
    const completed=showResult?n+1:n
    find('.pk-tally small').textContent=(n<10?'点球':'决胜')+' · 第 '+roundNo+' 轮'
    find('.pk-tally b').textContent=results(shots.slice(0,completed)).join(' – ')
    marks.forEach((row,i)=>{
      row.innerHTML=Array.from({length:5},(_,j)=>{
        const k=2*(start+j)+i
        const status=k<completed?(shots[k]?'pk-hit':'pk-miss'):k===n?'pk-now':''
        return '<i class="'+status+'"></i>'
      }).join('')
    })
  }
  function prepare(n){
    board(n)
    const save=n%2!==side
    if(online)root.dataset.role=save?'keeper':'shooter'
    prompt.textContent=save?'你来守门，选择扑救方向':'你来主罚，选择射门方向'
    delete prompt.dataset.goal
    for(const b of buttons){b.disabled=false;b.classList.remove('pk-active')}
  }
  function choose(dir){
    if(!live()||action)return
    if(online){
      if(turn<0||locked||!exit.hidden||performance.now()>=expires)return
      buttons[dir+1].classList.add('pk-active')
      lockChoice()
      onPick(turn,dir)
      return
    }
    if(decided(shots))return
    const shooter=shots.length%2,cpu=floor(Math.random()*3)-1
    const goal=dir!==cpu
    sound('kick')
    action={shooter,shot:shooter?cpu:dir,dive:shooter?dir:cpu,goal,start:performance.now(),shown:false}
    shots.push(Number(goal))
    for(const b of buttons)b.disabled=true
    buttons[dir+1].classList.add('pk-active')
    onSave({shots:shots.slice()})
  }
  function lockChoice(){
    locked=true
    for(const b of buttons)b.disabled=true
    prompt.textContent='已选定，等待好友…'
  }
  function update(msg){
    if(!online||!live()||msg.turn<turn)return
    if(msg.turn!==turn){
      turn=msg.turn
      action=null;locked=false;lastSecond=-1
      root.dataset.turn=turn
      root.dataset.phase='pick'
      shots=msg.shots
      prepare(turn)
    }
    // Retransmitted status must never unlock a pick or replay a reveal.
    if(action)return
    if(msg.phase==='pick'){
      expires=performance.now()+msg.remaining
      clock.hidden=false
      if(!locked&&msg.locked[side])lockChoice()
    }else if(msg.phase==='reveal'){
      shots=msg.shots
      root.dataset.phase='reveal'
      clock.hidden=true
      for(const b of buttons)b.disabled=true
      const elapsed=max(0,1600-msg.remaining)
      action={...msg.result,start:performance.now()-elapsed,shown:false}
      prompt.textContent='准备主罚'
      sound('kick')
    }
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
    // Draw on the same safe-area centre as the direction controls, including
    // asymmetric notches. Clear the crossbar stroke even on a short viewport.
    const top=prompt.offsetTop+prompt.offsetHeight,low=controls.offsetTop
    const cx=controls.offsetLeft+controls.offsetWidth/2
    const gap=max(0,low-top)
    if(gap<16){goalBox=null;return}
    const w=min(controls.offsetWidth*.875,(gap-5)*(online?1.61:1.69)),h=w*.343,x=cx-w/2
    const y=top+max(5+w*6.5/600,(gap-h-w*.213)*.52),base=y+h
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
    const dx=cx+dive*w*.305*reach
    const dy=base-h*(.35+(dive ? .27 : .17)*sin(PI*jump*.68)*(1-land)-land*.05)
    const keeper=1-(a?.shooter??shots.length%2)
    shadow(dx,base,w*.114)
    ctx.save();ctx.translate(dx,dy);ctx.rotate(dive*reach*(.86+.29*land))
    drawPlayer(ctx,keeper,0,h*.36,h*.72,{index:avatars[keeper],time:now/1000,air:jump>0&&land<.8,vy:-480+740*jump})
    ctx.restore()
    const p=1-(1-flight)**1.45
    const bx=cx+dir*w*.336*p*(1-(goal?0:.54)*land)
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
    if(online&&!action&&turn>=0){
      const secs=max(0,Math.ceil((expires-now)/1000))
      if(secs!==lastSecond){
        lastSecond=secs
        clock.querySelector('b').textContent=secs+' s'
        clock.classList.toggle('urgent',secs<=3)
      }
    }
    if(action&&age>.47&&!action.shown){
      const {shooter,goal}=action
      action.shown=true
      sound(goal?'goal':'hit')
      const attacking=shooter===side
      prompt.textContent=attacking?(goal?'进球！':'被扑出了'):(goal?'对手进球了':'扑出来了！')
      prompt.dataset.goal=String(attacking===!!goal)
      board(shots.length-1,true)
    }
    if(!online&&action&&age>1.22){
      action=null
      if(!decided(shots))prepare(shots.length)
    }
    if(!online&&!action&&decided(shots)){
      stop();onFinish(results(shots));return
    }
    paint(now,age)
    frame=requestAnimationFrame(step)
  }
  if(!online)prepare(shots.length)
  frame=requestAnimationFrame(step)
  return {update,stop}
}
