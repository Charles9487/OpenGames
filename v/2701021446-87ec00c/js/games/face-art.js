// 史萊姆吊臂拼臉的圖：八張畫好的臉（五官分開畫）、配件、上傳的照片怎麼切成零件，還有工廠場景。
// 臉的座標是 -1 到 1（右下為正），位置和大小寫在 face-sim.js 的 BUILT。圖都先存成點陣，遊戲中只貼圖。
import { PARTS, CUTS, CUT, shape, jig } from '../face-sim.js';
import { PICS } from './face-pics.js';
import { INK, tone, mix, alpha, baked, texture, glow, slab } from '../fx.js';

const { sin, cos, max, min, PI, abs, hypot, round } = Math;
/** 臉的圖：1 單位幾個像素 */
export const T = 190;
const make = (w, h, f) => { const c = document.createElement('canvas'); c.width = max(1, round(w)); c.height = max(1, round(h)); f(c.getContext('2d'), c.width, c.height); return c; };

/* ---------- 畫筆：座標都是臉的單位 ---------- */
const pen = (g) => {
  const o = {
    g, fs(fill, line, w = 0.035) { if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(); } return o; },
    e(x, y, rx, ry = rx, a = 0, s = 0, t = 7) { g.beginPath(); g.ellipse(x, y, rx, ry, a, s, t); return o; },
    p(...q) { g.beginPath(); g.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]); return o; },
    c(...q) { g.beginPath(); g.moveTo(q[0], q[1]); let i = 2; for (; i + 3 < q.length; i += 4) g.quadraticCurveTo(q[i], q[i + 1], q[i + 2], q[i + 3]); return o; }, // 一段一段的曲線
    z() { g.closePath(); return o; }, r(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); return o; },
    lg(x0, y0, x1, y1, ...s) { const f = g.createLinearGradient(x0, y0, x1, y1); s.forEach((c, i) => f.addColorStop(i / (s.length - 1), c)); return f; },
    rg(x, y, r, ...s) { const f = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r); s.forEach((c, i) => f.addColorStop(i / (s.length - 1), c)); return f; },
  }; g.lineCap = g.lineJoin = 'round'; return o;
};
const head = (o, skin, path) => { const t = tone(skin); path(); o.fs(o.rg(0, 0, 1.05, t.l, skin, t.d), t.k, 0.045); };
const blush = (o, x, y, c = '#ff7a6b') => { for (const s of [-1, 1]) { const f = o.g.createRadialGradient(s * x, y, 0, s * x, y, 0.2); f.addColorStop(0, alpha(c, 0.45)); f.addColorStop(1, alpha(c, 0)); o.e(s * x, y, 0.2).fs(f); } };
/** 眼睛：白眼球加上瞳孔，光從左上來。m 是左右（-1 左眼、1 右眼） */
const ball = (o, x, y, rx, ry, iris, r = ry * 0.72, k = INK) => { o.e(x, y, rx, ry).fs(o.lg(0, y - ry, 0, y + ry, '#cfd3e6', '#ffffff', '#ffffff'), k, 0.035); o.g.save(); o.e(x, y, rx, ry); o.g.clip(); o.e(x, y + 0.01, r).fs(iris); o.e(x, y + 0.01, r * 0.55).fs(INK); o.g.restore(); o.e(x - r * 0.35, y - r * 0.38, r * 0.3).fs('#ffffff'); o.e(x + r * 0.35, y + r * 0.4, r * 0.14).fs('#ffffffc0'); };

/* 每張臉：bg 底色、base 沒有五官的臉、eye(o, m, w, h)、nose、mouth。五官畫在自己的方框裡，中心是 (0, 0) */
const DRAW = [
  { bg: '#f0a93a', base(o) { // 廠長
    o.r(-0.34, 0.6, 0.68, 0.5, 0.1).fs('#d99a72', INK, 0.04); o.c(-1, 1.1, -0.9, 0.78, -0.3, 0.82, 0, 1.0, 0.3, 0.82, 0.9, 0.78, 1, 1.1).z().fs('#3f7f8c', INK, 0.045); for (const s of [-1, 1]) { o.e(s * 0.74, 0.02, 0.12, 0.17).fs('#f0b58c', INK, 0.04); o.c(s * 0.72, -0.34, s * 0.84, 0, s * 0.66, 0.34, s * 0.6, 0, s * 0.64, -0.34).z().fs('#8a8794', INK, 0.03); }
    head(o, '#f6c39a', () => o.c(-0.7, -0.3, -0.76, 0.5, -0.36, 0.78, 0, 0.94, 0.36, 0.78, 0.76, 0.5, 0.7, -0.3, 0, -0.9, -0.7, -0.3)); blush(o, 0.5, 0.3);
    o.c(-0.8, -0.38, -0.8, -1.02, 0, -1.02, 0.8, -1.02, 0.8, -0.38).z().fs(o.rg(-0.1, -0.6, 0.9, '#fff3b0', '#ffce3a', '#e29a12'), INK, 0.045); o.r(-0.92, -0.5, 1.84, 0.15, 0.07).fs('#ffdc66', INK, 0.045); o.r(-0.11, -1, 0.22, 0.5, 0.07).fs('#ffe79a', INK, 0.035); o.e(0, -0.66, 0.13).fs('#3f7f8c', INK, 0.03); o.p(-0.05, -0.66, 0.05, -0.66).fs(0, '#fff', 0.04); o.p(0, -0.71, 0, -0.61).fs(0, '#fff', 0.04); },
    eye(o, m) { ball(o, 0, 0.05, 0.15, 0.1, '#6b4a2f', 0.075); o.c(-0.18, 0.02, 0, -0.1, 0.18, 0.02).fs(0, INK, 0.045); o.c(m * -0.17, -0.07, m * -0.02, -0.2, m * 0.18, -0.1, m * 0.02, -0.11, m * -0.17, -0.07).z().fs('#6d6a78', INK, 0.03); o.c(-0.12, 0.17, 0, 0.2, 0.12, 0.17).fs(0, '#c98a62', 0.025); },
    nose(o) { o.c(-0.06, -0.13, -0.19, 0.1, -0.08, 0.13, 0, 0.19, 0.08, 0.13, 0.19, 0.1, 0.06, -0.13).fs(o.rg(0, 0.03, 0.2, '#ffd9bb', '#f2a98a', '#dd8468'), '#8a4a38', 0.028); o.e(-0.05, 0.02, 0.035, 0.05).fs('#ffffffb0'); },
    mouth(o) { o.c(-0.3, 0, 0, 0.1, 0.3, 0, 0.2, 0.16, 0, 0.16, -0.2, 0.16, -0.3, 0).z().fs('#8a2d33', INK, 0.032); o.g.save(); o.g.clip(); o.r(-0.26, -0.03, 0.52, 0.1, 0.02).fs('#fff'); o.e(0, 0.17, 0.13, 0.06).fs('#ff8a8a'); o.g.restore(); o.c(0, -0.07, -0.16, -0.19, -0.35, 0.02, -0.16, 0.05, 0, -0.01, 0.16, 0.05, 0.35, 0.02, 0.16, -0.19, 0, -0.07).z().fs('#6d6a78', INK, 0.03); } },
  { bg: '#f59ab5', base(o) { // 阿嬤
    o.c(-1, 1.1, -0.8, 0.74, 0, 0.84, 0.8, 0.74, 1, 1.1).z().fs('#8d5bc4', INK, 0.045); for (let i = 0; i < 5; i++) o.e(-0.5 + i * 0.25, 0.9 - abs(i - 2) * -0.02, 0.055).fs('#fffbe8', INK, 0.02); const puff = [[-0.72, 0.28, 0.2], [0.72, 0.28, 0.2], [-0.8, -0.02, 0.24], [0.8, -0.02, 0.24], [-0.74, -0.36, 0.26], [0.74, -0.36, 0.26], [-0.5, -0.66, 0.28], [0.5, -0.66, 0.28], [0, -0.76, 0.32]]; for (const [x, y, r] of puff) o.e(x, y, r).fs(o.rg(x, y, r, '#efe9ff', '#b9add6', '#8d7fb5'), INK, 0.04);
    head(o, '#f8cfae', () => o.c(-0.62, -0.2, -0.72, 0.48, -0.32, 0.74, 0, 0.88, 0.32, 0.74, 0.72, 0.48, 0.62, -0.2, 0, -0.78, -0.62, -0.2)); for (const [x, y, r] of [[-0.42, -0.44, 0.19], [-0.14, -0.53, 0.2], [0.16, -0.53, 0.2], [0.43, -0.43, 0.19]]) { o.e(x, y, r).fs(o.rg(x, y, r, '#f5f0ff', '#c4b9de', '#9c8ec2'), INK, 0.035); o.c(x - r * 0.4, y, x, y - r * 0.5, x + r * 0.4, y).fs(0, '#8d7fb5', 0.025); } blush(o, 0.42, 0.26, '#ff6b8a'); for (const s of [-1, 1]) { o.e(s * 0.66, 0.38, 0.07).fs(o.rg(s * 0.66, 0.38, 0.07, '#d8ffe4', '#3ebd7a', '#1f8a55'), INK, 0.025); o.c(s * 0.46, 0.44, s * 0.4, 0.5, s * 0.38, 0.6).fs(0, '#d99a7a', 0.025); } },
    eye(o, m) { o.c(-0.16, 0.06, 0, -0.1, 0.16, 0.06).fs(0, INK, 0.055); o.c(-0.11, 0.1, 0, 0.0, 0.11, 0.1).fs(0, '#b9826a', 0.022); for (const a of [-0.05, 0.03]) o.p(m * 0.17, a + 0.02, m * 0.2, a + 0.03).fs(0, '#b9826a', 0.025); o.c(-0.15, -0.1, 0, -0.17, 0.15, -0.1).fs(0, '#9c8ec2', 0.045); },
    nose(o) { o.c(-0.06, 0.02, -0.11, 0.09, -0.02, 0.09, 0, 0.1, 0.02, 0.09, 0.11, 0.09, 0.06, 0.02, 0, -0.14, -0.06, 0.02).fs(o.rg(0, 0.02, 0.13, '#ffe2cc', '#f2b494', '#e0967a'), '#a5654c', 0.025); },
    mouth(o) { o.c(-0.19, -0.02, -0.08, -0.12, 0, -0.06, 0.08, -0.12, 0.19, -0.02, 0, 0.16, -0.19, -0.02).z().fs(o.lg(0, -0.1, 0, 0.1, '#ff5a6e', '#d3203f'), '#7a1026', 0.028); o.c(-0.17, -0.02, 0, 0.04, 0.17, -0.02).fs(0, '#7a1026', 0.025); o.e(-0.05, 0.055, 0.045, 0.018, -0.2).fs('#ffffffa0'); } },
  { bg: '#4fb0c6', base(o) { // 橘貓
    for (const s of [-1, 1]) { o.c(s * 0.82, -0.05, s * 0.9, -0.6, s * 0.72, -0.94, s * 0.4, -0.84, s * 0.2, -0.56).z().fs('#f29a3c', INK, 0.045); o.c(s * 0.7, -0.3, s * 0.78, -0.6, s * 0.68, -0.78, s * 0.5, -0.72, s * 0.38, -0.5).z().fs('#ffb9b0', '#c96a3a', 0.025); } head(o, '#ffae52', () => o.c(-0.86, 0.02, -0.9, 0.62, -0.4, 0.78, 0, 0.9, 0.4, 0.78, 0.9, 0.62, 0.86, 0.02, 0.8, -0.6, 0.2, -0.62, 0, -0.64, -0.2, -0.62, -0.8, -0.6, -0.86, 0.02));
    for (const s of [-1, 1]) { o.e(s * 0.24, 0.44, 0.34, 0.27, s * -0.2).fs('#fff3e0'); for (const y of [0.08, 0.26]) o.c(s * 0.84, y, s * 0.72, y + 0.02, s * 0.62, y + 0.06).fs(0, '#cf6a1e', 0.06); } for (const x of [-0.2, 0, 0.2]) o.c(x, -0.6, x * 0.9, -0.46, x * 0.75, -0.36 - abs(x) * 0.3).fs(0, '#cf6a1e', 0.075); },
    eye(o, m) { o.c(-0.17, 0.02, -0.05, -0.19, 0.12, -0.1, 0.2, 0.06, 0.02, 0.17, -0.14, 0.15, -0.17, 0.02).z().fs(o.rg(0, 0, 0.2, '#f4ffb0', '#a9d93a', '#5f9a1e'), INK, 0.04); if (m > 0) { o.g.save(); o.g.scale(-1, 1); o.g.restore(); } o.e(0.01, 0.01, 0.045, 0.13).fs(INK); o.e(-0.05, -0.05, 0.035).fs('#fff'); },
    nose(o) { o.c(-0.09, -0.05, 0, -0.1, 0.09, -0.05, 0.08, 0.02, 0, 0.07, -0.08, 0.02, -0.09, -0.05).z().fs(o.lg(0, -0.08, 0, 0.07, '#ffb0b8', '#f0697e'), INK, 0.028); o.e(-0.03, -0.035, 0.025, 0.014).fs('#fff'); },
    mouth(o) { o.c(-0.17, 0, -0.14, 0.11, -0.01, 0.06, 0, 0.03, 0, -0.11).fs(0, INK, 0.04); o.c(0.17, 0, 0.14, 0.11, 0.01, 0.06).fs(0, INK, 0.04); for (const s of [-1, 1]) for (const [a, b] of [[-0.05, -0.11], [0.01, 0], [0.07, 0.11]]) o.c(s * 0.24, a, s * 0.36, (a + b) / 2 - 0.02, s * 0.48, b).fs(0, '#fff', 0.03).fs(0, INK, 0.016); } },
  { bg: '#2f4f9e', base(o) { // 京劇臉譜
    for (const s of [-1, 1]) { o.c(s * 0.5, -0.4, s * 1, -0.5, s * 0.92, 0.2).fs(0, '#e2b53a', 0.07); for (const [x, y] of [[0.84, -0.52], [0.95, -0.26], [0.93, 0.02]]) o.e(s * x, y, 0.11).fs(o.rg(s * x, y, 0.11, '#ff9aa8', '#e8304a', '#a8152c'), INK, 0.03); } o.c(-0.78, -0.46, -0.6, -1.02, 0, -0.98, 0.6, -1.02, 0.78, -0.46).z().fs(o.lg(0, -1, 0, -0.4, '#ffe27a', '#d79a1e'), INK, 0.045); for (const x of [-0.45, -0.15, 0.15, 0.45]) o.e(x, -0.74 - (0.45 - abs(x)) * 0.16, 0.08).fs(o.rg(x, -0.76, 0.08, '#d8f6ff', '#3fb4e0', '#1f6fa8'), INK, 0.025);
    head(o, '#fbf6ee', () => o.c(-0.66, -0.42, -0.74, 0.42, -0.34, 0.74, 0, 0.94, 0.34, 0.74, 0.74, 0.42, 0.66, -0.42, 0, -0.66, -0.66, -0.42)); for (const s of [-1, 1]) { o.c(0, -0.54, s * 0.1, -0.44, s * 0.11, -0.2, s * 0.03, -0.12, 0, -0.02).z().fs('#d8203a'); o.c(s * 0.66, 0.06, s * 0.42, 0.14, s * 0.36, 0.36, s * 0.46, 0.5, s * 0.58, 0.44, s * 0.68, 0.24, s * 0.66, 0.06).z().fs('#d8203a', INK, 0.025); o.c(s * 0.3, 0.72, s * 0.24, 0.84, 0, 0.88).fs(0, '#22203a', 0.05); } o.c(-0.62, -0.42, 0, -0.64, 0.62, -0.42).fs(0, INK, 0.05); },
    eye(o, m) { const g = o.g; g.save(); g.scale(m, 1); o.c(-0.2, 0.1, -0.12, -0.14, 0.24, -0.24, 0.27, -0.2, 0.2, -0.04, 0.22, 0.16, 0.06, 0.22, -0.12, 0.24, -0.2, 0.1).z().fs('#1e1b33', INK, 0.03); o.c(-0.1, -0.1, 0.04, -0.2, 0.2, -0.19).fs(0, '#fbf6ee', 0.03); g.restore(); ball(o, 0, 0.05, 0.12, 0.085, '#4a3420', 0.07); },
    nose(o) { o.c(-0.05, -0.19, -0.02, 0, -0.13, 0.1, -0.16, 0.19, -0.03, 0.17, 0, 0.2, 0.03, 0.17, 0.16, 0.19, 0.13, 0.1, 0.02, 0, 0.05, -0.19).fs('#fffdf8', INK, 0.028); for (const s of [-1, 1]) o.c(s * 0.05, 0.12, s * 0.09, 0.07, s * 0.12, 0.13).fs(0, INK, 0.035); o.e(0, 0.08, 0.035, 0.05).fs('#d8203a'); },
    mouth(o) { o.c(-0.26, -0.09, -0.1, -0.03, 0, -0.07, 0.1, -0.03, 0.26, -0.09, 0.2, 0.13, 0, 0.13, -0.2, 0.13, -0.26, -0.09).z().fs('#22203a', INK, 0.03); o.c(-0.15, 0, -0.06, -0.05, 0, -0.01, 0.06, -0.05, 0.15, 0, 0, 0.12, -0.15, 0).z().fs(o.lg(0, -0.05, 0, 0.09, '#ff4a5c', '#c0142e')); o.c(-0.13, 0.005, 0, 0.03, 0.13, 0.005).fs(0, '#5a0a18', 0.02); } },
  { bg: '#3b2f7d', base(o) { // 外星人
    for (const [x, y] of [[-0.8, -0.7], [0.82, -0.5], [-0.86, 0.5], [0.8, 0.72], [-0.5, -0.9]]) { o.p(x - 0.05, y, x + 0.05, y).fs(0, '#ffe9a0', 0.02); o.p(x, y - 0.05, x, y + 0.05).fs(0, '#ffe9a0', 0.02); } for (const s of [-1, 1]) { o.c(s * 0.28, -0.6, s * 0.4, -0.82, s * 0.5, -0.86).fs(0, INK, 0.1).fs(0, '#63c24a', 0.05); o.e(s * 0.52, -0.87, 0.085).fs(o.rg(s * 0.52, -0.87, 0.085, '#fff', '#ff8ad0', '#d83a9a'), INK, 0.03); } o.c(-0.3, 1.1, -0.2, 0.86, 0, 0.84, 0.2, 0.86, 0.3, 1.1).z().fs('#4fa83a', INK, 0.045);
    head(o, '#86dd5f', () => o.c(-0.72, -0.18, -0.72, 0.36, -0.26, 0.78, 0, 0.94, 0.26, 0.78, 0.72, 0.36, 0.72, -0.18, 0.66, -0.78, 0, -0.78, -0.66, -0.78, -0.72, -0.18)); for (const [x, y, r] of [[-0.18, -0.58, 0.07], [0.06, -0.66, 0.045], [0.3, -0.52, 0.055], [-0.52, 0.36, 0.05], [0.5, 0.42, 0.06]]) o.e(x, y, r, r * 0.8).fs('#5cb83e', '#3f8f2a', 0.018); blush(o, 0.5, 0.3, '#3fae6a'); },
    eye(o, m) { const g = o.g; g.save(); g.scale(m, 1); o.c(-0.2, 0.16, -0.24, -0.06, 0.02, -0.18, 0.24, -0.26, 0.23, -0.06, 0.18, 0.2, -0.06, 0.22, -0.16, 0.22, -0.2, 0.16).z().fs(o.rg(0, 0, 0.3, '#5a4a9a', '#1c1430', '#0b0718'), INK, 0.035); g.restore(); o.e(-0.06, -0.06, 0.06, 0.075, -0.4).fs('#fff'); o.e(0.07, 0.09, 0.03).fs('#9fe8ff'); },
    nose(o) { for (const s of [-1, 1]) o.c(s * 0.04, -0.075, s * 0.11, 0, s * 0.075, 0.075).fs(0, '#2f7a1e', 0.05); },
    mouth(o) { o.c(-0.16, -0.05, 0, 0.0, 0.16, -0.05, 0.13, 0.09, 0, 0.08, -0.13, 0.09, -0.16, -0.05).z().fs('#3a1244', INK, 0.03); for (const s of [-1, 1]) o.p(s * 0.1, -0.03, s * 0.06, 0.03, s * 0.03, -0.02).z().fs('#fff', INK, 0.014); o.e(0.02, 0.07, 0.06, 0.025).fs('#ff7ac0'); } },
  { bg: '#e06a4a', base(o) { // 機器人
    o.r(-0.26, 0.72, 0.52, 0.4, 0.04).fs('#6a7488', INK, 0.045); o.p(0, -0.72, 0, -0.9).fs(0, INK, 0.1).fs(0, '#aab4c8', 0.05); o.e(0, -0.92, 0.08).fs(o.rg(0, -0.92, 0.08, '#fff2c0', '#ffc93a', '#e08a10'), INK, 0.03); for (const s of [-1, 1]) { o.r(s * 0.83 - 0.11, -0.24, 0.22, 0.46, 0.07).fs('#ffb13b', INK, 0.04); o.p(s * 0.83, -0.1, s * 0.83, 0.08).fs(0, INK, 0.04); } o.r(-0.76, -0.74, 1.52, 1.52, 0.24).fs(o.lg(-0.7, -0.7, 0.7, 0.8, '#f2f6ff', '#b9c6dc', '#8796b4'), INK, 0.05); o.r(-0.66, -0.64, 1.32, 1.32, 0.18).fs(0, '#ffffff90', 0.02);
    for (const [x, y] of [[-0.62, -0.6], [0.62, -0.6], [-0.62, 0.64], [0.62, 0.64]]) { o.e(x, y, 0.05).fs('#8796b4', INK, 0.02); o.p(x - 0.025, y - 0.02, x + 0.025, y + 0.02).fs(0, INK, 0.018); } o.r(-0.2, -0.62, 0.4, 0.13, 0.05).fs('#2f3a52', INK, 0.025); for (const i of [0, 1, 2]) o.e(-0.11 + i * 0.11, -0.555, 0.03).fs(['#ff5a5a', '#ffd23f', '#5aff8a'][i]); },
    eye(o, m) { o.e(0, 0, 0.18).fs(o.lg(0, -0.18, 0, 0.18, '#6a7488', '#39435c'), INK, 0.035); o.e(0, 0, 0.13).fs(o.rg(0, 0, 0.13, '#e0ffff', '#3fe0f0', '#0f7fa8'), INK, 0.025); o.e(0, 0, 0.055).fs('#0b3a52'); o.e(-0.05, -0.055, 0.035).fs('#fff'); for (let i = 0; i < 4; i++) o.e(cos(i * PI / 2 + PI / 4) * 0.155, sin(i * PI / 2 + PI / 4) * 0.155, 0.014).fs('#dfe6f5'); if (m > 0) o.c(-0.15, -0.16, 0, -0.22, 0.15, -0.16).fs(0, '#ffb13b', 0.045); else o.p(-0.15, -0.19, 0.15, -0.17).fs(0, '#ffb13b', 0.045); },
    nose(o) { o.p(0, -0.1, 0.085, 0.09, -0.085, 0.09).z().fs(o.lg(-0.08, 0, 0.08, 0, '#ffcf6a', '#ff8a2a'), INK, 0.03); o.p(-0.03, 0.045, 0.03, 0.045).fs(0, INK, 0.022); },
    mouth(o) { o.r(-0.39, -0.11, 0.78, 0.22, 0.08).fs('#2f3a52', INK, 0.032); for (let i = 0; i < 7; i++) { const x = -0.315 + i * 0.105, hh = [0.05, 0.09, 0.13, 0.15, 0.13, 0.09, 0.05][i]; o.r(x - 0.036, -hh / 2, 0.072, hh, 0.02).fs(['#5aff8a', '#9dff6a', '#ffe14d', '#ffb13b', '#ffe14d', '#9dff6a', '#5aff8a'][i]); } } },
  { bg: '#7fb85a', base(o) { // 柴犬
    for (const s of [-1, 1]) { o.c(s * 0.76, -0.2, s * 0.92, -0.7, s * 0.7, -0.96, s * 0.42, -0.86, s * 0.24, -0.58).z().fs('#d98a3a', INK, 0.045); o.c(s * 0.66, -0.4, s * 0.76, -0.68, s * 0.66, -0.8, s * 0.5, -0.74, s * 0.42, -0.56).z().fs('#ffe2c4', '#a8602a', 0.02); } head(o, '#eaa152', () => o.c(-0.8, -0.1, -0.98, 0.46, -0.5, 0.74, -0.2, 0.92, 0, 0.9, 0.2, 0.92, 0.5, 0.74, 0.98, 0.46, 0.8, -0.1, 0.7, -0.66, 0, -0.66, -0.7, -0.66, -0.8, -0.1)); for (const s of [-1, 1]) { o.c(s * 0.02, 0.84, s * 0.6, 0.88, s * 0.82, 0.3, s * 0.6, 0.06, s * 0.3, 0.2, s * 0.1, 0.06, 0, 0.14).z().fs('#fffaf0'); o.e(s * 0.27, -0.36, 0.085, 0.06, s * 0.3).fs('#fffaf0'); } },
    eye(o, m) { o.c(-0.12, 0.04, -0.04, -0.1, 0.1, -0.02, 0.13, 0.04, 0.1, 0.06, 0, 0.13, -0.12, 0.04).z().fs(o.rg(0, 0, 0.14, '#6a4630', '#2a1a14', '#120a08'), INK, 0.03); o.e(-0.035, -0.015, 0.032).fs('#fff'); o.e(0.05, 0.05, 0.014).fs('#ffffffb0'); o.c(m * -0.1, -0.13, 0, -0.18, m * 0.1, -0.13).fs(0, '#b06a2a', 0.03); },
    nose(o) { o.c(-0.14, -0.04, -0.1, -0.12, 0, -0.11, 0.1, -0.12, 0.14, -0.04, 0.12, 0.08, 0, 0.1, -0.12, 0.08, -0.14, -0.04).z().fs(o.rg(0, 0, 0.18, '#6a6578', '#2a2433', '#120d18'), INK, 0.025); o.e(-0.05, -0.055, 0.04, 0.02, -0.2).fs('#ffffffc0'); },
    mouth(o) { o.c(-0.11, 0, -0.12, 0.19, 0, 0.19, 0.12, 0.19, 0.11, 0).fs('#ff8a9a', INK, 0.03); o.p(0, 0.05, 0, 0.13).fs(0, '#d8506a', 0.022); o.c(-0.27, -0.07, -0.25, 0.08, -0.1, 0.05, 0, 0.03, 0, -0.18).fs(0, INK, 0.042); o.c(0.27, -0.07, 0.25, 0.08, 0.1, 0.05, 0, 0.03, 0, -0.04).fs(0, INK, 0.042); } },
  { bg: '#2a2440', base(o) { // 搖滾歌手
    for (let i = 0; i < 5; i++) o.p(-1 + i * 0.5, -1, -1.2 + i * 0.6, 1).fs(0, ['#ff4fa020', '#4fd8ff20', '#ffe14d20'][i % 3], 0.16); for (const s of [-1, 1]) { o.c(s * 0.3, -0.7, s * 1.06, -0.9, s * 0.88, -0.3, s * 1.1, 0.1, s * 0.84, 0.3, s * 1, 0.66, s * 0.6, 0.88, s * 0.4, 0.5, s * 0.5, 0).z().fs(o.lg(0, -0.8, 0, 0.9, '#ff7ac8', '#c03ae0', '#5a2ab0'), INK, 0.045); o.c(s * 0.74, -0.5, s * 0.84, -0.1, s * 0.72, 0.3).fs(0, '#ffc0ec', 0.035); } head(o, '#f4c8a8', () => o.c(-0.58, -0.3, -0.64, 0.42, -0.26, 0.76, 0, 0.92, 0.26, 0.76, 0.64, 0.42, 0.58, -0.3, 0, -0.7, -0.58, -0.3));
    o.c(-0.7, -0.14, -0.72, -0.66, -0.4, -0.8, -0.3, -1.02, 0, -0.9, 0.3, -1.02, 0.4, -0.8, 0.72, -0.66, 0.7, -0.14, 0.56, -0.28, 0.46, -0.4, 0.3, -0.38, 0.2, -0.52, 0.08, -0.38, -0.06, -0.52, -0.2, -0.38, -0.32, -0.5, -0.46, -0.36, -0.7, -0.14).z().fs(o.lg(0, -1, 0, -0.2, '#ffb0e4', '#ff5ac0', '#b03ae0'), INK, 0.045); o.p(-0.5, 0.94, 0.5, 0.94).fs(0, INK, 0.16); for (let i = 0; i < 6; i++) o.p(-0.46 + i * 0.184, 0.97, -0.4 + i * 0.184, 0.84, -0.34 + i * 0.184, 0.97).z().fs('#dfe6f5', INK, 0.02); },
    eye(o, m) { if (m > 0) { o.g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + (i * PI) / 5, r = i % 2 ? 0.14 : 0.27; o.g.lineTo(cos(a) * r, 0.02 + sin(a) * r); } o.g.closePath(); o.fs('#4fd8ff', INK, 0.032); } else o.c(-0.26, -0.06, -0.08, -0.26, 0.2, -0.1, 0.24, 0.1, 0.06, 0.26, -0.04, 0.1, -0.16, 0.12, -0.26, -0.06).z().fs('#ff4fa0', INK, 0.032); ball(o, 0, 0.02, 0.125, 0.095, '#3a8f6a', 0.075); o.c(-0.13, 0, 0, -0.11, 0.13, 0).fs(0, INK, 0.05); for (const x of [-0.11, 0, 0.11]) o.p(x, -0.06, x * 1.25, -0.12).fs(0, INK, 0.025); },
    nose(o) { o.c(-0.03, -0.1, -0.1, 0.06, -0.05, 0.08, 0, 0.11, 0.05, 0.08, 0.1, 0.06, 0.03, -0.1).fs(o.lg(0, -0.1, 0, 0.1, '#f8d4b8', '#e8a888'), '#9a5c44', 0.024); o.g.beginPath(); o.g.arc(0, 0.09, 0.035, -0.3, PI + 0.3); o.fs(0, INK, 0.035).fs(0, '#ffe14d', 0.018); },
    mouth(o) { o.c(-0.23, -0.12, -0.1, -0.22, 0, -0.16, 0.1, -0.22, 0.23, -0.12, 0.18, 0.08, 0, 0.08, -0.18, 0.08, -0.23, -0.12).z().fs('#d8203a', INK, 0.032); o.c(-0.16, -0.11, 0, -0.06, 0.16, -0.11, 0.1, 0.03, 0, 0.03, -0.1, 0.03, -0.16, -0.11).z().fs('#3a0a18'); o.r(-0.12, -0.12, 0.24, 0.05, 0.02).fs('#fff'); o.c(-0.09, -0.02, -0.12, 0.22, 0.01, 0.22, 0.13, 0.22, 0.1, -0.02).fs(o.lg(0, 0, 0, 0.22, '#ff8a9a', '#ff5a78'), INK, 0.028); o.p(0.005, 0.02, 0.01, 0.13).fs(0, '#c8304e', 0.02); } },
];
const EXTRA = {
  glasses(o, w, h) { const r = h * 0.4, x = w / 2 - r - 0.06; o.c(-x + r, -0.03, 0, -0.1, x - r, -0.03).fs(0, INK, 0.075).fs(0, '#e8413c', 0.04); for (const s of [-1, 1]) { o.e(s * x, 0, r).fs('#bfeaff66', INK, 0.085).fs(0, '#e8413c', 0.045); o.p(s * (x + r), -0.03, s * (w / 2 - 0.01), -0.07).fs(0, INK, 0.06); o.c(s * x - r * 0.55, -r * 0.1, s * x - r * 0.45, -r * 0.5, s * x - r * 0.05, -r * 0.6).fs(0, '#ffffffd0', 0.035); } },
  stache(o, w, h) { o.c(0, -h * 0.28, -w * 0.18, -h * 0.58, -w * 0.3, -h * 0.05, -w * 0.38, h * 0.2, -w * 0.48, -h * 0.12, -w * 0.5, h * 0.44, -w * 0.24, h * 0.42, -w * 0.08, h * 0.38, 0, h * 0.02, w * 0.08, h * 0.38, w * 0.24, h * 0.42, w * 0.5, h * 0.44, w * 0.48, -h * 0.12, w * 0.38, h * 0.2, w * 0.3, -h * 0.05, w * 0.18, -h * 0.58, 0, -h * 0.28).z().fs(o.lg(0, -h / 2, 0, h / 2, '#6a4632', '#2f1c18'), INK, 0.03); for (const s of [-1, 1]) o.c(s * 0.05, -0.03, s * 0.14, -0.06, s * 0.22, 0.02).fs(0, '#a07a5a', 0.018); },
  bow(o, w, h) { for (const s of [-1, 1]) { o.c(0, 0, s * w * 0.18, -h * 0.5, s * w * 0.44, -h * 0.42, s * w * 0.52, 0, s * w * 0.44, h * 0.42, s * w * 0.18, h * 0.5, 0, 0).z().fs(o.rg(s * w * 0.25, 0, w * 0.34, '#ffb0cc', '#ff4f8a', '#c81f5c'), INK, 0.032); o.c(s * 0.06, 0, s * w * 0.24, -h * 0.1, s * w * 0.34, -h * 0.16).fs(0, '#a8154a', 0.022); for (const [a, b] of [[0.3, 0.2], [0.38, -0.06]]) o.e(s * w * a, h * b, 0.022).fs('#fff'); } o.r(-0.065, -0.075, 0.13, 0.15, 0.05).fs('#ff7aa8', INK, 0.03); },
  crown(o, w, h) { const a = w / 2 - 0.03, b = h / 2 - 0.03; o.p(-a, -b * 0.5, -a * 0.52, b * 0.08, 0, -b, a * 0.52, b * 0.08, a, -b * 0.5, a * 0.84, b, -a * 0.84, b).z().fs(o.lg(0, -b, 0, b, '#fff3a0', '#ffc93a', '#e0901a'), INK, 0.035); o.p(-a * 0.84, b * 0.58, a * 0.84, b * 0.58).fs(0, '#b8741a', 0.022); for (const [x, y, c] of [[-a, -b * 0.55, '#ff5a78'], [0, -b, '#4fd8ff'], [a, -b * 0.55, '#ff5a78']]) o.e(x * 0.97, y, 0.05).fs(c, INK, 0.022); for (const x of [-0.5, 0, 0.5]) o.e(a * x, b * 0.34, 0.04).fs(['#5ad88a', '#ff5a78', '#5ad88a'][(x + 0.5) * 2], INK, 0.018); },
  band(o, w, h) { o.g.save(); o.g.rotate(-0.18); o.r(-w * 0.44, -h * 0.34, w * 0.88, h * 0.68, h * 0.3).fs(o.lg(0, -h / 3, 0, h / 3, '#f8d0a0', '#e0a468'), INK, 0.028); o.r(-w * 0.15, -h * 0.34, w * 0.3, h * 0.68, 0.01).fs('#fff0dc', '#b87a48', 0.016); for (const x of [-0.33, -0.25, 0.25, 0.33]) for (const y of [-0.14, 0.14]) o.e(w * x, h * y, 0.012).fs('#b87a48'); o.g.restore(); },
};

/* ---------- 照片和零件的圖 ---------- */
const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 照片把五官拿掉，用旁邊的膚色補起來：縮小後在洞裡慢慢抹平，再放大蓋回去 */
function erase(pic, P) {
  const n = 96, N = pic.width, s = make(n, n, (g) => g.drawImage(pic, 0, 0, n, n)), g = s.getContext('2d'), I = g.getImageData(0, 0, n, n), d = I.data, hole = new Float32Array(n * n), E = PARTS.map((k) => P[k]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * 2 - 1, y = (j + 0.5) / n * 2 - 1; let m = 9; for (const e of E) m = min(m, hypot((x - e[0]) / (e[2] / 2), (y - e[1]) / (e[3] / 2))); hole[j * n + i] = m; }
  const inn = []; let r = 0, gg = 0, b = 0, c = 0; for (let q = 0; q < n * n; q++) if (hole[q] < 1.12) inn.push(q); else if (hole[q] < 1.35) { r += d[q * 4]; gg += d[q * 4 + 1]; b += d[q * 4 + 2]; c++; } const F = new Float32Array(n * n * 3); for (let q = 0; q < n * n; q++) for (let k = 0; k < 3; k++) F[q * 3 + k] = d[q * 4 + k]; for (const q of inn) { F[q * 3] = r / (c || 1); F[q * 3 + 1] = gg / (c || 1); F[q * 3 + 2] = b / (c || 1); }
  for (let it = 0; it < 260; it++) for (let z = 0; z < inn.length; z++) { const q = it % 2 ? inn[inn.length - 1 - z] : inn[z], x = q % n, l = x ? q - 1 : q, rr = x < n - 1 ? q + 1 : q, u = q >= n ? q - n : q, dn = q < n * (n - 1) ? q + n : q; for (let k = 0; k < 3; k++) F[q * 3 + k] += ((F[l * 3 + k] + F[rr * 3 + k] + F[u * 3 + k] + F[dn * 3 + k]) / 4 - F[q * 3 + k]) * 1.7; }
  for (let q = 0; q < n * n; q++) { for (let k = 0; k < 3; k++) d[q * 4 + k] = F[q * 3 + k] + (((q * 7919) % 13) / 13 - 0.5) * 5; d[q * 4 + 3] = 255 * (1 - smooth(1.0, 1.28, hole[q])); } g.putImageData(I, 0, 0);
  return make(N, N, (q) => { q.drawImage(pic, 0, 0); q.imageSmoothingQuality = 'high'; q.drawImage(s, 0, 0, N, N); });
}
/** 橢圓形的洞：soft 是邊緣多柔和 */
const oval = (w, h, soft) => make(w, h, (g, W, H) => { g.translate(W / 2, H / 2); g.scale(W / 2, H / 2); const f = g.createRadialGradient(0, 0, 0, 0, 0, 1); f.addColorStop(0, '#000'); f.addColorStop(1 - soft, '#000'); f.addColorStop(1, '#0000'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); });
/** 一塊拼圖的外框，中心在 (0, 0)，邊長 s。四塊的凸凹不一樣：上、右、下、左，1 凸、-1 凹、0 平的 */
const JIG = { p1: [1, -1, 1, 0], p2: [-1, 0, 1, 1], p3: [0, 1, -1, 1], p4: [1, 1, 0, -1] }, KNOB = 0.22;
export function jigsaw(g, k, s) {
  const h = s / 2; g.beginPath(); g.moveTo(-h, -h); JIG[k].forEach((o, i) => { const c = [1, 0, -1, 0][i], n = [0, 1, 0, -1][i], q = (a, b) => { const x = (a - 0.5) * s, y = -h - b * o * s; return [x * c - y * n, x * n + y * c]; }; if (o) { g.lineTo(...q(0.35, 0)); g.bezierCurveTo(...q(0.43, 0), ...q(0.41, 0.06), ...q(0.38, 0.1)); g.bezierCurveTo(...q(0.32, KNOB * 1.1), ...q(0.68, KNOB * 1.1), ...q(0.62, 0.1)); g.bezierCurveTo(...q(0.59, 0.06), ...q(0.57, 0), ...q(0.65, 0)); } g.lineTo(...q(1, 0)); }); g.closePath();
}
/** 照片上切掉四塊，露出後面的紙板 */
const punch = (pic, P) => make(T * 2, T * 2, (g, w) => {
  g.drawImage(pic, 0, 0, w, w); for (const k of CUTS) { g.save(); g.translate((P[k][0] + 1) * T, (P[k][1] + 1) * T); jigsaw(g, k, CUT * T); g.clip(); const f = g.createLinearGradient(0, -T * 0.3, 0, T * 0.3); f.addColorStop(0, '#cdbd9f'); f.addColorStop(1, '#e3d6bd'); g.fillStyle = f; g.fillRect(-T, -T, T * 2, T * 2); g.fillStyle = '#a8946e40'; for (let i = 0; i < 26; i++) g.fillRect(((i * 47) % 90) - 45, ((i * 31) % 88) - 44, 5, 1.5); g.shadowColor = 'rgba(28,20,48,.75)'; g.shadowBlur = 9; g.shadowOffsetY = 4; jigsaw(g, k, CUT * T); g.strokeStyle = '#3a2f4c'; g.lineWidth = 4; g.stroke(); g.restore(); }
});
/** 從照片切下來的一塊，邊緣有一點厚度 */
const piece = (pic, k, [x, y]) => make(CUT * T * (1 + KNOB * 2) + 6, CUT * T * (1 + KNOB * 2) + 6, (g, W, H) => {
  g.translate(W / 2, H / 2); jigsaw(g, k, CUT * T); g.save(); g.clip(); if (pic) g.drawImage(pic, -(x + 1) * T, -(y + 1) * T, T * 2, T * 2); else { g.fillStyle = '#8a93ab'; g.fillRect(-W, -H, W * 2, H * 2); } jigsaw(g, k, CUT * T); g.strokeStyle = '#ffffff90'; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#1c1430b0'; g.lineWidth = 2.5; g.stroke(); g.restore();
});
/** 貼紙：外面加一圈白邊和一點點影子 */
function sticker(c, r = 5, cut) {
  const p = r + 3, W = c.width + p * 2, H = c.height + p * 2, white = make(W, H, (g) => { for (let i = 0; i < 20; i++) g.drawImage(c, p + cos((i * PI) / 10) * r, p + sin((i * PI) / 10) * r); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fffdf6'; g.fillRect(0, 0, W, H); if (cut) { g.globalCompositeOperation = 'destination-out'; g.translate(W / 2, H / 2); g.scale(T, T); cut(g); } });
  return make(W, H, (g) => { g.shadowColor = 'rgba(28,20,48,.5)'; g.shadowBlur = 3; g.shadowOffsetY = 1; g.drawImage(white, 0, 0); g.shadowColor = '#0000'; g.drawImage(c, p, p); });
}
const dim = (c, col) => make(c.width, c.height, (g, w, h) => { g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, w, h); });

/** 這一場的臉：畫好的和大家上傳的。照片只放在這裡（記憶體），離開遊戲就清掉 */
export class Album {
  constructor() { this.pic = new Map(); this.m = new Map(); this.F = {}; }
  /** 收到照片了（已經解開的圖） */
  add(f, img) { this.pic.set(f, make(T * 2, T * 2, (g, w, h) => { g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, w, h); })); for (const k of [...this.m.keys()]) if (k.startsWith(f + '|')) this.m.delete(k); }
  has(f) { return f[0] === 'b' || f[0] === 's' || f === '+' || this.pic.has(f); }
  memo(k, f) { let v = this.m.get(k); if (!v) this.m.set(k, (v = f())); return v; }
  /** 整張臉。bare：沒有五官的 */
  face(f, bare) {
    const P = shape(this.F, f); return this.memo(`${f}|${bare ? 'b' : 'a'}${this.pic.has(f) ? 1 : 0}`, () => {
      if (bare && jig(this.F, f) && this.has(f)) return punch(this.face(f), P); if (f[0] === 's') return make(T * 2, T * 2, (g, w) => { g.translate(w / 2, w / 2); g.scale(T, T); PICS[+f.slice(1)](pen(g)); });
      if (f[0] !== 'b') { const pic = this.pic.get(f); return pic ? (bare ? erase(pic, P) : pic) : make(T * 2, T * 2, (g, w) => { g.fillStyle = '#4a5570'; g.fillRect(0, 0, w, w); g.fillStyle = '#c9d2e6'; g.font = `900 ${w * 0.09}px sans-serif`; g.textAlign = 'center'; g.fillText('照片傳送中…', w / 2, w / 2); }); }
      const D = DRAW[+f.slice(1)]; return make(T * 2, T * 2, (g, w) => { const b = g.createRadialGradient(w * 0.4, w * 0.3, 0, w / 2, w / 2, w * 0.8); b.addColorStop(0, mix(D.bg, '#ffffff', 0.3)); b.addColorStop(1, mix(D.bg, INK, 0.12)); g.fillStyle = b; g.fillRect(0, 0, w, w); g.translate(w / 2, w / 2); g.scale(T, T); D.base(pen(g)); if (!bare) { g.setTransform(1, 0, 0, 1, 0, 0); for (const k of PARTS) { const c = this.part(k, f, 'n'), p = P[k]; g.drawImage(c, (p[0] + 1) * T - c.width / 2, (p[1] + 1) * T - c.height / 2); } } });
    });
  }
  /** 一個零件的圖。v：n 自然的樣子、s 貼紙（有白邊）、d 影子 */
  part(k, f, v = 's') {
    return this.memo(`${f}|${k}${v}${this.pic.has(f) ? 1 : 0}`, () => {
      if (v === 'd') return dim(this.part(k, f, 's'), '#140c26'); if (CUTS.includes(k)) return v === 's' ? sticker(this.part(k, f, 'n'), 4) : piece(this.has(f) ? this.face(f) : null, k, shape(this.F, f)[k] || [0, 0]); if (f[0] === 'b' || f === '+') { if (v === 's') return sticker(this.part(k, f, 'n'), 5, k === 'glasses' && ((g) => { const h = SIZE.glasses[3], r = h * 0.4, x = SIZE.glasses[2] / 2 - r - 0.06; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * x, 0, r, 0, 7); g.fill(); } })); const [, , w, h] = f === '+' ? SIZE[k] : shape(this.F, f)[k]; return make(w * T + 10, h * T + 10, (g, W, H) => { g.translate(W / 2, H / 2); g.scale(T, T); const o = pen(g); if (f === '+') EXTRA[k](o, w, h); else { const D = DRAW[+f.slice(1)]; k === 'eyeL' ? D.eye(o, -1, w, h) : k === 'eyeR' ? D.eye(o, 1, w, h) : D[k](o, w, h); } }); }
      const pic = this.pic.get(f), [x, y, w, h] = shape(this.F, f)[k]; if (v === 's') return sticker(make(w * T, h * T, (g, W, H) => { g.drawImage(oval(W, H, 0.03), 0, 0); g.globalCompositeOperation = 'source-in'; if (pic) g.drawImage(pic, -((x + 1) * T - W / 2), -((y + 1) * T - H / 2)); else { g.fillStyle = '#8a93ab'; g.fillRect(0, 0, W, H); } }));
      return make(w * T * 1.1, h * T * 1.1, (g, W, H) => { g.drawImage(oval(W, H, 0.3), 0, 0); g.globalCompositeOperation = 'source-in'; if (pic) g.drawImage(pic, -((x + 1) * T - W / 2), -((y + 1) * T - H / 2)); else { g.fillStyle = '#8a93ab'; g.fillRect(0, 0, W, H); } });
    });
  }
  /** 把零件貼到臉上。put：[[種類, 從哪張臉來, x, y, 幾度], …]；v 同 part() */
  paste(g, put, v = 's') { for (const [k, f, x, y, r] of put) { const c = this.part(k, f, v); g.save(); g.translate((x + 1) * T, (y + 1) * T); g.rotate(((r || 0) * PI) / 180); g.drawImage(c, -c.width / 2, -c.height / 2); g.restore(); } }
  /** 一張拼好的臉。c 有給就畫在上面 */
  board(f, put, v, c) { const o = c || document.createElement('canvas'); o.width = o.height = T * 2; const g = o.getContext('2d'); g.drawImage(this.face(f, true), 0, 0); this.paste(g, put, v); return o; }
  /** 這一關的正確答案 */
  goal(job) { const P = job.parts; return job.st !== 4 && !job.q ? this.face(job.f) : this.memo(`goal|${job.f}${P.map((p) => p.k + p.f).join()}${P.filter((p) => this.has(p.f)).length}${this.has(job.f)}`, () => this.board(job.f, order(P.map((p) => [p.k, p.f, p.x, p.y, 0])), 'n')); }
}
/** 配件疊在最上面 */
const TOP = { eyeL: 0, eyeR: 0, nose: 1, mouth: 0, p1: 0, p2: 0, p3: 0, p4: 0, stache: 2, glasses: 3, band: 2, bow: 4, crown: 4 };
export const order = (put) => [...put].sort((a, b) => TOP[a[0]] - TOP[b[0]]);
const SIZE = { glasses: [0, 0, 1.22, 0.48], stache: [0, 0, 0.72, 0.26], bow: [0, 0, 0.52, 0.36], crown: [0, 0, 0.72, 0.42], band: [0, 0, 0.4, 0.2] };

/* ---------- 工廠場景 ---------- */
/** v：{ x, y, w, h, S 一單位幾像素, X0, Y0 板子中心, K 前後壓扁多少 }。整張存成圖，每格只貼一次 */
export function factory(g, v, night) {
  g.drawImage(baked(`fc-bg${night ? 1 : 0}${round(v.S)}|${round(v.X0 - v.x)}|${round(v.Y0 - v.y)}`, v.w, v.h, (q, W, H) => {
    const S = v.S, X = v.X0 - v.x, Y = v.Y0 - v.y, K = v.K, wall = Y - 1.74 * S * K, f = q.createLinearGradient(0, 0, 0, wall); f.addColorStop(0, '#1d3f4c'); f.addColorStop(1, '#2f6470'); q.fillStyle = f; q.fillRect(0, 0, W, wall + 2);
    for (let i = 0; i < W / 74; i++) { const x = 14 + i * 74; q.fillStyle = '#12303c'; q.beginPath(); q.roundRect(x, -8, 52, max(20, wall * 0.62), 6); q.fill(); const s = q.createLinearGradient(0, 0, 0, wall * 0.6); s.addColorStop(0, '#26447a'); s.addColorStop(1, '#5a5aa0'); q.fillStyle = s; q.fillRect(x + 4, -4, 44, max(12, wall * 0.62 - 8)); q.fillStyle = '#ffe9a0'; for (let z = 0; z < 4; z++) q.fillRect(x + 8 + ((z * 17 + i * 11) % 36), (z * 9 + i * 5) % max(8, wall * 0.5), 1.5, 1.5); q.fillStyle = '#12303c'; q.fillRect(x + 24, -4, 4, wall * 0.62); }
    q.fillStyle = '#c98a3a'; q.fillRect(0, wall * 0.74, W, max(3, S * 0.05)); q.fillStyle = '#8a5a24'; q.fillRect(0, wall * 0.74 + S * 0.035, W, 2); for (let x = 30; x < W; x += 96) { q.fillStyle = '#e0a850'; q.fillRect(x, wall * 0.74 - 3, S * 0.07, S * 0.05 + 6); }
    const fl = q.createLinearGradient(0, wall, 0, H); fl.addColorStop(0, '#3d6f70'); fl.addColorStop(1, '#5b9489'); q.fillStyle = fl; q.fillRect(0, wall, W, H - wall); q.strokeStyle = '#2c585c66'; q.lineWidth = 1.5; for (let i = -9; i <= 9; i++) { q.beginPath(); q.moveTo(X + i * S * 0.62, wall); q.lineTo(X + i * S * 0.86, H); q.stroke(); } for (let j = -2; j < 5; j++) { const y = Y + j * S * 0.5 * K; if (y > wall) { q.beginPath(); q.moveTo(0, y); q.lineTo(W, y); q.stroke(); } } q.save(); q.globalAlpha = 0.5; texture(q, 'stone', 0, wall, W, H - wall, '#4f8580'); q.restore();
    // 輸送帶的機身
    const by = Y - 1.5 * S * K, bh = 0.3 * S * K; q.fillStyle = '#14202c66'; q.fillRect(0, by + bh * 1.2, W, S * 0.2); q.fillStyle = '#39485c'; q.fillRect(0, by + bh, W, S * 0.15); q.fillStyle = '#ffc93a'; for (let x = -20; x < W; x += 26) { q.beginPath(); q.moveTo(x, by + bh + S * 0.05); q.lineTo(x + 13, by + bh + S * 0.05); q.lineTo(x + 7, by + bh + S * 0.11); q.lineTo(x - 6, by + bh + S * 0.11); q.fill(); } q.fillStyle = '#55677f'; q.fillRect(0, by - bh - S * 0.05, W, S * 0.06); q.fillStyle = '#232c3c'; q.fillRect(0, by - bh, W, bh * 2);
    // 板子底下的機台
    const r = (x, y, w, h, c, k = 8) => { q.beginPath(); q.roundRect(x, y, w, h, k); q.fillStyle = c; q.fill(); q.strokeStyle = INK; q.lineWidth = max(1.5, S * 0.022); q.stroke(); }; q.fillStyle = alpha(INK, 0.3); q.beginPath(); q.ellipse(X + S * 0.08, Y + 1.2 * S * K, 1.5 * S, 0.24 * S, 0, 0, 7); q.fill(); r(X - 1.3 * S, Y - 1.2 * S * K, 2.6 * S, 2.4 * S * K + S * 0.2, '#2f3b50', S * 0.12); r(X - 1.3 * S, Y - 1.2 * S * K, 2.6 * S, 2.4 * S * K, '#7f93ad', S * 0.12); q.save(); q.globalAlpha = 0.5; texture(q, 'metal', X - 1.28 * S, Y - 1.18 * S * K, 2.56 * S, 2.36 * S * K, '#7f93ad'); q.restore();
    for (const a of [-1, 1]) for (const b of [-1, 1]) { q.beginPath(); q.arc(X + a * 1.2 * S, Y + b * 1.1 * S * K, S * 0.035, 0, 7); q.fillStyle = '#c9d6e8'; q.fill(); q.stroke(); }
    // 左右兩條軌道和前面的軌道
    for (const a of [-1, 1]) { r(X + a * 1.5 * S - S * 0.05, Y - 1.72 * S * K, S * 0.1, 3.06 * S * K, '#55677f', 3); q.fillStyle = '#c9d6e8'; q.fillRect(X + a * 1.5 * S - S * 0.018, Y - 1.7 * S * K, S * 0.02, 3 * S * K); } r(X - 1.5 * S, Y + 1.3 * S * K, 3 * S, S * 0.075, '#55677f', 3); q.fillStyle = '#c9d6e8'; q.fillRect(X - 1.48 * S, Y + 1.3 * S * K + S * 0.02, 2.96 * S, S * 0.014);
  }), v.x, v.y, v.w, v.h);
}
/** 輸送帶會動的部分：一條一條往右跑 */
export function belt(g, v, ms, speed) { const S = v.S, y = v.Y0 - 1.5 * S * v.K, h = 0.3 * S * v.K, d = S * 0.24, o = (((ms / 1000) * speed * S) % d + d) % d; g.fillStyle = '#3a4659'; g.beginPath(); for (let x = v.x - d + o + ((v.X0 - v.x) % d); x < v.x + v.w; x += d) g.rect(x, y - h, d * 0.12, h * 2); g.fill(); }
/** 吊臂：橫樑、台車、鋼索。a 是樑的顏色（管前後的人），b 是台車的顏色（管左右的人）。回傳鉤子在畫面上的位置 */
export function crane(g, v, cx, cy, px, py, h, a, b) {
  const S = v.S, K = v.K, H = v.H, X = (x) => v.X0 + x * S, Y = (y, z = 0) => v.Y0 + y * S * K - z * S * H, top = 0.95, y = Y(cy, top), t = S * 0.075;
  for (const s of [-1, 1]) { g.drawImage(baked(`fc-leg${a}${round(S)}`, S * 0.2, S * (top * H + 0.1), (q, w, hh) => { const c = tone(a); q.strokeStyle = INK; q.lineWidth = w * 0.1; q.fillStyle = '#39485c'; q.beginPath(); q.roundRect(w * 0.1, hh - S * 0.1, w * 0.8, S * 0.09, 3); q.fill(); q.stroke(); q.fillStyle = c.b; q.beginPath(); q.roundRect(w * 0.3, 2, w * 0.4, hh - S * 0.1, 3); q.fill(); q.fillStyle = c.l; q.fillRect(w * 0.34, 4, w * 0.12, hh - S * 0.13); q.beginPath(); q.roundRect(w * 0.3, 2, w * 0.4, hh - S * 0.1, 3); q.stroke(); }), X(s * 1.5) - S * 0.1, y - 2, S * 0.2, S * (top * H + 0.1)); }
  g.drawImage(baked(`fc-beam${a}${round(S)}`, S * 3.2, t * 2, (q, w, hh) => { const c = tone(a); q.fillStyle = c.b; q.beginPath(); q.roundRect(2, 2, w - 4, hh - 4, 4); q.fill(); q.save(); q.clip(); q.fillStyle = c.l; q.fillRect(0, 2, w, hh * 0.3); q.strokeStyle = c.d; q.lineWidth = 2; q.beginPath(); for (let x = 0; x < w; x += hh) { q.moveTo(x, hh); q.lineTo(x + hh / 2, hh * 0.35); q.lineTo(x + hh, hh); } q.stroke(); q.restore(); q.strokeStyle = INK; q.lineWidth = 2; q.beginPath(); q.roundRect(2, 2, w - 4, hh - 4, 4); q.stroke(); }), X(-1.6), y - t, S * 3.2, t * 2);
  const tx = X(cx), hx = X(px), hy = Y(py, h) - S * 0.1; g.strokeStyle = INK; g.lineWidth = S * 0.045; g.beginPath(); g.moveTo(tx, y + t * 0.8); g.lineTo(hx, hy); g.stroke(); g.strokeStyle = '#dfe6f5'; g.lineWidth = S * 0.018; g.stroke();
  slab(g, tx - S * 0.17, y - t * 1.7, S * 0.34, t * 3.1, b, { r: S * 0.05 }); return [hx, hy];
}
/** 夾子 */
export function claw(g, x, y, s, open) { g.save(); g.translate(x, y); g.strokeStyle = INK; g.fillStyle = '#c9d6e8'; g.lineWidth = s * 0.14; g.lineCap = 'round'; g.beginPath(); g.roundRect(-s * 0.32, -s * 0.3, s * 0.64, s * 0.4, s * 0.12); g.fill(); g.stroke(); for (const m of [-1, 1]) { const a = open ? 0.62 : 0.36; g.beginPath(); g.moveTo(m * s * 0.2, s * 0.1); g.quadraticCurveTo(m * s * (a + 0.2), s * 0.34, m * s * a, s * 0.7); g.lineWidth = s * 0.26; g.strokeStyle = INK; g.stroke(); g.lineWidth = s * 0.12; g.strokeStyle = '#c9d6e8'; g.stroke(); } g.restore(); }
/** 天花板的燈 */
export function lamps(g, v, R) { for (const s of [-1, 1]) { const x = v.X0 + s * v.S * 1.05, y = v.y + 3; glow(g, x, y + 4, v.S * 0.55, '#ffdf9a', 0.26 + sin(R / 700 + s) * 0.03); } }
