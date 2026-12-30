import {aggregate, winner, titles} from './cup.js?v=spirits31'
import {shortName, badge, teamLabel} from './roster.js?v=spirits31'

const stages=['附加赛','十六强','八强','四强','决赛']
const scoreText=score=>score?score.join(' – '):'VS'
const stageOf=r=>Math.max(0,Math.floor((r-8)/2))

// On result screens cup.round may point to the next tie, or skip the play-off.
// The round just played is supplied only when returning directly from a game.
export function reviewState(cup,mid,justPlayed=null){
  const review=justPlayed??cup.round
  const tab=review>=8?2:!mid&&(cup.round>0||justPlayed!==null)?0:3
  const round=mid?cup.round:justPlayed??(cup.round-(cup.status==='active'?1:0))
  // Direct qualifiers can open their own round of 16 from the final standings.
  const ko=stageOf(review<8?cup.round:review)
  return {tab,ko,round:Math.max(0,Math.min(7,round))}
}

// The model keeps our team first, even away. In the league-wide list the
// home crest and its score always belong on the left.
export function roundMatches(cup,r){
  return cup.rounds[r].map(({a,b,home,score})=>{
    const away=home===a?b:a
    return {home,away,score:score&&home!==a?[score[1],score[0]]:score,mine:a===cup.team||b===cup.team}
  }).sort((a,b)=>Number(b.mine)-Number(a.mine))
}

function myFixtures(cup){
  const list=cup.rounds.map((round,r)=>{
    const m=round.find(m=>m.a===cup.team)
    if(!m)return ''
    const mine=r===cup.round&&cup.status==='active'
    const pos=r===16?'中立':m.home===cup.team?'主':'客'
    const stage=r<8?'第 '+(r+1)+' 轮':titles[r].replace(' · ',' ')
    return `<div class="fixture ${mine?'mine':''}"><small>${stage}</small>
      <i>${pos}</i><div>${teamLabel(m.b)}</div><b>${scoreText(m.score)}${m.pens?'<sub>点 '+scoreText(m.pens)+'</sub>':''}</b></div>`
  })
  return `<div class="tabBody fixtures personal" tabindex="0" aria-label="我的赛程">
    <div class="fixture sheetHead"><small>阶段</small><i></i><span>对手</span><span>我方在前</span></div>${list.join('')}</div>`
}

export function fixtures(cup,round){
  const btn=(value,label,name)=>`<button type="button" data-round="${value}" aria-label="${name}" aria-pressed="${round===value}">${label}</button>`
  const tabs=`<nav class="fixtureNav" aria-label="我的赛程与联赛轮次">
    ${btn('mine','我的','我的赛程')}<span>联赛</span>
    ${Array.from({length:8},(_,r)=>btn(r,r+1,'联赛第 '+(r+1)+' 轮')).join('')}</nav>`
  if(round==='mine')return tabs+myFixtures(cup)
  const rows=roundMatches(cup,round)
  const label='第 '+(round+1)+' 轮'
  const head=`<div class="matchRow"><span>主队</span><span>${label}</span><span>客队</span></div>`
  return tabs+`<div class="tabBody fixtures roundResults" tabindex="0" aria-label="联赛${label}，${rows.length} 场">
    <div class="sheetHead matchHead">${head}${head}</div>
    <div class="matchList">${rows.map(m=>`<div data-home="${m.home}" data-away="${m.away}" class="matchRow${m.mine?' mine':''}">
      <span class="clubName">${shortName(m.home)}${badge(m.home)}</span>
      <b class="score${m.score?'':' pending'}">${scoreText(m.score)}</b>
      <span class="clubName">${badge(m.away)}${shortName(m.away)}</span>
    </div>`).join('')}</div></div>`
}

const house='<svg class="homeMark" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M1 7 8 1l7 6-1.3 1.5L13 8v6H9.4v-4H6.6v4H3V8l-.7.5z"/></svg>'
const tick='<svg class="advanceMark" viewBox="0 0 16 16" aria-label="胜出"><path d="m3 8 3 3 7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>'

export function ties(cup,ko){
  const r=8+ko*2,final=r===16
  return cup.rounds[r].map((first,i)=>{
    const second=final?null:cup.rounds[r+1][i]
    const end=final?r:r+1
    const last=second??first
    const total=last.score?aggregate(cup,end,i):first.score
    return {first,second,total,pens:last.pens,victor:winner(cup,end,i)}
  })
}

export function tree(cup,ko,cupIcon){
  const tabs=`<nav class="fixtureNav knockNav" aria-label="淘汰赛阶段">${stages.map((name,i)=>
    `<button data-ko="${i}" aria-pressed="${i===ko}">${name}</button>`).join('')}</nav>`
  const games=ties(cup,ko)
  if(!games.length){
    const hint=ko===0?'联赛第 9 至 24 名争夺 8 个十六强席位。':ko===1?'联赛前 8 名和附加赛胜者晋级十六强。':'等待'+stages[ko-1]+'结束后确定对阵。'
    return tabs+`<div class="tabBody blank"><b>${stages[ko]}对阵尚未确定</b><p>${hint}</p></div>`
  }
  const final=ko===4,hasPens=games.some(m=>m.pens)
  const provisional=!final&&games[0].first.score&&!games[0].second.score
  const summary=final&&cup.champion!==null?
    '<div class="podium">'+cupIcon+'<small>2026 / 27　欧冠冠军</small><b>'+teamLabel(cup.champion)+'</b></div>':''
  const rows=games.map(({first,second,total,pens,victor})=>{
    const {a,b}=first
    const column=(cls,title,score,home)=>`<div class="${cls}" aria-label="${title} ${score?scoreText(score):'—'}">
      ${[a,b].map((id,i)=>`<span class="${id===victor?'won':''}">${id===home?house:''}${score?.[i]??'—'}</span>`).join('')}</div>`
    return `<div class="pair${a===cup.team?' mine':''}" data-a="${a}" data-b="${b}">
      <div class="tieClubs">${[a,b].map(id=>`<span class="${id===victor?'won':''}">${badge(id)}${shortName(id)}${id===victor?tick:''}</span>`).join('')}</div>
      ${final?'':column('firstScore','首回合',first.score,first.home)+column('returnScore','次回合',second.score,second.home)}
      ${column('totalScore',final?'决赛':'总比分',total)}
      ${hasPens?column('penScore','点球',pens):''}</div>`
  }).join('')
  return tabs+`<div class="tabBody bracket${final?' finalTie':''}${hasPens?' withPens':''}" tabindex="0" aria-label="${stages[ko]}对阵">
    ${summary}<div class="tieHead sheetHead"><span>${final?'中立场':house+' 主场'}</span>
      ${final?'':'<span>首回合</span><span>次回合</span>'}
      <span>${final?'比分':provisional?'暂计':'总比分'}</span>${hasPens?'<span>点球</span>':''}</div>${rows}</div>`
}
