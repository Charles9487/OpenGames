// 史萊姆疊高塔的美術：貼圖、方塊、塔上的招牌小吃、吊車、隕石、夜鷺和從夜市一路到太空的背景。規則和操作在 games/fit.js，這裡只管長什麼樣子。
import { voxels, hex } from './gl3.js';

const { sin, PI, min, max, round } = Math, INK = '#2c2145';
const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ---------- 貼圖：4×4 格，每格 256 ----------
// 第 0 列四種圖案、第 1 列表情（沒有用到）、第 2 列 [外側箭頭, 光暈, 煙, 光圈]、第 3 列 [火花, 星芒]
export const TILE = [['#ff5563', '紅心'], ['#ffc21f', '黃星'], ['#3b86ff', '藍月'], ['#27b980', '綠閃電']];
export const FXT = { glow: [1, 2], smoke: [2, 2], ring: [3, 2], spark: [0, 3], star: [1, 3] };
const DEEP = ['#d92c45', '#e59a00', '#1d5fd8', '#0f9160'], PALE = ['#ff8f97', '#ffe07a', '#83b6ff', '#6fdfae'];
export function atlas() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d'), P = (d) => new Path2D(d);
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const at = (c, r, f) => { g.save(); g.translate(c * 256, r * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); f(); g.restore(); };
  const SH = ['M50 86C8 56 10 22 32 18c10-1 16 6 18 12 2-6 8-13 18-12 22 4 24 38-18 68z', 'M50 10l12 27 29 3-22 20 7 29-26-15-26 15 7-29L9 40l29-3z', 'M62 12a40 40 0 1 0 26 56A34 34 0 0 1 62 12z', 'M58 6L20 56h24l-8 38 42-54H52z'];
  TILE.forEach(([c], i) => at(i, 0, () => { // 圖案面：斜光、細紋、內框，圖案有厚度
    const q = g.createLinearGradient(0, 0, 200, 256); q.addColorStop(0, PALE[i]); q.addColorStop(0.35, c); q.addColorStop(1, DEEP[i]); g.fillStyle = q; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#ffffff1c'; g.lineWidth = 9; for (let k = -256; k < 256; k += 34) { g.beginPath(); g.moveTo(k, 256); g.lineTo(k + 256, 0); g.stroke(); }
    g.lineWidth = 5; g.strokeStyle = '#ffffff70'; rr(25, 25, 206, 206, 20); g.stroke(); g.strokeStyle = '#0000002e'; rr(30, 30, 206, 206, 20); g.stroke();
    g.translate(30, 30); g.scale(1.96, 1.96); g.save(); g.translate(2.5, 4); g.fillStyle = '#00000042'; g.fill(P(SH[i])); g.restore(); g.fillStyle = '#fff'; g.fill(P(SH[i])); g.save(); g.clip(P(SH[i])); const w = g.createLinearGradient(0, 10, 0, 96); w.addColorStop(0.45, '#fff0'); w.addColorStop(1, PALE[i]); g.fillStyle = w; g.fillRect(0, 0, 100, 100); g.restore();
  }));
  const eye = (x, y, r) => { g.fillStyle = '#1c1430'; g.beginPath(); g.arc(x, y, r + 7, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#1c1430'; g.beginPath(); g.arc(x + 4, y + 4, r * 0.55, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 3, y - 5, r * 0.2, 0, 7); g.fill(); }, st = (d, w = 16, c = '#1c1430') => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(P(d)); };
  [() => { eye(78, 110, 38); eye(178, 110, 38); st('M92 192q36 26 72 0'); }, () => { eye(78, 118, 38); eye(178, 118, 38); st('M34 54l66 34M222 54l-66 34', 20); g.fillStyle = '#fff'; g.fillRect(82, 178, 92, 36); st('M82 178h92v36H82zM112 178v36M144 178v36', 9); }, () => { st('M48 80l60 60M108 80l-60 60M148 80l60 60M208 80l-60 60', 20); st('M92 206q36-30 72 0'); }, () => { st('M40 122q38-62 76 0M140 122q38-62 76 0', 20); g.fillStyle = '#1c1430'; g.fill(P('M78 164h100q-6 62-50 62t-50-62z')); g.fillStyle = '#ff5563'; g.fill(P('M98 208q30-22 60 0-10 16-30 16t-30-16z')); }].forEach((f, i) => at(i, 1, f));
  at(0, 2, () => { g.lineWidth = 6; g.strokeStyle = '#ffffff66'; rr(24, 24, 208, 208, 20); g.stroke(); g.fillStyle = '#00000038'; g.fill(P('M133 48l88 96h-50v84H95v-84H45z')); g.fillStyle = '#fff'; g.fill(P('M128 38l88 96h-50v84H90v-84H40z')); for (const [x, y] of [[44, 212], [212, 212]]) { g.fillStyle = '#00000040'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = '#ffffffb0'; g.beginPath(); g.arc(x - 1, y - 2, 6, 0, 7); g.fill(); } }); // 指著紅心那一面
  const dot = (x, y, r, a, b = 0) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(0.45, `rgba(255,255,255,${a * 0.4})`); q.addColorStop(1, `rgba(255,255,255,${b})`); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  at(1, 2, () => dot(128, 128, 122, 1)); at(2, 2, () => { for (const [x, y, r] of [[128, 128, 80], [84, 104, 56], [170, 96, 60], [96, 166, 56], [168, 160, 58]]) dot(x, y, r, 0.62); });
  at(3, 2, () => { for (const [w, a] of [[34, 0.14], [20, 0.3], [9, 1]]) { g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = w; g.beginPath(); g.arc(128, 128, 100, 0, 7); g.stroke(); } });
  at(0, 3, () => { g.save(); g.translate(128, 128); g.scale(1, 0.2); dot(0, 0, 122, 1); g.restore(); g.save(); g.translate(128, 128); g.scale(1, 0.09); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 100, 0, 7); g.fill(); g.restore(); });
  at(1, 3, () => { dot(128, 128, 70, 0.8); g.fillStyle = '#fff'; g.fill(P('M128 8q8 104 120 120-112 16-120 120-8-104-120-120Q120 112 128 8z')); }); return cv;
}

// ---------- 磚塊 ----------
const UV = (t, u, v, row = 0) => [(t + 0.004 + u * 0.992) / 4, 1 - (row + 1) / 4 + 0.002 + v * 0.246], XS = [-1, -0.34, 0, 0.34, 1];
const SIDE = { '1,1': (p) => UV(0, (p[0] + 1) / 2, (1 - p[2]) / 2), '2,1': (p) => UV(1, (p[0] + 1) / 2, (p[1] + 1) / 2), '1,-1': (p) => UV(2, (p[0] + 1) / 2, (p[2] + 1) / 2), '2,-1': (p) => UV(3, (p[0] + 1) / 2, (1 - p[1]) / 2) };
/** 半塊磚的頂點。side 0 左半、1 右半。
 *  外圍四面是圖案；外側是玩家的顏色加大箭頭；接縫是奶油色，凸的亮、凹的暗，一眼分得出正反面 */
export function half({ n, h: H }, side, color, plain) {
  const E = Array.from({ length: n + 1 }, (_, i) => -1 + (2 * i) / n), c0 = hex(color, 0.14), wall = [0.72, 0.6, 0.46];
  return voxels((i, j, k) => (side ? i > H[j * n + k] + 1 : i <= H[j * n + k] + 1), XS, E, E, (a, s, c) => {
    if (plain) return { col: c0 }; if (a === 0) { if (s === (side ? 1 : -1)) return { col: c0, uv: (p) => UV(0, (side ? 1 - p[2] : p[2] + 1) / 2, (p[1] + 1) / 2, 2) }; const up = (side ? 3 - c[0] : c[0]) / 2; return { col: [0.74 + 0.26 * up, 0.62 + 0.33 * up, 0.48 + 0.36 * up] }; }
    return c[a] === (s > 0 ? n - 1 : 0) ? { col: [1, 1, 1], uv: SIDE[a + ',' + s] } : { col: wall }; // 凹凸的側壁不貼圖案，免得看錯
  });
}
export const box = (color) => voxels(() => true, [-1, 1], [-1, 1], [-1, 1], () => ({ col: hex(color, 0.1) }));

/** 疊在塔上的整塊方塊：四面圖案跟拼的時候一樣，左右兩側是兩個玩家的顏色 */
export const cube = (cA, cB) => voxels(() => true, [-1, 1], [-1, 1], [-1, 1], (a, s) => (a ? { col: [1, 1, 1], uv: SIDE[a + ',' + s] } : { col: hex(s < 0 ? cA : cB, 0.1) }));

// ---------- 塔上的東西 ----------
const DK = '#4a4466', DK2 = '#352f50', GD = '#ffd23f';
const slab = (o, x0, x1, y0, y1, z0, z1, c) => { voxels(() => true, [x0, x1], [y0, y1], [z0, z1], () => ({ col: hex(c, 0.06) }), o); return o; };
const both = (o, x0, x1, ...q) => { slab(o, x0, x1, ...q); slab(o, -x1, -x0, ...q); };
/** 每隊塔頂的招牌小吃，座標接在最上面那塊（[-1, 1]）的頂面 */
const HAT = {
  珍奶隊: (o) => { slab(o, -0.72, 0.72, 1, 1.22, -0.72, 0.72, '#f7ead2'); slab(o, 0.12, 0.4, 1.22, 2.5, -0.14, 0.14, '#ff7eb0'); for (const x of [-0.5, -0.12]) slab(o, x - 0.16, x + 0.16, 1.22, 1.5, 0.1, 0.42, '#5a3424'); },
  雞排隊: (o) => { slab(o, -0.95, 0.95, 1.1, 1.75, -0.16, 0.16, '#e8a03c'); slab(o, -0.65, 0.8, 1.75, 2.15, -0.15, 0.15, '#f2b552'); slab(o, -0.3, 0.45, 2.15, 2.45, -0.14, 0.14, '#e8a03c'); },
  滷味隊: (o) => { slab(o, -0.75, -0.05, 1, 1.7, -0.35, 0.35, '#8f4f28'); slab(o, -0.58, -0.22, 1.18, 1.52, 0.35, 0.44, '#ffc21f'); slab(o, 0.1, 0.8, 1, 1.4, -0.4, 0.4, '#b9753c'); slab(o, 0.3, 0.42, 1.4, 2.3, -0.06, 0.06, '#f3deb0'); },
  蔥油餅隊: (o) => { slab(o, -0.55, 0.55, 1.05, 2.35, -0.13, 0.13, '#ecb65a'); both(o, 0.55, 0.85, 1.3, 2.1, -0.13, 0.13, '#ecb65a'); for (const [x, y] of [[-0.3, 1.5], [0.25, 1.75], [-0.1, 2.05], [0.6, 1.6]]) slab(o, x - 0.09, x + 0.09, y - 0.08, y + 0.08, 0.13, 0.2, '#27b980'); },
  臭豆腐隊: (o) => { slab(o, -0.55, 0.55, 1, 1.75, -0.5, 0.5, '#d99a45'); slab(o, -0.4, 0.4, 1.75, 1.95, -0.36, 0.36, '#f4efc8'); slab(o, -0.12, 0.3, 1.95, 2.1, -0.1, 0.25, '#ff5563'); },
  麻辣鍋隊: (o) => { slab(o, -0.8, 0.8, 1, 1.35, -0.7, 0.7, '#c22b3a'); slab(o, -0.45, 0.45, 1.35, 1.8, -0.3, 0.3, '#ff7a2e'); slab(o, -0.22, 0.28, 1.8, 2.2, -0.2, 0.2, '#ffb52e'); slab(o, -0.05, 0.14, 2.2, 2.55, -0.1, 0.1, '#ffe27a'); },
  鹽酥雞隊: (o) => { slab(o, -0.75, -0.2, 1, 1.5, -0.3, 0.3, '#e0913a'); slab(o, 0.05, 0.65, 1, 1.45, -0.35, 0.25, '#efaf4e'); slab(o, -0.4, 0.2, 1.5, 1.95, -0.25, 0.25, '#e7a044'); slab(o, 0.35, 0.75, 1.5, 1.72, -0.1, 0.3, '#27b980'); },
  芋圓隊: (o) => { slab(o, -0.8, -0.24, 1, 1.52, -0.3, 0.3, '#a78bfa'); slab(o, -0.24, 0.32, 1, 1.46, -0.3, 0.35, '#ff9f43'); slab(o, 0.32, 0.82, 1, 1.5, -0.28, 0.28, '#ffe07a'); slab(o, -0.5, 0.06, 1.5, 2, -0.26, 0.26, '#ff9f43'); slab(o, 0.06, 0.58, 1.5, 1.98, -0.26, 0.26, '#a78bfa'); },
};
export const hat = (name) => { const o = []; (HAT[name] || HAT.雞排隊)(o); return o; };
/** 塔的底座 */
export const base = () => { const o = []; slab(o, -2.1, 2.1, -0.5, -0.02, -1.5, 1.5, DK2); slab(o, -1.7, 1.7, -0.3, 0, -1.25, 1.62, GD); for (let i = 0; i < 4; i++) slab(o, -1.5 + i * 0.84, -1.1 + i * 0.84, -0.27, -0.03, 1.62, 1.66, INK); return o; };
/** 黏超牢的方塊外面多一圈金框 */
export const glue = () => { const o = []; for (const [a, b] of [[0.86, 1.05], [-1.05, -0.86]]) slab(o, -1.05, 1.05, a, b, -1.05, 1.08, GD); both(o, 0.86, 1.05, -0.86, 0.86, -1.05, 1.08, GD); return o; };
/** 吊車的鉤子，接在方塊頂面 */
export const hook = () => { const o = []; slab(o, -0.72, 0.72, 1, 1.2, -0.72, 0.72, DK); slab(o, -0.34, 0.34, 1.2, 1.52, -0.34, 0.34, GD); slab(o, -0.14, 0.14, 1.52, 1.8, -0.14, 0.14, DK2); both(o, 0.72, 0.92, 0.42, 1.2, -0.5, 0.5, GD); return o; };
export const rail = () => { const o = []; slab(o, -9, 9, -0.2, 0.2, -0.3, 0.3, GD); for (let i = -9; i < 9; i++) slab(o, i + 0.2, i + 0.55, -0.16, 0.16, 0.3, 0.34, INK); return o; };
export const rockMesh = () => { const r = rnd(9), o = [], E = [-1, -0.45, 0.45, 1]; voxels((i, j, k) => [i, j, k].filter((v) => v !== 1).length < 3 || r() < 0.25, E, E, E, (a, s, c) => ({ col: hex((c[0] * 3 + c[1] * 5 + c[2] + a) % 3 ? '#8a6a78' : '#6a4d62', 0.05) }), o); return o; };

/** 夜鷺：灰藍背、白肚子、紅眼睛、黃腳 */
export const BIRD = `<svg viewBox="0 0 160 130"><g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M70 92l-6 26m0 0l-10 5m10-5l8 7M88 92l4 26m0 0l-9 6m9-6l9 5" fill="none" stroke="#f0b429" stroke-width="7"/><path class="tow2" d="M84 56Q120 6 152 20 136 50 104 74z" fill="#6f7f9f"/><path d="M34 42Q30 20 52 16 72 14 76 34q20 4 36 22 16 16 30 20-20 12-40 12-10 12-32 10Q44 92 46 66 36 58 34 42z" fill="#eef1f8"/><path d="M34 34Q34 12 56 13q20 2 22 20 24 6 38 24 14 14 28 18-26 6-46-4Q76 58 66 40 50 28 34 34z" fill="#5b6b8f"/><path d="M36 34L6 40q12 10 30 8z" fill="#3a4058"/><path class="tow" d="M76 50Q104 4 140 2 132 44 96 78q-16-4-20-28z" fill="#7f90b3"/><path d="M68 16Q92 8 104 16" fill="none" stroke="#fff" stroke-width="4"/></g><circle cx="48" cy="33" r="8" fill="#ff4d5a" stroke="${INK}" stroke-width="3.500"/><circle cx="46" cy="32" r="3" fill="${INK}"/></svg>`;

// ---------- 背景：一張很高的圖，從地面夜市往上到城市、雲、高空、太空。先畫好，玩的時候只要上下捲 ----------
export const TALL = 3.4;
/** 疊到第 f 層時，畫面底部在背景的哪個高度（幾個畫面高） */
export const climb = (f) => { const P = [[0, 0], [4, 0.62], [8, 1.36], [13, 2.4]]; for (let i = 1; i < P.length; i++) if (f <= P[i][0]) { const [a, x] = P[i - 1], [b, y] = P[i]; return x + ((y - x) * (f - a)) / (b - a); } return 2.4; };
export function scene(cv, W, H, d) {
  cv.width = round(W * d); cv.height = round(H * TALL * d); cv.style.height = H * TALL + 'px'; const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); const R = rnd(11), Z = H * TALL, Y = (v) => Z - v * H; // Y(v)：離地 v 個畫面高
  const lin = (y0, y1, ...s) => { const q = g.createLinearGradient(0, y0, 0, y1); s.forEach(([k, c]) => q.addColorStop(k, c)); return q; }, rad = (x, y, r, a, b) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
  const F = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, L = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }, O = (c, x, y, r, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill(); };
  F(lin(Z, 0, [0, '#b0559f'], [0.1, '#7a45ad'], [0.24, '#3f3aa6'], [0.42, '#4a63d0'], [0.56, '#3a48b4'], [0.68, '#1d1a66'], [0.8, '#0d0930'], [1, '#070420']), 0, 0, W, Z);
  for (let i = 0; i < 260; i++) { const v = 1 + 2.4 * R() ** 0.6, a = min(1, max(0, (v - 1) / 1.2)); g.fillStyle = `rgba(255,255,255,${a * (0.25 + R() * 0.7)})`; const s = 0.7 + R() * 1.5; g.fillRect(R() * W, Y(v), s, s); }
  // 太空：星雲、有環的行星、小行星、太空站、地球的邊緣
  for (const [x, v, r, c] of [[0.25, 2.95, 0.55, '#7a3fd055'], [0.78, 3.1, 0.5, '#2f7fd055'], [0.6, 2.7, 0.4, '#d04f9f33']]) { g.fillStyle = rad(W * x, Y(v), H * r, c, c.slice(0, 7) + '00'); g.fillRect(0, 0, W, Z); }
  g.save(); g.translate(W * 0.83, Y(3.02)); g.rotate(-0.35); const pr = H * 0.13; g.strokeStyle = '#ffe3a877'; g.lineWidth = 7; g.beginPath(); g.ellipse(0, 0, pr * 1.8, pr * 0.42, 0, PI, 2 * PI); g.stroke(); O(lin(-pr, pr, [0, '#ffc86b'], [1, '#d4683f']), 0, 0, pr); g.save(); g.beginPath(); g.arc(0, 0, pr, 0, 7); g.clip(); for (const [y, h, c] of [[-0.45, 0.16, '#ffe0a055'], [0, 0.2, '#b84f3a55'], [0.45, 0.14, '#ffe0a044']]) F(c, -pr, pr * y, pr * 2, pr * h); O('#2c0f3a55', pr * 0.5, pr * 0.5, pr * 1.1); g.restore(); g.strokeStyle = '#ffe3a8cc'; g.lineWidth = 7; g.beginPath(); g.ellipse(0, 0, pr * 1.8, pr * 0.42, 0, 0, PI); g.stroke(); g.restore();
  O('#8fa0d8', W * 0.17, Y(2.86), H * 0.06); O('#6c7cb8', W * 0.185, Y(2.85), H * 0.016); O('#6c7cb8', W * 0.155, Y(2.88), H * 0.012); O('#6c7cb8', W * 0.165, Y(2.835), H * 0.01);
  { const x = W * 0.3, y = Y(3.2); F('#c9d3ee', x - 16, y - 5, 32, 10); F('#8b96b8', x - 4, y - 12, 8, 24); for (const s of [-1, 1]) { F('#3b62c8', x + s * 34 - 14, y - 9, 28, 18); L('#a8c0ff', 1, [x + s * 34 - 14, y], [x + s * 34 + 14, y]); L('#a8c0ff', 1, [x + s * 34, y - 9], [x + s * 34, y + 9]); } }
  { const r = W * 1.25, cy = Y(2.5) + r; g.fillStyle = rad(W / 2, cy, r * 1.07, '#0000', '#0000'); const q = g.createRadialGradient(W / 2, cy, r * 0.8, W / 2, cy, r * 1.09); q.addColorStop(0, '#8fd0ff00'); q.addColorStop(0.66, '#8fd0ff88'); q.addColorStop(0.78, '#5f8fff55'); q.addColorStop(1, '#5f8fff00'); g.fillStyle = q; g.fillRect(0, Y(2.75), W, H * 1.7); } // 大氣層的光
  // 雲：上下三層，越下面越亮
  const cloud = (x, v, s, c, dk) => { const y = Y(v); for (const [dx, dy, r] of [[-1.5, 0.1, 0.55], [-0.8, -0.3, 0.8], [0.1, -0.55, 1], [1, -0.2, 0.78], [1.7, 0.12, 0.5]]) O(dk, x + dx * s, y + dy * s + s * 0.16, r * s); for (const [dx, dy, r] of [[-1.5, 0.1, 0.55], [-0.8, -0.3, 0.8], [0.1, -0.55, 1], [1, -0.2, 0.78], [1.7, 0.12, 0.5]]) O(c, x + dx * s, y + dy * s, r * s * 0.97); F(lin(y, y + s * 0.9, [0, c], [1, c.slice(0, 7) + '00']), x - 2 * s, y + s * 0.1, 4 * s, s * 0.8); };
  for (const [v, s, c, k, n] of [[2.02, 0.05, '#6a7fe0', '#5367cc', 5], [1.84, 0.075, '#8fa5f2', '#7088e0', 6], [1.62, 0.1, '#b9c9ff', '#93a8f0', 6], [1.42, 0.12, '#d9e2ff', '#aebef8', 6]]) for (let i = 0; i < n; i++) cloud(W * ((i + 0.2 + R() * 0.6) / n), v + (R() - 0.5) * 0.1, H * s * (0.8 + R() * 0.5), c, k);
  { const x = W * 0.22, y = Y(2.24), s = H * 0.05; g.fillStyle = '#eef2ff'; g.beginPath(); g.moveTo(x - s * 1.6, y); g.quadraticCurveTo(x - s * 1.5, y - s * 0.35, x - s, y - s * 0.34); g.lineTo(x + s, y - s * 0.3); g.lineTo(x + s * 1.5, y - s * 0.8); g.lineTo(x + s * 1.7, y - s * 0.8); g.lineTo(x + s * 1.5, y); g.closePath(); g.fill(); g.fillStyle = '#b9c6ee'; g.beginPath(); g.moveTo(x - s * 0.3, y - s * 0.1); g.lineTo(x + s * 0.7, y + s * 0.5); g.lineTo(x + s, y + s * 0.5); g.lineTo(x + s * 0.4, y - s * 0.1); g.fill(); for (let i = 0; i < 6; i++) O('#3b56b8', x - s * 0.9 + i * s * 0.34, y - s * 0.2, 1.6); L('#ffffff55', 3, [x + s * 1.8, y - s * 0.1], [x + s * 6, y - s * 0.02]); }
  g.fillStyle = rad(W * 0.8, Y(1.24), H * 0.3, '#ffe9b066', '#ffe9b000'); g.fillRect(0, Y(1.6), W, H); O('#ffeec2', W * 0.8, Y(1.24), H * 0.062); O('#f3d99a', W * 0.79, Y(1.25), H * 0.012); O('#f3d99a', W * 0.815, Y(1.225), H * 0.009);
  // 城市：遠近兩排大樓，中間偏左一棟一節一節的高樓
  const win = (x, y0, w, y1, c, p) => { for (let y = y0; y < y1; y += 9) for (let q = x + 5; q < x + w - 5; q += 8) if (R() < p) F(c, q, y, 3.5, 4.5); };
  for (const [c, lo, hi, wc, p] of [['#5b46b8', 0.5, 0.92, '#ffd98a44', 0.3], ['#3d2f92', 0.34, 0.7, '#ffd98a99', 0.34], ['#2a1f68', 0.24, 0.46, '#ffdf9acc', 0.36]]) for (let x = -12; x < W;) { const w = 26 + R() * 38, v = lo + R() * (hi - lo); F(c, x, Y(v), w + 1, v * H); F('#ffffff12', x, Y(v), 3, v * H); if (R() < 0.4) F(c, x + w * 0.4, Y(v) - 12, 3, 13); win(x, Y(v) + 7, w, Y(0.2), wc, p); x += w; }
  { const x = W * 0.31, w = W * 0.05; for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#35699b' : '#2f5f8f'; const y = Y(0.42 + i * 0.075), a = w * (1 - i * 0.035); g.beginPath(); g.moveTo(x - a * 0.78, y); g.lineTo(x - a, y - H * 0.07); g.lineTo(x + a, y - H * 0.07); g.lineTo(x + a * 0.78, y); g.fill(); F('#8fe0d8', x - a, y - H * 0.072, a * 2, 2.5); for (let k = 0; k < 5; k++) F('#ffe9a899', x - a * 0.7 + k * a * 0.32, y - H * 0.045, 3, 4.5); } F('#2f5f8f', x - w * 0.8, Y(0.42), w * 1.6, H * 0.42); F('#2f5f8f', x - w * 0.4, Y(1.07), w * 0.8, H * 0.06); F('#8fe0d8', x - 2, Y(1.2), 4, H * 0.14); O('#ff6f7a', x, Y(1.2), 3.5); }
  // 地面：夜市攤位、燈籠、廣場
  const hz = Y(0.2), n = round(W / 84); for (let i = 0; i < n; i++) { const x = (i * W) / n + 3, w = W / n - 6, y = hz - H * 0.13, c = ['#ff5563', '#ffc21f', '#27b980', '#3b86ff', '#ff7eb0'][i % 5]; F('#231a55', x + 3, y + 10, w - 6, hz - y - 8); F(rad(x + w / 2, y + H * 0.07, w * 0.7, '#ffdf9ae6', '#ff9f4344'), x + 5, y + 13, w - 10, hz - y - 20); O('#3b2c80', x + w * 0.32, hz - 15, 7, 9); O('#3b2c80', x + w * 0.62, hz - 13, 6, 8); F('#3b2c80', x, hz - 10, w, 12); const k = 6; for (let q = 0; q < k; q++) { g.fillStyle = q % 2 ? '#fff3dc' : c; g.beginPath(); const a = x + (w * q) / k, b = w / k; g.moveTo(a, y); g.lineTo(a + b, y); g.lineTo(a + b, y + 11); g.arc(a + b / 2, y + 11, b / 2, 0, PI); g.closePath(); g.fill(); } }
  for (let i = 0; i < 2; i++) { const pt = (k) => [W * k, Y(0.46 + i * 0.1) + sin(k * PI * (2 + i)) ** 2 * H * 0.07]; L('#1a1450', 2, ...Array.from({ length: 41 }, (_, k) => pt(k / 40))); for (let k = 1; k < 14; k++) { const [x, y] = pt((k + i * 0.5) / 14); g.fillStyle = rad(x, y + 7, 22, '#ff7a4a77', '#ff7a4a00'); g.fillRect(x - 22, y - 15, 44, 44); O(k % 3 ? '#ff5a4a' : '#ffc21f', x, y + 7, 6, 7); F('#ffe9b0', x - 3, y - 1, 6, 2); F('#ffe9b0', x - 3, y + 13, 6, 2); } }
  F(lin(hz, Z, [0, '#5a3bb4'], [1, '#2a1f78']), 0, hz, W, Z - hz); for (let i = -9; i <= 9; i++) L('#b79bff30', 1.5, [W / 2 + i * W * 0.055, hz], [W / 2 + i * W * 0.2, Z]); for (let i = 1; i < 6; i++) { const y = hz + (Z - hz) * (i / 5.4) ** 1.9; L('#b79bff30', 1.5, [0, y], [W, y]); }
}
