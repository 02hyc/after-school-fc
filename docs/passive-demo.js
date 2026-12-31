import {Match} from './match.js?v=1.14.0'
import {drawPlayer} from './sprites.js?v=bands42'
import {ballArt} from './art.js'
import {effect, pickup, breakIce} from './effects.js?v=1.14.0'
import {kickReach, pickupRadius, talents} from './talents.js?v=1.14.0'
import {itemProfile, itemStats} from './items.js'

// Both lanes use the same player art and club. Only the lower lane has the
// passive. Sample isolated actions once so scrubbing never advances a match.
const club={pace:80,shot:80,air:80,defense:80,overall:80,style:'control'}
const hz=180, ground=94
const clamp=n=>Math.max(0,Math.min(1,n))
const round=n=>Math.round(n*1000)/1000
const ball=ballArt()
const ink=['#45617a','#116753']
function fixture(id,on){
  const game=new Match(1,undefined,true,[club,club])
  if(on)game.setRoster([id,0],id===9?'rain':'clear')
  game.players[0].x=108
  game.nextPickup=10
  game.score=[0,1]
  return game
}
function sample(limit,step){
  const frames=Array.from({length:Math.ceil(limit*hz)+1},(_,k)=>step(k))
  return s=>frames[Math.round(clamp(s/limit)*(frames.length-1))]
}
function line(c,x,y,x2,y2,color,w=2){
  c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
function text(c,str,x,y,size,color,width=148){
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
  c.font='700 '+size+'px system-ui,"PingFang SC","Microsoft YaHei",sans-serif'
  c.fillText(str,x,y,width)
}
function orb(c,x,y,angle=0,r=14){
  c.save();c.translate(x,y);c.rotate(angle);c.drawImage(ball,-r,-r,2*r,2*r);c.restore()
}
function actor(c,id,x,t,{y=ground,run=0,vy=0,kick=0,size=79,power=null,mood='idle'}={}){
  c.beginPath();c.ellipse(x,ground+2,size/3,5,0,0,2*Math.PI)
  c.fillStyle='#22354d28';c.fill()
  drawPlayer(c,0,x,y,size,{index:id,time:t,air:y<ground-.1,vy,run,kick,mood})
  if(power){
    c.save();c.translate(x,y);c.scale(size/92,size/92)
    effect(c,{x:0,y:0,power,vx:run},0,t)
    c.restore()
  }
}
function lane(c,on,value,unit){
  const tone=ink[+on]
  c.fillStyle=on?'#dceee8':'#e6edf1'
  c.fillRect(0,0,680,115)
  c.fillStyle=on?'#c9e4d8':'#d4e2ea'
  c.fillRect(0,ground,680,21)
  line(c,0,ground,680,ground,'#ffffffde')
  for(let x=130;x<525;x+=34)line(c,x,ground,x,ground+7,'#ffffffb8')
  text(c,on?'被动':'常规',53,56,26,tone)
  line(c,103,23,103,87,'#24384f28')
  text(c,value,598,42,29,tone)
  text(c,unit,598,77,21,'#45576a')
}

const tracks={
  0:['急停制动','同速冲线后松开方向，制动力提高 65%，刹得更近。'],
  2:['逆境追分','比分落后时，雪菜的跑速提高 10%，后退再提速 24%。'],
  4:['后撤反击','按住后退，冈部的后退跑速提高 24%。'],
  7:['空中变向','跃起后反向跑，空中变向加快 55%，跑速提高 15%。'],
  9:['雨中快攻','雨中跑速提高 22%，急停制动力提高 45%。'],
  11:['起步抢位','起步加速度提高 45%，放慢镜头比较最初 0.1 秒。'],
  12:['灵巧折返','起步和制动都提高 32%，看她何时先折返。'],
  15:['己方半场','在己方半场，跑速提高 16%，起步加速度提高 36%。'],
  16:['高速压迫','向前跑速提高 6%，起步加速度提高 36%。'],
  20:['追球加速','球在前方超过 90 时，向前追球跑速提高 20%，起步加速度提高 30%。'],
  23:['快速后撤','按住后退，实玖瑠的加速度提高 50%，跑速提高 12%。'],
  24:['越线加速','越过中线后，栞那的前进跑速提高 15%。'],
  26:['急停','跑到虚线时松开方向键，七海的制动力提高 85%。'],
  28:['瞬间折返','冲刺中按反方向，制动力提高 90%，更早折返。'],
  30:['前进起步','地面前进加速度提高 50%，慢放起步的前 0.1 秒。'],
  31:['落后追分','落后一球时，灯的跑速提高 19%。'],
  32:['前场提速','越过中线后前进，加速度提高 55%，跑速提高 12%。'],
  33:['空中折返','起跳后按反方向，空中变向加快 75%。'],
  34:['快速回防','按住后退，素世的后退跑速提高 18%。'],
  36:['急停落位','跑到虚线后松开方向，祥子的制动力提高 72%。'],
  38:['向前起步','地面前进加速度提高 43%，对照起步的前 0.1 秒。'],
  39:['后场推进','在己方半场，跑速提高 14%，起步加速度提高 28%。']
}

function race(id,m){
  const p=m.players[0],back=[4,23,34].includes(id),turn=id===12||id===28,brake=[0,26,36].includes(id)
  const air=id===7||id===33,start=[11,30,38].includes(id),cross=id===24||id===32
  const limit=start ? .1 : turn ? .34 : brake ? .14 : air ? .55 : .95
  const origin=back?780:cross?384:108
  let reverseMs
  p.x=origin
  const chase=id===20
  if(chase)Object.assign(m.ball,{x:552,y:426,vx:0,vy:0})
  if(brake||air)p.vx=292*p.attributes.speed
  if(air)p.jumpBuffer=.14
  const path=sample(limit,k=>{
    const reversing=(turn&&k/hz>=.15)||(air&&k/hz>=.1)||back
    const dir=brake?0:reversing?-1:1
    if(k)m.move(0,dir,false)
    if((turn||air)&&!reverseMs&&p.vx<0)reverseMs=Math.round(1000*((k+1)/hz-(air?.1:.15)))
    return {x:p.x-origin,v:p.vx,y:p.y,vy:p.vy}
  })
  const final=path(limit)
  const timedTurn=turn||id===33
  const value=timedTurn?reverseMs+' ms':brake||start?Math.abs(final.x).toFixed(1):Math.round(Math.abs(final.v))
  const unit=timedTurn?'折返用时':brake?'滑行距离':start?'起步距离':back?'后退跑速':air?'空中跑速':'跑速'
  return (c,t,on,reduced)=>{
    lane(c,on,String(value),unit)
    const f=clamp((t-(brake ? .85 : .35))/(brake?1.55:2.5))
    const frame=path(limit*f)
    // Leave space for a full running pose between the turn and the result.
    const base=brake?236:turn?233:air?315:back?481:155
    const x=brake?base+Math.min(0,t-.85)*110+frame.x*14:
      start?169+frame.x*13:turn?base+frame.x*5:air?base+frame.x*1.32:back?base+frame.x*.88:base+frame.x*(chase ? .75 : .88)
    if(id===9){
      for(let i=0;i<21;i++){
        const dx=139+(73*i)%366,dy=(i*39+(reduced?0:t*115))%96
        line(c,dx,dy,dx-6,dy+11,'#628fac81')
      }
    }
    line(c,base,ground+7,x,ground+7,ink[+on],5)
    if(chase)orb(c,base+(m.ball.x-origin)*.75,80)
    if(cross){
      const halfway=base+(480-origin)*.88
      c.setLineDash([5,5]);line(c,halfway,26,halfway,106,'#718a9c',2);c.setLineDash([])
      text(c,'中线',halfway,15,18,'#45576a')
    }
    if(brake||turn||start){
      c.setLineDash([5,5]);line(c,base,12,base,ground+11,'#8ca5b7',3);c.setLineDash([])
    }
    actor(c,id,x,t,{run:brake&&f===0?1:f===1&&!air?0:frame.v/292,
      y:ground-(445-frame.y)*.42,vy:frame.vy,size:air?58:78})
  }
}

function leap(id,m){
  const p=m.players[0],recover=id!==14
  p.jumpBuffer=.14
  let apex=0,rest=0
  const path=sample(1.27,k=>{
    if(k)m.move(0,1,false)
    apex=Math.max(apex,445-p.y)
    if(!rest&&p.recovery)rest=p.recovery
    if(recover&&rest&&!p.recovery&&p.y===445)p.jumpBuffer=.14
    return {x:p.x-108,y:p.y,vy:p.vy,wait:p.recovery}
  })
  return (c,t,on)=>{
    const s=clamp((t-.24)/3.27)*(recover?1.27:.8),f=path(s)
    lane(c,on,recover?Math.round(rest*1000)+' ms':apex.toFixed(1),recover?'落地恢复':'腾空高度')
    const x=161+f.x*(recover?.88:1.34)
    if(recover&&f.wait){
      line(c,x-35,ground+7,x+35,ground+7,'#ffffff',6)
      line(c,x-35,ground+7,x-35+70*f.wait/rest,ground+7,'#b95741',6)
    }
    if(!recover){
      c.setLineDash([6,6]);line(c,150,ground-apex*.55,500,ground-apex*.55,ink[+on]+'aa');c.setLineDash([])
    }
    actor(c,id,x,t,{y:ground-(445-f.y)*.55,vy:f.vy,size:50})
  }
}

// Give both players one ball at the same instant and hold shoot. The
// second feed is at exactly the same distance from each player's boot.
function repeatKick(id,m){
  const p=m.players[0],events=[]
  const path=sample(.88,k=>{
    if(k){
      Object.assign(m.ball,{x:p.x+52,y:p.y-22,vx:0,vy:0})
      m.move(0,0,true)
      if(m.shot(0))events.push(k/hz)
    }
    return p.kick
  })
  const interval=events[1]-events[0]
  return (c,t,on)=>{
    const s=.88*clamp((t-.28)/3.12)
    lane(c,on,Math.round(interval*1000)+' ms','出脚间隔')
    actor(c,id,168,t,{kick:path(s)})
    if(!s)orb(c,218,77)
    for(const time of events){
      const f=(s-time)/.2
      if(f>=0&&f<=1)orb(c,217+270*f,77-49*f+16*f*f,12*f)
    }
    for(let k=0;k<5;k++){
      const x=249+54*k
      line(c,x,103,x+43,103,events[k]<=s?ink[+on]:'#ffffffa3',6)
    }
  }
}

// Place the ball just outside the ordinary boot range. Keep the skill on
// cooldown to isolate the passive's extra reach from its shot modifiers.
function reachDrill(id,m){
  const p=m.players[0],b=m.ball,forward=id===18||id===22
  const aerial=id===27||id===41,incoming=id===29||id===37
  if(aerial)Object.assign(p,{y:399,vy:-115})
  const offset=forward||aerial||incoming?76:72,limit=forward||aerial||incoming ? .125 : .175
  const origin=p.x,scale=1.72,xOf=x=>165+(x-origin)*scale
  Object.assign(b,{x:origin+offset,y:p.y-20,vx:incoming?-148:0,vy:0,angle:0,spin:0})
  const range=kickReach(m,0,forward?1:0,aerial)
  m.formState.players[0].cooldown=1
  const path=sample(limit,k=>{
    if(k)m.step(1/hz,{kick:k===1,right:forward&&k===1},{})
    return {x:p.x,y:p.y,vy:p.vy,kick:p.kick,bx:b.x,by:b.y,angle:b.angle}
  })
  return (c,t,on)=>{
    lane(c,on,range,'触球距离')
    const f=path(limit*clamp((t-.75)/2.1)),start=xOf(f.x),end=start+range*scale
    c.setLineDash([4,4])
    line(c,xOf(origin+offset),42,xOf(origin+offset),106,'#718a9c',2)
    c.setLineDash([])
    line(c,start,101,end,101,ink[+on],5)
    line(c,end,94,end,108,ink[+on],3)
    const lift=aerial ? .46 : .8
    actor(c,id,start,t,{kick:f.kick,size:aerial?60:79,y:ground-(445-f.y)*lift,vy:f.vy})
    orb(c,xOf(f.bx),80-(426-f.by)*lift,f.angle)
  }
}

function landing(m){
  const b=m.ball
  Object.assign(b,{x:433,y:299,vx:-290,vy:-130,angle:0,spin:0})
  const hint=m.landingHint()
  const path=sample(.62,()=>{
    const point={x:b.x,y:b.y}
    m.advanceBall(false)
    return point
  })
  return (c,t,on)=>{
    const s=clamp((t-.3)/2.8)*.62,f=path(s)
    lane(c,on,on?'已标出':'无提示','预计落点')
    actor(c,3,161,t)
    if(hint!==null){
      c.setLineDash([5,5]);line(c,hint,35,hint,93,'#12766d');c.setLineDash([])
      c.beginPath();c.ellipse(hint,94,25,6,0,0,2*Math.PI)
      c.fillStyle='#ffe8a2';c.fill();c.strokeStyle=ink[1];c.stroke()
    }
    orb(c,f.x,79-(426-f.y)*.395,-s*9)
  }
}

function heading(m){
  const p=m.players[0],b=m.ball
  Object.assign(p,{x:186,y:396,vy:-284})
  Object.assign(b,{x:p.x+32,y:p.y-91,vx:-280,vy:150,angle:0,spin:0})
  m.collide(0,p.x,p.y-59,31,true)
  const speed=Math.round(b.vx)
  const path=sample(.49,()=>{
    const f={x:b.x,y:b.y,h:p.y,vy:p.vy}
    m.gravity(p);m.advanceBall(false)
    return f
  })
  return (c,t,on)=>{
    lane(c,on,speed,'顶出球速')
    const s=.49*clamp((t-.61)/2.54),f=path(s),lead=clamp((.61-t)/.61)
    actor(c,10,174,t,{y:ground-(445-f.h)*.35+17*lead,vy:f.vy,size:62})
    orb(c,211+(f.x-218)*.65+lead*87,80-(426-f.y)*.29-lead*14,s*14)
  }
}

function magnet(id,m){
  const radius=pickupRadius(m,0)
  const scale=.71,icon={type:'speed',x:356,y:51,life:4}
  const dy=(id===6?52:45)*scale,r=radius*scale
  return (c,t,on)=>{
    lane(c,on,String(radius),'拾取半径')
    const x=206+278*clamp((t-.27)/2.32)
    const won=r>=dy&&x>=icon.x-Math.sqrt(r*r-dy*dy)
    c.save()
    c.beginPath();c.rect(113,0,400,111);c.clip()
    c.beginPath();c.arc(icon.x,icon.y,r,0,Math.PI*2)
    c.fillStyle=ink[+on]+'18';c.fill()
    c.setLineDash([5,5]);c.strokeStyle=ink[+on];c.lineWidth=2;c.stroke()
    c.setLineDash([])
    if(won)text(c,'已拾取',icon.x,icon.y,22,ink[1])
    else {
      c.translate(icon.x,icon.y);c.scale(scale,scale)
      pickup(c,{...icon,x:0,y:0},t)
    }
    c.restore()
    actor(c,id,159,t,{kick:t<.45 ? .94 : 0,power:won?{type:'speed',life:3}:null})
    orb(c,x,icon.y+dy,x/13,12)
  }
}

function timed(id,m,kind,defense){
  const profile=itemProfile(kind,m.players[0].hero,defense,false)
  const duration=profile.seconds
  const freeze=kind==='freeze'
  const total=profile.hostile?profile.base:itemProfile(kind,'mitsuha').seconds
  return (c,t,on,reduced)=>{
    const life=Math.max(0,duration-t),active=life>0
    const progress=freeze?clamp((t-duration)/3.15):kind==='slow'?
      (Math.min(t,duration)*itemStats.slow+Math.max(0,t-duration))/4:0
    const x=162+progress*295
    const label=active?'剩 '+(Math.ceil(life*10)/10).toFixed(1)+' 秒':freeze?'已解冻':kind==='slow'?'已恢复':'已结束'
    lane(c,on,round(duration)+' 秒',label)
    if(!reduced&&freeze&&t>=duration&&t<duration+.36)breakIce(c,162,ground,t-duration,false)
    if(!profile.hostile)pickup(c,{type:kind,x:359,y:48,life:4},t)
    actor(c,id,profile.hostile?x:210,t,{run:freeze&&active?0:1,
      power:active?{type:kind,life}:null})
    line(c,137,105,506,105,'#ffffff',7)
    line(c,137,105,137+369*life/total,105,ink[+on],7)
  }
}

export function passiveClip(id,option=0){
  let [title,caption]=tracks[id]||[]
  let duration=3.65,options
  let scene=m=>race(id,m)
  switch(id){
    case 1:case 17:case 35:
      title='连续出脚';caption=talents[id].passive+'。'
      scene=m=>repeatKick(id,m);duration=3.85
      break
    case 3:
      title='落点预判';caption='红莉栖能提前看见预计落点，下落球触距额外增加 10。'
      scene=landing
      break
    case 5:case 14:case 19:case 25:case 40:
      title=id===14?'腾空高度':'落地恢复'
      caption=id===14?'同时起跳，爱德华能触到更高的球。':'持续尝试起跳，'+talents[id].passive+'。'
      scene=m=>leap(id,m);duration=4
      break
    case 6:
      title='远距拾取';caption='球从道具旁经过，拾取范围由 41 扩大到 70。'
      scene=m=>magnet(id,m)
      break
    case 8:
      title='异常抗性';options=['冰封','减速','叠加沉着']
      caption=option===2?'再叠加防守专长，冰封共缩短 73%。':'礼弥的冰封与减速时间缩短 55%，可更早行动。'
      scene=m=>timed(id,m,option===1?'slow':'freeze',option===2&&!!m.roster)
      duration=option===1?4.6:3.45
      break
    case 10:
      title='强力头球';caption='同样的高球，冥夜头球发力提高 42%，凌空触距增加 8。'
      scene=heading
      break
    case 13:
      title='道具强化';options=['疾速','强射','拾取']
      caption=option===2?'三叶能拾取距离球心 53 以内的道具。':'拾取相同道具，三叶的加成会多持续 2 秒。'
      scene=m=>option===2?magnet(id,m):timed(id,m,option===1?'strike':'speed',false)
      duration=option===2?3.65:6
      break
    case 18:case 21:case 22:case 27:case 29:case 37:case 41:
      title=id===27||id===41?'空中截球':id===29||id===37?'迎球拦截':id===18?'地面拦截':'远距起脚'
      caption=talents[id].passive+'。'
      scene=m=>reachDrill(id,m)
      break
  }
  const rows=[scene(fixture(id,false)),scene(fixture(id,true))]
  return {title,caption,duration,options,draw(c,t,reduced){
    for(let i=0;i<2;i++){
      c.save();c.translate(0,i*121);c.beginPath();c.rect(0,0,680,115);c.clip()
      rows[i](c,t,!!i,reduced)
      c.restore()
    }
  }}
}
