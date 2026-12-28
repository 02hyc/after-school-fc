// Small-scale enamel interpretations. All geometry lives in a 100-unit square.
import {path as p,circle as c,rect as r,text as t,stroke as s,star,crown,mirror as pair,group as g,ink,gold,white as W} from './enamel.js'
const K='#171927', Y='#ffdb16'
const across=(xs,f)=>xs.map(f).join('')
// Keep a condensed face in SVG renderers that ignore textLength.
function compact(x,y,label,size,color,width){
  const ratio=width/(label.length*size*.79)
  return g('translate('+x+' '+y+') scale('+ratio+' 1)', t(0,0,label,size,color,width/ratio))
}
// A shallow bow for names on scrolls, without reusable SVG IDs.
function bow(word,y,w,size,rise,color){
  const step=w/word.length
  return across([...word],(ch,i)=>{
    const a=(i+.5)*2/word.length-1
    const x=50+a*w/2,base=y+rise*a*a
    return g('rotate('+Math.atan(4*rise*a/w)*180/Math.PI+' '+x+' '+base+')',compact(x,base,ch,size,color,step*.9))
  })
}

function dortmund(){
  const b=p('M20 29H28Q42 29 36 41Q42 55 29 55H20Z',K)+
    p('M25 34H29Q35 37 29 40H25ZM25 44H30Q36 47 30 50H25Z',Y)
  return c(50,50,45,Y,K,3.5)+c(50,50,39.5,'none',K,2.5)+
    b+g('translate(42 0)',b)+p('M38 26H45L50 45L55 26H62L54 54H46Z',K)+
    t(50,78,'09',24,K,32)
}

function roma(){
  const maroon='#96243e',amber='#ffb531',fur='#67606b'
  // The she-wolf looks back toward the two tiny founding figures.
  return p('M9 9Q30 13 50 4Q70 13 91 9V49Q91 80 50 96Q9 80 9 49Z',maroon,K,3)+
    p('M13 14Q31 18 50 9Q69 18 87 14V51H13Z',amber)+
    p('M29 25L42 19Q51 17 67 19Q78 20 79 34L81 47H75L69 35L65 47H60L61 34H44L39 47H34L35 30Z',fur,K,2.2)+
    p('M17 20L24 22L30 17L29 23L39 20L35 30L43 33L40 43L32 40L29 34L23 32L17 34L15 30L20 25Z',fur,K,2)+
    p('M21 26L27 25L24 28ZM15 30L20 30L18 33Z',K)+
    s('M53 22L63 22M45 25L48 24M37 25L44 23M33 28L41 26','#c5beae',2)+
    across([47,55],x=>c(x,40,3.45,'#ffd0a0',K,1.5)+r(x-3.2,44,6.4,4.3,W,2,K,1.4))+
    compact(50,70,'ROMA',21,amber,59)+t(50,83,'1927',13,amber,32)
}
function lion(color,outline){
  return s('M62 61Q76 55 68 42Q66 35 73 34',outline,5)+
    s('M62 61Q76 55 68 42Q66 35 73 34',color,2.6)+
    p('M70 36Q65 27 76 23L75 29L80 27Q80 36 70 36',color,outline,1.9)+
    p('M48 41Q39 43 30 33L30 29L24 28L25 32L20 33L24 38L37 49L25 48L21 44L17 49L23 55L42 56L51 61L41 62L35 73L28 75L28 80H40L46 70L53 71L58 80L70 82L72 77L63 75L65 66Q69 59 58 53L56 42Z',color,outline,2.5)+
    p('M37 28L38 22L43 24Q51 19 57 25L61 23L61 29L66 34L62 35L65 44L59 44L55 50L48 47L43 49L42 44L35 43L37 39L30 36L31 32Z',color,outline,2.3)+
    p('M31 33L37 34L34 37Z',outline)+
    p('M38 29L45 30L40 32ZM48 42L54 36L58 38L54 42L56 45Z',outline)+s('M37 39L44 38M52 26L58 29',outline,1.8)
}
function sporting(){
  const green='#00784b',lemon='#ffe357'
  return p('M9 17Q50 -7 91 17V48Q90 76 50 96Q10 76 9 48Z',green,K,3)+
    p('M14 20Q50 0 86 20V49Q83 74 50 90Q17 74 14 49Z','none',lemon,2.4)+
    t(50,23,'SCP',14,W,36)+
    bow('SPORTING',34,63,12,2,W)+
    p('M17 39H83V45H17ZM18 51H82L80 57H20ZM23 63H77L72 69H28Z',W)+
    g('translate(17 22) scale(.66)',lion(lemon,'#125538'))+
    compact(50,81,'PORTUGAL',8,W,31)
}
function villa(){
  const wine='#77153e',sky='#9cdef4'
  return p('M10 6H90V58Q89 84 50 96Q11 84 10 58Z',sky,wine,4.4)+
    p('M14 10H86V58Q84 80 50 91Q16 80 14 58Z','none',W,1.6)+
    compact(50,24,'ASTON VILLA',15,wine,67)+
    g('translate(6 9) scale(.875)',lion('#ffd357',wine))+
    star(26,33,6,W,wine,1.5)+t(50,88,'1874',8,wine,20)
}
function porto(){
  const blue='#1063be',wine='#be2f4a',leaf='#138c68'
  return c(50,55,41,blue,ink,3)+
    c(50,55,37,'none',W,1.7)+
    pair(s('M19 36Q35 48 34 87M13 57Q21 55 29 51',W,1.6))+
    p('M25 33L31 54Q38 71 50 70Q62 71 69 54L75 33Z',wine,ink,2.7)+
    p('M35 36H65L62 56Q50 72 38 56Z',W,gold,2.2)+
    pair(p('M36 38H45V57L39 55Z',blue)+
      r(28,40,6,5,gold,1)+r(31,49,5,4,gold,1)+r(36,57,5,4,gold,1))+
    p('M45 44V36H55V44L58 47V54H42V47Z',gold,K,1.5)+
    p('M47 54V49Q50 45 53 49V54Z',blue)+
    crown(50,28,.86)+
    p('M32 18L26 14L31 10L39 10L42 4L45 9L58 5L53 12L65 8L60 15Q58 21 48 17L43 14L39 19Z',leaf,ink,2.1)+
    c(36,13,1.6,W)+s('M47 14L52 12',gold,1.5)+
    bow('FCP',86,42,18,-5,W)
}

function united(){
  const red='#e82432',dark='#741123',yellow='#ffd22f'
  const ball=c(14,50,9.5,yellow,K,2.8)+
    s('M6 49Q14 40 22 49M6 52Q13 60 22 52M13 45Q18 50 13 55',red,1.8)
  const ship=p('M34 36H66L61 41H39Z',yellow)+
    across([40,50,60],(x,i)=>g('translate('+x+' '+(i===1?-2:0)+')',s('M0 36V28',yellow,1.8)+p('M-2 29Q-6 32 -4 35H4Q2 30 3 29Z',yellow)))
  return pair(p('M20 22Q4 35 8 58L25 78L30 66L23 43L32 24Z',yellow,K,2.6)+
    p('M8 18L23 17L23 29L8 34L12 25ZM8 82L23 83L23 71L8 66L12 75Z',red,K,2.5))+
    p('M27 23H73V54Q73 68 50 79Q27 68 27 54Z',yellow,K,3)+
    r(29,24,42,18,red)+ship+
    // Trident, forked tail, little horned imp.
    s('M36 65V46M31 47L32 52Q36 56 40 52L41 47M36 59L48 56',red,2.8)+
    s('M56 64Q67 69 66 56',red,2.8)+
    p('M63 57L67 51L69 58Z',red)+
    p('M45 70L45 63L42 57L45 56Q41 50 42 44L49 48L55 48L62 44Q63 53 59 56L64 54L62 60L58 61L59 69L54 68L52 64L50 70Z',red,dark,1.5)+

    p('M14 16Q50 -6 86 16L80 35Q50 17 20 35Z',red,K,2.7)+
    p('M14 84Q50 106 86 84L80 65Q50 83 20 65Z',red,K,2.7)+
    bow('MANCHESTER',21,63,12,8,yellow)+bow('UNITED',91,52,15,-6,yellow)+pair(ball)
}
function bruges(){
  const blue='#198cdc',laurel=across([0,19,38,57],a=>
    g('rotate('+a+' 50 57)',p('M18 80Q8 79 7 69Q15 69 18 80Z',K)))
  return pair(laurel+s('M26 88Q1 68 12 39',K,2))+
    c(50,56,35,W,K,3)+c(50,56,22,K,K,2)+
    p('M34 42Q37 38 40 37V75Q36 73 34 70ZM46 35H54V77H46ZM60 37Q64 39 66 42V70Q63 73 60 75Z',blue)+
    bow('CLUB',32,28,10.5,5,K)+bow('BRUGGE',87,42,10.5,-8,K)+

    p('M31 11L42 17L50 5L58 17L69 11L65 24Q50 20 35 24Z',K,K,1.8)+
    pair(c(32,11,3,K)+c(40,19,1.6,gold))+
    c(50,16,2.4,gold)+t(21,58,'18',7,K,9)+t(79,58,'91',7,K,9)
}
function betis(){
  const green='#00985d'
  return p('M4 32H96L50 95Z',W,ink,3)+
    pair(p('M7 34H14V43ZM21 34H27V60L21 52ZM34 34H40V77L34 69Z',green))+
    p('M46 36H54V87L50 92L46 87Z',green)+
    crown(50,18,1.03)+
    c(50,47,22,W,green,3.6)+
    p('M50 28L69 47L50 66L31 47Z','none',green,2.4)+
    pair(p('M50 36C33 34 39 45 43 46Q33 56 50 57Z',green)+
      p('M48 40Q40 40 48 45ZM48 49Q40 51 48 54Z',W))
}
function psv(){
  const red='#e72a3f',brass='#dea63f'
  const ellipse=(rx,ry,color,outline,w)=>'<ellipse cx="50" cy="56" rx="'+rx+'" ry="'+ry+'" fill="'+color+'" stroke="'+outline+'" stroke-width="'+w+'"/>'
  return pair(star(37,13,9,gold,ink,1.8))+
    ellipse(46,33,W,K,2.8)+ellipse(43,30,W,brass,3.3)+
    p('M16 44Q49 14 84 44ZM11 51H89Q91 56 89 61H11Q9 56 11 51ZM16 68H84Q50 97 16 68Z',red)+
    p('M23 40C39 32 65 53 84 40L82 65C65 77 44 55 23 65Z',W,K,2.2)+
    s('M22 37L22 70',K,3)+c(22,36,3,brass,K,1.5)+
    g('rotate(4 53 55)',t(53,62,'PSV',23,K,50))+

    p('M28 81Q50 88 72 81L70 89Q50 98 30 89Z',W,brass,1.8)+
    bow('EST.1913',91,36,7,-3,K)
}
export const shields2=[dortmund(),roma(),sporting(),villa(),porto(),united(),bruges(),betis(),psv()]
