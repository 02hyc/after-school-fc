import {drawPlayer} from './sprites.js'
import {iconSVG,effect} from './effects.js?v=items'
import {abilities,names} from './roster.js'
import {itemProfile,itemRadius,itemStats} from './items.js'

const items={
  freeze:'对手无法主动移动、跳跃或射门',
  slow:'对手跑速降至 '+Math.round(itemStats.slow*100)+'%',
  speed:'自己跑速升至 '+Math.round(itemStats.speed*100)+'%',
  strike:'自己直射的水平初速 +'+Math.round((itemStats.strike-1)*100)+'%（受球速上限限制）'
}
const asTime=n=>Math.round(n*1000)/1000+' 秒'
const examples=[['base','仅被动'],['trained','叠加沉着'],['awake','觉醒·复苏']]

export function itemDemoMarkup(){
  const tabs=Object.keys(items).map(kind=>`<button data-item="${kind}">${iconSVG(kind)}${abilities[kind][2]}</button>`).join('')
  const states=examples.map(([mode,label])=>`<button data-modifier="${mode}">${label}</button>`).join('')
  return `<div class="itemDemo">
    <div class="itemTabs" role="group" aria-label="选择道具">${tabs}</div>
    <div class="itemCaption" aria-live="polite"></div>
    <div class="itemCompare"></div>
    <div class="itemControls">
      <div class="itemStates" role="group" aria-label="礼弥的状态">${states}</div>
      <span class="itemBonus" hidden></span>
      <button class="itemPlay">同时触发</button>
    </div>
    <div class="itemRules">
      <div>拾取半径　普通 ${itemRadius.standard}　·　三叶 ${itemRadius.mitsuha}　·　春日 ${itemRadius.haruhi}（觉醒 ${itemRadius.leader}）</div>
      <div>用球击中道具，最后触球方发动。新效果覆盖旧效果，进球后清空。</div>
    </div>
  </div>`
}

// Both portraits use the same clock and time scale. The faded part of each
// bar retains its original duration after the effect wears off.
export function mountItemDemo(root,tap){
  const demo=root.querySelector('.itemDemo')
  const compare=demo.querySelector('.itemCompare'),play=demo.querySelector('.itemPlay')
  const modes=demo.querySelector('.itemStates'),bonus=demo.querySelector('.itemBonus')
  const tabs=demo.querySelectorAll('[data-item]'),states=demo.querySelectorAll('[data-modifier]')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let kind='freeze',mode='base',frame=0,start=0,rows=[],longest=0
  function draw(elapsed){
    for(const {ctx,bar,status,profile,index} of rows){
      const life=Math.max(0,profile.seconds-(elapsed??0))
      const active=elapsed!==null&&life>0
      const thawed=!active&&elapsed!==null&&!profile.immune
      const t=elapsed??0
      const frozen=active&&kind==='freeze'
      const time=reduced||frozen?0:t
      const player={x:60,y:109,power:active?{type:kind,life}:null}
      ctx.clearRect(0,0,120,120)
      const run=!reduced&&active ? (kind==='speed' ? 1 : kind==='slow' ? itemStats.slow : 0) : 0
      const mood=thawed&&profile.hostile?'win':'idle'
      drawPlayer(ctx,0,player.x,player.y,92,{index,time,run,mood})
      if(active)effect(ctx,player,0,time)
      bar.style.transform='scaleX('+(profile.seconds?life/profile.seconds:0)+')'
      const label=profile.immune?'免疫':active?'剩 '+(Math.ceil(life*100)/100).toFixed(2)+' 秒':
        thawed?(kind==='freeze'?'已解冻':kind==='slow'?'已恢复':'已结束'):''
      if(status.textContent!==label)status.textContent=label
      status.classList.toggle('cleared',!active)
    }
  }
  function reset(){
    cancelAnimationFrame(frame)
    const standard=itemProfile(kind,null)
    const hero=standard.hostile?'rea':'mitsuha',index=standard.hostile?8:13
    const special=itemProfile(kind,hero,mode==='trained',mode==='awake')
    longest=Math.max(standard.seconds,special.seconds)
    for(const el of tabs)el.setAttribute('aria-pressed',String(el.dataset.item===kind))
    for(const el of states)el.setAttribute('aria-pressed',String(el.dataset.modifier===mode))
    demo.querySelector('.itemCaption').textContent=items[kind]+(standard.hostile&&mode==='trained'?' · 沉着需两次防守训练':'')
    modes.hidden=!standard.hostile
    bonus.hidden=standard.hostile
    bonus.textContent=names[index]+'的增益多持续 '+asTime(special.seconds-standard.seconds)
    const delta=special.immune?'复苏':(special.percent>0?'+':'−')+Math.abs(special.percent)+'%'
    compare.innerHTML=[standard,special].map((p,i)=>`<div class="itemSide">
      <canvas width="240" height="240" aria-hidden="true"></canvas>
      <div><div class="itemLabels"><b>${i?names[index]:'普通球员'}</b>${i?'<span>'+delta+'</span>':''}</div>
        <div class="itemMeter"><i style="width:${p.seconds/longest*100}%"><i></i></i></div>
        <div class="itemLabels"><b>${asTime(p.seconds)}</b><small></small></div>
      </div>
    </div>`).join('')
    rows=[standard,special].map((profile,i)=>{
      const row=compare.children[i],ctx=row.querySelector('canvas').getContext('2d')
      ctx.scale(2,2)
      return {profile,index:i?index:0,ctx,status:row.querySelector('small'),bar:row.querySelector('i i')}
    })
    draw(null)
    play.textContent='同时触发'
  }
  function animate(now){
    if(!demo.isConnected)return
    const elapsed=(now-start)/1000
    draw(elapsed)
    if(elapsed<longest)frame=requestAnimationFrame(animate)
  }
  for(const btn of tabs)btn.onclick=()=>{tap();kind=btn.dataset.item;reset()}
  for(const btn of states)btn.onclick=()=>{tap();mode=btn.dataset.modifier;reset()}
  play.onclick=()=>{
    tap()
    cancelAnimationFrame(frame)
    start=performance.now()
    play.textContent='重新演示'
    animate(start)
  }
  reset()
  return ()=>cancelAnimationFrame(frame)
}
