const {sin,cos,PI}=Math

export function ballArt(){
  const a=document.createElement('canvas')
  a.width=a.height=256
  const c=a.getContext('2d')
  c.scale(4,4);c.translate(32,32)
  const path=(x,y,r,n,start)=>{
    c.beginPath()
    for(let i=0;i<n;i++){
      const t=start+i*2*PI/n
      c.lineTo(x+cos(t)*r,y+sin(t)*r)
    }
    c.closePath()
  }
  c.beginPath();c.arc(0,0,30,0,2*PI)
  const g=c.createRadialGradient(-10,-13,10,-5,-7,36)
  g.addColorStop(0,'#fff');g.addColorStop(.46,'#f1f8ff')
  g.addColorStop(.78,'#abc9df');g.addColorStop(1,'#658fb7')
  c.fillStyle=g;c.fill();c.lineWidth=3;c.strokeStyle='#091534';c.stroke();c.clip()
  c.lineWidth=1.22;c.fillStyle='#142349'
  for(let i=0;i<5;i++){
    const ang=-1.9+i*PI*.4
    const x=cos(ang)*27,y=sin(ang)*27
    c.beginPath();c.moveTo(-2,-3);c.lineTo(x,y);c.stroke()
    path(x,y,10,5,ang+PI);c.fill();c.stroke()
  }
  path(-2,-3,11,5,-1.9);c.fill();c.stroke()
  c.beginPath();c.ellipse(-10,-15,13,6,-.6,0,2*PI);c.fillStyle='#ffffff21';c.fill()
  return a
}

// Cache only the near net and posts. Their pixel alignment depends on the
// pitch scale and translation, which change with the viewport and safe area.
const fronts=[]
export function goal(c,team,extra,foreground=false){
  c.save();c.translate(team?960:0,445);c.scale(team?-1:1,1)
  extra=Math.min(25,Math.max(0,extra))
  if(!foreground){
    c.fillStyle='#09204a6b';c.fillRect(-extra,-148,extra+74,148)
  }else{
    const {a,d,e,f}=c.getTransform()
    let front=fronts[team]
    if(!front||front.a!==a||front.d!==d||front.e!==e||front.f!==f||front.extra!==extra){
      const layer=document.createElement('canvas')
      // Include half the 13-unit post stroke and a pixel of antialiasing.
      const x=Math.floor(e+a*(team?84:-extra-7))-1,y=Math.floor(f-155*d)-1
      layer.width=Math.ceil(e+a*(team?-extra-7:84))-x+1
      layer.height=Math.ceil(f+7*d)-y+1
      const ctx=layer.getContext('2d')
      ctx.setTransform(a,0,0,d,e-x,f-y)
      drawFront(ctx,team,extra)
      front=fronts[team]={a,d,e,f,extra,layer,x,y}
    }
    c.resetTransform()
    c.drawImage(front.layer,front.x,front.y)
  }
  c.restore()
}
function drawFront(c,team,extra){
  const trim=team?'#e72e43':'#1977ed',ink='#17345c'
  function line(x,y,u,v,s,col){
    c.lineWidth=s;c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  c.save()
  c.beginPath();c.rect(-extra,-148,extra+74,148);c.clip()
  for(let i=-230;i<260;i+=16){
    line(i,0,i+148,-148,1.45,'#ffffff8c')
    line(i,0,i-148,-148,1.45,'#ffffff8c')
  }
  c.restore()
  c.lineJoin='round';c.lineCap='round'
  for(const [s,col] of [[13,ink],[9,'#b7ccdf'],[5,'#fff']]){
    c.beginPath();c.moveTo(-extra,0);c.lineTo(-extra,-148);c.lineTo(74,-148);c.lineTo(74,0)
    c.lineWidth=s;c.strokeStyle=col;c.stroke()
  }
  c.lineCap='butt'
  for(let y of [-140,-32])line(74,y,74,y+21,9,trim)
  line(-extra,-1,70,-1,4,'#f6feff')
  line(64,0,84,0,6,ink)
}
