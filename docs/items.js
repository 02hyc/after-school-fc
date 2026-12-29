// The pitch, HUD and off-pitch comparison all use the same duration rules.
export const itemStats=Object.freeze({speed:1.70,slow:.40,strike:1.18})
export const itemRadius=Object.freeze({standard:41,haruhi:70,leader:105,mitsuha:53})
const duration={speed:4,slow:4,freeze:1.5,strike:4}
export const hostileItem=kind=>kind==='freeze'||kind==='slow'
export function itemProfile(kind,hero,trained=false,awake=false){
  const base=duration[kind]
  const hostile=hostileItem(kind)
  const immune=hostile&&hero==='rea'&&awake
  const personal=hostile&&hero==='rea' ? .45 : !hostile&&hero==='mitsuha' ? 1.5 : 1
  const scale=immune ? 0 : personal*(hostile&&trained ? .6 : 1)
  return {kind,base,hostile,immune,seconds:base*scale,percent:Math.round(scale*100)-100}
}
