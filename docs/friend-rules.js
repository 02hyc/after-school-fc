import {parks,venue,groundOf} from './grounds.js?v=spirits31'
import {matchTeams} from './strength.js?v=spirits31'

// A seat never changes controls or screen side when the venue changes.
export const defaultRules=Object.freeze({venue:'host',ground:'school',extraTime:true,penalties:true})

export function validRules(rules){
  return !!rules&&['host','guest','neutral'].includes(rules.venue)&&parks.includes(rules.ground)
    &&typeof rules.extraTime==='boolean'&&typeof rules.penalties==='boolean'
}

const homeSide=rules=>rules.venue==='host'?0:rules.venue==='guest'?1:null
export function friendVenue(players,rules=defaultRules){
  const side=homeSide(rules)
  if(side===null)return venue(rules.ground)
  return players[side]?venue(groundOf(players[side].person)):null
}

export function friendTeams(players,rules,climate){
  const ids=players.map(p=>p.team)
  const home=rules?homeSide(rules):null
  const levels=matchTeams(ids,home===null?null:ids[home],climate,0,false)
  // matchTeams identifies a club by ID. When both friends choose the same
  // club, only the designated seat should get its home bonus.
  if(home!==null&&ids[0]===ids[1]){
    levels[1-home]=matchTeams(ids,null,climate,0,false)[1-home]
  }
  return levels
}
