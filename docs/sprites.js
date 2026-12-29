// Keep save and network IDs independent of sprite-sheet layout.
const sheets={}
for(const name of ['duet','cast','jujutsu','clubs','nanami']){
  const image=new Image()
  image.src='./'+name+'.webp'
  sheets[name]=image
}
export const ready=Promise.all(Object.values(sheets).map(s=>s.decode()))

// Shoe baselines and body centres for idle, run, kick and celebration.
const duet=[
  {top:0,h:449,height:430,centres:[226,642,1095,1542],feet:[439,441,442,437]},
  {top:449,h:438,height:418,centres:[224,641,1095,1542],feet:[879,885,884,876]}
]
const columns=[0,430,850,1320,1774]

const academy=[
  {top:0,base:307,centres:[166,481,791,1089]},
  {top:314,base:620,centres:[162,475,780,1098]},
  {top:625,base:934,centres:[166,478,779,1097]},
  {top:942,base:1250,centres:[162,470,772,1097]}
]

const clubs=[
  {top:0,base:309,centres:[170,476,782,1085]},
  {top:318,base:620,centres:[173,461,774,1091]},
  {top:628,base:937,centres:[169,458,770,1090]},
  {top:942,base:1248,centres:[168,461,771,1081]}
]

// Nanami has four large square cells. Pin the standing foot and leave
// a little space below the shoes in his celebration.
const nanamiFrames=[
  {x:0,y:0,cx:323,base:580}, {x:627,y:0,cx:298,base:574},
  {x:0,y:627,cx:294,base:587}, {x:627,y:627,cx:310,base:567}
]
// Render authored poses at their native aspect ratio.
export function drawPlayer(ctx,side,x,y,height,{index=side,time=0,run=0,kick=0,air=false,mood='idle'}={}){
  let img,atlas,n
  if(index<2) img=sheets.duet
  else if(index<18) img=sheets.cast
  else if(index<22) {img=sheets.jujutsu; atlas=academy; n=index-18}
  else if(index<26) {img=sheets.clubs; atlas=clubs; n=index-22}
  else if(index===26) img=sheets.nanami
  else return
  if(!img.naturalWidth)return
  const running=Math.abs(run)>.09
  const happy=mood==='win',sad=mood==='lose'
  const t=time+index*.37
  const pose=happy?3:sad?0:kick>.1?2:air?3:running?1:0
  const dir=(pose===1?run<0:side===1)?-1:1
  const step=running&&!air?Math.sin(t*17):0
  const size=height*1.045
  const bounce=pose===1?Math.abs(step)*height*.034:0
  ctx.save()
  ctx.imageSmoothingEnabled=true
  ctx.imageSmoothingQuality='high'
  ctx.translate(x,y-bounce)
  ctx.scale(dir,1)
  ctx.rotate(sad?-.1:pose===2?-.09*kick:step*.045)
  if(pose===0&&!sad)ctx.translate(0,-height*.006*(1+Math.sin(t*3.2)))
  if(index<2){
    const frame=duet[index],scale=height/frame.height
    const left=columns[pose],width=columns[pose+1]-left
    ctx.drawImage(img,left,frame.top,width,frame.h,
      (left-frame.centres[pose])*scale,(frame.top-frame.feet[pose])*scale,width*scale,frame.h*scale)
  }else if(index===26){
    const frame=nanamiFrames[pose],scale=height/534
    ctx.drawImage(img,frame.x,frame.y,627,627,-frame.cx*scale,-frame.base*scale,627*scale,627*scale)
  }else if(atlas){
    const row=atlas[n]
    const scale=height/300
    const h=(atlas[n+1]?.top??img.naturalHeight)-row.top
    ctx.drawImage(img,row.centres[pose]-140,row.top,280,h,-140*scale,(row.top-row.base)*scale,280*scale,h*scale)
  }else ctx.drawImage(img,256*pose,256*(index-2),256,256,-size/2,-size*252/256,size,size)
  ctx.restore()
}
