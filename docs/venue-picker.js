import {playGround,soundtrack} from './sound.js?v=spirits31'
import {parks,climates,thumb,localVenue,glyph} from './grounds.js?v=spirits31'
import {coast} from './coast.js?v=spirits31'
import {profiles} from './profiles.js?v=spirits31'

const panel=document.getElementById('grounds')
const el=selector=>panel.querySelector(selector)
let preview=null,scene=null,previewSize=''
export function drawPreview(t){
  if(!scene||panel.hidden)return
  const canvas=el('.groundPreview')
  const W=canvas.clientWidth,H=canvas.clientHeight
  if(!W||!H)return
  const key=W+':'+H+':'+scene.key+':'+scene.climate
  if(key!==previewSize){
    previewSize=key
    const d=Math.min(2,devicePixelRatio||1)
    canvas.width=Math.round(W*d);canvas.height=Math.round(H*d)
    canvas.getContext('2d').setTransform(d,0,0,d,0,0)
    preview=coast(W,H,H*.79,scene)
  }
  preview(canvas.getContext('2d'),t)
}
export function hidePicker(){
  panel.hidden=true
  panel.replaceChildren()
  scene=null;preview=null;previewSize=''
}
export function openPicker({people,site,climate,tap,cancel,commit}){
  let tab=0
  const show=()=>{
    const names=people.map(p=>profiles[p].short)
    const follow=tab?'':`<div class="hosts">
      <button data-host="home">主队 · ${names[0]}</button>
      <button data-host="away">客队 · ${names[1]}</button>
    </div>`
    const choices=tab
      ? ['auto',...Object.keys(climates)].map(id=>'<button data-climate="'+id+'">'+glyph(id==='auto'?'auto':id)+'<span>'+(id==='auto'?'随场景':climates[id][0])+'</span></button>').join('')
      : parks.map(id=>{
        const v=localVenue(people,id,'auto')
        return '<button data-park="'+id+'" aria-label="'+v.title+'，'+v.work+'"><img alt="" src="'+thumb(id)+'"><span>'+v.title+'</span></button>'
      }).join('')
    panel.innerHTML=`<article class="tourBook">
      <div class="tourCover">
        <canvas class="groundPreview" aria-hidden="true"></canvas>
        <button class="tourBack"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.5"/></svg>返回</button>
        <div class="tourCaption" aria-live="polite"></div>
      </div>
      <div class="tourPaper">
        <nav class="bookTabs">
          <button data-section="0" aria-pressed="${tab===0}">球场</button>
          <button data-section="1" aria-pressed="${tab===1}">天气</button>
        </nav>
        ${follow}
        <div class="tourGrid ${tab?'weatherList':'parkList'}">${choices}</div>
        <footer><small>用于快速对战和练习<br>欧冠按赛程自动切换</small><button class="commit">应用</button></footer>
      </div>
    </article>`
    el('.tourBack').onclick=cancel
    el('.commit').onclick=()=>commit(site,climate)
    panel.querySelectorAll('[data-section]').forEach((btn,i)=>btn.onclick=()=>{tab=i;tap();show()})
    panel.querySelectorAll('[data-host],[data-park],[data-climate]').forEach(btn=>btn.onclick=()=>{
      const {host,park,climate:mode}=btn.dataset
      if(mode)climate=mode
      else site=host||park
      tap();update()
    })
    previewSize=''
    update()
  }
  function update(){
    scene=localVenue(people,site,climate)
    playGround(scene.key)
    const follows=site==='home'||site==='away'
    const lead=follows?profiles[people[site==='home'?0:1]].short+'的主场':'自选球场'
    el('.tourCaption').innerHTML='<small>'+lead+'</small><h2>'+scene.title+'</h2><p>'+scene.work+'</p><b>'+glyph(scene.climate)+'<span>'+scene.condition+'</span><span>♫ '+soundtrack[scene.key]+'</span></b>'
    panel.querySelectorAll('[data-host],[data-park],[data-climate]').forEach(b=>{
      const {host,park,climate:mode}=b.dataset
      b.setAttribute('aria-pressed',String(mode?mode===climate:host?host===site:park===scene.key))
    })
    drawPreview(performance.now()/1000)
  }
  panel.hidden=false; show()
}
