// 夜市的插圖：食材（生、切好、煮好）、料理和檯子。全部是程式畫的 SVG，畫布 100×100。
const g = (t, s) => `<g transform="${t}">${s}</g>`;
const strips = (c1, c2, n = 7) => Array.from({ length: n }, (_, i) => `<path d="M${22 + ((i * 23) % 46)} ${36 + ((i * 17) % 32)}q9-8 20 2" stroke="${i % 2 ? c1 : c2}" stroke-width="9" fill="none" stroke-linecap="round"/>`).join('');
const FOOD = {
  scal: ['<path d="M30 82Q40 50 34 18M46 84Q50 50 52 14M60 82Q58 52 72 22" stroke="#3fa34d" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M31 82l3-20M46 84l1-20M60 82l0-20" stroke="#f4fbe9" stroke-width="10" stroke-linecap="round"/><path d="M26 66h42" stroke="#e2574c" stroke-width="6" stroke-linecap="round"/>',
    [[30, 40], [50, 30], [68, 42], [40, 58], [60, 62], [74, 64], [28, 66], [50, 76]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="9" fill="${i % 2 ? '#7ed321' : '#4caf50'}"/><circle cx="${x}" cy="${y}" r="4" fill="#eaffd0"/>`).join('')],
  egg: ['<path d="M50 14c18 0 30 26 30 42S68 86 50 86 20 72 20 56s12-42 30-42z" fill="#fff3df"/><path d="M26 66c6 14 34 20 48 2-2 12-12 18-24 18S30 80 26 66z" fill="#ecd2ae"/><ellipse cx="40" cy="36" rx="6" ry="10" fill="#fff" transform="rotate(20 40 36)"/>', null,
    '<path d="M50 16c16-4 20 10 30 18s8 26-4 32-10 18-28 18-18-10-28-16-10-22-2-32 14-16 32-20z" fill="#fff"/><path d="M50 84c18 0 16-12 28-18 6-3 9-9 9-16 4 14-4 18-10 22-10 6-10 18-28 18S30 80 20 74s-9-12-8-18c2 6 4 9 8 12 10 6 12 16 30 16z" fill="#e8cfa2"/><circle cx="50" cy="50" r="17" fill="#ffb52e"/><ellipse cx="44" cy="44" rx="6" ry="4" fill="#ffe08a"/>'],
  cab: ['<circle cx="50" cy="52" r="35" fill="#7cc04b"/><path d="M50 18c-22 8-34 28-28 50 6-6 16-8 28-8s22 2 28 8c6-22-6-42-28-50z" fill="#a9dc78"/><path d="M50 22v60M50 44L32 34M50 44l18-10M50 62L28 54M50 62l22-8" stroke="#e9ffd6" stroke-width="4" stroke-linecap="round"/>', strips('#a9dc78', '#d8f5b8', 9), strips('#8bbf4d', '#c4dd78', 9) + '<path d="M30 30l8 6M66 66l8 4M50 76l8-3" stroke="#e2574c" stroke-width="5" stroke-linecap="round"/>'],
  pork: ['<path d="M18 40c4-18 26-22 42-16s26 18 22 36-22 24-40 20S12 60 18 40z" fill="#f08a94"/><path d="M20 38c4-16 24-20 40-14s24 14 22 28c-6-12-14-18-28-20s-22 0-34 6z" fill="#ffe3e0"/><path d="M34 56q14-8 30 4M40 68q10-4 20 2" stroke="#ffd0d2" stroke-width="5" fill="none" stroke-linecap="round"/>', strips('#f08a94', '#ffb9bd'), strips('#9a5530', '#c67a45')],
  nood: ['<ellipse cx="50" cy="54" rx="34" ry="27" fill="#ffd76a"/><path d="M22 50q28-26 56 0M20 60q30-26 60 0M28 70q22-20 44 0M30 40q20-14 40 0" stroke="#e8ab33" stroke-width="4" fill="none"/><path d="M50 27v54" stroke="#e2574c" stroke-width="7"/>', null, '<path d="M18 62q8-26 30-26t34 24q-6 22-34 22T18 62z" fill="#ffe08c"/><path d="M22 60q10-20 20 0t20 0 18-2M26 72q8-14 18 0t18 0 14-4M30 48q8-10 16 0t18-2" stroke="#d99a2b" stroke-width="4" fill="none" stroke-linecap="round"/>'],
  chick: ['<path d="M58 60L82 84" stroke="#fff6e6" stroke-width="13" stroke-linecap="round"/><circle cx="86" cy="79" r="8" fill="#fff6e6"/><circle cx="79" cy="87" r="8" fill="#fff6e6"/><path d="M14 40c0-20 20-30 38-24s26 20 20 36-8 14-18 16C32 72 14 60 14 40z" fill="#ffb59a"/><path d="M24 40c2-12 14-18 28-14" stroke="#fff0e6" stroke-width="6" fill="none" stroke-linecap="round"/>',
    '<path d="M20 44c0-20 22-28 40-22s26 20 20 36-26 26-42 20-18-16-18-34z" fill="#f7e3bd"/>' + [[32, 36], [48, 32], [64, 40], [38, 52], [56, 54], [70, 56], [36, 68], [52, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#d9b679"/>`).join(''),
    '<path d="M14 42c0-22 26-32 46-24s32 22 24 40-30 30-48 22-22-18-22-38z" fill="#d9862a"/><path d="M22 40c2-14 22-22 38-16s24 16 20 28-26 20-40 14-20-12-18-26z" fill="#f2ab42"/>' + [[34, 36], [50, 30], [64, 42], [42, 52], [58, 58]].map(([x, y]) => `<path d="M${x} ${y}l7 3" stroke="#a85c14" stroke-width="5" stroke-linecap="round"/>`).join('')],
  tea: ['<path d="M28 26h44l-7 58a5 5 0 0 1-5 4H40a5 5 0 0 1-5-4z" fill="#d9a877"/><path d="M28 26h44l-2 14H30z" fill="#f3dcc0"/><rect x="23" y="18" width="54" height="10" rx="5" fill="#fff"/><path d="M56 18l8-14" stroke="#e2574c" stroke-width="7" stroke-linecap="round"/>'],
  pearl: [[[36, 40], [54, 34], [66, 50], [46, 56], [32, 62], [58, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#e9d6b4"/><circle cx="${x - 3}" cy="${y - 3}" r="3" fill="#fff"/>`).join(''), null, [[36, 40], [54, 34], [66, 50], [46, 56], [32, 62], [58, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#3b2230"/><circle cx="${x - 3}" cy="${y - 3}" r="3" fill="#a88"/>`).join('')],
};
const BURNT = '<path d="M22 56c0-18 14-28 30-26s28 14 26 30-16 22-30 20-26-8-26-24z" fill="#2a2428"/><path d="M34 26q-6-8 0-16M52 22q-6-8 0-16M68 28q-6-8 0-16" stroke="#8f8794" stroke-width="5" fill="none" stroke-linecap="round"/>';
const FLAME = '<path class="flame" d="M50 6c4 18 28 24 28 52a28 30 0 0 1-56 0c0-14 8-18 10-30 6 4 8 8 9 13 7-9 10-20 9-35z" fill="#ff5a1f"/><path class="flame" d="M50 44c3 10 14 14 14 28a14 15 0 0 1-28 0c0-10 8-14 14-28z" fill="#ffd23f"/>';
/** x：{i,s} 食材、{p,c} 盤子 */
export function food(x) {
  if (!x) return ''; if (x.fire) return FLAME; if (x.burnt) return BURNT;
  if (x.p) return '<ellipse cx="50" cy="58" rx="44" ry="33" fill="#c9cfe0"/><ellipse cx="50" cy="54" rx="44" ry="33" fill="#fff"/><ellipse cx="50" cy="54" rx="31" ry="22" fill="#eceffa"/>' + plate(x.c);
  return FOOD[x.i][x.s] || FOOD[x.i][0];
}
const plate = (c) => { if (c.includes('tea')) return g('translate(14 2) scale(.72)', FOOD.tea[0] + (c.includes('pearl') ? [[42, 74], [52, 78], [60, 72], [47, 66], [57, 62]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="5" fill="#3b2230"/>`).join('') : '')); const n = c.length, at = [[[21, 23, 0.58]], [[4, 24, 0.52], [44, 20, 0.5]], [[2, 26, 0.48], [50, 26, 0.48], [26, 6, 0.5]]][n - 1] || []; return c.map((i, k) => { const [x, y, z] = at[k]; const f = FOOD[i]; return g(`translate(${x} ${y}) scale(${z})`, f[2] || f[1] || f[0]); }).join(''); };
export const svg = (inner, cls = '') => `<svg viewBox="0 0 100 100" class="${cls}" aria-hidden="true">${inner}</svg>`;
export const flame = FLAME;

const wood = '<rect x="2" y="2" width="96" height="96" rx="13" fill="#a5632e"/><rect x="2" y="2" width="96" height="82" rx="13" fill="#eab676"/>';
const steel = '<rect x="2" y="2" width="96" height="96" rx="13" fill="#6b7595"/><rect x="2" y="2" width="96" height="82" rx="13" fill="#c5cde2"/>';
/** 檯子底圖 */
export function station(ch, crate) {
  if (crate) return `<rect x="2" y="2" width="96" height="96" rx="13" fill="#6f3c1c"/><rect x="2" y="2" width="96" height="84" rx="13" fill="#b9713a"/><rect x="11" y="10" width="78" height="66" rx="8" fill="#7c451f"/>${g('translate(17 8) scale(.68)', FOOD[crate][0])}`;
  return {
    '=': wood,
    b: wood + '<rect x="13" y="13" width="74" height="60" rx="9" fill="#fff1d8"/><path d="M22 60h30l-4 8H26z" fill="#d6dbea"/><rect x="50" y="58" width="24" height="8" rx="4" fill="#5c3a22"/>',
    p: steel + '<circle cx="46" cy="42" r="33" fill="#2d3042"/><circle cx="46" cy="42" r="26" fill="#454a63"/><rect x="74" y="36" width="24" height="12" rx="6" fill="#2d3042"/>',
    o: steel + '<rect x="4" y="34" width="92" height="14" rx="7" fill="#7f88a6"/><circle cx="50" cy="42" r="35" fill="#8f99b8"/><circle cx="50" cy="42" r="28" fill="#7fc4e8"/><circle cx="40" cy="36" r="4" fill="#d8f2ff"/><circle cx="60" cy="50" r="3" fill="#d8f2ff"/>',
    f: steel + '<rect x="13" y="11" width="74" height="62" rx="10" fill="#596080"/><rect x="19" y="17" width="62" height="50" rx="7" fill="#f0a92c"/><path d="M24 30h52M24 42h52M24 54h52M38 20v44M52 20v44M66 20v44" stroke="#c97f12" stroke-width="2.500"/>',
    k: steel + '<rect x="13" y="16" width="74" height="58" rx="12" fill="#8fa0c4"/><rect x="19" y="22" width="62" height="46" rx="9" fill="#5fb7e6"/><path d="M50 6v22" stroke="#e9eefb" stroke-width="10" stroke-linecap="round"/>',
    d: wood,
    $: '<rect x="2" y="2" width="96" height="96" rx="13" fill="#8d1f2d"/><rect x="2" y="2" width="96" height="84" rx="13" fill="#e8404f"/><path d="M20 2h16v84H20zM52 2h16v84H52zM84 2h14v84H84z" fill="#fff" opacity=".9"/><circle cx="50" cy="46" r="27" fill="#ffc928"/><path d="M50 62V32M37 44l13-13 13 13" stroke="#7a3d00" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    x: '<rect x="2" y="2" width="96" height="96" rx="13" fill="#33394e"/><rect x="2" y="2" width="96" height="84" rx="13" fill="#4c546f"/><circle cx="50" cy="44" r="29" fill="#1b1e2c"/><path d="M38 34l24 22M62 34L38 56" stroke="#7a84a6" stroke-width="7" stroke-linecap="round"/>',
  }[ch] || '';
}
/** 輸送帶，dir 是角度 */
export const belt = (deg) => `<rect x="2" y="2" width="96" height="96" rx="6" fill="#20243a"/>${g(`rotate(${deg} 50 50)`, '<g class="belt"><path d="M22 28l20 22-20 22M56 28l20 22-20 22" stroke="#ffc928" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/></g>')}`;
export const shutter = '<rect x="0" y="0" width="100" height="100" rx="8" fill="#7b86a8"/><path d="M0 16h100M0 34h100M0 52h100M0 70h100M0 88h100" stroke="#5a6485" stroke-width="6"/><path d="M36 60h28" stroke="#ffc928" stroke-width="9" stroke-linecap="round"/>';
export const plates = (n) => (n ? Array.from({ length: Math.min(n, 5) }, (_, i) => `<ellipse cx="50" cy="${64 - i * 8}" rx="34" ry="17" fill="${i % 2 ? '#fff' : '#e4e8f4'}" stroke="#b9c1d8" stroke-width="2"/>`).join('') : '');
/** 步驟小圖：切、炒、煮、炸 */
export const STEP = { cut: '<path d="M16 60h46l-8 18H28z" fill="#d6dbea"/><rect x="58" y="54" width="30" height="13" rx="6" fill="#8a5a34"/>', pan: '<circle cx="42" cy="52" r="28" fill="#2d3042"/><rect x="66" y="45" width="30" height="13" rx="6" fill="#2d3042"/>', pot: '<rect x="18" y="36" width="64" height="44" rx="10" fill="#8f99b8"/><path d="M8 48h84M36 26q-5-8 0-14M54 26q-5-8 0-14" stroke="#8f99b8" stroke-width="8" stroke-linecap="round" fill="none"/>', fry: '<path d="M14 40h72l-8 40H22z" fill="#e39a1a"/><path d="M26 40l6 40M44 40l3 40M62 40l-3 40M78 40l-6 40" stroke="#a86a06" stroke-width="4"/>' };
