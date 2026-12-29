// Course IDs are persistent. Use actual games, never calendar round numbers:
// a top-eight finish skips the play-off, and extra time is not a new match.
export const lanes=[
  {name:'突破',color:'#296185',advanced:'疾行',effect:'前进时加速更快'},
  {name:'射术',color:'#a94d40',advanced:'追击',effect:'射门后更快再次出脚'},
  {name:'防守',color:'#33705d',advanced:'沉着',effect:'冰冻与减速时间缩短 20%'}
]
export const courses=[
  ['sprint',0,'边线冲刺','跑速 +4%',{speed:1.04}],
  ['start',0,'起步抢位','起步加速度 +16%',{acceleration:1.16}],
  ['turn',0,'折返跑','起步 +8% · 急停 +8%',{acceleration:1.08,braking:1.08}],
  ['race',0,'追赶跑','跑速 +3% · 起步 +6%',{speed:1.03,acceleration:1.06}],
  ['power',1,'脚背发力','射门力量 +4%',{strike:1.04}],
  ['chain',1,'二次进攻','出脚间隔 −9%',{reload:.91}],
  ['aerial',1,'争顶抢点','头球力量 +16%',{header:1.16}],
  ['finish',1,'抢点打门','射门 +2% · 出脚间隔 −5%',{strike:1.02,reload:.95}],
  ['recover',2,'落地缓冲','落地恢复时间 −15%',{recovery:.85}],
  ['brake',2,'急停封堵','急停能力 +18%',{braking:1.18}],
  ['clear',2,'禁区解围','头球 +9% · 急停 +8%',{header:1.09,braking:1.08}],
  ['cover',2,'回追补位','恢复时间 −9% · 跑速 +2%',{recovery:.91,speed:1.02}]
].map(([id,lane,name,detail,mods])=>({id,lane,name,detail,mods}))
const byId=new Map(courses.map(c=>[c.id,c]))
export const gamesPlayed=cup=>cup.rounds.filter(row=>row.some(m=>m.a===cup.team&&m.score)).length

function options(cup,after,prior){
  const available=courses.filter(c=>!prior.some(p=>p.id===c.id))
  // A preview, reload or save always produces the very same three choices.
  const pick=(pool,i)=>pool[((cup.draw*17+cup.avatar*5+after*7+i*11)>>>0)%pool.length]
  const choices=[]
  for(let i=0;i<lanes.length;i++){
    const pool=available.filter(c=>c.lane===i)
    if(pool.length)choices.push(after===2?pool[0]:pick(pool,i))
  }
  while(choices.length<3){
    const pool=available.filter(c=>!choices.includes(c))
    if(!pool.length)break
    choices.push(pick(pool,choices.length))
  }
  return choices
}
// Validate saved choices against the offer that was available. Older seasons
// can continue without a queue of retroactive upgrades or a forced restart.
export function restoreCourses(cup){
  const played=gamesPlayed(cup),safe=[]
  if(Array.isArray(cup.training)){
    for(const pick of cup.training.slice(0,8)){
      const after=pick?.after
      if(!Number.isInteger(after)||after%2||after<= (safe.at(-1)?.after||0)||after>played||after>16)break
      if(!options(cup,after,safe).some(c=>c.id===pick.id))break
      safe.push({after,id:pick.id})
    }
  }
  cup.training=safe
}
export function trainingDue(cup){
  if(!cup||cup.status!=='active')return false
  const n=gamesPlayed(cup)
  return n>0&&n%2===0&&n<=16&&n!==(cup.training||[]).at(-1)?.after
}
export function offer(cup){
  return trainingDue(cup)?options(cup,gamesPlayed(cup),cup.training||[]):[]
}
export function train(cup,id){
  const course=offer(cup).find(c=>c.id===id)
  if(!course)return false
  cup.training??=[]
  cup.training.push({after:gamesPlayed(cup),id})
  return true
}
export const taken=cup=>(cup?.training||[]).map(c=>byId.get(c.id)).filter(Boolean)
export function counts(cup){
  const out=[0,0,0]
  for(const c of taken(cup))out[c.lane]++
  return out
}
export function trainingSummary(cup){
  const n=counts(cup)
  if(!n.some(Boolean))return '每踢完两场，可选一次训练。'
  return n.map((v,i)=>v?lanes[i].name+' ×'+v+(v>=2?'（'+lanes[i].advanced+'）':''):'').filter(Boolean).join(' · ')
}
export function applyTraining(match,cup){
  const amounts=counts(cup)
  const attr=match.attributes[0]
  for(const c of taken(cup)){
    for(const [key,value] of Object.entries(c.mods))attr[key]*=value
  }
  // Player attributes are recreated at each setTeams call, never loaded
  // from the save. The bonuses cannot compound on reload or after a goal.
  attr.fastBreak=amounts[0]>=2
  attr.resistant=amounts[2]>=2
  if(amounts[1]>=2)attr.reload*=.92
  return match
}
