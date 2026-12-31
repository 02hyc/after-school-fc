import {itemRadius} from './items.js'
// IDs follow profiles.js. Descriptions are shown in the picker and in scouting.
export const talents = [
  // 雪之下雪乃
  ['yukino','停球反击', '急停制动力 +65%，地面迎球触距 +12', '绝对理性', '地面迎球射门，停球 0.1 秒后回击，期间可改方向', '趁她停球时贴近出脚抢断',
    {tag:'冰镜',detail:'迎球触距再加 12',symbol:'snow',color:'#398fd3',light:'#e4faff'}],
  // 冬马和纱
  ['kazusa','节奏射手', '出脚间隔 −22%', '切分音', '球将落地或弹起后 0.24 秒内抢射，被挡后长按补射', '把球解围到远处，避开她的补射',
    {tag:'终章',detail:'弹起后 0.4 秒内可抢射，最多补射两次',symbol:'note',color:'#8263ca',light:'#fff0ff'}],
  // 小木曾雪菜
  ['setsuna','逆境追分', '落后时跑速 +10%，后退再提速 24%', '安可', '失球后平分或落后，开球后 4 秒内地面触距 +22，出脚间隔 −30%', '开球后先拉开距离，等安可结束',
    {tag:'返场',detail:'平局或领先也能提速，安可延长至 4.8 秒',symbol:'note',color:'#e18349',light:'#ffe4ac'}],
  // 牧濑红莉栖
  ['kurisu','预判落点', '显示空中球落点，下落球触距 +10', '世界线', '拉开距离接落球，单按或前进射门，球先低飞再上扬', '贴近她封堵，别给球留出变轨空间',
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
  ['meiya','凌空截击', '头球发力 +42%，凌空触距 +8', '一闪', '起跳上升时迎球射门，触距再加 12，瞄准球门中段', '等她开始下落，再把球送过中场',
    {tag:'剑闪',detail:'凌空触距再加 20，任意凌空射门都能发动',symbol:'blade',color:'#715dd4',light:'#e4deff'}],
  // 鉴纯夏
  ['sumika','近身抢攻', '起步加速度 +45%', '全力一击', '距对手不足 218 时前进射门，触距 +10，自动挑球过顶', '保持距离，提前回撤接挑射',
    {tag:'零距离',detail:'挑球过顶的触发距离扩大到 320',symbol:'spark',color:'#eb6971',light:'#ffdae5'}],
  // 四季夏目
  ['natsume','巧射过顶', '起步加速度、急停制动力 +32%', '蝶舞', '在对方半场后退挑射，小弧线过顶', '提前回防，在落点等球',
    {tag:'蝶影',detail:'全场可触发蝶舞，后退射门触距 +20',symbol:'spark',color:'#4a92bf',light:'#ece8ff'}],
  // 宫水三叶
  ['mitsuha','道具强化', '疾速和强射持续 6 秒，拾取半径 +12', '结绳', '带着增益射门，缩短下次出脚间隔', '等增益消退，再和她拼抢',
    {tag:'红线',detail:'无增益时也能发动结绳',symbol:'ring',color:'#d03d47',light:'#fff0cd'}],
  // 爱德华
  ['ed','起跳筑墙', '起跳速度 +9%，顶点高度约 +19%', '钢之炼成', '起跳处留下矮墙，1.25 秒内弹回一次迎面低球', '挑过矮墙，或等墙消失再低射',
    {tag:'炼成阵',detail:'矮墙持续时间延长至 1.55 秒',symbol:'ring',color:'#c88926',light:'#ffef98'}],
  // 比企谷八幡
  ['hachiman','抢断反击', '己方半场跑速 +16%，起步加速度 +36%', '反其道行', '对手离地时在地面射门，打出贴地球', '稳住地面防守，少做无谓起跳',
    {tag:'死角',detail:'对手站在地面也能发动反其道行',symbol:'blade',color:'#477fb1',light:'#d1f9ff'}],
  // 亚丝娜
  ['asuna','高速压迫', '前进跑速 +6%，前进加速度 +36%', '闪光', '前冲 0.16 秒后地面射门，触距 +34，追球和折返加速', '用高球越过她，打断地面冲刺',
    {tag:'星闪',detail:'前冲 0.08 秒即可发动闪光',symbol:'blade',color:'#ec8c43',light:'#fff7c5'}],
  // 桐人
  ['kirito','连续进攻', '出脚间隔 −16%', '二刀流', '被挡或中框后立即补射，触距 +18，地面挑过站立对手', '封堵时把球解围到远处',
    {tag:'双星',detail:'出脚间隔再缩短 30%',symbol:'blade',color:'#367ac1',light:'#cbf6ff'}],
  // 五条悟
  ['gojo','远距拦截', '己方半场地面触距 +16', '赫', '迎面来球水平速度超过 950，靠近到 115 以内自动弹回', '改用慢挑射，绕过自动拦截',
    {tag:'无量空处',detail:'己方半场地面触距再加 16',symbol:'infinity',color:'#5868df',light:'#b7fcff'}],
  // 虎杖悠仁
  ['yuji','抢点强射', '落地恢复时间 −30%', '黑闪', '前进低射，出脚后 0.06 秒内触球，可穿过一次身体封堵', '迎球按射门解围，别只用身体挡球',
    {tag:'黑闪连击',detail:'前进低射的整个挥脚阶段都能触发黑闪',symbol:'bolt',color:'#401d38',light:'#ff676a'}],
  // 伏黑惠
  ['megumi','追球抢断', '追赶前方 90 以外的球，跑速 +20%，加速度 +30%', '玉犬', '对手最后触球时前进低射，压低球路并冲刺 0.75 秒', '用挑射越过他的追击路线',
    {tag:'嵌合暗翳庭',detail:'无需对手先触球，前进低射就能发动玉犬',symbol:'paw',color:'#304b62',light:'#acf5de'}],
  // 钉崎野蔷薇
  ['nobara','精准远射', '己方半场单按射门，触距 +12', '共鸣', '在己方半场单按射门，弧线球瞄向横梁下方', '提前起跳拦截高球，逼她越过中线',
    {tag:'簪',detail:'越过中线后，单按射门也能发动共鸣',symbol:'nail',color:'#b53c63',light:'#ffe1a4'}],
  // 由比滨结衣
  ['yui','抢先弹射', '地面前进射门触距 +12', '团子弹射', '前进射门，球第一次落地小跳，第二次减速高弹', '趁第一跳还低，迎上去出脚解围',
    {tag:'呀哈喽',detail:'前进射门触距再加 18，可隔一步抢先出脚',symbol:'heart',color:'#d9557d',light:'#ffeadb'}],
  // 朝比奈实玖瑠
  ['mikuru','延迟快射', '后退跑速 +12%，后退加速度 +50%', '实玖瑠光线', '接快速下落的球射门，球停顿 0.12 秒再平射，挑射除外', '趁球停顿时上抢，主动出脚解围',
    {tag:'未来来信',detail:'球还在上升时也能打出实玖瑠光线',symbol:'clock',color:'#d1793a',light:'#fff3c2'}],
  // 明月栞那
  ['kanna','凌空挑射', '在对方半场前进跑速 +15%', '月下之镰', '跳至离地 33 以上迎球射门，弧线直奔横梁下方', '压低球路，别让她在空中迎球',
    {tag:'蝶归',detail:'跳够高度即可发动，不限来球方向',symbol:'butterfly',color:'#8a63c1',light:'#fae5ff'}],
  // 墨染希
  ['nozomi','前场补射', '落地恢复时间 −25%', '元气满杯', '在对方半场地面单按射门，补射冷却缩至 0.09 秒', '把球顶向远处，避开她的第二脚',
    {tag:'再来一杯',detail:'全场地面单按射门，补射冷却缩至 0.045 秒',symbol:'cup',color:'#328978',light:'#fff7cf'}],
  // 七海建人
  ['nanami','七三急坠', '松开方向键，制动力 +85%', '十划咒法', '对攻中距门线至少 220，地面单按射门，球飞过七成后急坠', '提前起跳争顶，别等球开始下坠',
    {tag:'时间外劳动',detail:'满足距离时，前进射门也能触发急坠',symbol:'ratio',color:'#9b681e',light:'#fff294'}],
  // 夜刀神十香
  ['tohka','凌空重砸', '凌空射门触距 +14', '鏖杀公', '跳至离地 35 以上射门，球斜砸草地，首次反弹更高', '抢在第一次落地前出脚解围',
    {tag:'最后之剑',detail:'刚离地也能发动鏖杀公，凌空触距再加 16',symbol:'sword',color:'#7152be',light:'#ffe6a3'}],
  // 时崎狂三
  ['kurumi','挑射回溯', '反向折返时制动力 +90%', '刻刻帝', '后退挑射后加速追出 45，若在 1.45 秒内遭反击则回到原位', '稳住球，等回溯时间结束再反击',
    {tag:'一之弹',detail:'任意地面射门可发动，回溯窗口延至 1.8 秒',symbol:'dial',color:'#9c293d',light:'#ffda83'}],
  // 四糸乃
  ['yoshino','冰雪牵制', '地面迎球触距 +15', '冰结傀儡', '己方半场单按射门，让无道具效果的对手减速 1 秒', '趁道具生效时压上，或把她逼出后场',
    {tag:'冰结铠甲',detail:'冰结傀儡改为冰封对手 0.55 秒，仍受抗性影响',symbol:'rabbit',color:'#2582ac',light:'#d7fffa'}],
  // 五河琴里
  ['kotori','后场重炮', '地面前进加速度 +50%', '灼烂歼鬼', '己方半场前进低射，水平球速 +16%，弧线直扑球门上角', '在球门前留出起跳空间，抢先顶出高球',
    {tag:'炮击模式',detail:'越过中线后，前进低射也能发动灼烂歼鬼',symbol:'flame',color:'#c84325',light:'#ffdc82'}],
  // MyGO!!!!! · 高松灯、千早爱音、要乐奈、长崎素世、椎名立希
  ['tomori','逆风远射','落后时跑速 +19%','心声','落后时单按射门，快速弧线球直扑球门中段','抢先迎球，别等球落到门前',
    {tag:'尽情呐喊',detail:'平局或领先时，单按射门也能发动心声',symbol:'mic',color:'#5176a2',light:'#e1f5ff'}],
  ['anon','前场抢拍','越过中线后前进跑速 +12%，加速度 +55%','抢拍','中线附近或前场，对方出脚后 0.2 秒内迎球抢射，触距 +31','后撤拉开距离，再挑过她的头顶',
    {tag:'聚光灯',detail:'全场都能在对方出脚后抢拍',symbol:'pick',color:'#cf5879',light:'#ffe4ef'}],
  ['rana','空中突袭','空中反向制动力 +75%','猫步','起跳上升时凌空射门，打出微微上扬的快速平射','等她起跳再退，抢下落点',
    {tag:'野猫独奏',detail:'凌空触距 +22，下落时也能发动猫步',symbol:'cat',color:'#278986',light:'#cbfff1'}],
  ['soyo','后撤牵制','后退跑速 +18%','低音和弦','在己方半场后退挑射，让无道具效果的对手减速 1.2 秒','带着道具压上，或抢在她后撤前起脚',
    {tag:'和声',detail:'越过中线后，后退挑射也能让对手减速',symbol:'bass',color:'#b07334',light:'#ffedb4'}],
  ['taki','反弹重射','出脚间隔 −18%','双踩','球反弹后 0.22 秒内前进射门，砸地弹起，水平球速 +15%','抢在球落地前把它顶走',
    {tag:'重拍',detail:'前进射门就能发动双踩，无需等球反弹',symbol:'sticks',color:'#61539b',light:'#e6ddff'}],
  // Ave Mujica · 丰川祥子、若叶睦、三角初华、八幡海铃、祐天寺若麦
  ['sakiko','中线减速','松开方向键，制动力 +72%','断章','留守己方半场，对方快球越过中线时，水平球速降至 57%','带球越过中线再射门',
    {tag:'终幕',detail:'断章使水平球速降至 49%',symbol:'keys',color:'#6356b2',light:'#e3deff'}],
  ['mutsumi','静守反击','地面迎球触距 +14','静音','在地面用身体接低球，控球 0.18 秒，按射门回击','趁她控球时贴近抢断，或改用高球',
    {tag:'面具之下',detail:'立即刷新静音，仍只接迎面低球',symbol:'crescent',color:'#44886f',light:'#deffdc'}],
  ['uika','截球前插','地面前进加速度 +43%','星轨','对手最后触球时单按射门，球斜向上飞，前进跑速 +36% 持续 0.8 秒','抢先回防，别让她追上自己的球',
    {tag:'晨星',detail:'单按射门即可加速前插，无需对手先触球',symbol:'sun',color:'#b88523',light:'#fff4b9'}],
  ['umiri','后场截击','己方半场跑速 +14%，起步加速度 +28%','低频回击','迎着来球前进射门，低射变弧线，瞄准球门中段','贴身争球，不给她迎球远射的空间',
    {tag:'共振',detail:'前进射门无需迎球也能打出弧线球',symbol:'wave',color:'#356688',light:'#b5edff'}],
  ['nyamu','捕捉空当','落地恢复时间 −36%','闪拍','趁对手跳起前进射门，贴地穿过，水平球速 +23%','稳住地面，等她出脚再起跳',
    {tag:'焦点',detail:'对手在地面时，前进射门也能发动闪拍',symbol:'mirror',color:'#b15685',light:'#ffdeee'}],
  // 初音未来
  ['miku','高音追击','凌空射门触距 +13','三九音阶','球距门线不超过 530 时后退挑射，向前加速 0.39 秒','提前回撤，在球落下前起跳拦截',
    {tag:'未来之歌',detail:'射程内单按射门也能发动，加速延至 0.78 秒',symbol:'synth',color:'#148a93',light:'#affffa'}]
].map(([key,style,passive,skill,trigger,counter,awake])=>({key,style,passive,skill,trigger,counter,awake}))

// Shared launch, contact and movement constants (seconds and stadium units).
export const rules = Object.freeze({
  incoming: 950,
  maxHeight: 75,
  sumika: 218,
  sumikaReach: 10,
  mikuRange: 530,
  mikuY: 345,
  mikuCd: 2.7,
  mikuDash: 0.39,
  mikuSpeed: 1.39,
  mikuGrip: 1.6,
  kiritoReach: 18,
  kiritoArc: 0.89,
  bladeY: 364,
  tohkaV: 555,
  bounceTime: 0.72,
  meiyaY: 365,
  meiyaReach: 12,
  asunaRush: 0.16,
  asunaReach: 34,
  asunaDash: 0.42,
  grace: 0.36,
  runSpeed: 1.06,
  turnSpeed: 1.35,
  turnGrip: 1.6,
  followSpeed: 1.15,
  kannaY: 349,
  kannaCd: 3.1,
  delay: 0.12,
  mikuruCd: 3.0,
  beam: 1080,
  anchorLife: 1.45,
  anchorDistance: 45,
  anchorRun: 0.62,
  kurumiSpeed: 1.26,
  kurumiGrip: 1.4,
  ratioY: 365,
  ratioCd: 2.6,
  ratioV: 665,
  ratioRange: 220,
  anonReach: 31,
  anonWindow: 0.2,
  anonCd: 3.4,
  gateSpeed: 0.57,
  gateCd: 3.6,
  gateMin: 275,
  reprise: 4,
  repriseReach: 22,
  repriseReload: 0.7,
  setsunaPace: 1.1,
  kannaHeight: 412,
  mikuruFall: 180,
  pressZone: 80,
  returnSpeed: 1.24,
  shift: 0.28,
  space: 0.33,
  bendMin: 105,
  rise: 515,
  flipPace: 0.78,
  firstReach: 20,
  upbeat: 28,
  encoreReach: 33,
  encoreTime: 0.9,
  yuiRise: 520,
  yuiPace: 0.68,
  smallHop: 145,
  yuiKick: 890,
  wallTime: 1.25,
  wallHeight: 68,
  wallCd: 2.6,
  wallPace: 620,
  wallRise: 430,
  nearAir: 393,
  phrase: 1.5,
  phraseReach: 20,
  beatArc: 0.91,
  beatY: 354
})

export function beatReady(m,i){
  return m.formState.bounce>(m.rhythm[i].seconds>0?0:.16) ||
    (m.ball.vy>100 && m.ball.y>426-rules.upbeat)
}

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
      if (awake || match.score[i] < match.score[1-i]) {
        speed*=rules.setsunaPace
        if(dir===-forward && !['speed','slow'].includes(p.power?.type))speed*=rules.returnSpeed
      }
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
      if (dir === forward) { grip *= 1.36; speed *= rules.runSpeed }
      state.rush = dir === forward && p.vx * forward > 0 ? Math.min(.5, state.rush + step) : 0
      if(state.rush>=(awake ? .08 : rules.asunaRush))state.flashWindow=rules.grace
      else state.flashWindow=Math.max(0,(state.flashWindow||0)-step)
      if(state.flashWindow>0&&braking)grip*=1.45
      if(dir===-forward && (state.dash>0 || state.flashWindow>0)){
        grip*=rules.turnGrip
        if(!['slow','speed'].includes(p.power?.type))speed*=rules.turnSpeed
      }
      // A boost never negates a slow or stacks on top of a speed pickup.
      if (state.dash && dir===forward && !['slow','speed'].includes(p.power?.type)) speed *= rules.followSpeed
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
        speed *= rules.kurumiSpeed
        if (!braking || !p.vx) grip *= rules.kurumiGrip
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
        speed *= rules.mikuSpeed
        if (p.vx*forward >= 0) grip *= rules.mikuGrip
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
  const s=match.formState.players[i]
  if(p.hero==='kazusa'){
    if(s.encore>0&&s.beats>0)reach+=rules.encoreReach
    else if(s.phrase>0)reach+=rules.phraseReach
    else if(s.cooldown<=0&&beatReady(match,i))reach+=rules.firstReach
  }
  if(s.reprise>0 && !air)reach+=rules.repriseReach
  if(p.hero==='anon'&&s.firstBeat>0&&match.lastTouch===1-i&&b.vx*dir < -105&&s.cooldown<=0&&
      (awake||(p.x-480)*dir>-rules.pressZone))reach+=rules.anonReach
  if(s.cooldown<=0){
    if(p.hero==='kirito' && s.follow>0)reach+=rules.kiritoReach
    if(p.hero==='meiya' && air && (awake||b.vx*dir < -105))reach+=rules.meiyaReach
    if(p.hero==='asuna' && !air && s.flashWindow>0)reach+=rules.asunaReach
    if(p.hero==='sumika' && !air && aim>0 && Math.abs(p.x-match.players[1-i].x)<(awake?320:rules.sumika))reach+=rules.sumikaReach
  }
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
  return gap*(i?-1:1)>=rules.ratioRange ? x+gap*.7 : null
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
    case 'nozomi':
      if (kind === 'normal' && (awake || (p.x-480)*dir > 0)) {
        if (!preview) p.ready = Math.min(awake ? .045 : .09, p.ready)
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
  }
  return kind
}
