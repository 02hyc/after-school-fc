import {itemRadius} from './items.js'
// IDs follow profiles.js. Descriptions are shown in the picker and in scouting.
export const talents = [
  // 雪之下雪乃
  ['yukino','精准反击', '急停制动力 +65%，迎球触距 +12', '绝对理性', '在地面迎击来球，打出低平反击', '起高球，绕过她的脚下拦截',
    {tag:'冰镜',detail:'迎球触距再加 12',symbol:'snow',color:'#398fd3',light:'#e4faff'}],
  // 冬马和纱
  ['kazusa','节奏射手', '出脚间隔 −22%，落地后 0.24 秒内可抢射', '切分音', '球刚落地时起脚，打出弹地快球', '提前截球，别等球落地',
    {tag:'终章',detail:'抢射窗口延长至 0.4 秒',symbol:'note',color:'#8263ca',light:'#fff0ff'}],
  // 小木曾雪菜
  ['setsuna','逆境追分', '落后时跑速 +22%', '安可', '落后时前进射门，球速和弹跳增强', '领先后留在地面封低球',
    {tag:'返场',detail:'平局或领先也能提速、发动安可',symbol:'note',color:'#e18349',light:'#ffe4ac'}],
  // 牧濑红莉栖
  ['kurisu','预判落点', '显示空中球落点，下落球触距 +10', '世界线', '迎着下落的球射门，压低球路', '抢在落地前用头球改变落点',
    {tag:'未来视',detail:'下落球触距再加 16',symbol:'ring',color:'#d54868',light:'#ffdee6'}],
  // 冈部伦太郎
  ['okabe','后撤反击', '后退跑速 +24%', '时间跳跃', '后退挑射来球，弧线更高', '佯攻后回撤，盯紧高球',
    {tag:'逆转',detail:'后退挑射不再要求来球迎面飞来',symbol:'ring',color:'#258f8d',light:'#cefff7'}],
  // 椎名真由理
  ['mayuri','定点射手', '落地恢复时间 −42%', '星尘', '站定单按射门，打出快速弧线球', '贴身逼抢，别让她站稳',
    {tag:'星愿',detail:'跑动中也能单按射门发动星尘',symbol:'spark',color:'#3b90bc',light:'#d2f9ff'}],
  // 凉宫春日
  ['haruhi','道具干扰', '道具拾取半径 41 → 70', '世界重构', '场上有道具时起跳，变换道具种类', '趁她起跳时用低平球穿过',
    {tag:'团长令',detail:'拾取半径扩大至 105',symbol:'spark',color:'#df762a',light:'#fff08a'}],
  // 长门有希
  ['yuki','空中截击', '空中变向 +55%，空中跑速 +15%', '信息重构', '跳起拦截来球，用头把球顶回前场', '先等她起跳，再贴地射门',
    {tag:'静界',detail:'空中头球无需迎球即可发动',symbol:'ring',color:'#8158ba',light:'#f0dbff'}],
  // 散华礼弥
  ['rea','稳守反击', '冰封和减速时长 −55%（约 0.68 / 1.8 秒）', '不死之身', '在己方半场迎球射门，大脚反击', '逼她离开后场再争球',
    {tag:'复苏',detail:'免疫冰冻和减速',symbol:'spark',color:'#bb589b',light:'#ffdbf3'}],
  // 橘晶
  ['akira','雨中快攻', '跑速 +9%，雨天改为 +22%，雨中制动 +45%', '雨后疾驰', '向前跑动后低射，打出弹射球', '退一步等球，避开贴身竞速',
    {tag:'疾风',detail:'前进加速度额外 +45%',symbol:'blade',color:'#169b93',light:'#c0fff4'}],
  // 御剑冥夜
  ['meiya','凌空强攻', '头球发力 +42%，凌空触距 +8', '一闪', '跳起凌空射门，球更快地斜向下冲', '诱她起跳，落地前先出脚',
    {tag:'剑闪',detail:'凌空触距再加 20',symbol:'blade',color:'#715dd4',light:'#e4deff'}],
  // 鉴纯夏
  ['sumika','近身抢攻', '起步加速度 +45%，贴身低射球速 +20%', '全力一击', '贴近对手前进射门，打出强力低射', '保持距离，用远射牵制',
    {tag:'零距离',detail:'贴身判定从 165 扩至 300',symbol:'spark',color:'#eb6971',light:'#ffdae5'}],
  // 四季夏目
  ['natsume','巧射过顶', '起步加速度、急停制动力 +32%', '蝶舞', '在对方半场后退挑射，小弧线过顶', '提前回防，在落点等球',
    {tag:'蝶影',detail:'全场可触发蝶舞，后退射门触距 +20',symbol:'spark',color:'#4a92bf',light:'#ece8ff'}],
  // 宫水三叶
  ['mitsuha','道具强化', '疾速和强射持续 6 秒，拾取半径 +12', '结绳', '带着增益射门，缩短下次出脚间隔', '等增益消退，再和她拼抢',
    {tag:'红线',detail:'无增益时也能发动结绳',symbol:'ring',color:'#d03d47',light:'#fff0cd'}],
  // 爱德华
  ['ed','空中压制', '起跳速度 +9%，顶点高度约 +19%', '钢之炼成', '上升时顶球，向前猛力头槌', '避开正面争顶，改用低射',
    {tag:'炼成阵',detail:'下落时也能发动钢之炼成',symbol:'ring',color:'#c88926',light:'#ffef98'}],
  // 比企谷八幡
  ['hachiman','抢断反击', '己方半场跑速 +16%，起步加速度 +36%', '反其道行', '对手离地时在地面射门，打出贴地球', '稳住地面防守，少做无谓起跳',
    {tag:'死角',detail:'对手站在地面也能发动反其道行',symbol:'blade',color:'#477fb1',light:'#d1f9ff'}],
  // 亚丝娜
  ['asuna','高速压迫', '前进跑速 +14%，前进加速度 +36%', '闪光', '前冲 0.35 秒再低射，短暂提速', '等她前压后挑射身后',
    {tag:'星闪',detail:'闪光蓄力从 0.35 秒缩至 0.12 秒',symbol:'blade',color:'#ec8c43',light:'#fff7c5'}],
  // 桐人
  ['kirito','连续进攻', '出脚间隔 −16%，射门被封可立即补射', '二刀流', '射门被挡或中框，立刻补射更快', '封堵时把球解围到远处',
    {tag:'双星',detail:'出脚间隔再缩短 30%',symbol:'blade',color:'#367ac1',light:'#cbf6ff'}],
  // 五条悟
  ['gojo','远距拦截', '己方半场地面触距 +16', '赫', '在己方半场迎着来球起脚，弹回高速弧线球', '让球越过头顶，或等他过了中线再反击',
    {tag:'无量空处',detail:'己方半场地面触距再加 16',symbol:'infinity',color:'#5868df',light:'#b7fcff'}],
  // 虎杖悠仁
  ['yuji','抢点强射', '落地恢复时间 −30%', '黑闪', '前进低射，出脚后 0.06 秒内触球，水平球速 +27%', '用假跑诱他提前出脚，再争落点',
    {tag:'黑闪连击',detail:'前进低射的整个挥脚阶段都能触发黑闪',symbol:'bolt',color:'#401d38',light:'#ff676a'}],
  // 伏黑惠
  ['megumi','追球抢断', '追赶前方 90 以外的球，跑速 +20%，加速度 +30%', '玉犬', '对手最后触球时前进低射，压低球路并冲刺 0.75 秒', '用挑射越过他的追击路线',
    {tag:'嵌合暗翳庭',detail:'无需对手先触球，前进低射就能发动玉犬',symbol:'paw',color:'#304b62',light:'#acf5de'}],
  // 钉崎野蔷薇
  ['nobara','精准远射', '己方半场单按射门，触距 +12', '共鸣', '在己方半场单按射门，弧线球瞄向横梁下方', '提前起跳拦截高球，逼她越过中线',
    {tag:'簪',detail:'越过中线后，单按射门也能发动共鸣',symbol:'nail',color:'#b53c63',light:'#ffe1a4'}],
  // 由比滨结衣
  ['yui','抢先弹射', '地面前进射门触距 +12', '团子弹射', '前进射门，球砸向草地再弹起，水平球速 +12%', '别急着跳，退半步封住落点',
    {tag:'呀哈喽',detail:'前进射门触距再加 18，可隔一步抢先出脚',symbol:'heart',color:'#d9557d',light:'#ffeadb'}],
  // 朝比奈实玖瑠
  ['mikuru','后撤快射', '后退跑速 +12%，后退加速度 +50%', '实玖瑠光线', '球下落时起脚，打出快速平射', '尽量贴地射门，别给她接落球的机会',
    {tag:'未来来信',detail:'球还在上升时也能打出实玖瑠光线',symbol:'clock',color:'#d1793a',light:'#fff3c2'}],
  // 明月栞那
  ['kanna','凌空挑射', '在对方半场前进跑速 +15%', '月下之镰', '跳起迎着来球射门，弧线绕向横梁下方', '压低球路，别让她在空中迎球',
    {tag:'蝶归',detail:'凌空射门无需迎球也能发动月下之镰',symbol:'butterfly',color:'#8a63c1',light:'#fae5ff'}],
  // 墨染希
  ['nozomi','前场补射', '落地恢复时间 −25%', '元气满杯', '在对方半场地面单按射门，补射冷却缩至 0.09 秒', '把球顶向远处，避开她的第二脚',
    {tag:'再来一杯',detail:'全场地面单按射门，补射冷却缩至 0.045 秒',symbol:'cup',color:'#328978',light:'#fff7cf'}],
  // 七海建人
  ['nanami','七三弹射', '松开方向键，制动力 +85%', '十划咒法', '距门线至少 120 时，地面单按射门，水平球速 +12%，球在全程七成处落地', '盯住七三分界，贴地挡住反弹前的球',
    {tag:'时间外劳动',detail:'前进低射也能打出七三弹射，低射水平球速 +25%',symbol:'ratio',color:'#9b681e',light:'#fff294'}],
  // 夜刀神十香
  ['tohka','凌空重砸', '凌空射门触距 +14', '鏖杀公', '跳至半空再射门，水平球速 +18%，球砸地后高高弹起', '让过第一落点，在反弹后争顶',
    {tag:'最后之剑',detail:'刚离地也能发动鏖杀公，凌空触距再加 16',symbol:'sword',color:'#7152be',light:'#ffe6a3'}],
  // 时崎狂三
  ['kurumi','挑射追击', '反向折返时制动力 +90%', '刻刻帝', '后退挑射后，0.7 秒内前进跑速 +45%，加速度 +60%', '提前回防，别让她追上自己的挑射',
    {tag:'一之弹',detail:'所有地面射门都能加速追击，持续 0.85 秒',symbol:'dial',color:'#9c293d',light:'#ffda83'}],
  // 四糸乃
  ['yoshino','冰雪牵制', '地面迎球触距 +15', '冰结傀儡', '己方半场单按射门，让无道具效果的对手减速 1 秒', '趁道具生效时压上，或把她逼出后场',
    {tag:'冰结铠甲',detail:'冰结傀儡改为冰封对手 0.55 秒，仍受抗性影响',symbol:'rabbit',color:'#2582ac',light:'#d7fffa'}],
  // 五河琴里
  ['kotori','后场重炮', '地面前进加速度 +50%', '灼烂歼鬼', '己方半场前进低射，水平球速 +16%，弧线直扑球门上角', '在球门前留出起跳空间，抢先顶出高球',
    {tag:'炮击模式',detail:'越过中线后，前进低射也能发动灼烂歼鬼',symbol:'flame',color:'#c84325',light:'#ffdc82'}],
  // MyGO!!!!! · 高松灯、千早爱音、要乐奈、长崎素世、椎名立希
  ['tomori','逆风远射','落后时跑速 +19%','心声','落后时单按射门，快速弧线球直扑球门中段','抢先迎球，别等球落到门前',
    {tag:'尽情呐喊',detail:'平局或领先时，单按射门也能发动心声',symbol:'mic',color:'#5176a2',light:'#e1f5ff'}],
  ['anon','前场抢拍','越过中线后前进跑速 +12%，加速度 +55%','抢拍','在对方半场前进低射，出脚间隔缩至 0.10 秒','后撤诱她压上，再挑射空当',
    {tag:'聚光灯',detail:'全场前进低射都能抢拍，出脚间隔缩至 0.055 秒',symbol:'pick',color:'#cf5879',light:'#ffe4ef'}],
  ['rana','空中突袭','空中反向制动力 +75%','猫步','起跳上升时凌空射门，打出微微上扬的快速平射','等她起跳再退，抢下落点',
    {tag:'野猫独奏',detail:'凌空触距 +22，下落时也能发动猫步',symbol:'cat',color:'#278986',light:'#cbfff1'}],
  ['soyo','后撤牵制','后退跑速 +18%','低音和弦','在己方半场后退挑射，让无道具效果的对手减速 1.2 秒','带着道具压上，或抢在她后撤前起脚',
    {tag:'和声',detail:'越过中线后，后退挑射也能让对手减速',symbol:'bass',color:'#b07334',light:'#ffedb4'}],
  ['taki','反弹重射','出脚间隔 −18%','双踩','球反弹后 0.22 秒内前进射门，砸地弹起，水平球速 +15%','抢在球落地前把它顶走',
    {tag:'重拍',detail:'前进射门就能发动双踩，无需等球反弹',symbol:'sticks',color:'#61539b',light:'#e6ddff'}],
  // Ave Mujica · 丰川祥子、若叶睦、三角初华、八幡海铃、祐天寺若麦
  ['sakiko','半程弹射','松开方向键，制动力 +72%','断章','己方半场单按射门，水平球速 +16%，球在半程触地反弹','盯紧中途落点，迎上去抢断',
    {tag:'终幕',detail:'己方半场前进低射也能打出半程弹射',symbol:'keys',color:'#6356b2',light:'#e3deff'}],
  ['mutsumi','静守反击','地面迎球触距 +14','静音','站稳后单按射门，打出几乎贴着草皮飞行的快球','压迫她移动，留在地面封堵',
    {tag:'面具之下',detail:'不必站稳，单按射门或前进低射都能发动静音',symbol:'crescent',color:'#44886f',light:'#deffdc'}],
  ['uika','截球前插','地面前进加速度 +43%','星轨','对手最后触球时单按射门，球斜向上飞，前进跑速 +36% 持续 0.8 秒','抢先回防，别让她追上自己的球',
    {tag:'晨星',detail:'单按射门即可加速前插，无需对手先触球',symbol:'sun',color:'#b88523',light:'#fff4b9'}],
  ['umiri','后场截击','己方半场跑速 +14%，起步加速度 +28%','低频回击','迎着来球前进射门，低射变弧线，瞄准球门中段','贴身争球，不给她迎球远射的空间',
    {tag:'共振',detail:'前进射门无需迎球也能打出弧线球',symbol:'wave',color:'#356688',light:'#b5edff'}],
  ['nyamu','捕捉空当','落地恢复时间 −36%','闪拍','趁对手跳起前进射门，贴地穿过，水平球速 +23%','稳住地面，等她出脚再起跳',
    {tag:'焦点',detail:'对手在地面时，前进射门也能发动闪拍',symbol:'mirror',color:'#b15685',light:'#ffdeee'}],
  // 初音未来
  ['miku','高音追击','凌空射门触距 +13','三九音阶','后退挑射，弧线瞄准横梁下方，0.39 秒内前进跑速 +39%、加速度 +60%','提前回撤，在球落下前起跳拦截',
    {tag:'未来之歌',detail:'单按射门也能发动三九音阶，加速延长至 0.78 秒',symbol:'synth',color:'#148a93',light:'#affffa'}]
].map(([key,style,passive,skill,trigger,counter,awake])=>({key,style,passive,skill,trigger,counter,awake}))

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
  const awake = match.rhythm[i].seconds > 0
  switch (p.hero) {
    case 'yukino':
      if (braking) grip *= 1.65
      break
    case 'setsuna':
      if (awake || match.score[i] < match.score[1-i]) speed *= 1.22
      break
    case 'okabe':
      if (dir === -forward) speed *= 1.24
      break
    case 'yuki':
      if (p.y < 445) { grip *= 1.55; speed *= 1.15 }
      break
    case 'akira':
      speed *= match.climate === 'rain' ? 1.22 : 1.09
      if (braking && match.climate === 'rain') grip *= 1.45
      if (awake && dir===forward) grip *= 1.45
      break
    case 'sumika':
      if (dir) grip *= 1.45
      break
    case 'natsume':
      grip *= 1.32
      break
    case 'hachiman':
      if ((p.x-480)*forward < 0) { if(dir)grip *= 1.36; speed *= 1.16 }
      break
    case 'asuna':
      if (dir === forward) { grip *= 1.36; speed *= 1.14 }
      state.rush = dir === forward && p.vx * forward > 0 ? Math.min(.5, state.rush + step) : 0
      // A boost never negates a slow or stacks on top of a speed pickup.
      if (state.dash && !['slow','speed'].includes(p.power?.type)) speed *= 1.30
      break
    case 'megumi':
      if (dir === forward && (state.dash > 0 || (match.ball.x-p.x)*forward > 90)) {
        grip *= 1.30
        // The chase and the follow-through are alternatives, never multiplied.
        if (!['slow','speed'].includes(p.power?.type)) speed *= state.dash > 0 ? 1.30 : 1.20
      }
      break
    case 'mikuru':
      if (dir === -forward) { grip *= 1.50; speed *= 1.12 }
      break
    case 'kanna':
      if (dir === forward && (p.x-480)*forward > 0) speed *= 1.15
      break
    case 'nanami':
      if (!dir) grip *= 1.85
      break
    case 'kurumi':
      if (dir * p.vx < 0) grip *= 1.90
      if (state.dash > 0 && dir === forward && !['speed','slow'].includes(p.power?.type)) {
        speed *= 1.45
        if (!braking || !p.vx) grip *= 1.60
      }
      break
    case 'kotori':
      if (dir === forward && p.y === 445 && p.vx * forward >= 0) grip *= 1.50
      break
    case 'tomori':
      if (match.score[i] < match.score[1-i]) speed *= 1.19
      break
    case 'anon':
      if (dir === forward && (p.x-480)*forward > 0) {
        speed *= 1.12
        if (p.vx*forward >= 0) grip *= 1.55
      }
      break
    case 'rana':
      if (p.y < 445 && dir*p.vx < 0) grip *= 1.75
      break
    case 'soyo':
      if (dir === -forward) speed *= 1.18
      break
    case 'sakiko':
      if (!dir) grip *= 1.72
      break
    case 'uika':
      if (dir === forward && p.y === 445 && p.vx*forward >= 0) grip *= 1.43
      if (dir === forward && state.dash > 0 && !['speed','slow'].includes(p.power?.type)) speed *= 1.36
      break
    case 'umiri':
      if ((p.x-480)*forward < 0) {
        speed *= 1.14
        if (dir && dir*p.vx >= 0) grip *= 1.28
      }
      break
    case 'miku':
      if (dir === forward && state.dash > 0 && !['speed','slow'].includes(p.power?.type)) {
        speed *= 1.39
        if (p.vx*forward >= 0) grip *= 1.60
      }
      break
  }
  return {speed, grip}
}

// Contact range is measured ball-centre to player-centre. Extra reach is
// conditional so defenders must still time an interception and pick a side.
export function kickReach(match,i,aim,air) {
  const p=match.players[i], b=match.ball, dir=i?-1:1
  const awake=match.rhythm[i].seconds>0
  let reach=aim<0&&dir*p.vx < -50?87:66
  if(p.hero==='yukino'&&!air&&b.vx*dir < -105)reach+=awake?24:12
  if(p.hero==='kurisu'&&b.vy>100)reach+=awake?26:10
  if(p.hero==='meiya'&&air)reach+=awake?28:8
  if(p.hero==='natsume'&&aim<0&&awake)reach+=20
  if(p.hero==='yui'&&!air&&aim>0)reach+=awake?30:12
  if(p.hero==='tohka'&&air)reach+=awake?30:14
  if(p.hero==='yoshino'&&!air&&b.vx*dir < -105)reach+=15
  if(p.hero==='rana'&&air&&awake)reach+=22
  if(p.hero==='mutsumi'&&!air&&b.vx*dir < -105)reach+=14
  if(p.hero==='miku'&&air)reach+=13
  if(!air&&(p.x-480)*dir<0){
    if(p.hero==='gojo')reach+=awake?32:16
    if(p.hero==='nobara'&&aim===0)reach+=12
  }
  if((p.x-480)*dir<0)reach+=p.attributes?.blockReach??0
  return reach
}

export function pickupRadius(match,i) {
  const hero=match.players[i].hero
  if(hero==='haruhi')return match.rhythm[i].seconds>0?itemRadius.leader:itemRadius.haruhi
  return hero==='mitsuha'?itemRadius.mitsuha:itemRadius.standard
}

// The comparison animation and live shot share one mark, measured from contact.
export function ratioTarget(x,i=0) {
  const gap=(i?74:886)-x
  return gap*(i?-1:1)>=120 ? x+gap*.7 : null
}

// Resolve skill shots against the incoming ball, never the opponent's input.
// Preview and the set-piece kick use the same path without consuming the skill.
export function specialShot(match, i, kind, vector, preview = false) {
  const p = match.players[i], b = match.ball, state = match.formState.players[i]
  const awake = match.rhythm[i].seconds > 0
  if (!p.hero || state.cooldown > 0) return kind
  const dir = i ? -1 : 1
  const incoming = b.vx * dir < -105
  const ground = kind !== 'volley'
  const ownHalf = (p.x - 480) * dir < 0
  const speed = Math.abs(vector.vx)
  const strike = p.attributes?.strike ?? 1
  const kick = (vx, vy, shot = kind) => {
    if (!preview) useTalent(match, i)
    vector.vx = dir * Math.min(1450, vx)
    vector.vy = Math.max(-790, Math.min(790, vy))
    return shot
  }

  switch (p.hero) {
    case 'yukino':
      if (incoming && ground) return kick(Math.max(speed, 1050 * strike), -52, 'drive')
      break
    case 'kazusa':
      if (match.formState.bounce > (awake?0:.16)) return kick(Math.max(speed, 1040 * strike), 320, 'drive')
      break
    case 'setsuna':
      if (kind === 'drive' && (awake||match.score[i] < match.score[1-i])) return kick(speed * 1.15, -208)
      break
    case 'kurisu':
      if (b.vy > 100) return kick(Math.max(speed, 832 * strike), 94, 'drive')
      break
    case 'okabe':
      if ((incoming||awake) && kind === 'lob') return kick(speed * .96, vector.vy - 36)
      break
    case 'mayuri':
      if (kind === 'normal' && (awake||Math.abs(p.vx) < 45)) return kick(speed * 1.24, vector.vy)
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
      if (kind === 'drive' && Math.abs(p.x-match.players[1-i].x) < (awake?300:165)) return kick(speed * 1.20, -95)
      break
    case 'natsume':
      if ((!ownHalf||awake) && kind === 'lob') {
        // A short, lower arc that still descends inside the goalmouth.
        const distance = Math.abs((i ? 74 : 886) - b.x)
        const t = ownHalf ? Math.min(1.08,.83+(distance-406)/1450) : .83
        return kick(Math.max(120, distance * 1.037 / t), (370 - b.y) / t - 630 * (t + 1/180))
      }
      break
    case 'mitsuha':
      if (awake || p.power?.type === 'speed' || p.power?.type === 'strike') {
        if (!preview) p.ready = Math.min(.065, p.ready)
        return kick(speed, vector.vy)
      }
      break
    case 'hachiman':
      if (ground && (awake||match.players[1-i].y < 429)) return kick(Math.max(speed, 1010 * strike), -42, 'drive')
      break
    case 'asuna':
      if (kind === 'drive' && state.rush >= (awake ? .12 : .35)) {
        if (!preview) state.dash = .85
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
    case 'gojo':
      if (ground && ownHalf && incoming) return kick(Math.max(speed,955 * strike), -254, 'normal')
      break
    case 'yuji':
      // swing counts down from 0.235 s. A set piece is always a fresh swing.
      if (kind === 'drive' && (preview || awake || p.swing >= .235 - .06)) return kick(speed * 1.27, -86)
      break
    case 'megumi':
      if (kind === 'drive' && (awake || match.lastTouch === 1-i)) {
        if (!preview) state.dash = .75
        return kick(speed * 1.07, -38)
      }
      break
    case 'nobara':
      if (kind === 'normal' && (ownHalf || awake)) {
        // Aim after the shared strong-shot and awakening speed adjustments.
        vector.targetY = 336
        return kick(speed * 1.24, vector.vy)
      }
      break
    case 'yui':
      if (kind === 'drive') return kick(speed * 1.12, 420)
      break
    case 'mikuru':
      if (b.vy > 100 || (awake && b.vy < -100)) return kick(Math.max(speed,1080 * strike), -55, 'drive')
      break
    case 'kanna':
      if (kind === 'volley' && (incoming || awake)) {
        // Even a high volley needs room to clear the keeper and dip under the bar.
        vector.targetY = 342
        return kick(speed * 1.08, vector.vy)
      }
      break
    case 'nozomi':
      if (kind === 'normal' && (awake || (p.x-480)*dir > 0)) {
        if (!preview) p.ready = Math.min(awake ? .045 : .09, p.ready)
        return kick(speed, vector.vy)
      }
      break
    case 'nanami':
      if (kind === 'normal' || (awake && kind === 'drive')) {
        const target = ratioTarget(b.x,i)
        if (target === null) break
        vector.bounceX = target
        return kick(speed * (kind === 'drive' ? 1.25 : 1.12), vector.vy)
      }
      break
    case 'tohka':
      if (kind === 'volley' && (awake || p.y <= 410)) return kick(speed * 1.18, 490)
      break
    case 'kurumi':
      if (kind === 'lob' || (awake && ground)) {
        if (!preview) state.dash = awake ? .85 : .70
        return kick(speed, vector.vy)
      }
      break
    case 'yoshino':
      if (kind === 'normal' && ownHalf && !match.players[1-i].power) {
        if (!preview) match.applyPower(1-i, awake ? 'freeze' : 'slow', awake ? .55 : 1)
        return kick(speed, vector.vy)
      }
      break
    case 'kotori':
      if (kind === 'drive' && (ownHalf || awake)) {
        vector.targetY = 335
        return kick(speed * 1.16, vector.vy)
      }
      break
    case 'tomori':
      if (kind === 'normal' && (awake || match.score[i] < match.score[1-i])) {
        vector.targetY = 374
        return kick(920 * strike, vector.vy)
      }
      break
    case 'anon':
      if (kind === 'drive' && (awake || (p.x-480)*dir > 0)) {
        if (!preview) p.ready = Math.min(p.ready, awake ? .055 : .10)
        return kick(speed, -49)
      }
      break
    case 'rana':
      // A volley preview at a restart is shown before the jump begins.
      if (kind === 'volley' && (awake || p.vy < 0 || (preview && match.restart))) return kick(speed * 1.20, -128)
      break
    case 'soyo':
      if (kind === 'lob' && (ownHalf || awake) && !match.players[1-i].power) {
        if (!preview) match.applyPower(1-i, 'slow', 1.2)
        return kick(speed, vector.vy)
      }
      break
    case 'taki':
      if (kind === 'drive' && (awake || match.formState.bounce > .18)) return kick(speed * 1.15, 458)
      break
    case 'sakiko':
      if (ownHalf && (kind === 'normal' || (awake && kind === 'drive'))) {
        vector.bounceX = (b.x + (i ? 74 : 886)) / 2
        return kick(speed * 1.16, vector.vy)
      }
      break
    case 'mutsumi':
      // A released direction still counts as a drive during the aim buffer.
      if (awake ? kind === 'normal' || kind === 'drive' : kind === 'normal' && Math.abs(p.vx) < 45) {
        return kick(1060 * strike, -34, 'drive')
      }
      break
    case 'uika':
      if (kind === 'normal' && (awake || match.lastTouch === 1-i)) {
        if (!preview) state.dash = .8
        return kick(speed * 1.10, -365)
      }
      break
    case 'umiri':
      if (kind === 'drive' && (awake || incoming)) {
        vector.targetY = 367
        return kick(speed * 1.09, vector.vy, 'normal')
      }
      break
    case 'nyamu':
      if (kind === 'drive' && (awake || match.players[1-i].y < 429)) return kick(speed * 1.23, -30)
      break
    case 'miku':
      if (kind === 'lob' || (awake && kind === 'normal')) {
        if (!preview) state.dash = awake ? .78 : .39
        // A roughly one-second arc, even from beyond the range of a standard lob.
        // The shared solver applies drag and gravity once at contact.
        const gap = Math.abs((i ? 74 : 886) - b.x)
        vector.targetY = 339
        return kick(Math.max(135, gap * 1.04), vector.vy, 'lob')
      }
      break
  }
  return kind
}
