import {iconSVG,effect,breakIce} from './effects.js?v=items'
import {drawPlayer} from './sprites.js?v=spirits31'
import {ballArt} from './art.js'
import {itemProfile,itemRadius,itemStats} from './items.js'

const items={
  freeze:['冰封','对手无法移动、跳跃或射门','#246891'],
  slow:['减速','对手跑速降至 '+Math.round(itemStats.slow*100)+'%','#744d86'],
  speed:['疾速','自己跑速升至 '+Math.round(itemStats.speed*100)+'%','#1a725d'],
  strike:['强射','自己直射的水平初速 +'+Math.round((itemStats.strike-1)*100)+'%（受球速上限限制）','#aa4e21']
}
export function itemDemoMarkup(){
  const tabs=Object.entries(items).map(([kind,[label]])=>
    `<button data-item="${kind}">${iconSVG(kind)}${label}</button>`).join('')
  return `<div class="itemDemo">
    <div class="itemTabs" role="group" aria-label="选择道具">${tabs}</div>
    <div class="itemCaption" aria-live="polite"></div>
    <div class="itemCompare">
      <div class="itemLane"><b>无道具</b><span></span></div>
      <canvas role="img" aria-label="雪乃演示，上排无道具，下排使用所选道具"></canvas>
      <div class="itemLane boosted"><b></b><span></span></div>
    </div>
    <div class="itemControls">
      <span class="itemTime"></span><div class="itemMeter"><i></i></div>
      <button class="itemPlay">重播演示</button>
    </div>
    <div class="itemRules">用球击中道具，最后触球方发动。拾取半径 ${itemRadius.standard}。只留最新效果，进球清空。</div>
  </div>`
}

// The two lanes share a clock, a starting line and a distance scale.
// The shot preview compares horizontal launch speeds over the same interval.
function field(c,w,h){
  c.fillStyle='#a4c6af';c.fillRect(0,0,w,h)
  c.fillStyle='#94bba4'
  for(let i=0;i<10;i+=2)c.fillRect(i*w/10,0,w/10,h)
  c.strokeStyle='#fffef2b3';c.lineWidth=1.5
  c.beginPath();c.moveTo(w/2,0);c.lineTo(w/2,h)
  c.moveTo(0,h/2);c.lineTo(w,h/2);c.stroke()
  c.beginPath();c.arc(w/2,h/2,h*.22,0,2*Math.PI);c.stroke()
  c.fillStyle='#fffef2';c.beginPath();c.arc(w/2,h/2,2.5,0,2*Math.PI);c.fill()
  for(const y of [h*.25,h*.75]){
    c.strokeRect(w-h*.22,y-h*.15,h*.25,h*.30)
    c.fillStyle='#ffffff50';c.fillRect(w-h*.065,y-h*.09,h*.065,h*.18)
    c.strokeRect(w-h*.065,y-h*.09,h*.08,h*.18)
  }
}
function lane(c,w,h,y,elapsed,ratio,duration,kind,ball){
  const k=h/236, kick=kind==='strike'
  const active=elapsed<duration
  const motion=Math.min(elapsed,duration)*ratio+Math.max(0,elapsed-duration)
  const distance=motion*(w-175*k)/((duration+.6)*Math.max(1,itemStats[kind]??1))
  const frozen=active&&ratio===0
  const x=58*k+(kick?0:distance)
  const run=kick||frozen||elapsed>=duration+.6?0:1
  c.save();c.translate(x,y);c.scale(k,k)
  c.fillStyle='#143b4355';c.beginPath();c.ellipse(0,-1,35,5,0,0,Math.PI*2);c.fill()
  // Same sprite in each lane. Only the ordinary pickup changes the movement.
  drawPlayer(c,0,0,0,99,{
    index:0,time:motion,run,mood:'intro',kick:kick?Math.max(0,1-elapsed/.28):0
  })
  if(active&&ratio!==1)effect(c,{x:0,y:0,vx:1,power:{type:kind,life:duration-elapsed}},0,elapsed)
  if(ratio===0&&!active&&elapsed-duration<.36)breakIce(c,0,0,elapsed-duration,false)
  c.restore()
  const bx=116*k+distance
  const lift=kick?Math.sin(Math.PI*elapsed/(duration+.6))*22:Math.abs(Math.sin(motion*12))*4
  c.fillStyle='#143b434f';c.beginPath();c.ellipse(bx,y,21*k,4*k,0,0,Math.PI*2);c.fill()
  c.save();c.translate(bx,y-(22+lift)*k)
  if(kick&&ratio>1&&active){
    const tail=Math.min(distance,90*k)
    if(tail>0){
      const g=c.createLinearGradient(-tail,0,0,0)
      g.addColorStop(0,'#ffe49100');g.addColorStop(1,'#ffe491')
      c.fillStyle=g;c.fillRect(-tail,-8*k,tail,16*k)
    }
  }
  c.rotate(distance/(22*k))
  c.drawImage(ball,-22*k,-22*k,44*k,44*k)
  c.restore()
}
export function mountItemDemo(root,tap){
  const demo=root.querySelector('.itemDemo'),canvas=demo.querySelector('canvas')
  const c=canvas.getContext('2d'),ball=ballArt()
  const play=demo.querySelector('.itemPlay'),bar=demo.querySelector('.itemMeter i')
  const timer=demo.querySelector('.itemTime'),tabs=demo.querySelectorAll('[data-item]')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let kind,duration,ratio,frame,start,elapsed
  function paint(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    if(canvas.width!==w*2||canvas.height!==h*2){canvas.width=w*2;canvas.height=h*2}
    c.setTransform(2,0,0,2,0,0)
    field(c,w,h)
    lane(c,w,h,h*.47,elapsed,1,duration,kind,ball)
    lane(c,w,h,h*.97,elapsed,ratio,duration,kind,ball)
    const life=Math.max(0,duration-elapsed)
    bar.style.transform='scaleX('+(life/duration)+')'
    const label=life>0?'剩余 '+(Math.ceil(life*10)/10).toFixed(1)+' 秒':kind==='freeze'?'已解冻':'效果结束'
    if(timer.textContent!==label)timer.textContent=label
  }
  function animate(now){
    if(!demo.isConnected)return
    elapsed=Math.max(0,Math.min(duration+.6,(now-start)/1000))
    paint()
    if(elapsed<duration+.6)frame=requestAnimationFrame(animate)
  }
  function show(next,run){
    cancelAnimationFrame(frame)
    kind=next
    const [name,desc,color]=items[kind]
    duration=itemProfile(kind,null).seconds
    ratio=kind==='freeze'?0:itemStats[kind]
    const stat=kind==='strike'?'球速':'跑速'
    demo.style.setProperty('--tone',color)
    for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.item===kind))
    demo.querySelector('.itemCaption').textContent=desc+'　·　'+duration+' 秒'
    demo.querySelector('.itemLane span').textContent=stat+' 100%'
    demo.querySelector('.boosted b').textContent=name
    demo.querySelector('.boosted span').textContent=stat+' '+Math.round(ratio*100)+'%'
    play.textContent=run?'重播演示':'播放演示'
    if(run){start=performance.now();animate(start)}
    else{elapsed=duration*.5;paint()}
  }
  for(const btn of tabs)btn.onclick=()=>{tap();show(btn.dataset.item,!reduced)}
  play.onclick=()=>{tap();show(kind,true)}
  show('freeze',!reduced)
  const observer=new ResizeObserver(paint)
  observer.observe(canvas)
  return ()=>{cancelAnimationFrame(frame);observer.disconnect()}
}
