const lines={
  arrow:'<path d="M9 5l7 7-7 7"/>',
  check:'<path d="M4 12l5 5L20 6"/>',
  cross:'<path d="M5 5l14 14M19 5L5 19"/>',
  back:'<path d="M20 12H4m7-7l-7 7 7 7"/>',
  speaker:'<path d="M3 9v6h4l5 4V5L7 9H3zM16 9q3 3 0 6m3-9q6 6 0 12"/>',
  mute:'<path d="M3 9v6h4l5 4V5L7 9H3zM16 9l6 6m0-6l-6 6"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4.5 2.6q-1.5.8-1.5 2.2M12 17h.01"/>',
  full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  qr:'<path d="M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h.01M20 15v5h-5"/>',
  scan:'<path d="M3 8V4h5m8 0h5v4m0 8v4h-5m-8 0H3v-4M2 12h20"/>',
  pad:'<path d="M7 6h10q3 0 4 5l1 6q-.8 4-4 1l-3-3H9l-3 3q-4 3-4-1l1-6q1-5 4-5zM6 11h4m-2-2v4m7-1h.01M18 10h.01"/>',
  phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
  tablet:'<rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M18 11v2"/>',
  tilt:'<g transform="rotate(-20 12 12)"><rect x="4" y="6" width="16" height="12" rx="2"/><path d="M17 11v2"/></g><path d="M1.6 6Q4 2 8 2m14 16q-2 4-7 4"/>',
  spin:'<path d="M6 17c-6-3-5-10 4-10h7l-3-3m3 3l-3 3M18 7c6 3 5 10-4 10H9l3 3m-3-3l3-3"/>',
  horn:'<path d="M3 9v6h4l9 4V5L7 9zM6 15l2 5h3l-1.5-4M20 9l2-2m-2 5h2m-2 3l2 2"/>',
  home:'<path d="M3 11l9-8 9 8v10h-7v-7h-4v7H3z"/>',
  wheel:'<circle cx="12" cy="12" r="9"/><path d="M3 10q9-4 18 0M12 20v-7l-8-3m8 3l8-3"/><circle cx="12" cy="11" r="2"/>',
  retry:'<path d="M5 9A8 8 0 1 1 4 15M5 4v5h5"/>',
  pause:'<path stroke-width="5" d="M8 5v14M16 5v14"/>',
  play:'<path fill="currentColor" d="M6 4l13 8-13 8z"/>',
  cam:'<path d="M2 8h4l2-3h8l2 3h4v11H2z"/><circle cx="12" cy="13" r="3.75"/>',
  map:'<path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6 2V5"/>',
  offline:'<path d="M3 8q9-8 18 0M6 12q6-6 12 0m-8 4q2-2 4 0m-2 4h.01M3 3l18 18"/>',
  garage:'<path d="M3 20V8l9-5 9 5v12M7 20V10h10v10M7 14h10M7 18h10"/>',
  paint:'<path d="M4 5h12v6H4zM16 8h4v6h-8v3M11 17h2v4h-2z"/>',
  zoom:'<circle cx="10.5" cy="10.5" r="7"/><path d="M16 16l5 5M8 10.5h5M10.5 8v5"/>',
  minus:'<path d="M5 12h14"/>',
  plus:'<path d="M5 12h14M12 5v14"/>',
  heart:'<path fill="currentColor" stroke-width="1" d="M12 21C-6 10 4-1 12 6 20-1 30 10 12 21Z"/><path stroke="#fff" opacity=".6" d="M5.4 9Q6 6.9 8 7"/>',
  star:'<path fill="currentColor" d="M12 3l3 6 6.5.8-4.8 4.8 1.2 6.4-5.9-3-5.9 3 1.2-6.4-4.8-4.8L9 9z"/>',
  car:'<path d="M3 11l3-6h12l3 6v7H3zM4 11h16M6 14.5h1m10 0h1M5 18v2m14-2v2"/>',
  swap:'<path d="M3 8h17l-4-4M21 16H4l4 4"/>',
  go:'<path d="M4 12l8-7 8 7M4 20l8-7 8 7" stroke-width="3.7"/>',
  stop:'<rect x="4" y="5" width="16" height="14" rx="3" fill="currentColor" stroke="none"/><path stroke="#ec484b" stroke-width="1.7" d="M8 9v6m4-6v6m4-6v6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  bag:'<path d="M4 10a8 8 0 0 1 16 0v10H4zM8 20v-7h8v7m-6-9h4"/>',
};
export function ico(id){return `<svg viewBox="0 0 24 24" class="icon i-${id}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round">${lines[id]||''}</svg>`}
const art={
  0:'<path fill="#f57212" d="M38 4L8 35h15l-4 25 38-38H40l7-18z"/><path d="M36 4L10 33h17l-6 22 32-33H35L44 4z" fill="#ffe557" stroke="#fff" stroke-width="3"/><path d="M36 24H23L36 9z" fill="#fff8af"/>',
  1:'<path d="M32 3L58 13Q59 47 32 60 5 47 6 13Z" fill="#d4fdff" stroke="#fff" stroke-width="2.8"/><path d="M32 9L52 17Q52 41 32 53 12 41 12 17Z" fill="#104fcb"/><path d="M32 11L14 18Q14 40 32 51Z" fill="#23c6ff"/><path d="M21 29l8 8 14-15" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="5.5"/>',
  2:'<g stroke="#fff" fill="none" stroke-width="4.9" stroke-linecap="round"><ellipse cx="32" cy="34" rx="27" ry="13"/><ellipse cx="32" cy="29" rx="16" ry="8" stroke="#e2cdff"/></g><path d="M32 4l3 15 13 5-13 3-3 19-4-18-12-4 12-4z" fill="#fff6a9"/><path d="M14 44l4 6 7 2-7 3-4 6-2-6-6-3 6-2z" fill="#fff"/>',
  3:'<path stroke="#fff" stroke-width="3" d="M32 57C-17 25 12-3 32 16 52-3 81 25 32 57Z" fill="#ff4c69"/><path stroke="#fff" stroke-width="7" stroke-linecap="round" d="M32 22v19M22 32h20"/><path stroke="#ffadb9" stroke-width="4" stroke-linecap="round" d="M14 21q3-6 9-5"/>',
  pick:'<g stroke="#fff" stroke-width="3.2" stroke-linejoin="round"><path fill="#e87e0a" d="M8 22h48v31L32 61 8 53z"/><path fill="#ffbc2d" d="M5 21l27-8 27 8-27 9zM32 30l27-9v10l-27 9zM5 21l27 9v10L5 31z"/><path stroke-width="5" d="M32 33v24"/></g><path stroke="#fff" stroke-linecap="round" stroke-width="4" d="M11 7v10M6 12h10m32-9v9m-4-4h9"/>',
  race:'<path d="M16 58L25 8" stroke="#113562" stroke-width="7" stroke-linecap="round"/><path d="M17 56L25 7" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><g transform="translate(24 7) skewX(-10)"><path d="M0 2C12-5 23 8 37 2V34C23 39 11 27 0 34Z" fill="#fff" stroke="#233d59" stroke-width="2.8"/><path fill="#102444" d="M1 3l8-2v8l-8 2zM9 9l9 1v8l-9-1zM18 2l9 2v8l-9-2zM27 12l9-1v8l-9 1zM1 19l8-2v8l-8 2zM9 25l9 1v6l-9-1zM18 18l9 2v8l-9-2zM27 28l9-1v6l-9 1z"/></g><path d="M5 23h11M3 32h10M6 41h5" fill="none" stroke="#fff" stroke-linecap="round" stroke-width="3"/>',
  battle:'<ellipse cx="32" cy="45" rx="28" ry="12" fill="#54e2ff" fill-opacity=".48" stroke="#fff" stroke-width="3"/><path d="M32 4L54 12Q56 39 32 51 8 39 10 12Z" fill="#1671ff" stroke="#112e7f" stroke-width="3.1"/><path d="M32 6L52 14Q52 36 32 48 12 36 12 14Z" fill="#55e6ff" stroke="#fff" stroke-width="2"/><path d="M32 8L50 15Q49 36 32 46Z" fill="#34a2ff"/><path d="M32 14l4 8 9 1-6 6 1 9-8-5-8 5 1-9-6-6 9-1z" fill="#ffdf37" stroke="#fff7b2" stroke-width="2"/><path d="M4 44q18 21 56-1" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
  team:'<path d="M32 17V7" stroke="#fff" stroke-width="4"/><circle cx="32" cy="7" r="5" fill="#ffcd29" stroke="#fff" stroke-width="2"/><rect x="3" y="25" width="58" height="17" rx="7" fill="#ffc320"/><rect x="9" y="14" width="46" height="37" rx="13" fill="#bbafff" stroke="#fff" stroke-width="3"/><rect x="14" y="21" width="36" height="23" rx="9" fill="#332664"/><path d="M23 30v6m18-6v6" stroke="#72faff" stroke-linecap="round" stroke-width="5"/><path d="M18 52h5m18 0h5" stroke="#261766" stroke-width="9" stroke-linecap="round"/><path d="M31 40h3" stroke="#fff" stroke-linecap="round" stroke-width="2"/>',
  fox:'<path d="M9 29L6 6l18 9h16L58 6l-4 23q12 21-22 28Q-2 50 9 29z" fill="#ff883a"/><path d="M12 13l2 11 7-6m31-5l-2 11-7-6" fill="#7f3527"/><path d="M7 38Q17 31 32 42 47 31 57 38 53 54 32 57 11 54 7 38" fill="#fff6df"/><path d="M27 40q5-4 10 0-5 10-10 0" fill="#34213a"/>',
  penguin:'<path d="M5 39Q5 9 27 9l-4-6q9-1 13 5l6-4-2 6q20 4 19 29Q59 56 32 57 5 56 5 39" fill="#194688"/><path d="M10 39Q9 14 32 24 55 14 54 39 54 55 32 57 10 55 10 39" fill="#fff"/><path d="M24 42q8-8 16 0l-8 6z" fill="#ffa71a"/>',
  frog:'<ellipse cx="32" cy="36" rx="28" ry="22" fill="#77da40"/><circle cx="18" cy="21" r="13" fill="#77da40"/><circle cx="46" cy="21" r="13" fill="#77da40"/><path d="M7 45Q32 34 57 45 51 57 32 58 12 57 7 45Z" fill="#f6ffcc"/><path d="M24 38q8 8 16 0" stroke="#283a27" fill="none" stroke-width="3" stroke-linecap="round"/>'
};
export function artIcon(id,extra=''){return `<svg class="art ${extra}" viewBox="0 0 64 64" aria-hidden="true">${art[id]||''}</svg>`}
export function avatar(i){
  const kind=['fox','penguin','frog'][i],frog=i===2;
  const eyes=[-1,1].map(s=>`<ellipse cx="${32+s*(frog?13:10)}" cy="${frog?24:32}" rx="3.4" ry="4.7" fill="#221a32"/><circle cx="${30.9+s*(frog?13:10)}" cy="${frog?22:30}" r="1.3" fill="#fff"/><ellipse cx="${32+s*16}" cy="${frog?35:39}" rx="4.1" ry="2.32" fill="#ff918c"/>`).join('');
  return `<svg class="avatar" viewBox="0 0 64 64" aria-hidden="true">${art[kind]+eyes}</svg>`
}
export function hearts(num=5){return [0,1,2,3,4].map(i=>`<i class="life${i>=num?' lost':''}">${ico('heart')}</i>`).join('')}
export function button(name,id,icon,cls=''){return `<button type="button" id="${id}" class="iconBtn ${cls}" aria-label="${name}" title="${name}">${ico(icon)}</button>`}
