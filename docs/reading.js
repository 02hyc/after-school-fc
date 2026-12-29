// Only completed kicks from the human side enter this short match memory.
// Store observations, not a modifier or a second copy of a team's ratings.
const windowSize = 5
const responses = {
  lob:    {label:'防挑射',hint:'对手提前回撤，带球压上再贴地射门。'},
  drive:  {label:'封低射',hint:'对手上抢封堵，后退挑射越过防线。'},
  volley: {label:'抢凌空',hint:'对手抢高点，等它起跳再打脚下。'},
  normal: {label:'守落点',hint:'对手等弧线球落下，换成低射抢时间。'}
}

export function shotHistory(raw) {
  if (!Array.isArray(raw) || raw.length > windowSize) return []
  const shots = []
  for (const kind of raw) {
    if (typeof kind !== 'string' || !Object.hasOwn(responses, kind)) return []
    shots.push(kind)
  }
  return shots
}

export function observeShot(history, kind) {
  const shots = shotHistory(history)
  if (typeof kind !== 'string' || !Object.hasOwn(responses, kind)) return shots
  return [...shots.slice(1 - windowSize), kind]
}

// Experienced teams spot a pair of identical finishes; novices need three.
// A single change of pace reduces commitment. Two changes erase the old read.
export function readPattern(history, reading) {
  if (!history || history.length < 2 || !Number.isFinite(reading)) return null
  const last = history.length - 1
  const kind = history[last - 1]
  const changed = history[last] !== kind
  let run = changed ? 1 : 2
  for (let i = last - 2; i >= 0 && history[i] === kind; i--) run++
  const quality = Math.max(0, Math.min(1, reading))
  const threshold = quality >= .55 ? 2 : 3
  if (run < threshold || !Object.hasOwn(responses, kind)) return null
  const commitment = Math.min(1, .23 + .56 * quality + .09 * (run - threshold))
  return {kind, ...responses[kind], strength: commitment * (changed ? .45 : 1)}
}

// Reposition *before* the opponent shoots. A wrong guess leaves space behind
// the defender or time for a dribble. Once the ball is coming in, stick with
// normal trajectory tracking and normal reaction time, acceleration and speed.
export function adjustTarget(pattern, target, {gap, space, arriving, high, ball, rival}) {
  if (!pattern || arriving || gap < 110 || Math.abs(space) > 160 ||
      ball.y < rival.y - 175 || ball.x > 780) return target
  let shift
  switch (pattern.kind) {
    case 'lob':
      shift = Math.max(0, Math.min(155, 825 - target))
      break
    case 'drive':
      shift = -Math.max(0, Math.min(126, target - ball.x - 76))
      break
    case 'volley': {
      const aerial = high || rival.y < 425
      shift = -Math.max(0, Math.min(aerial ? 157 : 65, target - ball.x - 102))
      break
    }
    case 'normal': {
      // A typical arc lands roughly 380 units downfield at header height.
      const landing = Math.min(836, ball.x + 380)
      shift = Math.max(-95, Math.min(95, landing - target))
      break
    }
    default: return target
  }
  return target + pattern.strength * shift
}

// Only affects jump attempts already deemed physically reachable by readPlay.
export function adjustJump(pattern, base, {arriving, high, ball, rival}) {
  if (!pattern) return base
  const {kind, strength} = pattern
  if (kind === 'drive' && !arriving && Math.abs(ball.x-rival.x) < 140) {
    return base * (1 - .60 * strength)
  }
  const contest = kind === 'volley' && (high || rival.y < 425)
  if (contest || (high && arriving && (kind === 'lob' || kind === 'normal'))) {
    return base + (.99 - base) * strength * (contest ? .75 : .55)
  }
  return base
}
