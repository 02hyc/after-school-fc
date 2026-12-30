import {calendar} from './calendar.js'
import {profiles} from './profiles.js?v=spirits31'
import {cupTeams} from './strength.js?v=spirits31'
const rosterSize=profiles.length

export const titles = [
  ...Array.from({length: 8}, (_, i) => '联赛阶段 · 第 ' + (i + 1) + ' 轮'),
  ...['附加赛', '1/8 决赛', '1/4 决赛', '半决赛'].flatMap(stage =>
    [stage + ' · 首回合', stage + ' · 次回合']),
  '决赛'
]

const ids = n => Array.from({length: n}, (_, i) => i)
const inRange = (n, count) => Number.isInteger(n) && n >= 0 && n < count
const hasLength = (arr, n) => Array.isArray(arr) && arr.length === n
const isGoals = n => Number.isSafeInteger(n) && n >= 0 && n <= Number.MAX_SAFE_INTEGER / 128
const isScore = s => hasLength(s, 2) && isGoals(s[0]) && isGoals(s[1])
const isReturn = r => r >= 9 && r < 16 && r % 2 === 1
const opponents = ids(36).map(() => [])
for (const [a, b] of calendar.flat()) {
  opponents[a].push(b)
  opponents[b].push(a)
}

// Reserve the player's avatar. Assign different avatars to their eight opponents,
// then balance reuse without putting identical faces in any league fixture.
function assignAvatars(team, avatar) {
  const avatars = new Array(36)
  avatars[team] = avatar
  const count = ids(rosterSize).map(() => 0)
  const order = new Set([...opponents[team], ...ids(36)])
  for (const club of order) {
    if (club === team) continue
    const avoid = new Set(opponents[club].map(id => avatars[id]))
    const pool = ids(rosterSize).filter(id => id !== avatar && !avoid.has(id))
    const min = Math.min(...pool.map(id => count[id]))
    const options = pool.filter(id => count[id] === min)
    const selected = options[Math.floor(Math.random() * options.length)]
    avatars[club] = selected
    count[selected]++
  }
  return avatars
}

export function createCup(team, avatar) {
  if (!inRange(team, 36) || !inRange(avatar, rosterSize)) throw new RangeError('Invalid team or avatar')
  const cup = {
    team, avatar, avatars: assignAvatars(team, avatar),
    // One independent silver/blue placement per pair of ranks, saved across reloads.
    draw: Math.floor(Math.random() * 4096),
    round: 0, rounds: ids(17).map(() => []), status: 'active', champion: null
  }
  for (let r = 0; r < 8; r++) cup.rounds[r] = fixtures(cup, r)
  return cup
}

export function standings(cup) {
  const rows = ids(36).map(team => ({
    team, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, points: 0,
    awayGoals: 0, awayWins: 0, oppPoints: 0, oppGD: 0, oppGF: 0
  }))
  function record(team, gf, ga, away) {
    const row = rows[team]
    row.played++
    row.gf += gf
    row.ga += ga
    row.gd = row.gf - row.ga
    if (gf > ga) row.won++
    else if (gf < ga) row.lost++
    else row.drawn++
    if (away) {
      row.awayGoals += gf
      if (gf > ga) row.awayWins++
    }
    row.points = row.won * 3 + row.drawn
  }
  for (let r = 0; r < 8; r++) {
    for (const {a, b, home, score} of cup.rounds[r]) {
      if (!score) continue
      record(a, score[0], score[1], home !== a)
      record(b, score[1], score[0], home !== b)
    }
  }
  for (const row of rows) {
    for (const id of opponents[row.team]) {
      row.oppPoints += rows[id].points
      row.oppGD += rows[id].gd
      row.oppGF += rows[id].gf
    }
  }
  // UEFA Art. 18. Cards are not simulated. Lower club ID breaks the final
  // tie in place of the club coefficient.
  return rows.sort((a, b) => b.points - a.points || b.gd - a.gd || b.gf - a.gf ||
    b.awayGoals - a.awayGoals || b.won - a.won || b.awayWins - a.awayWins ||
    b.oppPoints - a.oppPoints || b.oppGD - a.oppGD || b.oppGF - a.oppGF ||
    a.team - b.team)
}

// Both legs keep the same team order. Only the home field changes.
function total(cup, r, i, score) {
  const first = isReturn(r) ? cup.rounds[r - 1][i].score : null
  return [0, 1].map(j => (first?.[j] ?? 0) + (score?.[j] ?? 0))
}

export function aggregate(cup, round, matchIndex) {
  return total(cup, round, matchIndex, cup.rounds[round][matchIndex]?.score)
}

export function winner(cup, round, matchIndex) {
  const game = cup.rounds[round]?.[matchIndex]
  if (!game?.score || (!isReturn(round) && round !== 16)) return null
  const [a, b] = game.pens ?? aggregate(cup, round, matchIndex)
  return a === b ? null : a > b ? game.a : game.b
}

// UEFA 2026/27 Annex B, top to bottom on each side of the bracket.
// Each number is the first rank of a pair split across the two halves.
const paths = [
  // unseeded, seeded, round-of-16 seed
  [21, 11, 5], [19, 13, 3], [23, 9, 7], [17, 15, 1]
]
function fixtures(cup, r) {
  function pair(first, second) {
    const [a, b] = second === cup.team ? [second, first] : [first, second]
    return {a, b, home: first, score: null, pens: null}
  }
  if (r < 8) return calendar[r].map(([home, away]) => pair(home, away))
  if (isReturn(r)) {
    return cup.rounds[r - 1].map(({a, b, home}) =>
      ({a, b, home: home === a ? b : a, score: null, pens: null}))
  }
  if (r === 8 || r === 10) {
    const table = standings(cup)
    return [0, 1].flatMap(side => {
      function slot(rank) {
        const flip = (cup.draw >> ((rank - 1) / 2)) & 1
        return table[rank - 1 + (side ^ flip)].team
      }
      return paths.map(([unseeded, seeded, direct], i) => r === 8
        ? pair(slot(unseeded), slot(seeded))
        : pair(winner(cup, 9, 4 * side + i), slot(direct)))
    })
  }
  // The lower branch of every pair inherits the seed's return at home,
  // including after an upset. Silver is the nominal home team in the final.
  return ids(cup.rounds[r - 1].length / 2).map(i =>
    pair(winner(cup, r - 1, 2 * i), winner(cup, r - 1, 2 * i + 1)))
}

export function nextOpponent(cup) {
  if (cup.status !== 'active') return null
  return cup.rounds[cup.round].find(m => m.a === cup.team)?.b ?? null
}

function tied(cup, r, i, score) {
  if (!isReturn(r) && r !== 16) return false
  const [a, b] = total(cup, r, i, score)
  return a === b
}

function validResult(cup, r, i, score, pens) {
  if (!isScore(score)) return false
  return tied(cup, r, i, score)
    ? isScore(pens) && pens[0] !== pens[1]
    : pens === null
}

// Effective ratings already account for form, venue and weather. Aerial sides
// contest more headers, while counterattacks depend more on winning the race.
function chance(team, rival) {
  const aerial = team.style === 'aerial' ? .48 : team.style === 'direct' ? .30 : .14
  const pace = team.style === 'counter' || team.style === 'press' ? .42 : .18
  const matchup = (1 - aerial - pace) * (team.shot - rival.defense)
    + pace * (team.pace - rival.pace) + aerial * (team.air - rival.air)
  const edge = .56 * (team.overall - rival.overall) + .44 * matchup
  const space = team.style === 'counter' && rival.style === 'press' ? .04
    : team.style === 'aerial' && rival.style === 'block' ? .025 : 0
  return 5 / 12 + .0044 * edge + space
}

// Twelve attacks per side on average in 60 seconds, four in 20 seconds of
// extra time. Both teams share the tempo, but finish each attack independently.
export function simulateScore(teams, extra = false, random = Math.random) {
  const [a, b] = teams
  const tempo = t => t.style === 'press' ? 1 : t.style === 'block' ? -1 : 0
  const attacks = 10 + Math.floor(random() * 5) + tempo(a) + tempo(b)
  const count = extra ? Math.round(attacks / 3) : attacks
  const score = [0, 0]
  const pa = chance(a, b), pb = chance(b, a)
  for (let j = 0; j < count; j++) {
    if (random() < pa) score[0]++
    if (random() < pb) score[1]++
  }
  return score
}

function simulate(cup, r, i) {
  const game = cup.rounds[r][i]
  if (game.score || game.a === cup.team || game.b === cup.team) return
  const teams = cupTeams(cup, r, game)
  game.score = simulateScore(teams)
  if (tied(cup, r, i, game.score)) {
    const extra = simulateScore(teams, true)
    game.score[0] += extra[0]
    game.score[1] += extra[1]
    if (tied(cup, r, i, game.score)) {
      // Shoot-outs are much closer than full matches, even for strong favourites.
      const [a, b] = teams
      const edge = (a.shot + a.defense - b.shot - b.defense) * .001
      const level = 2 + Math.floor(Math.random() * 4)
      game.pens = [level, level]
      game.pens[Math.random() < .5 + edge ? 0 : 1]++
    }
  }
}

export function completeRound(cup, score, pens = null) {
  if (!validCup(cup)) throw new TypeError('Invalid tournament')
  if (cup.status !== 'active') return cup
  const current = cup.rounds[cup.round]
  const index = current.findIndex(m => m.a === cup.team)
  if (!validResult(cup, cup.round, index, score, pens)) throw new RangeError('Invalid result')
  current[index].score = [...score]
  current[index].pens = pens && [...pens]
  current.forEach((_, i) => { if (i !== index) simulate(cup, cup.round, i) })

  // Simulate byes and, after elimination, the rest of the bracket. Keep
  // cup.round on the last stage the human actually played when eliminated.
  for (let r = cup.round + 1; r <= 16; r++) {
    if (r >= 8 && !isReturn(r)) {
      cup.rounds[r] = fixtures(cup, r)
      if (r < 16) cup.rounds[r + 1] = fixtures(cup, r + 1)
    }
    if (cup.rounds[r].some(m => m.a === cup.team)) {
      cup.round = r
      return cup
    }
    cup.rounds[r].forEach((_, i) => simulate(cup, r, i))
  }
  cup.champion = winner(cup, 16, 0)
  cup.status = cup.champion === cup.team ? 'champion' : 'out'
  return cup
}

// Rebuild all fixtures from the calendar, draw and earlier validated scores.
// Never trust saved qualification, home advantage or shoot-out decisions.
export function validCup(cup) {
  if (!cup || !inRange(cup.team, 36) || !inRange(cup.avatar, rosterSize) ||
      !inRange(cup.draw, 4096) || !inRange(cup.round, 17) ||
      !hasLength(cup.avatars, 36) || !hasLength(cup.rounds, 17) ||
      !['active', 'out', 'champion'].includes(cup.status)) return false
  for (let id = 0; id < 36; id++) {
    const avatar = cup.avatars[id]
    if (!inRange(avatar, rosterSize) || (avatar === cup.avatar) !== (id === cup.team)) return false
    if (opponents[id].some(other => cup.avatars[other] === avatar)) return false
  }
  if (new Set(opponents[cup.team].map(id => cup.avatars[id])).size !== 8) return false

  const finished = cup.status !== 'active'
  let lastPlayed = -1
  for (let r = 0; r <= 16; r++) {
    const matches = cup.rounds[r]
    const known = r < 8 || finished || r <= cup.round || (isReturn(r) && r === cup.round + 1)
    const expected = known ? fixtures(cup, r) : []
    if (!hasLength(matches, expected.length)) return false
    for (let i = 0; i < matches.length; i++) {
      const m = matches[i], f = expected[i]
      if (!m || m.a !== f.a || m.b !== f.b || m.home !== f.home) return false
      if (finished || r < cup.round) {
        if (!validResult(cup, r, i, m.score, m.pens)) return false
        if (m.a === cup.team) lastPlayed = r
      } else if (m.score !== null || m.pens !== null) return false
    }
  }
  if (!finished) return cup.champion === null && nextOpponent(cup) !== null
  return lastPlayed === cup.round && cup.champion === winner(cup, 16, 0) &&
    (cup.status === 'champion') === (cup.team === cup.champion)
}
