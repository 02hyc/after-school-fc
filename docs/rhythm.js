// One burst per side, timed in live-ball seconds. Waiting for
// a restart, a replay, pausing and holding a movement key never charge it.
export const awakening={duration:8,speed:1.16,shot:1.16,reload:.8,grip:1.25,cooldown:2}
export const awakeningText='8 秒 · 跑速和直射球速 +16%，出脚间隔 −20%，球技冷却速度翻倍'
const safe=(n,max)=>Number.isFinite(n)?Math.min(max,Math.max(0,n)):0
export function rhythmState(raw){
  return [0,1].map(i=>{
    const row=raw?.[i]
    const used=row?.used===true
    return {used,seconds:used?safe(row.seconds,awakening.duration):0,energy:used?0:safe(row?.energy,100),
      skills:Math.floor(safe(row?.skills,999)),shots:Math.floor(safe(row?.shots,999)),
      guard:safe(row?.guard,.65)}
  })
}
function gain(row,amount){
  if(!row.used)row.energy=Math.min(100,row.energy+amount)
}
export function charge(match,type,i,source){
  if(!match.roster)return
  const row=match.rhythm[i]
  if(type==='goal')gain(match.rhythm[1-i],12)
  if(type==='power'&&match.rhythm[source])gain(match.rhythm[source],8)
  if(type==='post'&&match.rhythm[match.lastTouch])gain(match.rhythm[match.lastTouch],6)
  if(!row)return
  if(type==='skill'){row.skills++;gain(row,10)}
  if(type==='kick'){row.shots++;gain(row,6)}
  if(type==='hit'&&!row.guard&&(i?match.ball.x>730:match.ball.x<230)){
    row.guard=.65
    gain(row,9)
  }
}
export function tickRhythm(match,dt){
  if(!match.roster)return
  for(let i=0;i<2;i++){
    const row=match.rhythm[i]
    row.guard=Math.max(0,row.guard-dt)
    if(row.seconds>0&&match.players[i].power?.type!=='freeze')row.seconds=Math.max(0,row.seconds-dt)
    if(!row.used&&row.energy>=100&&match.players[i].power?.type!=='freeze'){
      row.used=true;row.energy=0;row.seconds=awakening.duration
      match.formState.players[i].cooldown=0
      match.players[i].ready=0
      if(match.players[i].hero==='rea'&&match.players[i].power?.type==='slow'){
        match.players[i].power=null
        match.emit('immune',i,match.players[i],{kind:'slow',cleared:true})
      }
      match.emit('awaken',i,match.players[i])
    }
  }
}
