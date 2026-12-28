// Nine small enamel crests. The letters are placed individually so no arc,
// mask or clip-path needs a page-global SVG identifier.
import {path, circle, text, stroke, star, crown, mirror, group, ink, gold, white} from './enamel.js'

// Preserve the width of condensed lettering, including in renderers that
// ignore textLength on their own.
function fit(x, y, word, size, color, width, ratio) {
  return group('translate(' + x + ' ' + y + ') scale(' + ratio + ' 1)',
    text(0, 0, word, size, color, width / ratio))
}

function rim(name, span, size, color, bottom = false) {
  return Array.from(name, (ch, i) => {
    if (ch === ' ') return ''
    const a = (i / (name.length - 1) - .5) * span * (bottom ? -1 : 1)
    return group('rotate(' + a + ' 50 50)', text(50, bottom ? 92 : 15.7, ch, size, color))
  }).join('')
}

const charcoal = '#181921', brass = '#e6c078'
const feyenoord =
  circle(50,50,45, charcoal,ink,3.6) +
  circle(50,50,44.3,'none',brass,2.1) +
  rim('FEYENOORD',130,10.4,brass) + rim('ROTTERDAM',130,10.4,brass,true) +
  mirror(circle(11.5,50,2.5,brass)) +
  circle(50,50,31,white) +
  path('M50 19A31 31 0 0 0 50 81Z','#ef302e') +
  circle(50,50,31,'none',brass,2.8) +
  path('M35 29H67L69 41H64Q62 35 56 35H49V46H54Q58 46 58 42H63V56H58Q58 52 54 52H49V65Q49 68 55 68V72H34V68Q39 68 39 65V36Q39 33 35 33Z',brass,charcoal,2.4)

const scarlet = '#e11c3d', midnight = '#102746'
const lille =
  path('M28 6H72L94 43L78 79L50 95L22 79L6 43Z',white,midnight,4) +
  path('M30 10H70L89 43L75 76L50 90L25 76L11 43Z',scarlet) +
  path('M12 43L30 10H53L30 60L20 61Z','#b10b2e') +
  path('M20 64L30 36L27 18L42 26L47 15L55 28L67 33L72 41L83 44L78 57L71 61L56 59L46 70Z',white,midnight,3) +
  path('M22 60L33 38L31 25L42 33L37 40L44 38L33 52L39 52L32 62Z',midnight) +
  path('M46 35L66 35L71 44L60 41L55 50L47 50L51 43Z','#b9d6e9') +
  path('M74 43L83 44L80 51L74 49Z',midnight) +
  path('M47 33L65 38L59 42L54 41Z',midnight) +
  path('M54 53L74 51L77 55L70 56L64 54Z',midnight) +
  path('M51 45L45 53L37 56L44 47Z',midnight) +
  path('M17 61H83L74 79L50 93L26 79Z',midnight) +
  fit(50,76,'LOSC',16.4,white,46,.95) +
  path('M50 78Q47 80 49 84Q46 79 44 82Q44 85 48 85L50 88L52 85Q56 85 56 82Q54 79 51 84Q53 80 50 78Z',scarlet)

const yellow = '#ffdc16'
const glimt =
  circle(50,50,45,charcoal,ink,3.2) +
  circle(50,50,43.6,'none',yellow,1.8) +
  path('M82 29A38.5 38.5 0 1 0 88 56H39V69H65A26 26 0 1 1 70 32Z',yellow) +
  stroke('M30 34Q46 26 65 31M34 30Q49 22 67 29M37 32Q24 45 32 68M26 57Q30 60 36 56M38 68Q45 73 53 77M54 24L49 29',yellow,1.55) +
  stroke('M30 38L34 41M28 42L32 45M27 46L31 49',yellow,1.5) +
  fit(61.3,53,'LIMT',24.8,yellow,50,.76) +
  fit(61.5,66.3,'BODØ 1916',10.3,charcoal,45,.7)

const blue = '#087fd4'
const napoli =
  circle(50,50,45,blue,'#064386',3.5) +
  circle(50,50,42.8,'none',white,2) +
  circle(50,50,36.8,'#0567bc',white,2.4) +
  path('M20 43Q29 14 59 20Q37 20 20 43Z','#40aff0') +
  path('M25 27H43L63 56V36Q63 31 56 31V27H75V31Q69 31 69 36V74H63L38 36V63Q38 69 46 69V73H25V69Q32 69 32 63V36Q32 31 25 31Z',white,'#024d96',1.5)

const bullRed = '#f42346'
const bull =
  stroke('M16 33Q5 34 8 24L5 21',bullRed,2.9) +
  path('M5 23L4 14L10 21Z',bullRed) +
  path('M11 46L17 37L14 32Q17 23 27 29Q32 23 39 27L41 35L46 40L41 48L34 46L30 40L27 46L33 52L30 55L21 47L23 39L19 42L13 52L6 54L5 50Z',bullRed,'#b50e36',1.4) +
  path('M38 36Q47 36 46 27Q43 32 37 31Z',gold,'#c00f35',1.3) +
  path('M30 32L24 32L29 37L33 36Z','#ffc1bb') +
  path('M32 36L38 38L36 40Z',white) + stroke('M18 31Q21 29 25 32','#ff92a1',1.8)
const leipzig =
  path('M15 11Q50 4 85 11L89 53Q86 76 50 94Q14 76 11 53Z',white,midnight,3.6) +
  path('M19 15Q50 9 81 15L79 20Q50 15 21 20Z','#becfe2') +
  path('M12 56H88L82 66L18 66Z','#cfdaea') +
  mirror(bull) +
  circle(50,49,13,white,ink,2.3) +
  path('M50 43L56 47L54 54H46L44 47ZM45 37L55 37L50 40ZM38 43L42 45L39 51ZM62 43L58 45L61 51ZM40 56L45 56L45 61ZM60 56L55 56L55 61Z',ink) +
  stroke('M50 39V44M41 45L45 48M59 45L55 48M44 57L47 53M56 57L53 53',ink,1.45) +
  fit(50,73,'RB LEIPZIG',12.8,midnight,55,.69) +
  stroke('M37 78H63',bullRed,2.6)

const naval = '#063058', lemon = '#ffde22'
const villarreal =
  circle(50,60,35,naval,ink,3) +
  circle(50,60,32,'none',lemon,1.7) +
  path('M50 24L93 60L50 96L7 60Z',lemon,naval,3.2) +
  mirror(path('M25 48L31 43V77L25 72ZM39 36L45 31V89L39 84Z','#ef2437')) +
  path('M32 42H42L50 70L58 42H68L55 81H45Z',naval,lemon,1.6) +
  path('M34 54C18 47 18 73 35 65', 'none',lemon,8) +
  stroke('M34 54C18 47 18 73 35 65',naval,5) +
  stroke('M67 68V53H77M67 60H74',lemon,8) +
  stroke('M67 68V53H77M67 60H74',naval,5) +
  crown(50,18,1.03)

const fener =
  circle(50,50,45,white,ink,3.4) +
  rim('FENERBAHÇE SPOR KULÜBÜ',259,9.8,midnight) +
  rim('1907',40,11.1,midnight,true) +
  mirror(star(29,82,4,midnight)) +
  circle(50,50,31,'#ef2334',ink,2) +
  path('M26 34H74V55Q73 69 50 78Q27 69 26 55Z',lemon,midnight,1.9) +
  mirror(path('M27 34H36V70Q27 63 27 54ZM44 34H51V77L44 74Z',midnight)) +
  path('M48 67L48 62Q34 65 36 57L30 51L36 49Q31 40 41 42L40 36L46 37Q50 22 54 37L60 36L59 42Q69 40 64 49L70 51L64 57Q66 65 52 62L52 68Z','#43b966',midnight,2) +
  path('M50 31L54 38L60 37L58 44L64 44L61 50L67 52L60 57Q62 62 50 61Z','#169c57') +
  stroke('M50 35V66M44 40L50 47L56 40M37 46L50 55L63 46M38 54L50 60L62 54','#075f48',2.1)

const coal = '#202125', orange = '#ff7123'
const shakhtar =
  path('M50 5Q68 20 89 22L85 60Q80 81 50 95Q20 81 15 60L11 22Q32 20 50 5Z',white,coal,3.6) +
  path('M15 26Q36 21 50 10Q64 21 85 26L82 44H18Z',orange) +
  path('M29 44Q23 35 31 28Q31 35 38 35Q37 25 51 16Q48 26 59 28L68 24L65 33L73 34L68 44Z',white) +
  path('M34 44Q30 37 37 31L42 35Q41 28 49 24Q49 30 59 30Q69 31 67 44Z',orange) +
  path('M39 44Q40 35 50 30Q51 34 57 35L64 34L58 40L61 44Z',white) +
  path('M46 44L52 37L58 44Z',orange) +
  path('M15 43H85L82 61H18Z',coal) +
  fit(50,57,'ШАХТАР',15,white,62,.85) +
  path('M20 62H80Q74 77 50 90Q26 77 20 62Z',orange) +
  fit(50,72,'1936',11.5,coal,28,.9) +
  mirror(stroke('M43 77L56 85',coal,3)+path('M38 79L42 73L47 75L43 81Z',coal))

const claret = '#a80a33', amber = '#ffb518'
const gala =
  [0,1,2,3,4].map(i=>star(18+16*i,9+2.9*(i-2)**2,6.7,gold,'#9d5c0b',1.1)).join('') +
  '<ellipse cx="50" cy="57" rx="32" ry="39" fill="'+white+'" stroke="'+ink+'" stroke-width="2.8"/>' +
  stroke('M66 41C52 29 25 35 26 58C26 70 35 79 47 79Q72 79 74 57H55',claret,9.5) +
  stroke('M65 37C63 21 36 22 36 39C36 56 64 54 64 72C64 90 37 92 34 74',white,11.3) +
  stroke('M65 37C63 21 36 22 36 39C36 56 64 54 64 72C64 90 37 92 34 74',amber,9.3) +
  stroke('M47 79Q72 79 74 57',claret,9.5) +
  fit(54.6,49.8,'1905',9.6,ink,21.7,.82)

export const shields3 = [
  feyenoord, lille, glimt, napoli, leipzig, villarreal, fener, shakhtar, gala
]
