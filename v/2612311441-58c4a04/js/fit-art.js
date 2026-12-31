// 合體機甲的美術：貼圖、磚塊、機甲零件和場景。規則和操作在 games/fit.js，這裡只管長什麼樣子。
import { voxels, hex } from './gl3.js';
import { mood } from './fx.js';

const { sin, PI, min, max, round, floor } = Math;
const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ---------- 貼圖：4×4 格，每格 256 ----------
// 第 0 列四種圖案、第 1 列機甲的表情、第 2 列 [外側箭頭, 光暈, 煙, 光圈]、第 3 列 [火花, 星芒]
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
/** 半塊磚的頂點。side 0 左半、1 右半；plain：機甲用，整塊同一個顏色。
 *  外圍四面是圖案；外側是玩家的顏色加大箭頭；接縫是奶油色，凸的亮、凹的暗，一眼分得出正反面 */
export function half({ n, h: H }, side, color, plain) {
  const E = Array.from({ length: n + 1 }, (_, i) => -1 + (2 * i) / n), c0 = hex(color, 0.14), wall = [0.72, 0.6, 0.46];
  return voxels((i, j, k) => (side ? i > H[j * n + k] + 1 : i <= H[j * n + k] + 1), XS, E, E, (a, s, c) => {
    if (plain) return { col: c0 }; if (a === 0) { if (s === (side ? 1 : -1)) return { col: c0, uv: (p) => UV(0, (side ? 1 - p[2] : p[2] + 1) / 2, (p[1] + 1) / 2, 2) }; const up = (side ? 3 - c[0] : c[0]) / 2; return { col: [0.74 + 0.26 * up, 0.62 + 0.33 * up, 0.48 + 0.36 * up] }; }
    return c[a] === (s > 0 ? n - 1 : 0) ? { col: [1, 1, 1], uv: SIDE[a + ',' + s] } : { col: wall }; // 凹凸的側壁不貼圖案，免得看錯
  });
}
export const box = (color) => voxels(() => true, [-1, 1], [-1, 1], [-1, 1], () => ({ col: hex(color, 0.1) }));

// ---------- 機甲：每個部位是一塊合體磚，再加上裝甲和機件。座標都是那個部位自己的 [-1, 1] ----------
const DK = '#4a4466', DK2 = '#352f50', GD = '#ffd23f';
const slab = (o, x0, x1, y0, y1, z0, z1, c) => { voxels(() => true, [x0, x1], [y0, y1], [z0, z1], () => ({ col: hex(c, 0.06) }), o); return o; };
const both = (o, x0, x1, ...q) => { slab(o, x0, x1, ...q); slab(o, -x1, -x0, ...q); };
const tint = (c, k) => { const v = hex(c, k).map((q) => round(max(0, min(1, q)) * 255)); return '#' + v.map((q) => q.toString(16).padStart(2, '0')).join(''); };
/** 每隊頭上的招牌小吃 */
const HAT = {
  珍奶號: (o) => { slab(o, -0.72, 0.72, 1, 1.22, -0.72, 0.72, '#f7ead2'); slab(o, 0.12, 0.4, 1.22, 2.5, -0.14, 0.14, '#ff7eb0'); for (const x of [-0.5, -0.12]) slab(o, x - 0.16, x + 0.16, 1.22, 1.5, 0.1, 0.42, '#5a3424'); },
  雞排號: (o) => { slab(o, -0.95, 0.95, 1.1, 1.75, -0.16, 0.16, '#e8a03c'); slab(o, -0.65, 0.8, 1.75, 2.15, -0.15, 0.15, '#f2b552'); slab(o, -0.3, 0.45, 2.15, 2.45, -0.14, 0.14, '#e8a03c'); },
  滷味號: (o) => { slab(o, -0.75, -0.05, 1, 1.7, -0.35, 0.35, '#8f4f28'); slab(o, -0.58, -0.22, 1.18, 1.52, 0.35, 0.44, '#ffc21f'); slab(o, 0.1, 0.8, 1, 1.4, -0.4, 0.4, '#b9753c'); slab(o, 0.3, 0.42, 1.4, 2.3, -0.06, 0.06, '#f3deb0'); },
  蔥油餅號: (o) => { slab(o, -0.55, 0.55, 1.05, 2.35, -0.13, 0.13, '#ecb65a'); both(o, 0.55, 0.85, 1.3, 2.1, -0.13, 0.13, '#ecb65a'); for (const [x, y] of [[-0.3, 1.5], [0.25, 1.75], [-0.1, 2.05], [0.6, 1.6]]) slab(o, x - 0.09, x + 0.09, y - 0.08, y + 0.08, 0.13, 0.2, '#27b980'); },
  臭豆腐號: (o) => { slab(o, -0.55, 0.55, 1, 1.75, -0.5, 0.5, '#d99a45'); slab(o, -0.4, 0.4, 1.75, 1.95, -0.36, 0.36, '#f4efc8'); slab(o, -0.12, 0.3, 1.95, 2.1, -0.1, 0.25, '#ff5563'); },
  麻辣鍋號: (o) => { slab(o, -0.8, 0.8, 1, 1.35, -0.7, 0.7, '#c22b3a'); slab(o, -0.45, 0.45, 1.35, 1.8, -0.3, 0.3, '#ff7a2e'); slab(o, -0.22, 0.28, 1.8, 2.2, -0.2, 0.2, '#ffb52e'); slab(o, -0.05, 0.14, 2.2, 2.55, -0.1, 0.1, '#ffe27a'); },
  鹽酥雞號: (o) => { slab(o, -0.75, -0.2, 1, 1.5, -0.3, 0.3, '#e0913a'); slab(o, 0.05, 0.65, 1, 1.45, -0.35, 0.25, '#efaf4e'); slab(o, -0.4, 0.2, 1.5, 1.95, -0.25, 0.25, '#e7a044'); slab(o, 0.35, 0.75, 1.5, 1.72, -0.1, 0.3, '#27b980'); },
  芋圓號: (o) => { slab(o, -0.8, -0.24, 1, 1.52, -0.3, 0.3, '#a78bfa'); slab(o, -0.24, 0.32, 1, 1.46, -0.3, 0.35, '#ff9f43'); slab(o, 0.32, 0.82, 1, 1.5, -0.28, 0.28, '#ffe07a'); slab(o, -0.5, 0.06, 1.5, 2, -0.26, 0.26, '#ff9f43'); slab(o, 0.06, 0.58, 1.5, 1.98, -0.26, 0.26, '#a78bfa'); },
  大魔王: (o) => { both(o, 0.55, 0.9, 0.9, 1.6, -0.2, 0.2, '#ff5563'); both(o, 0.75, 1.08, 1.5, 2.3, -0.17, 0.17, '#ff8f97'); slab(o, -0.18, 0.18, 1, 1.75, -0.18, 0.18, GD); },
};
/** 一個部位的頂點。hurt：0 完好、1 掉一片肩甲、2 肩甲全掉、胸口裂開 */
export function limb(kind, seams, cA, cB, name, hurt = 0) {
  const o = [...half(seams, 0, cA, 1), ...half(seams, 1, cB, 1)], LA = tint(cA, 0.5), LB = tint(cB, 0.5);
  if (kind === 'foot') { slab(o, -1.14, 1.14, -1.16, -0.74, -1.12, 1.3, DK); slab(o, -0.78, 0.78, -0.62, 0.3, 1, 1.24, LA); slab(o, -0.5, 0.5, 1, 1.9, -0.5, 0.5, DK2); slab(o, -0.72, 0.72, 0.98, 1.24, -0.7, 0.7, DK); }
  if (kind === 'body') {
    slab(o, -1.05, 1.05, -1.1, -0.74, -1.06, 1.1, DK); slab(o, -0.26, 0.26, -1.14, -0.68, 1.1, 1.24, GD); slab(o, -0.42, 0.42, 0.98, 1.3, -0.45, 0.45, DK2); both(o, 0.35, 0.72, 0.6, 1.5, -1.5, -1, DK);
    slab(o, -0.5, 0.5, -0.42, 0.5, 1, 1.1, DK2); if (hurt < 2) { slab(o, -0.6, 0.6, 0.5, 0.66, 1, 1.2, LB); slab(o, -0.6, 0.6, -0.56, -0.42, 1, 1.2, LA); }
    for (const y of [-0.3, 0, 0.3]) both(o, 0.68, 0.9, y - 0.07, y + 0.07, 1, 1.06, DK2);
    if (hurt < 1) { slab(o, 0.86, 1.52, 0.52, 1.2, -0.82, 0.82, LB); slab(o, 0.95, 1.43, 1.2, 1.36, -0.55, 0.55, GD); } if (hurt < 2) { slab(o, -1.52, -0.86, 0.52, 1.2, -0.82, 0.82, LA); slab(o, -1.43, -0.95, 1.2, 1.36, -0.55, 0.55, GD); }
    if (hurt > 0) { slab(o, 0.2, 0.78, 0.1, 0.24, 1, 1.13, '#17122a'); slab(o, 0.45, 0.6, -0.2, 0.62, 1, 1.12, '#17122a'); } if (hurt > 1) { slab(o, -0.86, -0.3, -0.36, -0.2, 1, 1.14, '#17122a'); slab(o, -0.7, -0.54, -0.6, 0.1, 1, 1.13, '#17122a'); }
  }
  if (kind === 'hand') { slab(o, -0.78, 0.78, 1, 1.45, -0.78, 0.78, DK); slab(o, -1.12, 1.12, 0.52, 0.94, -1.12, 1.12, LA); for (let i = 0; i < 4; i++) slab(o, -0.92 + i * 0.47, -0.55 + i * 0.47, -0.8, -0.1, 1, 1.22, i < 2 ? LA : LB); }
  if (kind === 'head') { both(o, 1, 1.3, -0.45, 0.4, -0.4, 0.4, DK); both(o, 1.3, 1.44, -0.22, 0.18, -0.2, 0.2, GD); slab(o, -0.55, 0.55, -1.2, -0.94, 0.2, 1.1, DK); slab(o, -0.95, 0.95, 0.76, 1, 0.98, 1.16, LA); (HAT[name] || HAT.雞排號)(o); }
  return o;
}

// ---------- 場景：整張先畫好，換階段才重畫，玩的時候不花力氣 ----------
export function scene(cv, kind, W, H, d) {
  cv.width = round(W * d); cv.height = round(H * d); const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); const R = rnd(kind === 'arena' ? 11 : 5), hz = H * (kind === 'arena' ? 0.66 : 0.74);
  const lin = (y0, y1, ...s) => { const q = g.createLinearGradient(0, y0, 0, y1); s.forEach(([k, c]) => q.addColorStop(k, c)); return q; }, rad = (x, y, r, a, b) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
  const F = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, L = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const floorGrid = (a, b, line) => { F(lin(hz, H, [0, a], [1, b]), 0, hz, W, H - hz); for (let i = -9; i <= 9; i++) L(line, 1.5, [W / 2 + i * W * 0.055, hz], [W / 2 + i * W * 0.2, H]); for (let i = 1; i < 6; i++) { const y = hz + (H - hz) * (i / 5.4) ** 1.9; L(line, 1.5, [0, y], [W, y]); } };
  if (kind === 'arena') { // 夜市擂台
    F(lin(0, hz, [0, '#1a1450'], [0.55, '#4430a0'], [1, '#9a4bb0']), 0, 0, W, hz); for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + R() * 0.6})`; const s = 0.6 + R() * 1.3; g.fillRect(R() * W, R() * hz * 0.6, s, s); }
    g.fillStyle = rad(W * 0.8, H * 0.16, H * 0.3, '#ffe9b055', '#ffe9b000'); g.fillRect(0, 0, W, hz); g.fillStyle = '#ffeec2'; g.beginPath(); g.arc(W * 0.8, H * 0.16, H * 0.055, 0, 7); g.fill();
    for (const [c, lo, hi, win] of [['#3a2a86', 0.2, 0.42, '#ffd98a55'], ['#2a1f68', 0.1, 0.26, '#ffd98aaa']]) for (let x = -10; x < W;) { const w = 22 + R() * 34, h = H * (lo + R() * (hi - lo)); F(c, x, hz - h, w + 1, h); if (R() < 0.35) F(c, x + w * 0.4, hz - h - 9, 3, 10); for (let y = hz - h + 6; y < hz - 8; y += 9) for (let q = x + 5; q < x + w - 5; q += 8) if (R() < 0.36) F(win, q, y, 3.5, 4.5); x += w; }
    const n = round(W / 74); for (let i = 0; i < n; i++) { const x = (i * W) / n + 3, w = W / n - 6, y = hz - H * 0.135, c = ['#ff5563', '#ffc21f', '#27b980', '#3b86ff', '#ff7eb0'][i % 5]; F('#231a55', x + 3, y + 10, w - 6, hz - y - 10); F(rad(x + w / 2, y + H * 0.08, w * 0.7, '#ffdf9acc', '#ff9f4333'), x + 5, y + 13, w - 10, hz - y - 20); F('#3b2c80', x, hz - 9, w, 9); const k = 6; for (let q = 0; q < k; q++) { g.fillStyle = q % 2 ? '#fff3dc' : c; g.beginPath(); const a = x + (w * q) / k, b = w / k; g.moveTo(a, y); g.lineTo(a + b, y); g.lineTo(a + b, y + 11); g.arc(a + b / 2, y + 11, b / 2, 0, PI); g.closePath(); g.fill(); } }
    for (let i = 0; i < 2; i++) { const y0 = H * (0.2 + i * 0.09), pt = (k) => [W * k, y0 + sin(k * PI * (2 + i)) ** 2 * H * 0.07]; L('#1a1450', 2, ...Array.from({ length: 41 }, (_, k) => pt(k / 40))); for (let k = 1; k < 14; k++) { const [x, y] = pt((k + i * 0.5) / 14); g.fillStyle = rad(x, y + 7, 22, '#ff7a4a66', '#ff7a4a00'); g.fillRect(x - 22, y - 15, 44, 44); g.fillStyle = k % 3 ? '#ff5a4a' : '#ffc21f'; g.beginPath(); g.ellipse(x, y + 7, 6, 7, 0, 0, 7); g.fill(); F('#ffe9b0', x - 3, y - 1, 6, 2); F('#ffe9b0', x - 3, y + 13, 6, 2); } }
    floorGrid('#5a3bb4', '#2a1f78', '#b79bff30'); for (const [k, c, w] of [[1, '#8fe9ff30', 9], [1, '#8fe9ffa0', 2.5], [0.72, '#ff7eb060', 2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(W / 2, hz + (H - hz) * 0.5, W * 0.46 * k, (H - hz) * 0.42 * k, 0, 0, 7); g.stroke(); }
  } else { // 造機甲的工廠
    F(lin(0, hz, [0, '#2a2275'], [1, '#4d41c4']), 0, 0, W, hz); for (let x = 0; x < W; x += W / 9) { F('#ffffff08', x + 3, 0, W / 9 - 6, hz); L('#1d1758', 2, [x, 0], [x, hz]); for (const y of [0.32, 0.58]) { F('#1d175866', x + 3, H * y, W / 9 - 6, 2); for (const q of [9, W / 9 - 12]) { F('#8f86e055', x + q, H * y - 6, 3, 3); F('#8f86e055', x + q, H * y + 6, 3, 3); } } }
    for (const [x, y, r, k] of [[W * 0.5, H * 0.44, H * 0.3, 16], [W * 0.27, H * 0.62, H * 0.13, 11], [W * 0.73, H * 0.62, H * 0.13, 11]]) { g.save(); g.translate(x, y); g.fillStyle = '#3a30a2'; for (let i = 0; i < k; i++) { g.rotate((2 * PI) / k); g.fillRect(-r * 0.09, -r * 1.14, r * 0.18, r * 0.3); } g.beginPath(); g.arc(0, 0, r, 0, 7); g.arc(0, 0, r * 0.62, 0, 7, true); g.fill(); g.strokeStyle = '#6257d866'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r * 0.93, 0, 7); g.stroke(); g.restore(); }
    F('#1f1960', 0, H * 0.02, W, 7); F('#1f1960', 0, H * 0.125, W, 5); for (let x = -20; x < W + 20; x += 40) L('#1f1960', 4, [x, H * 0.125], [x + 20, H * 0.03], [x + 40, H * 0.125]);
    for (const x of [0.115, 0.5, 0.885]) { const X = W * x, y = H * 0.17; L('#1f1960', 3, [X, 0], [X, y]); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(X - 17, y + 9); g.lineTo(X - 7, y - 3); g.lineTo(X + 7, y - 3); g.lineTo(X + 17, y + 9); g.fill(); g.save(); g.beginPath(); g.moveTo(X - 15, y + 9); g.lineTo(X + 15, y + 9); g.lineTo(X + W * 0.105, hz + H * 0.1); g.lineTo(X - W * 0.105, hz + H * 0.1); g.clip(); F(lin(y, hz + H * 0.1, [0, '#fff3c04d'], [1, '#fff3c000']), 0, y, W, H); g.restore(); }
    for (const s of [0, 1]) { const X = (v) => (s ? W - v : v), w = W * 0.205; g.lineJoin = 'round'; L('#241d6c', 13, [X(4), hz], [X(4), H * 0.36], [X(w * 0.34), H * 0.25]); L('#ffb52e', 4, [X(4), hz], [X(4), H * 0.36], [X(w * 0.34), H * 0.25]); g.fillStyle = '#241d6c'; for (const [a, b, r] of [[4, H * 0.36, 9], [w * 0.34, H * 0.25, 7]]) { g.beginPath(); g.arc(X(a), b, r, 0, 7); g.fill(); } }
    floorGrid('#4a3fc0', '#2c2488', '#a79dff2b'); F('#1f1960', 0, hz - 3, W, 11); for (let x = -12; x < W; x += 24) { g.fillStyle = '#ffd23fb0'; g.beginPath(); g.moveTo(x, hz + 7); g.lineTo(x + 12, hz + 7); g.lineTo(x + 20, hz - 2); g.lineTo(x + 8, hz - 2); g.fill(); }
  }
  // 中間乾淨、上下壓暗，磚塊和字才看得清楚
  g.save(); g.translate(W / 2, H * 0.5); g.scale(W * 0.36, H * 0.52); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1), cc = kind === 'arena' ? '#3f2f9c' : '#5145d6'; q.addColorStop(0, cc + 'ee'); q.addColorStop(0.55, cc + 'c8'); q.addColorStop(1, cc + '00'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore();
  F(lin(0, H * 0.2, [0, '#150f3d99'], [1, '#150f3d00']), 0, 0, W, H * 0.2); F(lin(H * 0.8, H, [0, '#150f3d00'], [1, '#150f3d80']), 0, H * 0.8, W, H * 0.2); mood(g, W, H);
}
/** 擂台邊的觀眾，會跟著跳 */
export function crowd(cv, W, h, d) {
  cv.width = round(W * d); cv.height = round(h * d); const g = cv.getContext('2d'), R = rnd(3); g.setTransform(d, 0, 0, d, 0, 0);
  for (const [c, dy, s] of [['#3a2c8c', 0, 0.8], ['#2a1f6c', h * 0.22, 1]]) for (let x = -8; x < W + 10; x += 17 * s + R() * 9) { const r = (7 + R() * 3) * s, y = dy + h * 0.5 + R() * 3; g.fillStyle = c; g.beginPath(); g.moveTo(x - r, h + 2); g.lineTo(x - r, y); g.arc(x, y, r, PI, 0); g.lineTo(x + r, h + 2); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - r * 0.45, y - 1, 2.2, 3); g.fillRect(x + r * 0.25, y - 1, 2.2, 3); if (R() < 0.3) { g.strokeStyle = ['#ffd23f', '#8fe9ff', '#ff7eb0'][floor(R() * 3)]; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + r + 3, y - 9); g.stroke(); } }
}
