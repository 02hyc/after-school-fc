// Animate the two user-supplied dango custom pet sheets.
// Each source cell is 192 by 208. No runtime connection to the pet service.
const sheets=['yukino','touma','cast','jujutsu','clubs','nanami'].map(name=>{
  const image=new Image()
  image.src='./'+name+'.webp'
  return image
})
export const ready=Promise.all(sheets.map(s=>s.decode()))
const bounds=[[],[]]
function frameBounds(index,row,col) {
  const n=row*8+col
  if(bounds[index][n])return bounds[index][n]
  const a=document.createElement('canvas');a.width=192;a.height=208
  const c=a.getContext('2d',{willReadFrequently:true})
  c.drawImage(sheets[index],192*col,208*row,192,208,0,0,192,208)
  const pixels=c.getImageData(0,0,192,208).data
  let top=207,base=0,left=192,right=0
  for(let y=0;y<208;y++)for(let x=0;x<192;x++){
    if(pixels[(y*192+x)*4+3]<94)continue
    left=Math.min(left,x);right=Math.max(right,x)
    top=Math.min(top,y);base=Math.max(base,y)
  }
  return bounds[index][n]={cx:(left+right)/2,base:base+1,h:Math.max(1,base+1-top)}
}

export function drawPlayer(ctx,team,x,y,height,options={}){
  const {index=team,time=0,run=0,kick=0,air=false,mood='idle',vy=0}=options
  if(index>=2){
    drawClub(ctx,team,x,y,height,options)
    return
  }
  const img=sheets[index]
  if(!img.naturalWidth)return
  const t=time+.37*index
  let row=0,col=Math.floor(t*4)%6
  if(mood==='win'){row=3;col=Math.floor(t*7)%4}
  else if(mood==='lose'){row=5;col=Math.floor(t*5)%8}
  else if(kick>.06){
    row=team?2:1;col=kick<.33?1:kick<.57?2:0
    if(kick>.57)col=0
  }else if(air){
    row=4;col=vy<-390?1:vy<250?2:3
  }else if(Math.abs(run)>.09){
    row=run>0?1:2;col=Math.floor(t*12)%8
  }else if(mood==='intro'){
    // Keep both faces looking towards midfield, with occasional idle blinks.
    const cycle=t%6.4
    if(cycle<4.6){row=team?10:9;col=4}
    else{row=0;col=Math.floor((cycle-4.6)*3.34)%6}
  }
  const {cx,base,h}=frameBounds(index,row,col)
  const scale=height/(row===4||row===1||row===2?Math.max(179,h):h)
  ctx.save()
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
  ctx.translate(x,y)
  if(kick>0)ctx.rotate((team?1:-1)*kick*.133)
  if(mood==='intro')ctx.translate(0,height*(-.005-.005*Math.sin(t*3.4)))
  ctx.drawImage(img,192*col,208*row,192,208,-cx*scale,-base*scale,192*scale,208*scale)
  ctx.restore()
}

// The second atlas has four hand-aligned pose centres and a shared sole
// baseline per row. Keeping it separate preserves the original 18 player IDs.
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
function drawClub(ctx,side,x,y,height,{index,time=0,run=0,kick=0,air=false,mood='idle'}){
  const atlas=index>=22?clubs:academy
  const n=index-(atlas===clubs?22:18), row=atlas[n]
  const img=sheets[index===26?5:index>=22?4:index>=18?3:2]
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
  if(index===26){
    const frame=nanamiFrames[pose],scale=height/534
    ctx.drawImage(img,frame.x,frame.y,627,627,-frame.cx*scale,-frame.base*scale,627*scale,627*scale)
  }else if(row){
    const scale=height/300
    const h=(atlas[n+1]?.top??img.naturalHeight)-row.top
    ctx.drawImage(img,row.centres[pose]-140,row.top,280,h,-140*scale,(row.top-row.base)*scale,280*scale,h*scale)
  }else ctx.drawImage(img,256*pose,256*(index-2),256,256,-size/2,-size*252/256,size,size)
  ctx.restore()
}
