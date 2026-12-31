// 共用的身體和動作：給每個角色一副身體、手腳和工具，畫在畫布上。
// 用法：figure(g, 玩家, { x, y, s, act, dir, at, st })。(x, y) 是腳的位置，s 是身高（像素），其他見下面。
// 想加動作：在 ACT 加一個函式，回傳手腳的位置，需要道具就在 fx 裡畫。單位：身高 = 100，腳在 (0, 0)，往上是負的。
import { slimeSVG, palette } from './chars.js';
import { img, dpr } from './live.js';

const { sin, cos, abs, max, min, floor, round, PI, hypot } = Math, INK = '#1c1430', cl = (v) => max(0, min(1, v)), mixp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

// ---------- 圖：SVG 先轉成點陣再畫，手機每一格就不用重新解析 ----------
const cache = new Map();
function sprite(key, make, box, px) {
  let q = cache.get(key); if (!q) cache.set(key, (q = { i: img(make(), box, px) })); if (q.c) return q.c; const i = q.i; if (!i.complete || !i.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); return (q.c = c);
}
/** 把一張 SVG 圖做成可以交給 hold、item 的圖 */
export const shot = (key, make, box = '0 0 100 100', px = 160) => sprite(key, make, box, px);
const LOOK = { d: [0, 3], r: [7, 1], u: [0, 0] };
const head = (P, face, dir, px) => sprite(`hd${P.c}/${P.hat}/${dir === 'u' ? 'back' : face}/${dir}/${px}`, () => slimeSVG(P.c, { hat: P.hat, face: dir === 'u' ? 'back' : face, bare: 1, look: LOOK[dir] }), '0 -20 100 112', px);
const O = `stroke="${INK}" stroke-width="4" stroke-linejoin="round"`;
/** 道具：[SVG, 握把位置 x, y]，畫布 100×100，握把朝左、前端朝右 */
const TOOL = {
  knife: [`<path d="M-16 34H40V48H-14Q-20 48-20 41-20 34-16 34z" fill="#a5562a" ${O}/><path d="M34 26H94Q99 26 98 32L94 62Q92 72 82 72H34z" fill="#f3f7ff" ${O}/><path d="M35 58H94Q92 71 82 71H35z" fill="#9fb0d6"/><circle cx="88" cy="35" r="4" fill="${INK}"/>`, 4, 41, '-22 -10 124 124'],
  spat: [`<path d="M4 50H64" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="M4 50H64" stroke="#e08a3c" stroke-width="7" stroke-linecap="round"/><path d="M60 34H88Q98 36 98 50T88 66H60z" fill="#dfe6f5" ${O}/><path d="M70 42V58M80 42V58" stroke="#8b97b8" stroke-width="4" stroke-linecap="round"/>`, 14, 50],
  ladle: [`<path d="M4 50H70" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M4 50H70" stroke="#dfe6f5" stroke-width="6" stroke-linecap="round"/><circle cx="80" cy="54" r="17" fill="#dfe6f5" ${O}/><circle cx="80" cy="54" r="10" fill="#f0a35a"/>`, 14, 50],
  bask: [`<path d="M4 50H44" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="M4 50H44" stroke="#e0243c" stroke-width="7" stroke-linecap="round"/><path d="M40 32H98L90 76H48z" fill="#ffffff66" ${O}/><path d="M52 34l4 40M66 34v40M82 34l-3 40M44 54H94" stroke="#6d7890" stroke-width="3"/>`, 14, 50],
  sponge: [`<rect x="14" y="28" width="72" height="46" rx="12" fill="#ffd23f" ${O}/><path d="M16 56H84V62Q84 72 74 72H26Q16 72 16 62z" fill="#2fae5f"/><circle cx="34" cy="42" r="5" fill="#d9a40a"/><circle cx="56" cy="40" r="4" fill="#d9a40a"/><circle cx="70" cy="47" r="4" fill="#d9a40a"/>`, 50, 40],
  brush: [`<path d="M4 44H58" stroke="${INK}" stroke-width="17" stroke-linecap="round"/><path d="M4 44H58" stroke="#3b86ff" stroke-width="10" stroke-linecap="round"/><rect x="50" y="32" width="46" height="20" rx="6" fill="#3b86ff" ${O}/><path d="M56 53v20M66 53v22M76 53v22M88 53v20" stroke="#e9eefb" stroke-width="7" stroke-linecap="round"/>`, 14, 44],
  plate: ['<ellipse cx="50" cy="52" rx="46" ry="37" fill="#aab3cc"/><ellipse cx="50" cy="48" rx="46" ry="37" fill="#fff"/><ellipse cx="50" cy="48" rx="31" ry="24" fill="#e3e8f6"/>', 50, 50],
  wok: [`<path d="M2 50H30" stroke="${INK}" stroke-width="17" stroke-linecap="round"/><path d="M2 50H30" stroke="#8a5a34" stroke-width="9" stroke-linecap="round"/><circle cx="62" cy="50" r="36" fill="#14121f"/><circle cx="62" cy="48" r="34" fill="#2d3042"/><circle cx="62" cy="50" r="27" fill="#4b5070"/><path d="M42 36Q52 24 68 25" stroke="#7d85a8" stroke-width="4" fill="none" stroke-linecap="round"/>`, 10, 50],
  tank: [`<path d="M38 20V10H62" stroke="${INK}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="26" y="18" width="48" height="76" rx="18" fill="#e0243c" ${O}/><rect x="28" y="46" width="44" height="22" fill="#fff"/><path d="M36 30Q36 25 42 25" stroke="#ff8b98" stroke-width="6" fill="none" stroke-linecap="round"/>`, 50, 50],
  horn: [`<path d="M8 50H40" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="M34 40L92 22V78L34 60z" fill="#3a3f5c" ${O}/>`, 14, 50],
};
/** 道具。s 是道具大小（跟身體同單位），flip 上下翻 */
function tool(g, k, x, y, rot, s, flip = 1) { const T = TOOL[k], c = sprite('tl' + k, () => T[0], T[3] || '0 0 100 100', 160); if (!c) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(1, flip); const [bx, by, bw] = T[3] ? T[3].split(' ').map(Number) : [0, 0, 100], v = s / 100; g.drawImage(c, (bx - T[1]) * v, (by - T[2]) * v, bw * v, bw * v); g.restore(); }
const pic = (g, i, x, y, s, rot = 0) => { if (!i) return; if (i.complete === false || i.naturalWidth === 0) return; g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(i, -s / 2, -s / 2, s, s); g.restore(); };
const dot = (g, x, y, r, c, a = 1) => { if (r <= 0 || a <= 0) return; g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; };
/** 冒出來再消失的小點：f(第幾顆, 0→1 的進度) */
const puff = (n, T, dur, f) => { for (let i = 0; i < n; i++) { const p = (T / dur + i / n) % 1; f(i, p, floor(T / dur + i / n)); } };
const rnd = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5; return v - floor(v); };

/* ---------- 動作 ----------
   e：{ T 秒, W 施力點 [x, y], dir, o }。回傳：L、R 手的位置；fl、fr 腳；y 身體上下；lean 身體前傾；sq 壓扁；
   fx(g) 畫在最上面；under(g) 畫在手的下面 */
const side = (e, r, u) => (e.dir === 'r' ? r : u), REST = { L: [-24, -15], R: [24, -15], fl: [-10, 0], fr: [10, 0], y: 0, lean: 0, sq: 0 };
const steam = (g, x, y, T, c = '#ffffff') => puff(3, T, 1.3, (i, p) => dot(g, x + sin(p * 6 + i * 2) * 5 + (i - 1) * 9, y - p * 30, 4 + p * 7, c, 0.5 * (1 - p)));
export const ACT = {
  idle: (e) => { const b = sin(e.T * 2.6) * 1.3; return { y: b, L: [-24, -15 + b], R: [24, -15 + b] }; },
  walk: (e) => { const a = e.T * 15, s = sin(a), up = abs(cos(a)); return side(e,
    { fl: [-4 - s * 13, -max(0, cos(a)) * 9], fr: [4 + s * 13, -max(0, -cos(a)) * 9], L: [-10 + s * 17, -18 - abs(s) * 3], R: [10 - s * 17, -18 - abs(s) * 3], y: -up * 4, lean: 5 },
    { fl: [-10, -max(0, s) * 11], fr: [10, -max(0, -s) * 11], L: [-24, -16 - s * 7], R: [24, -16 + s * 7], y: -up * 4, lean: s * 2.5 }); },
  /** 端東西：o.hold 是圖。加在走路或站著的動作上 */
  hold: (e, base) => { const w = base.y || 0, c = e.dir === 'r' ? [18, -22 + w] : e.dir === 'u' ? [0, -100 + w] : [0, -18 + w], z = e.o.big || 56; return { ...base, L: [c[0] - z * 0.42, c[1] + 6], R: [c[0] + z * 0.42, c[1] + 6], fx: (g) => { dot(g, c[0], c[1] - 2, z * 0.44, INK, 0.3); pic(g, e.o.hold, c[0], c[1] - 5, z, sin(e.T * 7.5) * (base.fl ? 0.05 : 0)); } }; },
  /** 伸手拿、放 */
  reach: (e) => ({ L: [e.W[0] * 0.62 - side(e, 4, 13), e.W[1] * 0.7 - 8], R: [e.W[0] * 0.62 + side(e, 4, 13), e.W[1] * 0.7 - 8], lean: side(e, 8, 0) }),
  chop: (e) => { const n = e.T * 4.3, p = n % 1, h = 27 * (p < 0.5 ? sin(p * PI) : p < 0.66 ? 1 - (p - 0.5) / 0.16 : 0), [x, y] = e.W, i = floor(n) % 4, dx = side(e, -8, 10) - i * side(e, -4, 6), hit = p > 0.62 ? (p - 0.62) / 0.38 : -1, dn = side(e, 1, -1);
    return { R: [x + dx - 24 * dn, y - 7 - h], L: side(e, [x - 22, y + 13], [x - 25, y + 3]), y: hit >= 0 ? 2.5 * (1 - hit) : -h * 0.1, lean: side(e, 7, 0), sq: hit >= 0 ? 0.05 * (1 - hit) : 0,
      fx: (g) => { tool(g, 'knife', x + dx - 24 * dn, y - 7 - h, side(e, 0.1 - h * 0.017, PI - 0.1 + h * 0.017), 54, dn); if (hit >= 0) for (let j = 0; j < 5; j++) { const a = -PI * (0.12 + 0.19 * j), r = 12 + hit * 28; dot(g, x + cos(a) * r, y + 4 + sin(a) * r * 0.9 + hit * hit * 22, 4.4 - hit * 2, e.o.tint || (j % 2 ? '#fff6d8' : '#9ed65a'), 1 - hit * 0.8); } } }; },
  /** 炒：甩鍋讓菜飛起來，鏟子跟著翻。o.item 是鍋裡的東西 */
  fry_pan: (e) => { const [x, y] = e.W, q = (e.T * 1.25) % 1, toss = q < 0.55 ? q / 0.55 : -1, up = toss >= 0 ? sin(toss * PI) : 0, a = e.T * 13, jx = (toss >= 0 ? sin(toss * PI * 2) * 6 : sin(a) * 3), jy = toss >= 0 ? -up * 5 : 0, dn = side(e, 1, -1), sx = x + cos(a) * 10 + 4 * dn, sy = y - 4 + sin(a) * 5 - up * 12;
    return { L: [x - 40 + jx, y + jy], R: [sx - 34 * dn, sy - 17], y: -up * 3, lean: side(e, 6, sin(a) * 1.5), under: (g) => { dot(g, x - 3, y + 14, 17 + sin(e.T * 31) * 2, '#ff7a1f', 0.55); tool(g, 'wok', x - 40 + jx, y + jy, up * -0.16, 82); },
      fx: (g) => { tool(g, 'spat', sx - 34 * dn, sy - 17, side(e, 0.42, PI - 0.42), 54, dn); pic(g, e.o.item, x + jx, y - 3 + jy - up * 36, 44, toss >= 0 ? toss * 6.3 : sin(a) * 0.12); if (toss >= 0) for (let j = 0; j < 5; j++) dot(g, x + (j - 2) * 11 + sin(j * 9) * 4, y - 6 - sin(cl(toss * 1.1) * PI) * (26 + ((j * 13) % 22)), 3.6, ['#ffd23f', '#8bd450', '#ff8a5c'][j % 3], toss < 0.95 ? 1 : 0); steam(g, x, y - 16, e.T); } }; },
  /** 煮湯：湯勺繞圈，偶爾舀起來 */
  fry_pot: (e) => { const [x, y] = e.W, q = (e.T * 0.55) % 1, lift = q > 0.68 ? sin(((q - 0.68) / 0.32) * PI) : 0, a = e.T * 6.5, dn = side(e, 1, -1), tx = x + cos(a) * 13 * (1 - lift), ty = y - 4 + sin(a) * 7 * (1 - lift) - lift * 26;
    return { R: [tx - 30 * dn, ty - 26], L: side(e, [x - 32, y + 12], [x - 30, y + 4]), y: -lift * 2, lean: side(e, 6, cos(a) * 2), under: (g) => { pic(g, e.o.item, x, y - 4 + sin(e.T * 5) * 2, 40, sin(e.T * 2) * 0.3); }, fx: (g) => { tool(g, 'ladle', tx - 30 * dn, ty - 26, side(e, 0.72, PI - 0.72), 56, dn); if (lift > 0.1) dot(g, tx + 2, ty + 12 + (1 - lift) * 14, 3.4, '#f0a35a'); steam(g, x - 4, y - 16, e.T); steam(g, x + 12, y - 18, e.T + 0.6); } }; },
  /** 炸：炸籃上下抖，油花亂噴 */
  fry_fry: (e) => { const [x, y] = e.W, q = (e.T * 0.9) % 1, up = q > 0.6 ? sin(((q - 0.6) / 0.4) * PI) : 0, sh = up > 0.3 ? sin(e.T * 45) * 2.5 : 0, dn = side(e, 1, -1), bx = x - 32 * dn + sh, by = y - 10 - up * 24;
    return { R: [bx, by], L: side(e, [bx - 6, by + 9], [x - 30, y + 9]), y: -up * 3, lean: side(e, 5 + up * 2, 0), fx: (g) => { pic(g, e.o.item, bx + 34 * dn, by + 2, 34, sh * 0.03); tool(g, 'bask', bx, by, side(e, 0, PI), 62, dn); puff(7, e.T, 0.55, (i, p, n) => { const a = -PI * (0.1 + 0.8 * rnd(i, n)); dot(g, x + cos(a) * p * 34, y + 6 + sin(a) * p * 32 + p * p * 20, 3.4 * (1 - p * 0.5), i % 2 ? '#ffd23f' : '#fff1a8', 1 - p); }); steam(g, x, y - 16, e.T); } }; },
  /** 洗碗：一手拿盤，一手海綿畫圈 */
  wash: (e) => { const [x, y] = e.W, a = e.T * 11, dn = side(e, 1, -1), w = sin(e.T * 3) * 0.12, sx = x + cos(a) * 11, sy = y - 13 + sin(a) * 8;
    return { L: side(e, [x - 22, y + 4], [x - 27, y - 6]), R: [sx - 5 * dn, sy - 5], y: sin(a) * 1, lean: side(e, 6, sin(a) * 1.5), under: (g) => tool(g, 'plate', x, y - 9, w, 58), fx: (g) => { tool(g, 'sponge', sx, sy, w + sin(a) * 0.2, 28); puff(7, e.T, 1.2, (i, p, n) => { const r = 3 + rnd(i, 3) * 5; g.globalAlpha = 1 - p * p; g.lineWidth = 1.8; g.strokeStyle = '#fff'; g.fillStyle = '#bfeaff99'; g.beginPath(); g.arc(x + (rnd(i, n) - 0.5) * 50 + sin(p * 8 + i) * 4, y - 4 - p * 42, r, 0, 7); g.fill(); g.stroke(); g.globalAlpha = 1; }); } }; },
  /** 滅火：抱著滅火器噴 */
  out: (e) => { const [x, y] = e.W, sh = sin(e.T * 60) * 1.3, l = hypot(x, y + 28), ux = x / l, uy = (y + 28) / l, nx = ux * 38 + sh, ny = -28 + uy * 38 + sh, a = Math.atan2(uy, ux);
    return { R: [nx, ny], L: e.dir === 'r' ? [-2, -20] : [-19, -20], y: abs(sh), lean: side(e, -5, 0), under: (g) => { const c = e.dir === 'r' ? [-9, -21] : [-22, -22]; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(c[0] + 4, c[1] - 17); g.quadraticCurveTo((c[0] + nx) / 2, min(c[1], ny) - 26, nx, ny); g.stroke(); tool(g, 'tank', c[0], c[1], 0.06, 40); },
      fx: (g) => { puff(14, e.T, 0.5, (i, p, n) => { const s = (rnd(i, n) - 0.5) * 30 * p, r = l - 38; dot(g, nx + ux * (10 + p * r) - uy * s, ny + uy * (10 + p * r) + ux * s, 4 + p * 13, i % 3 ? '#fff' : '#d4e4ff', 0.95 - p * 0.7); }); tool(g, 'horn', nx, ny, a, 34); } }; },
  /** 刷焦掉的鍋子 */
  clean: (e) => { const [x, y] = e.W, s = sin(e.T * 19), dn = side(e, 1, -1), bx = x + s * 13;
    return { R: [bx - 24 * dn, y - 13], L: side(e, [x - 24, y + 15], [x - 28, y + 4]), y: abs(s), lean: side(e, 6 + s * 2, s * 3), fx: (g) => { tool(g, 'brush', bx - 24 * dn, y - 13, side(e, 0.15, PI - 0.15), 48, dn); puff(6, e.T, 0.5, (i, p, n) => { const a = -PI * rnd(i, n); dot(g, x + cos(a) * p * 36, y + sin(a) * p * 24 + p * p * 16, 3.6, i % 2 ? '#2a2428' : '#e9f6ff', 1 - p); }); } }; },
  /** 蹲下放東西，雙手往前推到地上 */
  plant: (e) => ({ L: side(e, [12, -3], [-10, e.dir === 'u' ? -30 : 4]), R: side(e, [26, -3], [10, e.dir === 'u' ? -30 : 4]), y: 7, sq: 0.13, lean: side(e, 9, 0), fl: [-13, 0], fr: [13, 0] }),
  /** 往前丟。o.p 是進度 0→1 */
  toss: (e) => { const p = cl(e.o.p ?? 1), a = -PI * (1.05 - 0.95 * p); return { R: side(e, [2 + cos(a) * 32, -42 + sin(a) * 34], [17, -34 - sin(p * PI) * 44]), L: side(e, [20 - p * 34, -30], [-17, -34 - sin(p * PI) * 44]), y: -sin(p * PI) * 6, lean: side(e, -8 + p * 18, 0), fl: [-13, 0], fr: [13, -sin(p * PI) * 8] }; },
  kick: (e) => ({ fr: side(e, [27, -13], [7, 9]), fl: [-8, 0], L: [-26, -34], R: [22, -38], lean: side(e, -8, 0), y: -2 }),
  /** 被黏住：手腳亂揮 */
  stuck: (e) => { const a = e.T * 17, k = e.o.k ?? 1; return { L: [-30 - sin(a) * 3 * k, -40 - cos(a) * 20 * k], R: [30 + cos(a) * 3 * k, -40 + cos(a) * 20 * k], fl: [-13 + sin(a) * 6 * k, -max(0, sin(a)) * 10 * k], fr: [13 + sin(a) * 6 * k, -max(0, -sin(a)) * 10 * k], y: -3 - abs(sin(a)) * 2, lean: sin(a * 0.5) * 6 * k }; },
  /** 拉繩子：at 是繩子去的方向，o.k 用多少力（0 只是握著，1 兩手輪流用力拉、身體往後倒），o.walk 邊走邊拉 */
  pull: (e) => { const k = e.o.k ?? 1, up = cl((-30 - e.W[1]) / 60), C = side(e, [7 + up * 13, -29], [up * 24, e.dir === 'u' ? -36 : -24]), l = hypot(e.W[0] - C[0], e.W[1] - C[1]) || 1, v = [(e.W[0] - C[0]) / l, (e.W[1] - C[1]) / l], s = sin(e.T * 9) * 8 * k, a = 15 + s, b = 31 - s, n = side(e, 0, 4);
    return { L: [C[0] + v[0] * a - n, C[1] + v[1] * a], R: [C[0] + v[0] * b + n, C[1] + v[1] * b], lean: -v[0] * 11 * k, y: k * (2 + sin(e.T * 9) * 1.5), fl: [-13 - max(0, -v[0]) * 5 * k, 0], fr: [13 + max(0, v[0]) * 5 * k, 0], sq: 0.04 * k, ...(e.o.walk && (({ fl, fr, y }) => ({ fl, fr, y }))(ACT.walk(e))) }; },
  /** 打氣筒：o.p 是這一下壓到哪（0→1），at 是管子接到哪裡 */
  pump: (e) => { const p = cl(e.o.p ?? 1), d = sin(p * PI), hy = -39 + d * 19, x = 29; return { L: [x - 8, hy], R: [x + 8, hy], y: d * 6, lean: 5 + d * 4, sq: d * 0.06, fl: [-9, 0], fr: [10, 0], under: (g) => {
    g.lineCap = 'round'; for (const [c, w] of [[INK, 7], ['#ff8427', 3]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x + 5, -5); g.bezierCurveTo(x + 22, 8, e.W[0] - 20, 8, e.W[0], e.W[1]); g.stroke(); }
    for (const [c, w] of [[INK, 8], ['#dfe6f5', 3.5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, hy); g.lineTo(x, -18); g.stroke(); } for (const [c, w] of [[INK, 9], ['#e0243c', 4.5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - 13, hy); g.lineTo(x + 13, hy); g.stroke(); }
    g.fillStyle = INK; g.fillRect(x - 9, -25, 18, 26); g.fillStyle = '#3b86ff'; g.fillRect(x - 6, -22, 12, 20); g.fillStyle = INK; g.fillRect(x - 15, -3, 30, 5); } }; },
  /** 釣竿：o.k 收線的力道，左手轉捲線器。竿子由遊戲自己畫（mid 會拿到手的位置） */
  rod: (e) => { const k = e.o.k ?? 0, a = e.T * 16 * (k > 0 ? 1 : 0); return { R: [17 - k * 4, -28 - k * 6], L: [25 - k * 4 + cos(a) * 5, -21 - k * 6 + sin(a) * 5], lean: -k * 9, y: abs(sin(e.T * 9)) * k * 2 }; },
  joy: (e) => { const b = abs(sin(e.T * 9)); return { L: [-29, -72 - b * 7], R: [29, -72 - b * 7], y: -b * 9, fl: [-11, -b * 7], fr: [11, -b * 7], sq: -0.04 * b }; },
};

// ---------- 畫 ----------
const WEAR = {
  apron: (g, b) => { if (b) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(-17, -22); g.lineTo(17, -22); g.moveTo(0, -22); g.lineTo(-6, -13); g.moveTo(0, -22); g.lineTo(6, -13); g.stroke(); } else { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-9, -36); g.lineTo(9, -36); g.lineTo(14, -10); g.quadraticCurveTo(0, -5, -14, -10); g.closePath(); g.fill(); g.fillStyle = '#ff5a4d'; g.fillRect(-6, -21, 12, 6.5); } },
  vest: (g, b) => { g.fillStyle = '#ff8427'; g.beginPath(); g.moveTo(-15, -37); g.lineTo(15, -37); g.lineTo(18, -12); g.lineTo(-18, -12); g.closePath(); g.fill(); g.fillStyle = '#fff3a0'; g.fillRect(-18, -24, 36, 5); if (!b) { g.fillStyle = INK; g.fillRect(-1.5, -36, 3, 24); } },
};
function seg(g, a, b, bend, c, k, w) { const mx = (a[0] + b[0]) / 2 + bend[0], my = (a[1] + b[1]) / 2 + bend[1]; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(mx, my, b[0], b[1]); g.lineCap = 'round'; g.strokeStyle = k; g.lineWidth = w + 5.6; g.stroke(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
const hand = (g, p, c, k) => { g.beginPath(); g.arc(p[0], p[1], 7.6, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 2.8; g.strokeStyle = k; g.stroke(); };
const PAL = {};
/**
 * P：{ c, hat }。o：x, y 腳的位置；s 身高；t 毫秒；act 動作名稱；dir 'd' 朝鏡頭 'u' 背對 'l' 'r'；
 * at 施力點（像素，相對於腳）；face 表情；wear 'apron' 'vest'；hold 雙手端著的圖；aside 另一隻手拿著的圖；item 鍋子裡的圖；tint 碎屑顏色；
 * st 每個角色自己的 {}，換動作時手才會滑順；px 頭的解析度；rot 整個人傾斜；bare 不畫腳下的影子；
 * mid(L, R) 在身體和手之間插畫東西，例如手裡的繩子、釣竿，L、R 是兩手的畫布座標。回傳 { L, R }
 */
export function figure(g, P, o) {
  const flip = o.dir === 'l' ? -1 : 1, dir = o.dir === 'l' ? 'r' : o.dir || 'd', u = o.s / 100, T = (o.t || 0) / 1000, p = (PAL[P.c] ||= palette(P.c)), W = o.at ? [(o.at[0] / u) * flip, o.at[1] / u] : dir === 'r' ? [70, -30] : dir === 'u' ? [0, -110] : [0, 30];
  const e = { T, W, dir, o, P }; let q = (ACT[o.act] || ACT.idle)(e); if (o.hold) q = ACT.hold(e, q); q = { ...REST, ...q }; if (o.aside) q.L = dir === 'r' ? [-24, -18 + q.y] : [-28, -18 + q.y];
  // 換動作時從上一個姿勢滑過去
  const st = o.st, k = (o.act || 'idle') + dir + flip + (o.hold ? 1 : 0); if (st) { if (st.k !== k) { st.from = st.k ? st.now : null; st.k = k; st.t = o.t; } if (st.from) { const f = cl((o.t - st.t) / 130); if (f >= 1) st.from = null; else for (const j of ['L', 'R', 'fl', 'fr']) q[j] = mixp(st.from[j], q[j], f); } st.now = { L: q.L, R: q.R, fl: q.fl, fr: q.fr }; }
  const hc = p.dark ? '#8f82c9' : p.p, back = dir === 'u', by = q.y, lx = q.lean, sL = [-15 + lx * 0.6, -31 + by], sR = [15 + lx * 0.6, -31 + by];
  const base = o.mid && g.getTransform(); g.save(); g.translate(o.x, o.y); if (o.rot) g.rotate(o.rot); g.scale(u * flip, u); g.lineJoin = 'round'; if (o.a != null) g.globalAlpha = o.a;
  if (!o.bare) { g.fillStyle = '#0000003d'; g.beginPath(); g.ellipse(0, 1, 25, 7, 0, 0, 7); g.fill(); }
  // 腳
  for (const [f, hip] of [[q.fl, -8], [q.fr, 8]]) { seg(g, [hip + lx * 0.3, -14 + by], [f[0], f[1] - 5], [0, 0], p.b, p.k, 8); g.beginPath(); g.ellipse(f[0] + (dir === 'r' ? 3 : 0), f[1] - 4, 8.4, 5.6, 0, 0, 7); g.fillStyle = p.n; g.fill(); g.lineWidth = 2.8; g.strokeStyle = p.k; g.stroke(); }
  const arm = (s, h, sgn) => seg(g, s, h, dir === 'r' ? [-2, 7] : [sgn * (back ? 13 : 7), back ? 4 : 6], p.b, p.k, 7.5);
  if (back) { q.under?.(g); arm(sL, q.L, -1); arm(sR, q.R, 1); } else if (dir === 'r') arm(sL, q.L, -1);
  // 身體
  g.save(); g.translate(lx * 0.4, by); const w = 1 + q.sq; g.scale(w, 1 / w); g.beginPath(); g.moveTo(-14, -40); g.lineTo(14, -40); g.quadraticCurveTo(21, -26, 20, -14); g.quadraticCurveTo(19, -7, 9, -7); g.lineTo(-9, -7); g.quadraticCurveTo(-19, -7, -20, -14); g.quadraticCurveTo(-21, -26, -14, -40); g.closePath(); g.lineWidth = 5; g.strokeStyle = p.k; g.stroke(); g.fillStyle = p.b; g.fill(); if (dir === 'r' && o.wear) g.translate(5, 0); WEAR[o.wear]?.(g, back); g.restore();
  // 頭
  const im = head(P, o.face || 'happy', dir, o.px || 192); if (im) { g.save(); g.translate(lx, -30 + by); if (dir === 'r') g.rotate(lx * 0.012); g.scale(0.82 * w, 0.82 / w); if (P.hat === 17 && dir === 'r') g.scale(-1, 1); g.drawImage(im, -50, -108, 100, 112); g.restore(); }
  if (!back) { q.under?.(g); if (dir !== 'r') arm(sL, q.L, -1); arm(sR, q.R, 1); }
  const wp = (h) => { const x = h[0] * u * flip, y = h[1] * u, c = cos(o.rot || 0), n = sin(o.rot || 0); return [o.x + x * c - y * n, o.y + x * n + y * c]; }, hands = { L: wp(q.L), R: wp(q.R) };
  if (o.mid) { g.save(); g.setTransform(base); o.mid(hands.L, hands.R); g.restore(); }
  if (o.act === 'wash' || o.hold) { q.fx?.(g); hand(g, q.L, hc, p.k); hand(g, q.R, hc, p.k); } else { hand(g, q.L, hc, p.k); q.fx?.(g); hand(g, q.R, hc, p.k); }
  if (o.aside) { pic(g, o.aside, q.L[0] - 5, q.L[1] - 7, 44); hand(g, [q.L[0] + 5, q.L[1] + 5], hc, p.k); }
  g.restore(); return hands;
}
/** 依移動方向決定面向；幾乎沒動就維持原本的 */
export const facing = (dx, dy, old = 'd') => (abs(dx) + abs(dy) < 1e-3 ? old : abs(dx) >= abs(dy) * 0.9 ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u');
/** 給用 HTML 排版的遊戲：一塊放得下一個角色的小畫布。w、hh 是 CSS 像素；play(P, o) 每格呼叫，o 同 figure（x、y、s 預設站在底部中間） */
export function actor(w, hh, cls = '') {
  const el = document.createElement('canvas'), g = el.getContext('2d'); el.className = cls; const st = {}; let was = 0;
  const size = (a, b) => { const d = (was = dpr()); w = a; hh = b; el.width = round(a * d); el.height = round(b * d); el.style.width = a + 'px'; el.style.height = b + 'px'; g.setTransform(d, 0, 0, d, 0, 0); }; size(w, hh);
  return { el, size, play(P, o) { if (was !== dpr()) size(w, hh); g.clearRect(0, 0, w, hh); figure(g, P, { x: w / 2, y: hh - 4, s: hh * 0.8, t: performance.now(), st, ...o }); } };
}
