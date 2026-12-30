// The preview and simulation share the exact same numbers, including the cap.
import {metrics,ratings,styles} from './strength.js?v=spirits31'
import {climates,glyph} from './grounds.js?v=spirits31'
import {teamLabel,squads,badge} from './roster.js?v=spirits31'

const labels=['速度','射门','弹跳','防守']
const signed=n=>n>0?'+'+n:n<0?'−'+Math.abs(n):'0'

export function clubCard(id){
  const t=ratings[id]
  const attributes=metrics.map((key,i)=>'<div>'+labels[i]+'<b>'+t[key]+'</b></div>').join('')
  return `<h2>${badge(id)} ${squads[id][1]}</h2>
    <div class="statLine">${attributes}</div>
    <div class="affinity"><span>主场 +${t.home}</span><span>${glyph(t.climate)}${climates[t.climate][0]} +${t.weather}</span></div>`
}
export function numberBadge(id){
  return '<span class="baseGrade" aria-hidden="true">'+ratings[id].overall+'</span>'
}
export function playerTrait(id){
  const t=ratings[id]
  return '综合 '+t.overall+'　·　'+styles[t.style][0]
}
export function matchReport(pair){
  const head=t=>`<div class="clubPreview">
    <b>${teamLabel(t.id)}</b><strong>${t.overall}</strong>
    <div>${styles[t.style][0]}</div><small>${styles[t.style][1]}</small>
  </div>`
  const [a,b]=pair
  const bars=metrics.map((key,i)=>
    `<div class="meter"><b>${a[key]}</b><i style="--n:${a[key]}%"></i><span>${labels[i]}</span><i style="--n:${b[key]}%"></i><b>${b[key]}</b></div>`
  ).join('')
  const modifiers=t=>{
    const weather=t.weatherMatch?climates[t.climate][0]:'天气'
    const form=t.formGain+t.surgeGain
    const gain=(label,amount)=>'<span class="'+(amount>0?'plus':amount<0?'minus':'')+'">'+label+' '+signed(amount)+'</span>'
    return '<div class="factors"><span>基础 '+t.base+'</span>'+gain('主场',t.homeGain)+gain(weather,t.weatherGain)+gain(t.surgeGain?'爆发':'状态',form)+'</div>'
  }
  return `<div class="tabBody report">
    <div class="reportTop">${head(a)}<span>本场实力</span>${head(b)}</div>
    <div class="meterStack">${bars}</div>
    <div class="modifierGrid">${modifiers(a)}${modifiers(b)}</div>
  </div>`
}
export function quickReport(t){
  const boosts=[]
  if(t.homeGain)boosts.push('主场 +'+t.homeGain)
  if(t.weatherGain)boosts.push(climates[t.climate][0]+' +'+t.weatherGain)
  return '<span class="quickPower">'+styles[t.style][0]+' · '+t.overall+'</span><small>'+(boosts.join('　')||'基础实力 '+t.base)+'</small>'
}
