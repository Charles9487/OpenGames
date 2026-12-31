// 躲貓貓的塗色：身體是一張 128×128 的貼圖，筆刷用「身體表面上的距離」塗，轉到側面也不會變形。
import { dims, frame, add, ray } from '../engine/games/hide-map.js';
import { onBody, albedo, N } from './hide-gl.js';
import { COLORS, rng } from '../ui.js';

const { min, max, floor, ceil, round, hypot, PI } = Math;
export const BASE = [244, 242, 238], BRUSH = [0.035, 0.07, 0.14];
const geo = new Map();
/** 每一格在身體上的位置，還有從頂點量到邊緣的長度（公尺） */
function shape(D) {
  const k = JSON.stringify(D); let g = geo.get(k); if (g) return g; const P = new Float32Array(N * N * 3), run = (f) => { let s = 0, a = onBody(D, 0, 0); for (let i = 1; i <= 24; i++) { const b = onBody(D, ...f(i / 24)); s += hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); a = b; } return s; };
  for (let j = 0, i = 0; j < N; j++) for (let x = 0; x < N; x++, i += 3) P.set(onBody(D, ((x + 0.5) / N) * 2 - 1, ((j + 0.5) / N) * 2 - 1), i);
  g = { P, A: run((t) => [t, 0]), B: run((t) => [0, t]), D }; geo.set(k, g); return g;
}
/** 臉要畫在哪裡：貼在牆上畫中間，站在地上（或吊在天花板）畫側面 */
const faceY = (s, G) => (Math.abs(s.n[1]) > 0.7 ? -G.B * 0.52 : 0.05);

export class Skin {
  constructor(s, px) { this.set(s); this.px = px || new Uint8Array(N * N * 3); if (!px) this.fill(BASE); this.old = []; this.ver = 0; this.used = false; }
  set(s) { this.s = s; this.G = shape(dims(s)); this.ver = (this.ver || 0) + 1; }
  fill(c) { for (let i = 0; i < this.px.length; i += 3) { this.px[i] = c[0]; this.px[i + 1] = c[1]; this.px[i + 2] = c[2]; } this.ver++; }
  keep() { this.old.push(this.px.slice()); if (this.old.length > 16) this.old.shift(); }
  undo() { const o = this.old.pop(); if (!o) return false; this.px = o; this.ver++; return true; }
  /** 在身體上的 p 點塗一下，r 是半徑（公尺） */
  dab(p, r, c, a = 1) {
    const { P, A, B } = this.G, px = this.px, m = N / 2, R = r * r, core = r * 0.86; let i0 = 0, i1 = N - 1, j0 = 0, j1 = N - 1;
    if (r < min(A, B) * 0.5) { // 先找最近的格子，只算附近，不必整張都算
      let best = 9, bi = 0, bj = 0; for (let j = 2; j < N; j += 5) for (let i = 2; i < N; i += 5) { const k = (j * N + i) * 3, d = (P[k] - p[0]) ** 2 + (P[k + 1] - p[1]) ** 2 + (P[k + 2] - p[2]) ** 2; if (d < best) { best = d; bi = i; bj = j; } }
      const w = ceil((r / A) * m * 2.2) + 6, h = ceil((r / B) * m * 2.2) + 6; i0 = max(0, bi - w); i1 = min(N - 1, bi + w); j0 = max(0, bj - h); j1 = min(N - 1, bj + h);
    }
    for (let j = j0; j <= j1; j++) for (let i = i0, k = (j * N + i0) * 3; i <= i1; i++, k += 3) { const d = (P[k] - p[0]) ** 2 + (P[k + 1] - p[1]) ** 2 + (P[k + 2] - p[2]) ** 2; if (d > R) continue; const l = Math.sqrt(d), t = a * (l < core ? 1 : (r - l) / (r - core)); px[k] += (c[0] - px[k]) * t; px[k + 1] += (c[1] - px[k + 1]) * t; px[k + 2] += (c[2] - px[k + 2]) * t; }
    this.ver++;
  }
  stroke(a, b, r, c) { const l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = min(24, ceil(l / (r * 0.4))); for (let i = 1; i <= n; i++) this.dab(a.map((v, k) => v + ((b[k] - v) * i) / n), r, c); }
  /** 靠近看才看得出來的破綻：兩條閉著的眼睛 */
  seen() {
    if (this.sv === this.ver) return this.out; this.sv = this.ver; const o = (this.out = this.px.slice()), { A, B } = this.G, Y0 = faceY(this.s, this.G), w = 0.0085;
    for (const x0 of [-0.095, 0.095]) { const i0 = max(0, floor(((x0 - 0.06) / A + 1) * N / 2)), i1 = min(N - 1, ceil(((x0 + 0.06) / A + 1) * N / 2)), j0 = max(0, floor(((Y0 - 0.05) / B + 1) * N / 2)), j1 = min(N - 1, ceil(((Y0 + 0.03) / B + 1) * N / 2)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = (((i + 0.5) / N) * 2 - 1) * A - x0, Y = (((j + 0.5) / N) * 2 - 1) * B - Y0; if (Math.abs(X) > 0.047) continue; const d = Math.abs(Y - (X * X * 11 - 0.022)); if (d > w * 1.6) continue; const t = 1 - 0.27 * min(1, (w * 1.6 - d) / w), k = (j * N + i) * 3; for (let q = 0; q < 3; q++) o[k + q] *= t; } }
    return o;
  }
  /** 存成 JPEG 傳出去，大約 3 到 8 KB */
  pack() { const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), d = g.createImageData(N, N); for (let i = 0; i < N * N; i++) { d.data[i * 4] = this.px[i * 3]; d.data[i * 4 + 1] = this.px[i * 3 + 1]; d.data[i * 4 + 2] = this.px[i * 3 + 2]; d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); for (const q of [0.88, 0.7, 0.45]) { const s = cv.toDataURL('image/jpeg', q).split(',')[1] || ''; if (s.length < 14000) return s; } return ''; }
}
const pixels = (cv) => { const d = cv.getContext('2d').getImageData(0, 0, N, N).data, o = new Uint8Array(N * N * 3); for (let i = 0; i < N * N; i++) { o[i * 3] = d[i * 4]; o[i * 3 + 1] = d[i * 4 + 1]; o[i * 3 + 2] = d[i * 4 + 2]; } return o; };
/** 收到的圖 → 顏色。內容不可信，所以只收 base64 */
export const unpack = (s, done) => { if (typeof s !== 'string' || !/^[A-Za-z0-9+/=]{40,}$/.test(s)) return; const i = new Image(); i.onload = () => { const cv = document.createElement('canvas'); cv.width = cv.height = N; cv.getContext('2d').drawImage(i, 0, 0, N, N); done(pixels(cv)); }; i.src = 'data:image/jpeg;base64,' + s; };

/** 身體後面本來是什麼顏色：n×n 格，正面看過去 */
function behind(M, s, n) {
  const D = dims(s), f = frame(s), out = [], back = f.N.map((v) => -v), up = D.h + 0.06;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = onBody(D, ((i + 0.5) / n) * 2 - 1, ((j + 0.5) / n) * 2 - 1), o = add(add(add(s.p, f.T, q[0]), f.U, q[1]), f.N, up), h = ray(M, o, back, 4); out.push(h ? albedo(M, h) : null); }
  const any = out.find(Boolean) || [0.5, 0.5, 0.5]; return out.map((c) => c || any);
}
/** 身體後面和旁邊有哪些顏色，面積大的排前面。給調色盤用，都是真正的底色，塗上去就跟背景一樣 */
export function around(M, s, most = 8) {
  const D = dims(s), f = frame(s), back = f.N.map((v) => -v), n = 34, sets = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = add(add(add(s.p, f.T, (((i + 0.5) / n) * 2 - 1) * (D.a + 0.14)), f.U, (((j + 0.5) / n) * 2 - 1) * (D.b + 0.14)), f.N, 0.06), h = ray(M, o, back, 1.2); if (!h) continue; const c = albedo(M, h).map((v) => v * 255); let best = null, l = 30; for (const q of sets) { const d = hypot(q.c[0] - c[0], q.c[1] - c[1], q.c[2] - c[2]); if (d < l) { l = d; best = q; } } if (best) { best.n++; for (let k = 0; k < 3; k++) best.c[k] += (c[k] - best.c[k]) / min(best.n, 60); } else sets.push({ n: 1, c }); }
  const out = []; for (const q of sets.sort((a, b) => b.n - a.n)) if (q.n > 5 && out.length < most && out.every((c) => hypot(c[0] - q.c[0], c[1] - q.c[1], c[2] - q.c[2]) > 26)) out.push(q.c); return out;
}
/** 電腦玩家自己塗：先塗平均色，再照背景點幾百筆。q 越高塗得越像 */
export function auto(M, s, seed, q) {
  const k = new Skin(s), R = rng(seed * 7919), n = 30, bg = behind(M, s, n), D = k.G.D, sum = [0, 0, 0]; for (const c of bg) for (let i = 0; i < 3; i++) sum[i] += c[i] / bg.length; const off = [0, 1, 2].map(() => (R() - 0.5) * 70 * (1 - q)); k.fill(sum.map((v, i) => max(0, min(255, v * 255 + off[i])))); if (q < 0.35) return k.px;
  const each = round(n * n * (0.35 + q * 0.55)), cells = R.shuffle(bg.map((_, i) => i)).slice(0, each), jit = (1 - q) * 5;
  for (const i of cells) { const x = i % n, y = floor(i / n), a = max(0, min(n - 1, round(x + (R() - 0.5) * jit))), b = max(0, min(n - 1, round(y + (R() - 0.5) * jit))), c = bg[b * n + a]; k.dab(onBody(D, ((x + 0.5) / n) * 2 - 1, ((y + 0.5) / n) * 2 - 1), (0.03 + R() * 0.02) * (D.b > 0.5 ? 1.2 : 1), c.map((v, z) => max(0, min(255, v * 255 + off[z] * 0.7)))); }
  return k.px;
}
/** 跟背景有多像，0 到 1 */
export function alike(M, s, px) {
  const n = 22, bg = behind(M, s, n), at = (i, j) => bg[max(0, min(n - 1, j)) * n + max(0, min(n - 1, i))]; let sum = 0, all = 0;
  for (let j = 2; j < n - 2; j++) for (let i = 2; i < n - 2; i++) { const k = (floor(((j + 0.5) / n) * N) * N + floor(((i + 0.5) / n) * N)) * 3; let best = 9; for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = at(i + x, j + y), d = hypot(c[0] - px[k] / 255, c[1] - px[k + 1] / 255, c[2] - px[k + 2] / 255); if (d < best) best = d; } sum += 1 - min(1, best / 0.55); all++; }
  return min(0.99, max(0.02, ((sum / all) * 1.12 - 0.1)));
}
/** 被找到、公布答案時：變回自己的顏色，臉也睜開 */
export function real(s, c, face = 'wow') {
  const G = shape(dims(s)), cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); g.fillStyle = COLORS[c % COLORS.length] || COLORS[0]; g.fillRect(0, 0, N, N); g.translate(N / 2, N / 2); g.scale(N / 2 / G.A, N / 2 / G.B); g.translate(0, faceY(s, G)); // 這裡的單位是公尺，y 往上
  const dot = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, ink = c % COLORS.length === 11 ? '#f4ecff' : '#1c1430';
  for (const x of [-0.1, 0.1]) { if (face === 'wow') { dot(x, 0.015, 0.058, '#ffffff'); dot(x, 0.015, 0.02, '#1c1430'); } else { dot(x, 0.01, 0.05, '#ffffff'); dot(x + 0.008, 0.005, 0.031, '#1c1430'); dot(x + 0.018, 0.017, 0.01, '#ffffff'); } }
  g.strokeStyle = ink; g.lineWidth = 0.018; g.lineCap = 'round'; if (face === 'wow') { g.fillStyle = ink; g.beginPath(); g.ellipse(0, -0.085, 0.028, 0.036, 0, 0, 7); g.fill(); } else { g.beginPath(); g.arc(0, -0.045, 0.045, PI * 1.12, PI * 1.88); g.stroke(); } return pixels(cv);
}
export { N };
