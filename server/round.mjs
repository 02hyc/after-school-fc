import {existsSync} from 'node:fs'
import {Shootout} from './shootout.mjs'

// The Pages mirror uses docs/; a packaged server and the Sites project use dist/.
const engine = new URL(existsSync(new URL('../dist/match.js', import.meta.url)) ? '../dist/' : '../docs/', import.meta.url)
const load = name => import(new URL(name + '.js', engine))
const {Match} = await load('match')
const {legacyTrait, ratings} = await load('strength')
const {defaultRules,validRules,friendVenue,friendTeams} = await load('friend-rules')
export {defaultRules,validRules}
const {profiles} = await load('profiles')

const validIndex = (index, list) => Number.isInteger(index) && index >= 0 && index < list.length
export const validPick = ({team, person}) => validIndex(team, ratings) && validIndex(person, profiles)
export const HZ = 60
const frameMs = 1000 / HZ
const neutral = () => ({mask:0, down:0, aim:0, at:0, n:0})

// An invitation to a shootout starts on kick one. There is no open-play
// simulation, countdown or synthetic 0-0 match to settle in this room.
export class ShootoutRound {
  constructor(players,rules,matchId,now){
    const {key,climate}=friendVenue(players,rules)
    this.start={t:'start',mode:'shootout',matchId,players,key,climate,rules,wait:0}
    this.shootout=new Shootout(now,[0,0],matchId)
  }
  get done(){return this.shootout.finished}
  step(now){
    if(this.done)return null
    const packet=this.shootout.step(now)
    if(!this.done)return packet
    const {matchId,pens,shots}=this.shootout
    return {t:'penaltyEnd',matchId,pens,shots,winner:pens[0]>pens[1]?0:1}
  }
}

// Both controllers are always present, even when idle. Omitting player 2
// would cause Match.step() to hand the controller to the CPU.
function read(input, held, now) {
  if (now - input.at > 500) input.mask = input.down = 0
  const buttons = input.mask | input.down
  const dir = input.down & 8 ? input.aim : input.mask
  // Keep a short down/up and a release/re-press in the same network tick.
  if (input.down & 4) held.jump = false
  if (input.down & 8) held.kick = false
  input.down = 0
  return {left:!!(dir & 1), right:!!(dir & 2), jump:!!(buttons & 4), kick:!!(buttons & 8)}
}

export class Round {
  constructor(players,rules=defaultRules,matchId=1) {
    this.rules=rules
    this.period=0
    this.shootout=null
    this.ids=players.map(p=>p.person)
    const teams = players.map(p => p.team)
    const {key,climate}=friendVenue(players,rules??defaultRules)
    this.levels=friendTeams(players,rules,climate)
    this.start={t:'start',mode:'match',matchId,players,key,climate,wait:3000,rules}
    // A legacy room keeps the old golden-goal rule for old clients.
    this.game=new Match(1,teams.map(legacyTrait),!!rules,this.levels).setRoster(this.ids,climate)
    this.tick = 0
    this.countdown = 3 * HZ
    this.paused = false
    this.inputs = [neutral(), neutral()]
    this.ack = [0, 0]
  }

  get done(){
    return this.shootout?this.shootout.finished:this.game.phase==='end'
  }

  nextHalf(){
    const prev=this.game
    this.period++
    this.game=new Match(1,prev.traits,true,this.levels).setRoster(this.ids,this.start.climate)
    this.game.time=10
    this.game.score=[...prev.score]
    this.game.rhythm=prev.rhythm
    this.game.history=prev.history
    this.game.formState.players.forEach((p,i)=>{p.cooldown=prev.formState.players[i].cooldown})
    this.inputs=[neutral(),neutral()]
    this.countdown=2*HZ
    return this.frame()
  }

  input(side, n, mask, now) {
    const input = this.inputs[side]
    if (this.paused || this.shootout || n <= input.n) return
    const pressed = (mask & ~input.mask) & 12
    if (pressed & 8) input.aim = mask & 3
    input.down |= pressed
    input.mask = mask
    input.at = now
    input.n = n
  }

  setPaused(value) {
    this.paused = value
    for (const input of this.inputs) input.down = input.mask = 0
    return this.frame()
  }

  step(now) {
    if(this.paused||this.done)return null
    if(this.shootout){
      const message=this.shootout.step(now)
      if(!this.shootout.finished)return message
      const pens=this.shootout.pens
      return {...this.frame([{type:'end',player:pens[0]>pens[1]?0:1}]),pens}
    }
    this.tick++
    if (this.countdown > 0) {
      this.countdown--
      return this.tick % 2 ? null : this.frame()
    }
    const keys = this.inputs.map((input, side) => {
      this.ack[side] = input.n
      return read(input, this.game.held[side], now)
    })
    const events = this.game.step(1 / HZ, keys[0], keys[1])
    if(this.rules&&this.game.phase==='end'){
      const tied=this.game.score[0]===this.game.score[1]
      if(this.period===1||(this.period===0&&tied&&this.rules.extraTime))return this.nextHalf()
      if(tied&&this.rules.penalties){
        this.shootout=new Shootout(now,this.game.score,this.start.matchId)
        return this.shootout.packet(now)
      }
    }
    return this.tick % 2 && !events.length ? null : this.frame(events)
  }

  frame(events = []) {
    return {t:'frame',period:this.period,tick:this.tick, ack:[...this.ack], state:this.game.snapshot(),
      held:[...this.game.held], events, wait:Math.round(this.countdown * frameMs), paused:this.paused}
  }
}
