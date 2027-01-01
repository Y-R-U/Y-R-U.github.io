// Small, self-contained portraits for the event and shop cards. All use a 72-unit square.
const wheel=x=>`<circle cx="${x}" cy="50" r="13" fill="#091325" stroke="#6399c9" stroke-width="1.6"/>
 <circle cx="${x}" cy="50" r="7.5" fill="#1e3862" stroke="#49efff" stroke-width="2"/>
 <circle cx="${x}" cy="50" r="3" fill="#ffb124"/>`
const items={
 guard:['#f86b1d',`
  <path fill="#a7571e" stroke="#ffeaa7" stroke-width="2" d="M36 6 62 16 59 43Q54 57 36 66 18 57 13 43L10 16Z"/>
  <path fill="#ffcf4b" d="M36 7 61 17 36 28 11 17Z"/>
  <path fill="#ff922b" d="M36 13 55 21 53 41Q48 52 36 59 24 52 19 41L17 21Z"/>
  <path fill="#b92912" d="M36 13 55 21 53 41Q48 52 36 59Z"/>
  <path fill="#661f36" d="m36 19 15 6-2 15-13 14-13-14-2-15Z"/>
  <path fill="#ffd43e" d="M35 22h10l-8 11h8L28 51l5-13h-8Z"/>
  <path fill="#fffbc2" d="M35 22h8L25 38Z"/>
  <path fill="#ffffdc" d="m12 10 2 6 6 2-6 1-2 6-1-6-6-1 6-2Z"/>`],
 cannon:['#973dfe',`
  <g transform="rotate(-26 35 33)" stroke-linejoin="round">
   <path fill="#152238" stroke="#a6a7df" stroke-width="1.8" d="M4 25h18v13h-5l-5 9H6l3-11H4Z"/>
   <path fill="#526084" d="M13 17h30v23H13l-4-9Z"/>
   <path fill="#f99a1e" d="M14 20h30v14H11Z"/>
   <path fill="#ffe767" d="M14 20h30v5H13Z"/>
   <path fill="#132239" d="M20 12h12v7H20zm14 5h22v26H34Z"/>
   <path fill="#8b4cf9" d="M37 18h5v24h-5z"/>
   <path fill="#58f6ff" d="M27 13h5v4h-5z"/>
   <path fill="#302647" d="m17 28 3-1v6h-3zm6-1h3v6h-3z"/>
   <path fill="#e38117" d="M46 15H57l8 10v10l-8 10H46l-5-9V24Z"/>
   <path fill="#ffcf42" d="M45 15h12l-6 8H41Z"/>
   <ellipse fill="#231943" stroke="#ffdf68" stroke-width="3" cx="56" cy="30" rx="10" ry="14"/>
   <ellipse fill="#ad50ff" cx="56" cy="30" rx="6" ry="10"/>
   <ellipse fill="#fff" cx="57" cy="30" rx="3" ry="6"/>
  </g>
  <path fill="#d4acff" d="m56 5 3 7 7-3-6 6 7 1-11 4Z"/>`],
 beacon:['#098fb5',`
  <path fill="#ffe35d" opacity=".52" d="M39 17 70 5v24L39 21Zm-6 0L1 10v21l32-10Z"/>
  <ellipse fill="#54fcf5" cx="36" cy="57" rx="30" ry="7"/>
  <path fill="#0b868e" d="m9 56 15-8 23-1 16 10-22 5-22-1Z"/>
  <path fill="#66778a" d="M16 56 26 44l18-4 13 15-16 4Z"/>
  <path fill="#fffcdb" d="M30 23h12l5 29q-11 4-22 0Z"/>
  <path fill="#f93832" d="m29 30 14-3 1 7-16 4Zm-2 16 18-5 2 7-21 5Z"/>
  <path fill="#153252" d="M25 21h22v5H25zM29 11h14v11H29zM34 45h5v9h-5z"/>
  <path fill="#ffec65" d="M31 14h10v7H31Z"/>
  <path fill="#fa3b34" d="m36 4 11 9H25Z"/>
  <path fill="#fff9d3" d="m36 12 2 4 5 1-5 1-2 6-1-6-5-1 5-1Z"/>`],
 bike:['#6656ee',`
  ${wheel(17)}${wheel(55)}
  <path fill="none" stroke="#8999bd" stroke-width="4" d="M17 50h19l10-19 9 19"/>
  <path fill="#6636ce" d="m5 29 22 3 16-7 15 10-19 13H27L17 37H6Z"/>
  <path fill="#b585ff" d="m5 29 23 3 15-7 15 10H24Z"/>
  <path fill="#112443" d="m31 29-12-2 5-11 11-3 3 8-5 8 8 8-6 9-6-2 3-6-12-4Z"/>
  <path fill="#8451fc" d="m20 27 4-11 11-3 3 10-12 7Z"/>
  <path fill="#ad88ff" d="m28 8 7-5 10 2 5 9-10 8-11-5Z"/>
  <path fill="#13233c" d="m34 13 15-4 1 7-12 6Z"/>
  <path fill="#39faff" d="m38 13 11-3 1 4-10 3ZM49 33h7l2 3h-8Z"/>
  <path fill="none" stroke="#2d255f" stroke-width="5" d="M33 22l5 7 10-2"/>
  <path fill="#fff" d="M17 31h4v4h4v4h-4v4h-4v-4h-4v-4h4Z"/>`],
 harpoon:['#00b7a8',`
  <g transform="rotate(-42 36 36)">
   <path fill="#131d35" stroke="#639cba" stroke-width="1.5" d="M-1 28h22v-5h29v26H22l-4 9h-7l2-14H-1Z"/>
   <path fill="#f2a930" d="M9 25h18v21H9ZM43 23h7v26h-7Z"/>
   <path fill="#00e8db" d="M26 25h18v4H26Zm0 18h18v4H26Zm24 0 13-7-13-7v-8l20 15-20 15Z"/>
   <path fill="#fffbdf" d="M14 34h48v4H14Z"/>
   <path fill="#b8ddf5" d="M62 27 81 36 62 45Z"/>
   <path fill="white" d="M62 27 81 36H62Z"/>
  </g>`],
 wisp:['#009ffe',`
  <path fill="#218aff" d="M21 31 12 12l12 6L23 4l26 22 6 24-29 6L9 28Z"/>
  <path fill="#fdd143" d="m21 37-16-19 13 4-3-12 14 16Zm28-9L61 8l-1 12 8-4-10 22Z"/>
  <ellipse cx="36" cy="60" rx="16" ry="3" fill="#061838" opacity=".64"/>
  <ellipse cx="36" cy="38" rx="27" ry="10" stroke="#ffc339" stroke-width="3" fill="none" transform="rotate(-19 36 38)"/>
  <circle cx="36" cy="36" r="20" fill="#0eb4fe"/>
  <circle cx="36" cy="33" r="17" fill="#52ffff"/>
  <path fill="#fff" d="M22 29q2-12 17-11Z"/>
  <path fill="#075487" d="M25 32q12 3 23-2l-2 10q-11 7-19 0Z"/>
  <path fill="#fff" d="M30 34h3v5h-3zm10 0h3v5h-3Z"/>
  <path fill="none" stroke="#ffdd56" stroke-width="3" d="M11 46q7 14 49-11"/>
  <path fill="#fffddc" d="m53 30 2 5 6 1-6 2-2 6-2-6-6-2 6-1Z"/>`],
 turtle:['#08887a',`
  <path fill="#7baa44" d="M13 37 5 52l15 1 5-9 12 5 4 10h11l-4-15Z"/>
  <path fill="#b4da69" d="m27 40-6 15 12 4 7-13m4-9 15-11 9 7v12l-12 8-15-3Z"/>
  <path fill="#365f3d" d="m46 45 11 2 11-5v4l-12 7-15-3Z"/>
  <circle fill="#101d36" cx="58" cy="36" r="4"/><circle fill="white" cx="59" cy="35" r="1.6"/>
  <path fill="#075c6d" stroke="#ffcd56" stroke-width="3" d="M7 40 9 28l11-11 16-3 10 8 5 16-13 8-20 1Z"/>
  <path fill="#10bc98" d="m11 30 9-10 4 8-5 12-9-4Zm12 11 4-12 11-1 5 10-10 5Zm1-22 11-2 7 6-13 3Z"/>
  <path fill="#7fffff" d="m28 9 10 11-10 10-9-10Z"/>
  <path fill="#17baec" d="m28 9 10 11-10 10Z"/>
  <path fill="#fff" d="m28 10-1 9-8 1Z"/>`]
}
export function itemIcon(id,multiplier){
 const [colour,art]=items[id],key='portrait-'+id
 const badge=id==='cannon'?`<rect x="12" y="49" width="52" height="20" rx="8" fill="#150e31" stroke="#dfaafe"/>
 <text x="38" y="64" text-anchor="middle" font-size="${String(multiplier).length>5?11:14}" font-weight="900" fill="#fff1a8">×${Number(multiplier)}</text>`:''
 return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 72 72">
 <defs><radialGradient id="${key}" cx=".45" cy=".36" r=".7"><stop stop-color="${colour}"/><stop offset="1" stop-color="#061932"/></radialGradient></defs>
 <rect x=".75" y=".75" width="70.5" height="70.5" rx="13" fill="url(#${key})" stroke="${colour}"/>
 <path fill="#fff" opacity=".14" d="M11 12 26 8 58 58ZM63 11 66 24 22 55Z"/>
 ${art}${badge}</svg>`
}
