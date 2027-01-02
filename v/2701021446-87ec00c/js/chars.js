// 角色插圖：全部是程式畫的 SVG。所有遊戲都透過 slimeSVG(顏色, { hat, face, color }) 拿圖，
// hat 是小帽子編號：0 沒戴、1–7 見 HATS；8 之後是停用的角色。
// 新增帽子：在 HAT 加一個畫法、在 HATS 加名字，並把 engine/room.js 的 LOOKS 加一（要先把停用角色的編號往後挪）。畫布是 0 -20 100 112，底部在 y=88。
export const COLORS = ['#35c98a', '#ff5563', '#3b86ff', '#ffb300', '#9b59ff', '#ff78c2', '#00b3c2', '#ff8427', '#96603c', '#6d7890', '#9ccc22', '#2c2145'];
export const COLOR_NAMES = ['綠色', '紅色', '藍色', '黃色', '紫色', '粉紅色', '青色', '橘色', '咖啡色', '灰色', '萊姆色', '黑色'];
/** 玩家可以選的小帽子，編號就是 hat */
export const HATS = ['沒戴帽子', '葉子', '皇冠', '蝴蝶結', '圓頂帽', '派對帽', '兔耳朵', '廚師帽'];
/** 停用的 11 種角色：[編號, 名字, 一句話]。Charles 比較喜歡原本的史萊姆，選角畫面不再出現，畫法和動作都還留著 */
export const CHARS = [
  [8, '主子', '今天也不想理你'],
  [9, '加班機', '電量剩 3%，還在回訊息'],
  [10, '別抱我', '外表很刺，內心也是'],
  [11, '全糖去冰', '明天再開始減肥'],
  [12, '鯊西米', '牙齒很多，朋友很少'],
  [13, '起床氣', '中午以前請勿搭話'],
  [14, '旺來', '值班的時候別叫他'],
  [15, '八手', '八隻手還是做不完'],
  [16, '兔槽', '忍住不講會生病'],
  [17, '有房族', '房貸還有二十九年'],
  [18, '阿嬤電鍋', '外鍋一杯水，什麼都能蒸'],
];

const INK = '#1c1430';
const mix = (hex, to, k) => {
  const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16);
  const c = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return '#' + ((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1);
};
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; };

// ---- 表情。眼睛以 (0,0) 為中心，嘴巴也是；ink 是線條顏色（深色角色改用淺色才看得見） ----
const line = (d, ink, w = 3.4) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const EYES = {
  happy: () => `<circle r="8.5" fill="#fff"/><path d="M-8.200-2A8.500 8.500 0 0 1 8.200-2Q0-7-8.200-2z" fill="#b9c3e6" opacity=".55"/><circle cx="1.5" cy="1" r="5.200" fill="${INK}"/><path d="M-2.200 3A4.200 4.200 0 0 0 5.200 3Q1.500 5.500-2.200 3z" fill="#7a6bd0"/><circle cx="3.500" cy="-1.300" r="1.900" fill="#fff"/><circle cx="-.7" cy="2.900" r=".9" fill="#fff" opacity=".8"/>`,
  worry: () => `<circle r="9" fill="#fff"/><path d="M-8.600-2.500A9 9 0 0 1 8.600-2.500Q0-7-8.600-2.500z" fill="#b9c3e6" opacity=".5"/><circle cy="3" r="3.800" fill="${INK}"/><circle cx="1.300" cy="1.700" r="1.200" fill="#fff"/><path d="M-5 7.200Q0 9.600 5 7.200" stroke="#8fdcff" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  panic: () => `<circle cy="-1" r="11" fill="#fff"/><circle cy="-1" r="2.6" fill="${INK}"/>`,
  sleep: (k) => line('M-8 1q8 7 16 0', k),
  dead: (k) => line('M-6-5L6 7M6-5L-6 7', k, 3.8),
  sly: () => `<path d="M-9-3H9A9 9 0 0 1-9-3z" fill="#fff"/><circle cx="2" cy=".4" r="3.4" fill="${INK}"/>`,
  joy: (k) => line('M-8 3Q0-8 8 3', k, 3.8),
};
const MOUTH = {
  happy: (k) => line('M-8-2Q0 6 8-2', k, 3.2),
  worry: (k) => line('M-7 3Q0-4 7 3', k, 3.2),
  panic: (k) => `<ellipse cy="5" rx="6.500" ry="8" fill="${k}"/><path d="M-4.500 9Q0 5.500 4.500 9 2.500 12.500 0 12.500T-4.500 9z" fill="#ff6b81"/>`,
  sleep: (k) => `<ellipse cy="2" rx="3.4" ry="4" fill="${k}"/>`,
  dead: (k) => line('M-8 4H8', k, 3.2),
  sly: (k) => line('M-7 0Q3 5 8-2', k, 3.2),
  joy: (k) => `<path d="M-10-4H10A10 11 0 0 1-10-4z" fill="${k}"/><path d="M-5 4A10 11 0 0 0 5 4Q0-1-5 4z" fill="#ff6b81"/><path d="M-8-4H8Q7-1.500 0-1.500T-8-4z" fill="#fff"/>`,
};
const at = (x, y, s, inner, r = 0) => `<g transform="translate(${x} ${y})${r ? ` rotate(${r})` : ''}${s === 1 ? '' : ` scale(${s})`}">${inner}</g>`;
/** 會動的零件：cls 對應 app.css 的 .a-*，(x, y) 是轉動中心。畫布用的圖是靜止的，不受影響 */
const an = (cls, x, y, inner, d = 0) => `<g class="an a-${cls}" style="transform-origin:${x}px ${y}px${d ? `;animation-delay:${d}s` : ''}">${inner}</g>`;
const blink = (f, e) => (f === 'panic' ? an('jit', 0, 0, e) : f === 'happy' || f === 'worry' || f === 'sly' ? an('blink', 0, 0, e) : e);
let gaze = [0, 0]; // 臉往哪邊偏，遊戲裡轉身時用
/** 標準臉：dx 眼距一半、es 眼睛大小、my 嘴巴高度、ms 嘴巴大小 */
function face(f, k, { x = 50, y = 50, dx = 14, es = 1, my = 64, ms = 1, eyes = EYES, mouth = MOUTH, blush = 0 } = {}) {
  if (f === 'back') return '';
  const e = (eyes[f] || EYES[f] || EYES.happy)(k), m = (mouth[f] || MOUTH[f] || MOUTH.happy)(k);
  const b = blink(f, e); const [gx, gy] = gaze, c = blush && f !== 'dead' ? [-1, 1].map((q) => `<ellipse cx="${x + q * (dx + blush) + gx}" cy="${y + 11 * es + gy}" rx="5" ry="3" fill="#ff5d7d" opacity="${f === 'joy' ? 0.55 : 0.38}"/>`).join('') : ''; return c + at(x - dx + gx, y + gy, es, b) + at(x + dx + gx * 0.8, y + gy, es, b) + at(x + gx, my + gy, ms, m);
}

let uid = 0;
/** 一塊有外框、陰影、反光的形狀。inner 會被剪在形狀裡面 */
function blob(d, fill, k, inner = '', w = 5) {
  const id = 'c' + ++uid; // 光從左上來：左上暖光、右下暗面，左上內緣一道反光，右下內緣一道環境光
  return `<path d="${d}" fill="${fill}" stroke="${k}" stroke-width="${w}" stroke-linejoin="round"/><clipPath id="${id}"><path d="${d}"/></clipPath><radialGradient id="${id}g" cx=".3" cy=".14" r="1"><stop offset="0" stop-color="#fff4d6" stop-opacity=".42"/><stop offset=".42" stop-color="#fff4d6" stop-opacity="0"/><stop offset=".62" stop-color="${INK}" stop-opacity="0"/><stop offset="1" stop-color="${INK}" stop-opacity=".34"/></radialGradient>`
    + `<g clip-path="url(#${id})">${inner}<path d="${d}" fill="url(#${id}g)"/><path d="${d}" transform="translate(2.600 3)" fill="none" stroke="#fff" stroke-width="2" opacity=".42"/><path d="${d}" transform="translate(-2.600 -2.800)" fill="none" stroke="#8fb4ff" stroke-width="1.800" opacity=".2"/></g>`;
}
/** 有外框的粗線，用來畫手腳 */
const limb = (d, c, k, w) => `<path d="${d}" fill="none" stroke="${k}" stroke-width="${w + 5}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" transform="translate(${-w * 0.16} ${-w * 0.18})" fill="none" stroke="#fff" stroke-width="${(w * 0.24).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" opacity=".38"/>`;
const shine = (x, y, rx, ry, r, c) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${r} ${x} ${y})" fill="${c}"/>`;

// 史萊姆頭上的小帽子，順序就是 HATS
export const HAT = [
  '',
  '<path d="M50 17C48 5 57-3 70-3 71 9 63 17 50 17z" fill="#2fa84f"/><path d="M50 18Q55 7 66 1" fill="none" stroke="#1c7a36" stroke-width="2"/>',
  '<path d="M31 18l-4-23 13 9 10-14 10 14 13-9-4 23z" fill="#ffc928"/><path d="M31 18l-1-6h40l-1 6z" fill="#e39a00"/><circle cx="50" cy="8" r="3.4" fill="#ff4d6d"/>',
  '<path d="M50 9L30-3v22zM50 9l20-12v22z" fill="#ff4d8d"/><circle cx="50" cy="9" r="5.5" fill="#c9205f"/>',
  '<path d="M28 17Q28-10 50-10T72 17z" fill="#3a2fd0"/><rect x="20" y="13" width="60" height="7" rx="3.5" fill="#251c94"/>',
  '<path d="M50-16L33 17h34z" fill="#ff5a3c"/><path d="M42-1l17 7M37 9l24 9" stroke="#ffe27a" stroke-width="4"/><circle cx="50" cy="-15" r="5" fill="#ffe27a"/>',
  '<path d="M24 25Q14 2 20-6q14 4 20 22zM76 25Q86 2 80-6q-14 4-20 22z" fill="#fff"/><path d="M25 17Q19 4 22 0q8 4 12 14zM75 17Q81 4 78 0q-8 4-12 14z" fill="#ffb3c7"/>',
  '<ellipse cx="50" cy="13" rx="27" ry="7" fill="#f7f2e8"/><path d="M30 12c-11-3-8-20 5-18 3-9 27-9 30 0 13-2 16 15 5 18z" fill="#fff"/>',
];

// ---- 各角色。p：b 主色、d 陰影、k 外框、l 反光、p 淺色、n 深色花紋、i 臉部線條 ----
// 史萊姆：平塗、沒有外框，大家用顏色和小帽子分辨。Charles 選的就是這個樣子，不要再加光影和外框（只有黑色加一圈淡邊，暗的場景才看得到）。
const SOFT_EYES = {
  happy: () => `<circle r="8.5" fill="#fff"/><circle cx="1.5" cy="1" r="5" fill="${INK}"/><circle cx="3.400" cy="-1.200" r="1.700" fill="#fff"/>`,
  worry: () => `<circle r="9" fill="#fff"/><circle cy="3" r="3.600" fill="${INK}"/>`,
  panic: () => `<circle cy="-1" r="11" fill="#fff"/><circle cy="-1" r="2.600" fill="${INK}"/>`,
};
const SOFT_MOUTH = {
  panic: (k) => `<ellipse cy="5" rx="6.500" ry="8" fill="${k}"/>`,
  joy: (k) => `<path d="M-10-4H10A10 11 0 0 1-10-4z" fill="${k}"/><path d="M-5 4A10 11 0 0 0 5 4Q0-1-5 4z" fill="#ff6b81"/>`,
};
const BLOB = 'M50 14C70 14 85 36 91 58 97 82 84 88 50 88S3 82 9 58C15 36 30 14 50 14z';
const slime = (p, f, hat = 0) => {
  const id = 'c' + ++uid;
  return `<clipPath id="${id}"><path d="${BLOB}"/></clipPath><g clip-path="url(#${id})"><path d="M0 0H100V92H0z" fill="${p.b}"/><path d="M0 60Q24 86 58 82T100 44V92H0z" fill="${p.d}"/>${shine(34, 30, 11, 6, -38, p.l)}<circle cx="23" cy="43" r="3" fill="${p.l}"/>${p.dark ? `<path d="${BLOB}" fill="none" stroke="${p.k}" stroke-width="5" opacity=".7"/>` : ''}</g>`
    + face(f, p.i, { eyes: SOFT_EYES, mouth: SOFT_MOUTH }) + (HAT[hat] || '');
};

const cat = (p, f) => {
  const back = f === 'back', lid = (pupil) => `<path d="M-10-2H10A10 10 0 0 1-10-2z" fill="#fff"/><path d="M${pupil - 2.4}-2h4.800v5a2.400 3 0 0 1-4.800 0z" fill="${INK}"/>${line('M-11-2H11', p.i, 3)}`;
  const w = (k) => line('M-9-1Q-5 5 0 0 5 5 9-1', k, 3);
  return (back ? '' : an('wag', 78, 82, limb('M80 80Q98 76 91 56 86 44 94 36', p.n, p.k, 7)))
    + blob('M18 40L13 3Q14-2 19 1L41 22Q50 20 59 22L81 1Q86-2 87 3L82 40Q90 54 90 70 90 88 74 88H26Q10 88 10 70 10 54 18 40z', p.b, p.k,
      `<path d="M0 74Q50 92 100 66V92H0z" fill="${p.d}"/>${back ? '' : '<path d="M20 26L18 9 34 22zM80 26l2-17-16 13z" fill="#ff9db5"/>'}<path d="M43 14h4v17a2 2 0 0 1-4 0zM53 14h4v17a2 2 0 0 1-4 0z" fill="${p.n}"/><path d="M4 56h15a2.500 2.500 0 0 1 0 5H4zM4 67h13a2.500 2.500 0 0 1 0 5H4zM96 56H81a2.500 2.500 0 0 0 0 5h15zM96 67H83a2.500 2.500 0 0 0 0 5h13z" fill="${p.n}"/>${back ? '' : `<ellipse cx="50" cy="66" rx="19" ry="13" fill="#fff" opacity=".94"/><path d="M34 70Q50 82 66 70 60 79 50 79T34 70z" fill="${p.p}" opacity=".6"/><path d="M22 18l-1.500-6 6 5zM78 18l1.500-6-6 5z" fill="#ffd3de"/>`}<path d="M36 21l3 7 4-6M57 22l4 6 3-7" fill="none" stroke="${p.l}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>`)
    + (back ? an('wag', 50, 82, limb('M50 82Q36 72 48 62T44 44', p.n, p.k, 7)) : `<path d="M45 57h10l-5 6z" fill="#ff6b8b" stroke="#ff6b8b" stroke-width="2" stroke-linejoin="round"/><circle cx="48" cy="58" r="1.200" fill="#fff" opacity=".8"/><path d="M33 62L17 59M33 66L17 67M67 62L83 59M67 66L83 67" stroke="${p.dark ? '#e9dcff' : '#ffffff'}" stroke-width="1.700" stroke-linecap="round" opacity=".9"/>${[[41, 64], [38, 67], [59, 64], [62, 67]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="${INK}" opacity=".5"/>`).join('')}`
      + face(f, p.i, { y: 45, dx: 18, my: 66, ms: 0.9, eyes: { happy: () => lid(0), sly: () => lid(4) }, mouth: Object.fromEntries(['happy', 'sly', 'worry', 'dead', 'sleep'].map((m) => [m, () => (m === 'worry' ? line('M-7 4Q0-2 7 4', INK, 3) : m === 'dead' ? line('M-7 3H7', INK, 3) : w(INK))]).concat([['panic', () => MOUTH.panic(INK)], ['joy', () => MOUTH.joy(INK)]])) }));
};

const robot = (p, f) => {
  const L = '#7dfbff', E = {
    happy: () => `<rect x="-5" y="-9" width="10" height="18" rx="5" fill="${L}"/>`,
    worry: () => `<rect x="-5" y="-2" width="10" height="10" rx="4" fill="#ffd45e"/>${line('M-7-7L7-7', '#ffd45e', 3)}`,
    panic: () => `<rect x="-8" y="-9" width="16" height="17" rx="4" fill="none" stroke="#ff7b8a" stroke-width="4"/><circle r="2.500" fill="#ff7b8a"/>`,
    sleep: () => line('M-8 2H8', '#7f8fb5', 4), dead: () => line('M-6-6L6 6M6-6L-6 6', '#ff7b8a', 4.4), sly: () => `<path d="M-9-5L9-1V6H-9z" fill="${L}"/>`, joy: () => line('M-8 4L0-6 8 4', L, 4.600),
  }, M = { happy: () => line('M-8 0H8', L, 3.4), worry: () => line('M-9 1l4.500-3 4.500 3 4.500-3 4.500 3', '#ffd45e', 3), panic: () => '<rect x="-9" y="-4" width="18" height="9" rx="2" fill="#ff7b8a"/><path d="M-3-4v9M3-4v9" stroke="#1b2036" stroke-width="2"/>', sleep: () => line('M-4 0H4', '#7f8fb5', 3), dead: () => line('M-8 0H8', '#ff7b8a', 3.4), sly: () => line('M-6 1L7-3', L, 3.4), joy: () => `<path d="M-9-4H9Q8 5 0 5T-9-4z" fill="${L}"/>` };
  return an('sway', 50, 14, `<path d="M50 14V-6" stroke="${p.k}" stroke-width="6"/><circle cx="50" cy="-9" r="7.500" fill="#8d94a8" stroke="${p.k}" stroke-width="3"/>${f === 'sleep' ? '' : '<circle class="an a-led" cx="50" cy="-9" r="6" fill="#ff4f5e"/>'}<circle cx="48" cy="-11" r="2" fill="#fff"/>`)
    + `<rect x="2" y="32" width="12" height="24" rx="4" fill="#c9d0e2" stroke="${p.k}" stroke-width="3"/><rect x="86" y="32" width="12" height="24" rx="4" fill="#c9d0e2" stroke="${p.k}" stroke-width="3"/>`
    + (p.z ? '' : `<rect x="20" y="72" width="22" height="16" rx="5" fill="#4a5270" stroke="${p.k}" stroke-width="3"/><rect x="58" y="72" width="22" height="16" rx="5" fill="#4a5270" stroke="${p.k}" stroke-width="3"/>`)
    + blob('M20 12H80Q90 12 90 22V68Q90 78 80 78H20Q10 78 10 68V22Q10 12 20 12z', p.b, p.k, `<path d="M0 68H100V80H0z" fill="${p.d}"/><path d="M10 12H90V17H10z" fill="${p.l}" opacity=".8"/>${[[16, 71], [84, 71]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.600" fill="${p.l}" stroke="${p.k}" stroke-width="1.400"/><path d="M${x - 1.4} ${y - 1.4}l2.800 2.800" stroke="${p.k}" stroke-width="1"/>`).join('')}<path d="M38 72H50M54 72H58" stroke="${p.k}" stroke-width="2.400" stroke-linecap="round" opacity=".7"/>`)
    + (f === 'back' ? `<rect x="26" y="26" width="48" height="34" rx="5" fill="${p.d}"/><path d="M33 34H67M33 43H67M33 52H67" stroke="${p.k}" stroke-width="4" stroke-linecap="round"/><circle cx="18" cy="20" r="2.500" fill="${p.k}"/><circle cx="82" cy="20" r="2.500" fill="${p.k}"/>`
      : `<rect x="18" y="22" width="64" height="44" rx="9" fill="#1b2036"/><path d="M24 22H44L30 66H27Q18 66 18 57V31Q18 22 24 22z" fill="#fff" opacity=".07"/><rect x="18" y="22" width="64" height="44" rx="9" fill="none" stroke="${p.k}" stroke-width="2.500"/><path d="M21 28H79M21 33H79M21 38H79M21 43H79M21 48H79M21 53H79M21 58H79" stroke="#7dfbff" stroke-width=".8" opacity=".09"/><ellipse cx="50" cy="60" rx="26" ry="7" fill="#7dfbff" opacity=".1"/><path d="M4 38H11M4 43H11M4 48H11M89 38H96M89 43H96M89 48H96" stroke="#5c668a" stroke-width="1.800" stroke-linecap="round"/><path d="M68 25H76Q79 25 79 29V33" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".5"/>` + face(f, L, { y: 41, dx: 15, my: 57, eyes: E, mouth: M }));
};

const cactus = (p, f) => {
  const tick = (x, y) => `<path d="M${x - 3} ${y - 3}l3 4 3-4" fill="none" stroke="${p.l}" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>`, spine = [[37, 14], [63, 20], [36, 58], [64, 62], [50, 6]].map((q) => tick(...q)).join('');
  return an('sway', 34, 60, limb('M34 60H22Q15 60 15 52V36', p.b, p.k, 15) + tick(16, 44)) + an('sway', 66, 50, limb('M66 50H79Q86 50 86 42V24', p.b, p.k, 15) + tick(84, 34), -0.8)
    + blob('M50-8C64-8 72 4 72 18V80H28V18C28 4 36-8 50-8z', p.b, p.k, `<path d="M60-10H80V90H54Q64 60 60-10z" fill="${p.d}"/><path d="M36 8V70" stroke="${p.l}" stroke-width="3.500" stroke-linecap="round" opacity=".6"/><path d="M50-6Q47 30 50 90M63 0Q67 30 63 90" stroke="${p.k}" stroke-width="1.800" fill="none" opacity=".35"/><path d="M53-6Q50 30 53 90" stroke="${p.l}" stroke-width="1.300" fill="none" opacity=".35"/>`) + spine
    + an('spin', 50, -9, [0, 72, 144, 216, 288].map((r) => `<ellipse cx="50" cy="-15" rx="4.500" ry="6" transform="rotate(${r} 50 -9)" fill="#ff7ab8" stroke="#c43a7c" stroke-width="1.500"/>`).join('')) + '<circle cx="50" cy="-9" r="4" fill="#ffd84a"/>'
    + (p.z ? '' : blob('M24 68H76Q79 68 78.500 71L78 76 73 86Q72 88 69 88H31Q28 88 27 86L22 76 21.500 71Q21 68 24 68z', '#d9774a', '#7a3518', '<path d="M20 76H80V81H20z" fill="#b2572e"/><path d="M34 80l-3 6M44 80v6M54 80v6M64 80l3 6" stroke="#f0a47a" stroke-width="1.600" stroke-linecap="round" opacity=".6"/>', 4))
    + face(f, p.i, { y: 30, dx: 11, es: 0.86, my: 46, ms: 0.95, blush: 2.5 });
};

const boba = (p, f) => {
  const pr = [[36, 80], [47, 82], [58, 80], [68, 76], [31, 71], [42, 72], [53, 73], [64, 68]].map(([x, y], i) => an('bob', x, y, `<circle cx="${x}" cy="${y}" r="5.500" fill="${p.dark ? '#8f7cc4' : '#33202e'}"/><circle cx="${x - 1.6}" cy="${y - 1.8}" r="1.500" fill="#fff" opacity=".75"/>`, -((i * 7) % 5) * 0.4)).join('');
  return an('sway', 56, 14, `<path d="M56 16L66-17" stroke="${p.k}" stroke-width="14" stroke-linecap="round"/><path d="M56 16L66-17" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M58.500 8L60 3M62-4L63.500-9" stroke="#ff4f5e" stroke-width="9"/>`)
    + blob('M17 18H83L75 82Q74 88 68 88H32Q26 88 25 82z', p.b, p.k, `<path d="M17 14H83L82 29Q66 35 50 29T18 29z" fill="${p.p}"/><path d="M66 14H90L78 90H58z" fill="${p.d}" opacity=".55"/><path d="M27 33L31 62" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/><path d="M18 29Q34 35 50 29T82 29Q70 44 62 38T44 42 24 40z" fill="${p.p}" opacity=".45"/>${[[72, 40, 2.2], [75, 52, 1.6], [70, 60, 2.4], [30, 70, 1.5], [77, 33, 1.4]].map(([x, y, r]) => `<path d="M${x} ${y - r * 1.8}Q${x + r * 1.3} ${y} ${x} ${y + r}Q${x - r * 1.3} ${y} ${x} ${y - r * 1.8}z" fill="#fff" opacity=".7"/>`).join('')}${pr}`)
    + `<rect x="11" y="8" width="78" height="12" rx="6" fill="#fff" stroke="${p.k}" stroke-width="3.500"/><path d="M14 16.500H86" stroke="#b9c3de" stroke-width="3" stroke-linecap="round"/><path d="M18 11.500H46" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="72" cy="12.500" r="2" fill="#cfd6ea"/>`
    + (f === 'back' ? `<rect x="36" y="38" width="28" height="22" rx="4" fill="#fff"/><path d="M41 45H59M41 52H53" stroke="#b9bfd2" stroke-width="3" stroke-linecap="round"/>` : face(f, p.i, { y: 44, dx: 14, es: 0.95, my: 57, ms: 0.95, blush: 4 }));
};

const shark = (p, f) => {
  const T = 'M-17-5L-12 2-7-4.500-2.300 3 2.300 3 7-4.500 12 2 17-5z', open = (h) => `<path d="M-19-7Q0-2 19-7 18 ${h} 0 ${h}T-19-7z" fill="${INK}"/><path d="M-17.500-6.500L-13 1-8.500-4.800-4 2.500 0-4.500 4 2.500 8.500-4.800 13 1 17.500-6.500Q0-2-17.500-6.500z" fill="#fff"/>`;
  const zig = line('M-15 0L-10-4-5 1 0-4 5 1 10-4 15 0', INK, 3), back = f === 'back';
  return (p.z ? '' : an('flapl', 26, 64, blob('M22 56L1 74Q0 78 5 78 18 79 28 72z', p.b, p.k, `<path d="M0 74H100V80H0z" fill="${p.d}"/>`)) + an('flapr', 74, 64, blob('M78 56L99 74Q100 78 95 78 82 79 72 72z', p.b, p.k, `<path d="M0 74H100V80H0z" fill="${p.d}"/>`)))
    + an('sway', 53, 14, blob('M38 12Q44-14 72-19 77-19 74-14 66-2 68 14z', p.b, p.k, `<path d="M60-20H80V14H56Q58-6 70-18z" fill="${p.d}"/>`))
    + blob('M50 4C74 4 85 24 85 48 85 74 74 88 50 88S15 74 15 48C15 24 26 4 50 4z', p.b, p.k,
      `${shine(33, 19, 10, 5, -34, p.l)}${back ? `<path d="M0 72Q50 92 100 64V92H0z" fill="${p.d}"/>` : `<path d="M8 96V62Q30 44 50 48T92 62V96z" fill="#f6f8ff"/><path d="M0 82Q50 92 100 78V92H0z" fill="#d5dbee"/>`}<path d="M18 44q5 3 4 9M82 44q-5 3-4 9" stroke="${p.k}" stroke-width="2.800" fill="none" stroke-linecap="round"/>${back ? '' : `<path d="M24 80Q50 90 76 80M30 85Q50 91 70 85" stroke="#b9c3de" stroke-width="1.600" fill="none" stroke-linecap="round"/>`}${[[60, 14, 2.2], [67, 20, 1.6], [56, 20, 1.3], [72, 28, 1.8], [25, 34, 1.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${p.n}" opacity=".45"/>`).join('')}<path d="M36 14l7 5M41 12l-3 8" stroke="${p.l}" stroke-width="1.800" stroke-linecap="round" opacity=".8"/>`)
    + (back ? blob('M50 80Q30 78 26 60 40 58 50 68 60 58 74 60 70 78 50 80z', p.b, p.k, `<path d="M50 60H80V84H44z" fill="${p.d}"/>`, 4) : face(f, p.i, { y: 32, dx: 19, es: 0.85, my: 62, eyes: { sly: () => EYES.sly() + line('M-10-7L9-3', p.i, 3.4) }, mouth: { happy: () => open(12), joy: () => open(18), panic: () => open(22), sly: () => zig, worry: () => zig, sleep: () => zig, dead: () => `<path d="${T}" fill="#fff" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/>` } }));
};

const FUR = (() => { const n = 17, o = []; for (let i = 0; i < n * 2; i++) { const a = (i / n) * Math.PI - Math.PI / 2, j = ((i * 7) % 5) - 2, r = i % 2 ? 31 : 42 + j; o.push(`${(50 + Math.cos(a) * r).toFixed(1)} ${(38 + Math.sin(a) * r * 1.02).toFixed(1)}`); } return 'M' + o.join('L') + 'z'; })();
const fuzz = (p, f) => {
  const lid = (cut, px) => `<circle r="9" fill="#fff"/><circle cx="${px}" cy="1.600" r="4.400" fill="${INK}"/><circle cx="${px + 1.6}" cy="0" r="1.500" fill="#fff"/><path d="M-9.600 ${cut}A9.600 9.600 0 0 1 9.600 ${cut}z" fill="${p.d}"/>${line(`M-9.400 ${cut}H9.400`, p.k, 1.800)}`;
  const e = { happy: () => lid(-2.500, 0), sly: () => lid(0, 3) };
  const m = (f === 'back' ? '' : at(50 + gaze[0], 32 + gaze[1], 1.8, blink(f, (e[f] || EYES[f] || e.happy)(p.i))) + (f === 'joy' || f === 'panic' ? at(50, f === 'joy' ? 55 : 55, 0.85, MOUTH[f](p.i)) : line({ worry: 'M41 60Q50 53 59 60', dead: 'M41 58H59', sleep: 'M45 56H55' }[f] || 'M40 55Q50 62 60 55', p.i, 3.2) + (f === 'sleep' ? '' : '<path d="M51.500 58l3.500 7 3-8.500z" fill="#fff"/>')));
  return (p.z ? '' : limb('M38 70V84H31', p.n, p.k, 4) + limb('M62 70V84H69', p.n, p.k, 4) + an('flapl', 20, 46, limb('M18 46Q4 52 6 66', p.n, p.k, 4)) + an('flapr', 80, 46, limb('M82 46Q96 52 94 66', p.n, p.k, 4)))
    + blob(FUR, p.b, p.k, `<path d="M0 54Q50 84 100 44V92H0z" fill="${p.d}"/><path d="M26 22l5 6M36 13l3 7M72 24l-5 5M24 50l6-2M76 52l-6-3" stroke="${p.l}" stroke-width="3" stroke-linecap="round"/>${Array.from({ length: 34 }, (_, i) => { const a = i * 2.4, r = 9 + ((i * 7) % 24), x = 50 + Math.cos(a) * r, y = 40 + Math.sin(a) * r, k = 1 + 4.5 / r; return `<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${(50 + (x - 50) * k + 0.8).toFixed(1)} ${(40 + (y - 40) * k + 1).toFixed(1)}" stroke="${i % 3 ? p.n : p.l}" stroke-width="1.700" stroke-linecap="round" opacity=".5"/>`; }).join('')}`) + m;
};

const pine = (p, f) => {
  const leaf = (r, l, c) => `<path d="M50 24Q${50 - 8} ${24 - l * 0.5} 50 ${24 - l}Q58 ${24 - l * 0.5} 50 24z" transform="rotate(${r} 50 24)" fill="${c}" stroke="#14532d" stroke-width="3" stroke-linejoin="round"/><path d="M50 21Q48.500 ${24 - l * 0.4} 50 ${26 - l * 0.85}" transform="rotate(${r} 50 24)" stroke="#a8f0b4" stroke-width="1.500" fill="none" stroke-linecap="round" opacity=".75"/>`;
  const net = [-60, -40, -20, 0, 20, 40, 60].map((x) => `M${x} 12L${x + 80} 96M${100 - x} 12L${20 - x} 96`).join('');
  return an('sway', 50, 24, leaf(-62, 34, '#2c9a4b') + leaf(62, 34, '#2c9a4b') + leaf(-34, 41, '#37b55b') + leaf(34, 41, '#37b55b') + leaf(0, 43, '#4ccb6e'))
    + (p.z ? '' : limb('M37 80V86H33', p.n, p.k, 5) + limb('M63 80V86H67', p.n, p.k, 5))
    + blob('M50 17C70 17 81 33 81 52 81 73 69 85 50 85S19 73 19 52C19 33 30 17 50 17z', p.b, p.k, `<path d="${net}" stroke="${p.n}" stroke-width="2.400" opacity=".55"/>${[[30, 40], [50, 28], [70, 40], [30, 64], [70, 64], [50, 76], [40, 34], [60, 34], [24, 52], [76, 52], [40, 70], [60, 70]].map(([x, y]) => `<path d="M${x - 2.6} ${y}l2.600-3 2.600 3" stroke="${p.l}" stroke-width="1.700" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".65"/>`).join('')}<path d="M0 68Q50 88 100 56V92H0z" fill="${p.d}" opacity=".7"/>${shine(33, 31, 8, 4.500, -40, p.l)}`)
    + (f === 'back' ? '' : face(f, p.i, { y: 50, dx: 14, my: 66, blush: 8 }) + (() => { const q = { worry: [6, -5], panic: [2, -7], dead: [0, 0], sleep: [0, 2], sly: [-9, 2], joy: [6, -4] }[f] || [-6, 0]; return [-1, 1].map((s) => an('brow', 50, 36, `<rect x="-10" y="-3.500" width="20" height="7" rx="3" fill="${p.i}" transform="translate(${50 + s * 15} ${36 + q[1]}) rotate(${s * q[0]})"/>`, s * 0.06)).join(''); })());
};

const SUCK = [[[30, 77], [22, 80], [13, 78], [9, 71]], [[70, 77], [78, 80], [87, 78], [91, 71]], [[21, 64], [13, 63], [7, 57]], [[79, 64], [87, 63], [93, 57]], [[44, 76], [39, 83]], [[56, 76], [61, 83]]];
const octo = (p, f) => {
  const knot = (d) => `<path d="${d}" fill="#fff" stroke="${p.k}" stroke-width="3" stroke-linejoin="round"/>`;
  const legs = [['M40 60Q34 84 18 82 6 80 9 70', 11], ['M60 60Q66 84 82 82 94 80 91 70', 11], ['M30 56Q20 68 9 62 1 56 6 48', 10], ['M70 56Q80 68 91 62 99 56 94 48', 10], ['M46 62Q46 82 35 86', 11], ['M54 62Q54 82 65 86', 11]].map(([d, w], i) => an(i % 2 ? 'flapr' : 'flapl', i % 2 ? 60 : 40, 58, limb(d, p.b, p.k, w) + SUCK[i].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="${p.l}" stroke="${p.n}" stroke-width=".9"/>`).join(''), -i * 0.23)).join('');
  return legs + blob('M50-14C76-14 86 6 84 26 83 42 76 48 74 58 72 70 62 72 50 72S28 70 26 58C24 48 17 42 16 26 14 6 24-14 50-14z', p.b, p.k, `<path d="M0 56Q56 74 84 30L100 20V92H0z" fill="${p.d}"/>${shine(32, -1, 9, 4.500, -36, p.l)}<circle cx="70" cy="-3" r="3.500" fill="${p.p}"/><circle cx="62" cy="-9" r="2.200" fill="${p.p}"/><circle cx="76" cy="3" r="2" fill="${p.p}"/><circle cx="24" cy="44" r="1.800" fill="${p.p}" opacity=".7"/><circle cx="77" cy="42" r="2.200" fill="${p.p}" opacity=".6"/>`)
    + (f === 'back' ? '' : an('wag', 83, 14, knot('M83 14L97 6 95 17zM83 14L97 25 88 28z')))
    + blob('M15 9Q50 20 85 9L85.500 21Q50 32 14.500 21z', '#fff', p.k, '<path d="M20 4l8 26h9L28 4zM40 4l8 30h9L48 4zM60 4l8 28h9L68 4z" fill="#ff4f5e"/><path d="M15 20Q50 31 85 20" stroke="#1c1430" stroke-width="3" fill="none" opacity=".16"/>', 4) + (f === 'back' ? knot('M50 20L36 10 34 22zM50 20L64 10 66 22zM50 20L42 40 50 37zM50 20L60 38 52 38z') : '')
    + face(f, p.i, { y: 42, dx: 15, my: 58, blush: 9, mouth: { happy: (k) => `<circle cy="0" r="6.500" fill="${p.p}" stroke="${k}" stroke-width="3"/><circle cy="0" r="2.600" fill="${k}"/>`, sleep: (k) => `<circle cy="0" r="5" fill="${p.p}" stroke="${k}" stroke-width="3"/>` } });
};

const bunny = (p, f) => {
  const back = f === 'back', teeth = `<path d="M-5.500 1H5.500V9Q5.500 11 3.500 11H-3.500Q-5.500 11-5.500 9z" fill="#fff" stroke="${p.k}" stroke-width="2"/><path d="M0 1V10" stroke="${p.k}" stroke-width="1.800"/>`;
  const t = (d) => (k) => teeth + line(d, k, 3);
  return an('ear', 35, 34, blob('M27 38C16 20 16-18 29-18S46 14 43 36z', p.b, p.k, back ? '' : '<path d="M29 28C23 14 24-8 29.500-9S38 14 37 28z" fill="#ffa9c0"/><path d="M31 26C27 12 28-2 30-5" stroke="#ff7f9f" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>'))
    + an('ear', 65, 34, blob('M57 36C54 14 60-14 74-16 82-16 86-10 97 2 100 7 96 12 90 11 82 10 78 6 75 12 72 20 74 28 72 38z', p.b, p.k, `${back ? '' : '<path d="M64 30C62 12 66-6 73-7Q76-6 75 0 68 8 68 30z" fill="#ffa9c0"/>'}<path d="M77-14Q88-8 98 5L92 14Q84 8 76 6z" fill="${p.d}"/>`), -1.7)
    + blob('M50 24C76 24 90 40 90 60 90 80 76 88 50 88S10 80 10 60C10 40 24 24 50 24z', p.b, p.k, `<path d="M0 70Q50 94 100 60V92H0z" fill="${p.d}"/>${shine(29, 37, 8, 4.500, -34, p.l)}<path d="M44 27l3 7 4-8 4 8 3-7" fill="none" stroke="${p.l}" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/><path d="M12 72l5-2M13 78l5-3M88 72l-5-2M87 78l-5-3M40 84l3-4 3 4M54 84l3-4 3 4" stroke="${p.l}" stroke-width="2" stroke-linecap="round" fill="none" opacity=".6"/>`)
    + (back ? `<circle cx="50" cy="72" r="13" fill="#fff" stroke="${p.k}" stroke-width="3.500"/>` : '<ellipse cx="22" cy="65" rx="7" ry="4.500" fill="#ff7b9c" opacity=".75"/><ellipse cx="78" cy="65" rx="7" ry="4.500" fill="#ff7b9c" opacity=".75"/>'
      + face(f, p.i, { y: 51, dx: 17, my: 66, mouth: { happy: t('M-9-2Q-4 3 0-1 4 3 9-2'), sly: t('M-8 1Q0 3 9-3'), worry: t('M-9 3Q0-3 9 3'), sleep: t('M-6 0H6'), dead: t('M-8 1H8') } }));
};

const snail = (p, f) => {
  const back = f === 'back', skin = p.dark ? '#b9a8ea' : mix(p.b, '#fff3dc', 0.72), sk = mix(skin, INK, 0.62);
  const shell = (cx, cy) => blob(`M${cx} ${cy - 33}a33 33 0 1 1-.1 0z`, p.b, p.k, `<path d="M${cx - 40} ${cy + 14}Q${cx} ${cy + 34} ${cx + 40} ${cy + 2}V${cy + 40}H${cx - 40}z" fill="${p.d}"/><path d="M${cx + 4} ${cy + 3}a7 7 0 1 0-9 5 14 14 0 1 0-1-26 22 22 0 0 0-21 26" fill="none" stroke="${p.n}" stroke-width="5" stroke-linecap="round" opacity=".85" transform="rotate(20 ${cx} ${cy})"/>${shine(cx - 14, cy - 22, 8, 4, -34, p.l)}`);
  const chim = (x) => `<path d="M${x} 24V6H${x + 11}V24z" fill="#d9543f" stroke="${p.k}" stroke-width="3" stroke-linejoin="round"/><path d="M${x + 1.5} 13H${x + 9.5}M${x + 1.5} 18H${x + 9.5}M${x + 5.5} 9V13M${x + 3.5} 13V18M${x + 7.5} 13V18" stroke="#8f2d1f" stroke-width="1.200" opacity=".7"/><rect x="${x - 3}" y="2" width="17" height="7" rx="2" fill="#f07a5f" stroke="${p.k}" stroke-width="3"/>`;
  const win = (x, y) => `<rect x="${x}" y="${y}" width="15" height="15" rx="3" fill="#ffe27a" stroke="${p.k}" stroke-width="3"/><path d="M${x + 7.5} ${y}v15M${x} ${y + 7.5}h15" stroke="${p.k}" stroke-width="2"/><path d="M${x + 2.5} ${y + 5}l3-3" stroke="#fff" stroke-width="1.600" stroke-linecap="round"/><path d="M${x - 2} ${y + 17}H${x + 17}" stroke="${p.k}" stroke-width="3.400" stroke-linecap="round"/><path d="M${x - 1.5} ${y + 16.6}H${x + 16.5}" stroke="${p.l}" stroke-width="1.500" stroke-linecap="round"/>`;
  if (back) return limb('M32 40L25 8', skin, sk, 7) + limb('M68 40L75 8', skin, sk, 7) + `<circle cx="24" cy="4" r="10" fill="${skin}" stroke="${sk}" stroke-width="3"/><circle cx="76" cy="4" r="10" fill="${skin}" stroke="${sk}" stroke-width="3"/>` + blob('M14 88Q12 72 30 72H70Q88 72 86 88z', skin, sk) + chim(45) + shell(50, 50) + win(42, 60);
  const eye = (x, y) => { const e = { happy: 1, worry: 1, panic: 1 }[f] ? at(x, y, 1.12, EYES[f]()) : `<circle cx="${x}" cy="${y}" r="10.500" fill="${skin}"/>` + at(x, y, 0.85, (EYES[f] || EYES.happy)(INK)); return `<circle cx="${x}" cy="${y}" r="12" fill="${sk}"/>` + e; }, smoke = [0, 1.1].map((d) => `<circle class="an a-smoke" style="animation-delay:${-d}s" cx="78" cy="-2" r="5" fill="#fff" stroke="${p.k}" stroke-width="2" opacity="0"/>`).join('');
  return smoke + chim(72) + an('sway', 17, 44, limb('M17 44L13 8', skin, sk, 7) + eye(13, 2)) + an('sway', 29, 44, limb('M29 44L37 6', skin, sk, 7) + eye(38, 0), -0.9)
    + blob('M6 46Q6 34 20 34T36 46V66Q38 70 48 70H92Q100 72 96 82 94 88 86 88H18Q6 88 6 76z', skin, sk, `<path d="M0 80H100V90H0z" fill="${mix(skin, INK, 0.16)}"/><path d="M24 84h5M36 84h5M48 84h5M60 84h5M72 84h5M84 84h4" stroke="${sk}" stroke-width="1.800" stroke-linecap="round" opacity=".5"/>`)
    + shell(64, 46) + win(68, 54) + at(20, 54, 0.85, (MOUTH[f] || MOUTH.happy)(INK)) + (f === 'panic' ? '' : '<ellipse cx="11" cy="60" rx="3.500" ry="2.500" fill="#ff7b9c" opacity=".7"/>');
};

const cooker = (p, f) => {
  const st = (x, y) => `<path d="M${x} ${y}q-5-6 0-11t0-11" fill="none" stroke="${p.k}" stroke-width="7.500" stroke-linecap="round"/><path d="M${x} ${y}q-5-6 0-11t0-11" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round"/>`;
  return (f === 'sleep' ? '' : an('steam', 27, 6, st(27, 6)) + an('steam', 75, 4, st(75, 4), -0.8))
    + `<rect x="0" y="42" width="16" height="13" rx="5" fill="#2c2f45" stroke="${p.k}" stroke-width="3"/><rect x="84" y="42" width="16" height="13" rx="5" fill="#2c2f45" stroke="${p.k}" stroke-width="3"/>`
    + (p.z ? '' : '<rect x="20" y="82" width="12" height="7" rx="3" fill="#2c2f45"/><rect x="68" y="82" width="12" height="7" rx="3" fill="#2c2f45"/>')
    + an('lid', 14, 34, `<rect x="42" y="0" width="16" height="13" rx="5" fill="#2c2f45" stroke="${p.k}" stroke-width="3"/>` + blob('M10 34Q12 11 50 11T90 34z', '#dfe5f1', p.k, '<path d="M60 8Q86 14 92 36H70Q72 18 60 8z" fill="#b6bfd4"/><path d="M22 28Q27 18 40 16" stroke="#fff" stroke-width="4.500" fill="none" stroke-linecap="round"/><path d="M50 13Q53 22 52 34M36 15Q31 24 31 34" stroke="#fff" stroke-width="1.500" fill="none" opacity=".55"/><path d="M12 32H88" stroke="#8b97b8" stroke-width="2.500" opacity=".6"/>'))
    + blob('M11 34H89V70Q89 85 74 85H26Q11 85 11 70z', p.b, p.k, `<path d="M0 72Q50 88 100 62V92H0z" fill="${p.d}"/><path d="M19 42V62" stroke="${p.l}" stroke-width="5" stroke-linecap="round"/><path d="M19 67V69" stroke="${p.l}" stroke-width="5" stroke-linecap="round"/><path d="M14 76H86" stroke="${p.k}" stroke-width="1.800" opacity=".35"/><rect x="24" y="71" width="16" height="8" rx="2.500" fill="#fff" opacity=".9"/><path d="M27 74H37M27 76.500H33" stroke="${p.n}" stroke-width="1.300" stroke-linecap="round"/>`)
    + `<rect x="7" y="30" width="86" height="7.500" rx="3.700" fill="#f4f6fc" stroke="${p.k}" stroke-width="3"/>`
    + (f === 'back' ? `<path d="M50 60Q50 76 66 74T84 88" fill="none" stroke="#2c2f45" stroke-width="5" stroke-linecap="round"/><rect x="41" y="50" width="18" height="13" rx="4" fill="#2c2f45"/>`
      : `<circle cx="78" cy="75" r="3.600" fill="${f === 'sleep' ? '#6b6f85' : '#ff9d2e'}" stroke="${p.k}" stroke-width="2"/>` + face(f, p.i, { y: 52, dx: 15, my: 66, blush: 9 }));
};

const SCALE = { 15: 0.9 };
const DRAW = { 8: cat, 9: robot, 10: cactus, 11: boba, 12: shark, 13: fuzz, 14: pine, 15: octo, 16: bunny, 17: snail, 18: cooker };

const fit = (k, inner) => `<g transform="translate(${(50 * (1 - k)).toFixed(2)} ${(88 * (1 - k)).toFixed(2)}) scale(${k})">${inner}</g>`;
// 新角色縮到 94%，外框才不會在賽車和爆破戰的畫布上被切掉
/** 一個顏色配出整組：b 主色、d 陰影、k 外框、l 反光、p 淺色、n 深色花紋、i 臉部線條 */
export function palette(c = 0, color) {
  const b = color || COLORS[c] || COLORS[0], dark = lum(b) < 0.24;
  return { b, dark, d: mix(b, INK, 0.2), k: dark ? mix(b, '#ffffff', 0.42) : mix(b, INK, 0.62), l: mix(b, '#ffffff', 0.62), p: mix(b, '#ffffff', 0.4), n: dark ? mix(b, '#ffffff', 0.2) : mix(b, INK, 0.36), i: dark ? '#e9dcff' : INK };
}
/** face: happy worry panic sleep dead sly joy back（背面）。bare：拿掉自帶的手腳（body.js 會另外畫身體）；look：[x, y] 臉往哪邊偏 */
export function slimeSVG(c = 0, { hat = 0, face: f = 'happy', color, bare, look } = {}) {
  const p = palette(c, color); p.z = bare; gaze = look || [0, 0];
  const out = `<svg class="slime" style="--t:${-((uid * 0.73) % 4).toFixed(2)}s" viewBox="0 -20 100 112" aria-hidden="true">${DRAW[hat] ? fit(SCALE[hat] || 0.94, DRAW[hat](p, f)) : slime(p, f, hat)}</svg>`; gaze = [0, 0]; return out;
}
