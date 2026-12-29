// IDs follow profiles.js. Descriptions are shown in the picker and in scouting.
export const talents = [
  // 雪之下雪乃
  ['yukino','精准反击', '急停更稳', '绝对理性', '在地面迎击来球，打出低平反击', '起高球，绕过她的脚下拦截'],
  // 冬马和纱
  ['kazusa','节奏射手', '出脚间隔更短', '切分音', '球刚落地时起脚，打出弹地快球', '提前截球，别等球落地'],
  // 小木曾雪菜
  ['setsuna','逆境追分', '落后时跑速提升', '安可', '落后时前进射门，球速和弹跳增强', '领先后留在地面封低球'],
  // 牧濑红莉栖
  ['kurisu','预判落点', '可看到空中球的预计落点', '世界线', '迎着下落的球射门，压低球路', '抢在落地前用头球改变落点'],
  // 冈部伦太郎
  ['okabe','后撤反击', '后退时跑速提升', '时间跳跃', '后退挑射来球，弧线更高', '佯攻后回撤，盯紧高球'],
  // 椎名真由理
  ['mayuri','定点射手', '落地后能更早起跳', '星尘', '站定单按射门，打出快速弧线球', '贴身逼抢，别让她站稳'],
  // 凉宫春日
  ['haruhi','道具干扰', '足球更容易碰到道具', '世界重构', '场上有道具时起跳，变换道具种类', '趁她起跳时用低平球穿过'],
  // 长门有希
  ['yuki','空中截击', '空中变向更灵活', '信息重构', '跳起拦截来球，用头把球顶回前场', '先等她起跳，再贴地射门'],
  // 散华礼弥
  ['rea','稳守反击', '冰冻和减速时间缩短四成', '不死之身', '在己方半场迎球射门，大脚反击', '逼她离开后场再争球'],
  // 橘晶
  ['akira','雨中快攻', '跑速提升，雨天急停和跑速更强', '雨后疾驰', '向前跑动后低射，打出弹射球', '退一步等球，避开贴身竞速'],
  // 御剑冥夜
  ['meiya','凌空强攻', '头球更有力', '一闪', '跳起凌空射门，球更快地斜向下冲', '诱她起跳，落地前先出脚'],
  // 鉴纯夏
  ['sumika','近身抢攻', '起步加速更快', '全力一击', '贴近对手前进射门，打出强力低射', '保持距离，用远射牵制'],
  // 四季夏目
  ['natsume','巧射过顶', '急停和起步更快', '蝶舞', '在对方半场后退挑射，小弧线过顶', '提前回防，在落点等球'],
  // 宫水三叶
  ['mitsuha','道具强化', '疾速和强射持续时间延长至 5 秒', '结绳', '带着增益射门，缩短下次出脚间隔', '等增益消退，再和她拼抢'],
  // 爱德华
  ['ed','空中压制', '跳跃略高', '钢之炼成', '上升时顶球，向前猛力头槌', '避开正面争顶，改用低射'],
  // 比企谷八幡
  ['hachiman','抢断反击', '己方半场加速更快', '反其道行', '对手离地时在地面射门，打出贴地球', '稳住地面防守，少做无谓起跳'],
  // 亚丝娜
  ['asuna','高速压迫', '向前跑动时加速更快', '闪光', '持续前进半秒，再低射并短暂提速', '等她前压后挑射身后'],
  // 桐人
  ['kirito','连续进攻', '出脚间隔更短', '二刀流', '射门被挡或中框，立刻补射更快', '封堵时把球解围到远处']
].map(([key,style,passive,skill,trigger,counter])=>({key,style,passive,skill,trigger,counter}))

// Each skill has a short lockout. One continuous contact or repeated jump
// shouldn't produce a stream of special shots and messages.
export function useTalent(match, i, seconds = 2.4) {
  const state = match.formState.players[i]
  if (state.cooldown > 0) return false
  state.cooldown = seconds
  match.emit('skill', i, match.players[i], {name: talents[match.roster[i]].skill})
  return true
}

export function adjustRun(match, i, dir, speed, grip, step) {
  const p = match.players[i], state = match.formState.players[i]
  const forward = i ? -1 : 1
  const braking = dir * p.vx <= 0
  switch (p.hero) {
    case 'yukino':
      if (braking) grip *= 1.24
      break
    case 'setsuna':
      if (match.score[i] < match.score[1-i]) speed *= 1.11
      break
    case 'okabe':
      if (dir === -forward) speed *= 1.1
      break
    case 'yuki':
      if (p.y < 445) grip *= 1.3
      break
    case 'akira':
      speed *= match.climate === 'rain' ? 1.1 : 1.035
      if (braking && match.climate === 'rain') grip *= 1.3
      break
    case 'sumika':
      if (dir) grip *= 1.18
      break
    case 'natsume':
      grip *= 1.12
      break
    case 'hachiman':
      if (dir && (p.x-480)*forward < 0) grip *= 1.25
      break
    case 'asuna':
      if (dir === forward) grip *= 1.22
      state.rush = dir === forward && p.vx * forward > 0 ? Math.min(.5, state.rush + step) : 0
      // A boost never negates a slow or stacks on top of a speed pickup.
      if (state.dash && !['slow','speed'].includes(p.power?.type)) speed *= 1.27
      break
  }
  return {speed, grip}
}

// Resolve skill shots against the incoming ball, never the opponent's input.
// Preview and the set-piece kick use the same path without consuming the skill.
export function specialShot(match, i, kind, vector, preview = false) {
  const p = match.players[i], b = match.ball, state = match.formState.players[i]
  if (!p.hero || state.cooldown > 0) return kind
  const dir = i ? -1 : 1
  const incoming = b.vx * dir < -105
  const ground = kind !== 'volley'
  const ownHalf = (p.x - 480) * dir < 0
  const speed = Math.abs(vector.vx)
  const strike = p.attributes?.strike ?? 1
  const kick = (vx, vy, shot = kind) => {
    if (!preview) useTalent(match, i)
    vector.vx = dir * Math.min(1170, vx)
    vector.vy = Math.max(-790, Math.min(790, vy))
    return shot
  }

  switch (p.hero) {
    case 'yukino':
      if (incoming && ground) return kick(Math.max(speed, 967 * strike), -64, 'drive')
      break
    case 'kazusa':
      if (match.formState.bounce > 0) return kick(Math.max(speed, 975 * strike), 290, 'drive')
      break
    case 'setsuna':
      if (kind === 'drive' && match.score[i] < match.score[1-i]) return kick(speed * 1.1, -208)
      break
    case 'kurisu':
      if (b.vy > 100) return kick(Math.max(speed, 832 * strike), 94, 'drive')
      break
    case 'okabe':
      if (incoming && kind === 'lob') return kick(speed * .96, vector.vy - 36)
      break
    case 'mayuri':
      if (kind === 'normal' && Math.abs(p.vx) < 30) return kick(speed * 1.15, vector.vy)
      break
    case 'rea':
      if (ownHalf && incoming && ground) return kick(Math.max(speed, 903 * strike), -434, 'normal')
      break
    case 'akira':
      if (kind === 'drive' && p.vx * dir > 165) return kick(speed * 1.08, -284)
      break
    case 'meiya':
      if (kind === 'volley') return kick(speed * 1.12, 218)
      break
    case 'sumika':
      if (kind === 'drive' && Math.abs(p.x-match.players[1-i].x) < 165) return kick(speed * 1.14, -95)
      break
    case 'natsume':
      if (!ownHalf && kind === 'lob') {
        // A short, lower arc that still descends inside the goalmouth.
        const distance = Math.abs((i ? 74 : 886) - b.x)
        const t = .83
        return kick(Math.max(120, distance * 1.037 / t), (370 - b.y) / t - 630 * (t + 1/180))
      }
      break
    case 'mitsuha':
      if (p.power?.type === 'speed' || p.power?.type === 'strike') {
        if (!preview) p.ready = Math.min(.065, p.ready)
        return kick(speed, vector.vy)
      }
      break
    case 'hachiman':
      if (ground && match.players[1-i].y < 429) return kick(Math.max(speed, 941 * strike), -42, 'drive')
      break
    case 'asuna':
      if (kind === 'drive' && state.rush >= .5) {
        if (!preview) state.dash = .65
        return kick(speed * 1.07, -66)
      }
      break
    case 'kirito':
      if (state.follow > 0) {
        if (!preview) state.follow = 0
        return kick(Math.max(speed,930 * strike), -121, 'drive')
      }
      if (!preview) state.watch = .96
      break
  }
  return kind
}
