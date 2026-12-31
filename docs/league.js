import {playGround} from './sound.js?v=bands42'
import {ratings,cupTeams} from './strength.js?v=bands42'
import {clubCard,numberBadge,playerTrait,matchReport} from './report.js?v=bands42'
import {venue,groundOf,cupVenue,venueText,thumb} from './grounds.js?v=bands42'
import {gameRect} from './viewport.js?v=layout1111'
import {clipMarkup,mountClip} from './clip.js?v=bands42'
import {squads,names,badge,teamLabel as team,shortName} from './roster.js?v=bands42'
import {fixtures,tree,reviewState} from './results.js?v=bands42'
import {titles,standings,nextOpponent} from './cup.js?v=bands42'
import {profiles} from './profiles.js?v=bands42'
import {drawPlayer} from './sprites.js?v=bands42'
import {talents} from './talents.js?v=bands42'
import {awakeningText} from './rhythm.js?v=items'
import {levelOf,titleOf,progressOf} from './career.js?v=bands42'
import {trainingDue} from './training.js?v=impact'
import {pairing,statText,awakeText,sharedAwakening,trainingNotes,rosterIds,rosterPages,rosterTurn,bindRoster} from './journal.js?v=bands42'

export const cupIcon=`<svg class="champCup" viewBox="0 0 130 110" aria-hidden="true">
  <g fill="none" stroke="#b67228" stroke-width="6" stroke-linecap="round">
    <path d="M39 24C-3 -5 24 57 53 60M91 24C133 -5 106 57 77 60"/>
  </g>
  <path d="M33 16H97Q95 62 70 67V79L85 85H45L60 79V67Q35 62 33 16Z" fill="#eab44c" stroke="#a6672d" stroke-width="2.5"/>
  <path d="M44 23L46 41Q49 49 53 51L51 23Z" fill="#fff2b7"/>
  <path d="M65 29L70 38L80 40L73 47L74 57L65 52L56 57L57 47L50 40L60 38Z" fill="#fff6c4"/>
  <rect x="40" y="84" width="50" height="13" fill="#233c53" rx="4"/>
  <path fill="#f5c777" d="M54 88h22v5H54Z"/>
  <path d="M15 66L18 73L25 76L18 79L15 86L12 79L5 76L12 73ZM109 53L112 61L120 64L112 67L109 75L106 67L98 64L106 61ZM106 3L109 8L114 11L109 13L106 18L104 13L99 11L104 8Z" fill="#e4ac4e"/>
</svg>`
const panel=document.getElementById('clubPanel')
const find=query=>panel.querySelector(query)
const scoreText=score=>score?score.join(' – '):'VS'
const player=id=>'<canvas class="portrait" width="260" height="280" data-avatar="'+id+'" aria-label="'+names[id]+'"></canvas>'
// Tiny tiles show the given name. The preview and accessible label keep the full name.
const tileName=name=>name.replace(/^(雪之下|冬马|小木曾|牧濑|冈部|椎名|凉宫|长门|散华|御剑|鉴|四季|宫水|比企谷|虎杖|钉崎|由比滨|朝比奈|明月|墨染|七海|夜刀神|时崎|五河|高松|千早|要|长崎|丰川|若叶|三角|八幡|祐天寺|初音)/,'<span class="surname">$1</span>')
const featuredWorks=['mygo','mujica','miku','spirits']
const works=new Map(featuredWorks.map(key=>[key,{label:profiles.find(p=>p.world===key).work,ids:[]}]))
const showGroup=key=>featuredWorks.includes(key)&&works.get(key).ids.length>1
const workTitle=profile=>profile.world==='miku'?'世界计划剧场版':profile.work
for(const id of rosterIds){
  const key=profiles[id].world
  if(!works.has(key))works.set(key,{label:profiles[id].work,ids:[]})
  works.get(key).ids.push(id)
}
const booksIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h4v16H3zM7 5h4v15H7zM13 5l4-1 4 15-4 1zM3 8h4m0 8h4m5-1 4-1"/></svg>'
function workFilter(work){
  const label=works.get(work)?.label||'全部作品'
  const short={youth:'春物',haruhi:'凉宫春日',cafe:'星光咖啡馆'}[work]
  return `<button type="button" class="workFilter" aria-label="按作品筛选球员，当前${label}" aria-haspopup="dialog">
    ${booksIcon}<span>${label}</span>${short?'<span class="shortWork">'+short+'</span>':''}
    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5"/></svg>
  </button>`
}
// Mount inside the rotated playfield so the catalogue follows the game on iOS.
function showWorks(work,tap,select){
  tap()
  const book=find('.selection'), veil=document.createElement('div')
  const check='<svg class="workCheck" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10l4 4 8-9"/></svg>'
  const rows=Array.from(works,([key,{label,ids}])=>
    `<button type="button" data-work="${key}" aria-pressed="${key===work}">
      <span class="workScene"><img alt="" src="${thumb(key)}"><canvas width="${showGroup(key)?ids.length*176:180}" height="150" aria-hidden="true"></canvas></span>
      <span class="workText"><b>${label}</b><small><span>${venue(key).title}</span>${ids.length} 人</small></span>
      ${check}
    </button>`).join('')
  veil.className='workVeil'
  veil.innerHTML=`<section class="workBook" role="dialog" aria-modal="true" aria-labelledby="workTitle">
    <header>
      <h2 id="workTitle">${booksIcon}选择作品</h2>
      <button type="button" data-work="" aria-pressed="${!work}">${check}全部作品<small>${rosterIds.length} 人</small></button>
      <button type="button" class="return closeWorks" aria-label="关闭作品选择"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button>
    </header>
    <div class="workList">${rows}</div>
  </section>`
  // The game's Escape handler clicks the first .return in the active panel.
  panel.prepend(veil)
  book.inert=true
  const options=[...veil.querySelectorAll('[data-work]')], close=find('.closeWorks')
  function dismiss(key=work){
    tap()
    veil.remove()
    book.inert=false
    if(key!==work)select(key)
    find('.workFilter').focus({preventScroll:true})
  }
  close.onclick=()=>dismiss()
  veil.onclick=e=>{if(e.target===veil)dismiss()}
  for(const button of options){
    const key=button.dataset.work
    button.onclick=()=>dismiss(key)
    if(key){
      const canvas=button.querySelector('canvas'),ctx=canvas.getContext('2d')
      const ids=showGroup(key)?works.get(key).ids:works.get(key).ids.slice(0,1)
      const step=canvas.width/ids.length
      ids.forEach((index,j)=>drawPlayer(ctx,0,(j+.5)*step,218,211,{index}))
    }
  }
  const current=options.find(b=>b.getAttribute('aria-pressed')==='true')
  current.focus({preventScroll:true})
  current.scrollIntoView({block:'nearest'})
  veil.onkeydown=e=>{
    const i=options.indexOf(e.target)
    if(e.key==='Tab'){
      if((e.shiftKey&&i===0)||(!e.shiftKey&&i===options.length-1)){
        e.preventDefault()
        options[e.shiftKey?options.length-1:0].focus()
      }
    }else if(i>=0&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
      e.preventDefault()
      const cols=getComputedStyle(find('.workList')).gridTemplateColumns.split(' ').length
      const move={ArrowUp:i<=2?-1:-cols,ArrowDown:i<=1?1:cols,ArrowLeft:-1,ArrowRight:1,Home:-i,End:options.length}
      options[Math.max(0,Math.min(i+move[e.key],options.length-1))].focus()
    }
  }
}
const back='<button class="return" type="button"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg>返回</button>'
const tabs=(labels,active)=>'<nav class="bookTabs">'+labels.map((t,i)=>'<button data-tab="'+i+'" aria-pressed="'+(i===active)+'">'+t+'</button>').join('')+'</nav>'
const renderPlayers=()=>{
  panel.querySelectorAll('[data-avatar]').forEach(el=>{
    const id=Number(el.dataset.avatar)
    const c=el.getContext('2d')
    c.clearRect(0,0,260,280)
    const facing=el.closest('.rival')?1:0
    drawPlayer(c,facing,130,272,258,{index:id,time:0,mood:el.closest('.duel')?'intro':'idle'})
  })
}
function choose(selector,handler){
  panel.querySelectorAll(selector).forEach((b,i)=>b.onclick=()=>handler(i))
}
function coverPark(ground){
  const cover=find('.cover')
  cover.style.setProperty('--park','url("'+ground.url+'")')
  cover.style.setProperty('--focus',ground.focus*100+'%')
  cover.dataset.world=ground.key
  playGround(ground.key)
}
let stopClip=null
function mount(html,onBack){
  stopClip?.()
  stopClip=null
  panel.hidden=false
  panel.innerHTML=html
  find('.return').onclick=onBack
  renderPlayers()
}
function playerName(id){
  const lv=levelOf(id)
  return `<h2 class="playerName">${profiles[id].name}<small aria-label="熟练度 ${lv} 级">Lv.${lv}</small></h2>`
}
function talentNotes(id){
  const {skill,style,passive,trigger,counter,awake}=talents[id]
  const {level,earned,needed}=progressOf(id)
  return `<div class="abilityNotes">
    <h2>${skill}<small>${style}</small></h2>
    <dl>
      <dt>被动</dt><dd>${statText(passive)}</dd>
      <dt>发动</dt><dd>${statText(trigger)}</dd>
      <dt class="burstName">专属觉醒</dt><dd class="burstLine"><b class="burstName">${awake.tag}</b>${statText(awake.detail)}</dd>
      <dt class="burstName">通用觉醒</dt><dd class="burstLine">${statText(awakeningText)}</dd>
      <dt>防守建议</dt><dd>${counter}</dd>
    </dl>
    <div class="experience">
      <b>${titleOf(id)}</b><small>${level===20?'熟练度已满':'熟练度 '+earned+' / '+needed}</small>
      <progress aria-label="熟练度" value="${earned}" max="${needed}"></progress>
      <p>${level<3?'达到 Lv.3 解锁专属称号。':''}熟练度记录比赛经验，不增加比赛数值。</p>
    </div>
  </div>`
}
export function showPicker({side,teamId,personId,isCup,accept,cancel,tap}){
  let tab=0, pot=Math.floor(teamId/9), work=''
  if(teamId>=36)pot=4
  const title=isCup?'欧冠之路':side?'客队阵容':'主队阵容'
  const pots=['一档','二档','三档','四档']
  if(!isCup)pots.push('国家队')
  let demoMode=1
  function dossier(id,page=0){
    const story=profiles[id],stadium=venue(groundOf(id))
    const flip=delta=>{tap();dossier((id+delta+profiles.length)%profiles.length,page)}
    const counter=String(id+1).padStart(2,'0')+'/'+profiles.length
    mount(`<article class="book dossier ${page===0?'hasFilm':''}">
      <div class="cover">
        <header>${back}<span>人物档案 ${counter}</span></header>
        <div class="identity">
          <div class="standee">${player(id)}</div>
          <div class="nameplate">${playerName(id)}${page===0?'<b class="filmTitle"></b><p class="filmDesc"></p>':'<p class="parkName">'+venueText(stadium)+'</p>'}</div>
        </div>
        ${page===0?'<div class="filmOptions" role="group" aria-label="对比例子"></div>':''}
      </div>
      <div class="paper">
        ${tabs(['球技演示','球员特性','作品与人物'],page)}
        ${page===0?clipMarkup():`<div class="reading" tabindex="0">
          ${page===1?talentNotes(id):`<h3>出场作品</h3>
          <h2>${workTitle(story)}</h2>
          <p>${story.story}</p>
          <hr>
          <h3>人物简介</h3>
          <h2>${story.name}</h2>
          <p>${story.bio}</p>`}
        </div>`}
        <footer>
          <button class="previous">上一位</button>
          <button class="following">下一位</button>
          <button class="commit">选用这位</button>
        </footer>
      </div></article>`,()=>{tap();render()})
    coverPark(stadium)
    if(page===0)stopClip=mountClip(find('.dossier'),id,demoMode,tap,n=>{demoMode=n})
    choose('[data-tab]',i=>{tap();dossier(id,i)})
    find('.previous').onclick=()=>flip(-1)
    find('.following').onclick=()=>flip(1)
    find('.commit').onclick=()=>{
      personId=id
      if(work!==profiles[id].world)work=''
      tap();render()
    }
  }
  const render=()=>{
    const heading=tab?workFilter(work):'<h2>'+(isCup?'选择俱乐部':'选择球队')+'</h2>'
    const start=pot*9
    const ids=works.get(work)?.ids??rosterIds
    const grid=tab?
      rosterPages(ids,i=>'<button data-person="'+i+'" aria-label="'+names[i]+'" aria-pressed="'+(i===personId)+'">'+player(i)+'<span>'+tileName(names[i])+'</span></button>'):
      squads.slice(start,pot===4?undefined:start+9).map((s,i)=>{
        const id=start+i
        return '<button data-country="'+id+'" aria-label="'+s[1]+'，综合 '+ratings[id].overall+'" aria-pressed="'+(id===teamId)+'">'+numberBadge(id)+badge(id)+'<b>'+shortName(id)+'</b></button>'
      }).join('')
    const potBar=tab?'':'<nav class="pots">'+pots.map((txt,i)=>'<button data-pot="'+i+'" aria-pressed="'+(i===pot)+'">'+txt+'</button>').join('')+'</nav>'
    mount(`<article class="book selection ${tab?'pickPeople':''}">
      <div class="cover">
        <header>${back}<span>${title}</span></header>
        <div class="identity">
          <div class="standee">${player(personId)}</div>
          <div class="nameplate"></div>
        </div>
        <small class="coverNote">${isCup?'2026 / 27　·　36 家俱乐部':'快速对战'}</small>
      </div>
      <div class="paper">
        <div class="sheetTop">${heading}${tabs(['球队','球员'],tab)}</div>
        ${potBar}
        <div class="collection ${tab?'players':pot===4?'squads':'clubList'}">${grid}</div>
        <footer>
          ${tab?'<button class="openBio" aria-label="球技与档案"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/></svg><span>球技与</span>档案</button>':isCup?'<small>联赛踢满 8 轮后按积分排名</small>':'<small></small>'}
          ${tab&&!work?'<nav class="rosterPager" aria-label="球员翻页">'+rosterTurn(-1)+'<span class="rosterCount" aria-live="polite"></span>'+rosterTurn(1)+'</nav>':''}
          ${!tab&&!isCup?'<button class="skip">仅换球队</button>':''}
          <button class="commit">${tab?(isCup?'报名参赛':'确认阵容'):'选球员'}</button>
        </footer>
      </div>
    </article>`,cancel)
    if(tab){
      bindRoster(panel,tap)
      find('.openBio').onclick=()=>{tap();dossier(personId)}
      find('.workFilter').onclick=()=>showWorks(work,tap,key=>{
        work=key
        if(work&&work!==profiles[personId].world)personId=works.get(work).ids[0]
        render()
      })
    }
    function describe(){
      const stadium=venue(groundOf(personId))
      coverPark(stadium)
      if(tab){
        const {skill,style,trigger,passive}=talents[personId]
        find('.nameplate').innerHTML=`${playerName(personId)}
          <p class="workLabel">${workTitle(profiles[personId])}</p>
          <div class="signature"><b>${skill}</b><span>${style}</span></div>
          <p>${statText(trigger)}</p>
          <p class="passivePreview"><b>被动</b>${statText(passive)}</p>`
        find('.nameplate').setAttribute('aria-live','polite')
        find('.coverNote').innerHTML='<span class="parkName">'+venueText(stadium)+'</span>'
        return
      }
      find('.nameplate').innerHTML=clubCard(teamId)
      find('.coverNote').textContent=playerTrait(teamId)
    }
    describe()
    choose('[data-tab]',i=>{tab=i;tap();render()})
    choose('[data-pot]',i=>{pot=i;tap();render()})
    choose(tab?'[data-person]':'[data-country]',i=>{
      if(tab)personId=ids[i]
      else teamId=start+i
      tap()
      panel.querySelectorAll('.collection button').forEach((btn,k)=>btn.setAttribute('aria-pressed',String(k===i)))
      find('.standee').innerHTML=player(personId)
      describe()
      renderPlayers()
    })
    find('.commit').onclick=()=>{
      if(!tab){tab=1;tap();render()}
      else accept(teamId,personId)
    }
    if(find('.skip'))find('.skip').onclick=()=>accept(teamId,personId)
  }
  render()
}

export function firstLeg(cup,r=cup.round){
  return r>=9&&r<=15&&r%2?cup.rounds[r-1].find(m=>m.a===cup.team).score:[0,0]
}
function table(cup,sorted){
  const opponent=nextOpponent(cup)
  const rows=sorted.map((s,i)=>`
    <tr class="${s.team===cup.team?'mine':s.team===opponent?'opponent':''} ${i<8?'through':i<24?'playoff':''}">
      <td><i>${i+1}</i>${team(s.team)}</td><td>${s.won}</td><td>${s.drawn}</td>
      <td>${s.lost}</td><td>${s.gd>0?'+':''}${s.gd}</td><td>${s.points}</td>
    </tr>`).join('')
  return `<div class="legend"><span>前 8 直通</span><span>9–24 附加赛</span><span>25–36 淘汰</span></div>
    <div class="tabBody ranks"><table>
    <thead><tr><th>球队</th><th>胜</th><th>平</th><th>负</th><th>净胜</th><th>积分</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`
}
// Start on a whole row beneath the sticky header. Show both teams when they
// fit together, otherwise keep the player's row centred.
function focusRanks(){
  const list=find('.ranks'),rows=list.querySelector('tbody').rows
  const mine=list.querySelector('.mine'),rival=list.querySelector('.opponent')||mine
  const space=list.clientHeight-gameRect(list.querySelector('thead')).height
  const first=rows[Math.min(mine.sectionRowIndex,rival.sectionRowIndex)]
  const last=rows[Math.max(mine.sectionRowIndex,rival.sectionRowIndex)]
  const span=gameRect(last).bottom-gameRect(first).top
  const height=gameRect(mine).height
  if(height<=0)return
  const anchor=span<=space?first:mine
  const before=Math.max(0,Math.floor((space-(span<=space?span:height))/(2*height)))
  const start=rows[Math.max(0,anchor.sectionRowIndex-before)]
  list.scrollTop=gameRect(start).top-gameRect(rows[0]).top
}
function matchup(cup,mid,sorted){
  const r=cup.round,active=cup.status==='active'
  const m=cup.rounds[r].find(m=>m.a===cup.team)
  const rank=id=>sorted.findIndex(s=>s.team===id)+1
  const portrait=(id,side)=>{
    const position=rank(id)
    const record=active&&r>0&&!mid?`<span class="rankLine">第 ${position} 名 · ${sorted[position-1].points} 分</span>`:''
    return `<div class="${side}">${player(cup.avatars[id])}<b class="${shortName(id).length>4?'long':''}">${team(id)}</b><small>${names[cup.avatars[id]]}</small>${record}</div>`
  }
  const score=mid?.match?.score||m.score
  const prev=firstLeg(cup)
  const home=r===16?'中立场':m.home===cup.team?'主场':'客场'
  const position=rank(cup.team)
  const leagueNote=r===0?'联赛首战':'暂列'+(position<=8?'直通区':position<=24?'附加赛区':'淘汰区')
  const msg=mid?.shootout?'点球大战':mid?.match?(mid.period?'加时 · ':'')+'剩余 '+Math.ceil(mid.match.time)+' 秒':r<8?leagueNote:r%2===1?'首回合　'+scoreText(prev):r===16?'一场定胜负':'主客场两回合'
  const stage=active?(r<8?'欧冠联赛 · 第 '+(r+1)+'/8 轮':titles[r]):cup.status==='champion'?'欧冠冠军！':r<8?'联赛阶段出局':titles[r].split(' · ')[0]+'出局'
  return `<div class="matchup">
    <h2>${stage}</h2>
    <div class="duel${score?' scored':''}">${portrait(cup.team,'self')}<div class="vs">${scoreText(score)}</div>${portrait(m.b,'rival')}</div>
    <div class="parkMeta">${venueText(cupVenue(cup))}</div>
    <p>${active?home+' · '+msg:'本届冠军　'+team(cup.champion)}</p>
    </div>`
}
function scouting(cup){
  const opponent=cup.rounds[cup.round].find(m=>m.a===cup.team).b
  const rival=cup.avatars[opponent]
  const encounter=pairing([cup.avatar,rival])
  const brief=(id,label)=>{
    const {skill,style,passive,trigger,awake}=talents[id]
    return `<section>
      <h3><span>${label}</span>${names[id]}</h3>
      <h4>${skill}<small>${style}</small></h4>
      <p>${statText(trigger)}</p>
      <p><b>被动</b>${statText(passive)}</p>
      <p class="burstLine">${awakeText(awake)}</p>
    </section>`
  }
  return `<div class="tabBody scouting" tabindex="0">
    ${encounter?'<h3 class="specialMatch">特别对决 · '+encounter[1]+'</h3>':''}
    <div class="duelNotes">${brief(cup.avatar,'我方')}${brief(rival,'对手')}</div>
    ${trainingNotes(cup)}
    ${sharedAwakening()}
    <p class="defend"><b>防守建议</b>${talents[rival].counter}</p>
  </div>`
}
export function showHub(cup,mid,{play,leave,reset,tap,stored,level,chooseDifficulty,justPlayed}){
  const active=cup.status==='active'
  let {tab,ko,round}=reviewState(cup,mid,justPlayed)
  const sorted=standings(cup)
  const heading=active?mid?'继续比赛':trainingDue(cup)?'选择训练':cup.round<8?'开始第 '+(cup.round+1)+' 轮':'开始比赛':'再战一届'
  mount(`<article class="book hub">
    <div class="cover">
      <header>${back}<span>欧冠之路<small> 26/27</small></span></header>
      ${matchup(cup,mid,sorted)}
      <button class="commit" id="kickoff">${heading}</button>
    </div>
    <div class="paper">
      <div class="details"></div>
      <footer class="hubFooter"><small>${stored?'已保存至本机':'无法存档，请勿关闭页面'}</small>
        ${active&&chooseDifficulty?'<button id="cupDifficulty">难度 · '+level+'</button>':''}
        ${active?'<button id="resetCup">重新选队</button>':''}
      </footer>
    </div>
  </article>`,leave)
  coverPark(cupVenue(cup))
  const pages=[
    ()=>table(cup,sorted),()=>fixtures(cup,round),()=>tree(cup,ko,cupIcon),
    ()=>matchReport(cupTeams(cup)),()=>scouting(cup)
  ]
  const draw=()=>{
    const pageNames=['积分榜','赛程','淘汰赛','实力<span>对比</span>','<span>球员</span>对位']
    const order=active?[3,4,0,1,2]:[0,1,2]
    const navigation='<nav class="bookTabs">'+order.map(i=>'<button data-tab="'+i+'" aria-pressed="'+(tab===i)+'">'+pageNames[i]+'</button>').join('')+'</nav>'
    find('.hub').classList.toggle('reviewRanks',tab===0&&active&&cup.round>0&&!mid)
    find('.details').innerHTML=navigation+pages[tab]()
    // Restore keyboard focus when replacing the active navigation row.
    const activate=(btn,key)=>{
      const value=btn.dataset[key], focus=btn.matches(':focus-visible')
      tap()
      if(key==='tab')tab=Number(value)
      else if(key==='ko')ko=Number(value)
      else round=value==='mine'?value:Number(value)
      draw()
      if(focus)find('[data-'+key+'="'+value+'"]').focus({preventScroll:true})
    }
    for(const key of ['tab','ko','round']){
      panel.querySelectorAll('.details [data-'+key+']').forEach(btn=>{
        btn.onclick=()=>activate(btn,key)
      })
    }
    if(tab===0)return focusRanks()
    const current=find('.tabBody .mine')
    const scroll=find('.tabBody')
    if(current&&scroll&&!find('.podium')&&!scroll.classList.contains('roundResults')){
      // Start on a complete tie under the sticky heading, even on a rotated phone.
      const head=scroll.querySelector('.sheetHead')?.offsetHeight??0
      const space=scroll.clientHeight-head
      let first=current
      while(first.previousElementSibling&&!first.previousElementSibling.classList.contains('sheetHead')
        && current.offsetTop-first.previousElementSibling.offsetTop<=(space-current.offsetHeight)/2){
        first=first.previousElementSibling
      }
      // At the end, prefer showing another full pairing over empty padding.
      const bottom=scroll.scrollHeight-scroll.clientHeight
      while(first.previousElementSibling&&first.offsetTop-head>bottom
        && current.offsetTop+current.offsetHeight-first.previousElementSibling.offsetTop<=space){
        first=first.previousElementSibling
      }
      scroll.scrollTop=Math.max(0,first.offsetTop-head)
    }
  }
  draw()
  find('#kickoff').onclick=active?play:reset
  if(active&&chooseDifficulty)find('#cupDifficulty').onclick=chooseDifficulty
  if(active)find('#resetCup').onclick=reset
}

// A projected row lives on a copy of the current fixture list. Looking at it
// never simulates other games, changes saved points, or advances the bracket.
export function showStandings(cup,mid,{resume,backToPause,tap}){
  const live=cup.round<8
  const preMatch=standings(cup)
  let provisional=live
  const preview={...cup,rounds:cup.rounds.map((round,r)=>r!==cup.round?round:round.map(m=>
    m.a===cup.team?{...m,score:[...mid.match.score]}:m))}
  const modeTabs=live?tabs(['按当前比分','赛前积分'],0):'<h2 class="finalTable">联赛阶段最终积分榜</h2>'
  mount(`<article class="book hub pausedBook">
    <div class="cover">
      <header>${back}<span>比赛暂停</span></header>
      ${matchup(cup,mid,preMatch)}
      <button class="commit" id="resumeMatch">继续比赛</button>
    </div>
    <div class="paper">
      <div class="standingModes">${modeTabs}</div>
      <div class="details"></div>
      <small class="projectionNote"></small>
    </div>
  </article>`,backToPause)
  coverPark(cupVenue(cup))
  const show=()=>{
    const rows=provisional?preview:cup
    const sorted=provisional?standings(rows):preMatch,rank=sorted.findIndex(s=>s.team===cup.team)
    find('.details').innerHTML=table(rows,sorted)
    find('.matchup p').textContent=(provisional?'暂列第 ':live?'赛前第 ':'联赛第 ')+(rank+1)+' 名　·　'+sorted[rank].points+' 分'
    find('.projectionNote').textContent=provisional?'仅暂计本场比分，其余比赛按已结束场次计算。':live?'仅统计已完赛的轮次。':'淘汰赛不改变联赛积分。'
    focusRanks()
    panel.querySelectorAll('[data-tab]').forEach((b,i)=>b.setAttribute('aria-pressed',String(provisional?i===0:i===1)))
  }
  choose('[data-tab]',i=>{provisional=i===0;tap();show()})
  find('#resumeMatch').onclick=()=>{tap();resume()}
  show()
}
