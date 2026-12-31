// Local mastery is cosmetic. Both keyboard players always have the same rules.
import {profiles} from './profiles.js?v=bands42'
const titles=['冰上指挥官','黑键独奏','舞台之星','时空观测者','凤凰院凶真','星屑裁缝','团长大人','无声的观察者','紫阳花少女','雨中飞燕','剑之继承者','元气先锋','星光咖啡师','结绳巫女','钢之前锋','孤高的王牌','闪光剑士','黑衣剑士','最强教师','黑闪前锋','影之使者','蔷薇射手','团子快攻手','未来传信人','月下引路人','元气补射王','七三射手','紫晶剑姬','时之追猎者','冰雪守护者','红莲司令',
  '拾石主唱','抢拍吉他手','野猫前锋','低音和声','节拍掌控者','假面指挥','默剧独奏','逐星歌手','低频支柱','双手鼓王','未来之声']
export const career=profiles.map(()=>({xp:0,games:0,wins:0,goals:0,skills:0,cups:0,upsets:0}))
export function loadCareer(data){
  for(const [id,row] of career.entries()){
    for(const key of Object.keys(row)){
      const v=data?.[id]?.[key]
      row[key]=Number.isSafeInteger(v)&&v>0?Math.min(v,1e9):0
    }
  }
}
const threshold=level=>(level-1)*(level+12)
export function levelOf(id){
  let level=1
  while(level<20 && (career[id]?.xp||0)>=threshold(level+1))level++
  return level
}
export function titleOf(id){
  const level=levelOf(id)
  return level===20?'传奇 · '+titles[id]:level>=3?titles[id]:level===2?'首发球员':'社团新人'
}
export function progressOf(id){
  const level=levelOf(id),from=threshold(level)
  return {level,earned:level===20?1:career[id].xp-from,needed:level===20?1:threshold(level+1)-from}
}
export function award(id,goals,win,skills=0,champion=false,upset=false){
  const was=levelOf(id)
  const xp=10+(win?5:0)+2*Math.min(3,goals)+(skills?3:0)+(champion?15:0)+(upset?5:0)
  const row=career[id]
  row.games++;row.xp+=xp;row.goals+=goals;row.skills+=skills
  if(win)row.wins++
  if(champion)row.cups++
  if(upset)row.upsets++
  return {id,xp,was,level:levelOf(id)}
}
