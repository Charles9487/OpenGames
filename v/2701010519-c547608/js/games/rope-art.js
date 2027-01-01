// 霓虹牽線隊的畫：招牌牆、釘子、插座、燈泡、大樓和夜景。都先畫成點陣存起來，每一格只要貼上去，舊手機才不會卡。
import { W, H, PEG } from '../rope-geo.js';
import { mix, glow as halo } from '../fx.js';

const { sin, cos, floor, round, max, min, PI } = Math;
const rnd = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
const make = (w, h) => { const c = document.createElement('canvas'); c.width = max(1, round(w)); c.height = max(1, round(h)); return c; };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
const lin = (g, x0, y0, x1, y1, ...s) => { const q = g.createLinearGradient(x0, y0, x1, y1); for (const [k, c] of s) q.addColorStop(k, c); return q; };
const rad = (g, x, y, r, ...s) => { const q = g.createRadialGradient(x, y, 0, x, y, r); for (const [k, c] of s) q.addColorStop(k, c); return q; };
/** 只留最近用過的 n 張 */
const shelf = (n) => { const m = new Map(); return (k, f) => { let v = m.get(k); if (v) m.delete(k); else v = f(); m.set(k, v); if (m.size > n) m.delete(m.keys().next().value); return v; }; };

/** 霓虹燈管：外暈、燈色、白熱的芯 */
export function tube(g, w, col, a = 1) { g.lineCap = g.lineJoin = 'round'; g.strokeStyle = col; g.globalAlpha = 0.1 * a; g.lineWidth = w * 6; g.stroke(); g.globalAlpha = 0.24 * a; g.lineWidth = w * 3; g.stroke(); g.globalAlpha = a; g.lineWidth = w * 1.25; g.stroke(); g.strokeStyle = mix(col, '#ffffff', 0.72); g.lineWidth = w * 0.5; g.stroke(); g.globalAlpha = 1; }

// ---------- 招牌牆 ----------
export const PAD = 0.75; // 牆圖比招牌大一圈，放外框和光暈
const walls = shelf(5);
/** 一面招牌：磚牆（頂樓是透明鷹架）、燈光、管線、店名漆字、外框霓虹。col 是隊伍顏色 */
export const wall = (F, col, px) => walls([F.key, F.m === 'roof', col, px].join(), () => paintWall(F, col, px));
function paintWall(F, col, px) {
  const o = make((W + PAD * 2) * px, (H + PAD * 2) * px), g = o.getContext('2d'); g.scale(px, px); g.translate(PAD, PAD); const roof = F.m === 'roof';
  if (roof) { // 鷹架：後面看得到夜景
    for (const x of [1.6, 12.4]) { g.fillStyle = '#0c0828'; g.fillRect(x - 0.16, H - 0.2, 0.32, 1); }
    rr(g, 0, 0, W, H, 0.5); g.fillStyle = '#0b0730b8'; g.fill(); g.save(); g.clip(); g.lineWidth = 0.05; g.strokeStyle = '#a89bff26'; g.beginPath(); for (let x = 0; x <= W; x += 2) { g.moveTo(x, 0); g.lineTo(x, H); g.moveTo(x, 0); g.lineTo(x + 2, 3); g.moveTo(x + 2, 3); g.lineTo(x, 6); g.moveTo(x, 6); g.lineTo(x + 2, H); } for (const y of [3, 6]) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
    g.fillStyle = lin(g, 0, 0, 0, H, [0, '#ffffff10'], [0.4, '#ffffff00']); g.fillRect(0, 0, W, H); g.restore();
  } else {
    const A = mix('#2c2160', F.c, 0.13), B = mix('#1a1238', F.c, 0.05), seed = F.shop.n.charCodeAt(0); rr(g, 0, 0, W, H, 0.5); g.save(); g.clip(); g.fillStyle = mix(B, '#000000', 0.35); g.fillRect(0, 0, W, H);
    for (let y = 0; y < 18; y++) for (let x = y % 2 ? -0.55 : 0, i = 0; x < W; x += 1.1, i++) { const v = rnd(i + seed, y), c = mix(mix(A, B, y / 18), v > 0.5 ? '#ffffff' : '#000000', Math.abs(v - 0.5) * 0.16), X = x + 0.03, Y = y * 0.5 + 0.03; g.fillStyle = c; g.fillRect(X, Y, 1.04, 0.44); g.fillStyle = '#ffffff12'; g.fillRect(X, Y, 1.04, 0.045); g.fillStyle = '#00000030'; g.fillRect(X, Y + 0.38, 1.04, 0.06); if (v > 0.93) { g.fillStyle = '#00000026'; g.fillRect(X, Y, 1.04, 0.44); } }
    // 店名：舊舊的漆字
    g.save(); g.globalAlpha = 0.06; g.fillStyle = '#ffffff'; g.font = `900 ${F.shop.n.length > 3 ? 2.9 : 3.5}px "Chiron GoRound TC","PingFang TC","Noto Sans TC",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(F.shop.n, W / 2, H / 2 + 0.1); g.restore();
    for (let k = 0; k < 7; k++) { const x = rnd(k, seed) * W, l = 1 + rnd(k, 3) * 2.6; g.fillStyle = lin(g, 0, 0, 0, l, [0, '#00000038'], [1, '#00000000']); g.fillRect(x, 0, 0.2 + rnd(k, 5) * 0.5, l); } // 雨痕
    // 管線和接線盒
    const pipe = (P, w, c) => { g.lineJoin = 'round'; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.strokeStyle = '#00000050'; g.lineWidth = w * 1.5; g.save(); g.translate(0.06, 0.1); g.stroke(); g.restore(); g.strokeStyle = mix(c, '#000000', 0.45); g.lineWidth = w; g.stroke(); g.strokeStyle = c; g.lineWidth = w * 0.45; g.stroke(); };
    pipe([[0, 0.42], [13.52, 0.42], [13.52, H]], 0.2, '#5a4f8e'); pipe([[0.4, 0.42], [0.4, H]], 0.13, '#4d4380'); g.fillStyle = '#6a5fa0'; for (const x of [2.4, 5.6, 8.9, 12]) g.fillRect(x, 0.28, 0.16, 0.28); for (const y of [2.6, 5.4, 7.6]) g.fillRect(13.38, y, 0.28, 0.16);
    rr(g, 13.18, 3.6, 0.68, 0.9, 0.08); g.fillStyle = '#3d3470'; g.fill(); g.strokeStyle = '#1a1238'; g.lineWidth = 0.05; g.stroke(); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(13.55, 3.72); g.lineTo(13.36, 4.1); g.lineTo(13.5, 4.1); g.lineTo(13.45, 4.38); g.lineTo(13.68, 3.98); g.lineTo(13.53, 3.98); g.closePath(); g.fill();
    // 上面兩盞投射燈的光、招牌自己的反光、暗角
    g.globalCompositeOperation = 'lighter'; for (const x of [3.5, 10.5]) { g.save(); g.translate(x, -0.6); g.scale(1, 1.5); g.fillStyle = rad(g, 0, 0, 5, [0, '#ffdca64d'], [0.4, '#ffb87a1f'], [1, '#00000000']); g.fillRect(-6, 0, 12, 8); g.restore(); } g.fillStyle = rad(g, W / 2, H * 0.55, 7, [0, F.c + '26'], [1, F.c + '00']); g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    g.save(); g.translate(W / 2, H / 2); g.scale(1, H / W); g.fillStyle = rad(g, 0, 0, W * 0.72, [0, '#00000000'], [0.62, '#00000000'], [1, '#05021aa8']); g.fillRect(-W, -W, W * 2, W * 2); g.restore();
    g.fillStyle = lin(g, 0, H - 0.42, 0, H, [0, '#4b4183'], [0.25, '#332a63'], [1, '#1d1540']); g.fillRect(0, H - 0.4, W, 0.4); g.fillStyle = '#ffffff30'; g.fillRect(0, H - 0.4, W, 0.04); g.restore();
  }
  // 外框：金屬框、隊伍顏色的燈管、四角螺絲
  rr(g, -0.12, -0.12, W + 0.24, H + 0.24, 0.6); g.strokeStyle = '#0a0622'; g.lineWidth = 0.46; g.stroke(); g.strokeStyle = lin(g, 0, 0, 0, H, [0, '#9a8fd6'], [0.5, '#4a3f80'], [1, '#2a2255']); g.lineWidth = 0.3; g.stroke(); rr(g, -0.12, -0.12, W + 0.24, H + 0.24, 0.6); tube(g, 0.085, col, 1);
  for (const x of [0.12, W - 0.12]) for (const y of [0.12, H - 0.12]) { g.fillStyle = '#120c30'; g.beginPath(); g.arc(x, y, 0.2, 0, 7); g.fill(); g.fillStyle = '#b9aee8'; g.beginPath(); g.arc(x, y, 0.14, 0, 7); g.fill(); g.strokeStyle = '#4a3f80'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(x - 0.09, y - 0.06); g.lineTo(x + 0.09, y + 0.06); g.stroke(); }
  return o;
}

// ---------- 小零件。單位是招牌的一格，畫在中心 ----------
const bits = new Map();
/** 貼一個小零件：k 名字、r 半徑、f(g) 怎麼畫（中心在原點） */
export function bit(g, k, x, y, r, px, f, z = 1) { const id = k + '/' + round(px); let o = bits.get(id); if (!o) { if (bits.size > 90) bits.clear(); o = make(r * 2 * px, r * 2 * px); const q = o.getContext('2d'); q.scale(px, px); q.translate(r, r); f(q); bits.set(id, o); } r *= z; g.drawImage(o, x - r, y - r, r * 2, r * 2); }
const ball = (g, r, a, b, c) => { g.fillStyle = '#0a0620'; g.beginPath(); g.arc(0, 0, r + 0.05, 0, 7); g.fill(); const q = g.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r); q.addColorStop(0, a); q.addColorStop(0.55, b); q.addColorStop(1, c); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
/** 釘子。kind：off 沒碰到、on 被繩子繞到、hot 燙的 */
export const peg = (g, kind, x, y, px, col) => bit(g, 'peg' + kind + (kind === 'on' ? col : ''), x, y, 0.95, px, (q) => {
  if (kind === 'on') { q.fillStyle = rad(q, 0, 0, 0.95, [0, '#fff3c4aa'], [0.35, col + '66'], [1, col + '00']); q.fillRect(-1, -1, 2, 2); } else { q.save(); q.translate(0.1, 0.17); q.fillStyle = rad(q, 0, 0, 0.46, [0, '#00000090'], [0.6, '#00000070'], [1, '#00000000']); q.fillRect(-0.6, -0.6, 1.2, 1.2); q.restore(); }
  q.fillStyle = '#1a1238'; q.beginPath(); q.arc(0, 0, PEG * 1.42, 0, 7); q.fill(); q.fillStyle = kind === 'hot' ? '#7a1f14' : '#6b5f9e'; q.beginPath(); q.arc(0, 0, PEG * 1.28, 0, 7); q.fill(); // 底座
  if (kind === 'hot') { ball(q, PEG, '#fff0a8', '#ff5a2a', '#a3140a'); q.strokeStyle = '#ffd0a0'; q.lineWidth = 0.04; q.beginPath(); for (let a = 0; a < 11; a += 0.3) q.lineTo(cos(a) * a * 0.018, sin(a) * a * 0.018); q.stroke(); } else ball(q, PEG, '#ffffff', kind === 'on' ? '#ffeaa0' : '#dcc07c', kind === 'on' ? '#ffb52e' : '#7d6230');
  q.fillStyle = '#ffffffd0'; q.beginPath(); q.ellipse(-0.09, -0.11, 0.075, 0.05, -0.7, 0, 7); q.fill();
});
/** 插座：金屬面板、發光的圈、兩個孔 */
export const socket = (g, x, y, px, col, on, z = 1) => bit(g, 'sock' + col + on, x, y, 1.15, px, (q) => {
  q.fillStyle = rad(q, 0, 0, 1.15, [0, col + (on ? 'aa' : '40')], [0.5, col + (on ? '55' : '22')], [1, col + '00']); q.fillRect(-1.2, -1.2, 2.4, 2.4);
  q.fillStyle = '#0a0620'; q.beginPath(); q.arc(0, 0, 0.72, 0, 7); q.fill(); q.fillStyle = lin(q, 0, -0.66, 0, 0.66, [0, '#7d72b8'], [1, '#2f2660']); q.beginPath(); q.arc(0, 0, 0.67, 0, 7); q.fill(); q.fillStyle = lin(q, 0, -0.5, 0, 0.5, [0, '#0e0828'], [1, '#2a2058']); q.beginPath(); q.arc(0, 0, 0.5, 0, 7); q.fill();
  q.beginPath(); q.arc(0, 0, 0.57, 0, 7); tube(q, 0.075, col, on ? 1 : 0.8); for (const s of [-0.18, 0.18]) { rr(q, s - 0.065, -0.2, 0.13, 0.4, 0.05); q.fillStyle = on ? '#ffffff' : col; q.fill(); }
}, z);
/** 繩子的固定點：鎖在牆上的夾子，左右兩半是兩個人的顏色 */
export const clamp = (g, x, y, px, a, b) => bit(g, 'clamp', x, y, 0.8, px, (q) => {
  q.fillStyle = rad(q, 0.06, 0.12, 0.75, [0, '#00000099'], [0.6, '#00000060'], [1, '#00000000']); q.fillRect(-0.8, -0.8, 1.6, 1.6); rr(q, -0.46, -0.46, 0.92, 0.92, 0.2); q.fillStyle = '#0a0620'; q.fill(); rr(q, -0.4, -0.4, 0.8, 0.8, 0.16); q.fillStyle = lin(q, 0, -0.4, 0, 0.4, [0, '#d9d2f7'], [0.5, '#8d83c6'], [1, '#4a3f80']); q.fill();
  for (const [c, k] of [[a, 1], [b, -1]]) { q.fillStyle = c; q.beginPath(); q.arc(0, 0, 0.27, PI / 2, -PI / 2, k < 0); q.fill(); } q.strokeStyle = '#0a0620'; q.lineWidth = 0.07; q.beginPath(); q.arc(0, 0, 0.27, 0, 7); q.moveTo(0, -0.27); q.lineTo(0, 0.27); q.stroke(); q.fillStyle = '#ffffffc0'; q.fillRect(-0.34, -0.36, 0.5, 0.05);
});
let shade = null;
/** 停電：整面招牌變暗，只有 P 這幾個點旁邊看得到。r 看得到多遠 */
export function night(g, P, r, ox, a) {
  const k = 10; shade ??= make(W * k, H * k); const q = shade.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W * k, H * k); q.fillStyle = '#04021a'; q.globalAlpha = a; q.fillRect(0, 0, W * k, H * k); q.globalAlpha = 1; q.globalCompositeOperation = 'destination-out';
  for (const [x, y] of P) { q.fillStyle = rad(q, x * k, y * k, r * k, [0, '#000000ff'], [0.62, '#000000e8'], [1, '#00000000']); q.fillRect((x - r) * k, (y - r) * k, r * 2 * k, r * 2 * k); } g.drawImage(shade, -ox, 0, W, H);
}
/** 燈繩上的燈泡 */
export const bulb = (g, x, y, px, col, on) => bit(g, 'bulb' + col + on, x, y, 0.36, px, (q) => {
  if (on) { q.fillStyle = rad(q, 0, 0, 0.36, [0, '#ffffffdd'], [0.35, col + '99'], [1, col + '00']); q.fillRect(-0.4, -0.4, 0.8, 0.8); } q.fillStyle = '#120a2e'; q.beginPath(); q.arc(0, 0, 0.135, 0, 7); q.fill(); q.fillStyle = on ? '#ffffff' : mix(col, '#ffffff', 0.35); q.beginPath(); q.arc(0, 0, 0.1, 0, 7); q.fill(); if (!on) { q.fillStyle = '#ffffffb0'; q.beginPath(); q.arc(-0.03, -0.035, 0.03, 0, 7); q.fill(); }
});

// ---------- 夜景 ----------
const skies = shelf(3);
/** 整片夜景，w×h 是圖的大小，lights 0 到 1：城裡亮了多少燈 */
export const sky = (w, h, lights = 0.5) => skies([round(w), round(h), lights].join(), () => {
  const o = make(w, h), g = o.getContext('2d'); w = o.width; h = o.height; const u = h / 100;
  g.fillStyle = lin(g, 0, 0, 0, h, [0, '#06061f'], [0.34, '#150f45'], [0.58, '#3f1f6e'], [0.76, '#8f3b86'], [0.9, '#e2708a'], [1, '#ffb27a']); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 130; i++) { const x = rnd(i, 1) * w, y = rnd(i, 2) * rnd(i, 7) * h * 0.72, r = (0.16 + rnd(i, 3) * 0.3) * u; g.globalAlpha = 0.35 + rnd(i, 4) * 0.65; g.fillStyle = rnd(i, 5) > 0.8 ? '#ffd9b0' : '#ffffff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (i % 19 === 0) { g.fillRect(x - r * 5, y - r * 0.22, r * 10, r * 0.44); g.fillRect(x - r * 0.22, y - r * 5, r * 0.44, r * 10); } } g.globalAlpha = 1;
  const mx = w * 0.865, my = h * 0.2, mr = 6.4 * u; g.fillStyle = rad(g, mx, my, mr * 4.6, [0, '#fff2c866'], [0.25, '#ffdca830'], [1, '#ffdca800']); g.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10); g.fillStyle = rad(g, mx - mr * 0.3, my - mr * 0.3, mr * 1.5, [0, '#fffdf0'], [0.7, '#ffe9b8'], [1, '#e8bd85']); g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill(); g.fillStyle = '#d9b07a50'; for (const [a, b, c] of [[-0.35, -0.2, 0.2], [0.3, 0.25, 0.26], [0.1, -0.5, 0.12], [-0.25, 0.45, 0.14]]) { g.beginPath(); g.arc(mx + a * mr, my + b * mr, c * mr, 0, 7); g.fill(); }
  for (let i = 0; i < 9; i++) { const x = rnd(i, 11) * w, y = h * (0.3 + rnd(i, 12) * 0.3), a = (14 + rnd(i, 13) * 22) * u; g.save(); g.translate(x, y); g.scale(1, 0.1); g.fillStyle = rad(g, 0, 0, a, [0, '#ff9ec02e'], [1, '#ff9ec000']); g.fillRect(-a, -a, a * 2, a * 2); g.restore(); }
  // 三層樓群，越遠越淡
  const row = (seed, base, lo, hi, bw, body, top, win, dens, near) => { let x = -rnd(seed) * bw * u; for (let i = 0; x < w; i++) { const b = bw * (0.65 + rnd(i, seed) * 0.8) * u, t = (lo + rnd(i, seed + 1) * (hi - lo)) * u, y = h - base * u - t; g.fillStyle = lin(g, 0, y, 0, h, [0, top], [0.55, body], [1, body]); g.fillRect(x, y, b, h - y); g.fillStyle = '#ffffff14'; g.fillRect(x, y, b, 0.35 * u); g.fillRect(x, y, 0.3 * u, h - y);
      const k = floor(rnd(i, seed + 2) * 6); g.fillStyle = top; if (k === 0) g.fillRect(x + b * 0.2, y - 2.2 * u, b * 0.6, 2.3 * u); else if (k === 1) { g.fillRect(x + b * 0.5 - 0.2 * u, y - 6 * u, 0.4 * u, 6 * u); g.fillStyle = '#ff4f5e'; g.beginPath(); g.arc(x + b * 0.5, y - 6 * u, 0.55 * u, 0, 7); g.fill(); g.fillStyle = rad(g, x + b * 0.5, y - 6 * u, 2.4 * u, [0, '#ff4f5e90'], [1, '#ff4f5e00']); g.fillRect(x + b * 0.5 - 3 * u, y - 9 * u, 6 * u, 6 * u); } else if (k === 2) { rr(g, x + b * 0.55, y - 3 * u, 2.6 * u, 3 * u, 0.6 * u); g.fill(); } else if (k === 3) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + b * 0.5, y - 3.4 * u); g.lineTo(x + b, y); g.fill(); }
      const s = near * u, cx = max(1, floor((b - s * 0.6) / (s * 1.5))), pad = (b - cx * s * 1.5 + s * 0.5) / 2; for (let r = 0; r * s * 2 < t - s; r++) for (let c = 0; c < cx; c++) { const v = rnd(i * 31 + c, r + seed * 7); if (v < dens) { g.fillStyle = v < dens * 0.14 ? '#8fe3ff' : v < dens * 0.24 ? '#ff9ed0' : win; g.globalAlpha = 0.55 + rnd(c, r + i) * 0.45; g.fillRect(x + pad + c * s * 1.5, y + s * 0.9 + r * s * 2, s, s * 1.15); } } g.globalAlpha = 1;
      if (near > 1.4 && rnd(i, seed + 5) > 0.62) { const cc = ['#35d6ff', '#ff5cf0', '#7dff6b', '#ffb02e'][i % 4], sx = x + b * 0.76, sy = y + 4 * u, sh = min(13 * u, t * 0.5); g.fillStyle = cc + '30'; g.fillRect(sx - 1.4 * u, sy - 1.2 * u, 4.6 * u, sh + 2.4 * u); g.fillStyle = '#0a0622'; g.fillRect(sx, sy, 1.9 * u, sh); g.strokeStyle = cc; g.lineWidth = 0.4 * u; g.strokeRect(sx, sy, 1.9 * u, sh); g.fillStyle = cc; for (let q = 1.2 * u; q < sh - u; q += 2 * u) g.fillRect(sx + 0.55 * u, sy + q, 0.8 * u, 1.1 * u); }
      x += b + rnd(i, seed + 3) * 0.7 * u; } };
  const haze = (y, a) => { g.fillStyle = lin(g, 0, h * y, 0, h, [0, '#ff7fa000'], [1, '#ff7fa0' + a]); g.fillRect(0, h * y, w, h); };
  row(3, 0, 20, 42, 6.5, '#54307f', '#6a3a8c', '#ffd9a0', 0.16 + lights * 0.3, 0.75); haze(0.6, '55');
  // 遠方最高的那棟：一節一節往上疊
  { const x = w * 0.2, n = 7, b = 8 * u; let y = h - 24 * u; g.fillStyle = '#4a2a78'; g.fillRect(x - b * 0.62, y, b * 1.24, 30 * u); for (let i = 0; i < n; i++) { const t = 4.4 * u, a = b * (0.5 - i * 0.012); g.fillStyle = lin(g, x - a, 0, x + a, 0, [0, '#7a4a9e'], [0.5, '#56318a'], [1, '#3c2168']); g.beginPath(); g.moveTo(x - a * 0.82, y); g.lineTo(x - a * 1.12, y - t); g.lineTo(x + a * 1.12, y - t); g.lineTo(x + a * 0.82, y); g.fill(); g.fillStyle = ['#ffd23f', '#ff8a3d', '#ff4f9a', '#b98bff', '#35d6ff', '#5cf2c8', '#7dff6b'][i]; g.globalAlpha = 0.35 + lights * 0.65; g.fillRect(x - a * 1.12, y - t, a * 2.24, 0.6 * u); g.globalAlpha = 0.5; g.fillStyle = '#ffe2b0'; for (let c = -2; c <= 2; c++) g.fillRect(x + c * a * 0.36 - 0.3 * u, y - t * 0.62, 0.6 * u, 1.5 * u); g.globalAlpha = 1; y -= t; } g.fillStyle = '#7a4a9e'; g.fillRect(x - 1.4 * u, y - 2.4 * u, 2.8 * u, 2.4 * u); g.fillRect(x - 0.28 * u, y - 10 * u, 0.56 * u, 8 * u); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y - 10 * u, 0.6 * u, 0, 7); g.fill(); }
  row(17, 0, 13, 31, 9.5, '#2b1859', '#3a2170', '#ffcf80', 0.2 + lights * 0.36, 1.15); haze(0.76, '3c'); row(29, 0, 5, 19, 14, '#120a30', '#1c1145', '#ffc766', 0.18 + lights * 0.4, 1.75);
  return o;
});

// ---------- 大樓。一層是 40×11，招牌的中心在 (0, 0) ----------
export const FW = 40, FH = 11;
const WIN = [-18.3, -14.9, -11.5, 11.5, 14.9, 18.3], tiles = new Map();
const glass = (q, x) => { rr(q, x - 1.25, -3.7, 2.5, 5.6, 0.16); };
/** 一層樓的外牆。lay：wall 牆、win 亮起來的窗、shop 店面（lit 亮招牌） */
function face(q, v, lay) {
  if (lay === 'wall') {
    q.fillStyle = lin(q, 0, -5.5, 0, 5.5, [0, '#2f2566'], [1, '#231a4f']); q.fillRect(-FW / 2, -5.5, FW, FH); for (let y = -5.2; y < 4.8; y += 0.9) { q.fillStyle = '#ffffff07'; q.fillRect(-FW / 2, y, FW, 0.06); } for (const x of [-20, -16.6, -13.2, -9.4, 8.6, 12.4, 15.8, 19.2]) { q.fillStyle = lin(q, x, 0, x + 0.8, 0, [0, '#4b4090'], [0.4, '#3a3075'], [1, '#1c143f']); q.fillRect(x, -5.5, 0.8, FH); }
    WIN.forEach((x, i) => { q.fillStyle = '#0c0726'; rr(q, x - 1.5, -3.95, 3, 6.1, 0.25); q.fill(); glass(q, x); q.fillStyle = lin(q, x, -3.7, x, 1.9, [0, '#2a2466'], [0.6, '#191344'], [1, '#120c33']); q.fill(); q.save(); q.clip(); q.fillStyle = '#8fa0ff1c'; q.beginPath(); q.moveTo(x - 1.2, 0.4); q.lineTo(x + 0.7, -3.7); q.lineTo(x + 1.3, -3.7); q.lineTo(x - 0.6, 1.9); q.fill(); q.restore(); q.strokeStyle = '#4b4090'; q.lineWidth = 0.12; q.beginPath(); q.moveTo(x, -3.7); q.lineTo(x, 1.9); q.moveTo(x - 1.25, -1.6); q.lineTo(x + 1.25, -1.6); q.stroke(); q.fillStyle = '#5a4fa0'; q.fillRect(x - 1.65, 2.05, 3.3, 0.3); q.fillStyle = '#00000050'; q.fillRect(x - 1.65, 2.35, 3.3, 0.2);
      const k = (i + v * 2) % 5; if (k === 0) { rr(q, x - 1, 2.75, 2.1, 1.35, 0.15); q.fillStyle = '#8d86b8'; q.fill(); q.fillStyle = '#39306b'; q.beginPath(); q.arc(x - 0.2, 3.42, 0.5, 0, 7); q.fill(); q.fillStyle = '#6a6296'; q.fillRect(x + 0.55, 2.95, 0.35, 0.9); } else if (k === 1) { for (let j = 0; j < 4; j++) { q.fillStyle = ['#2f8f5f', '#3fae6d', '#267a50', '#48c07d'][j]; q.beginPath(); q.arc(x - 0.9 + j * 0.6, 1.8 - (j % 2) * 0.2, 0.42, 0, 7); q.fill(); } q.fillStyle = '#a5562a'; q.fillRect(x - 1.25, 1.95, 2.5, 0.32); } else if (k === 2) { q.strokeStyle = '#9d92d8'; q.lineWidth = 0.07; q.beginPath(); q.moveTo(x - 1.5, 2.9); q.lineTo(x + 1.5, 2.9); q.stroke(); ['#ff8fb0', '#8fd3ff', '#ffe08a'].forEach((c, j) => { q.fillStyle = mix(c, '#231a4f', 0.35); q.fillRect(x - 1.2 + j * 0.9, 2.9, 0.65, 1); }); } });
    q.fillStyle = '#0c0726a0'; rr(q, -8.3, -5.4, 16.6, 10.5, 0.7); q.fill(); q.fillStyle = lin(q, 0, 4.85, 0, 5.5, [0, '#6a5fb4'], [0.3, '#463b85'], [1, '#1c143f']); q.fillRect(-FW / 2, 4.95, FW, 0.55); q.fillStyle = '#ffffff30'; q.fillRect(-FW / 2, 4.95, FW, 0.07);
  } else WIN.forEach((x, i) => { // 亮窗：每扇顏色和裡面的人不一樣
    const s = rnd(i, v + 3), c = s > 0.8 ? '#8fe3ff' : s > 0.62 ? '#ff9ed0' : '#ffc766'; q.save(); q.translate(x, -0.9); q.scale(1, 1.6); q.fillStyle = rad(q, 0, 0, 3.4, [0, c + '66'], [1, c + '00']); q.fillRect(-3.4, -3.4, 6.8, 6.8); q.restore(); glass(q, x); q.fillStyle = lin(q, x, -3.7, x, 1.9, [0, mix(c, '#ffffff', 0.55)], [1, c]); q.fill(); q.save(); q.clip(); q.fillStyle = '#3a1f4ad0'; const k = (i + v) % 4; if (k === 0) { q.beginPath(); q.arc(x - 0.3, 0.4, 0.5, 0, 7); q.fill(); rr(q, x - 0.95, 0.95, 1.3, 1.4, 0.4); q.fill(); q.lineWidth = 0.26; q.lineCap = 'round'; q.strokeStyle = '#3a1f4ad0'; q.beginPath(); q.moveTo(x - 0.8, 1.2); q.lineTo(x - 1.05, 0); q.moveTo(x + 0.25, 1.2); q.lineTo(x + 0.6, 0); q.stroke(); } else if (k === 1) { q.beginPath(); q.ellipse(x + 0.3, 1.5, 0.6, 0.55, 0, 0, 7); q.arc(x + 0.55, 0.85, 0.36, 0, 7); q.moveTo(x + 0.25, 0.75); q.lineTo(x + 0.3, 0.2); q.lineTo(x + 0.6, 0.55); q.lineTo(x + 0.85, 0.2); q.lineTo(x + 0.9, 0.8); q.fill(); } else if (k === 2) { q.fillStyle = '#c2554f90'; q.fillRect(x - 1.3, -3.8, 0.75, 6); q.fillRect(x + 0.55, -3.8, 0.75, 6); } q.restore(); q.strokeStyle = '#4b2f66'; q.lineWidth = 0.13; q.beginPath(); q.moveTo(x, -3.7); q.lineTo(x, 1.9); q.moveTo(x - 1.25, -1.6); q.lineTo(x + 1.25, -1.6); q.stroke(); });
}
/** 直接用向量畫一層（畫面停著時用，清楚） */
export const facade = (g, v, lay) => face(g, v % 3, lay);
/** 拉遠時用的小圖 */
export function tile(v, lay, px) { const k = [v % 3, lay, round(px)].join(); let o = tiles.get(k); if (!o) { if (tiles.size > 14) tiles.clear(); o = make(FW * px, FH * px); const q = o.getContext('2d'); q.scale(px, px); q.translate(FW / 2, FH / 2); face(q, v % 3, lay); tiles.set(k, o); } return o; }
const shops = shelf(22);
/** 拉遠時的招牌小圖：lit 才畫出圖樣 */
export const shopTile = (F, pts, lit, px) => shops([F.key, F.m, F.sock[0][0], lit, round(px)].join(), () => { const o = make((W + 1.5) * px, (H + 1.5) * px), g = o.getContext('2d'); g.scale(px, px); g.translate(PAD, PAD); g.drawImage(paintWall(F, lit ? F.c : '#5a4f9a', px), -PAD, -PAD, W + PAD * 2, H + PAD * 2); if (lit) { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); tube(g, 0.3, F.c, 1); halo(g, W / 2, H / 2, 7, F.c, 0.45); } return o; });
/** 屋頂：矮牆、水塔、天線、後面的招牌鷹架 */
export function rooftop(g) {
  g.fillStyle = lin(g, 0, 4.6, 0, 6.4, [0, '#6a5fb4'], [0.2, '#463b85'], [1, '#231a4f']); g.fillRect(-FW / 2 - 0.6, 4.7, FW + 1.2, 1.8); g.fillStyle = '#ffffff38'; g.fillRect(-FW / 2 - 0.6, 4.7, FW + 1.2, 0.1);
  for (const x of [-15.2]) { g.fillStyle = '#2a2158'; g.fillRect(x - 1.1, 3.6, 0.28, 1.2); g.fillRect(x + 0.85, 3.6, 0.28, 1.2); rr(g, x - 1.5, 1.1, 3, 2.7, 0.4); g.fillStyle = lin(g, x - 1.5, 0, x + 1.5, 0, [0, '#8d83c6'], [0.35, '#5f5499'], [1, '#2d2558']); g.fill(); g.fillStyle = '#ffffff22'; for (const y of [1.8, 2.8]) g.fillRect(x - 1.5, y, 3, 0.09); }
  g.strokeStyle = '#4b4090'; g.lineWidth = 0.22; g.beginPath(); g.moveTo(14.6, 4.8); g.lineTo(14.6, -4.5); g.moveTo(13.2, -2.6); g.lineTo(16, -2.6); g.moveTo(13.7, -3.6); g.lineTo(15.5, -3.6); g.stroke(); g.fillStyle = '#ff4f5e'; g.beginPath(); g.arc(14.6, -4.6, 0.3, 0, 7); g.fill();
}
/** 頂樓的大招牌：一排數字，四個都亮 */
export const bigSign = (F, digits, col, px) => shops(['big', digits.map((d) => d.k).join(), col, round(px)].join(), () => { const o = make((W + PAD * 2) * px, (H + PAD * 2) * px), g = o.getContext('2d'); g.drawImage(paintWall(F, col, px), 0, 0); g.scale(px, px); g.translate(PAD, PAD); halo(g, W / 2, H / 2, 8, '#ff5cf0', 0.35); digits.forEach((d, i) => { g.beginPath(); d.p.forEach(([x, y], j) => { const X = 2.15 + i * 3.24 + (x - 7) * 0.4, Y = H / 2 + (y - 4.7) * 0.86; j ? g.lineTo(X, Y) : g.moveTo(X, Y); }); tube(g, 0.26, ['#ff5cf0', '#ffd23f', '#35d6ff', '#7dff6b'][i % 4]); }); return o; });
/** 街上：人行道、路燈、騎樓 */
export function street(g) {
  g.fillStyle = '#0e0826'; g.fillRect(-90, 5.5, 180, 40); g.fillStyle = lin(g, 0, 5.5, 0, 8.5, [0, '#4a3f80'], [1, '#231a4f']); g.fillRect(-90, 5.5, 180, 2.4); g.fillStyle = '#ffffff20'; g.fillRect(-90, 5.5, 180, 0.12); g.fillStyle = '#ffe27a'; for (let x = -80; x < 80; x += 9) g.fillRect(x, 11.5, 4.5, 0.35);
  for (const x of [-34, -24, 24, 34]) { g.fillStyle = '#5a4f9a'; g.fillRect(x - 0.16, -1.5, 0.32, 7); g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(x, -1.8, 0.6, 0, 7); g.fill(); halo(g, x, -1.8, 4.5, '#ffd98a', 0.8); }
}
