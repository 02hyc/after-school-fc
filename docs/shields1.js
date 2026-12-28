import {path,circle,text,stroke,star,crown,mirror,group,ink,gold,white} from './enamel.js'

// Lettering follows the rim, without ids, so the same crest can be used many times.
function arc(word,r,span,size,color,below=false){
  const d=below?-1:1
  return [...word].map((ch,i)=>{
    if(ch===' ')return ''
    const a=(i/(word.length-1)-.5)*span*d
    return group('rotate('+a+' 50 50)',text(50,50-r*d+size*.36,ch,size,color))
  }).join('')
}
function paris(){
  const navy='#0b3270',red='#f32c48'
  return circle(50,50,46,navy,'#081e45',3)+circle(50,50,43.3,'none',white,1.4)+
    circle(50,50,30,navy,white,1.9)+
    arc('PARIS',36.6,80,12,white)+arc('SAINT-GERMAIN',36,124,7.3,white,true)+
    path('M47 20H53Q55 45 76 64L68 72C62 58 38 58 32 72L24 64Q45 45 47 20Z',red,white,2)+
    path('M50 33L43 51Q50 49 57 51Z',navy)+
    path('M47 74Q36 72 40 67Q43 65 48 70L46 64L50 59L54 64L52 70Q57 65 60 67Q64 72 53 74L50 78Z',gold)
}
function bayern(){
  const red='#e32148',blue='#2279c9'
  let gems=''
  for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){
    const x=50+i*14+7*(Math.abs(j)%2),y=50+j*12
    if(j%2!==0||Math.hypot(x-50,y-50)>37)continue
    gems+=path('M'+x+' '+(y-12)+'l7 12-7 12-7-12Z',blue)
  }
  return circle(50,50,46.5,white,red,2.7)+circle(50,50,44.5,red)+
    circle(50,50,30,white)+group('rotate(-24 50 50)',gems)+
    circle(50,50,37,'none',red,16)+circle(50,50,29,'none',white,2.7)+
    circle(50,50,46,'none',white,2.4)+circle(50,50,48,'none',red,2)+
    arc('FC BAYERN',36.7,133,11.2,white)+arc('MÜNCHEN',36.8,105,11,white,true)
}
function madrid(){
  const blue='#124d9c',yellow='#ffbe25',line='#443455'
  return circle(50,59,37.5,white,line,2.7)+
    path('M14 60L51 23Q62 24 71 29L21 79Q16 73 14 60Z',blue)+
    circle(50,59,35.4,'none',yellow,4.1)+circle(50,59,32.5,'none',line,1.6)+
    stroke('M27 78V39L50 55L73 39V78',line,7.6)+
    stroke('M27 78V39L50 55L73 39V78',yellow,4.6)+
    stroke('M66 42A23 23 0 1 0 68 73',line,8)+stroke('M66 42A23 23 0 1 0 68 73',yellow,4.8)+
    stroke('M46 73V55H60M47 63H57',line,6.8)+stroke('M46 73V55H60M47 63H57',yellow,4)+
    crown(50,20,1.21)
}
function liverpool(){
  const teal='#00837c',red='#d92346'
  const base='M21 31Q36 35 50 28Q64 35 79 31V67Q80 79 50 91Q20 79 21 67Z'
  return path('M15 28L28 16H40L50 5L60 16H72L85 28Z',teal,teal,4)+
    stroke('M30 17Q21 5 19 16Q18 23 26 20M70 17Q79 5 81 16Q82 23 74 20M32 17L43 12M68 17L57 12',teal,3.2)+
    path(base,white,teal,6)+path(base,white,red,2)+
    path('M15 23Q50 15 85 23L82 39Q50 34 18 39Z',red,white,2)+
    text(50,33,'LIVERPOOL',11.8,white,61)+
    mirror(path('M15 77Q4 71 11 60L12 67L17 54Q25 66 15 77Z',red,white,1.4)+path('M15 73L14 68L18 64L17 72Z',gold))+
    path('M35 46L42 43L42 39L47 42Q55 42 53 53Q60 47 70 42L65 53L69 52L61 63L65 70L54 67L54 73H43L46 67Q33 65 40 54L45 49Z',red,'#a21637',1.8)+
    circle(46,46,1.7,white)+stroke('M36 46L32 52M34 48L31 46',teal,2.7)+
    stroke('M48 55L62 49M48 59L60 54M49 63L58 59',white,1.5)+
    path('M17 74Q50 82 83 74L80 87L50 95L20 87Z',teal,teal,3)+text(50,90,'L.F.C.',11,white,31)
}
function inter(){
  const royal='#1444d5',black='#10172a'
  return circle(50,50,47,royal,black,3)+circle(50,50,40,black)+
    circle(50,50,33,'none',white,5.7)+
    path('M26 72V27L50 49L74 27V72L67 78V42L50 58L33 42V78Z',white)+
    path('M38 18H62V25H54V76H62V82H38V76H46V25H38Z',white)
}
function city(){
  const navy='#173561',sky='#86cee9'
  return circle(50,50,46,white,navy,3.2)+circle(50,50,43,'none',sky,1.7)+
    circle(50,50,30,sky,navy,2)+arc('MANCHESTER',36,149,9.4,navy)+arc('CITY',36.5,54,11,navy,true)+
    text(13.5,54,'18',8,navy,11)+text(86.5,54,'94',8,navy,11)+
    path('M24 31Q49 35 76 31V51Q76 68 50 78Q24 68 24 51Z',white,navy,2.1)+
    path('M25 51H75Q77 66 50 76Q25 65 25 51Z','#68bce5')+
    path('M25 51L59 69L52 73L28 60ZM40 51L67 64L62 68L31 51ZM58 51L73 58L70 62L49 51Z','#bce7f6')+
    path('M30 43H71L65 49H37ZM49 21V41H39ZM52 23L63 41H52ZM37 29L36 41H28ZM65 29L72 41H66Z',gold,'#a36623',1.4)+
    stroke('M26 51H74',navy,2.3)+
    Array.from({length:5},(_,i)=>group('rotate('+i*72+' 50 62)',circle(50,56.8,5,'#eb3c54','#9b2442',1.2))).join('')+
    circle(50,62,4.1,gold)
}
function arsenal(){
  const navy='#102c55',red='#e61c39',brass='#d8ad64'
  return path('M7 14Q50-2 93 14V51Q94 80 50 96Q6 80 7 51Z',navy,brass,3.4)+
    path('M13 18Q50 5 87 18V52Q86 76 50 90Q14 76 13 52Z',red,white,2.7)+
    path('M50 13Q69 13 85 20V51Q84 75 50 88Z','#c81438')+
    text(50,36,'Arsenal',18.5,white,67)+
    path('M19 51L33 45L79 44V42H85V56H79V54L47 57L30 65L19 61Z',brass,navy,1.5)+
    circle(39,61,15,brass,navy,1.6)+circle(39,61,11,red)+
    Array.from({length:6},(_,j)=>group('rotate('+j*60+' 39 61)',stroke('M39 61V49',brass,3))).join('')+
    circle(39,61,7,brass)+circle(39,61,3.8,red,navy,1.4)
}
function barca(){
  const edge='#231d32',claret='#ae1746',yellow='#fbc94a'
  const shell='M22 6Q37 13 50 6Q63 13 78 6Q78 17 94 20Q82 37 91 47L85 51C91 75 69 88 56 89L50 94L44 89C30 88 9 75 15 51L9 47Q18 37 6 20Q22 17 22 6Z'
  return path(shell,yellow,edge,3)+
    path('M15 24Q24 20 26 14Q39 18 50 13V40H20Q21 33 15 24Z',white,edge,1.7)+
    path('M30 16H38V40H30ZM18 25H50V33H20Z','#e33540')+
    path('M50 13Q61 18 74 14Q76 20 85 24Q79 32 80 40H50Z',yellow,edge,1.7)+
    path('M53 15H57V39H53ZM61 16H65V39H61ZM69 16H73V39H69ZM77 21L81 23L80 39H77Z','#dd2836')+
    path('M21 56H79Q81 81 50 87Q19 81 21 56Z','#234e9e',edge,2)+
    path('M28 57H36V81Q30 78 28 75ZM46 57H54V86H46ZM64 57H72V75L64 81Z',claret)+
    text(50,53,'FCB',14,edge,37)+circle(50,71,12.5,yellow,edge,2)+
    stroke('M51 59Q48 69 39 69M59 79Q53 69 61 64M42 80Q51 75 51 65Q45 62 42 65M40 75Q53 77 57 70M55 60Q53 71 62 75','#643f25',1.35)
}
function atleti(){
  const navy='#213865',red='#dc3246'
  const base='M11 9H89V57Q89 78 50 95Q11 78 11 57Z'
  return path(base,white,navy,4)+
    path('M13 12H24V78Q12 69 13 57ZM34 12H45V90L34 85ZM55 12H66V85L55 90ZM76 12H87V57Q88 69 76 78Z',red)+
    path('M11 10H88L14 78L11 61Z',navy)+path('M25 21H60L25 54Z',white)+
    path('M28 39L31 32L31 24H35L34 33L37 40Z','#a6592f')+
    path('M26 30Q23 23 29 23Q34 18 37 23Q42 23 39 30Z','#338455')+
    path('M42 39L33 33L36 31L40 32L38 28L44 27L46 30L46 35Z',ink)+
    [[18,16],[34,16],[51,16],[68,16],[18,31],[18,46],[18,61]].map(([x,y])=>star(x,y,4.3,white)).join('')+
    path(base,'none',navy,3.4)
}
export const shields1=[paris(),bayern(),madrid(),liverpool(),inter(),city(),arsenal(),barca(),atleti()]
