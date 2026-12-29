// The logical safe rectangle already accounts for Safari's rotation and notch.
// Reserve both side rails even with no active effect, so the centre never jumps.
const clamp=(lo,n,hi)=>Math.max(lo,Math.min(hi,n))
export function hudSize(w,h){
  const pad=Math.round(clamp(4,h*.023,25))
  const gap=Math.round(clamp(4,h*.013,10))
  const pause=Math.round(clamp(30,h*.105,56))
  const inset=Math.min(pad,w*.025)
  // Reserve space for both five-character skill names as the bar narrows.
  const dock=w<425 || w-2*(inset+pause+2*gap)<304
  const reserve=dock?0:pause+gap
  const right=inset+reserve
  const usable=w-2*(right+gap)
  const center=Math.floor(Math.min(Math.max(192,usable-136),clamp(222,Math.min(w*.43,h*.92),570)))
  const wing=Math.floor((usable-center)/2)
  const row=Math.round(clamp(32,Math.min(h*.101,w*.081),70))
  const detail=Math.round(clamp(19,Math.min(h*.063,w*.052),40))
  return {pad,gap,pause,right,left:right,center,wing,row,detail,dock}
}

export function sizeMatch(match,area){
  const {dock,...size}=hudSize(area.width,area.height)
  const keyLimit=(area.width-(dock?102:88))/4
  match.style.setProperty('--key-limit',Math.floor(keyLimit)+'px')
  for(const [key,value] of Object.entries(size))match.style.setProperty('--hud-'+key,value+'px')
  match.classList.toggle('dockPause',dock)
  match.classList.toggle('shortHud',area.height<300)
  match.classList.toggle('slimHud',size.center<232)
  match.classList.toggle('tightWing',size.wing<112||size.row<36)
  match.classList.toggle('iconWing',size.wing>=Math.max(156,size.row*3.85)&&size.row>=38)
  match.classList.toggle('smallWing',size.wing<87)
  return size.pad+size.row+size.gap+size.detail+6
}

export function pitchFit(area,ground,ceiling){
  // Keep the goal frames inside the safe edges, even with one larger inset.
  // Limit sky compression to 138 stadium units (445 - 307).
  const scale=Math.min((area.width-16)/960,(ground-area.top)/445,
    Math.max(1,ground-ceiling)/307)
  const left=area.left+(area.width-scale*960)/2,top=ground-445*scale
  return {left,top,scale,ballY:skyProjection((ceiling-top)/scale)}
}

// Only the sky above the players is compressed on short displays. Both the
// trajectory preview and the ball use this continuous projection. The simulation,
// shots, collisions, controls and movement below the sky keep world coordinates.
export function skyProjection(clearance){
  const top=208,span=top-19
  if(clearance<=0)return y=>y
  const exponent=Math.min(2,.9*span/clearance)
  return y=>y>=top?y:y+clearance*((top-y)/span)**exponent
}
