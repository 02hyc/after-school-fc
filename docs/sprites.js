// Keep save and network IDs independent of sprite-sheet layout.
const sheets={}
for(const name of ['duet','cast','jujutsu','clubs','nanami','spirits']){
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
// Feet and crop edges are measured separately for the wide ponytails and
// the rabbit hood. The first row extends below the nominal quarter line.
const spirits=[
  {edges:[0,307,611,923,1254],tops:[0,0,0,0],bottoms:[329,330,331,318],cx:[162,466,774,1094],base:[327,328,327,323],h:320},
  {edges:[0,308,611,929,1254],tops:[329,330,331,318],bottoms:[639,639,639,627],cx:[163,467,772,1093],base:[634,639,634,635],h:304},
  {edges:[0,309,615,930,1254],tops:[639,639,639,627],bottoms:[944,946,946,934],cx:[163,466,775,1098],base:[942,946,942,939],h:300},
  {edges:[0,309,600,925,1254],tops:[944,946,946,934],bottoms:[1254,1254,1254,1254],cx:[164,466,766,1096],base:[1249,1252,1251,1248],h:304}
]
// Render authored poses at their native aspect ratio.
export function drawPlayer(ctx,side,x,y,height,{index=side,time=0,run=0,kick=0,air=false,mood='idle'}={}){
  let img,atlas,n
  if(index<2) img=sheets.duet
  else if(index<18) img=sheets.cast
  else if(index<22) {img=sheets.jujutsu; atlas=academy; n=index-18}
  else if(index<26) {img=sheets.clubs; atlas=clubs; n=index-22}
  else if(index===26) img=sheets.nanami
  else if(index<27+spirits.length) img=sheets.spirits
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
  }else if(index>=27){
    const frame=spirits[index-27],scale=height/frame.h
    const left=frame.edges[pose],top=frame.tops[pose]
    const w=frame.edges[pose+1]-left,h=frame.bottoms[pose]-top
    ctx.drawImage(img,left,top,w,h,(left-frame.cx[pose])*scale,(top-frame.base[pose])*scale,w*scale,h*scale)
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
