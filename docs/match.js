import {beatReady,adjustRun, specialShot, talents, useTalent, kickReach, pickupRadius} from './talents.js?v=1.14.0'
import {hostileItem, itemProfile, itemRadius, itemStats} from './items.js'
import {climates} from './grounds.js?v=bands42'
import {awakening,rhythmState,charge,tickRhythm} from './rhythm.js?v=items'
import {adjustJump, adjustTarget, observeShot, readPattern, shotHistory} from './reading.js'
import {rules,groundEffect,variantShot,rebound,afterKick,intercept,beforeContact,beforeFlight,pulse,onRestart,midline,early,wall,atWall} from './variants.js?v=1.14.0'

// Coordinates are in stadium units. The simulation runs independently of the display.
const WIDTH = 960, FLOOR = 445, MOUTH = 74, BAR = 297, R = 19
const MIN_X = 33, MAX_X = WIDTH - MIN_X, HEAD = 59, HEAD_R = 31
const RECOVERY = .30, AIM_MEMORY = .14
const LANDING_FACTOR = {mayuri:.58, yuji:.70, nozomi:.75, nyamu:.64}
const RELOAD_FACTOR = {kazusa:.78, kirito:.84, taki:.82}
const STEP = 1 / 180, G = 1260, RUN = 292, JUMP = 476, PLAYER_G = 1580
const BALL_DRAG = .99952
// A shot still moves less than half a ball radius per physics step.
const BALL_LIMIT = 1540
const bound = (n, a, b) => Math.max(a, Math.min(b, n))
const approach = (a, b, amount) => a + bound(b - a, -amount, amount)
const random = (a, b) => a + Math.random() * (b - a)
const side = i => i ? -1 : 1
const TRAITS = ['speed', 'strike', 'jump']
const POWERS = ['speed', 'slow', 'freeze', 'strike']
const JUMP_BUFFER = .14, SHOT_BUFFER = .16
const rating = v => bound(((Number.isFinite(v) ? v : 80) - 60) / 39, 0, 1)

// Compute these once, after the fixture's home, conditions and form adjustments.
// A rated side replaces the old single trait on BOTH controllers.
function attributes(team) {
  const pace = rating(team.pace), shot = rating(team.shot)
  const air = rating(team.air), defense = rating(team.defense)
  return {
    speed: .86 + .30 * pace,
    acceleration: .86 + .28 * pace,
    strike: .87 + .29 * shot,
    reload: .314 - .072 * shot,
    jump: .94 + .12 * air,
    header: .84 + .32 * air,
    recovery: .36 - .16 * defense,
    braking: .84 + .35 * defense
  }
}

function factor(p, type) {
  const base = p.attributes ? p.attributes[type] : p.trait === type ? 1.07 : 1
  if (type === 'speed') {
    if (p.power?.type === 'slow') return base * itemStats.slow
    if (p.power?.type === 'speed') return base * itemStats.speed
  }
  return base
}

function shotVector(kind, i, p, b) {
  const dir = side(i), up = p.y - b.y
  let vx, vy
  const distance = Math.abs(b.x - (i ? MOUTH : WIDTH - MOUTH))
  const power = factor(p, 'strike')
  if (kind === 'drive') {
    vx = dir * 920 * power
    vy = up < 30 ? -74 : 112
  } else if (kind === 'lob') {
    // Compensate for drag so the ball drops back down near the goalmouth.
    const lift = p.attributes ? 1 + (power - 1) * .55 : 1
    // From close range there is room to hang the ball over the keeper.
    const close = p.attributes && distance < 420
    const flight = close ? 1.09 : bound((.63 + distance / 1420) / lift, .77, 1.13)
    vx = dir * bound(distance * (1 + .044 * flight) / flight, close ? 135 : 224, 478 * lift)
    const target = close ? bound(323 + 11200 / distance, 348, 390) : 327
    vy = (target - b.y) / flight - G * (flight + STEP) / 2
  } else if (kind === 'volley') {
    vx = dir * 812 * power
    vy = p.y > FLOOR - 25 ? -275 : bound(125 + p.vy * .28 - up, -90, 296)
  } else {
    vx = dir * 643 * power
    vy = -459 - up * .64
  }
  return {vx, vy}
}

// Launch and the set-piece preview share the same bounds and modifiers.
// Keep a lob's intended landing spot rather than multiplying its range.
function finishShot(match,i,kind,vector,preview=false,cpu=false) {
  const actual=variantShot(match,i,kind,vector,preview,shotVector)??specialShot(match,i,kind,vector,preview)
  if(actual!=='lob'){
    // A skill can replace the original vector. Apply Strong Shot exactly
    // once, to the resulting shot, before the shared safety cap.
    if(match.players[i].power?.type==='strike')vector.vx*=itemStats.strike
    if(match.rhythm[i].seconds>0)vector.vx*=awakening.shot
  }
  vector.vx=bound(vector.vx,-BALL_LIMIT,BALL_LIMIT)
  if(vector.targetY!==undefined){
    // Invert the fixed-step drag to aim at the mouth without homing in flight.
    const b=match.ball, distance=Math.max(0,((i?MOUTH:WIDTH-MOUTH)-b.x)*side(i))
    const flight=Math.max(.15,STEP*Math.log1p((BALL_DRAG-1)*distance/(STEP*Math.abs(vector.vx)))/Math.log(BALL_DRAG))
    vector.vy=(vector.targetY-b.y)/flight-G*(flight+STEP)/2
    delete vector.targetY
  }
  vector.vy=bound(vector.vy,-790,790)
  if(cpu && match.cpu.power<1){
    vector.vx*=match.cpu.power
    if(vector.vy<0)vector.vy*=Math.sqrt(match.cpu.power)
  }
  return actual
}

// Saved IDs are stable. 3 is reserved for two human controllers.
const mix = (low, high, t) => low + (high - low) * t
function competitive(level, pressure) {
  const blend = (a,b) => mix(a,b,pressure)
  return {
    level, pressure, anticipate:level>=2, master:level===2.5,
    delay:blend(.265,.091), speed:blend(.70,.97), error:blend(55,10),
    jump:blend(.42,.91), shot:blend(.54,.97), power:blend(.82,1),
    loft:blend(.45,1), finish:blend(.17,1)
  }
}
const SKILL = [
  {level:-1, delay:.53, speed:.44, error:96, jump:.10, shot:.23, power:.62, loft:0,   finish:0},
  {level: 0, delay:.43, speed:.54, error:82, jump:.19, shot:.32, power:.68, loft:.06, finish:0},
  competitive(1, .07),
  competitive(1.5, .30),
  competitive(2, .52),
  competitive(2.5, .92)
]
const skillIds = SKILL.map(s=>s.level)
const cpuSkill = level => SKILL.find(s => s.level === level)

// Expert decisions spend fractional chances on eligible plays. For example,
// at .75 willingness the CPU takes three of four opportunities, without a
// run of random misses. Offset each decision so the misses do not coincide.
const initialCadence = {kick:.54, jump:.49, lob:.64, drive:.52, corner:.56, restart:.40, lowRestart:.24}
function attempt(cadence, action, chance) {
  if (!cadence) return Math.random() < chance
  const total = cadence[action] + bound(chance, 0, 1)
  cadence[action] = total % 1
  return total >= 1
}
function expertState(match) {
  if (!match.plan || !match.cpu.anticipate) return null
  match.ai.cadence ??= {...initialCadence, lastHigh:false}
  return match.ai.cadence
}
function savedCadence(state) {
  if (!state) return null
  const result = {lastHigh:flag(state.lastHigh)}
  for (const key of Object.keys(initialCadence)) result[key] = number(state[key], 0, 1)
  return result
}

// Defensive line when the other team controls the ball, preferred shooting
// distances for low drives and lobs, and willingness to contest high balls.
const STYLES = {
  press:   {line: 482, space: 92,  drive: .27, lob: .37, jump: .08},
  counter: {line: 636, space: 158, drive: .44, lob: .40, jump: 0},
  block:   {line: 710, space: 182, drive: .19, lob: .53, jump: -.04},
  control: {line: 586, space: 129, drive: .14, lob: .70, jump: -.08},
  direct:  {line: 556, space: 115, drive: .62, lob: .31, jump: 0},
  aerial:  {line: 623, space: 144, drive: .12, lob: .65, jump: .21}
}

function tactics(team, skill) {
  const {level,pressure}=skill
  const style = STYLES[team.style] || STYLES.control
  const quality = rating(team.overall) * .6 + rating(team.defense) * .4
  const edge=quality-.5
  if(level<=0){
    return {
      style, reading:level<0 ? 0 : .12+.28*quality,
      speed:skill.speed+.12*edge, delay:skill.delay-.085*edge,
      error:skill.error-24*edge,
      shoot:skill.shot+.14*(rating(team.shot)-.5),
      jump:bound(skill.jump+.12*(rating(team.air)-.5)+style.jump*.4,.06,.70)
    }
  }
  // Blend the *actual* club-specific decisions, not just the generic
  // controller defaults. Every club keeps its own style across levels.
  const blend = (a,b) => mix(a,b,pressure)
  const topRead = bound(.42 * quality + .61, 0, 1)
  const shot = rating(team.shot), air = rating(team.air)
  const speed = blend(.70+.12*edge,.70+.30*topRead)
  const delay = blend(.265-.085*edge,.262-.20*topRead)
  const expert = skill.anticipate
  const jump = blend(bound(.42+.12*(air-.5)+style.jump*.4,.06,.70),
                     bound(.25+topRead*.54+.17*air+style.jump,.15,.98))
  // Teams already differ in physical pace. A narrower band for the CPU
  // controller limits compounding team, weather and player modifiers.
  return {
    style:expert ? {...style, line:mix(590,style.line,.55), space:mix(135,style.space,.55)} : style,
    reading:blend(.19+.42*quality,topRead),
    speed:skill.master ? mix(.965,speed,.4) : expert ? mix(.86,speed,.4) : speed,
    delay:skill.master ? mix(.10,delay,.35) : expert ? mix(.152,delay,.4) : delay,
    error:blend(55-24*edge,61-55*topRead),
    shoot:blend(.54+.14*(shot-.5),bound(.41+topRead*.46+.14*shot,.44,.99)),
    jump:skill.master ? mix(.92,jump,.55) : jump
  }
}

// Predict the next descending header from the observed parabola. No controller
// state or future player actions enter this estimate.
function descent(b, height) {
  const speed2 = b.vy * b.vy + 2 * G * (height - b.y)
  return speed2 < 0 ? 0 : Math.max(0, (Math.sqrt(speed2) - b.vy) / G)
}
function travel(b, t) {
  return b.x + b.vx * t * (1 - .0432 * t)
}

// Only copy known simulation fields. Saved data never supplies methods or CPU rules.
function check(ok) {
  if (!ok) throw new Error('Invalid match snapshot')
}
function number(value, low = -1e8, high = 1e8) {
  check(Number.isFinite(value) && value >= low && value <= high)
  return value
}
function choice(value, allowed) {
  check(allowed.includes(value))
  return value
}
const flag = x => choice(x, [true, false])
const team = x => choice(x, [0, 1, null])
const direction = x => choice(x, [-1, 0, 1])
function pair(values) {
  check(Array.isArray(values) && values.length === 2)
  return [values[0], values[1]]
}
function power(item) {
  if (item === null) return null
  const effect={type: choice(item.type, POWERS), life: number(item.life, 0, 6)}
  if (item.total !== undefined) {
    check(hostileItem(effect.type))
    effect.total=number(item.total,Math.max(.01,effect.life),effect.type==='slow'?1.2:1)
  }
  return effect
}

// Match snapshots are used by both local saves and authoritative room frames.
// Copy only known fields. A pre-1.14 save simply has none of these effects.
function flightEffect(effect) {
  if (effect == null) return null
  const i = choice(effect.i, [0, 1])
  const type = effect.type
  switch (type) {
    case 'sevenths': case 'flip':
      return {type, i, x:number(effect.x, 0, WIDTH)}
    case 'pause':
      return {type, i, time:number(effect.time, 0, rules.delay),
        vx:number(effect.vx, -BALL_LIMIT, BALL_LIMIT), vy:number(effect.vy, -790, 790)}
    case 'pierce':
      return effect.used === true ? {type,i,used:true,time:number(effect.time,0,.28)}
        : {type,i,used:flag(effect.used)}
    case 'trap':
      return {type,i,time:number(effect.time,0,.18),release:flag(effect.release),aim:direction(effect.aim)}
    case 'dango':
      return {type,i,beat:choice(effect.beat,[0,1])}
    case 'slam':
      return {type,i}
    default:
      throw new Error('Invalid ball effect')
  }
}

const timers = {listen:1.12, phrase:rules.phrase, encore:rules.encoreTime,
  flashWindow:rules.grace, barrier:rules.wallTime+.3, clock:rules.anchorLife+.35,
  firstBeat:rules.anonWindow, reprise:rules.reprise+.8}
const extraTimers = Object.keys(timers)

// Only transmit additional fields once a move uses them.
function skillState(p) {
  const s = {
    cooldown: number(p.cooldown ?? 0, 0, 6),
    rush: number(p.rush ?? 0, 0, .5),
    dash: number(p.dash ?? 0, 0, .85),
    watch: number(p.watch ?? 0, 0, .96),
    follow: number(p.follow ?? 0, 0, .72)
  }
  for (const key of extraTimers) {
    if (p[key] !== undefined) s[key]=number(p[key],0,timers[key])
  }
  if (s.clock || p.anchor !== undefined) s.anchor=number(p.anchor,MIN_X,MAX_X)
  if (s.barrier || p.wallX !== undefined) s.wallX=number(p.wallX,0,WIDTH)
  if (s.listen || s.encore || p.beats !== undefined) s.beats=choice(p.beats,[0,1,2])
  return s
}

// All the timers use live ball time; a goal stops the clock and breaks combos.
function formState(state) {
  const old = state ? pair(state.players) : [{}, {}]
  return {
    bounce: number(state?.bounce ?? 0, 0, .4),
    players: old.map(skillState)
  }
}
function rosterIds(ids) {
  return pair(ids).map(id => {
    check(Number.isInteger(id) && id >= 0 && id < talents.length)
    return id
  })
}
function matchState(s) {
  const traits = pair(s.traits).map(t => choice(t, TRAITS))
  const phase = choice(s.phase, ['play', 'goal', 'end'])
  const time = number(s.time, 0, 60), overtime = flag(s.overtime), allowDraw = flag(s.allowDraw)
  const score = pair(s.score).map(n => {
    check(Number.isSafeInteger(n) && n >= 0 && n < 1000)
    return n
  })
  const scorer = team(s.scorer), delay = number(s.delay, -STEP, 1.65)
  const tied = score[0] === score[1]
  if (overtime) check(!allowDraw && !time && tied === (phase === 'play'))
  if (phase === 'play') check(time || overtime)
  if (phase === 'end') check(!time && (!tied || allowDraw))
  if (phase === 'goal') check(scorer !== null && score[scorer] > 0 && delay > 0)
  const b = s.ball, ai = s.ai
  const restart = s.restart === null ? null : {
    player: choice(s.restart.player, [0, 1]), life: number(s.restart.life, 0, 4)
  }
  if (restart) check(phase === 'play' && restart.player === 1 - scorer && scorer !== null &&
    b.vx === 0 && b.vy === 0 && b.y === FLOOR - R && b.x === (restart.player ? 645 : 315))
  return {
    traits, phase, time, overtime, allowDraw, score, scorer, delay, restart,
    history: shotHistory(s.history),
    roster: s.roster ? rosterIds(s.roster) : null,
    climate: choice(s.climate ?? 'clear', Object.keys(climates)),
    formState: formState(s.formState),
    rhythm: rhythmState(s.rhythm),
    acc: number(s.acc, -1e-9, phase === 'end' ? .1 : STEP),
    lastTouch: team(s.lastTouch), nextPickup: number(s.nextPickup, 0, 9),
    sinceContact: number(s.sinceContact, 0), crowded: number(s.crowded, 0),
    pop: number(s.pop, -1e8, .13), duel: number(s.duel, 0),
    netTime: number(s.netTime, 0), barCooldown: number(s.barCooldown, -1e8, .11),
    pickup: s.pickup === null ? null : {
      ...power(s.pickup), x: number(s.pickup.x, 0, WIDTH), y: number(s.pickup.y, 0, FLOOR)
    },
    ball: {
      ...(b.effect == null ? {} : {effect:flightEffect(b.effect)}),
      x: number(b.x, 0, WIDTH), y: number(b.y, 0, FLOOR), vx: number(b.vx, -1600, 1600),
      vy: number(b.vy, -1600, 1600), angle: number(b.angle), spin: number(b.spin)
    },
    ai: {
      cadence: savedCadence(ai.cadence),
      think: number(ai.think, 0, 1.5), drive: flag(ai.drive), dir: direction(ai.dir), shoot: flag(ai.shoot),
      lob: flag(ai.lob), jumpWait: number(ai.jumpWait, -1e8, 1),
      jumpRead: number(ai.jumpRead ?? 0, 0, 7)
    },
    players: pair(s.players).map((p, i) => ({
      x: number(p.x, 0, WIDTH), y: number(p.y, 0, FLOOR),
      vx: number(p.vx, -1600, 1600), vy: number(p.vy, -1600, 1600),
      recovery: number(p.recovery, 0, .36), aim: direction(p.aim),
      aimLife: number(p.aimLife, 0, AIM_MEMORY), strikeDir: direction(p.strikeDir),
      dir: direction(p.dir), trait: choice(p.trait, [traits[i]]), power: power(p.power),
      kick: number(p.kick, 0, 1), swing: number(p.swing, 0, .235), struck: flag(p.struck),
      ready: number(p.ready, -1e8, .325), immunity: number(p.immunity, -1e8, .13),
      jumpBuffer: number(p.jumpBuffer, -1e8, .14), shotBuffer: number(p.shotBuffer, -1e8, .16)
    }))
  }
}

export class Match {
  constructor(difficulty = 1, traits = ['speed', 'jump'], allowDraw = false, teams = null) {
    this.cpu = cpuSkill(difficulty) || cpuSkill(1)
    this.traits = traits
    this.allowDraw = allowDraw
    this.scorer = null
    this.delay = 0
    this.nextPickup = random(4, 6)
    this.pickup = null
    this.time = 60
    this.overtime = false
    this.score = [0, 0]
    this.events = []
    this.history = []
    this.acc = 0
    this.rhythm = rhythmState()
    this.serve()
    this.setTeams(teams)
  }

  // Fixture profiles belong to the tournament/quick-game state. Reattach them
  // after restore without re-serving, changing the clock or resetting a swing.
  setTeams(teams = null, difficulty) {
    if (difficulty !== undefined) this.cpu = cpuSkill(choice(difficulty, skillIds))
    this.attributes = teams ? teams.map(attributes) : null
    this.opponent = teams?.[1]
    this.plan = this.opponent ? tactics(this.opponent, this.cpu) : null
    this.players.forEach((p, i) => { p.attributes = this.attributes?.[i] })
    return this
  }

  // Paused matches keep their ball, score, bonuses, training and clocks.
  setDifficulty(level) {
    const next=cpuSkill(choice(level,skillIds))
    if(next===this.cpu)return this
    this.cpu=next
    this.plan=this.opponent?tactics(this.opponent,next):null
    if(level<0)this.history=[]
    if(!this.restart){
      this.ai.shoot=this.ai.drive=this.ai.lob=false
      this.ai.dir=0
      this.ai.think=this.plan?.delay??next.delay
      this.players[1].jumpBuffer=0
    }
    return this
  }

  setRoster(ids, climate = 'clear') {
    this.roster = ids ? rosterIds(ids) : null
    this.climate = choice(climate, Object.keys(climates))
    this.players.forEach((p,i) => { p.hero = talents[this.roster?.[i]]?.key })
    return this
  }

  landingHint(i = 0) {
    const b = this.ball
    if (this.players[i].hero !== 'kurisu' || this.phase !== 'play' || this.restart || b.y >= FLOOR - R - 22)
      return null
    const t = descent(b, FLOOR - R), x = travel(b, t)
    // A bar, wall or ceiling can invalidate the predicted landing.
    if (x < MOUTH+R || x > WIDTH-MOUTH-R || (b.vy < 0 && b.y-b.vy*b.vy/(2*G) < R)) return null
    return x
  }

  snapshot() {
    return {version: 2, difficulty: this.cpu.level, ...matchState(this)}
  }

  static restore(snapshot) {
    check(snapshot?.version === 1 || snapshot?.version === 2)
    if (snapshot.version === 1) {
      // Keep legacy scores, clocks, ball and players. A retired jump pickup
      // becomes a speed pickup; the permanent jump trait is unchanged.
      function upgrade(item) {
        if (!item) return item
        const type = choice(item.type, TRAITS)
        return {...item, type: type === 'jump' ? 'speed' : type, life: Math.min(4, number(item.life, 0, 5))}
      }
      snapshot = {
        ...snapshot, restart: null, ai: {...snapshot.ai, drive: false},
        pickup: upgrade(snapshot.pickup),
        players: pair(snapshot.players).map(p => ({
          ...p, power: upgrade(p.power), recovery: 0, aim: 0, aimLife: 0, strikeDir: p.dir
        }))
      }
    }
    const cpu = cpuSkill(choice(snapshot.difficulty, skillIds))
    const state = matchState(snapshot)
    // A resume is not a new serve. Do not replay the last frame's events or
    // trigger queued taps after the user has lifted their fingers.
    for (const p of state.players) {
      p.jumpBuffer = Math.min(p.jumpBuffer, 0)
      p.shotBuffer = Math.min(p.shotBuffer, 0)
    }
    return Object.assign(Object.create(Match.prototype), state, {cpu, held: [{}, {}], events: []})
      .setRoster(state.roster,state.climate)
  }

  serve(scorer) {
    const previous = this.formState
    this.formState = formState()
    if (scorer != null && previous)
      this.formState.players.forEach((f,i) => { f.cooldown = previous.players[i].cooldown })
    this.scorer = scorer ?? null
    this.phase = 'play'
    this.restart = scorer == null ? null : {player: 1 - scorer, life: 4}
    this.lastTouch = null
    this.players = [0, 1].map(i => ({
      x: i ? 754 : 206, y: FLOOR, vx: 0, vy: 0, kick: 0, dir: 0,
      attributes: this.attributes?.[i],
      hero: talents[this.roster?.[i]]?.key,
      trait: this.traits[i], power: null, recovery: 0, aim: 0, aimLife: 0, strikeDir: 0,
      swing: 0, ready: 0, jumpBuffer: 0, shotBuffer: 0, struck: false, immunity: 0
    }))
    this.ball = {
      x: WIDTH / 2, y: 116, vx: random(50, 112) * (scorer == null ? (Math.random() < .5 ? -1 : 1) : side(scorer)),
      vy: 0, angle: 0, spin: 0
    }
    this.ai = {think: random(.1, .28), dir: 0, shoot: false, lob: false, drive: false,
      cadence:this.ai?.cadence ?? null,
      jumpWait: 0, jumpRead: this.ai?.jumpRead ?? 0}
    if (this.restart) {
      const i = this.restart.player
      this.ball.x = i ? 645 : 315
      this.ball.y = FLOOR - R
      this.ball.vx = 0
      this.players[i].x = this.ball.x - side(i) * 52
      this.ai.think = random(.83, 1.28)
    }
    this.sinceContact = 0
    this.crowded = 0
    this.pop = 0
    this.duel = 0
    this.netTime = 0
    this.barCooldown = 0
    if (!this.restart) this.held = [{}, {}]
  }

  emit(type, player, at = this.ball, extra = {}) {
    charge(this, type, player, extra.source)
    this.events.push({type, player, x: at.x, y: at.y, ...extra})
  }

  // A deflection releases Kirito's second swing; only a real follow-up
  // strike during the window spends the skill and triggers the UI.
  deflected(i) {
    rebound(this,i)
    const f = this.formState.players[i]
    if (f.watch <= 0) return
    f.watch = 0
    f.follow = .72
    this.players[i].ready = 0
  }

  // Both ground items and short-lived skills respect the same resistances
  // and input lock. Only a real pickup grants the collector item energy.
  applyPower(target,type,duration) {
    const p=this.players[target]
    const profile=itemProfile(type,p.hero,p.attributes?.resistant,this.rhythm[target].seconds>0)
    if (profile.immune) {
      this.emit('immune',target,p,{kind:type})
      return null
    }
    const life=duration===undefined?profile.seconds:duration*profile.seconds/profile.base
    p.power={type,life}
    if (duration!==undefined) p.power.total=life
    if (type==='freeze') {
      p.vx = p.vy = p.dir = p.swing = p.kick = p.ready = 0
      p.jumpBuffer = p.shotBuffer = p.immunity = 0
    }
    return profile
  }

  // Use live match time across serves so frequent goals cannot starve the pitch.
  updatePowers() {
    for (let i=0;i<2;i++) {
      const p=this.players[i]
      if (!p.power) continue
      p.power.life -= STEP
      if (p.power.life > 1e-9) continue
      const kind=p.power.type
      p.power=null
      if(kind==='freeze' && this.held[i].jump)p.jumpBuffer=JUMP_BUFFER
      this.emit('expired',i,p,{kind})
    }
    this.nextPickup -= STEP
    if (this.nextPickup <= 0) {
      this.nextPickup = random(5.5, 7.5)
      let x = random(255, 705)
      const y = random(218, 371)
      // Give the player a chance to see the icon before it can be collected.
      if (Math.hypot(this.ball.x - x, this.ball.y - y) < 100)
        x += this.ball.x < x ? 110 : -110
      this.pickup = {x, y, type: POWERS[Math.floor(random(0, POWERS.length))], life: 5}
    }
    const item = this.pickup, b = this.ball
    if (!item) return
    if ((item.life -= STEP) <= 1e-9) {
      this.pickup = null
    } else if (this.lastTouch !== null && Math.hypot(b.x - item.x, b.y - item.y) <= pickupRadius(this,this.lastTouch)) {
      const target = hostileItem(item.type) ? 1 - this.lastTouch : this.lastTouch
      const profile=this.applyPower(target,item.type)
      this.pickup=null
      if (!profile) return
      const extended=Math.hypot(b.x-item.x,b.y-item.y)>itemRadius.standard
      this.emit('power', target, item, {...profile,source:this.lastTouch,extended})
    }
  }

  clearPowers() {
    this.pickup = null
    for (const p of this.players) p.power = null
  }

  step(dt, input = {}, input2) {
    this.events = []
    if (this.phase === 'end') return this.events
    // Track held keys even during celebrations. Only a fresh press can take
    // a restart, so a held autorepeat cannot fire the moment a goal ends.
    const inputs = input2 ? [input, input2] : [input]
    inputs.forEach((keys, i) => {
      const p = this.players[i]
      const eligible = this.phase === 'play' && (!this.restart || this.restart.player === i)
      // A tap made inside the normal input buffer just before thawing
      // should still work. Earlier taps must not cause a delayed action.
      const lock=p.power?.type==='freeze'?p.power.life:0
      if (eligible && lock<=SHOT_BUFFER) {
        const dir = Number(!!keys.right) - Number(!!keys.left)
        if (dir) {
          p.aim = dir
          p.aimLife = AIM_MEMORY
        }
        if (keys.jump && !this.held[i].jump && lock<=JUMP_BUFFER) p.jumpBuffer=JUMP_BUFFER
        if (keys.kick && !this.held[i].kick) {
          p.shotBuffer = SHOT_BUFFER
          p.strikeDir = dir || (p.aimLife > 0 ? p.aim : 0)
        }
      }
      this.held[i] = {jump: keys.jump, kick: keys.kick}
    })
    this.acc += bound(dt, 0, .1)
    while (this.acc + 1e-10 >= STEP && this.phase !== 'end') {
      this.acc -= STEP
      if (this.phase === 'goal') {
        this.celebrate()
        continue
      }
      if (this.restart) {
        this.takeRestart(inputs)
        continue
      }
      tickRhythm(this, STEP)
      this.formState.bounce = Math.max(0, this.formState.bounce - STEP)
      this.sinceContact += STEP
      this.barCooldown -= STEP
      this.move(0, Number(!!input.right) - Number(!!input.left), input.kick)
      if (input2) {
        this.ai.lob = this.ai.drive = false
        this.move(1, Number(!!input2.right) - Number(!!input2.left), input2.kick)
      } else {
        this.decide()
        this.move(1, this.ai.dir, this.ai.shoot, this.plan?.speed ?? this.cpu.speed)
      }
      this.separate()
      this.advanceBall(!input2)
      if (this.phase === 'play') this.updatePowers()
      if (!this.overtime) {
        this.time = Math.max(0, this.time - STEP)
        if (this.time < .00001) this.time = 0
      }
      if (this.phase === 'play' && !this.time && !this.overtime) this.whistle()
    }
    return this.events
  }

  restartKind(keys = {}) {
    if (!this.restart) return null
    const i = this.restart.player, p = this.players[i]
    if (keys.jump || p.jumpBuffer > 0) return 'volley'
    const aim = Number(!!keys.right) - Number(!!keys.left) || (p.aimLife > 0 ? p.aim : 0)
    return !aim ? 'normal' : aim === side(i) ? 'drive' : 'lob'
  }

  previewLaunch(kind) {
    if (!this.restart) return null
    const i = this.restart.player
    const vector = shotVector(kind, i, this.players[i], this.ball)
    finishShot(this, i, kind, vector, true)
    return vector
  }

  previewShot(kind) {
    const launch=this.previewLaunch(kind)
    return launch && {vx:launch.vx,vy:launch.vy}
  }

  takeRestart(inputs) {
    const restart = this.restart, i = restart.player, p = this.players[i]
    const keys = inputs[i]
    restart.life -= STEP
    p.aimLife = Math.max(0, p.aimLife - STEP)
    p.jumpBuffer -= STEP
    // During the protected interval neither avatar moves, even when aiming.
    let dir = 0
    if (keys) {
      if (p.shotBuffer <= 0 && restart.life > 1e-9) return
      const kind = this.restartKind(keys)
      dir = kind === 'drive' ? side(i) : kind === 'lob' ? -side(i) : 0
      if (kind === 'volley') p.jumpBuffer = .14
    } else {
      this.ai.think -= STEP
      if (this.ai.think > 0 && restart.life > 1e-9) return
      const cadence = expertState(this)
      if (this.plan) {
        const {style, reading} = this.plan
        const lob = (.22 + style.lob * .52 + .12 * reading) * this.cpu.loft
        if (cadence) {
          // Never chain high set pieces; choose a drive or an arc in between.
          const high = attempt(cadence, 'restart', Math.min(.48,lob)) && !cadence.lastHigh
          dir = high ? 1 : attempt(cadence, 'lowRestart', style.drive*.95) ? -1 : 0
        } else {
          const draw = Math.random()
          dir = draw < lob ? 1 : draw < lob + style.drive * .62 ? -1 : 0
        }
      } else {
        const draw = Math.random()
        dir = draw < .37*this.cpu.loft ? 1 : draw < .37*this.cpu.loft+.31 ? -1 : 0
      }
      this.ai.think = .12
    }
    this.restart = null
    if (inputs.length === 1 && expertState(this)) this.ai.think = this.cpu.master ? this.plan.delay : .16
    else this.ai.think = this.plan ? this.plan.delay * random(.91, 1.31)
      : i ? .17 : this.cpu.anticipate ? .26 : random(.40, .73)
    onRestart(this,i)
    this.move(i, dir, true)
    this.shot(i, inputs.length === 1, true)
  }

  whistle() {
    const tied = this.score[0] === this.score[1]
    if (!tied || this.allowDraw) {
      this.phase = 'end'
      this.clearPowers()
      this.emit('end', tied ? null : this.score[0] > this.score[1] ? 0 : 1)
    } else {
      this.overtime = true
      this.emit('overtime')
    }
  }

  celebrate() {
    const b = this.ball
    this.delay -= STEP
    b.vy += G * STEP
    b.y += b.vy * STEP
    b.x += b.vx * STEP
    b.angle += b.spin * STEP
    if (b.x < R || b.x > WIDTH - R) {
      b.x = bound(b.x, R, WIDTH - R)
      b.vx *= -.18
    }
    b.x = this.scorer ? Math.min(b.x, MOUTH - R) : Math.max(b.x, WIDTH - MOUTH + R)
    if (b.y < BAR + R || b.y > FLOOR - R) {
      b.y = bound(b.y, BAR + R, FLOOR - R)
      b.vy *= -.38
    }
    b.spin *= .985
    for (const p of this.players) {
      p.vx = approach(p.vx, 0, 3100 * STEP)
      this.gravity(p)
      this.keepUnderBar(p)
      p.kick = Math.max(0, p.kick - 6 * STEP)
    }
    if (this.delay > 0) return
    if (!this.time) this.whistle()
    if (this.phase !== 'end') {
      this.serve(this.scorer)
      this.emit('serve', this.restart.player)
    }
  }

  decide() {
    const ai = this.ai, cpu = this.cpu, p = this.players[1], b = this.ball
    if(p.power?.type==='freeze'){
      ai.dir=0
      ai.drive=ai.lob=ai.shoot=false
      ai.think=0
      return
    }
    ai.jumpWait -= STEP
    ai.think -= STEP
    if (ai.think > 0) return
    if (this.plan) return this.readPlay()
    ai.think = cpu.delay * random(.8, 1.22)
    const defender = this.players[0]
    const gap = p.x - b.x
    const near = Math.abs(gap) < 155
    const prediction = bound(Math.abs(gap) / 1450, .035, .24)
    const futureX = b.x + b.vx * prediction
    const futureY = b.y + (b.vy + .5 * G * prediction) * prediction
    const high = futureY < FLOOR - 100
    const error = random(-1, 1) * cpu.error
    // Meet a travelling ball, but leave some distance for a shot or header.
    let target = futureX + (high ? 32 : 51) + error
    if (b.x < 425 && Math.abs(b.vx) > 130 && !near)
      target = Math.max(target, 522 + error)
    if (b.vx < -370 && !near && b.x < p.x) target = Math.max(target, 495)
    if (b.x > p.x + 28) target = b.x + 85
    target = bound(target, 98, MAX_X)
    // An expert backs off when the other player is lining up a volley.
    if (cpu.anticipate && gap > 65 && defender.y < FLOOR - 20 && b.x < 550 &&
        b.x > defender.x && b.x - defender.x < 140 && Math.abs(b.vx) > 35)
      target = Math.max(target, 620)
    const incomingLob = b.vx > 260 && b.y < 285 && b.vy < 350
    if (incomingLob && (cpu.anticipate || b.x > 530 || defender.x < MOUTH)) target = MAX_X - 49
    ai.dir = Math.abs(target - p.x) < 17 ? 0 : Math.sign(target - p.x)
    ai.shoot = gap > -66 && gap < 136 + Math.max(0, b.vx * .16) &&
      futureY > p.y - 134 && Math.random() < cpu.shot
    // A low drive passes under a jumping keeper. Otherwise mix lifted
    // shots and lobs, leaving some mistakes at lower skill levels.
    const hopping = defender.y < FLOOR - 12 || defender.recovery > .12
    ai.drive = hopping ? Math.random() < cpu.shot : Math.random() < .16
    ai.lob = !ai.drive && b.x - defender.x > 156 && b.x > 270 &&
      defender.y > FLOOR - 25 && Math.random() < cpu.loft * (.27 + cpu.shot * .24)
    const intercept = cpu.anticipate
      ? gap < 174 && gap > -20 && b.y > 115 && b.y < 309 && b.vx > 5 && b.vy < 405
      : Math.abs(futureX - p.x) < 110 && high && futureY > 95
    const chase = b.x > p.x + 40 && b.x < p.x + 175
    const contest = !cpu.anticipate && near && p.x - this.players[0].x < 163 && Math.random() < .16
    if (p.y === FLOOR && !p.recovery && ai.jumpWait <= 0 && (intercept || chase || contest) &&
        (!incomingLob || p.x > 771 || b.vy > 120)) {
      ai.jumpWait = random(.34, .88)
      if (Math.random() < cpu.jump) p.jumpBuffer = .1
    }
  }

  readPlay() {
    const {ai, ball: b, plan} = this
    const {reading, style} = plan
    const {master} = this.cpu
    const [rival, p] = this.players
    const cadence = expertState(this)
    ai.think = plan.delay * (cadence ? random(.988,1.012) : random(.84,1.16))
    // Learn a keeper's repeated jumps from visible play. Mix in a dipping
    // finish on later chances, while keeping a stationary keeper honest.
    ai.jumpRead = rival.x < 210 && rival.y < FLOOR - 19 ? 7 : Math.max(0, ai.jumpRead - ai.think)
    const gap = p.x - b.x, space = b.x - rival.x
    const speed = RUN * factor(p, 'speed') * plan.speed
    const error = random(-1, 1) * plan.error * (cadence ? .2 : 1) * (this.landingHint(1) === null ? 1 : .6)
    const arc = descent(b, 324)
    const high = arc > .04 && (b.y < 324 || b.vy < -290)
    const landing = travel(b, arc)
    const arriving = b.vx > 70
    const loose = Math.abs(b.vx) < 95 && b.y > 350
    const contested = gap < 110 && gap > -25
    const atOpponent = Math.abs(space) < 116 && !loose && !arriving
    // Stay goal-side of long clearances when the opposition is sitting deep.
    const lowBlock = bound((240 - rival.x) / 95, 0, 1)
    const line = style.line + lowBlock * Math.max(0, 690 - style.line) +
      Math.max(0, rival.x - 380) * .45
    const closing = Math.max(0, b.vx - p.vx)
    const wait = bound((gap - 47) / Math.max(90, speed + b.vx), .025, .26)
    let target = travel(b, wait) + 48

    if (high && arriving) {
      // Retreat as the lob rises. Hold the inside shoulder of the landing
      // point; don't drift under a high ball or chase it onto the net roof.
      target = bound(landing + 36, b.x + 30, 883)
      // Leave room to jump outside the crossbar. Meet deep lobs earlier
      // at full heading height, before the ball reaches the goal line.
      if (master && landing > WIDTH - MOUTH - 82) {
        const peak = FLOOR - HEAD - (JUMP * factor(p,'jump'))**2 / (2 * PLAYER_G)
        const t = descent(b, peak - HEAD_R)
        if (t > 0) target = Math.min(WIDTH - MOUTH - HEAD_R - 16, travel(b,t) + 24)
      }
    } else if (gap < -18) {
      target = b.x + 66
    } else if (!contested && (atOpponent || b.vx < -185)) {
      target = Math.max(line, b.x + style.space)
    } else if (high) {
      target = Math.max(landing + 39, Math.min(line, b.x + style.space))
    } else if (arriving && gap > 135) {
      // Don't abandon the goal to chase a clearance from the other half.
      target = Math.max(target, Math.min(line, p.x) - 26)
    }
    const pattern = readPattern(this.history, reading)
    const context = {gap, space, arriving, high, ball: b, rival}
    target = bound(adjustTarget(pattern, target, context) + error, 99, 905)
    const stop = p.x + p.vx * Math.abs(p.vx) / (2 * 3280 * p.attributes.braking)
    const travelTo = target - stop
    ai.dir = Math.abs(travelTo) > 10 + plan.delay * 16 ? Math.sign(travelTo) : 0

    // Start the swing just before contact, allowing for a moving ball and
    // the finite duration of the kick. Avoid wasting it as a high lob passes.
    const reachTime = master ? plan.delay + .035 : .16
    const meet = bound((gap - 60) / Math.max(closing, 1), 0, .18)
    const ballY = Math.min(FLOOR - R, b.y + meet * (b.vy + G * meet / 2))
    const footY = Math.min(FLOOR, p.y + meet * (p.vy + PLAYER_G * meet / 2))
    ai.shoot = gap > -22 && gap < 81 + closing * reachTime && ballY > footY - 72 &&
      attempt(cadence, 'kick', plan.shoot * (cadence ? .96 : 1))
    const above = rival.y < FLOOR - 25
    const inBox = rival.x < 192 && b.x > 212 && b.x < 490
    const open = space > (inBox ? 68 : 136) && b.x > 210 && b.x < 711
    const canAim = !cadence || ai.shoot
    const lob = cadence ? mix(.43, style.lob, .55) : style.lob
    const lift = this.cpu.loft * (inBox ? .72 + .24 * reading : lob + .22 * reading)
    const drive = cadence ? mix(.30, style.drive, .55) : style.drive
    ai.lob = canAim && open && !above && attempt(cadence, 'lob', cadence ? Math.min(.48,lift) : lift)
    ai.drive = canAim && !ai.lob && attempt(cadence, 'drive', above ? plan.shoot : drive)
    if (master && ai.shoot) {
      // A low drive can slip beneath a jumping keeper only before landing.
      // A keeper rushing out on the ground leaves room behind for a lob.
      const flight = space / (920 * factor(p,'strike'))
      const landingTime = (Math.sqrt(rival.vy**2 + 2*PLAYER_G*(FLOOR-rival.y)) - rival.vy) / PLAYER_G
      if (space > 0 && above && landingTime > flight + .065) {
        ai.drive = true
        ai.lob = false
      } else if (open && rival.x > 199 && space < 385 && !above && !cadence.lastHigh) {
        ai.drive = false
        ai.lob = true
      }
    }

    if (p.y !== FLOOR || p.recovery || ai.jumpWait > 0) return
    const jumpTime = JUMP * factor(p, 'jump') / PLAYER_G
    const t = bound(arc, .06, jumpTime)
    const reach = Math.min(Math.abs(travelTo), speed * t)
    const headX = p.x + ai.dir * reach
    const headY = FLOOR - HEAD - JUMP * factor(p, 'jump') * t + PLAYER_G * t * t / 2
    const forward = headX - travel(b, t)
    const rise = headY - (b.y + b.vy * t + G * t * t / 2)
    const canHead = high && arc < jumpTime + .14 && forward > -8 && forward < 62 &&
      rise > -22 && rise < 58
    // Step into a rising shot before it crosses overhead. A higher arc must
    // instead be tracked all the way down, keeping the goal-side position.
    const eta = (gap - 34) / Math.max(1, b.vx - p.vx * .3)
    const cross = b.y + eta * (b.vy + G * eta / 2)
    const risingShot = arriving && b.vx > 430 && eta >= .06 && eta < .285 &&
      cross < 338 && cross > 268 && b.vy + G * eta < 260
    if (risingShot) ai.dir = 0
    const recover = gap < -45 && gap > -161 && b.y > 377 && b.vx < speed
    // Cover the descending side too. A ball above jumping reach must pass
    // overhead first, so don't spend the jump on the rising side of a lob.
    const drop = master && high && arriving && arc > .04 && arc < jumpTime + .04 &&
      Math.abs(landing - headX + 18) < HEAD_R + R - 3
    if (canHead || recover || risingShot || drop) {
      ai.jumpWait = .21
      const chance = adjustJump(pattern, plan.jump, context)
      if (attempt(cadence, 'jump', chance * (cadence ? .94 : 1))) p.jumpBuffer = .10
    }
  }

  gravity(p) {
    const air = p.y < FLOOR
    p.vy += STEP * PLAYER_G
    p.y += STEP * p.vy
    if (p.y >= FLOOR) {
      p.y = FLOOR
      p.vy = 0
      if (air) p.recovery = (p.attributes?.recovery ?? RECOVERY) * (LANDING_FACTOR[p.hero] ?? 1)
    }
  }

  keepUnderBar(p) {
    // Only the portion of the head under the rounded end of a crossbar
    // needs clearance. Walking out of goal releases the restriction smoothly.
    const gap = Math.max(0, Math.min(p.x, WIDTH - p.x) - MOUTH)
    const limit = HEAD_R + 8
    if (gap >= limit) return
    const top = BAR + HEAD + Math.sqrt(limit * limit - gap * gap)
    if (p.y < top) {
      p.y = top
      p.vy = Math.max(0, p.vy)
    }
  }

  move(i, dir, shoot, pace = 1) {
    const p = this.players[i]
    const state = this.formState.players[i]
    const awake = this.rhythm[i].seconds > 0
    state.cooldown = Math.max(0, state.cooldown - STEP * (awake ? awakening.cooldown : 1))
    state.dash = Math.max(0, state.dash - STEP)
    state.watch = Math.max(0, state.watch - STEP)
    state.follow = Math.max(0, state.follow - STEP)
    if(state.listen>0)state.listen=Math.max(0,state.listen-STEP)
    if(state.encore>0)state.encore=Math.max(0,state.encore-STEP)
    if(state.phrase>0)state.phrase=Math.max(0,state.phrase-STEP)
    if(state.barrier>0)state.barrier=Math.max(0,state.barrier-STEP)
    if(state.clock>0)state.clock=Math.max(0,state.clock-STEP)
    if(state.firstBeat>0)state.firstBeat=Math.max(0,state.firstBeat-STEP)
    if(state.reprise>0)state.reprise=Math.max(0,state.reprise-STEP)
    p.recovery = Math.max(0, p.recovery - STEP)
    p.aimLife = Math.max(0, p.aimLife - STEP)
    if (p.power?.type === 'freeze') {
      state.rush = state.dash = state.flashWindow = state.clock = state.firstBeat = 0
      // The ice falls with its player. No extra landing lock after thaw.
      this.gravity(p)
      if(p.y===FLOOR)p.recovery=0
      return
    }
    if(state.clock>0 && this.lastTouch===1-i && this.ball.vx*side(i)<-105 &&
        (p.x-state.anchor)*side(i)>=rules.anchorDistance){
      p.x=state.anchor
      p.vx=0
      state.clock=state.dash=0
      p.ready=0
    }
    p.dir = dir
    const baseGrip = p.attributes ? (dir * p.vx <= 0 ? p.attributes.braking : p.attributes.acceleration) : 1
    const {speed, grip} = adjustRun(this, i, dir, RUN * pace * factor(p, 'speed'), baseGrip, STEP)
    const breaking = p.attributes?.fastBreak && dir === side(i)
    const burst = (breaking ? 1.25 : 1) * (awake ? awakening.grip : 1)
    const paceLimit = speed * (breaking ? 1.09 : 1) * (awake ? awakening.speed : 1)
    p.vx = approach(p.vx, Math.min(800,paceLimit) * dir, STEP * (p.y === FLOOR ? 3280 : 2010) * grip * burst)
    if (p.jumpBuffer > 0 && p.y === FLOOR && !p.recovery) {
      p.vy = -JUMP * factor(p, 'jump') * (p.hero === 'ed' ? 1.09 : 1)
      p.jumpBuffer = 0
      this.emit('jump', i, p)
      if(p.hero==='ed')wall(this,i)
      if (p.hero === 'haruhi' && this.pickup && useTalent(this, i, 5)) {
        const other = POWERS.filter(type => type !== this.pickup.type)
        this.pickup.type = other[Math.floor(Math.random() * other.length)]
      }
    }
    this.gravity(p)
    p.x = bound(p.x + p.vx * STEP, MIN_X, MAX_X)
    if (p.x === MIN_X || p.x === MAX_X) p.vx = 0
    this.keepUnderBar(p)
    p.ready -= STEP
    p.immunity -= STEP
    if(p.hero==='kazusa'&&state.cooldown<=0&&p.ready>0&&(shoot||p.shotBuffer>0)&&beatReady(this,i)){
      const x=(this.ball.x-p.x)*side(i),y=p.y-this.ball.y
      if(x>=-8&&x<=66+rules.firstReach&&y>=0&&y<=54)p.ready=0
    }
    if(p.ready>0 && (shoot || p.shotBuffer>0) && state.firstBeat>0 && early(this,i)){
      const dx=(this.ball.x-p.x)*side(i), dy=p.y-this.ball.y
      if(dx>=-8&&dx<=66+rules.anonReach && dy>=0 && dy<=54)p.ready=0
    }
    if ((shoot || p.shotBuffer > 0) && p.ready <= 0) {
      p.strikeDir = dir || (p.shotBuffer > 0 ? p.strikeDir : p.aimLife > 0 ? p.aim : 0)
      p.swing = .235
      p.ready = (p.attributes?.reload ?? .275) * (RELOAD_FACTOR[p.hero] ?? 1)
      if(state.reprise>0)p.ready*=rules.repriseReload
      if (awake) p.ready *= awakening.reload * (p.hero === 'kirito' ? .70 : 1)
      p.struck = false
      p.shotBuffer = 0
    }
    if (dir && p.swing > 0 && !p.struck) p.strikeDir = dir
    p.swing = Math.max(0, p.swing - STEP)
    p.kick = p.swing > 0 ? Math.min(1, (.235 - p.swing) / .041, p.swing / .134) : 0
    p.shotBuffer -= STEP
    p.jumpBuffer -= STEP
  }

  separate() {
    const [a, b] = this.players
    const min = Math.max(42, 64 - Math.abs(a.y - b.y) * .32)
    if (b.x - a.x >= min) return
    if (a.power?.type === 'freeze' || b.power?.type === 'freeze') {
      const i = a.power?.type === 'freeze' ? 1 : 0
      const moving = this.players[i]
      moving.x = bound(this.players[1 - i].x - side(i) * min, MIN_X, MAX_X)
      moving.vx = 0
      this.keepUnderBar(moving)
      return
    }
    // The player pursuing a loose ball can push past a shoulder challenge.
    const chasing = this.ball.x < a.x - 17 && b.dir < 0 ? -1 :
      this.ball.x > b.x + 17 && a.dir > 0 ? 1 : 0
    const shove = chasing * Math.max(0, 155 - chasing * (a.vx + b.vx) * .5)
    const mid = bound((a.x + b.x) / 2 + shove * STEP, MIN_X + min / 2, MAX_X - min / 2)
    a.x = mid - min / 2
    b.x = mid + min / 2
    this.keepUnderBar(a)
    this.keepUnderBar(b)
    if (a.vx > b.vx) a.vx = b.vx = (a.vx + b.vx) * .5 + shove
  }

  shot(i, single = false, restart = false) {
    const p = this.players[i], b = this.ball, dir = side(i)
    if (p.struck || p.swing < .022 || p.power?.type === 'freeze') return false
    const ahead = (b.x - p.x) * dir, up = p.y - b.y
    const aim = dir * p.strikeDir
    const air = p.y < FLOOR - 6 || p.vy < -80
    if (ahead < -8 || ahead > kickReach(this,i,aim,air) || up < -1 || up > 54) return false
    if(intercept(this,i,air))return true
    // Against a keeper planted behind the line, aim in the gap below the bar.
    const keeper = this.players[1 - i]
    const cpu = single && i === 1
    const cadence = cpu ? expertState(this) : null
    const aimCorner = cpu && !restart && !cadence?.lastHigh && this.cpu.finish &&
      !(this.cpu.master && this.ai.drive && keeper.y < FLOOR - 25)
    const chip = aimCorner && keeper.x < MOUTH + 8 && keeper.y === FLOOR &&
      b.x > 222 && b.x < 650 && attempt(cadence, 'corner', this.cpu.finish * Math.max(.70, this.cpu.shot))
    const dip = aimCorner && this.plan && keeper.x < 194 && keeper.x > MOUTH &&
      b.x > 362 && b.x < 780 && attempt(cadence, 'corner', this.cpu.finish * (this.ai.jumpRead > 0 ? .56 + .30 * this.plan.reading : .16))
    const kind = air ? 'volley' : chip || dip ? 'normal' : i === 1 && this.ai.drive ? 'drive' :
      i === 1 && this.ai.lob && !cadence?.lastHigh ? 'lob' : cpu && !restart && this.plan ? 'normal'
      : aim > 0 ? 'drive' : aim < 0 ? 'lob' : 'normal'
    const v = shotVector(kind, i, p, b)
    if (dip && !air) {
      // A dipping effort bounces a stride in front of a deep keeper.
      const t = .97
      v.vx = -bound((b.x - keeper.x - 53) * 1.04 / t, 193, 716)
      v.vy = (FLOOR - R - b.y) / t - G * (t + STEP) / 2
    }
    if (chip && !air) {
      const t = -Math.log(1 - .0864 * (b.x - MOUTH) / -v.vx) / .0864
      v.vy = (325 - b.y) / t - G * (t + STEP) / 2
    }
    const actual = finishShot(this, i, kind, v, false, cpu)
    if (cadence) cadence.lastHigh = actual === 'lob' || (!air && !!(chip || dip))
    this.deflected(1-i)
    this.formState.bounce = 0
    b.vx = v.vx
    b.vy = v.vy
    b.spin = dir * (actual === 'lob' ? -17 : 20)
    afterKick(this,i,v)
    p.struck = true
    p.immunity = .10
    this.lastTouch = i
    if (i === 0 && single && this.plan && this.cpu.level>=0) this.history = observeShot(this.history, actual)
    this.emit('kick', i, b, {kind:actual})
    return true
  }

  collide(i, cx, cy, r, head) {
    const p = this.players[i], b = this.ball
    const dx = b.x - cx, dy = b.y - cy
    const d = Math.hypot(dx, dy)
    if (d >= R + r) return false
    const effect=beforeContact(this,i)
    if(effect!==undefined)return effect
    this.lastTouch = i
    const nx = d ? dx / d : side(i), ny = d ? dy / d : 0
    b.x = cx + nx * (R + r)
    b.y = cy + ny * (R + r)
    const approachSpeed = (p.vx - b.vx) * nx + (p.vy - b.vy) * ny
    if (approachSpeed > 0) {
      this.deflected(1-i)
      const incoming = b.vx * side(i) < -105
      const backward = nx * side(i) < -.35
      const impulse = (backward ? 1.14 : head ? 1.45 : 1.32) * approachSpeed
      b.vx += impulse * nx
      b.vy += impulse * ny
      if (backward && b.vx * side(i) < -115 && ny < .4) {
        b.vx *= .65
        b.vy = Math.min(-327, b.vy)
      }
      if (head && ny < -.21) {
        // A rising header carries the ball in the attacker's direction.
        const extra = p.hero === 'meiya' ? 1.42 : 1
        b.vx += side(i) * (p.vy < -100 ? 245 : 75) * (p.attributes?.header ?? 1) * extra + p.vx * .26
        b.vy = Math.min(b.vy, -232)
      }
      if (head && !backward && p.y < FLOOR-6 && p.power?.type !== 'freeze') {
        const awake=this.rhythm[i].seconds>0
        if (p.hero === 'yuki' && (awake||incoming) && useTalent(this, i)) {
          b.vx = side(i) * Math.max(531, Math.abs(b.vx))
          b.vy = -160
        }
      }
      if (!head && b.y > FLOOR - R - 8 && Math.abs(b.vx) > 80)
        b.vy = Math.min(b.vy, -135)
      b.spin = b.vx / R * .69
      if (approachSpeed > 115 && this.sinceContact >= .069) {
        this.emit('hit', i)
        this.sinceContact = 0
      }
    }
    return true
  }

  advanceBall(single) {
    const b = this.ball
    if (this.crossedLine()) return
    if(beforeFlight(this,single))return
    const oldX=b.x
    b.vy += G * STEP
    b.x += b.vx * STEP
    b.y += b.vy * STEP
    b.angle += b.spin * STEP
    b.vx *= BALL_DRAG
    midline(this,oldX)
    atWall(this,oldX)
    // Check the line before any defender can pull an already scored ball back.
    if (this.crossedLine()) return
    // In a 50/50 challenge, whoever is closer gets the first chance to shoot.
    const first = b.x <= (this.players[0].x + this.players[1].x) / 2 ? 0 : 1
    pulse(this) || this.shot(first, single) || this.shot(1 - first, single)
    if(b.effect?.type==='trap')return
    this.pop -= STEP
    let touches = 0
    for (let order = 0; order < 2; order++) {
      const i = order === 0 ? first : 1 - first
      const p = this.players[i]
      if (p.immunity > 0 && (b.vx * side(i) >= 0 || this.pop > 0)) continue
      const head = this.collide(i, p.x, p.y - HEAD, HEAD_R, true)
      const torso = this.collide(i, p.x, p.y - 28, 21, false)
      const foot = this.collide(i, p.x + side(i) * 6, p.y - 11, 15, false)
      if(b.effect?.type==='trap')return
      if (head || torso || foot) {
        if (this.crossedLine()) return
        touches++
      }
    }

    // Free a ball trapped between two heads or boots by popping it above them.
    this.crowded = touches === 2 ? this.crowded + STEP : Math.max(0, this.crowded - STEP)
    const [a, c] = this.players
    this.duel = c.x - a.x < 114 && b.x > a.x && b.x < c.x && b.y > FLOOR - 89 ? this.duel + STEP : 0
    if (this.crowded > .044 || this.duel > .46) {
      b.effect=null
      this.duel = 0
      b.x = (a.x + c.x) / 2
      b.y = Math.min(a.y, c.y) - 69
      b.vx = random(-185, 185)
      b.vy = -618
      for (const p of this.players) p.immunity = .13
      this.crowded = 0
      this.pop = .13
      this.emit('hit')
    }
    b.vx = bound(b.vx, -BALL_LIMIT, BALL_LIMIT)
    b.vy = bound(b.vy, -790, 790)
    this.boundaries()
  }

  boundaries() {
    const b = this.ball
    if (b.y > FLOOR - R) {
      b.y = FLOOR - R
      if (b.vy > 140) {
        this.formState.bounce = .4
        this.emit('bounce')
      }
      if (b.vy > 0) b.vy = b.vy < 64 ? 0 : -b.vy * .715
      b.vx *= b.vy ? .954 : .993
      groundEffect(b)
      b.spin = approach(b.spin, b.vx / R, 5)
    }
    if (b.y < R) {
      b.y = R
      b.vy = Math.abs(b.vy) * .78
    }
    if (b.x < R || b.x > WIDTH - R) {
      b.x = bound(b.x, R, WIDTH - R)
      b.vx *= -.78
    }
    // Slight fall toward the net in the strip beyond the keeper's reach.
    if (b.y >= FLOOR - R - 1 && (b.x < MOUTH + 8 || b.x > WIDTH - MOUTH - 8))
      b.vx += (b.x < WIDTH / 2 ? -1 : 1) * STEP * 345
    // Each crossbar is a horizontal capsule with a rounded tip.
    const left = b.x < WIDTH / 2
    const end = left ? MOUTH : WIDTH - MOUTH
    const dx = b.x - (left ? Math.min(b.x, end) : Math.max(b.x, end))
    const dy = b.y - BAR, d = Math.hypot(dx, dy)
    if (d < R + 5) {
      const nx = d ? dx / d : 0, ny = d ? dy / d : -1
      b.x += nx * (R + 5 - d)
      b.y += ny * (R + 5 - d)
      const speed = nx * b.vx + ny * b.vy
      if (speed < 0) {
        b.effect=null
        b.vx -= nx * speed * 1.8
        b.vy -= ny * speed * 1.8
        // A glancing rebound can rotate the vertical impulse into vx.
        // Scale both axes together to preserve the rebound angle.
        const scale = Math.max(1,Math.abs(b.vx)/BALL_LIMIT,Math.abs(b.vy)/790)
        b.vx /= scale
        b.vy /= scale
      }
      if (speed < -110 && this.barCooldown <= 0) {
        this.deflected(left ? 1 : 0)
        this.emit('post')
        this.barCooldown = .11
      }
    }
    // Keep balls from settling on the net roof.
    if (b.y <= BAR - R && (left ? b.x < end : b.x > end) && Math.abs(b.vx) < 114) {
      b.vx = left ? 114 : -114
    }
    // A long pin between a keeper and a crossbar springs back toward midfield.
    this.netTime = b.y > BAR - 88 && (b.x < MOUTH + 62 || b.x > WIDTH - MOUTH - 62)
      ? this.netTime + STEP : 0
    if (this.netTime > 1.7 && (b.y < BAR || b.y >= FLOOR - R - 2 && Math.abs(b.vx) < 45)) {
      this.netTime = 0
      b.vx = (left ? 1 : -1) * random(290, 460)
      b.vy = -535
      this.emit('post')
    }
    this.crossedLine()
  }

  crossedLine() {
    const b = this.ball
    if (b.y >= BAR + R + 5 && (b.x + R <= MOUTH || b.x - R >= WIDTH - MOUTH)) {
      b.x = bound(b.x, R, WIDTH - R)
      b.y = Math.min(b.y, FLOOR - R)
      this.scorer = b.x < WIDTH / 2 ? 1 : 0
      this.score[this.scorer]++
      this.phase = 'goal'
      this.clearPowers()
      this.delay = 1.65
      b.vx *= .64
      b.vy *= .6
      this.emit('goal', this.scorer)
      return true
    }
    return false
  }
}
