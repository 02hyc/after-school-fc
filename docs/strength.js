// Designed for this arcade ruleset, not real-life league or betting ratings.
// In save-file team order: pace, shot, aerial ability, defense, style,
// home boost, favourite match conditions, and the weather boost.
import {fixtureVenue} from './grounds.js?v=spirits31'
export const styles={
  press:['高位逼抢','提前上抢，封堵出球'],
  counter:['快速反击','回撤等落点，抢断后快攻'],
  block:['稳守反击','守住门前，伺机打身后'],
  control:['控球组织','控制距离，择机挑射'],
  direct:['强力远射','尽早起脚，偏好低平球'],
  aerial:['高空争顶','主动争顶，抢点凌空']
}
const lines=[
  [98,95,85,92,'press',2,'rain',3],       // Paris
  [91,98,95,90,'direct',3,'snow',3],     // Bayern
  [96,97,91,92,'counter',2,'stars',3],   // Madrid
  [97,91,91,89,'press',4,'rain',4],      // Liverpool
  [85,90,93,97,'block',3,'fog',4],       // Inter
  [90,95,89,96,'control',2,'rain',3],    // City
  [91,90,94,95,'aerial',3,'breeze',3],   // Arsenal
  [94,94,84,90,'control',3,'clear',4],   // Barcelona
  [85,86,90,98,'block',4,'fog',4],       // Atleti
  [94,88,86,81,'counter',5,'breeze',4],  // Dortmund
  [76,85,90,87,'block',4,'stars',5],     // Roma
  [88,90,83,81,'direct',4,'clear',4],    // Sporting
  [86,85,82,88,'counter',4,'fog',4],     // Villa
  [84,85,90,84,'aerial',5,'rain',5],     // Porto
  [91,90,85,82,'counter',4,'rain',5],    // Man Utd
  [86,76,80,77,'press',5,'fog',6],       // Brugge
  [82,85,73,81,'control',5,'butterflies',6], // Betis
  [89,89,82,77,'press',4,'breeze',5],    // PSV
  [83,81,87,77,'aerial',5,'rain',6],     // Feyenoord
  [85,76,77,83,'block',5,'fog',6],       // Lille
  [83,80,71,70,'press',7,'snow',9],      // Bodø
  [87,89,83,89,'counter',5,'clear',4],   // Napoli
  [94,84,76,82,'press',4,'petals',6],    // Leipzig
  [80,88,78,81,'direct',4,'clear',5],    // Villarreal
  [78,83,86,76,'aerial',7,'stars',6],    // Fenerbahçe
  [86,80,73,72,'counter',4,'snow',7],    // Shakhtar
  [82,90,86,78,'direct',7,'stars',5],    // Galatasaray
  [79,73,82,74,'press',6,'snow',7],      // Slavia
  [65,68,78,71,'block',7,'snow',8],      // Slovan
  [88,83,81,79,'press',4,'petals',5],    // Stuttgart
  [76,80,72,75,'direct',7,'clear',7],    // AEK
  [69,71,82,69,'aerial',6,'fog',7],      // LASK
  [80,80,70,83,'control',5,'butterflies',7], // Como
  [81,72,79,83,'block',6,'rain',6],      // Lens
  [77,75,73,66,'counter',7,'breeze',8],  // Viking
  [73,69,62,66,'direct',8,'stars',8],    // Sabah
  // International teams in exhibition play
  [91,96,86,93,'control',3,'stars',4],   // Argentina
  [92,93,95,85,'aerial',3,'breeze',4],   // Portugal
  [98,94,83,86,'counter',3,'clear',4],   // Brazil
  [98,95,90,91,'counter',2,'rain',4],    // France
  [92,92,85,95,'control',3,'clear',3],   // Spain
  [94,82,75,85,'press',4,'petals',6],    // Japan
  [89,93,95,89,'direct',3,'snow',4],     // Germany
  [79,73,77,69,'counter',7,'petals',8],  // China
  [90,89,96,88,'aerial',3,'breeze',4],   // Netherlands
  [82,87,89,97,'block',4,'fog',4],       // Italy
  [93,86,77,79,'press',5,'rain',6],      // Korea
  [87,89,91,87,'block',5,'stars',4],     // Uruguay
  [86,81,80,79,'press',6,'clear',5],     // Mexico
  [81,87,89,89,'control',5,'butterflies',5], // Croatia
  [91,83,82,89,'block',6,'clear',5],     // Morocco
  [87,92,88,82,'direct',4,'rain',5]      // Belgium
]
export const metrics=['pace','shot','air','defense']
const grade=t=>Math.round((t.pace+t.shot+t.air+t.defense)/4)
export const ratings=lines.map(([pace,shot,air,defense,style,home,climate,weather],id)=>{
  const base={id,pace,shot,air,defense,style,home,climate,weather}
  return Object.freeze({...base,overall:grade(base)})
})
export const legacyTrait=id=>{
  const {pace,shot,air}=ratings[id]
  return air>pace&&air>shot?'jump':shot>=pace?'strike':'speed'
}

// The draw and match identities determine form. Neither refreshing nor resuming
// a save changes a fixture's modifiers. No results or controller inputs are used.
function sample(seed,channel){
  let x=(seed+Math.imul(channel+1,0x9e3779b9))|0
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return ((x^(x>>>16))>>>0)/4294967296
}
function adjust(team,points,tag){
  const was=team.overall
  for(const field of metrics)team[field]=Math.max(60,Math.min(99,team[field]+points))
  team.overall=grade(team)
  team[tag]=team.overall-was
}
export function matchTeams(ids,home,climate,seed,withForm=true){
  return ids.map((id,i)=>{
    const base=ratings[id],rival=ratings[ids[1-i]]
    const t={...base,base:base.overall,isHome:home===id,weatherMatch:base.climate===climate}
    adjust(t,t.isHome?base.home:0,'homeGain')
    adjust(t,t.weatherMatch?base.weather:0,'weatherGain')
    // All sides can have an off day. Underdogs sometimes hit a higher peak.
    const key=(seed^Math.imul(id+1,95731)^Math.imul(rival.id+1,613))|0
    const gap=rival.overall-base.overall
    const inspired=withForm&&gap>=8&&sample(key,0)<Math.min(.18,.075+gap*.004)
    const day=withForm?Math.round((sample(key,1)+sample(key,2)-1)*4):0
    adjust(t,day,'formGain')
    adjust(t,inspired?6+Math.floor(sample(key,3)*5):0,'surgeGain')
    return t
  })
}
export function cupTeams(cup,r=cup.round,game=cup.rounds[r].find(g=>g.a===cup.team)){
  const {climate}=fixtureVenue(cup,r,game)
  const seed=(cup.draw+1)*256+r
  return matchTeams([game.a,game.b],r===16?null:game.home,climate,seed)
}
