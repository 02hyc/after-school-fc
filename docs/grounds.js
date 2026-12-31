import {profiles} from './profiles.js?v=bands42'

// Registration points are the far touchline, centre spot and focal x for each painting.
const worlds={
  mygo:['池袋练习室',.694,.794,.17,['rain','breeze','clear','petals']],
  mujica:['月下剧场',.694,.794,.88,['stars','fog','butterflies','snow']],
  miku:['未来海湾',.695,.794,.19,['breeze','clear','stars','butterflies']],
  spirits:['天宫市',.695,.795,.16,['stars','petals','snow','breeze']],
  academy:['高专训练场',.695,.795,.65,['breeze','fog','rain','stars']],
  youth:['稻毛海岸',.675,.789,.25,['petals','breeze','clear','rain']],
  album:['峰城附中',.693,.794,.26,['snow','fog','stars','snow']],
  gate:['秋叶原',.730,.813,.43,['rain','clear','breeze','stars']],
  haruhi:['西宫北高',.697,.800,.28,['breeze','clear','petals','fog']],
  rea:['紫阳花旧井',.678,.807,.46,['fog','rain','butterflies','clear']],
  rain:['雨后花园餐厅',.691,.803,.37,['rain','fog','breeze','clear']],
  muv:['横滨基地',.683,.797,.67,['breeze','fog','rain','clear']],
  cafe:['星光咖啡馆',.671,.804,.23,['butterflies','petals','breeze','rain']],
  sky:['糸守湖畔',.701,.809,.55,['stars','breeze','fog','stars']],
  steel:['利塞布尔',.691,.794,.43,['clear','breeze','fog','rain']],
  sao:['艾恩葛朗特',.689,.796,.34,['breeze','butterflies','clear','fog']],
  school:['放课后校园',.73,.793,.28,['petals','breeze','clear','rain']]
}
export const climates={
  clear:['晴朗','M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0a5 5 0 1 1 10 0'],
  breeze:['微风','M3 8h10a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2.5-2.5M4 16h10a3 3 0 1 1-3 3'],
  rain:['小雨','M7 14a4.5 4.5 0 0 1-.4-9A6 6 0 0 1 18 7a3.5 3.5 0 0 1 0 7H7ZM8 17l-1.5 3M13 17l-2 4M18 17l-1.5 3'],
  snow:['飘雪','M12 2v20M4 7l16 10M4 17L20 7M9 4l3 3 3-3M9 20l3-3 3 3M4 11l4-1-1-4M17 18l-1-4 4-1M4 13l4 1-1 4M17 6l-1 4 4 1'],
  fog:['薄雾','M4 12C1 9 3 6 6 6a6 6 0 0 1 11 1c4-1 6 5 2 5M2 12h12M5 16h16M3 20h8m4 0h4'],
  petals:['落樱','M12 12C1 5 15-3 14 8C20-1 26 12 16 12C27 16 15 25 13 16C11 26 0 19 9 14C-2 17 0 4 9 10L12 12Z'],
  butterflies:['萤蝶','M12 12C4-3-3 6 6 14C.5 20 9 23 12 15C15 23 23 20 18 14C27 6 20-3 12 12ZM12 13v5m0-7-2-7m2 7 2-7'],
  stars:['星落','M8 4l1.8 6.2L16 12l-6.2 1.8L8 20l-1.8-6.2L1 12l5.2-1.8ZM18 2v6m-3-3h6m-1 10v6m-3-3h6']
}
export function glyph(key){
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(key==='auto'?'M4 7h6l4 10h6m-3-3 3 3-3 3M4 17h4l2-4m3-3 2-3h5m-3-3 3 3-3 3':climates[key][1])+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>'
}
export const parks=Object.keys(worlds)
export const groundOf=id=>profiles[id].world
export const groundFile=key=>key==='school'?'./field.webp':'./grounds/'+key+'.webp'
export const thumb=key=>'./grounds/thumb/'+key+'.webp'
export const validSite=id=>['home','away',...parks].includes(id)
export const validWeather=key=>Object.hasOwn(climates,key)||key==='auto'
export function venue(key,mode='auto',visit=0){
  const [title,edge,center,focus,modes]=worlds[key]
  const climate=mode==='auto'?modes[visit%modes.length]:mode
  const work=profiles.find(p=>p.world===key)?.work||'放课后 FC'
  const night=['album','gate','sky','rain','academy','spirits','mygo','mujica'].includes(key)
  return {key,title,edge,center,focus,work,night,climate,condition:climates[climate][0],url:groundFile(key)}
}
export function localVenue(people,site,climate){
  return venue(site==='home'?groundOf(people[0]):site==='away'?groundOf(people[1]):site,climate)
}
export function cupVenue(cup,round=cup.round){
  return fixtureVenue(cup,round,cup.rounds[round].find(m=>m.a===cup.team))
}
export function fixtureVenue(cup,round,fixture){
  if(round===16)return venue('school','petals')
  const host=fixture.home
  // Vary repeat fixtures without using a random roll, so a save resumes in the same weather.
  const visits=cup.rounds.slice(0,round).filter(games=>games.some(m=>m.home===host&&(fixture.a!==cup.team||m.a===cup.team))).length
  return venue(groundOf(cup.avatars[host]),'auto',visits)
}
export const venueText=v=>glyph(v.climate)+'<span>'+v.title+' · '+v.condition+'</span>'
