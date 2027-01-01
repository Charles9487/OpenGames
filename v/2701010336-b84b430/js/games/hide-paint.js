// 躲貓貓的塗色：身體是一張 128×128 的貼圖，筆刷用「身體表面上的距離」塗，轉到側面也不會變形。
import { dims, frame, add, sub, dot, cross, norm, look, ray } from '../engine/games/hide-map.js';
import { onBody, albedo, light, N } from './hide-gl.js';
import { COLORS, rng } from '../ui.js';

const { abs, min, max, floor, ceil, round, hypot, PI } = Math;
export const BASE = [244, 242, 238], BRUSH = [0.025, 0.05, 0.1], FACE = 0.72; // FACE：臉的大小，跟著身體縮小
const geo = new Map();
/** 每一格在身體上的位置，還有從頂點量到邊緣的長度（公尺） */
function shape(D) {
  const k = JSON.stringify(D); let g = geo.get(k); if (g) return g; const P = new Float32Array(N * N * 3), run = (f) => { let s = 0, a = onBody(D, 0, 0); for (let i = 1; i <= 24; i++) { const b = onBody(D, ...f(i / 24)); s += hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); a = b; } return s; };
  for (let j = 0, i = 0; j < N; j++) for (let x = 0; x < N; x++, i += 3) P.set(onBody(D, ((x + 0.5) / N) * 2 - 1, ((j + 0.5) / N) * 2 - 1), i);
  g = { P, A: run((t) => [t, 0]), B: run((t) => [0, t]), D }; geo.set(k, g); return g;
}
/** 臉要畫在哪裡：貼在牆上畫中間，站在地上（或吊在天花板）畫側面 */
const faceY = (s, G) => (Math.abs(s.n[1]) > 0.7 ? -G.B * 0.52 : 0.036);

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
    if (this.sv === this.ver) return this.out; this.sv = this.ver; const o = (this.out = this.px.slice()), { A, B } = this.G, Y0 = faceY(this.s, this.G), w = 0.0062; // 眼睛很小，走近了仔細看才找得到
    for (const x1 of [-0.066, 0.066]) { const x0 = x1 * FACE, i0 = max(0, floor(((x0 - 0.06) / A + 1) * N / 2)), i1 = min(N - 1, ceil(((x0 + 0.06) / A + 1) * N / 2)), j0 = max(0, floor(((Y0 - 0.05) / B + 1) * N / 2)), j1 = min(N - 1, ceil(((Y0 + 0.03) / B + 1) * N / 2)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = ((((i + 0.5) / N) * 2 - 1) * A - x0) / FACE, Y = ((((j + 0.5) / N) * 2 - 1) * B - Y0) / FACE; if (Math.abs(X) > 0.029) continue; const d = Math.abs(Y - (X * X * 18 - 0.015)); if (d > w * 1.6) continue; const t = 1 - 0.24 * min(1, (w * 1.6 - d) / w), k = (j * N + i) * 3; for (let q = 0; q < 3; q++) o[k + q] *= t; } }
    return o;
  }
  /** 存成 JPEG 傳出去，大約 3 到 8 KB */
  pack() { const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), d = g.createImageData(N, N); for (let i = 0; i < N * N; i++) { d.data[i * 4] = this.px[i * 3]; d.data[i * 4 + 1] = this.px[i * 3 + 1]; d.data[i * 4 + 2] = this.px[i * 3 + 2]; d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); for (const q of [0.88, 0.7, 0.45]) { const s = cv.toDataURL('image/jpeg', q).split(',')[1] || ''; if (s.length < 14000) return s; } return ''; }
}
const pixels = (cv) => { const d = cv.getContext('2d').getImageData(0, 0, N, N).data, o = new Uint8Array(N * N * 3); for (let i = 0; i < N * N; i++) { o[i * 3] = d[i * 4]; o[i * 3 + 1] = d[i * 4 + 1]; o[i * 3 + 2] = d[i * 4 + 2]; } return o; };
/** 收到的圖 → 顏色。內容不可信，所以只收 base64 */
export const unpack = (s, done) => { if (typeof s !== 'string' || !/^[A-Za-z0-9+/=]{40,}$/.test(s)) return; const i = new Image(); i.onload = () => { const cv = document.createElement('canvas'); cv.width = cv.height = N; cv.getContext('2d').drawImage(i, 0, 0, N, N); done(pixels(cv)); }; i.src = 'data:image/jpeg;base64,' + s; };

/** 身體後面本來是什麼顏色：n×n 格，正面看過去 */
export function behind(M, s, n) {
  const D = dims(s), f = frame(s), out = [], back = f.N.map((v) => -v), up = D.h + 0.06, flat = abs(f.N[1]) > 0.7; // 躲在桌子底下的時候，要看的是地板，不是桌面
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = onBody(D, ((i + 0.5) / n) * 2 - 1, ((j + 0.5) / n) * 2 - 1), p = add(add(s.p, f.T, q[0]), f.U, q[1]), over = flat && ray(M, add(p, f.N, 0.03), f.N, up), h = ray(M, add(p, f.N, over ? over.t * 0.9 : up), back, 4); out.push(h ? albedo(M, h) : null); }
  const any = out.find(Boolean) || [0.5, 0.5, 0.5]; return out.map((c) => c || any);
}
/** 周圍有哪些顏色，給調色盤用。身體貼著的那一面看得密一點，再從幾個方向看身體旁邊露出來的東西。Lb 是身體這裡的光。
 * 最多挑 most 個：面積大的和跟別人差很多的（小花紋）都要有。回傳要塗的顏色，第一個是面積最大的 */
export function around(M, s, most, Lb) {
  const D = dims(s), f = frame(s), back = f.N.map((v) => -v), sets = [], put = (h, w, c = albedo(M, h).map((v) => v * 255)) => {
    const on = !h || (abs(dot(sub(h.p, s.p), s.n)) < 0.12 && dot(h.n, s.n) > 0.9); let best = null, l = 14; for (const q of sets) if (q.on === on) { const d = far(q.c, c); if (d < l) { l = d; best = q; } }
    if (!best) sets.push((best = { on, n: 0, c, at: [] })); best.n += w; const k = w / min(best.n, 60); for (let i = 0; i < 3; i++) best.c[i] += (c[i] - best.c[i]) * k; if (!on && best.at.length < 3) best.at.push(h);
  };
  for (const c of behind(M, s, 26)) put(null, 1.6, c.map((v) => v * 255)); // 身體後面的，一定要有
  const n = 44, wide = [D.a + 0.5, D.b + 0.4]; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (((i + 0.5) / n) * 2 - 1) * wide[0], y = (((j + 0.5) / n) * 2 - 1) * wide[1], h = ray(M, add(add(add(s.p, f.T, x), f.U, y), f.N, 0.06), back, 1.2); if (h) put(h, abs(x) < D.a + 0.05 && abs(y) < D.b + 0.05 ? 1.6 : 1); }
  const flat = abs(s.n[1]) > 0.7, o = add(s.p, s.n, D.h * 0.5), yaw = flat ? 0 : Math.atan2(s.n[0], s.n[2]), R = max(D.a, D.b) + 0.22, m = 18; // 從別人會站的位置看過來
  for (const [az, el] of flat ? [0, 1, 2, 3].map((k) => [(k * PI) / 2 + 0.4, s.n[1] * 0.4]) : [[-0.9, 0.05], [0.9, 0.05]]) { const d = look(yaw + az, el), q = ray(M, o, d, 2.4), e = add(o, d, q ? max(0.3, q.t - 0.1) : 2.4), r = norm(cross(d, [0, 1, 0])), u = cross(r, d); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const t = add(add(o, r, (((i + 0.5) / m) * 2 - 1) * R), u, (((j + 0.5) / m) * 2 - 1) * R), h = ray(M, e, norm(sub(t, e)), 9); if (h) put(h, 0.8); } }
  for (const q of sets) if (!q.on) { const L = [0, 0, 0]; for (const h of q.at) light(M, h.p, h.n, 5).forEach((v, i) => (L[i] += v / q.at.length)); q.c = q.c.map((v, i) => v * max(0.2, min(1.6, L[i] / Lb[i]))); const t = max(255, ...q.c); q.c = q.c.map((v) => (v * 255) / t); } // 別的地方比較亮或比較暗，塗的顏色要跟著調，看起來才一樣
  const S = sets.filter((q) => q.n > 2).sort((a, b) => b.n - a.n).slice(0, 70), W = S.map((q) => q.n ** 0.45 * (q.on ? 2.2 : 1)), V = S.map((q) => eye(q.c)), left = S.map(() => 110), out = []; if (!S.length) return [[...BASE]];
  for (let k = 0; k < most; k++) { let b = k ? -1 : 0, g = 0; if (k) S.forEach((q, j) => { if (left[j] < 20) return; let v = 0; for (let i = 0; i < S.length; i++) v += W[i] * max(0, left[i] - far(V[i], V[j])); if (v > g) { g = v; b = j; } }); if (b < 0) break; out.push(S[b].c); V.forEach((v, i) => { left[i] = min(left[i], far(v, V[b])); }); }
  return out;
}
const far = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** 換成眼睛感覺的顏色（OKLab）：黃跟橘的數字很近，看起來差很多，挑顏色要用這個比 */
const eye = (c) => { const [r, g, b] = c.map((v) => (max(0, v) / 255) ** 2.2), l = Math.cbrt(0.412 * r + 0.536 * g + 0.051 * b), m = Math.cbrt(0.212 * r + 0.681 * g + 0.107 * b), s = Math.cbrt(0.088 * r + 0.282 * g + 0.63 * b); return [(0.21 * l + 0.794 * m - 0.004 * s) * 330, (1.978 * l - 2.429 * m + 0.451 * s) * 700, (0.026 * l + 0.783 * m - 0.809 * s) * 700]; };
/** 電腦玩家自己塗：先塗平均色，再照背景點幾百筆。q 越高塗得越像 */
export function auto(M, s, seed, q) {
  const k = new Skin(s), R = rng(seed * 7919), n = 30, bg = behind(M, s, n), D = k.G.D, sum = [0, 0, 0]; for (const c of bg) for (let i = 0; i < 3; i++) sum[i] += c[i] / bg.length; const off = [0, 1, 2].map(() => (R() - 0.5) * 70 * (1 - q)); k.fill(sum.map((v, i) => max(0, min(255, v * 255 + off[i])))); if (q < 0.35) return k.px;
  const each = round(n * n * (0.35 + q * 0.55)), cells = R.shuffle(bg.map((_, i) => i)).slice(0, each), jit = (1 - q) * 5;
  for (const i of cells) { const x = i % n, y = floor(i / n), a = max(0, min(n - 1, round(x + (R() - 0.5) * jit))), b = max(0, min(n - 1, round(y + (R() - 0.5) * jit))), c = bg[b * n + a]; k.dab(onBody(D, ((x + 0.5) / n) * 2 - 1, ((y + 0.5) / n) * 2 - 1), 0.022 + R() * 0.014, c.map((v, z) => max(0, min(255, v * 255 + off[z] * 0.7)))); }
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
  const G = shape(dims(s)), cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); g.fillStyle = COLORS[c % COLORS.length] || COLORS[0]; g.fillRect(0, 0, N, N); g.translate(N / 2, N / 2); g.scale(N / 2 / G.A, N / 2 / G.B); g.translate(0, faceY(s, G)); g.scale(FACE, FACE); // 這裡的單位是公尺，y 往上
  const dot = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, ink = c % COLORS.length === 11 ? '#f4ecff' : '#1c1430';
  for (const x of [-0.1, 0.1]) { if (face === 'wow') { dot(x, 0.015, 0.058, '#ffffff'); dot(x, 0.015, 0.02, '#1c1430'); } else { dot(x, 0.01, 0.05, '#ffffff'); dot(x + 0.008, 0.005, 0.031, '#1c1430'); dot(x + 0.018, 0.017, 0.01, '#ffffff'); } }
  g.strokeStyle = ink; g.lineWidth = 0.018; g.lineCap = 'round'; if (face === 'wow') { g.fillStyle = ink; g.beginPath(); g.ellipse(0, -0.085, 0.028, 0.036, 0, 0, 7); g.fill(); } else { g.beginPath(); g.arc(0, -0.045, 0.045, PI * 1.12, PI * 1.88); g.stroke(); } return pixels(cv);
}
export { N };
