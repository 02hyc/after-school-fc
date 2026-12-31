import {names,teamLabel} from './roster.js?v=bands42'
import {profiles} from './profiles.js?v=bands42'
import {drawPlayer} from './sprites.js?v=bands42'
import {titleOf,progressOf,career} from './career.js?v=bands42'
import {talents} from './talents.js?v=bands42'
import {lanes,gamesPlayed,offer,taken,counts,trainingSummary,trainingGains} from './training.js?v=impact'
import {readPattern} from './reading.js'
import {awakening,awakeningText} from './rhythm.js?v=items'

const portraitMarkup=(id,mood='intro')=>`<canvas width="180" height="204" data-star="${id}" data-pose="${mood}" aria-hidden="true"></canvas>`
// Display groups can move without changing any saved player or network ID.
// Keep each series together on a page, including the original two starters.
const featured=['mygo','miku','youth','mujica','spirits','album','academy','sao','muv','cafe','haruhi','rea','gate']
const works=[...new Set([...featured,...profiles.map(p=>p.world)])]
const firstPageStars=new Set([22,23,24,25])
export const rosterIds=works.flatMap(work=>profiles.flatMap((p,i)=>p.world===work?[i]:[])
  .sort((a,b)=>Number(firstPageStars.has(b))-Number(firstPageStars.has(a))))
const rosterSize=9
export function rosterPages(ids,render){
  let html=''
  for(let i=0;i<ids.length;i+=rosterSize){
    const page=ids.slice(i,i+rosterSize)
    html+='<div class="rosterPage" data-count="'+page.length+'">'+page.map(render).join('')+'</div>'
  }
  return html
}
export function rosterTurn(dir){
  return `<button type="button" data-roster-turn="${dir}" aria-label="${dir<0?'上一页':'下一页'}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${dir<0?'M15 5l-7 7 7 7':'M9 5l7 7-7 7'}"/></svg>
  </button>`
}
export function bindRoster(root,tap){
  const pages=[...root.querySelectorAll('.rosterPage')]
  if(!pages.length)return
  const turns=root.querySelectorAll('[data-roster-turn]')
  const counter=root.querySelector('.rosterCount')
  let page=Math.max(0,pages.findIndex(el=>el.querySelector('[aria-pressed=true]')))
  function show(){
    pages.forEach((el,i)=>{el.hidden=page!==i})
    if(counter)counter.textContent=(page+1)+' / '+pages.length
    for(const b of turns){
      const next=page+Number(b.dataset.rosterTurn)
      b.disabled=next<0||next>=pages.length
      b.onclick=()=>{tap?.();page=next;show()}
    }
  }
  show()
}
export function paintPortraits(el){
  bindRoster(el)
  for(const c of el.querySelectorAll('[data-star]')){
    drawPlayer(c.getContext('2d'),0,90,199,187,{index:Number(c.dataset.star),time:.4,mood:c.dataset.pose})
  }
}
export function xpBar(id){
  const {level,earned,needed}=progressOf(id)
  return `<div class="xpLine"><b>Lv.${level}</b><i><i style="width:${100*earned/needed}%"></i></i><small>${level===20?'已满级':earned+' / '+needed}</small></div>`
}
export function receipt({id,xp,level,was}){
  const msg=was===level?'':level===5?'解锁星光庆祝':'晋级 · '+titleOf(id)
  return `<div class="receipt"><div>${portraitMarkup(id,level===was?'idle':'win')}<div><div class="xpName"><b>${names[id]}</b><span>+${xp} 经验</span></div>${xpBar(id)}</div></div>${msg?'<small>'+msg+'</small>':''}</div>`
}

const exercises=[
  '<path d="M4 24h11m-7 7h8m-2-14h6M26 11l12 4 6 8m-6-8-11 14 10 6-3 10m-7-16-10 12H6"/><circle cx="42" cy="7" r="3"/>',
  '<circle cx="29" cy="25" r="17"/><path d="m29 17 8 6-3 9H24l-3-9 8-6Zm0 0V9m8 14 8-4M34 32l5 6M24 32l-5 6m2-15-8-4M3 27h5m-2-9h4M1 35h9"/>',
  '<path d="M26 5Q16 12 8 12v11q0 12 18 22 18-10 18-22V12q-9 0-18-7ZM17 25l6 6 12-14"/>'
]
export function trainingCards(cup){
  const n=counts(cup)
  const cards=offer(cup).map(course=>{
    const {lane,id,name,detail}=course, route=lanes[lane]
    const bonus=n[lane]===1?'解锁「'+route.advanced+'」':n[lane]>1?route.advanced+'已解锁':'同类两次解锁「'+route.advanced+'」'
    return `<button class="lesson" style="--tone:${route.color}" data-course="${id}" aria-pressed="false">
      <span>${route.name}　${n[lane]} → ${n[lane]+1}</span>
      <svg aria-hidden="true" viewBox="0 0 52 50">${exercises[lane]}</svg>
      <b>${name}</b><span class="benefit">${detail}</span>
      <small>${bonus}</small></button>`
  }).join('')
  return `<div class="lessonPlayer">${portraitMarkup(cup.avatar)}<b>${names[cup.avatar]}</b><span>已赛 ${gamesPlayed(cup)} 场</span></div>
   <div class="lessons">${cards}</div><div id="lessonTip" role="status">选择一项训练，本届欧冠内持续生效。</div>`
}
// Keep signs, numbers and units together on narrow screens. Only local
// skill and course descriptions enter this formatter, never saved user text.
export function statText(text){
  const marked=text.replace(/[+−-]?\d+(?:\.\d+)?(?:\s*(?:%|毫秒|秒|倍|次|格))?/g,'<span class="scoutValue">$&</span>')
  return marked.split('，').map((part,i,parts)=>{
    const clause=i<parts.length-1?part+'，':part
    return i&&/\d/.test(part)?'<span class="statPhrase">'+clause+'</span>':clause
  }).join('')
}
export function awakeText(awake){
  return `<b class="burstName">觉醒 · ${awake.tag}</b>${statText(awake.detail)}`
}
export function sharedAwakening(){
  return `<div class="baseBurst"><b>通用觉醒</b><span>${statText(awakeningText)}</span></div>`
}
export function trainingNotes(cup){
  const courses=taken(cup)
  if(!courses.length)return '<p class="seasonNotes"><b>本届训练</b><span>'+trainingSummary(cup)+'</span></p>'
  const n=counts(cup)
  const totals=trainingGains(cup).map(({label,value})=>`<span>${label} <b>${value}</b></span>`).join('')
  const included=[n[1]>=2?'追击的间隔缩短':'',n[2]>=2?'沉着的后场触距':''].filter(Boolean)
  return `<details class="seasonNotes">
    <summary><b>训练累计</b><span class="gainList">${totals}</span></summary>
    <p>${trainingSummary(cup)}</p>
    <dl>
      ${lanes.map((lane,i)=>n[i]>=2?'<dt>'+lane.advanced+'</dt><dd>'+statText(lane.effect)+'</dd>':'').join('')}
      ${courses.map(c=>'<dt>'+c.name+'</dt><dd>'+statText(c.detail)+'</dd>').join('')}
    </dl>
    ${included.length?'<small>累计数值已包含'+included.join('和')+'。</small>':''}
  </details>`
}
// Optional stories appear for these pairings in either order, without a stat bonus.
export const encounters=[
  [[1,2],'届不到的进球','雪菜说，最后一球踢完，三个人再去一次音乐室吧。','snow'],
  [[16,17],'云海上的决斗','桐人刚准备出第二脚，亚丝娜已经笑着截走了球。','breeze'],
  [[0,15],'奉仕部加时赛','八幡想用一场平局交差，雪乃把球摆回了开球点。','petals'],
  [[3,4],'另一条世界线','红莉栖拿出了落点记录。冈部坚持要把这一页封存。','rain'],
  [[6,7],'放学后的异常事件','春日宣布下次换一颗会消失的球。有希默默记下了规则。','clear'],
  [[10,11],'明天仍在这里','训练结束后，两人约好了明天再在同一块草地见面。','fog'],
  [[18,19],'老师，接招！','虎杖盯着球门蓄了半天力。五条悟把眼罩往上推了一点，终于从门柱旁站直了。','clear'],
  [[20,21],'放学前的最后一球','钉崎说进了这球就去逛街。伏黑没说话，先把悄悄叼走足球的玉犬叫了回来。','petals'],
  [[22,0],'曲奇的秘密','结衣答应赢球的人可以先挑一块。雪乃低头看了看，盒里每一块都是猫的形状。','petals'],
  [[22,15],'海边的约定','八幡说只陪她练到最后一班车。结衣指着栏杆旁的自行车，笑眯眯地又摆了一颗球。','breeze'],
  [[23,6],'禁止事项','春日追问明天的比分。实玖瑠捧着茶杯摇了摇头，却悄悄把球往左挪了半步。','clear'],
  [[24,25],'打烊后的加时赛','希提议输的人负责洗杯子。栞那正准备挽袖子，忽然想起店里新装了洗碗机。','fog'],
  [[26,19],'六点零一分','「七海海，再教我一次吧！」七海看了眼表，松开领带，重新在草地上画了十道刻度。','breeze'],
  [[27,28],'多借一秒','钟楼刚敲过六下，狂三就追上了自己的挑射。十香已经跳了起来，手里还攥着没吃完的面包。','stars'],
  [[29,30],'冰火练习赛','琴里说输家要请客。四糸乃还没来得及点头，四糸奈已经把冰淇淋的口味报完了。','snow'],
  [[31,32],'练习室的钥匙','爱音说，踢到进球就去排练。灯把球摆回中圈，问她明天还来不来。','rain'],
  [[33,35],'数到四再踢','立希才数到二，乐奈已经追着球跑远了。她回过头来，倒是正好踩中第四拍。','breeze'],
  [[34,37],'菜园旁的长椅','素世把两瓶茶并排放好。睦从包里摸出一根洗过的黄瓜，一人一半。','petals'],
  [[36,38],'谢幕后的一球','剧场熄了灯，初华指着球门上方的星星。祥子把鞋尖对准了同一个方向。','stars'],
  [[39,40],'一镜到底','若麦对镜头比了个手势。海铃看了看时间，留给她们补拍的刚好还有一场。','fog'],
  [[41,31],'传到海的另一边','海风里有一句没唱完的旋律。未来轻轻哼了两遍，灯翻开笔记本，在空行里添了几个字。','breeze']
]
export const pairing=ids=>encounters.find(([pair])=>pair.every(n=>ids.includes(n)))
const seconds=n=>(Math.ceil(n*10)/10).toFixed(1)+' 秒'
function liveStatus(game,i){
  const charge=game.rhythm[i],cooldown=game.formState.players[i].cooldown
  // Cooldown ticks faster only while the current burst lasts.
  const boosted=Math.min(charge.seconds,cooldown/awakening.cooldown)
  const wait=cooldown-boosted*(awakening.cooldown-1)
  const state=charge.seconds>0?'觉醒 '+seconds(charge.seconds):charge.used?'觉醒结束':'能量 '+Math.floor(charge.energy)+'%'
  return state+' · '+(wait>0?'冷却 '+seconds(wait):'球技 '+charge.skills+' 次')
}
export function duelCard(ids,game,cup){
  const cols=ids.map((id,i)=>{
    const t=talents[id]
    const status=game?liveStatus(game,i):t.style
    return `<section class="faceoff"><header>${portraitMarkup(id)}<div><b>${names[id]}</b><small>${status}</small></div></header>
      <p><em>被动</em>${statText(t.passive)}</p>
      <p><em>${t.skill}</em>${statText(t.trigger)}</p>
      <p class="burstLine${game?.rhythm[i].seconds>0?' lit':''}">${awakeText(t.awake)}</p></section>`
  }).join('')
  const pattern=game&&readPattern(game.history,game.plan?.reading)
  const pair=pairing(ids)
  return `${pair?'<p class="duelName">特别对决　·　'+pair[1]+'</p>':''}<div class="foes">${cols}</div>
    ${cup?trainingNotes(cup):''}
    ${sharedAwakening()}
    <div class="opponentNote"><b>对位建议</b>　${talents[ids[1]].counter}${pattern?'<div><b>对手正在'+pattern.label+'</b>　'+pattern.hint+'</div>':''}</div>`
}
export function playerPage(id){
  const stats=career[id],level=progressOf(id).level
  const numbers=[['出场',stats.games],['胜场',stats.wins],['进球',stats.goals],['球技',stats.skills],['爆冷',stats.upsets],['欧冠',stats.cups]]
  return `<div class="playerLog">
   <div class="logFace">${portraitMarkup(id,level>=3?'win':'idle')}<b>${names[id]}</b><small>${titleOf(id)}</small></div>
   <div class="logData">${xpBar(id)}
   <div class="sixStats">${numbers.map(([name,val])=>'<span><b>'+val+'</b>'+name+'</span>').join('')}</div>
   <p>${level>=20?'已获得传奇称号':level>=5?'星光庆祝已解锁 · 20 级获得传奇称号':level>=3?'专属称号已解锁 · 5 级解锁星光庆祝':'3 级解锁专属称号，5 级解锁星光庆祝'}</p></div></div>
   <div class="lineupStrip">${rosterTurn(-1)}<div>${rosterPages(rosterIds,i=>'<button data-log="'+i+'" aria-label="'+names[i]+'" aria-pressed="'+(i===id)+'">'+portraitMarkup(i)+'</button>')}</div>${rosterTurn(1)}</div>`
}
export function albumMarkup(album){
  const cups=album.cups.map(c=>`<div class="cupMemory"><b>${teamLabel(c.team)}</b><span>${names[c.id]}</span><b>${c.score.join(' – ')}${c.pens?'（点球 '+c.pens.join(' – ')+'）':''}</b><span>${teamLabel(c.rival)}</span></div>`).join('')
  return `<div class="memoryList">${cups||'<p>夺冠后，这里会留下最近五届决赛的比分。</p>'}
    <h3>特别对决　${album.encounters.length} / ${encounters.length}</h3>
    ${encounters.map(([[a,b],title,text],i)=>`<section class="encounter ${album.encounters.includes(i)?'kept':''}">
      ${portraitMarkup(a)}${portraitMarkup(b)}<div><b>${album.encounters.includes(i)?title:names[a]+' × '+names[b]}</b>
      <p>${album.encounters.includes(i)?text:'踢完一场，收藏这段回忆。'}</p></div><button data-encounter="${i}">${album.encounters.includes(i)?"重温":"约战"}</button></section>`).join('')}</div>`
}
export function readAlbum(raw){
  const team=n=>Number.isInteger(n)&&n>=0&&n<36
  const score=s=>Array.isArray(s)&&s.length===2&&s.every(n=>Number.isInteger(n)&&n>=0&&n<1000)
  const cups=Array.isArray(raw?.cups)?raw.cups.slice(0,5).filter(c=>c&&team(c.team)&&team(c.rival)&&Number.isInteger(c.id)&&talents[c.id]&&score(c.score)&&(!c.pens||score(c.pens))):[]
  return {cups,encounters:encounters.map((_,i)=>i).filter(i=>Array.isArray(raw?.encounters)&&raw.encounters.includes(i))}
}
