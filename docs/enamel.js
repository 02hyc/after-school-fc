// Shared vector primitives. All badge geometry lives on a 100-unit grid.
export const ink='#17243d', gold='#ffcb4d', white='#fffdf5'
const paint=(fill,outline,width)=>'fill="'+fill+'"'+(width?' stroke="'+outline+'" stroke-width="'+width+'"':'')
export const path=(d,fill,outline='none',width=0)=>'<path d="'+d+'" '+paint(fill,outline,width)+'/>'
export const stroke=(d,color,width=3)=>path(d,'none',color,width)
export const circle=(cx,cy,r,fill,outline='none',width=0)=>'<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" '+paint(fill,outline,width)+'/>'
export const rect=(x,y,w,h,fill,rx=0,outline='none',width=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" '+paint(fill,outline,width)+'/>'
export const group=(transform,items)=>'<g transform="'+transform+'">'+items+'</g>'
export const mirror=s=>s+group('translate(100 0) scale(-1 1)',s)
export const text=(x,y,content,size,fill,width=0,weight=900)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="Arial Black,Arial,Helvetica,sans-serif" font-weight="'+weight+'" font-size="'+size+'" fill="'+fill+'"'+(width?' textLength="'+width+'" lengthAdjust="spacingAndGlyphs"':'')+'>'+content+'</text>'
export function star(cx,cy,r,fill,outline='none',width=0){
  let d=''
  for(let j=0;j<10;j++){
    const a=j*Math.PI/5, t=r*(j%2?.485:1)
    d+=(j?'L':'M')+(cx+t*Math.sin(a)).toFixed(2)+' '+(cy-t*Math.cos(a)).toFixed(2)
  }
  return path(d+'Z',fill,outline,width)
}
export function crown(x,y,scale=1){
  const rim='#704119'
  return group('translate('+x+' '+y+') scale('+scale+')',
    path('M-18 9Q-29-4-19-7Q-14-10-9-8Q0-13 9-8Q16-11 22-6Q26-2 18 9Z','#df3341',rim,2.3)+
    stroke('M-17 6L-22-1Q-17-3-13 0Q-18-9-8-8L0-9L8-8Q18-9 13 0Q17-3 22-1L17 6M0-11V5',gold,3.3)+
    path('M-21 0L-13 4L-9-1L-4 4L0-1L5 4L10-1L14 4L21 0L17 11Q0 8-17 11Z',gold,rim,1.5)+
    circle(0,6,2,'#2971ac')+circle(12,7,1.6,'#df3341')+circle(-12,7,1.6,'#df3341')+
    path('M-2-15H2V-13H4V-10H2V-8H-2V-10H-4V-13H-2Z',gold,rim,1.2))
}
