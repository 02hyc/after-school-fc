import {existsSync} from 'node:fs'

// The Pages mirror uses docs/; a packaged server and the Sites project use dist/.
const engine = new URL(existsSync(new URL('../dist/match.js', import.meta.url)) ? '../dist/' : '../docs/', import.meta.url)
const load = name => import(new URL(name + '.js', engine))
const {Match} = await load('match')
const {legacyTrait, matchTeams, ratings} = await load('strength')
const {venue, groundOf} = await load('grounds')
const {profiles} = await load('profiles')

const validIndex = (index, list) => Number.isInteger(index) && index >= 0 && index < list.length
export const validPick = ({team, person}) => validIndex(team, ratings) && validIndex(person, profiles)
export const HZ = 60
const frameMs = 1000 / HZ
const neutral = () => ({mask:0, down:0, aim:0, at:0, n:0})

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
  constructor(players) {
    const ids = players.map(p => p.person)
    const teams = players.map(p => p.team)
    const {key, climate} = venue(groundOf(ids[0]))
    this.start = {t:'start', players, key, climate, wait:3000}
    this.game = new Match(1, teams.map(legacyTrait), false, matchTeams(teams, null, climate, 0, false))
      .setRoster(ids, climate)
    this.tick = 0
    this.countdown = 3 * HZ
    this.paused = false
    this.inputs = [neutral(), neutral()]
    this.ack = [0, 0]
  }

  input(side, n, mask, now) {
    const input = this.inputs[side]
    if (this.paused || n <= input.n) return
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
    if (this.paused || this.game.phase === 'end') return null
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
    return this.tick % 2 && !events.length ? null : this.frame(events)
  }

  frame(events = []) {
    return {t:'frame', tick:this.tick, ack:[...this.ack], state:this.game.snapshot(),
      held:[...this.game.held], events, wait:Math.round(this.countdown * frameMs), paused:this.paused}
  }
}
