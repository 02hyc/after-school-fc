import assert from 'node:assert/strict'
import {hudSize, pitchFit} from '../docs/match-layout.js'

// Width & height below are the logical playing area after rotation, zoom,
// browser toolbars and safe insets. Cover both sides of the layout switches.
let count=0
for(const height of [180,200,212,230,251,280,299,300,311,320,350,375,390,402,414,430,540,560,768]){
  for(let width=Math.max(320,height);width<=1366;width+=3){
    const {pad,gap,pause,left,right,center,wing,row,detail,dock}=hudSize(width,height)
    assert(left===right && center>=192 && wing>=52 && gap>=4)
    assert(left+2*wing+center+2*gap+right<=width)
    if(!dock)assert(right>=pause+gap)
    assert(row>=32 && detail>=19)

    const area={top:7,left:43,width,height}
    const ceiling=area.top+pad+row+gap+detail+6
    const keys=Math.min(112,Math.floor((width-(dock?102:88))/4),
      Math.max(Math.min(62,height*.25),Math.min(height*.234,width*.1145)))
    const controlTop=area.top+height-keys-Math.max(7,height*.02)
    const ground=Math.min(area.top+height*.817,controlTop-Math.max(11,height*.04))
    const f=pitchFit(area,ground,ceiling)
    const y=v=>f.top+f.ballY(v)*f.scale
    // The upper edge of the ball must clear the texts at peak height.
    assert(y(19)-19*f.scale>=ceiling-1e-6)
    assert(f.top+445*f.scale+7*f.scale<controlTop)
    assert(f.left>=area.left+7 && f.left+960*f.scale<=area.left+width-7)
    assert(Math.abs(f.left+480*f.scale-area.left-width/2)<1e-6)
    for(let v=19;v<208;v+=5)assert(y(v+1)>y(v))
    for(const v of [208,218,297,350,426,445])assert.equal(f.ballY(v),v)
    count++
  }
}
console.log('PASS',count,'safe-area layouts, status lanes, high shots, goals and controls')
