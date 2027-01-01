// Small illustrated objects, shared between the inventory and the inspection glass.
import { ITEMS } from '../game/bag.js';
import { GOODS } from '../game/shop.js';
const cache = new Map();
const hues = {
  green:['#ceff83','#42cf82','#075852'], red:['#ffd595','#ff475a','#81113e'],
  blue:['#c1ffff','#38bbff','#343096'], violet:['#ffe2ff','#b676ff','#481567'],
  honey:['#fff8aa','#ffa133','#91311d'], ink:['#91a7d3','#445481','#15132f']
};
const colours = {
  coal:'ink', quill:'ink', hat:'honey', acorn:'honey', wick:'honey', flag:'red', bill:'violet',
  heart:'red', blade:'red', star:'blue', eye:'honey', potion:'red', thorn:'red', boot:'honey',
  hammer:'ink', shell:'violet', ruby:'red', chime:'honey', ring:'blue', watch:'blue', plume:'blue',
  mushroom:'violet', book:'red', mail:'ink', draught:'red', frost:'blue', dagger:'violet', lantern:'honey',
  bone:'red', wings:'honey', sun:'honey', grimoire:'violet', lily:'honey', crown:'red', reaper:'red',
  nova:'honey', aegis:'blue', spoon:'blue', card:'blue', stub:'honey', soap:'blue', axe:'green', knot:'honey', nozzle:'blue', keys:'red', tidebell:'honey',
  cordial:'honey', dock:'green', posy:'red', flask:'blue', hook:'honey'
};
export function relic(id) {
  if (cache.has(id)) return cache.get(id);
  const {art,tier} = ITEMS[id] || GOODS[id], [light,mid,dark] = hues[colours[id] || 'green'];
  const gold='url(#g)', silver='url(#s)', paint='url(#p)', wood='url(#w)', ivory='#fff2c7', shade='#21162b';
  const path=(d,f=gold,s=shade,w=2)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
  const line=(d,c=ivory,w=2)=>path(d,'none',c,w);
  const dot=(x,y,r,f=gold,s=shade)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="2"/>`;
  const group=(transform,body)=>`<g transform="${transform}">${body}</g>`;
  const tilt=(angle,body)=>group('rotate('+angle+' 50 50)',body);
  const star=(x,y,r,c=ivory)=>group(`translate(${x} ${y}) scale(${r/10})`,path('M0 -11L2 -2 10 0 2 2 0 11 -2 2 -10 0 -2 -2Z',c,'none'));
  const cut=(x,y,r)=>group(`translate(${x} ${y}) scale(${r/16})`, path('M-16 -5L-8 -15H8L16 -5 0 16Z',paint)+path('M-16 -5H16L0 16Z',dark,'none')+path('M-8 -5L0 -15 8 -5 0 16Z',mid,'none')+path('M-16 -5L-8 -15H1L-7 -5Z',light,'none')+line('M-15 -5H15M-8 -5L0 14',ivory,1.4));
  const gem=(x,y,r)=>dot(x,y,r+3)+dot(x,y,r,paint)+dot(x-r*.3,y-r*.4,r*.27,'white','none');
  const handle=path('M45 34H55L57 89H43Z',wood)+line('M44 64L56 59M44 72L56 67M44 80L56 75','#fdb761',3)+path('M42 85H58V93H42Z');
  const shaft=path('M44 34H56L54 92 50 96 46 92Z',wood)+line('M48 43V87','#ffcf81',2);
  const blade=tier>=2?paint:silver;
  let b='';
  switch(art) {
    case 'sword': b=tilt(40,handle+path('M50 -4L61 17V54L50 64 39 54V17Z',blade)+path('M50 2V58L41 52V18Z','#fff9e0','none')+line('M50 6V52','#6889ab')+path('M24 47L42 51H58L76 47 70 59 50 63 30 59Z')+gem(50,57,6)+star(40,18,8));break;
    case 'nozzle': b=tilt(-38,path('M38 62H62V88Q50 95 38 88Z')+path('M35 56H65V65H35ZM36 72H64V77H36ZM36 82H64V87H36Z',gold)+path('M40 56L44 26H56L60 56Z')+path('M41 18H59V28H41Z')+line('M46 32L43 53',ivory,4)+path('M44 10H56L54 18H46Z',dark))+path('M64 30Q74 12 92 8 90 24 72 34Z',paint)+line('M68 28Q76 18 87 13',ivory,3)+group('translate(84 44)',path('M0 -9Q9 3 0 8 -9 3 0 -9Z',paint))+star(24,24,6);break;
    case 'keyring': b=`<circle cx="46" cy="30" r="21" fill="none" stroke="${shade}" stroke-width="11"/><circle cx="46" cy="30" r="21" fill="none" stroke="${mid}" stroke-width="6"/>`+group('translate(28 46) rotate(24)',path('M-4 10H4V46H15V39H9V33H15V27H4V10ZM0 -8A10 10 0 1 0 0.1 -8ZM0 -2A4 4 0 1 1 -0.1 -2Z',wood))+group('translate(66 46) rotate(-26)',path('M-4 10H4V40H14V33H8V27H14V21H4V10ZM0 -8A10 10 0 1 0 0.1 -8ZM0 -2A4 4 0 1 1 -0.1 -2Z',paint))+group('translate(47 51)',path('M-5 11H5V42H17V34H10V28H17V21H5V11ZM0 -10A12 12 0 1 0 0.1 -10ZM0 -3A5 5 0 1 1 -0.1 -3Z',gold))+star(80,16,7);break;
    case 'knot': b=path('M8 56Q12 38 30 34L25 16 43 27Q60 18 78 30L94 24 86 44Q96 66 78 78Q54 92 28 80 10 74 8 56Z',wood)+line('M16 54Q24 38 46 36T82 52M18 64Q34 80 58 78T84 60M27 24L36 34','#fdb761',2)+`<ellipse cx="51" cy="57" rx="25" ry="18" fill="${dark}" stroke="${shade}" stroke-width="2"/>`+path('M30 57Q40 44 52 47 66 43 73 57 64 72 50 70 38 72 30 57Z',paint)+path('M41 57Q49 50 61 57 52 65 41 57Z',light,'none')+line('M50 47L46 40M66 50L74 44M34 63L27 69',mid,3)+star(77,22,8);break;
    case 'heart': b=path('M50 87L13 51 10 31 23 17 40 18 50 28 60 18 77 17 90 31 87 51Z')+path('M50 80L18 48 16 33 26 22 39 24 50 35 61 24 74 22 84 33 82 48Z',paint)+path('M50 78L32 46 49 37 69 46Z',mid,'none')+path('M19 47L32 46 50 78ZM69 46L82 46 50 78Z',dark,'none')+line('M21 35L28 27 36 28','white',4)+star(73,28,9);break;
    case 'wand': b=tilt(37,shaft+path('M50 1L59 20 80 24 65 39 69 59 50 50 31 59 35 39 20 24 41 20Z')+path('M50 12L56 25 70 27 59 37 62 49 50 43 38 49 41 37 30 27 44 25Z',paint)+star(50,32,13)+line('M44 60H56M44 66H56','#ffd378',4))+star(34,22,8)+star(80,67,6);break;
    case 'vial': b=tilt(id==='draught'?24:-16,path('M39 8H61L58 25H42Z',wood)+path('M38 19H62V29H59V36C94 51 85 91 50 91S6 51 41 36V29H38Z',silver)+path('M25 56Q33 48 50 55T76 53C89 95 10 95 25 56Z',paint)+line('M24 56Q34 50 50 55T76 53',light,3)+line('M31 50Q36 43 43 42M28 61L30 69','white',4)+path('M37 27H63V34H37Z')+gem(54,33,5)+dot(60,69,4,light,'none')+dot(50,61,2,light,'none')+star(71,45,8));break;
    case 'shield': b=tilt(-12,path('M50 6Q65 17 88 18Q90 70 50 94Q10 70 12 18Q32 17 50 6Z')+path('M50 15Q63 24 79 25Q78 65 50 83Q22 65 21 25Q37 24 50 15Z',paint)+path('M50 17V81Q76 63 77 27Z',dark,'none')+path('M50 22L56 40 73 44 56 51 50 72 44 51 27 44 44 40Z')+gem(50,45,7)+dot(19,24,3)+dot(81,24,3)+star(24,18,7));break;
    case 'stone': case 'gem': b=tilt(-12,cut(50,51,40)+star(32,24,11)+star(82,44,5));break;
    case 'feather': case 'leaf': b=path('M19 79Q4 36 41 22L38 34 50 18 87 7 83 40 67 51 81 47Q68 81 19 79Z',paint)+path('M22 76L84 12 67 47 54 55 69 52Q51 75 22 76Z',dark,'none')+line('M12 91Q30 60 76 22M37 58L34 42M49 46L66 42M28 69L52 65',gold,4)+star(62,20,7);break;
    case 'ring': b=tilt(28,`<ellipse cx="50" cy="57" rx="26" ry="31" fill="none" stroke="${gold}" stroke-width="12"/>`+path('M18 37L29 13H71L82 37 56 48H44Z')+cut(50,28,21)+star(37,14,10));break;
    case 'hammer': case 'axe': b=tilt(35,handle+(art==='hammer'?path('M9 24L17 10H83L91 24V43L81 51H19L9 43Z',blade)+path('M11 24L19 12H81L89 24Z',ivory)+path('M34 10H66V51H34Z'):path('M17 19Q50 30 77 3Q101 28 78 62Q57 40 17 44Z',blade)+path('M77 3Q89 30 69 54L78 63Q102 29 77 3Z',ivory)+path('M39 13H60V50H39Z'))+gem(50,31,9)+star(75,16,8));break;
    case 'book': case 'card': case 'ticket': case 'music': b=tilt(-16,path('M20 15H75L82 21V85L27 91 18 84Z',wood)+path('M23 69H82V84H25Q17 80 23 69Z',ivory)+line('M28 78H78','#b87950')+path('M18 15L77 10V72L18 77Z',art==='book'?paint:ivory)+line('M26 16V73',gold,5)+line('M34 22L70 18M34 66L70 62',gold,3)+(art==='book'?gem(51,41,12)+star(51,41,9):art==='music'?line('M46 54V34L65 30V49',shade,5)+dot(41,54,6,shade)+dot(60,49,6,shade):art==='card'?dot(56,36,9,'#ff9d37')+path('M33 58L43 42 51 48 61 40 73 55Z',paint):path('M51 26L56 36 68 37 60 45 63 56 51 51 40 57 42 46 34 39 46 37Z')));break;
    case 'eye': b=path('M5 50Q50 -9 95 50Q50 109 5 50Z')+path('M14 50Q50 8 86 50Q50 92 14 50Z',ivory)+dot(50,50,21,paint)+path('M50 31Q61 50 50 69Q39 50 50 31',shade)+star(40,39,8);break;
    case 'tidebell': b=tilt(15,dot(50,16,10)+dot(50,16,4,dark)+dot(50,78,10)+path('M15 72Q26 63 27 43Q28 21 50 20Q72 21 73 43Q74 63 85 72L85 79H15Z')+path('M24 60H76L79 67H21Z',dark)+line('M36 45Q37 31 46 30',ivory,4)+star(54,46,11));break;
    case 'watch': b=tilt(16,dot(50,13,10)+dot(50,13,5,shade)+path('M42 17H58V28H42Z')+dot(50,56,36)+dot(50,56,28,dark)+Array.from({length:12},(_,i)=>group('rotate('+i*30+' 50 56)',line('M50 32V35',ivory,3))).join('')+line('M35 48L50 56 61 39',ivory,4)+dot(50,56,4)+star(25,32,8));break;
    case 'crown': b=tilt(-9,path('M10 25L34 43 50 12 66 43 90 25 80 75Q50 88 20 75Z')+path('M18 62Q50 72 82 62L80 73Q50 84 20 73Z',paint)+dot(10,25,5)+dot(90,25,5)+dot(50,12,5)+gem(50,55,11)+star(51,12,10));break;
    case 'rose': case 'clover': b=line('M28 90Q40 54 58 31','#66ad49',6)+path('M39 71Q13 74 10 47Q38 45 39 71M40 68Q55 46 81 62Q68 81 40 68','#72bd67')+group('translate(54 37)',[0,90,180,270].map(a=>group('rotate('+a+')',path('M0 4C-38 -16 -11 -41 0 -25C14 -42 33 -14 0 4Z',paint))).join('')+dot(0,0,10)+star(-4,-4,6));break;
    case 'cap': b=path('M38 40H63L70 80Q52 99 29 80Z',ivory)+path('M10 52C10 1 86 -13 91 52Q57 70 10 52Z',paint)+dot(34,33,9,ivory)+dot(58,22,6,ivory)+dot(70,43,8,ivory);break;
    case 'tooth': b=tilt(23,path('M24 18Q44 3 77 18Q89 65 23 90Q51 55 24 18Z',silver)+path('M25 30L79 26 78 40 32 45Z')+gem(53,35,7)+line('M65 47Q57 66 42 73','white',3));break;
    case 'acorn': case 'pear': b=tilt(23,line('M50 33Q44 16 55 6',wood,6)+path('M50 19Q66 -3 86 10Q69 31 50 19Z','#66c260')+(art==='pear'?path('M37 31Q52 11 64 32C71 54 94 63 73 84Q48 99 25 82C8 63 31 52 37 31Z',paint):path('M19 40H81Q78 76 50 92Q22 80 19 40Z',gold)+path('M13 47Q20 6 72 24L86 45Q54 57 13 47Z',wood)+line('M22 36L36 48 56 27 74 47M37 27L56 48 72 34','#e6b26b'))+line('M32 55L36 66',ivory,4));break;
    case 'soap': b=tilt(-20,path('M12 44Q12 33 26 33H76Q87 33 87 44V71Q87 83 75 83H23Q12 83 12 71Z',paint)+path('M12 50Q12 40 24 40H76Q94 45 82 65H20Q12 61 12 50Z',silver)+dot(42,25,9,silver)+dot(67,17,6,silver)+star(27,48,10));break;
    case 'spoon': b=tilt(36,path('M43 93L47 46C17 40 30 4 50 4S83 40 53 46L57 93Z',silver)+path('M38 28Q42 6 54 13Q64 17 61 32Z',dark,'none')+gem(50,87,4));break;
    case 'flag': b=tilt(-17,line('M25 9V92',gold,6)+path('M26 14C46 1 73 35 91 18L75 41 86 63C70 76 46 42 26 54Z',paint)+star(51,34,13)+dot(25,10,6));break;
    case 'boot': b=tilt(12,path('M17 11H59L54 56Q91 59 90 80H18L24 51Z',wood)+path('M14 10H64V25H14ZM16 77H91V86H16Z')+line('M40 35L58 39M39 44L57 48M38 53L55 57',ivory,3)+gem(31,58,6));break;
    case 'helm': b=tilt(-13,path('M15 64Q16 13 50 15Q84 15 85 64Z')+path('M40 15H60L57 57H43ZM7 61H93V74H7Z')+line('M31 30Q22 41 22 52',ivory,4)+star(66,28,7));break;
    case 'wool': b=dot(50,51,34,silver)+line('M27 31Q65 33 74 72M32 25Q72 30 80 61M19 43Q37 71 65 77M18 53Q30 74 51 81M21 64Q36 47 52 42M29 72Q44 51 60 51M55 80Q69 93 89 78','#526993',4)+line('M23 42Q47 30 65 64',ivory,4);break;
    case 'shell': b=path('M34 80C26 72 -6 45 18 34Q21 13 40 20Q51 4 64 21Q83 14 83 34Q106 49 66 80Z',paint)+line('M19 34L45 76 40 20M81 34L56 76 64 21',ivory,3)+gem(50,74,11);break;
    case 'bell': b=tilt(20,dot(50,15,9)+dot(50,76,11)+path('M13 72C33 61 13 20 50 20S67 60 87 72Q50 84 13 72Z')+path('M18 64H82L88 73H12Z')+line('M42 30Q33 38 34 52',ivory,5)+gem(51,57,6));break;
    case 'lamp': b=dot(50,19,13)+dot(50,19,7,shade)+path('M20 32H80L70 81H30Z',paint)+line('M27 32L37 80M73 32L63 80',wood,5)+path('M15 34L38 17H62L85 34ZM28 79H72L81 89H19Z')+star(50,57,19);break;
    case 'candle': b=path('M33 38H66V85H33Z',silver)+path('M30 50V36H70V59Q65 71 59 59V49Q55 38 44 51Z',ivory)+path('M49 36Q28 23 54 3Q52 14 62 20Q67 31 49 36Z',paint)+path('M20 81H80L73 93H27Z')+star(50,26,8);break;
    case 'cordial': b=tilt(8,path('M42 8H58V22H42Z',wood)+path('M41 20H59V34Q78 40 78 58V86Q78 94 70 94H30Q22 94 22 86V58Q22 40 41 34Z',silver)+path('M27 58Q38 52 50 58T73 57V84Q73 89 68 89H32Q27 89 27 84Z',paint)+path('M30 62H70V80H30Z',ivory)+group('translate(50 71)',[0,72,144,216,288].map(a=>group('rotate('+a+')',dot(0,-4.4,2.6,'#fff'))).join('')+dot(0,0,2.2))+line('M46 24V34M28 52Q31 43 40 40','white',3));break;
    case 'dock': b=group('rotate(-30 50 60)',path('M50 92Q22 66 32 24Q39 6 50 4Q61 6 68 24Q78 66 50 92Z',paint)+line('M50 96V14M50 70L36 56M50 54L35 38M50 38L40 26M50 70L64 56M50 54L65 38M50 38L60 26',ivory,2.4))+group('rotate(24 50 70) translate(16 12) scale(.72)',path('M50 92Q22 66 32 24Q39 6 50 4Q61 6 68 24Q78 66 50 92Z',mid)+line('M50 96V14M50 70L36 56M50 54L35 38M50 70L64 56M50 54L65 38',light,2.4));break;
    case 'posy': b=line('M50 90L30 44M50 90V40M50 90L70 44M46 90L40 40M54 90L61 40','#57a552',4)+path('M22 50Q50 66 78 50L62 95H38Z',ivory)+path('M50 58Q64 58 78 50L62 95H50Z','#d9c79a','none')+line('M36 74Q50 82 64 74',mid,5)+[[29,33,13],[71,33,13],[50,22,15],[42,44,12],[61,45,12]].map(([x,y,r])=>dot(x,y,r,paint)+line(`M${x-r*.5} ${y}Q${x} ${y-r*.8} ${x+r*.5} ${y}Q${x} ${y+r*.7} ${x-r*.15} ${y}`,light,2.2)).join('')+path('M15 48Q8 40 14 32Q24 36 24 47Z','#67bd5e')+path('M85 48Q92 40 86 32Q76 36 76 47Z','#67bd5e');break;
    case 'flask': b=tilt(-10,path('M36 6H64V24H36Z',silver)+path('M32 22H68V32H32Z',gold)+path('M30 31H70V88Q70 95 62 95H38Q30 95 30 88Z',paint)+path('M30 44H70V52H30ZM30 74H70V82H30Z',ivory)+line('M37 34V90',light,4)+line('M42 10V20','white',3)+path('M70 42Q88 44 86 60Q84 74 70 72V64Q77 64 78 58Q78 51 70 50Z',gold))+star(24,24,8);break;
    case 'hook': b=path('M26 8H74V30Q74 40 50 44Q26 40 26 30Z',wood)+dot(36,18,3.4)+dot(64,18,3.4)+path('M44 26H56V58Q58 74 70 70Q78 66 76 52L86 50Q92 74 74 82Q46 90 44 62Z')+line('M48 30V62Q50 76 62 79',ivory,3)+dot(81,48,6)+star(24,64,9)+star(20,88,5);break;
    default: throw Error(art);
  }
  const gradient=(name,c)=>`<linearGradient id="${name}" x2=".7" y2="1">${c.map((v,i)=>`<stop offset="${i/(c.length-1)}" stop-color="${v}"/>`).join('')}</linearGradient>`;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" stroke-linecap="round" stroke-linejoin="round"><defs>${gradient('g',['#fff9b1','#ffb53c','#ffec8a','#b65d16','#fee898'])+gradient('s',['#fff','#bbecff','#738aad','#e3fcff'])+gradient('p',[light,mid,dark])+gradient('w',['#feb866','#a54927','#49202c'])}</defs>${b}${tier>1?star(84,19,5)+star(15,72,4):''}</svg>`;
  const src='data:image/svg+xml,'+encodeURIComponent(svg);
  cache.set(id,src); return src;
}

// Data-URL SVGs are parsed on the main thread. Let the layout and controls
// paint first, then spread first-time decodes over the book's opening motion.
export function thumbnail(id) {
  const source=cache.get(id);
  return `<img alt="" draggable="false" decoding="async" ${source ? `src="${source}"` : `data-art="${id}"`}>`;
}
export function illustrate(root) {
  const images=root.querySelectorAll('img[data-art]');
  if (!images.length) return;
  let i=0;
  function batch() {
    if (root.hidden || !images[i].isConnected) return;
    const end=Math.min(i+2, images.length);
    for (;i<end;i++) images[i].src=relic(images[i].dataset.art);
    if (i<images.length) requestAnimationFrame(batch);
  }
  requestAnimationFrame(batch);
}
