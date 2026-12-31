// Field coordinates, like the player sprites. All effects are derived from the
// current frame, so pausing and resuming do not leave pending particles.
import {awakening} from './rhythm.js?v=items'
const {PI, sin, cos, abs, min, max, hypot} = Math
const TAU = 2 * PI

function stroke(c, color, width) {
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}

// Compact emblems for the eleven musicians. Cache vector contours, not
// particles, so scrubbing a replay or pausing a match always gives the same art.
const emblems={
  mic:['M2 -2L-6 9L-9 6L-2 -3 M8 -5A5 5 0 1 1 -2 -5A5 5 0 1 1 8 -5Z','M0 -8L6 -2'],
  pick:['M-8 -4C-9 -11 9 -11 8 -4Q8 2 0 10Q-8 2 -8 -4Z','M-4 -3Q-2 -5 2 -5'],
  cat:['M-8 -1L-7 -9L-3 -5H3L7 -9L8 -1Q11 7 0 7Q-11 7 -8 -1Z','M-3 0V1M3 0V1'],
  bass:['M-8 -3C-8 -11 7 -11 4 -1Q3 5 -7 9Q1 2 0 -4Q-1 -7 -5 -6C-1 -1 -8 1 -8 -3Z M8 -5h.1M8 1h.1'],
  sticks:['M-7 8L6 -7M7 8L-6 -7M-6 -7L-5 -6M6 -7L5 -6'],
  keys:['M-9 -7H9V7H-9Z','M-3 -7V7M3 -7V7M-2 -7V0M4 -7V0'],
  crescent:['M4 -9A9 9 0 1 0 8 4Q-6 5 4 -9Z',''],
  sun:['M5 0A5 5 0 1 0 -5 0A5 5 0 1 0 5 0 M9 0H10M-9 0H-10M0 9V10M0 -9V-10M6 6L7 7M-6 6L-7 7M-6 -6L-7 -7M6 -6L7 -7'],
  wave:['M-10 0H-6L-3 -8L1 9L5 -4L7 0H10'],
  mirror:['M-5 -7L-3 -10H3L5 -7H9V6H-9V-7Z','M4 -1A4 4 0 1 0 -4 -1A4 4 0 1 0 4 -1'],
  synth:['M-8 -2V2M-4 -6V6M0 -9V9M4 -4V4M8 -2V2']
}
const contours=new Map()
function musicMote(c,symbol,color,light){
  if(!contours.has(symbol))contours.set(symbol,emblems[symbol].map(d=>new Path2D(d)))
  const [outer,detail]=contours.get(symbol)
  c.strokeStyle=color;c.lineWidth=detail?3:5;c.stroke(outer)
  if(detail){
    c.fillStyle=light;c.fill(outer)
    c.lineWidth=1.8;c.stroke(detail)
  }else{
    c.strokeStyle=light;c.lineWidth=2;c.stroke(outer)
  }
}

// Draw at a fixed size before scaling. Use paths rather than a symbol font
// so that phones show the same silhouettes as desktops.
function mote(c, symbol, x, y, scale, angle, color, light) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(scale, scale)
  c.beginPath()
  if (Object.hasOwn(emblems,symbol)) {
    musicMote(c,symbol,color,light)
  } else if (symbol === 'snow') {
    for (let k = 0; k < 6; k++) {
      c.moveTo(0, 0); c.lineTo(0, -8)
      c.moveTo(-2.8, -6); c.lineTo(0, -4); c.lineTo(2.8, -6)
      c.rotate(PI / 3)
    }
    stroke(c, color, 4)
    stroke(c, light, 1.8)
  } else if (symbol === 'infinity') {
    c.moveTo(0,0)
    c.bezierCurveTo(-12,-16,-12,16,0,0)
    c.bezierCurveTo(12,-16,12,16,0,0)
    stroke(c,color,5)
    stroke(c,light,2.4)
  } else if (symbol === 'paw') {
    c.moveTo(0,-1)
    c.bezierCurveTo(-3,-1,-10,8,-4,7)
    c.quadraticCurveTo(0,5,4,7)
    c.bezierCurveTo(10,8,3,-1,0,-1)
    for (const x of [-7,-2.5,2.5,7]) {
      const y=abs(x)>4?-3:-7
      c.moveTo(x+1.8,y); c.ellipse(x,y,1.8,2.4,0,0,TAU)
    }
    stroke(c,color,2.4)
    c.fillStyle=light;c.fill()
  } else if (symbol === 'ring') {
    c.arc(0, 0, 5.5, 0, TAU)
    stroke(c, color, 4)
    stroke(c, light, 2)
  } else if (symbol === 'clock') {
    c.arc(0, 0, 8, 0, TAU)
    stroke(c, color, 3)
    c.fillStyle=light; c.fill()
    c.beginPath(); c.moveTo(0,-5); c.lineTo(0,0); c.lineTo(4,2)
    stroke(c, color, 2.2)
  } else if (symbol === 'dial') {
    c.arc(0,0,8,0,TAU)
    c.fillStyle=color; c.fill()
    stroke(c,light,1.6)
    c.beginPath()
    for(let n=0;n<4;n++){
      c.moveTo(0,-5.5);c.lineTo(0,-7.5);c.rotate(PI/2)
    }
    c.moveTo(-3,-2);c.lineTo(0,0);c.lineTo(3,-5)
    stroke(c,light,1.75)
  } else if (symbol === 'rabbit') {
    c.moveTo(-5,-2)
    c.bezierCurveTo(-11,-15,-3,-16,-2,-3)
    c.lineTo(2,-3)
    c.bezierCurveTo(3,-16,11,-15,5,-2)
    c.bezierCurveTo(12,9,-12,9,-5,-2)
    stroke(c,color,2.6)
    c.fillStyle=light;c.fill()
    c.beginPath();c.moveTo(-2.6,1);c.lineTo(-2.6,2)
    c.moveTo(2.6,1);c.lineTo(2.6,2);stroke(c,color,2)
  } else if (symbol === 'flame') {
    c.moveTo(-1,-11)
    c.quadraticCurveTo(6,-6,4,0);c.lineTo(7,-3)
    c.bezierCurveTo(13,13,-13,12,-6,-2)
    c.quadraticCurveTo(-6,1,-4,1);c.quadraticCurveTo(0,-3,-1,-11)
    c.fillStyle=color;c.fill()
    stroke(c,light,1.6)
    c.beginPath();c.moveTo(0,-3)
    c.bezierCurveTo(11,9,-8,11,0,-3)
    c.fillStyle=light;c.fill()
  } else if (symbol === 'cup') {
    c.arc(4,0,4,-PI/2,PI/2)
    c.moveTo(-5,8); c.lineTo(3,8)
    stroke(c, color, 2.8)
    c.beginPath(); c.moveTo(-8,-5); c.lineTo(5,-5)
    c.bezierCurveTo(5,10,-8,10,-8,-5)
    stroke(c, color, 2.7)
    c.fillStyle=light; c.fill()
    c.beginPath(); c.moveTo(-2,-8); c.lineTo(-1,-10)
    stroke(c, light, 2.2)
  } else {
    if (symbol === 'note') {
      c.moveTo(0, 4); c.lineTo(0, -9)
      c.bezierCurveTo(1, -6, 7, -6, 6, 0)
      c.lineTo(2, -3); c.lineTo(2, 4)
      c.bezierCurveTo(2, 10, -9, 10, -6, 5)
      c.quadraticCurveTo(-5, 2, 0, 3)
    } else if (symbol === 'blade') {
      c.moveTo(4, -10); c.lineTo(2, 2); c.lineTo(-5, 10); c.lineTo(-2, -2)
    } else if (symbol === 'sword') {
      c.moveTo(0,-12);c.lineTo(3,-6);c.lineTo(2,3)
      c.lineTo(7,2);c.lineTo(5,6);c.lineTo(1.5,6)
      c.lineTo(1.5,10);c.lineTo(-1.5,10);c.lineTo(-1.5,6)
      c.lineTo(-5,6);c.lineTo(-7,2);c.lineTo(-2,3);c.lineTo(-3,-6)
    } else if (symbol === 'bolt') {
      c.moveTo(0,-10);c.lineTo(6,-10);c.lineTo(1,-2)
      c.lineTo(7,-2);c.lineTo(-5,11);c.lineTo(-2,2);c.lineTo(-7,2)
    } else if (symbol === 'nail') {
      c.moveTo(-6,-9);c.lineTo(6,-9);c.lineTo(6,-5);c.lineTo(2,-5)
      c.lineTo(1.5,6);c.lineTo(0,11);c.lineTo(-1.5,6);c.lineTo(-2,-5);c.lineTo(-6,-5)
    } else if (symbol === 'heart') {
      c.moveTo(0,8)
      c.bezierCurveTo(-17,-3,-5,-12,0,-5)
      c.bezierCurveTo(5,-12,17,-3,0,8)
    } else if (symbol === 'butterfly') {
      for (const side of [-1,1]) {
        c.moveTo(0,-1)
        c.bezierCurveTo(9*side,-15,13*side,-4,6*side,1)
        c.bezierCurveTo(11*side,7,3*side,12,0,2)
      }
    } else if (symbol === 'ratio') {
      c.moveTo(-5,11); c.lineTo(-2,1); c.lineTo(-8,-1); c.lineTo(0,-2)
      c.lineTo(5,-11); c.lineTo(2,-1); c.lineTo(8,1); c.lineTo(0,2)
    } else {
      c.moveTo(0, -10); c.quadraticCurveTo(1, -1, 7, 0)
      c.quadraticCurveTo(1, 1, 0, 10); c.quadraticCurveTo(-1, 1, -7, 0)
      c.quadraticCurveTo(-1, -1, 0, -10)
    }
    c.closePath()
    stroke(c, color, 2.7)
    c.fillStyle = light; c.fill()
  }
  c.restore()
}

function groundRing(c, y, phase, color, light) {
  const radius = 45 + 2 * sin(phase)
  c.beginPath(); c.ellipse(0, y, radius, 7, 0, 0, TAU)
  c.fillStyle = color + '42'; c.fill()
  stroke(c, '#14263e50', 7)
  stroke(c, color, 5)
  stroke(c, light, 2.1)
  for (const a of [phase / 2, phase / 2 + PI]) {
    c.beginPath(); c.ellipse(0, y, radius + 8, 10, 0, a, a + 1.7)
    stroke(c, light, 2.5)
  }
}

// A ten-part scale at the feet, read in the attacker's direction.
function ratioScale(c, side, y, phase, color, light) {
  c.save()
  c.translate(0,y+7); c.scale(side,1)
  c.beginPath(); c.moveTo(-45,0); c.lineTo(45,0)
  for (let k=0;k<=10;k++) {
    const x=(k-5)*9, h=k===7?9:k%5===0?5:3
    c.moveTo(x,-h); c.lineTo(x,h)
  }
  stroke(c,'#3e2e23',4)
  stroke(c,light,1.8)
  mote(c,'ratio',18,0,1.05+.17*cos(phase*2),0,color,'#fffce8')
  c.restore()
}

function launch(c, elapsed, color, light) {
  const f = elapsed / .65
  const r = 30 + 64 * (1 - (1-f)**3)
  c.save()
  c.globalAlpha *= (1-f)**1.5
  c.beginPath(); c.ellipse(0, -44, r, r * .72, 0, 0, TAU)
  stroke(c, color, 9)
  stroke(c, light, 3)
  for (let j = 0; j < 7; j++) {
    const a = PI + .22 + j * .45
    const length = 22 * sin(PI * f)
    c.beginPath(); c.moveTo(r * cos(a), -44 + .72 * r * sin(a))
    c.lineTo((r + length) * cos(a), -44 + (.72*r + length) * sin(a))
    stroke(c, light, 4)
  }
  c.restore()
}

export function drawAura(c, game, i, t, profile, reduced = false) {
  const p = game.players[i], seconds = game.rhythm[i].seconds
  if (!profile || seconds <= 0) return
  const {color,light,symbol} = profile
  const elapsed = awakening.duration - seconds, phase = reduced ? 0 : t * 4 + i * PI
  c.save()
  c.lineCap = c.lineJoin = 'round'
  c.globalAlpha *= min(1, seconds * 3) * (p.power?.type === 'freeze' ? .55 : 1)
  c.translate(p.x, p.y)
  const item = game.pickup
  if (item && hypot(item.x-p.x,item.y-p.y+44) < 154) {
    c.beginPath(); c.rect(-192,-192,384,384)
    c.arc(item.x-p.x, item.y-p.y, 30, 0, TAU, true)
    c.clip('evenodd')
  }
  groundRing(c, 443 - p.y, phase, color, light)
  if (symbol==='ratio') ratioScale(c,i?-1:1,443-p.y,phase,color,light)
  if (symbol==='dial') {
    // Each hand follows the match timer so pausing or freezing stops it.
    c.save(); c.translate(0,443-p.y); c.scale(1,.24)
    c.beginPath()
    for(let n=0;n<12;n++){
      c.moveTo(0,-41);c.lineTo(0,-53);c.rotate(PI/6)
    }
    c.rotate(elapsed*TAU/awakening.duration)
    c.moveTo(0,0);c.lineTo(0,-43)
    stroke(c,light,3.4);c.restore()
  }
  if (reduced) {
    mote(c, symbol, i ? 48 : -48, -68, 1.2, 0, color, light)
    c.restore()
    return
  }
  if(symbol==='synth'){
    // An equalizer rises just outside Miku's twin tails.
    for(const side of [-1,1]){
      c.beginPath()
      for(let k=0;k<4;k++){
        const x=side*(39+k*7),h=8+11*(1+sin(phase*2+side*k))
        c.moveTo(x,-6);c.lineTo(x,-6-h)
      }
      stroke(c,color,6);stroke(c,light,2.6)
    }
  }
  if (elapsed >= 0 && elapsed < .65 && !game.restart && game.phase === 'play')
    launch(c, elapsed, color, light)

  const halo = c.createRadialGradient(0,-43,21,0,-43,66)
  halo.addColorStop(0, light + 'da')
  halo.addColorStop(.44, color + '88')
  halo.addColorStop(1, color + '00')
  c.fillStyle = halo; c.fillRect(-66,-109,132,132)

  // Short, tapering speed lines trail the player only while running.
  const speed = min(1.4, max(0,(abs(p.vx)-100)/220))
  if (speed > 0) {
    c.save(); c.scale(-Math.sign(p.vx),1)
    for (let k=0; k<3; k++) {
      const y = -27 - 14*k, len = speed * (46 + 20*sin(k*2+phase*2))
      c.beginPath(); c.moveTo(22,y-3); c.lineTo(31+len,y+4); c.lineTo(22,y+3)
      c.fillStyle = k===1 ? color : light; c.fill()
    }
    c.restore()
  }

  for (const side of [-1,1]) {
    const wave = phase + side*1.2, width = 53 + 4*sin(wave)
    c.save(); c.scale(side,1)
    // A tapered brush-stroke curls from the turf up behind the hair.
    c.beginPath(); c.moveTo(19,-1)
    c.bezierCurveTo(width+16,-20,width,-69,25,-99+6*cos(wave))
    c.bezierCurveTo(width+13,-66,width+25,-20,19,-1)
    c.fillStyle = color + 'ce'; c.fill()
    c.beginPath(); c.moveTo(24,-4)
    c.quadraticCurveTo(width+12,-34,width-11,-71)
    stroke(c,light,2.5)
    c.restore()
    for (let k=0; k<3; k++) {
      const f = (t*.90 + k/3 + i*.24 + (side===1?.15:0))%1
      const x = side*(43 + 17*sin(PI*f) - 12*f*f + 4*cos(wave+k))
      const y = -9 - 106*f
      const a = symbol==='snow' ? wave*.25 : side*(.14+.28*cos(wave))
      mote(c, k===1?'spark':symbol, x,y,(.18+.82*sin(PI*f))*(k===1?.65:1.08),a,color,light)
    }
  }
  c.restore()
}

// Use the actual flight path so a volley and a lofted ball leave different
// curves. Truncate at a deflection or a discontinuity such as a new serve.
export function drawShotTrail(c, ball, trail, profile, reduced = false) {
  if (!profile || !trail.length) return
  const {color, light} = profile
  const path = [{x:ball.x,y:ball.y,d:0}]
  let last = ball, len = 0, ux = 0, uy = 0
  const limit = reduced ? 48 : 152
  for (let j=trail.length-1;j>=0 && len<limit;j--) {
    const dx=trail[j].x-last.x, dy=trail[j].y-last.y, d=hypot(dx,dy)
    if (d<.1) continue
    if (d>96 || dx*ux+dy*uy<0) break
    ux=dx/d; uy=dy/d
    const step=min(d,limit-len)
    len+=step
    last={x:last.x+ux*step,y:last.y+uy*step,d:len}
    path.push(last)
  }
  if (len<=19) return
  c.save(); c.lineCap='round'
  for (let j=path.length-1; j>0; j--) {
    const p=path[j], q=path[j-1]
    const weight=1-(p.d+q.d)/(2*len)
    c.beginPath(); c.moveTo(p.x,p.y); c.lineTo(q.x,q.y)
    stroke(c,color+'55',32*weight)
    stroke(c,color+'cd',20*weight)
    stroke(c,light,8*weight)
  }
  c.restore()
}
