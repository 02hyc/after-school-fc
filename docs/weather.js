// Atmosphere is scenery only. Every position is a function of time, so switching
// fields or dropping a frame never creates a burst of new particles.
const {PI,sin,cos,abs,min,max,floor}=Math
const turn=2*PI
const phase=x=>x-floor(x)
const seeds=Array.from({length:170},(_,i)=>{
  const n=i+1
  return {
    x:phase(n*.754877666+.045*sin(n*32.8)), y:phase(n*.569840291+.06*cos(n*71.6)),
    size:phase(n*.417637), angle:turn*phase(n*.316795+.23*sin(n*35.91))
  }
})

function haze(c,x,y,w,h,color){
  c.save()
  c.translate(x,y)
  c.scale(w,h)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,color)
  g.addColorStop(1,'rgba(255,255,255,0)')
  c.fillStyle=g
  c.fillRect(-1,-1,2,2)
  c.restore()
}

// A narrow tapered ribbon describes each gust. Its paper-thin second edge
// peels away near the leading tip, like a hand-drawn animation smear.
function gust(c,x,y,w,h,alpha){
  c.save()
  c.translate(x,y)
  c.scale(w,h)
  c.fillStyle='#fffff5'
  c.globalAlpha=alpha
  c.beginPath()
  c.moveTo(-.5,0)
  c.bezierCurveTo(-.09,.16,.14,-1.13,.50,-.52)
  c.bezierCurveTo(.13,-.96,-.06,.34,-.5,0)
  c.fill()
  c.globalAlpha=alpha*.82
  c.beginPath()
  c.moveTo(-.19,.21)
  c.quadraticCurveTo(-.05,.22,.18,-.25)
  c.quadraticCurveTo(-.05,.34,-.19,.21)
  c.fill()
  c.restore()
}

function breeze(c,w,base,t,u,petals,maple=false){
  for(let i=0;i<3;i++){
    const p=phase(t/(6.5+i)+i*.35+.08)
    gust(c,w*(1.6*p-.3),base*(.36+i*.185+.044*sin(6*p+i)),
      min(w*.42,(228+42*i)*u),(18+7*i)*u,.44*sin(PI*p)**2)
  }
  const count=petals?21:maple?12:5
  for(let i=0;i<count;i++){
    const s=seeds[i]
    const a=t*(.77+s.size*.49)+s.angle
    const px=phase(s.x+t*(.056+s.size*.033))
    const py=phase(s.y+t*(.046+.027*s.size))
    const x=px*(w+48)-24+u*14*sin(a)
    const y=base*(.09+.98*py)+u*13*cos(1.6*a)
    const r=(petals?6.2:7)*(.68+s.size)*u
    c.save()
    c.translate(x,y)
    c.rotate(.35+.98*sin(a)+a*.48)
    c.scale(r,r*(.32+.68*abs(cos(a*1.72))))
    c.globalAlpha=(.54+.38*s.size)*min(1,py*7,(1-py)*7)
    c.beginPath()
    c.moveTo(-1,0)
    if(petals){
      c.bezierCurveTo(-.4,-.73,.54,-.82,1,-.2)
      c.lineTo(.71,-.03)
      c.lineTo(1,.15)
      c.bezierCurveTo(.38,.77,-.4,.68,-1,0)
      c.fillStyle=i%3===0?'#ffb9cb':'#ffe2e8'
      c.strokeStyle='#c470867a'
    }else if(maple){
      c.lineTo(-.45,-.25);c.lineTo(-.72,-.85);c.lineTo(-.16,-.54)
      c.lineTo(.23,-.97);c.lineTo(.32,-.35);c.lineTo(1,0)
      c.lineTo(.32,.35);c.lineTo(.23,.97);c.lineTo(-.16,.54)
      c.lineTo(-.72,.85);c.lineTo(-.45,.25);c.closePath()
      c.fillStyle=i%3===0?'#be5239':i%3===1?'#d68c4b':'#9e422e'
      c.strokeStyle='#71382e70'
    }else{
      c.bezierCurveTo(-.52,-.72,.38,-.6,1,0)
      c.bezierCurveTo(.4,.53,-.6,.65,-1,0)
      c.fillStyle=i%2?'#a0b76e':'#719464'
      c.strokeStyle='#355d477d'
    }
    c.lineWidth=.12
    c.fill()
    c.stroke()
    c.beginPath()
    c.moveTo(-.93,0)
    c.quadraticCurveTo(-.25,-.09,petals ? .19 : .81,0)
    c.strokeStyle=petals?'#ee9aa8':maple?'#ffca89':'#d8dfaa'
    c.stroke()
    c.restore()
  }
}

function rain(c,w,h,base,t,u){
  c.fillStyle='rgba(41,70,107,.155)'
  c.fillRect(0,0,w,h)
  c.strokeStyle='#ecfaff'
  const slope=.22+.04*sin(t*.63)
  // Three stroke batches, one per depth plane, with a shared prevailing wind.
  for(let layer=0;layer<3;layer++){
    c.globalAlpha=.24+.092*layer
    c.lineWidth=max(.75,(.86+.25*layer)*u)
    c.beginPath()
    const count=50-layer*10
    for(let i=0;i<count;i++){
      const s=seeds[layer*50+i]
      const speed=(.82+layer*.36)*(.84+s.size*.35)
      const y=(h+68)*phase(s.y+t*speed)-34
      const x=(w+24)*phase(s.x-y*slope/(w+24)+.014*sin(t*.62+s.angle))-12
      const len=u*(10+5*layer)*(s.size*.58+.82)
      c.moveTo(x,y)
      c.lineTo(x-slope*len,y+len)
    }
    c.stroke()
  }
  // Short-lived rings spread out only on the grass, below the far touchline.
  for(let i=0;i<13;i++){
    const s=seeds[156+i]
    const k=t*(1.05+s.size*.68)+s.y
    const f=phase(k)
    const x=w*phase(s.x+floor(k)*.382)
    const y=base*.894+(h-base*.894)*phase(s.y+floor(k)*.618)
    const r=u*(3+f*(9+6*s.size))
    c.globalAlpha=.63*(1-f)
    c.lineWidth=max(.8,u*1.15)
    c.beginPath()
    c.ellipse(x,y,r,r*.20,0,.19,turn-.33)
    if(f<.26){
      c.moveTo(x-1,y)
      c.lineTo(x-r*.68,y-r*.8)
      c.moveTo(x+1,y)
      c.lineTo(x+r*.55,y-r*.52)
    }
    c.stroke()
  }
}

function snow(c,w,h,t,u){
  c.fillStyle='rgba(201,224,243,.14)'
  c.fillRect(0,0,w,h)
  c.fillStyle='#fffefa'
  for(let layer=0;layer<3;layer++){
    const n=35-layer*10
    c.globalAlpha=.48+layer*.19
    c.beginPath()
    for(let i=0;i<n;i++){
      const s=seeds[layer*40+i]
      const a=t*(.56+.33*s.size)+s.angle
      const x=(w+55)*phase(s.x+t*(.016+.009*layer))-27+u*11*sin(a)
      const y=(h+26)*phase(s.y+t*(.053+.028*layer+.029*s.size))-13
      const r=(1+.71*layer)*u*(.64+.64*s.size)
      c.moveTo(x+r,y)
      c.arc(x,y,r,0,turn)
    }
    c.fill()
  }
  // Just a handful of closer flakes resolve into six-armed crystals.
  c.strokeStyle='#fffefa'
  c.lineWidth=max(.9,1.18*u)
  c.globalAlpha=.79
  c.beginPath()
  for(let i=0;i<6;i++){
    const s=seeds[112+i],a=s.angle+t*.52
    const x=(w+76)*phase(s.x+t*.041)-38+u*19*cos(a*2)
    const y=(h+36)*phase(s.y+t*(.11+.04*s.size))-18
    const r=u*(5+3*s.size)
    for(let arm=0;arm<6;arm++){
      const b=arm*PI/3+a,dx=r*cos(b),dy=r*sin(b)
      c.moveTo(x,y);c.lineTo(x+dx,y+dy)
      c.moveTo(x+.74*dx-.22*dy,y+.74*dy+.22*dx)
      c.lineTo(x+.54*dx,y+.54*dy)
      c.lineTo(x+.74*dx+.22*dy,y+.74*dy-.22*dx)
    }
  }
  c.stroke()
}

function fog(c,w,base,t){
  const g=c.createLinearGradient(0,0,0,base)
  g.addColorStop(0,'rgba(225,235,244,.05)')
  g.addColorStop(.50,'rgba(239,246,250,.22)')
  g.addColorStop(.77,'rgba(228,242,244,.32)')
  g.addColorStop(1,'rgba(227,243,246,0)')
  c.fillStyle=g
  c.fillRect(0,0,w,base)
  for(let i=0;i<7;i++){
    const s=seeds[i],a=s.angle+t*.21
    const x=w*(phase(s.x+t*(.013+.01*s.size))*2.1-.55)
    const y=base*(.45+.39*s.y+.023*sin(a))
    const width=w*(.33+.21*s.size)
    const thickness=base*(.041+.061*s.y)
    haze(c,x,y,width,thickness,'rgba(248,250,248,.42)')
    haze(c,x-width*.23,y-thickness*.55,width*.78,thickness*.38,'rgba(235,246,250,.28)')
  }
}

function butterflies(c,w,base,t,u,cafe){
  for(let i=0;i<6;i++){
    const s=seeds[14+i],a=t*(.49+.31*s.size)+s.angle
    const anchor=cafe ? (i<3 ? .18+i*.104 : .51+(i-3)*.16) : .11+s.x*.78
    const x=w*(anchor+.076*sin(a)+.024*cos(2.3*a))
    const y=base*(.36+.39*s.y+.060*cos(a*1.37)+.016*sin(a*5))
    const r=u*(6.7+6*s.size)
    const light=3.1*r
    haze(c,x,y,light,light,'rgba(255,234,158,.52)')
    c.save()
    c.translate(x,y)
    c.rotate(sin(a)*.65)
    c.scale(r,r)
    const spread=.25+.75*abs(sin(t*(8+s.size*3)+s.angle))
    for(let side=-1;side<=1;side+=2){
      c.save()
      c.scale(side*spread,1)
      c.beginPath()
      c.moveTo(0,.08)
      c.bezierCurveTo(.19,-.69,1.35,-1.35,1.05,-.41)
      c.quadraticCurveTo(.90,-.07,.54,.06)
      c.bezierCurveTo(1.18,.21,.58,1.06,0,.12)
      c.fillStyle=side===1?'#fffadc':'#ffdf99'
      c.fill()
      c.strokeStyle='#af712b99'
      c.lineWidth=.067
      c.stroke()
      c.restore()
    }
    c.fillStyle='#b57338'
    c.beginPath()
    c.ellipse(0,0,.073,.38,0,0,turn)
    c.fill()
    c.restore()
  }
}

function stars(c,w,base,t,u,still){
  const g=c.createLinearGradient(0,0,0,base*.87)
  g.addColorStop(0,'rgba(28,38,89,.38)')
  g.addColorStop(.62,'rgba(42,47,88,.13)')
  g.addColorStop(1,'rgba(45,49,76,0)')
  c.fillStyle=g
  c.fillRect(0,0,w,base*.87)
  c.fillStyle='#fffbea'
  for(let i=0;i<34;i++){
    const s=seeds[30+i]
    const x=s.x*w, y=base*(.024+.355*s.y*s.y)
    const pulse=.5+.5*sin(s.angle+t*(.8+s.size))
    const r=u*(.7+.85*s.size)
    c.globalAlpha=.35+.52*pulse
    c.beginPath()
    if(i%7===0){
      const a=r*(2+1.2*pulse)
      c.moveTo(x-a,y)
      c.lineTo(x-r*.55,y-r*.55);c.lineTo(x,y-a*1.5)
      c.lineTo(x+r*.55,y-r*.55);c.lineTo(x+a,y)
      c.lineTo(x+r*.55,y+r*.55);c.lineTo(x,y+a*1.5)
      c.lineTo(x-r*.55,y+r*.55)
    }else c.arc(x,y,r,0,turn)
    c.fill()
  }
  if(still)return
  // A fine luminous trail crosses one side of the sky, with long quiet gaps.
  const cycle=(t+.48)/5.7, f=phase(cycle)*3.6
  if(f>1)return
  const s=seeds[floor(cycle)%24]
  const x=w*(.49+.49*s.x-.42*f),y=base*(.014+.09*s.y+.25*f)
  const dx=w*.21,dy=base*.125
  c.globalAlpha=sin(f*PI)**.8
  const trail=c.createLinearGradient(x,y,x+dx,y-dy)
  trail.addColorStop(0,'#fffce7')
  trail.addColorStop(.52,'rgba(198,232,255,.6)')
  trail.addColorStop(1,'rgba(174,205,251,0)')
  c.strokeStyle=trail
  c.lineWidth=1.8*u
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(x+dx,y-dy)
  c.stroke()
  haze(c,x,y,u*12,u*12,'rgba(232,247,255,.65)')
  c.beginPath()
  c.arc(x,y,2.4*u,0,turn)
  c.fill()
}

export function weather(ctx,W,H,base,t,mode,world,reduced=false){
  if(!mode||mode==='clear'||!(W>0&&H>0&&base>0))return
  // Same composition on a reduced-motion device without any movement.
  const time=reduced?3.6:max(0,t)
  const u=max(.72,min(1.7,(W+H)/1700))
  ctx.save()
  ctx.lineCap='round'
  ctx.lineJoin='round'
  switch(mode){
    case 'breeze':case 'petals':breeze(ctx,W,base,time,u,mode==='petals',world==='academy');break
    case 'rain':rain(ctx,W,H,base,time,u);break
    case 'snow':snow(ctx,W,H,time,u);break
    case 'fog':fog(ctx,W,base,time);break
    case 'butterflies':butterflies(ctx,W,base,time,u,world==='cafe');break
    case 'stars':stars(ctx,W,base,time,u,reduced);break
  }
  ctx.restore()
}
