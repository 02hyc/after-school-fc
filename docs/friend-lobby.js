import {drawPlayer,ready} from './sprites.js'
import {badge,shortName,squads,names} from './roster.js'
import {ballArt} from './art.js'

const icons={
  back:'M15 5l-7 7 7 7',
  plus:'M12 5v14M5 12h14',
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
const codeFrom=text=>{
  const input=String(text??'').trim().toUpperCase()
  const code=input.match(/#ROOM=([A-Z0-9]{8})(?:$|[&?\s])/)?.[1]??input.replace(/[\s-]/g,'')
  return /^[A-HJ-NP-Z2-9]{8}$/.test(code)?code:''
}

export function makeLobby(actions){
  const room=document.getElementById('friendRoom')
  const q=selector=>room.querySelector(selector)
  let retry=null
  function show(view,body){
    room.dataset.view=view
    room.innerHTML=`<div class="friendBook">${body}</div>`
    room.hidden=false
    q('#friendLeave').onclick=()=>actions.leave()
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
      <p>创建房间，把邀请链接发给好友。</p>
      <button id="friendCreate" class="friendMain">${icon('plus')}创建房间</button>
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
    q('#friendCreate').onclick=()=>{
      input.blur()
      retry=()=>actions.create()
      retry()
    }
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
  function waiting({code,side,players,ping,message}){
    const me=players[side],other=players[1-side]
    retry=null
    if(room.dataset.view!=='waiting'||room.hidden){
      show('waiting',`<header>${back('退出')}
        <button id="friendCopyCode" aria-label="复制房间码"><span>房间码</span><strong></strong>${icon('copy')}</button>
        <div class="friendSignal">${icon('signal')}<span></span></div>
      </header>
      <div class="friendPitch">
        <div class="friendSeat"></div><i aria-hidden="true">VS</i><div class="friendSeat"></div>
      </div>
      <p class="friendMessage" role="status"></p>
      <footer>
        <button id="friendCopyLink">${icon('link')}复制邀请链接</button>
        <button id="friendEdit">${icon('edit')}调整阵容</button>
        <button id="friendReady" class="friendMain"></button>
      </footer>`)
      q('#friendCopyLink').onclick=()=>actions.copyLink()
      q('#friendCopyCode').onclick=()=>actions.copyCode()
      q('#friendEdit').onclick=()=>actions.edit()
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
    toggle.onclick=()=>actions.ready(!me.ready)
    q('.friendMessage').textContent=message||(!other?'将房间码或邀请链接发给好友。':
      me?.ready?(other.ready?'双方已准备，即将开赛。':'等待好友准备…'):'双方准备后自动开赛。')
  }
  function hide(){
    room.hidden=true
    room.replaceChildren()
    retry=null
  }
  return {open,busy,error,waiting,latency,hide}
}
