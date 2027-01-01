// 共用的動作：史萊姆在遊戲場上怎麼跳、怎麼切菜煮菜、怎麼慶祝，畫在畫布上。
// 史萊姆（hat 0–7）整隻就是身體，沒有手腳，看 SOFT；停用的角色（hat 8 之後）有身體和手腳，看 ACT。
// 用法：figure(g, 玩家, { x, y, s, act, dir, at, st })。(x, y) 是腳的位置，s 是身高（像素），其他見下面。
// 想加動作：在 ACT 加一個函式，回傳手腳的位置，需要道具就在 fx 裡畫。單位：身高 = 100，腳在 (0, 0)，往上是負的。
import { slimeSVG, palette } from './chars.js';
import { img, dpr, lite } from './live.js';
import { shadow, tone, mote, alpha, glow } from './fx.js';

const { sin, cos, abs, max, min, floor, round, PI, hypot } = Math, INK = '#1c1430', cl = (v) => max(0, min(1, v)), mixp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

// ---------- 圖：SVG 先轉成點陣再畫，手機每一格就不用重新解析 ----------
const cache = new Map();
function sprite(key, make, box, px) {
  let q = cache.get(key); if (!q) cache.set(key, (q = { i: img(make(), box, px) })); if (q.c) return q.c; const i = q.i; if (!i.complete || !i.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); return (q.c = c);
}
/** 把一張 SVG 圖做成可以交給 hold、item 的圖 */
export const shot = (key, make, box = '0 0 100 100', px = 160) => sprite(key, make, box, px);
const LOOK = { d: [0, 3], r: [7, 1], u: [0, 0] }, GAZE = { d: [0, 1], r: [12, 1], u: [0, 0] };
const head = (P, face, dir, px) => sprite(`hd${P.c}/${P.hat}/${dir === 'u' ? 'back' : face}/${dir}/${px}`, () => slimeSVG(P.c, { hat: P.hat, face: dir === 'u' ? 'back' : face, bare: 1, look: (P.hat > 7 ? LOOK : GAZE)[dir] }), '0 -20 100 112', px);
/** 第一次換到某個表情或方向時圖還沒載好，先用同一隻上一張畫得出來的頭，才不會閃一下沒有頭 */
const lastHead = new Map(), headOf = (P, ...a) => { const k = P.c + '/' + P.hat, i = head(P, ...a); if (i) lastHead.set(k, i); return i || lastHead.get(k); };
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
const steam = (g, x, y, T, c = '#f7fbff') => puff(3, T, 1.3, (i, p) => mote(g, 'puff', c, x + sin(p * 6 + i * 2) * 5 + (i - 1) * 9, y - p * 30, 9 + p * 16, 0.55 * (1 - p)));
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
    return { R: [nx, ny], L: e.soft ? [-32, -30] : e.dir === 'r' ? [-2, -20] : [-19, -20], y: abs(sh), lean: side(e, -5, 0), under: (g) => { const c = e.soft ? [-40, -20] : e.dir === 'r' ? [-9, -21] : [-22, -22]; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(c[0] + 4, c[1] - 17); g.quadraticCurveTo((c[0] + nx) / 2, min(c[1], ny) - 26, nx, ny); g.stroke(); tool(g, 'tank', c[0], c[1], 0.06, 40); },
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
  pump: (e) => { const p = cl(e.o.p ?? 1), d = sin(p * PI), hy = -39 + d * 19, x = e.soft ? 50 : 29; return { L: [x - 8, hy], R: [x + 8, hy], y: d * 6, lean: 5 + d * 4, sq: d * 0.06, fl: [-9, 0], fr: [10, 0], under: (g) => {
    g.lineCap = 'round'; for (const [c, w] of [[INK, 7], ['#ff8427', 3]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x + 5, -5); g.bezierCurveTo(x + 22, 8, e.W[0] - 20, 8, e.W[0], e.W[1]); g.stroke(); }
    for (const [c, w] of [[INK, 8], ['#dfe6f5', 3.5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, hy); g.lineTo(x, -18); g.stroke(); } for (const [c, w] of [[INK, 9], ['#e0243c', 4.5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - 13, hy); g.lineTo(x + 13, hy); g.stroke(); }
    g.fillStyle = INK; g.fillRect(x - 9, -25, 18, 26); g.fillStyle = '#3b86ff'; g.fillRect(x - 6, -22, 12, 20); g.fillStyle = INK; g.fillRect(x - 15, -3, 30, 5); } }; },
  /** 釣竿：o.k 收線的力道，左手轉捲線器。竿子由遊戲自己畫（mid 會拿到手的位置） */
  rod: (e) => { const k = e.o.k ?? 0, a = e.T * 16 * (k > 0 ? 1 : 0); return { R: [17 - k * 4, -28 - k * 6], L: [25 - k * 4 + cos(a) * 5, -21 - k * 6 + sin(a) * 5], lean: -k * 9, y: abs(sin(e.T * 9)) * k * 2 }; },
  /** 雙手把 o.hold 高舉過頭炫耀 */
  show: (e) => { const b = abs(sin(e.T * 5)), z = e.o.big || 74; return { L: [-24, -98 - b * 5], R: [24, -98 - b * 5], y: -b * 3, fl: [-13, 0], fr: [13, 0], face: 'joy', pre: (g) => { glow(g, 0, -116, z * 1.15, '#ffd27a', 0.55); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + e.T * 0.8; g.fillStyle = '#ffe27a4d'; g.beginPath(); g.moveTo(0, -116); g.lineTo(cos(a) * z, -116 + sin(a) * z); g.lineTo(cos(a + 0.36) * z, -116 + sin(a + 0.36) * z); g.fill(); } }, fx: (g) => { pic(g, e.o.hold, 0, -112 - b * 5, z, sin(e.T * 6) * 0.12); } }; },
  /** 垮臉：頭垂下來、手垂著、踢一下地上 */
  sad: (e) => { const k = max(0, sin(e.T * 2.2)); return { L: [-20, -7], R: [20, -7], fr: [10 + k * 8, -k * 4], y: 3, sq: 0.05, face: 'worry', hd: { y: 7, r: sin(e.T * 2.2) * 0.06 }, fx: (g) => puff(2, e.T, 1.6, (i, p) => mote(g, 'drop', '#8fdcff', (i ? 15 : -15), -56 + p * 34, 11, 1 - p, PI / 2)) }; },
  /** 往後跌坐。o.p 從 0 到 1 */
  fall: (e) => { const p = cl(e.o.p ?? 1), a = sin(min(1, p * 1.6) * PI), k = cl(p * 1.6 - 0.35); return { L: [-24 - a * 8 - k * 11, -20 - a * 40 + k * 15], R: [24 + a * 8 + k * 11, -20 - a * 40 + k * 15], fl: [side(e, 12 + k * 10, -14 - k * 9), -a * 16 + k * 4], fr: [side(e, 24 + k * 8, 14 + k * 9), -a * 16 + k * 4], y: 10 * k, lean: side(e, -12 * k - a * 8, 0), sq: 0.12 * k, turn: side(e, -0.16 * a, 0), face: p < 0.75 ? 'panic' : 'worry', fx: (g) => { if (p > 0.55 && p < 1) { const q = (p - 0.55) / 0.45; for (const s of [-1, 1]) mote(g, 'puff', '#cdb79a', s * (18 + q * 22), -5 - q * 6, 16 + q * 18, 1 - q); } } }; },
  /** 停用角色的專屬勝敗動作：每種一套，會一直循環。寫在 WIN 和 LOSE，沒寫的用 joy、sad */
  win: (e) => (WIN[e.P.hat] || ACT.joy)(e),
  lose: (e) => (LOSE[e.P.hat] || ACT.sad)(e),
  joy: (e) => { const b = abs(sin(e.T * 9)); return { L: [-29, -72 - b * 7], R: [29, -72 - b * 7], y: -b * 9, fl: [-11, -b * 7], fr: [11, -b * 7], sq: -0.04 * b }; },
};

// ---------- 專屬勝敗動作 ----------
// 除了手腳，還可以回傳：air 整個人離地多高、turn 整個人轉幾弧度（以身體中心）、tx 左右移動、hd { x, y, r, sx, sy } 頭的位移、旋轉、縮放（以脖子為準）、
// face 表情、back 背對鏡頭、only 只畫頭（躲進殼裡）、low 手臂畫在頭後面；pre 畫在身體後面、over 畫在最上面而且不跟著 air、turn 動
const hop = (T, d, h) => { const q = (T / d) % 1; return { q, up: q < 0.7 ? sin((q / 0.7) * PI) * h : 0, land: q >= 0.7 ? sin(((q - 0.7) / 0.3) * PI) : 0 }; };
const text = (g, s, x, y, z, c, k = INK) => { g.font = `900 ${z}px system-ui,"PingFang TC","Noto Sans TC",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = z * 0.24; g.lineJoin = 'round'; g.strokeStyle = k; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); };
const heart = (g, x, y, z, c, a) => { g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(z, z); g.beginPath(); g.moveTo(0, 0.4); g.bezierCurveTo(-0.7, -0.1, -0.35, -0.6, 0, -0.22); g.bezierCurveTo(0.35, -0.6, 0.7, -0.1, 0, 0.4); g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = 0.13; g.stroke(); g.fill(); g.restore(); };
const coin = (g, x, y, z, T) => { const w = abs(cos(T)) * 0.8 + 0.2; g.lineWidth = z * 0.22; g.strokeStyle = '#7a4300'; g.fillStyle = '#ffc928'; g.beginPath(); g.ellipse(x, y, z * w, z, 0, 0, 7); g.stroke(); g.fill(); g.fillStyle = '#fff1a8'; g.beginPath(); g.ellipse(x - z * w * 0.25, y - z * 0.25, z * w * 0.3, z * 0.4, 0, 0, 7); g.fill(); };
/** 往上噴再掉下來：f(第幾顆, x, y, 進度) */
const jet = (n, T, d, x, y, w, hh, f) => puff(n, T, d, (i, p, k) => { const vx = (rnd(i, k) - 0.5) * 2 * w; f(i, x + vx * p, y - sin(min(1, p * 1.15) * PI * 0.92) * hh * (0.7 + rnd(i, k + 5) * 0.4) + p * p * 26, p); });
const up2 = (y = 0, x = 29) => ({ L: [-x, -72 + y], R: [x, -72 + y] });
const WIN = {
  // 原味史萊姆：越彈越高，落地攤成一片
  0: (e) => { const { up, land } = hop(e.T, 0.85, 34), c = palette(e.P.c).b; return { ...up2(-up * 0.1 + land * 30, 28 + land * 8), air: up, sq: land * 0.2 - (up / 34) * 0.12, fl: [-11, 0], fr: [11, 0], face: 'joy', hd: { sx: 1 + land * 0.14, sy: 1 - land * 0.18 }, fx: (g) => { if (land) for (let i = 0; i < 6; i++) mote(g, 'drop', c, (i - 2.5) * (12 + land * 10), -6 - land * 18 - (i % 2) * 7, 11, land, -PI / 2 + (i - 2.5) * 0.3); } }; },
  // 主子：招財貓，慢慢招手，金幣一直來
  8: (e) => { const a = sin(e.T * 5.5); return { L: [-20, -16], R: [27, -78 + a * 8], y: sin(e.T * 2.7), face: 'sly', hd: { r: sin(e.T * 2.7) * 0.05 }, fx: (g) => jet(6, e.T, 1.5, 0, -92, 58, 34, (i, x, y, p) => { g.globalAlpha = p > 0.85 ? (1 - p) / 0.15 : 1; coin(g, x, y, 6.5, e.T * 7 + i); g.globalAlpha = 1; }) }; },
  // 加班機：一格一格的機器舞
  9: (e) => { const n = floor(e.T * 3.4), q = (e.T * 3.4) % 1, j = q < 0.25 ? sin((q / 0.25) * PI) * 2.5 : 0, [L, R, r] = [[[-34, -68], [34, -14], 0.1], [[-34, -38], [34, -38], 0], [[-34, -14], [34, -68], -0.1], [[-20, -76], [20, -76], 0]][n % 4]; return { L, R, y: -j, turn: r * 0.5, hd: { r, x: r * 40 }, face: n % 4 === 3 ? 'joy' : 'happy', fl: [-12, n % 4 === 0 ? -8 : 0], fr: [12, n % 4 === 2 ? -8 : 0], fx: (g) => { for (let i = 0; i < 6; i++) { const h = 6 + abs(sin(e.T * 9 + i * 1.7)) * 20; g.fillStyle = ['#7dfbff', '#ff7ab8', '#ffd23f'][(i + n) % 3]; for (const s of [-1, 1]) g.fillRect(s * (44 + i * 6) - 2, -8 - h, 4, h); } } }; },
  // 別抱我：張開雙手討抱，花瓣和愛心亂飛
  10: (e) => { const b = abs(sin(e.T * 4.4)); return { L: [-38, -44 - b * 9], R: [38, -44 - b * 9], y: -b * 5, turn: sin(e.T * 4.4) * 0.07, face: 'joy', fl: [-11, -b * 4], fr: [11, -b * 4], fx: (g) => { puff(5, e.T, 1.6, (i, p, k) => heart(g, (rnd(i, k) - 0.5) * 100 + sin(p * 7) * 5, -70 - p * 52, 13 + rnd(i, 2) * 8, '#ff5d8f', p < 0.15 ? p / 0.15 : 1 - p)); jet(6, e.T, 1.3, 0, -122, 60, 16, (i, x, y, p) => { g.save(); g.globalAlpha *= 1 - p; g.translate(x, y); g.rotate(p * 9 + i); g.fillStyle = '#ff7ab8'; g.beginPath(); g.ellipse(0, 0, 6, 3.4, 0, 0, 7); g.fill(); g.restore(); }); } }; },
  // 全糖去冰：狂搖自己，珍珠從吸管噴出來
  11: (e) => { const s = (e.T * 0.7) % 1 < 0.55, a = sin(e.T * 34) * (s ? 1 : 0.15); return { L: [-26 + a * 5, -46], R: [26 + a * 5, -46], tx: a * 4, turn: a * 0.09, y: s ? abs(a) : -5, face: s ? 'sly' : 'joy', fx: (g) => jet(s ? 3 : 9, e.T, s ? 1.4 : 0.9, 13, -122, s ? 24 : 62, s ? 14 : 46, (i, x, y, p) => { dot(g, x, y, 5.6, '#33202e', 1 - p * 0.5); dot(g, x - 1.6, y - 1.8, 1.7, '#ffffff', 0.8 - p * 0.4); }) }; },
  // 鯊西米：從水裡跳出來咬一口
  12: (e) => { const { q, up, land } = hop(e.T, 1.15, 46), w = palette(e.P.c); return { L: [-34, -52 - up * 0.3], R: [34, -52 - up * 0.3], air: up - 5, turn: sin(q * 9) * 0.16, face: (e.T * 7) % 1 < 0.5 || up < 5 ? 'joy' : 'sly', fl: [-9, 2], fr: [9, 2], sq: land * 0.16, over: (g) => { const r = 1 + land * 0.25; g.fillStyle = '#39a7e8'; g.strokeStyle = '#dff6ff'; g.lineWidth = 3.5; g.beginPath(); g.ellipse(0, 3, 42 * r, 10 * r, 0, 0, 7); g.fill(); g.stroke(); jet(land || q < 0.25 ? 9 : 3, e.T, 0.6, 0, 0, 46, 34, (i, x, y, p) => mote(g, 'drop', '#8fdcff', x, y, 13, 1 - p, -PI / 2 + (x / 46) + p * 2.4)); void w; } }; },
  // 起床氣：毛全部炸開，對空揮拳
  13: (e) => { const q = (e.T * 1.7) % 1, k = q < 0.3 ? sin((q / 0.3) * PI) : 0, l = floor(e.T * 1.7) % 2; return { L: l ? [-22, -34] : [-25, -58 - k * 34], R: l ? [25, -58 - k * 34] : [22, -34], y: -k * 7, fl: [-14, 0], fr: [14, 0], face: 'joy', hd: { sx: 1 + k * 0.17, sy: 1 + k * 0.17, r: (l ? 1 : -1) * k * 0.1 }, fx: (g) => { if (k > 0.1) for (let i = 0; i < 9; i++) { const a = -PI * (0.02 + (i / 8) * 0.96), r = 50 + k * 13; g.strokeStyle = i % 2 ? '#fff1a8' : '#ffb300'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(cos(a) * r, -66 + sin(a) * r); g.lineTo(cos(a) * (r + 12 * k), -66 + sin(a) * (r + 12 * k)); g.stroke(); } } }; },
  // 旺來：拍手，頭上蹦出「旺」
  14: (e) => { const a = abs(sin(e.T * 7.5)), z = (e.T * 0.75) % 1, k = z < 0.12 ? z / 0.12 : z > 0.9 ? (1 - z) / 0.1 : 1; return { L: [-4 - a * 17, -28 - a * 6], R: [4 + a * 17, -28 - a * 6], y: -a * 4, turn: sin(e.T * 3.75) * 0.07, face: 'joy', fx: (g) => { if (a < 0.25) for (const s of [-1, 0, 1]) { g.strokeStyle = '#fff1a8'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(s * 9, -40); g.lineTo(s * 16, -50 + abs(s) * 4); g.stroke(); } for (const s of [-1, 1]) { g.save(); g.translate(s * 47, -84 - sin(e.T * 3 + s) * 4); g.scale(k, k); g.rotate(PI / 4); g.fillStyle = '#e0243c'; g.strokeStyle = '#7a0f20'; g.lineWidth = 3; g.fillRect(-13, -13, 26, 26); g.strokeRect(-13, -13, 26, 26); g.rotate(-PI / 4); g.font = '900 20px system-ui,"PingFang TC","Noto Sans TC",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd23f'; g.fillText('旺', 0, 1); g.restore(); } } }; },
  // 八手：章魚燒拋接
  15: (e) => { const a = e.T * 6; return { L: [-26, -46 + sin(a) * 9], R: [26, -46 - sin(a) * 9], y: abs(sin(a)) * -2, turn: sin(a / 2) * 0.05, face: 'joy', fx: (g) => { for (let i = 0; i < 5; i++) { const p = ((e.T * 0.95 + i / 5) % 1) * 2, s = p < 1 ? 1 : -1, q = p % 1, x = s * (30 - q * 60), y = -52 - sin(q * PI) * 84; dot(g, x, y, 9.5, INK); dot(g, x, y, 7.8, '#c9772f'); dot(g, x - 2.4, y - 2.6, 3.4, '#e9a75a'); g.strokeStyle = '#5a2a12'; g.lineWidth = 2.6; g.beginPath(); g.arc(x, y, 5, 3.6, 5.8); g.stroke(); dot(g, x + 2, y - 3, 1.5, '#58b946'); } } }; },
  // 兔槽：後空翻
  16: (e) => { const { q, up, land } = hop(e.T, 1.05, 52), f = cl(q / 0.7); return { ...(up > 6 ? { L: [-20, -26], R: [20, -26] } : up2(land * 14)), air: up, turn: q < 0.7 ? -PI * 2 * (f < 0.5 ? 2 * f * f : 1 - 2 * (1 - f) ** 2) : 0, sq: land * 0.2, fl: up > 6 ? [-9, -9] : [-12, 0], fr: up > 6 ? [9, -9] : [12, 0], face: 'joy', over: (g) => { if (land) for (const s of [-1, 1]) mote(g, 'puff', '#e8ddff', s * (22 + land * 14), -4, 20 * land + 6, 0.8 * land); } }; },
  // 有房族：煙囪放煙火慶祝繳清
  17: (e) => { const b = abs(sin(e.T * 5)); return { ...up2(b * -5), y: -b * 5, fl: [-11, -b * 4], fr: [11, -b * 4], face: 'joy', fx: (g) => puff(2, e.T, 1.5, (i, p, k) => { const x = 22 + (rnd(i, k) - 0.5) * 50, y = -164 + rnd(i, k + 3) * 22, c = ['#ff5d8f', '#ffd23f', '#7dfbff', '#8bd450'][floor(rnd(i, k + 7) * 4)]; if (p < 0.35) mote(g, 'spark', '#ffd23f', 24 + ((x - 24) * p) / 0.35, -112 + ((y + 112) * p) / 0.35, 20, 1, -PI / 2); else { const q = (p - 0.35) / 0.65, r = 27 * (1 - (1 - q) ** 3); for (let j = 0; j < 10; j++) { const a = (j / 10) * PI * 2; dot(g, x + cos(a) * r, y + sin(a) * r + q * q * 9, 3.4 * (1 - q * 0.6), c, 1 - q); } } }) }; },
  // 阿嬤電鍋：跳起來噴蒸氣，肉包出爐
  18: (e) => { const q = (e.T * 0.8) % 1, go = q > 0.45, a = go ? 0 : sin(e.T * 60) * (0.4 + q * 2.4), k = go ? sin(((q - 0.45) / 0.55) * PI) : 0; return { L: [-28, go ? -72 : -34], R: [28, go ? -72 : -34], tx: a, air: k * 16, sq: go ? -0.05 * k : 0.06, hd: { r: a * 0.02 }, face: go ? 'joy' : 'sly', fx: (g) => { for (const s of [-1, 1]) puff(4, e.T, go ? 0.5 : 0.9, (i, p) => mote(g, 'puff', '#f7fbff', s * (28 + p * (go ? 34 : 9)), -96 - p * (go ? 44 : 18), 9 + p * (go ? 30 : 10), (1 - p) * 0.85)); if (go) for (const s of [-1, 0, 1]) { const z = (q - 0.45) / 0.55, x = s * 34 * z, y = -112 - sin(z * PI) * 40 + (s ? 0 : -8); dot(g, x, y, 11.5, INK); dot(g, x, y, 9.6, '#fff6e6'); dot(g, x + 2, y + 3, 6.5, '#efdcc0'); dot(g, x - 1, y, 6.5, '#fff6e6'); g.strokeStyle = '#c9a77d'; g.lineWidth = 1.8; g.beginPath(); for (const r of [-0.7, 0, 0.7]) { g.moveTo(x, y - 7); g.lineTo(x + r * 7, y - 2); } g.stroke(); } } }; },
};
const LOSE = {
  // 融化成一灘
  0: (e) => { const w = sin(e.T * 2.4) * 0.03, c = palette(e.P.c); return { L: [-43, -6], R: [43, -6], y: 16, sq: 0.12, low: 1, fl: [-18, 0], fr: [18, 0], face: 'dead', hd: { y: 14, sx: 1.26 + w, sy: 0.74 - w }, pre: (g) => { g.fillStyle = c.b; g.strokeStyle = c.k; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 2, 58 + w * 60, 10, 0, 0, 7); g.stroke(); g.fill(); g.fillStyle = c.l; g.beginPath(); g.ellipse(-30, 0, 11, 2.2, 0, 0, 7); g.fill(); }, fx: (g) => puff(2, e.T, 1.5, (i, p) => mote(g, 'puff', c.p, (i ? 34 : -28), 1 - p * 14, 4 + p * 7, 1 - p)) }; },
  // 轉過去不理人
  8: (e) => { const h = (e.T * 0.45) % 1, k = h > 0.86 ? sin(((h - 0.86) / 0.14) * PI) : 0; return { back: 1, L: [-17, -15], R: [17, -15], y: 7, fl: [-13, 0], fr: [13, 0], hd: { y: 4, r: sin(e.T * 1.6) * 0.05 + k * 0.1 }, fx: (g) => { if (h < 0.7) { const z = min(1, h * 9); g.save(); g.translate(34, -98); g.scale(z, z); text(g, '哼', 0, 0, 22, '#ffffff'); g.restore(); } } }; },
  // 沒電關機
  9: (e) => { const z = (e.T * 0.5) % 1, k = z < 0.08 ? sin(z * 40) : 0; return { L: [-21, -9], R: [21, -9], y: 5, lean: k * 2, face: 'sleep', hd: { y: 6, r: 0.2 + k * 0.05, x: 5 }, fx: (g) => { if ((e.T * 1.6) % 1 < 0.6) { g.lineWidth = 3; g.strokeStyle = '#fff'; g.fillStyle = INK; g.fillRect(-18, -126, 34, 17); g.strokeRect(-18, -126, 34, 17); g.fillStyle = '#fff'; g.fillRect(17, -121, 4, 7); g.fillStyle = '#ff4f5e'; g.fillRect(-15, -123, 6, 11); } if (z < 0.2) for (let i = 0; i < 4; i++) mote(g, 'spark', '#ffd23f', 24 + cos(i * 1.7) * z * 90, -92 + sin(i * 1.7) * z * 90, 15, 1 - z * 5, i * 1.7); puff(2, e.T, 1.5, (i, p) => mote(g, 'puff', '#6d6880', 26 + p * 10, -96 - p * 28, 8 + p * 16, 0.7 * (1 - p))); } }; },
  // 枯掉歪一邊，花瓣一片片掉
  10: (e) => { const s = sin(e.T * 1.5) * 0.03; return { L: [-23, -6], R: [23, -6], y: 5, lean: 5, face: 'worry', hd: { r: 0.3 + s, x: 6, y: 3 }, fx: (g) => puff(3, e.T, 2.4, (i, p, k) => { g.save(); g.globalAlpha *= p < 0.85 ? 1 : (1 - p) / 0.15; g.translate(38 + sin(p * 8 + k) * 12, -98 + p * 98); g.rotate(sin(p * 8 + k)); g.fillStyle = '#ff7ab8'; g.strokeStyle = '#a83068'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(0, 0, 6, 3.6, 0, 0, 7); g.fill(); g.stroke(); g.restore(); }) }; },
  // 打翻了，珍珠滾一地
  11: (e) => { const c = palette(e.P.c); return { turn: PI / 2 - 0.12 + sin(e.T * 1.8) * 0.03, air: -21, L: [-25, -32], R: [27, -42 + sin(e.T * 3) * 4], fl: [-12, -4], fr: [12, 1], face: 'dead', pre: (g) => { g.fillStyle = c.b; g.strokeStyle = c.k; g.lineWidth = 3; g.beginPath(); g.ellipse(58, 6, 38 + sin(e.T * 1.4) * 2, 8, 0, 0, 7); g.stroke(); g.fill(); }, over: (g) => { for (let i = 0; i < 6; i++) { const p = cl(((e.T * 0.4 + i * 0.1) % 1) * 1.7), x = 52 + (1 - (1 - p) ** 2) * (10 + i * 8), y = 1 + (i % 3) * 4 - abs(sin(p * 7)) * 9 * (1 - p); dot(g, x, y, 5.2, INK); dot(g, x - 1.5, y - 1.6, 1.6, '#ffffff', 0.8); } } }; },
  // 被沖上岸，翻肚拍兩下
  12: (e) => { const q = (e.T * 0.55) % 1, k = q < 0.3 ? abs(sin(q * 31)) : 0; return { turn: -PI / 2 + 0.1 + k * 0.1, air: -20 + k * 5, L: [-31, -40 - k * 15], R: [31, -40 - k * 15], fl: [-9, -k * 7], fr: [9, k * 5], face: 'dead', fx: () => {}, over: (g) => { if (k > 0.1) for (const s of [-1, 1]) mote(g, 'drop', '#8fdcff', -34 + s * 34, -24 - k * 20, 12, k, -PI / 2 + s * 0.6); } }; },
  // 不玩了，躺回去睡
  13: (e) => { const b = sin(e.T * 1.9); return { turn: -PI / 2 + 0.16, air: -20, L: [-19, -52], R: [15, -56], fl: [-9, -6], fr: [9, -5], face: 'sleep', hd: { sx: 1 + b * 0.025, sy: 1 + b * 0.025 }, over: (g) => puff(3, e.T, 2.7, (i, p) => { g.globalAlpha = 1 - p; text(g, 'Z', -46 + p * 26 + sin(p * 7) * 4, -56 - p * 44, 11 + p * 11, '#ffffff'); g.globalAlpha = 1; }) }; },
  // 頭上專屬烏雲
  14: (e) => { const x = sin(e.T * 1.3) * 4; return { L: [-13, -6], R: [13, -6], y: 11, sq: 0.1, fl: [-17, 0], fr: [17, 0], face: 'worry', hd: { y: 8, r: sin(e.T * 1.3) * 0.04 }, fx: (g) => { puff(7, e.T, 0.6, (i, p, k) => { const X = x + (rnd(i, k) - 0.5) * 66; g.strokeStyle = '#8fdcff'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(X, -110 + p * 100); g.lineTo(X - 1.5, -101 + p * 100); g.stroke(); }); for (const [dx, dy, z] of [[-24, 4, 34], [24, 4, 34], [-8, -5, 42], [12, -3, 38]]) mote(g, 'puff', '#77738f', x + dx, -124 + dy, z); } }; },
  // 噴墨汁遮臉
  15: (e) => { const s = sin(e.T * 9) * 1.5; return { L: [-13, -57 + s], R: [13, -57 - s], y: 5, turn: sin(e.T * 9) * 0.02, face: 'dead', hd: { y: 4 }, pre: (g) => puff(6, e.T, 1.9, (i, p, k) => mote(g, 'puff', '#3a2f55', (rnd(i, k) - 0.5) * 90, -26 - p * 38, 28 + p * 28, 0.85 * (1 - p))), fx: (g) => puff(3, e.T, 1.1, (i, p) => mote(g, 'drop', '#2c2145', (i - 1) * 24, -44 + p * 44, 12, 1 - p, PI / 2)) }; },
  // 兩邊噴淚
  16: (e) => { const s = sin(e.T * 16); return { L: [-22, -37 + s * 2], R: [22, -37 - s * 2], y: 4 + abs(s), sq: 0.06, face: 'panic', hd: { y: 3, r: s * 0.03 }, fx: (g) => { for (const s2 of [-1, 1]) puff(6, e.T, 0.7, (i, p) => mote(g, 'drop', '#8fdcff', s2 * (24 + p * 30), -68 - sin(p * PI * 0.75) * 26 + p * p * 62, 13, 1 - p * p, s2 > 0 ? -0.7 + p * 2 : PI + 0.7 - p * 2)); }, pre: (g) => { g.fillStyle = '#8fdcff'; g.beginPath(); g.ellipse(0, 3, 54, 7, 0, 0, 7); g.fill(); } }; },
  // 躲回殼裡，帳單飄下來
  17: (e) => { const q = (e.T * 0.7) % 1, k = q < 0.25 ? sin(q * 75) * (1 - q * 4) : 0; return { only: 1, back: 1, hd: { y: 24, x: k * 2.5, r: k * 0.04 }, fx: (g) => puff(3, e.T, 2.6, (i, p, n) => { g.save(); g.globalAlpha *= p < 0.9 ? 1 : (1 - p) * 10; g.translate((i - 1) * 40 + sin(p * 9 + i) * 10, -122 + p * 118); g.rotate(sin(p * 9 + i + n) * 0.45); g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 2; g.fillRect(-8, -10, 16, 20); g.strokeRect(-8, -10, 16, 20); g.fillStyle = '#e0243c'; g.fillRect(-5, -7, 10, 4); g.fillStyle = '#aab3cc'; g.fillRect(-5, 0, 10, 2); g.fillRect(-5, 4, 7, 2); g.restore(); }) }; },
  // 煮焦了，冒黑煙還溢出來
  18: (e) => { const s = sin(e.T * 50) * 0.7; return { L: [-24, -9], R: [24, -9], tx: s * 0.6, y: 3, face: 'dead', hd: { r: 0.05 + s * 0.008, y: 3 }, fx: (g) => { puff(6, e.T, 1.6, (i, p) => mote(g, 'puff', '#45405a', (i % 2 ? 18 : -14) + sin(p * 5 + i) * 7, -94 - p * 44, 12 + p * 26, 0.85 * (1 - p))); for (const [x, d] of [[-24, 0], [-4, 0.4], [20, 0.2]]) { const h = 9 + ((e.T * 0.5 + d) % 1) * 15; g.strokeStyle = '#fff'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, -74); g.lineTo(x, -74 + h); g.stroke(); } } }; },
};

// ---------- 史萊姆的動作 ----------
// 史萊姆沒有手腳（Charles 的決定）：移動是輕微跳動，做事時工具自己動、身體跟著彈。數字的意思跟 ACT 一樣，但只看
// air 離地、sq 壓扁（負的是拉長）、lean 上半身歪向哪邊、turn 轉、tx 左右、hd { sx, sy } 縮放、face、back；L、R 是繩子和釣竿接的地方（嘴邊）。
// 這裡沒寫的動作用 ACT 的，工具照畫、手腳不畫。只有夜市例外：o.hands 會在切菜、煮菜、端菜這些動作伸出小手（也是 Charles 的決定）。
const bouncy = (T, d, h) => { const { up, land } = hop(T, d, h); return { up, land, air: up, sq: land * 0.16 - (up / h) * 0.06 }; };
const leafy = (g, x, y, z, r, c = '#2fa84f') => { g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = c; g.beginPath(); g.moveTo(-z, 0); g.quadraticCurveTo(0, -z * 0.9, z, 0); g.quadraticCurveTo(0, z * 0.9, -z, 0); g.fill(); g.restore(); };
const SWIN = {
  // 沒戴帽子：越彈越高，落地濺出果凍
  0: (e) => { const b = bouncy(e.T, 0.85, 30), c = palette(e.P.c).b; return { ...b, sq: b.sq * 1.4, fx: (g) => { if (b.land) for (let i = 0; i < 6; i++) mote(g, 'drop', c, (i - 2.5) * (15 + b.land * 10), -6 - b.land * 16 - (i % 2) * 7, 11, b.land, -PI / 2 + (i - 2.5) * 0.3); } }; },
  // 葉子：左右搖，葉子一直長出來
  1: (e) => { const s = sin(e.T * 5); return { lean: s * 13, air: abs(cos(e.T * 5)) * 5, sq: abs(s) * 0.05, fx: (g) => jet(8, e.T, 1.5, 0, -70, 62, 44, (i, x, y, p) => { g.globalAlpha = 1 - p * p; leafy(g, x, y, 7, p * 8 + i, i % 3 ? '#2fa84f' : '#9ccc22'); g.globalAlpha = 1; }) }; },
  // 皇冠：得意地慢慢彈，金幣從皇冠噴出來
  2: (e) => { const b = bouncy(e.T, 1.1, 9); return { ...b, face: 'sly', fx: (g) => jet(7, e.T, 1.5, 0, -84, 58, 38, (i, x, y, p) => { g.globalAlpha = p > 0.85 ? (1 - p) / 0.15 : 1; coin(g, x, y, 6.5, e.T * 7 + i); g.globalAlpha = 1; }) }; },
  // 蝴蝶結：愛心亂飛
  3: (e) => { const s = sin(e.T * 4.4); return { lean: s * 9, air: abs(cos(e.T * 4.4)) * 8, fx: (g) => puff(7, e.T, 1.6, (i, p, k) => heart(g, (rnd(i, k) - 0.5) * 110 + sin(p * 7) * 5, -46 - p * 66, 13 + rnd(i, 2) * 8, i % 3 ? '#ff5d8f' : '#ff9cc0', p < 0.15 ? p / 0.15 : 1 - p)) }; },
  // 圓頂帽：左右踏步跳舞
  4: (e) => { const n = floor(e.T * 3.4), q = (e.T * 3.4) % 1, a = sin(q * PI), d = [1, 1, -1, -1][n % 4], f = n % 2 ? 1 - q : q; return { tx: d * f * 13, air: a * 7, lean: d * a * 11, sq: (1 - a) * 0.08, face: n % 4 > 1 ? 'joy' : 'sly', pre: (g) => { for (let i = 0; i < 6; i++) { const h = 6 + abs(sin(e.T * 9 + i * 1.7)) * 22; g.fillStyle = ['#7dfbff', '#ff7ab8', '#ffd23f'][(i + n) % 3]; for (const s of [-1, 1]) g.fillRect(s * (52 + i * 6) - 2, -4 - h, 4, h); } } }; },
  // 派對帽：帽尖放煙火
  5: (e) => { const b = bouncy(e.T, 0.75, 10); return { ...b, fx: (g) => puff(3, e.T, 1.5, (i, p, k) => { const x = (rnd(i, k) - 0.5) * 84, y = -126 + rnd(i, k + 3) * 22, c = ['#ff5d8f', '#ffd23f', '#7dfbff', '#8bd450'][floor(rnd(i, k + 7) * 4)]; if (p < 0.3) mote(g, 'spark', '#ffd23f', (x * p) / 0.3, -84 + ((y + 84) * p) / 0.3, 18, 1, -PI / 2); else { const q = (p - 0.3) / 0.7, r = 25 * (1 - (1 - q) ** 3); for (let j = 0; j < 10; j++) { const a = (j / 10) * PI * 2; dot(g, x + cos(a) * r, y + sin(a) * r + q * q * 9, 3.4 * (1 - q * 0.6), c, 1 - q); } } }) }; },
  // 兔耳朵：後空翻
  6: (e) => { const { q, up, land } = hop(e.T, 1.05, 46), f = cl(q / 0.7); return { air: up, turn: q < 0.7 ? -PI * 2 * (f < 0.5 ? 2 * f * f : 1 - 2 * (1 - f) ** 2) : 0, sq: land * 0.2, over: (g) => { if (land) for (const s of [-1, 1]) mote(g, 'puff', '#e8ddff', s * (32 + land * 14), -4, 20 * land + 6, 0.8 * land); } }; },
  // 廚師帽：用頭頂著章魚燒拋來拋去
  7: (e) => { const s = sin(e.T * 6); return { lean: s * 9, air: abs(cos(e.T * 6)) * 4, fx: (g) => { for (let i = 0; i < 5; i++) { const p = ((e.T * 0.95 + i / 5) % 1) * 2, d = p < 1 ? 1 : -1, q = p % 1, x = d * (40 - q * 80), y = -34 - sin(q * PI) * 88; dot(g, x, y, 9, '#c9772f'); dot(g, x - 2.4, y - 2.6, 3.4, '#e9a75a'); g.strokeStyle = '#5a2a12'; g.lineWidth = 2.6; g.beginPath(); g.arc(x, y, 5, 3.6, 5.8); g.stroke(); dot(g, x + 2, y - 3, 1.5, '#58b946'); } } }; },
};
const SLOSE = {
  // 融化成一灘
  0: (e) => { const w = sin(e.T * 2.4) * 0.03, c = palette(e.P.c); return { hd: { sx: 1.24 + w, sy: 0.6 - w }, face: 'dead', pre: (g) => { g.fillStyle = c.d; g.beginPath(); g.ellipse(0, 0, 56 + w * 60, 8, 0, 0, 7); g.fill(); }, fx: (g) => puff(2, e.T, 1.5, (i, p) => mote(g, 'puff', c.p, (i ? 40 : -36), 1 - p * 14, 4 + p * 7, 1 - p)) }; },
  // 葉子：枯掉歪一邊，葉子一片片掉
  1: (e) => ({ lean: 11 + sin(e.T * 1.5) * 1.5, sq: 0.13, face: 'worry', fx: (g) => puff(4, e.T, 2.4, (i, p, k) => { g.globalAlpha = p < 0.85 ? 1 : (1 - p) / 0.15; leafy(g, 28 + (rnd(i, k) - 0.5) * 40 + sin(p * 8 + k) * 12, -82 + p * 82, 7, sin(p * 8 + k), i % 2 ? '#b98a3a' : '#8f9a35'); g.globalAlpha = 1; }) }),
  // 皇冠：轉過去不理人
  2: (e) => { const h = (e.T * 0.45) % 1, k = h > 0.86 ? sin(((h - 0.86) / 0.14) * PI) : 0; return { back: 1, sq: 0.06, lean: sin(e.T * 1.6) * 3 + k * 6, fx: (g) => { if (h < 0.7) { const z = min(1, h * 9); g.save(); g.translate(46, -66); g.scale(z, z); text(g, '哼', 0, 0, 22, '#ffffff'); g.restore(); } } }; },
  // 蝴蝶結：兩邊噴淚
  3: (e) => { const s = sin(e.T * 16); return { sq: 0.09 + abs(s) * 0.03, lean: s, face: 'panic', pre: (g) => { g.fillStyle = '#8fdcff'; g.beginPath(); g.ellipse(0, 2, 56, 8, 0, 0, 7); g.fill(); }, fx: (g) => { for (const d of [-1, 1]) puff(6, e.T, 0.7, (i, p) => mote(g, 'drop', '#8fdcff', d * (24 + p * 32), -34 - sin(p * PI * 0.75) * 26 + p * p * 40, 13, 1 - p * p, d > 0 ? -0.7 + p * 2 : PI + 0.7 - p * 2)); } }; },
  // 圓頂帽：不玩了，直接睡著
  4: (e) => { const b = sin(e.T * 1.9); return { sq: 0.2 + b * 0.04, lean: 4, face: 'sleep', over: (g) => puff(3, e.T, 2.7, (i, p) => { g.globalAlpha = 1 - p; text(g, 'Z', 30 + p * 26 + sin(p * 7) * 4, -62 - p * 46, 11 + p * 11, '#ffffff'); g.globalAlpha = 1; }) }; },
  // 派對帽：頭上專屬烏雲
  5: (e) => { const x = sin(e.T * 1.3) * 4; return { sq: 0.16, lean: sin(e.T * 1.3) * 2, face: 'worry', fx: (g) => { puff(7, e.T, 0.6, (i, p, k) => { const X = x + (rnd(i, k) - 0.5) * 66; g.strokeStyle = '#8fdcff'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(X, -102 + p * 92); g.lineTo(X - 1.5, -93 + p * 92); g.stroke(); }); for (const [dx, dy, z] of [[-24, 4, 34], [24, 4, 34], [-8, -5, 42], [12, -3, 38]]) mote(g, 'puff', '#77738f', x + dx, -116 + dy, z); } }; },
  // 兔耳朵：整隻翻過去，倒插在地上晃
  6: (e) => ({ turn: PI + sin(e.T * 3) * 0.16, tx: sin(e.T * 3) * 4, air: 15, face: 'dead', over: (g) => { for (let i = 0; i < 3; i++) { const a = e.T * 3.4 + i * 2.1; mote(g, 'spark', '#ffd23f', cos(a) * 42, -90 + sin(a) * 9, 15, 0.95, a); } } }),
  // 廚師帽：煮焦了，冒黑煙
  7: (e) => { const s = sin(e.T * 50) * 0.7; return { tx: s, sq: 0.08, face: 'dead', fx: (g) => puff(6, e.T, 1.6, (i, p) => mote(g, 'puff', '#45405a', (i % 2 ? 20 : -16) + sin(p * 5 + i) * 7, -72 - p * 44, 12 + p * 26, 0.85 * (1 - p))) }; },
};
const MOUTHY = (e) => side(e, [10, -20], [0, -20]);
const SOFT = {
  idle: (e) => ({ sq: sin(e.T * 2.6) * 0.025 }),
  walk: (e) => { const a = abs(sin(e.T * 11.1)); return { air: a * 6.5, sq: 0.05 - a * 0.08, lean: side(e, 3, 0) }; },
  /** 東西頂在頭上；有手的話用兩手扶著 */
  hold: (e, b) => { const z = e.o.big || 56, y = -58 - z * 0.28, w = sin(e.T * 7.5) * (b.air ? 2 : 0.6), X = (b.lean || 0) * 0.8; return { ...b, h: 1, L: [X - z * 0.46, y + 7 + w], R: [X + z * 0.46, y + 7 - w], fx: (g) => pic(g, e.o.hold, (b.lean || 0) * 0.8, y + (b.sq || 0) * 50, z, sin(e.T * 7.5) * (b.air ? 0.07 : 0.02)) }; },
  reach: (e) => ({ ...ACT.reach(e), h: 1, y: 0, lean: side(e, 11, 0), sq: -0.07 }),
  plant: (e) => ({ lean: side(e, 10, 0), sq: 0.2 }),
  toss: (e) => { const p = cl(e.o.p ?? 1), a = sin(p * PI); return { air: a * 8, sq: (1 - p) * 0.14 - a * 0.1, lean: side(e, -12 + p * 24, 0) }; },
  kick: (e) => ({ tx: side(e, 8, 0), lean: side(e, 13, 0), sq: -0.05 }),
  stuck: (e) => { const a = e.T * 17, k = e.o.k ?? 1; return { tx: sin(a) * 2.5 * k, lean: sin(a * 0.5) * 12 * k, sq: -0.04 - sin(a) * 0.09 * k }; },
  /** 繩子綁在身上往後拉。繩子（mid）畫在身體後面，才不會蓋住臉 */
  pull: (e) => { const k = e.o.k ?? 1, C = [0, -26], l = hypot(e.W[0] - C[0], e.W[1] - C[1]) || 1, v = [(e.W[0] - C[0]) / l, (e.W[1] - C[1]) / l], s = sin(e.T * 9); return { L: C, R: [C[0] + v[0] * 20, C[1] + v[1] * 20], lean: -v[0] * 13 * k, sq: (0.05 + s * 0.05) * k, tx: -v[0] * s * 2 * k, ...(e.o.walk && (({ air, sq }) => ({ air, sq }))(SOFT.walk(e))) }; },
  /** 咬著釣竿 */
  rod: (e) => { const k = e.o.k ?? 0, s = sin(e.T * 9); return { L: MOUTHY(e), R: [33 - k * 4, -21 - k * 3], lean: -k * 12, sq: k * (0.05 + s * 0.05) + sin(e.T * 2.6) * 0.02 }; },
  show: (e) => { const b = abs(sin(e.T * 5)), q = ACT.show(e); return { L: [-24, -92 - b * 5], R: [24, -92 - b * 5], air: b * 4, sq: 0.05 - b * 0.08, face: 'joy', pre: q.pre, fx: q.fx }; },
  sad: (e) => ({ sq: 0.17, lean: sin(e.T * 2.2) * 3, face: 'worry', fx: (g) => puff(2, e.T, 1.6, (i, p) => mote(g, 'drop', '#8fdcff', i ? 15 : -15, -30 + p * 26, 10, 1 - p, PI / 2)) }),
  /** 被彈飛再摔扁。o.p 從 0 到 1 */
  fall: (e) => { const p = cl(e.o.p ?? 1), a = sin(min(1, p * 1.6) * PI), k = cl(p * 1.6 - 0.6); return { air: a * 16, sq: 0.2 * k - a * 0.06, lean: side(e, -13 * a, 0), turn: side(e, -0.25 * a, 0), face: p < 0.75 ? 'panic' : 'worry', fx: (g) => { if (p > 0.55 && p < 1) { const q = (p - 0.55) / 0.45; for (const s of [-1, 1]) mote(g, 'puff', '#cdb79a', s * (28 + q * 22), -5 - q * 6, 16 + q * 18, 1 - q); } } }; },
  win: (e) => ({ face: 'joy', ...(SWIN[e.P.hat] || SWIN[0])(e) }),
  lose: (e) => (SLOSE[e.P.hat] || SLOSE[0])(e),
  joy: (e) => { const b = bouncy(e.T, 0.42, 11); return { air: b.air, sq: b.sq, h: 1, L: [-38, -52 - b.air * 0.8], R: [38, -52 - b.air * 0.8] }; },
};
/** 遊戲自己的動作放在自己的檔案裡，載入時加進來（打群架的在 games/brawl-art.js） */
export const addPose = (o) => Object.assign(SOFT, o);
const SK = 0.92, NUM = ['air', 'sq', 'lean', 'turn', 'tx', 'sx', 'sy'];
/** 史萊姆的小手：圓圓的浮在工具旁邊，不畫手臂，才不會擋到臉。跟身體同色加一圈深色邊 */
const paw = (g, a, p) => { g.beginPath(); g.ellipse(a[0], a[1], 9.4, 8.8, 0, 0, 7); g.fillStyle = p.b; g.fill(); g.lineWidth = 2.8; g.strokeStyle = p.n; g.stroke(); g.fillStyle = p.l; g.beginPath(); g.ellipse(a[0] - 3, a[1] - 3.4, 2.8, 1.8, -0.6, 0, 7); g.fill(); };
/** 畫史萊姆：整張圖就是身體，用壓扁、拉長、歪斜來演。參數同 figure */
function slimeFigure(g, P, o, e, u, flip) {
  const { dir } = e; e.soft = 1; let q = SOFT[o.act]; q = q ? q(e) : ((r) => ({ h: 1, L: r.L, R: r.R, sq: (r.sq || 0) + (r.y || 0) * 0.022, lean: (r.lean || 0) * 0.8, air: max(0, -(r.y || 0)), fx: r.fx, under: r.under }))((ACT[o.act] || SOFT.idle)(e));
  if (o.act === 'out') { q.pre = q.under; q.under = null; } if (o.hold && o.act !== 'show') q = SOFT.hold(e, q); const v = { air: q.air || 0, sq: q.sq || 0, lean: q.lean || 0, turn: q.turn || 0, tx: q.tx || 0, sx: q.hd?.sx || 1, sy: q.hd?.sy || 1 };
  const st = o.st, k = (o.act || 'idle') + dir + flip; if (st) { if (st.k !== k) { st.from = st.k ? st.now : null; st.k = k; st.t = o.t; } if (st.from) { const f = cl((o.t - st.t) / 130); if (f >= 1) st.from = null; else for (const j of NUM) v[j] = (st.from[j] || 0) + (v[j] - (st.from[j] || 0)) * f; } st.now = { ...v, turn: Math.atan2(sin(v.turn), cos(v.turn)) }; }
  const back = dir === 'u' || !!q.back, hd = o.hands && q.h && q.L, p = PAL[P.c] ||= palette(P.c); if (hd) { if (o.aside) q.L = [-33, -14]; if (st) { const f = cl((o.t - (st.ht ??= o.t)) / 130); if (st.hk !== k + !!o.hold) { st.hk = k + !!o.hold; st.ht = o.t; st.hf = st.hn || [[-26, -22], [26, -22]]; } else if (f < 1 && st.hf) { q.L = mixp(st.hf[0], q.L, f); q.R = mixp(st.hf[1], q.R, f); } st.hn = [q.L, q.R]; } } else if (st) st.hk = st.hn = null; const wp = (h) => { const x = h[0] * u * flip, y = (h[1] - v.air) * u, c = cos(o.rot || 0), n = sin(o.rot || 0); return [o.x + x * c - y * n, o.y + x * n + y * c]; }, hands = { L: wp(q.L || [0, -20]), R: wp(q.R || [16, -20]) };
  const im = headOf(P, q.face || o.face || 'happy', back ? 'u' : dir, o.px || 192); if (!im) return hands;
  const base = o.mid && g.getTransform(); g.save(); g.translate(o.x, o.y); if (o.rot) g.rotate(o.rot); g.scale(u * flip, u); g.lineJoin = 'round'; if (o.a != null) g.globalAlpha = o.a;
  if (!o.bare) shadow(g, -1, -2, 33 * (1 + v.sq), 6.5, cl(v.air / 60)); q.pre?.(g);
  const moved = v.air || v.turn || v.tx; if (moved) { g.save(); g.translate(v.tx, -v.air); if (v.turn) { g.translate(0, -34); g.rotate(v.turn); g.translate(0, 34); } }
  const mid = () => { if (!o.mid) return; g.save(); g.setTransform(base); o.mid(hands.L, hands.R); g.restore(); }, tied = o.act === 'pull'; if (back) q.under?.(g); if (tied) mid(); const w = (1 + v.sq) * v.sx, hh = v.sy / (1 + v.sq); g.save(); g.transform(SK * w, 0, -v.lean * 0.014, SK * hh, 0, 0); o.gear?.(g, 0, e.T); g.drawImage(im, -50, -108, 100, 112); o.gear?.(g, 1, e.T); g.restore(); if (!back) q.under?.(g);
  if (!tied) mid();
  const both = o.act === 'wash' || o.hold; if (hd && !both) paw(g, q.L, p); q.fx?.(g); if (hd) { if (both) paw(g, q.L, p); paw(g, q.R, p); } if (o.aside) { pic(g, o.aside, -38, -18, 44); if (hd) paw(g, [-30, -10], p); } if (moved) g.restore(); q.over?.(g); g.restore(); return hands;
}

// ---------- 畫 ----------
const WEAR = {
  apron: (g, b) => { if (b) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(-17, -22); g.lineTo(17, -22); g.moveTo(0, -22); g.lineTo(-6, -13); g.moveTo(0, -22); g.lineTo(6, -13); g.stroke(); } else { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-9, -36); g.lineTo(9, -36); g.lineTo(14, -10); g.quadraticCurveTo(0, -5, -14, -10); g.closePath(); g.fill(); g.fillStyle = '#ff5a4d'; g.fillRect(-6, -21, 12, 6.5); } },
  vest: (g, b) => { g.fillStyle = '#ff8427'; g.beginPath(); g.moveTo(-15, -37); g.lineTo(15, -37); g.lineTo(18, -12); g.lineTo(-18, -12); g.closePath(); g.fill(); g.fillStyle = '#fff3a0'; g.fillRect(-18, -24, 36, 5); if (!b) { g.fillStyle = INK; g.fillRect(-1.5, -36, 3, 24); } },
};
let fine = true; // 角色夠大才畫反光這種小細節，小的看不出來，省給舊手機
function seg(g, a, b, bend, c, k, w) { const mx = (a[0] + b[0]) / 2 + bend[0], my = (a[1] + b[1]) / 2 + bend[1]; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(mx, my, b[0], b[1]); g.lineCap = 'round'; g.strokeStyle = k; g.lineWidth = w + 5.6; g.stroke(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); if (!fine) return; g.strokeStyle = '#ffffff3d'; g.lineWidth = w * 0.3; g.translate(-1.3, -1.1); g.stroke(); g.translate(1.3, 1.1); }
const hand = (g, p, c, k) => { g.beginPath(); g.arc(p[0], p[1], 7.6, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 2.8; g.strokeStyle = k; g.stroke(); if (fine) { g.fillStyle = '#ffffff70'; g.beginPath(); g.arc(p[0] - 2.2, p[1] - 2.4, 2.2, 0, 7); g.fill(); } };
const PAL = {}, MAT = {};
/** 身體的光影：左上亮、右下暗。漸層每個顏色只建一次 */
const material = (p) => { const t = tone(p.b); let f = null, of = null; return { rim: alpha(p.dark ? '#b9a8ea' : t.ll, 0.75), shoe: alpha('#ffffff', 0.35), neck: alpha(INK, 0.28), body: (g) => { if (of !== g) { of = g; f = g.createLinearGradient(-16, -40, 14, -6); f.addColorStop(0, p.dark ? '#4a3d6b' : t.l); f.addColorStop(0.45, p.b); f.addColorStop(1, p.d); } return f; } }; };
/**
 * P：{ c, hat }。o：x, y 腳的位置；s 身高；t 毫秒；act 動作名稱；dir 'd' 朝鏡頭 'u' 背對 'l' 'r'；
 * at 施力點（像素，相對於腳）；face 表情；wear 'apron' 'vest'；hold 雙手端著的圖；aside 另一隻手拿著的圖；item 鍋子裡的圖；tint 碎屑顏色；
 * st 每個角色自己的 {}，換動作時手才會滑順；px 頭的解析度；rot 整個人傾斜；bare 不畫腳下的影子；
 * gear(g, front, 秒) 史萊姆身上的配件，身體前後各呼叫一次，跟著身體一起壓扁（打群架用）；
 * hands 史萊姆做事時伸出小手（夜市用）；mid(L, R) 在身體和手之間插畫東西，例如手裡的繩子、釣竿，L、R 是兩手的畫布座標。回傳 { L, R }
 */
export function figure(g, P, o) {
  const flip = o.dir === 'l' ? -1 : 1, dir = o.dir === 'l' ? 'r' : o.dir || 'd', u = o.s / 100, T = (o.t || 0) / 1000, p = (PAL[P.c] ||= palette(P.c)), W = o.at ? [(o.at[0] / u) * flip, o.at[1] / u] : dir === 'r' ? [70, -30] : dir === 'u' ? [0, -110] : [0, 30];
  const e = { T, W, dir, o, P }; if (!(P.hat > 7)) return slimeFigure(g, P, o, e, u, flip); let q = (ACT[o.act] || ACT.idle)(e); if (o.hold && o.act !== 'show') q = ACT.hold(e, q); q = { ...REST, ...q }; if (o.aside) q.L = dir === 'r' ? [-24, -18 + q.y] : [-28, -18 + q.y];
  // 換動作時從上一個姿勢滑過去
  const st = o.st, k = (o.act || 'idle') + dir + flip + (o.hold ? 1 : 0); if (st) { if (st.k !== k) { st.from = st.k ? st.now : null; st.k = k; st.t = o.t; } if (st.from) { const f = cl((o.t - st.t) / 130); if (f >= 1) st.from = null; else for (const j of ['L', 'R', 'fl', 'fr']) q[j] = mixp(st.from[j], q[j], f); } st.now = { L: q.L, R: q.R, fl: q.fl, fr: q.fr }; }
  const hc = p.dark ? '#8f82c9' : p.p, back = dir === 'u' || !!q.back, by = q.y, lx = q.lean, sL = [-15 + lx * 0.6, -31 + by], sR = [15 + lx * 0.6, -31 + by];
  const wp = (h) => { const x = h[0] * u * flip, y = h[1] * u, c = cos(o.rot || 0), n = sin(o.rot || 0); return [o.x + x * c - y * n, o.y + x * n + y * c]; }, hands = { L: wp(q.L), R: wp(q.R) };
  const im = headOf(P, q.face || o.face || 'happy', back ? 'u' : dir, o.px || 192); if (!im) return hands;
  fine = o.s >= 58 && !lite(); const m = (MAT[P.c] ||= material(p)), base = o.mid && g.getTransform(); g.save(); g.translate(o.x, o.y); if (o.rot) g.rotate(o.rot); g.scale(u * flip, u); g.lineJoin = 'round'; if (o.a != null) g.globalAlpha = o.a;
  if (!o.bare) shadow(g, 0, 1, abs(q.turn || 0) > 1 && LOSE[P.hat] && o.act === 'lose' ? 42 : 25, 8, cl((q.air || 0) / 60)); q.pre?.(g);
  if (q.air || q.turn || q.tx) { g.save(); g.translate(q.tx || 0, -(q.air || 0)); if (q.turn) { g.translate(0, -45); g.rotate(q.turn); g.translate(0, 45); } }
  // 腳
  if (!q.only) for (const [f, hip] of [[q.fl, -8], [q.fr, 8]]) { seg(g, [hip + lx * 0.3, -14 + by], [f[0], f[1] - 5], [0, 0], p.b, p.k, 8); g.beginPath(); g.ellipse(f[0] + (dir === 'r' ? 3 : 0), f[1] - 4, 8.4, 5.6, 0, 0, 7); g.fillStyle = p.n; g.fill(); g.lineWidth = 2.8; g.strokeStyle = p.k; g.stroke(); if (!fine) continue; g.fillStyle = m.shoe; g.beginPath(); g.ellipse(f[0] - 2.4 + (dir === 'r' ? 3 : 0), f[1] - 6, 3.6, 1.5, -0.25, 0, 7); g.fill(); }
  const arm = (s, h, sgn) => !q.only && seg(g, s, h, dir === 'r' ? [-2, 7] : [sgn * (back ? 13 : 7), back ? 4 : 6], p.b, p.k, 7.5);
  if (back) { q.under?.(g); arm(sL, q.L, -1); arm(sR, q.R, 1); } else if (dir === 'r' || q.low) arm(sL, q.L, -1); if (q.low) arm(sR, q.R, 1);
  // 身體
  const w = 1 + q.sq; if (!q.only) { g.save(); g.translate(lx * 0.4, by); g.scale(w, 1 / w); g.beginPath(); g.moveTo(-14, -40); g.lineTo(14, -40); g.quadraticCurveTo(21, -26, 20, -14); g.quadraticCurveTo(19, -7, 9, -7); g.lineTo(-9, -7); g.quadraticCurveTo(-19, -7, -20, -14); g.quadraticCurveTo(-21, -26, -14, -40); g.closePath(); g.lineWidth = 5; g.strokeStyle = p.k; g.stroke(); g.fillStyle = m.body(g); g.fill(); if (fine) { g.strokeStyle = m.rim; g.lineWidth = 2; g.beginPath(); g.moveTo(-13.5, -34); g.quadraticCurveTo(-18.5, -24, -17.5, -14); g.stroke(); } if (dir === 'r' && o.wear) g.translate(5, 0); WEAR[o.wear]?.(g, back); g.fillStyle = m.neck; g.beginPath(); g.ellipse(0, -38, 15, 5.5, 0, 0, 7); g.fill(); g.restore(); }
  // 頭
  const hd = q.hd || {}; { g.save(); g.translate(lx + (hd.x || 0), -30 + by + (hd.y || 0)); if (hd.r || dir === 'r') g.rotate((hd.r || 0) + (dir === 'r' ? lx * 0.012 : 0)); g.scale(0.82 * w * (hd.sx || 1), (0.82 / w) * (hd.sy || 1)); if (P.hat === 17 && dir === 'r') g.scale(-1, 1); g.drawImage(im, -50, -108, 100, 112); g.restore(); }
  if (!back) { q.under?.(g); if (dir !== 'r' && !q.low) arm(sL, q.L, -1); if (!q.low) arm(sR, q.R, 1); }
  if (o.mid) { g.save(); g.setTransform(base); o.mid(hands.L, hands.R); g.restore(); }
  if (q.only) q.fx?.(g); else if (o.act === 'wash' || o.hold) { q.fx?.(g); hand(g, q.L, hc, p.k); hand(g, q.R, hc, p.k); } else { hand(g, q.L, hc, p.k); q.fx?.(g); hand(g, q.R, hc, p.k); }
  if (o.aside) { pic(g, o.aside, q.L[0] - 5, q.L[1] - 7, 44); hand(g, [q.L[0] + 5, q.L[1] + 5], hc, p.k); }
  if (q.air || q.turn || q.tx) g.restore(); q.over?.(g); g.restore(); return hands;
}
/** 依移動方向決定面向；幾乎沒動就維持原本的 */
export const facing = (dx, dy, old = 'd') => (abs(dx) + abs(dy) < 1e-3 ? old : abs(dx) >= abs(dy) * 0.9 ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u');
/** 給用 HTML 排版的遊戲：一塊放得下一個角色的小畫布。w、hh 是 CSS 像素；play(P, o) 每格呼叫，o 同 figure（x、y、s 預設站在底部中間） */
export function actor(w, hh, cls = '') {
  const el = document.createElement('canvas'), g = el.getContext('2d'); el.className = cls; const st = {}; let was = 0;
  const size = (a, b) => { const d = (was = dpr()); w = a; hh = b; el.width = round(a * d); el.height = round(b * d); el.style.width = a + 'px'; el.style.height = b + 'px'; g.setTransform(d, 0, 0, d, 0, 0); }; size(w, hh);
  return { el, size, play(P, o) { if (was !== dpr()) size(w, hh); g.clearRect(0, 0, w, hh); figure(g, P, { x: w / 2, y: hh - 4, s: hh * 0.8, t: performance.now(), st, ...o }); } };
}
