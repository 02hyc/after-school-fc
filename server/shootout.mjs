import {randomInt} from 'node:crypto'

const pickMs=15_000, revealMs=1600

// The first five pairs can end early. After that both sides must take
// the same number of kicks before a one-goal lead counts.
function decided(count,[a,b]){
  if(count>=10)return count%2===0&&a!==b
  return a>b+5-Math.floor(count/2)||b>a+5-Math.ceil(count/2)
}

export class Shootout {
  constructor(now,score,matchId){
    this.score=[...score]
    this.matchId=matchId
    this.turn=0
    this.shots=[]
    this.pens=[0,0]
    this.finished=false
    this.begin(now)
  }

  begin(now){
    this.picks=[null,null]
    this.result=null
    this.until=now+pickMs
    this.nextUpdate=now+1000
  }

  packet(now){
    return {
      t:'penalty',matchId:this.matchId,turn:this.turn,score:this.score,
      shots:[...this.shots],pens:[...this.pens],phase:this.result?'reveal':'pick',
      locked:this.picks.map(dir=>dir!==null),remaining:Math.max(0,Math.ceil(this.until-now)),
      result:this.result
    }
  }

  pick(side,{matchId,turn,dir},now){
    if(this.finished||this.result||now>=this.until||matchId!==this.matchId||
       turn!==this.turn||this.picks[side]!==null||![-1,0,1].includes(dir))return null
    this.picks[side]=dir
    // No direction is sent until both players have committed.
    return this.picks[1-side]===null?this.packet(now):this.reveal(now)
  }

  reveal(now){
    const shooter=this.turn%2
    const shot=this.picks[shooter]??randomInt(-1,2)
    const dive=this.picks[1-shooter]??randomInt(-1,2)
    const goal=shot!==dive
    this.pens[shooter]+=Number(goal)
    this.shots.push(Number(goal))
    this.result={shooter,shot,dive,goal}
    this.until=now+revealMs
    return this.packet(now)
  }

  step(now){
    if(this.finished)return null
    if(now>=this.until){
      if(!this.result)return this.reveal(now)
      if(decided(this.shots.length,this.pens)){
        this.finished=true
        return null
      }
      this.turn++
      this.begin(now)
      return this.packet(now)
    }
    if(!this.result&&now>=this.nextUpdate){
      this.nextUpdate=now+1000
      return this.packet(now)
    }
    return null
  }
}
