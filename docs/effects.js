import {itemRadius} from './items.js'
// The same pickup illustrations appear in the field and in the touch guide.
const icons={
  freeze:['#2486ba','#074871','<path d="M24 8v32M10 16l28 16M10 32l28-16M19 12l5 5 5-5M19 36l5-5 5 5M11 22l7-1-2-7m21 12-7 1 2 7m-21-8 7 1-2 7m21-12-7-1 2-7" stroke-width="2.9"/>'],
  speed:['#188964','#085748','<path d="M25 7h11L26 20h9L15 41l6-15h-9Z" fill="#ffe986" stroke-width="1.2"/>'],
  slow:['#835c93','#482c69','<path d="M9 31h20q7 1 7-7v-4M33 16l3 5 4-5" stroke-width="4"/><circle cx="20" cy="24" r="10" fill="#ffcb7d" stroke-width="2"/><path d="M15 28a6 6 0 1 1 9-2q-4 4-5-2" stroke="#733c57" stroke-width="2.8"/>'],
  strike:['#d46836','#9c3616','<path d="M37 9Q19 10 12 17a12 12 0 1 0 19 14Q36 23 37 9Z" fill="#ffce5d" stroke-width="1.5"/><circle cx="20" cy="27" r="8.3" fill="#fff"/><path d="M20 22l4 3-1 5h-6l-1-5Z" fill="#844225" stroke="none"/>'],
  jump:['#407bb7','#174b70','<path d="M13 24l11-11 11 11M24 16v19" stroke-width="4"/>']
}
export function iconSVG(type){
  const [fill,edge,inside]=icons[type]
  return `<svg width="96" height="96" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <circle cx="24" cy="24" r="22" stroke="${edge}" stroke-width="3" fill="${fill}"/>
  <circle cx="24" cy="24" r="20.5" stroke="#fffae6" stroke-width="2.4" fill="none"/>
  <g stroke="#fff" stroke-linecap="round" stroke-linejoin="round" fill="none">${inside}</g></svg>`
}
const imgs={}
for(const type of Object.keys(icons)){
  const img=new Image()
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(iconSVG(type))
  imgs[type]=img
}
function oval(c,x,y,w,h,col){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()
}
function path(c,pts,fill,stroke,width=1){
  c.beginPath();c.moveTo(pts[0],pts[1])
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
export const combo={drive:'低平劲射',normal:'弧线射门',lob:'挑射',volley:'凌空抽射'}
export function pickup(c,item,t,radius=itemRadius.standard){
  const image=imgs[item.type]
  c.save()
  if(radius>itemRadius.standard){
    c.save()
    c.strokeStyle='#fcf7cebd';c.lineWidth=2.5
    c.setLineDash([7,8])
    c.beginPath();c.arc(item.x,item.y,radius,0,Math.PI*2);c.stroke()
    c.restore()
  }
  c.translate(item.x,item.y+Math.sin(t*4)*2)
  c.globalAlpha=item.life<1?.67+.32*Math.cos(t*18):1
  const r=24+Math.cos(t*4)
  oval(c,0,0,r+4,r+4,'#fff5c43b')
  if(image?.naturalWidth)c.drawImage(image,-r,-r,r*2,r*2)
  else oval(c,0,0,r,r,icons[item.type][0])
  c.restore()
}
export function effect(c,p,i,t){
  const state=p.power?.type
  if(!state)return
  c.save();c.translate(p.x,p.y);c.lineCap='round';c.lineJoin='round'
  const dir=i?-1:1
  if(state==='freeze'){
    const shimmer=4*Math.sin(t*5)
    if(p.power.life<.28)c.globalAlpha*=.48+1.85*p.power.life
    path(c,[-39,-91,-21,-100,31,-97,41,-80,44,-13,32,1,-33,0,-43,-16],'#51ceff66','#1263a6',4)
    path(c,[-39,-91,-21,-100,31,-97,41,-80,-26,-79],'#dffcff99','#ddf8ff',2)
    path(c,[-39,-91,-26,-79,-32,-1,-43,-16],'#ffffff6b','#ddf8ff',2)
    path(c,[-30,-3,-10,-9,28,-7,42,-23,44,-13,32,1],'#97eaffbd','#d8f9ff',2)
    path(c,[-20+shimmer,-73,-7+shimmer,-73,-25+shimmer,-47],'#ffffffb0')
    path(c,[40,-70,26,-51,33,-45,18,-28],null,'#e6fcff',2.5)
    path(c,[26,-51,16,-52],null,'#f5ffff',2)
    if(p.power.life<.32){
      path(c,[-42,-27,-18,-38,-24,-28,-6,-35],null,'#f6ffff',3)
      path(c,[36,-19,14,-31,18,-20,1,-9],null,'#e6fcff',3)
    }
  }else if(state==='slow'){
    oval(c,0,-2,38,8,'#54347273')
    for(let j=0;j<4;j++){
      const f=(t*1.2+j*.23)%1
      oval(c,(j%2?1:-1)*(24+4*Math.cos(t+j)),-30+22*f,4-f,5-f,'#975fb6')
    }
    for(const y of [-14,-22])path(c,[-9,y,0,y+6,9,y],null,'#f3dcff',3.5)
  }else if(state==='speed'){
    c.scale(p.vx?Math.sign(p.vx):dir,1)
    for(let k=0;k<3;k++){
      const y=-14-14*k,len=22+15*Math.sin(t*19+k)
      path(c,[-18-len,y+6,-17,y],null,k===1?'#fff197':'#a5ffdf',4)
    }
  }else if(state==='strike'){
    for(let j=0;j<4;j++){
      const f=(t*2+j*.25)%1
      oval(c,dir*(12+9*Math.cos(j*4)),-5-25*f,4*(1-f),5*(1-f),j%2?'#fc7636':'#ffd35b')
    }
  }
  c.restore()
}
// A short burst at the original contact point, independent of the match RNG.
export function breakIce(c,x,y,elapsed,immune){
  const t=Math.min(1,elapsed/.36)
  c.save()
  c.translate(x,y-43)
  c.globalAlpha=1-t*t
  c.strokeStyle=immune?'#ffd9f3':'#b9edff'
  c.lineWidth=3*(1-t)
  c.beginPath();c.arc(0,0,34+t*46,0,Math.PI*2);c.stroke()
  for(let i=0;i<10;i++){
    const a=(i+.25)*Math.PI/5
    const d=37+t*(38+9*(i%3))
    c.save()
    c.translate(d*Math.cos(a),d*.8*Math.sin(a)-24*t+53*t*t)
    c.rotate(a+t*(i%2?-3:3))
    c.scale(1-t*.6,1-t*.6)
    path(c,[-7,-5,5,-3,7,8,-5,2],immune?'#ffe4fc':'#d7f6ff',immune?'#b35499':'#328fb6',1.7)
    c.restore()
  }
  c.restore()
}
export function aim(c,match,kind,t,screenY=y=>y){
  const {x:sx,y:sy}=match.ball
  let {vx,vy}=match.previewShot(kind)
  let x=sx,y=sy
  const bright=kind==='lob'?'#fff6bb':'#fffdf1'
  const step=1/180
  c.save()
  for(let j=0;j<155;j++){
    vy+=1260*step;x+=vx*step;y+=vy*step;vx*=.99952
    if(y>426){
      y=426;vy=vy<64?0:-vy*.715;vx*=vy?.954:.993
    }
    const dist=Math.abs(x-sx)
    if(dist>364||x>885||x<75)break
    if(dist<32||j%6!==0)continue
    const r=3.4+.56*Math.cos(t*8-j*.16)
    c.globalAlpha=.96*Math.min(1,(364-dist)/100)
    oval(c,x,screenY(y),r+1.6,r+1.6,'#173c58ad')
    oval(c,x,screenY(y),r,r,bright)
  }
  c.restore()
}
