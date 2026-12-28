import {path,circle,rect,text,stroke,star,mirror,group,ink,gold,white} from './enamel.js'

const black='#141723', red='#da223c'
const titleStar=(x,y)=>star(x,y,7.2,'#d8ac4d','#b48831',.9)

// The downward point and pair of gold stars distinguish the Prague badge.
const slavia=titleStar(41,11)+titleStar(59,11)+
  path('M50 29L72 13L64 39L87 55H59L50 81L41 55H13L36 39L28 13Z','#e31a36')+
  text(50,96,'SLAVIA',17.5,'#e31a36',73)

function lettering(word,r,angle,below=false){
  return [...word].map((letter,i)=>{
    const turn=(i/(word.length-1)-.5)*angle*(below?-1:1)
    return group('rotate('+turn+' 50 57)',text(50,57+(below?r:-r)+3.1,letter,below?8.4:10.6,'#135893',below?7:9))
  }).join('')
}
const slovan=titleStar(32,14)+titleStar(50,10)+titleStar(68,14)+
  path('M50 19L93 46L77 94H23L7 46Z','#6cc4ee','#19578d',3.2)+
  circle(50,57,34.5,white,'#2670a1',1.8)+lettering('SLOVAN',28.7,104)+lettering('BRATISLAVA',29.4,152,true)+
  circle(50,57,22.7,'#e52c47')+
  path('M47 37H53L52.5 44L59 43V49L52.5 48V52L63 51V57L52.5 56V66H47.5V56L37 57V51L47.5 52V48L41 49V43L47.5 44Z',white)+
  path('M30 67Q34 58 41 64Q50 51 59 64Q66 58 70 67A22.4 22.4 0 0 1 30 67Z','#145394')

const stuttgart=path('M11 14Q28 20 50 12Q72 20 89 14L86 62Q84 84 50 96Q16 84 14 62Z',white,black,3.1)+
  star(50,9,6.9,gold,'#8a6421',1.5)+
  // Compact blackletter initials, with notches cut into the stems.
  path('M18 27L23 21L29 25L28 29L25 28Q25 37 31 42Q35 35 33 25L39 21L42 25L39 28Q39 40 30 49Q18 43 19 28Z'+
       'M41 32H45V26Q45 21 54 19L61 22L57 27L52 24V32H58L56 37H52V48L46 52L42 48L45 45V37H40Z'+
       'M60 27L68 21Q81 20 81 28Q81 32 76 34Q84 36 81 42Q80 48 66 49L60 45L63 42V29Z',red)+
  path('M69 26Q80 27 69 33ZM69 37Q81 39 69 44Z',white)+
  text(50,59,'1893',10.8,red,30)+
  path('M23 62H77Q75 80 50 90Q25 80 23 62Z','#ffd33c',black,2)+
  [0,1,2].map(i=>group('translate(50 '+(68+i*7.3)+') scale('+(1-i*.22)+' 1)',
    path('M-21 -4Q-15 -1 -10 -1L-13 -5Q-9 -4 -7 -1H-2L-4 -5Q0 -4 1 -1L7 -1L6 -5Q10 -4 11 -1L21 -2Q13 2 -1 2Q-15 2 -21 -4Z',black))).join('')

const aek=path('M12 9Q50 0 88 9V59Q85 82 50 96Q15 82 12 59Z','#ffd126',black,3.6)+
  path('M13 10Q50 1 87 10V30Q50 25 13 30Z',white,black,2.6)+
  text(50,24,'A.E.K.',21,black,56)+
  mirror(
    path('M49 54Q32 48 19 34Q16 44 27 50L18 46Q17 53 29 57L20 55Q19 62 33 63L23 64Q26 70 39 66L34 74L48 66Z',black)+
    path('M50 68C36 61 46 44 33 45L38 47L31 46L28 43L25 44L28 40L33 40Q42 35 45 43L51 52Z',black)+
    path('M32 38L30 32L35 34L38 30L40 34L44 32L42 38Z',black)+
    path('M34 41L40 41L37 43Z','#ffd126')+
    stroke('M44 64L35 71L31 69',black,3.2)+stroke('M27 46L38 54M30 54L38 58M32 60L38 61M45 49L48 53M45 55L48 59','#ffc933',1.5)
  )+
  path('M50 59L61 74L55 73L50 78L45 73L39 74Z',black)+
  stroke('M26 60L34 76M27 72L35 67',black,2.4)+
  circle(70,70,4.3,black)+stroke('M70 60V67M67 63H73',black,2)+text(50,87,'F.C.',10,black,21)

const lask=path('M13 6H87V60Q87 86 50 95Q13 86 13 60Z',white,black,3.5)+
  path('M19 12H25V34H33V40H19ZM35 40L39 12H47L51 40H45L44 34H41L40 40ZM53 15L56 12H66V18H59V23L67 29V37L64 40H53V34H61V31L53 26ZM69 12H74V22L78 12H84L78 25L84 40H78L74 30V40H69Z',black)+
  path('M41 29L42.8 18L44 29Z',white)+
  mirror(path('M13 45H26V82Q13 73 13 59ZM35 45H45V93L35 89Z',black))

const blue='#103c79'
const como=path('M42 5H58V15H82V34H94V50H82V70L58 84V95H42V84L18 70V50H6V34H18V15H42Z',blue,ink,3)+
  path('M22 19H78V68L50 84L22 68Z',white)+
  path('M25 22H75V66L50 80L25 66Z',blue)+
  text(50,32,'1907',11,white,30)+text(50,49,'COMO',18,white,50)+
  stroke('M26 55Q32 59 38 55T50 55T62 55T74 55M26 61Q32 65 38 61T50 61T62 61T74 61M30 68Q35 70 40 67T50 67T60 67T70 67M42 74Q47 71 52 74L57 73',white,2.6)

const lens=path('M10 14L50 5L90 14V58Q90 78 50 95Q10 78 10 58Z',white,black,2.9)+
  text(50,16,'1906',10,ink,25)+text(50,26,'RACING CLUB DE LENS',8.5,black,70)+
  path('M14 30H86V59Q84 76 50 90Q16 76 14 59Z','#ffd834',black,1.8)+
  path('M15 31H57L40 84Q16 72 15 59Z','#d62133')+
  text(32,46,'R',18,white,16)+text(32,62,'C',18,white,16)+text(33,77,'L',18,white,13)+
  path('M49 67V50H54V45H59V39H63V43H67V39H71V46H76V50H80V67Z',white,black,1.7)+
  path('M55 73H73L70 68V56L73 54H55L58 56V68Z',black)+
  stroke('M59 55V51Q64 43 69 51V55',black,2.6)+
  rect(60,56,8,12,'#fff3b9',1)+path('M64 57Q72 67 64 67Q58 66 64 57Z','#e23f24')+
  mirrorFleurs()
function mirrorFleurs(){
  return [54,77].map(x=>group('translate('+x+' 37)',
    path('M0 6L-1 2Q-7-3-2-2Q-2-5 0-7Q2-5 2-2Q7-3 1 2Z',white,'#a8751a',.9))).join('')
}

const oak='#ffd86f'
const viking=path('M5 14H95L78 50L95 86H5Z','#771c35','#60232b',3.8)+
  stroke('M7 16H92L75 50L92 84H7Z',oak,2.5)+
  text(46,32,'VIKING FK',15,oak,64)+text(45,79,'STAVANGER',12,oak,65)+
  text(19,57,'18',13,oak,14)+text(64,57,'99',13,oak,14)+
  path('M28 66L33 58V47L50 48L51 59L56 66L46 64L42 67L36 64Z',oak)+
  path('M42 49Q41 38 32 39Q31 35 26 38Q23 44 33 43L39 47Q30 42 28 47Q31 51 40 49H45Q46 43 53 43Q58 39 54 36Q51 32 47 40L43 45Q46 35 41 35Q36 36 42 45Z',oak)+
  stroke('M36 50Q39 57 35 62M40 51L41 60M46 50Q45 57 48 62','#771c35',1.7)

const pink='#ff91b2'
const sabah=path('M12 11Q50 1 88 11V53Q88 78 50 95Q12 78 12 53Z',black,black,4)+
  stroke('M14 13Q50 3 86 13V53Q86 77 50 93Q14 77 14 53Z',pink,3.1)+
  Array.from({length:9},(_,j)=>group('rotate('+((j-4)*19)+' 50 36)',path('M49.8 35L47.7 13Q50 12 52.3 13L50.2 35Z',pink))).join('')+
  rect(8,31,84,24,black,2,black,4)+rect(8,31,84,24,black,2,pink,2.6)+text(50,51,'SABAH',21,pink,72)+
  mirror(path('M50 78L43 74Q33 74 27 58L43 62L50 67Z',pink)+
    path('M33 63L48 68Q39 77 33 63Z',black)+
    path('M41 65L44 66L42 69Z',pink))+
  path('M47 71L50 68L53 71L50 76Z',black)+text(50,85,'2017',9.6,pink,22)

export const shields4=[slavia,slovan,stuttgart,aek,lask,como,lens,viking,sabah]
