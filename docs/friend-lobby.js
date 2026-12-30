import {drawPlayer,ready} from './sprites.js?v=spirits31'
import {badge,shortName,squads,names} from './roster.js?v=spirits31'
import {ballArt} from './art.js'
import {parks,thumb,venue,glyph} from './grounds.js?v=spirits31'
import {defaultRules,friendVenue,friendTeams} from './friend-rules.js?v=spirits31'
import {playGround} from './sound.js?v=spirits31'

const icons={
  settings:'M3 6h4m4 0h10M3 18h10m4 0h4M7 3v6h4V3zm6 12v6h4v-6z',
  back:'M15 5l-7 7 7 7',
  field:'M2 4h20v16H2zM12 4v16m0-5a3 3 0 0 1 0-6 3 3 0 1 1 0 6M2 9h3v6H2m20-6h-3v6h3',
  goal:'M2 16V5h20v11M5 16h2m10 0h2M12 21a3.5 3.5 0 1 1 0-7 3.5 3.5 0 1 1 0 7M12 11V8m-4 4-2-2m10 2 2-2',
  copy:'M9 8h10q2 0 2 2v10q0 2-2 2H9q-2 0-2-2V10q0-2 2-2Zm7-4q0-2-2-2H5Q3 2 3 4v11q0 2 1 2',
  link:'M9 15l6-6m-4-3 2-2a5 5 0 0 1 7 7l-3 3M7 10l-3 3a5 5 0 0 0 7 7l2-2',
  edit:'M4 7h15m-4-4 4 4-4 4m5 6H5l4 4m-4-4 4-4',
  check:'m4 12 5 5L20 6',
  signal:'M4 19v-3m5 3v-7m5 7V8m5 11V4',
  guest:'M12 3a4 4 0 1 0 .01 8A4 4 0 0 0 12 3ZM4 21a8 7 0 0 1 16 0'
}
const icon=key=>`<svg class="friendIcon" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[key]}"/></svg>`
const portrait=(side,index)=>`<canvas width="268" height="288" data-side="${side}" data-person="${index}" aria-hidden="true"></canvas>`
const back=label=>`<button type="button" id="friendLeave">${icon('back')}${label}</button>`
const sides={host:'左侧主场',guest:'右侧主场',neutral:'中立场地'}
const tieRule=r=>r.extraTime?(r.penalties?'加时 → 点球':'仅加时'):(r.penalties?'直接点球':'允许平局')
const codeFrom=text=>{
  const input=String(text??'').trim().toUpperCase()
  const code=input.match(/#ROOM=([A-Z0-9]{8})(?:$|[&?\s])/)?.[1]??input.replace(/[\s-]/g,'')
  return /^[A-HJ-NP-Z2-9]{8}$/.test(code)?code:''
}

export function makeLobby(actions){
  const room=document.getElementById('friendRoom')
  const q=selector=>room.querySelector(selector)
  let retry=null,current=null,draft=null,noticeTimer=0
  function show(view,body){
    clearTimeout(noticeTimer)
    if(view!=='settings')draft=null
    room.dataset.view=view
    room.innerHTML=`<div class="friendBook">${body}</div>`
    room.hidden=false
    if(q('#friendLeave'))q('#friendLeave').onclick=()=>actions.leave()
  }
  function paint(){
    const players=room.querySelectorAll('canvas[data-person]')
    ready.then(()=>{
      for(const c of players){
        if(c.isConnected)drawPlayer(c.getContext('2d'),Number(c.dataset.side),134,276,249,
          {mood:'intro',index:Number(c.dataset.person)})
      }
    })
  }
  function landing(view,body){
    show(view,`<div class="friendCover">
      ${back(view==='busy'?'取消':'返回')}
      <div class="friendPair">${portrait(0,0)}${portrait(1,1)}</div>
    </div><div class="friendPaper">${body}</div>`)
    q('.friendPair').append(ballArt())
    paint()
  }
  function open(code=''){
    retry=null
    landing('open',`<h2>好友对战</h2>
      <p>选择模式创建房间，邀请好友加入。</p>
      <div class="friendModes" role="group" aria-label="创建房间">
        <button id="friendCreate" class="friendMain" aria-label="创建常规赛房间"><span>${icon('field')}常规赛</span><small>60 秒对战</small></button>
        <button id="friendCreatePK" aria-label="创建点球大战房间"><span>${icon('goal')}点球大战</span><small>五轮互罚</small></button>
      </div>
      <form>
        <label id="friendHint" for="friendCode">已有房间码</label>
        <div class="friendEntry">
          <input id="friendCode" type="text" name="code" placeholder="8 位房间码" aria-label="房间码" aria-describedby="friendHint"
            autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" enterkeyhint="join">
          <button id="friendJoin" type="submit">加入</button>
        </div>
      </form>`)
    const input=q('#friendCode'),join=q('#friendJoin')
    const sync=()=>{
      const value=input.value
      const clean=codeFrom(value)||value.replace(/[\s-]/g,'').toUpperCase().slice(0,32)
      if(clean!==value)input.value=clean
      join.disabled=!codeFrom(clean)
      const invalid=clean.length>8||/[^A-HJ-NP-Z2-9]/.test(clean)
      input.setAttribute('aria-invalid',String(invalid))
      q('#friendHint').textContent=invalid?'8 位，不含 I、O、0、1':'已有房间码'
      q('.friendPaper').classList.toggle('hasInvite',!join.disabled)
    }
    input.value=codeFrom(code)
    sync()
    input.oninput=e=>{if(!e.isComposing)sync()}
    input.oncompositionend=sync
    input.oncontextmenu=e=>e.stopPropagation()
    input.onkeydown=e=>{if(e.key!=='Escape')e.stopPropagation()}
    input.onpaste=e=>{
      const code=codeFrom(e.clipboardData?.getData('text/plain'))
      if(code){e.preventDefault();input.value=code;sync()}
    }
    const create=mode=>{
      input.blur()
      retry=()=>actions.create(mode)
      retry()
    }
    q('#friendCreate').onclick=()=>create('match')
    q('#friendCreatePK').onclick=()=>create('shootout')
    q('form').onsubmit=e=>{
      e.preventDefault()
      const code=codeFrom(input.value)
      if(!code)return
      input.blur()
      retry=()=>actions.join(code)
      retry()
    }
  }
  function busy(label='正在连接…'){
    landing('busy','<div class="friendSpinner" aria-hidden="true"></div><h2 role="status"></h2>')
    q('h2').textContent=label
  }
  function error(text){
    landing('error',`<h2>${retry?'连接未完成':'房间已关闭'}</h2><p role="alert"></p>
      <button id="friendRetry" class="friendMain">${retry?'重试':'返回好友对战'}</button>`)
    q('p').textContent=text
    q('#friendRetry').onclick=()=>retry?retry():open()
  }
  function latency(ms){
    if(current)current.ping=ms
    const signal=q('.friendSignal')
    if(!signal)return
    const known=Number.isFinite(ms)&&ms>=0
    signal.dataset.quality=!known?'pending':ms<80?'good':ms<150?'fair':'slow'
    signal.querySelector('span').textContent=known?Math.round(ms)+' ms':'已连接'
  }
  function seat(player,i,side){
    if(!Number.isInteger(player?.team)||!squads[player.team]||
       !Number.isInteger(player.person)||!names[player.person])
      return `<div class="friendVacancy">${icon('guest')}</div><b>等待好友加入</b>`
    const state=player.ready?'已准备':'未准备'
    return `${portrait(i,player.person)}
      <div class="friendTeam">${badge(player.team)}<b>${shortName(player.team)}</b><span>${names[player.person]}</span></div>
      <div class="friendStatus" data-ready="${!!player.ready}">
        ${i===side?'我':'好友'} · ${i===0?'左侧':'右侧'}<span>${player.ready?icon('check'):''}${state}</span>
      </div>`
  }
  function closeSettings(){
    if(!draft)return false
    draft=null
    waiting(current)
    q('#friendSettings')?.focus({preventScroll:true})
    return true
  }
  function settings(){
    const host=current.side===0
    const shootout=current.mode==='shootout'
    if(host&&current.players[0]?.ready)return
    draft={...current.rules}
    const disabled=host?'':'disabled'
    show('settings',`<div class="ruleCover">
      <div class="ruleHead">
        <button id="friendRulesCancel">${icon('back')}${host?'取消':'返回'}</button>
        <h2>${shootout?'点球场地':'比赛设置'}</h2>
      </div>
      <div class="rulePreview">
        <h3></h3>
        <p></p>
        <div class="rulePath" aria-live="polite"></div>
      </div>
      ${host?'<button id="friendRulesSave">保存设置</button>':'<p class="ruleLocked">仅房主可修改</p>'}
    </div>
    <div class="ruleOptions${shootout?' shootoutOptions':''}">
      <div class="ruleVenue" role="group" aria-label="主场归属">
        ${Object.entries(sides).map(([key,name])=>`<button data-venue="${key}" ${disabled}>${name}</button>`).join('')}
      </div>
      <div class="ruleLabel">中立球场${host?'<span>点选即切换为中立场</span>':''}</div>
      <div class="ruleGrounds" role="group" aria-label="选择中立球场">
        ${parks.map(key=>`<button data-ground="${key}" ${disabled} style="--ground:url('${thumb(key)}')"><span>${venue(key).title}</span></button>`).join('')}
      </div>
      ${shootout?'':`<div class="ruleToggles">
        <button id="friendExtra" ${disabled}>加时赛<small>2 × 10 秒</small></button>
        <button id="friendPens" ${disabled}>点球大战<small>五轮<span>后逐轮决胜</span></small></button>
      </div>`}
    </div>`)
    q('#friendRulesCancel').onclick=closeSettings
    if(host){
      for(const b of room.querySelectorAll('[data-venue]'))b.onclick=()=>{
        draft.venue=b.dataset.venue
        updateSettings()
      }
      for(const b of room.querySelectorAll('[data-ground]'))b.onclick=()=>{
        draft.venue='neutral'
        draft.ground=b.dataset.ground
        updateSettings()
      }
      if(!shootout){
        for(const [id,key] of [['#friendExtra','extraTime'],['#friendPens','penalties']]){
          q(id).onclick=()=>{draft[key]=!draft[key];updateSettings()}
        }
      }
      q('#friendRulesSave').onclick=()=>{
        const next=draft
        const changed=Object.keys(defaultRules).some(k=>next[k]!==current.rules[k])
        closeSettings()
        if(changed){
          q('#friendReady').disabled=true
          q('#friendSettings').disabled=true
          actions.rules(next)
        }
      }
    }
    updateSettings()
  }
  function updateSettings(){
    const {players}=current
    const shootout=current.mode==='shootout'
    const park=friendVenue(players,draft)
    if(park)playGround(park.key)
    const i=draft.venue==='host'?0:1
    const neutral=draft.venue==='neutral'
    let note=neutral?'双方无主场加成':sides[draft.venue]
    if(shootout)note='场地仅影响背景'
    else if(!neutral&&players[i]){
      const club=players[i].team
      // A vacant seat cannot change the home team's bonus.
      const strength=friendTeams(players.map(p=>p||players[i]),draft,park.climate)[i]
      note=shortName(club)+' · 主场 +'+strength.homeGain
    }
    q('.ruleCover').style.setProperty('--ground',park?'url("'+park.url+'")':'none')
    q('.rulePreview h3').innerHTML=park?park.title+' <span>'+glyph(park.climate)+park.condition+'</span>':'等待好友加入'
    q('.rulePreview p').textContent=note
    q('.rulePath').textContent=shootout?'五轮互罚 · 每球 15 秒':draft.penalties?(draft.extraTime?'平局 → 加时 → 点球':'平局 → 点球'):(draft.extraTime?'加时仍平则平局':'平局直接结束')
    for(const b of room.querySelectorAll('[data-venue]'))b.setAttribute('aria-pressed',String(b.dataset.venue===draft.venue))
    for(const b of room.querySelectorAll('[data-ground]'))b.setAttribute('aria-pressed',String(neutral&&b.dataset.ground===draft.ground))
    if(!shootout){
      q('#friendExtra').setAttribute('aria-pressed',String(draft.extraTime))
      q('#friendPens').setAttribute('aria-pressed',String(draft.penalties))
    }
  }
  function waiting(session){
    current={...session,message:''}
    const {code,side,players,ping,message,rules,rulesVersion}=session
    const shootout=session.mode==='shootout'
    const me=players[side],other=players[1-side]
    const supportsRules=rulesVersion>=1&&!!rules
    if(draft&&supportsRules&&(side===1||!me.ready)){
      // Refresh a spectator's view without discarding the host's unsaved picks.
      if(side===1)draft={...rules}
      updateSettings()
      return
    }
    retry=null
    if(room.dataset.view!=='waiting'||room.hidden){
      show('waiting',`<header>${back('退出')}
        <button id="friendCopyCode" aria-label="复制房间码"><span>房间码</span><strong></strong>${icon('copy')}</button>
        <div class="friendSignal">${icon('signal')}<span></span></div>
      </header>
      <div class="friendPitch">
        <div class="friendSeat"></div><i aria-hidden="true">VS</i><div class="friendSeat"></div>
      </div>
      <div class="friendInfo">
        <div class="friendRulesRow" hidden>
          <div id="friendRulesSummary"></div>
          <button id="friendSettings">${icon('settings')}<span></span></button>
        </div>
        <p class="friendMessage" role="status"></p>
      </div>
      <footer>
        <button id="friendCopyLink">${icon('link')}复制邀请链接</button>
        <button id="friendEdit">${icon('edit')}调整阵容</button>
        <button id="friendReady" class="friendMain"></button>
      </footer>`)
      q('#friendCopyLink').onclick=()=>actions.copyLink()
      q('#friendCopyCode').onclick=()=>actions.copyCode()
      q('#friendEdit').onclick=()=>actions.edit()
      q('#friendSettings').onclick=settings
    }
    q('#friendCopyCode strong').textContent=code
    room.querySelectorAll('.friendSeat').forEach((el,i)=>{el.innerHTML=seat(players[i],i,side)})
    paint()
    latency(ping)
    q('#friendEdit').disabled=!me||me.ready
    const toggle=q('#friendReady')
    toggle.disabled=!me
    toggle.textContent=me?.ready?'取消准备':'准备'
    toggle.setAttribute('aria-pressed',String(!!me?.ready))
    toggle.onclick=()=>{
      toggle.disabled=true
      q('#friendSettings').disabled=true
      q('#friendEdit').disabled=true
      actions.ready(!me.ready)
    }
    const info=q('.friendMessage')
    clearTimeout(noticeTimer)
    q('.friendRulesRow').hidden=!supportsRules
    if(supportsRules){
      if(info.parentNode!==q('header'))q('header').append(info)
      const park=friendVenue(players,rules)
      if(park)playGround(park.key)
      q('.friendPitch').style.setProperty('--ground',park?'url("'+park.url+'")':'none')
      q('#friendSettings').disabled=side===0&&me.ready
      q('#friendSettings span').textContent=shootout?(side===0?'选择场地':'查看场地'):(side===0?'比赛设置':'查看设置')
      q('#friendRulesSummary').innerHTML=shootout
        ?`<b>点球大战</b><span>五轮互罚</span><span>${park?park.title:'待定'}</span>`
        :`<b>${sides[rules.venue]}</b><span>${park?park.title:'待定'}</span><span>${tieRule(rules)}</span>`
      info.hidden=!message
      if(message){
        info.textContent=message
        noticeTimer=setTimeout(()=>{info.hidden=true},1800)
      }
    }else{
      if(info.parentNode!==q('.friendInfo'))q('.friendInfo').append(info)
      info.hidden=false
      info.textContent=message||(!other?'将房间码或邀请链接发给好友。':
        me?.ready?(other.ready?'双方已准备，即将开赛。':'等待好友准备…'):'双方准备后自动开赛。')
    }
  }
  function hide(){
    clearTimeout(noticeTimer)
    draft=current=null
    room.hidden=true
    room.replaceChildren()
    retry=null
  }
  return {open,busy,error,waiting,latency,hide,closeSettings}
}
