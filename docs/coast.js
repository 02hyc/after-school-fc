import {venue} from './grounds.js?v=spirits31'
import {weather} from './weather.js?v=clubs27'

const cache=new Map()
const school=venue('school')
const fallback=new Image()
fallback.src=school.url
export const scenery=fallback.decode()
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
export function fetchScene(v){
  if(v.key==='school')return scenery.then(()=>fallback)
  const prior=cache.get(v.key)
  if(prior){cache.delete(v.key);cache.set(v.key,prior);return prior}
  const img=new Image()
  img.src=v.url
  const loading=img.decode().then(()=>{
    loading.decoded=img
    return img
  },()=>{
    if(cache.get(v.key)===loading)cache.delete(v.key)
    return scenery.then(()=>fallback)
  })
  cache.set(v.key,loading)
  // Avoid holding a dozen fully decoded canvases in an iPhone web view.
  if(cache.size>3)cache.delete(cache.keys().next().value)
  return loading
}
export function coast(W,H,base,park,penalty=false){
  const layer=document.createElement('canvas')
  const d=Math.min(2,window.devicePixelRatio||1,3000/Math.max(W,H))
  layer.width=Math.round(W*d);layer.height=Math.round(H*d)
  const c=layer.getContext('2d',{alpha:false})
  c.scale(layer.width/W,layer.height/H)
  function compose(image,place){
    const sw=image.naturalWidth,sh=image.naturalHeight
    if(!sw||!sh)return
    const width=Math.max(W,H*1.16),x=(W-width)*(W/H<1?place.focus:.5)
    const split=sh*(penalty?place.edge:place.center)
    const top=penalty?base-Math.min(H*.09,base*.14):base
    // Preserve landmarks in ultrawide phone layouts. Anchor the circle to both players' feet.
    c.drawImage(image,0,0,sw,split,x,0,width,top+.6)
    if(penalty){
      const from=sh*Math.min(.89,place.edge+.025)
      c.drawImage(image,0,from,sw*.247,sh-from,0,top,W,H-top)
    }else c.drawImage(image,0,split,sw,sh-split,x,top,width,H-top)
  }
  const load=fetchScene(park)
  let painted=Boolean(load.decoded)
  if(painted)compose(load.decoded,park)
  else{
    c.fillStyle='#becdd7';c.fillRect(0,0,W,H)
    if(fallback.naturalWidth)compose(fallback,school)
    load.then(img=>{
      compose(img,img===fallback?school:park)
      painted=true
    })
  }
  const draw=(context,t)=>{
    context.drawImage(layer,0,0,W,H)
    if(painted)weather(context,W,H,base,t,park.climate,park.key,reduced.matches)
  }
  return draw
}
