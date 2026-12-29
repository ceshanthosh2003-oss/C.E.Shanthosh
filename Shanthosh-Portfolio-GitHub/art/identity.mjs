// Vector masters. Coordinates are in 100-unit cap heights with optical overshoot.
import fs from 'node:fs'
import sharp from 'sharp'
const glyphs = {
  C: [52,'M52 39H32V21Q32 15 26 15T20 21V79Q20 85 26 85T32 79V60H52V77Q52 101 26 101T0 77V23Q0 -1 26 -1T52 23Z'],
  E: [44,'M0 0H44L40 18H20V40H40V58H20V82H44L40 100H0Z'],
  '.': [18,'M2 81H20L17 100H-1Z'],
  S: [51,'M51 33H31V20Q31 15 25 15Q20 15 20 20V26Q20 32 26 37L41 50Q51 59 51 71V78Q51 101 25 101Q0 101 0 79V65H20V80Q20 85 26 85Q31 85 31 80V74Q31 68 26 64L10 50Q0 41 0 29V22Q0 -1 26 -1Q51 -1 51 22Z'],
  H: [52,'M0 0H20V40H32V0H52V100H32V58H20V100H0Z'],
  A: [56,'M0 100L11 0H45L56 100H36L34 82H21L19 100ZM22 65H33L28 17H27Z'],
  N: [54,'M0 0H20L36 55L35 0H54V100H34L18 45L19 100H0Z'],
  T: [48,'M2 0H50L46 18H34V100H14V18H-2Z'],
  O: [53,'M0 23Q0 -1 26.5 -1T53 23V77Q53 101 26.5 101T0 77ZM20 21V79Q20 85 26.5 85T33 79V21Q33 15 26.5 15T20 21Z']
}
const svg = (w,h,body,title) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}">${body}</svg>`
for(const [mode,ink,accent] of [['dark','#f3fbe6','#c7e9a5'],['light','#1b3b1a','#2e5d2c']]){
  let x=0, paths=''
  for(const char of 'C.E. SHANTHOSH'){
    if(char===' '){x+=16; continue}
    const [w,d]=glyphs[char]
    paths+=`\n  <path fill="${char==='.'?accent:ink}" transform="translate(${x} 1)" fill-rule="evenodd" d="${d}"/>`
    x+=w+5
  }
  fs.writeFileSync('public/name-'+mode+'.svg',svg(x-5,102,paths+'\n','C.E. SHANTHOSH'))
  // The three strokes of the E echo the shutter, shared 14° terminals.
  const ces=`<g transform="translate(8 1) skewX(-14)" fill="${ink}">
    <path d="M31 0H14C5 0 0 6 0 15S5 30 14 30H25L30 23H14C6 23 6 7 14 7H26Z"/>
    <path d="M34 0H60L55 7H29ZM32 11.5H55L50 18.5H32ZM32 23H58L53 30H27Z"/>
    <path d="M91 0H68C56 0 54 18 67 18H77C81 18 81 23 77 23H61L56 30H78C91 30 93 11 79 11H69C66 11 66 7 69 7H86Z"/>
  </g>`
  fs.writeFileSync('public/ces-'+mode+'.svg',svg(100,32,ces,'CES'))
  if(mode==='dark'){
    const icon=svg(112,112,`<rect width="112" height="112" rx="22" fill="#1b3b1a"/><g transform="translate(6 40)">${ces}</g>`,'CES')
    fs.writeFileSync('app/icon.svg',icon)
    for(const size of [180,512])await sharp(Buffer.from(icon),{density:512}).resize(size).png().toFile(size===180?'app/apple-icon.png':'public/icon-512.png')
  }
}
for(const n of ['graphite','silver'])await sharp('art/'+n+'.png').webp({quality:90}).toFile('public/'+n+'.webp')
