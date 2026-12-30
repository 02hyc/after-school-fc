import {legacyTrait} from './strength.js?v=spirits31'
import {profiles} from './profiles.js?v=spirits31'
const nationalLabels=[
  ['🇦🇷','阿根廷'],['🇵🇹','葡萄牙'],['🇧🇷','巴西'],['🇫🇷','法国'],
  ['🇪🇸','西班牙'],['🇯🇵','日本'],['🇩🇪','德国'],['🇨🇳','中国'],
  ['🇳🇱','荷兰'],['🇮🇹','意大利'],['🇰🇷','韩国'],['🇺🇾','乌拉圭'],
  ['🇲🇽','墨西哥'],['🇭🇷','克罗地亚'],['🇲🇦','摩洛哥'],['🇧🇪','比利时']
]
export const countries=nationalLabels.map(([flag,title],i)=>[flag,title,legacyTrait(36+i)])
export const names=profiles.map(p=>p.short)
export const abilities={
  speed:['速度','#127964','疾速'],
  jump:['弹跳','#2266ac','弹跳'],
  strike:['射门','#be5b22','强射'],
  freeze:['冰封','#2369ac','冰封'],
  slow:['减速','#825499','减速']
}
import {clubs,crest} from './badges.js?v=spirits31'
export const squads=[...clubs,...countries]
export const shortName=id=>squads[id][3]||squads[id][1]
export const badge=id=>id<36?crest(id):'<i class="flag">'+squads[id][0]+'</i>'
export const teamLabel=id=>badge(id)+' '+shortName(id)
