// 史萊姆扛水晶的圖：礦坑地面（一塊一塊先畫好存起來）、水晶、礦車、地鼠、石頭。座標單位是格，光從左上來。
import { tone, mix, alpha, glow, shadow, INK } from '../fx.js';
import { N, TOP, SPRING } from '../haul-map.js';

const { sin, cos, max, min, PI, floor, hypot, atan2, abs } = Math, seed = (i) => { const v = sin(i * 127.1 + 11.7) * 43758.5453; return v - floor(v); };
/** 每一段的顏色：floor 地、face 牆的正面、rock 牆頂、lamp 燈光 */
export const LOOK = [
  { floor: '#a3795c', face: '#70483f', rock: '#3a2838', lamp: '#ffb85c' }, { floor: '#8f8a58', face: '#5b5a3c', rock: '#28322e', lamp: '#b9f27a' }, { floor: '#8b90a8', face: '#575d78', rock: '#272b40', lamp: '#ffc46b' },
  { floor: '#7d70b4', face: '#4d4282', rock: '#1f1a3a', lamp: '#8de9ff' }, { floor: '#9aa39a', face: '#4b6a72', rock: '#16323f', lamp: '#7df5e0' }, { floor: '#b9774f', face: '#84463a', rock: '#40212a', lamp: '#ff7a3d' },
];
const OUT = { floor: '#eecb86', face: '#8a6a3e', rock: '#6f9e45', lamp: '#fff1b0' };
/** 每一隊的水晶顏色 */
export const GEMS = ['#ff5fa8', '#35cfff', '#ffd23f', '#6fe36a', '#ff8f45', '#b58cff', '#5cf2c8', '#ff7a7a', '#9db4ff', '#ffffff'];

/** 沿著距離場的 0 描出輪廓，回傳一筆一筆的 Path2D（座標是格） */
function outline(M, f) {
  const { w, h } = M, next = new Map(), at = (i, j) => f[j * w + i], X = (i) => (i + 0.5) / N, cut = (a, b) => a / (a - b), P = new Map(), id = (i, j, v) => (j * w + i) * 2 + v;
  const pt = (i, j, v) => { const k = id(i, j, v); if (!P.has(k)) { const a = at(i, j), b = v ? at(i, j + 1) : at(i + 1, j), u = cut(a, b); P.set(k, v ? [X(i), X(j + u)] : [X(i + u), X(j)]); } return k; }, link = (a, b) => next.set(a, next.has(a) ? [next.get(a), b].flat() : b);
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const a = at(i, j) > 0, b = at(i + 1, j) > 0, c = at(i + 1, j + 1) > 0, d = at(i, j + 1) > 0, s = a * 1 + b * 2 + c * 4 + d * 8; if (!s || s === 15) continue; const T = () => pt(i, j, 0), R = () => pt(i + 1, j, 1), B = () => pt(i, j + 1, 0), L = () => pt(i, j, 1);
    ({ 1: () => link(T(), L()), 2: () => link(R(), T()), 3: () => link(R(), L()), 4: () => link(B(), R()), 5: () => { link(T(), R()); link(B(), L()); }, 6: () => link(B(), T()), 7: () => link(B(), L()), 8: () => link(L(), B()), 9: () => link(T(), B()), 10: () => { link(L(), T()); link(R(), B()); }, 11: () => link(R(), B()), 12: () => link(L(), R()), 13: () => link(T(), R()), 14: () => link(L(), T()) })[s](); }
  const path = new Path2D(); path.runs = []; for (const k0 of [...next.keys()]) { if (!next.has(k0)) continue; let k = k0, n = 0; const Q = []; while (next.has(k) && n++ < 1e5) { Q.push(P.get(k)); const v = next.get(k); let to = v; if (Array.isArray(v)) { to = v.pop(); if (v.length === 1) next.set(k, v[0]); } else next.delete(k); k = to; } if (Q.length < 8) continue; path.runs.push(Q); for (let i = 0; i < Q.length; i += 2) i ? path.lineTo(...Q[i]) : path.moveTo(...Q[i]); path.closePath(); } return path;
}
/** 只拿靠近這一塊的輪廓來描線，不用每次都描整張地圖 */
function close(path, x, y, s, r = 2.2) { const o = new Path2D(); for (const Q of path.runs) { let on = false; for (let i = 0, n = Q.length; i <= n + 1; i += 2) { const p = Q[i % n], q = p[0] > x - r && p[0] < x + s + r && p[1] > y - r && p[1] < y + s + r; if (q && on) o.lineTo(p[0], p[1]); else if (q) { const b = Q[(i - 2 + n) % n]; o.moveTo(b[0], b[1]); o.lineTo(p[0], p[1]); } else if (on) o.lineTo(p[0], p[1]); on = q; } } return o; }
const worlds = new Map();
/** 一張地圖畫圖要用的東西：輪廓、裝飾的位置、燈 */
export function scenery(M) {
  if (worlds.has(M.key)) return worlds.get(M.key); worlds.clear(); const o = { free: outline(M, M.wall), dry: M.dry && outline(M, M.dry), lamps: [], bits: [], tops: [], arrows: [] }, d = (x, y) => { const i = floor(x * N), j = floor(y * N); return i < 0 || j < 0 || i >= M.w || j >= M.h ? -9 : M.wall[j * M.w + i]; };
  for (const q of M.z) {
    let far = 4; for (let i = 0; i < q.mid.length; i++) { if (q.run[i] < far) continue; far = q.run[i] + (q.dark ? 9 : 6.5); let [x, y] = q.mid[i]; for (let k = 0; k < 60 && d(x, y) > 0; k++) y -= 0.1; if (d(x, y) <= 0 && !q.lake) o.lamps.push([x, y + 0.42, q.id, o.lamps.length]); }
    if (!q.dark) { far = 7; for (let i = 3; i < q.mid.length - 6; i++) { if (q.run[i] < far) continue; const a = q.mid[i], b = q.mid[i + 3]; if (q.lake && (M.dry[floor(a[1] * N) * M.w + floor(a[0] * N)] || 0) < 0.8) continue; if (q.rail.some((r) => abs(r.y - a[1]) < 1.6)) continue; far = q.run[i] + 11; o.arrows.push([a[0], a[1], atan2(b[1] - a[1], b[0] - a[0])]); } }
  }
  for (let i = 0; i < M.W * M.H * 0.5; i++) { const x = seed(i) * M.W, y = seed(i + 0.5) * M.H, v = d(x, y); if (v < 0.5) continue; o.bits.push([x, y, v, seed(i + 0.25), i]); }
  for (let j = 0, i = 0; j < M.H / 0.86; j++) for (let k = 0; k < M.W; k++, i++) { const x = k + (j % 2) * 0.5 + (seed(i + 0.1) - 0.5) * 0.34, y = j * 0.86 + (seed(i + 0.6) - 0.5) * 0.3, v = d(x, y); if (v < -0.12 && v > -5) o.tops.push([x, y, v, seed(i + 0.35), i]); } o.bits.sort((a, b) => a[1] - b[1]); worlds.set(M.key, o); return o;
}
/** 換段的地方顏色慢慢變 */
function shade(g, M, k) { const f = g.createLinearGradient(0, 0, 0, M.H), put = (y, c) => f.addColorStop(max(0, min(1, y / M.H)), c); put(0, OUT[k]); put(TOP - 1, OUT[k]); [...M.z].reverse().forEach((q) => { put(q.y + 1.2, LOOK[q.id][k]); put(q.y + q.h - 1.2, LOOK[q.id][k]); }); return f; }
const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]); g.stroke(); };
const oval = (g, x, y, a, b = a, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); }, FACE = 0.72;

/** 小小一根水晶，底部在 (x, y) */
function shard(g, x, y, h, r, c) { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.moveTo(-0.13, 0); g.lineTo(-0.13, -h * 0.7); g.lineTo(0, -h); g.lineTo(0.13, -h * 0.7); g.lineTo(0.13, 0); g.closePath(); g.fillStyle = mix(c, '#3a3a90', 0.3); g.fill(); g.beginPath(); g.moveTo(-0.13, 0); g.lineTo(-0.13, -h * 0.7); g.lineTo(0, -h); g.lineTo(-0.02, 0); g.fillStyle = mix(c, '#ffffff', 0.4); g.fill(); g.restore(); }
/** 畫一塊地面到 g（座標已經是格）。x、y、s 是這一塊的左上角和邊長 */
export function ground(g, M, x, y, s) {
  const S = scenery(M), edge = close(S.free, x, y, s), near = (a, b, r = 2) => a > x - r && a < x + s + r && b > y - r && b < y + s + r, q0 = M.z.filter((q) => q.y < y + s + 2 && q.y + q.h > y - 2), look = (b) => (b < TOP - 0.5 ? OUT : LOOK[(M.z.find((q) => b >= q.y && b < q.y + q.h) || M.z[0]).id]); g.lineCap = g.lineJoin = 'round';
  // 牆頂：大大小小的石頭
  g.fillStyle = shade(g, M, 'rock'); g.fillRect(x, y, s, s);
  for (const [a, b, v, r, i] of S.tops) { if (!near(a, b)) continue; const c = look(b), t = tone(c.rock);
    if (c === OUT) { if (v > -0.5) continue; if (r > 0.8) { oval(g, a, b + 0.2, 0.5, 0.2); g.fillStyle = alpha(INK, 0.25); g.fill(); for (const [u, w, z, k] of [[0, -0.25, 0.55, t.d], [-0.14, -0.42, 0.4, t.b], [-0.22, -0.55, 0.22, t.l]]) { oval(g, a + u, b + w, z, z * 0.85); g.fillStyle = k; g.fill(); } } else for (const u of [-0.12, 0, 0.12]) line(g, r > 0.4 ? alpha(t.l, 0.8) : alpha(t.dd, 0.5), 0.05, a + u, b, a + u * 1.7, b - 0.22 - r * 0.1); continue; }
    const k = max(0, 1 + (v + 0.3) / 3.4) ** 1.5, z = 0.46 + r * 0.16, n = 7, P = (q, dx, dy) => { g.beginPath(); for (let j = 0; j < n; j++) { const w = (j / n) * PI * 2 + r, e = z * (0.84 + seed(i * 3 + j) * 0.26) * q; g.lineTo(a + dx + cos(w) * e, b + dy + sin(w) * e * 0.8); } g.closePath(); }; if (k < 0.04) continue;
    P(1, 0, 0); g.fillStyle = mix(c.rock, INK, 0.34 * k); g.fill(); P(0.88, -0.02, -0.05); g.fillStyle = mix(c.rock, c.face, (0.12 + seed(i + 0.8) * 0.3) * k); g.fill(); P(0.5, -0.1, -0.13); g.fillStyle = alpha(t.ll, 0.13 * k); g.fill();
    if (seed(i + 0.9) > 0.965 && v < -0.7 && v > -2.2) for (const [u, h, w] of [[-0.2, 0.42, -0.5], [0.18, 0.36, 0.5], [0, 0.62, 0]]) shard(g, a + u, b + 0.1, h, w, c.lamp); }
  // 牆的正面，再把地板往下挪一點蓋上去，上緣就露出牆
  g.save(); g.clip(S.free, 'evenodd'); g.fillStyle = shade(g, M, 'face'); g.fillRect(x, y, s, s); for (let a = floor(x / 0.55); a < (x + s) / 0.55; a++) for (let b = floor(y / 1.1); b < (y + s) / 1.1; b++) { const r = seed(a * 31 + b * 7), t = tone(look(b * 1.1).face); line(g, alpha(r > 0.5 ? t.dd : t.l, 0.3), 0.05 + r * 0.04, a * 0.55 + r * 0.4, b * 1.1, a * 0.55 + r * 0.5 + 0.06, b * 1.1 + 0.3 + r * 0.6); }
  g.translate(0, FACE); g.save(); g.clip(S.free, 'evenodd'); g.translate(0, -FACE); g.fillStyle = shade(g, M, 'floor'); g.fillRect(x, y, s, s);
  for (const [a, b, v, r, i] of S.bits) { if (v < 0.5 || !near(a, b)) continue; const t = tone(look(b).floor); if (r > 0.72) { const z = 0.07 + seed(i + 3) * 0.12; oval(g, a + 0.03, b + 0.05, z * 1.15, z * 0.8); g.fillStyle = alpha(t.dd, 0.55); g.fill(); oval(g, a, b, z, z * 0.72); g.fillStyle = t.l; g.fill(); } else { oval(g, a, b, 0.3 + r * 0.7, 0.16 + r * 0.3, r * 2); g.fillStyle = alpha(r > 0.36 ? t.l : t.d, 0.2); g.fill(); } }
  for (const q of q0) decor(g, M, q, near);
  for (const [a, b, r] of S.arrows) if (near(a, b)) { g.save(); g.translate(a, b); g.rotate(r); g.globalAlpha = 0.34; line(g, '#fff3d0', 0.2, -0.3, -0.42, 0.18, 0, -0.3, 0.42); line(g, '#fff3d0', 0.2, -0.85, -0.42, -0.37, 0, -0.85, 0.42); g.restore(); }
  g.restore(); // 牆腳和牆邊的暗影
  g.globalCompositeOperation = 'source-atop'; for (const [w, a] of [[1.9, 0.05], [1.55, 0.055], [1.2, 0.06], [0.9, 0.065], [0.62, 0.075], [0.36, 0.1]]) { g.strokeStyle = alpha(INK, a); g.lineWidth = w; g.stroke(edge); } g.globalCompositeOperation = 'source-over'; g.restore();
  if (S.dry) for (const q of q0) if (q.lake) water(g, M, q, S);
  // 牆緣：左上受光、外面一圈深色
  g.strokeStyle = alpha(INK, 0.8); g.lineWidth = 0.13; g.stroke(edge); g.save(); g.translate(0.03, -0.11); g.strokeStyle = shade(g, M, 'rock'); g.lineWidth = 0.1; g.stroke(edge); g.globalAlpha = 0.22; g.strokeStyle = '#ffffff'; g.stroke(edge); g.restore();
  for (const [a, b, id, i] of S.lamps) if (near(a, b, 5)) lamp(g, a, b, id, i);
  for (const q of q0) for (const r of q.rail) for (const e of [0, 1]) { const a = (e ? r.b : r.a) + (e ? 0.35 : -0.35), b = r.y; if (near(a, b, 3)) { g.fillStyle = INK; g.beginPath(); g.roundRect ? g.roundRect(a - 0.85, b - 1.25, 1.7, 2.2, [0.8, 0.8, 0.1, 0.1]) : g.rect(a - 0.85, b - 1.25, 1.7, 2.2); g.fill(); g.strokeStyle = '#a5714a'; g.lineWidth = 0.2; g.stroke(); g.strokeStyle = '#5c3524'; g.lineWidth = 0.05; g.stroke(); } }
}
function lamp(g, x, y, id, i) {
  const c = LOOK[id].lamp, cry = id === 3 || id === 1; glow(g, x, y + 0.9, 3.6, c, 0.3); glow(g, x, y + 0.1, 1.4, c, 0.45);
  if (id === 1) { for (const [u, z, h] of [[-0.24, 0.24, 0.3], [0.2, 0.32, 0.5]]) { line(g, '#e9e0c4', 0.1, x + u, y + 0.35, x + u, y + 0.35 - h); g.beginPath(); g.ellipse(x + u, y + 0.35 - h, z, z * 0.8, 0, PI, 0); g.closePath(); g.fillStyle = i % 2 ? '#c8f06a' : '#ff9a62'; g.fill(); g.strokeStyle = tone('#7a8a3a').k; g.lineWidth = 0.05; g.stroke(); oval(g, x + u - z * 0.35, y + 0.35 - h - z * 0.35, z * 0.22, z * 0.14); g.fillStyle = '#ffffffb0'; g.fill(); } return; }
  if (cry) { for (const [u, h, r] of [[-0.28, 0.5, -0.35], [0.02, 0.8, 0], [0.3, 0.45, 0.4]]) { g.save(); g.translate(x + u, y + 0.4); g.rotate(r); g.beginPath(); g.moveTo(-0.13, 0); g.lineTo(-0.13, -h * 0.7); g.lineTo(0, -h); g.lineTo(0.13, -h * 0.7); g.lineTo(0.13, 0); g.closePath(); g.fillStyle = mix(c, '#3a4ab0', 0.25); g.fill(); g.beginPath(); g.moveTo(-0.13, 0); g.lineTo(-0.13, -h * 0.7); g.lineTo(0, -h); g.lineTo(-0.02, 0); g.fillStyle = mix(c, '#ffffff', 0.45); g.fill(); g.restore(); } return; }
  line(g, INK, 0.1, x, y - 0.5, x, y - 0.22); g.beginPath(); g.moveTo(x - 0.2, y - 0.2); g.lineTo(x + 0.2, y - 0.2); g.lineTo(x + 0.15, y + 0.24); g.lineTo(x - 0.15, y + 0.24); g.closePath(); g.fillStyle = '#fff3c4'; g.fill(); g.fillStyle = c; g.fillRect(x - 0.05, y - 0.15, 0.17, 0.35); g.strokeStyle = '#3b2430'; g.lineWidth = 0.08; g.stroke();
}
/** 每一段地上的東西：泉水、軌道、地鼠洞、落石的裂痕 */
function decor(g, M, q, near) {
  const sx = q.x + q.in, sy = q.y + q.h - SPRING, c = '#6ef2ff'; if (q.k && near(sx, sy, 3)) { oval(g, sx, sy + 0.1, 1.75, 1.3); g.fillStyle = tone(LOOK[q.id].floor).dd; g.fill(); const f = g.createRadialGradient(sx - 0.4, sy - 0.3, 0.1, sx, sy, 1.7); f.addColorStop(0, '#eaffff'); f.addColorStop(0.5, c); f.addColorStop(1, '#2b8fd0'); oval(g, sx, sy + 0.14, 1.55, 1.1); g.fillStyle = f; g.fill(); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2, z = 0.2 + seed(i + q.id * 9) * 0.13; oval(g, sx + cos(a) * 1.72, sy + 0.1 + sin(a) * 1.28, z, z * 0.75); g.fillStyle = tone(LOOK[q.id].floor).l; g.fill(); g.strokeStyle = alpha(INK, 0.45); g.lineWidth = 0.05; g.stroke(); } glow(g, sx, sy, 2.8, c, 0.4); }
  for (const r of q.rail) { if (!near((r.a + r.b) / 2, r.y, 16)) continue; for (let a = r.a; a < r.b; a += 0.62) { g.fillStyle = '#5b3a2c'; g.fillRect(a, r.y - 0.72, 0.3, 1.44); g.fillStyle = '#8a5b40'; g.fillRect(a, r.y - 0.72, 0.3, 0.1); g.fillRect(a, r.y - 0.72, 0.08, 1.44); } for (const u of [-0.44, 0.44]) { line(g, '#2b2b3e', 0.2, r.a, r.y + u + 0.05, r.b, r.y + u + 0.05); line(g, '#aab4cf', 0.13, r.a, r.y + u, r.b, r.y + u); line(g, '#eef4ff', 0.045, r.a, r.y + u - 0.04, r.b, r.y + u - 0.04); } }
  for (const m of q.mole) if (near(m.x, m.y)) { oval(g, m.x + 0.05, m.y + 0.16, 0.86, 0.56); g.fillStyle = alpha(INK, 0.3); g.fill(); for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2, z = 0.24 + seed(i + m.i * 5) * 0.12; oval(g, m.x + cos(a) * 0.62, m.y + 0.06 + sin(a) * 0.4, z, z * 0.8); g.fillStyle = i < 5 ? '#6b4f34' : '#8d6b45'; g.fill(); } oval(g, m.x, m.y + 0.05, 0.56, 0.36); g.fillStyle = '#2a1a1c'; g.fill(); }
  for (const d of q.drop) if (near(d.x, d.y)) { for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + d.i; line(g, alpha(INK, 0.35), 0.06, d.x + cos(a) * 0.15, d.y + sin(a) * 0.1, d.x + cos(a + 0.2) * 0.5, d.y + sin(a + 0.2) * 0.34, d.x + cos(a) * 0.85, d.y + sin(a) * 0.55); } }
}
function water(g, M, q, S) {
  const [a, b, c, d] = [q.x + q.lake[0], q.y + q.lake[1], q.x + q.lake[2], q.y + q.lake[3]]; g.save(); g.beginPath(); g.rect(a - 0.5, b - 0.5, c - a + 1, d - b + 1); g.clip(); g.clip(S.free, 'evenodd');
  // 水：整片先鋪，再把木板和平臺往上提一點蓋回去
  g.save(); g.clip(S.dry, 'evenodd'); const f = g.createLinearGradient(a, b, c, d); f.addColorStop(0, '#2aa5b5'); f.addColorStop(0.5, '#15718f'); f.addColorStop(1, '#0d4769'); g.fillStyle = f; g.fillRect(a, b, c - a, d - b); g.lineCap = 'round';
  for (let i = 0; i < 90; i++) { const x = a + seed(i * 3) * (c - a), y = b + seed(i * 3 + 1) * (d - b), w = 0.4 + seed(i * 3 + 2) * 0.9; g.strokeStyle = alpha(i % 3 ? '#9ff5ee' : '#ffffff', 0.13 + seed(i) * 0.13); g.lineWidth = 0.07; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w * 0.3, y - 0.14, x + w * 0.5, y); g.quadraticCurveTo(x + w * 0.75, y + 0.12, x + w, y); g.stroke(); }
  for (let i = 0; i < 7; i++) glow(g, a + 2 + seed(i + 40) * (c - a - 4), b + 2 + seed(i + 50) * (d - b - 4), 1.8, '#5ff7e4', 0.28); g.strokeStyle = '#082c44'; g.lineWidth = 0.9; g.globalAlpha = 0.35; g.stroke(S.dry); g.globalAlpha = 1; g.translate(0, 0.16); g.strokeStyle = '#3b2018'; g.lineWidth = 0.36; g.stroke(S.dry); g.translate(0, -0.16); g.restore();
  // 木板：沿著走的方向排木條
  for (const [hw, ...p] of q.plank) for (let i = 0; i + 3 < p.length; i += 2) { const x0 = q.x + p[i], y0 = q.y + p[i + 1], dx = q.x + p[i + 2] - x0, dy = q.y + p[i + 3] - y0, l = hypot(dx, dy), r = atan2(dy, dx); g.save(); g.translate(x0, y0); g.rotate(r); for (let k = 0; k < l + 0.2; k += 0.36) { const c0 = ['#c98d55', '#b97c48', '#d39a62'][floor(seed(k * 7 + i) * 3)]; g.fillStyle = c0; g.fillRect(k - 0.17, -hw, 0.33, hw * 2); g.fillStyle = tone(c0).l; g.fillRect(k - 0.17, -hw, 0.07, hw * 2); } line(g, '#6b4026', 0.09, 0, -hw + 0.12, l, -hw + 0.12); line(g, '#6b4026', 0.09, 0, hw - 0.12, l, hw - 0.12); g.restore(); }
  g.strokeStyle = '#4a2a1c'; g.lineWidth = 0.1; g.stroke(S.dry); g.restore();
}

// ---------- 會動的東西 ----------
/** 一根水晶柱，從 (x0, y0) 到 (x1, y1)，w 是半寬，hp 越低缺口越多 */
function prism(g, x0, y0, x1, y1, w, c, hp, id, tip = [1, 1]) {
  const l = hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l, uy = (y1 - y0) / l, nx = -uy, ny = ux, t = Math.min(0.5, l * 0.3), at = (a, b) => [x0 + ux * a + nx * b, y0 + uy * a + ny * b], lit = (k) => (nx * k * -0.55 + ny * k * -0.83), n = max(2, Math.round(l / 0.42)), edge = (s) => { const P = []; for (let i = 0; i <= n; i++) { const a = (tip[0] ? t : 0) + ((l - (tip[0] ? t : 0) - (tip[1] ? t : 0)) * i) / n, r = seed(id * 17 + i * 3.1 + s * 41); const bad = i && i < n && r * 100 > hp + 8 ? 0.1 + seed(i + s) * 0.14 : 0; P.push([a, s * (w - bad)]); } return P; }, U = edge(-1), D = edge(1), head = tip[0] ? [[0, 0]] : [], tail = tip[1] ? [[l, 0]] : [];
  const fill = (P, col) => { g.beginPath(); P.forEach(([a, b], i) => (i ? g.lineTo(...at(a, b)) : g.moveTo(...at(a, b)))); g.closePath(); g.fillStyle = col; g.fill(); }, col = (k) => (k > 0 ? mix(c, '#ffffff', k * 0.62) : mix(c, '#2a1a6a', -k * 0.5)), m = w * 0.36, a0 = tip[0] ? t : 0, a1 = tip[1] ? l - t : l;
  g.beginPath(); [...head, ...U, ...tail, ...[...D].reverse()].forEach(([a, b], i) => (i ? g.lineTo(...at(a, b)) : g.moveTo(...at(a, b)))); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = tone(c).k; g.lineWidth = 0.13; g.stroke(); g.fillStyle = c; g.fill();
  fill([...head, ...U, ...tail, [a1, -m], [a0, -m]], col(lit(-1))); fill([...head, [a0, -m], [a1, -m], ...tail, [a1, m], [a0, m]], col(0.22)); fill([...head, [a0, m], [a1, m], ...tail, ...[...D].reverse()], col(lit(1)));
  g.strokeStyle = '#ffffffa8'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(...at(a0 + 0.1, -m)); g.lineTo(...at(a1 - 0.15, -m)); g.stroke(); g.strokeStyle = '#ffffffd0'; g.lineWidth = 0.08; g.beginPath(); g.moveTo(...at(a0 + l * 0.12, -m * 0.2)); g.lineTo(...at(a0 + l * 0.3, -m * 0.2)); g.stroke();
  for (let i = 0; i < 7; i++) { if (seed(id * 5 + i * 2.3) * 92 + 4 < hp) continue; const a = a0 + (a1 - a0) * seed(id + i * 1.7), s = i % 2 ? 1 : -1; g.strokeStyle = tone(c).k; g.lineWidth = 0.055; g.beginPath(); g.moveTo(...at(a, s * w * 0.95)); g.lineTo(...at(a + 0.13, s * w * 0.35)); g.lineTo(...at(a - 0.05, -s * w * 0.1)); g.lineTo(...at(a + 0.1, -s * w * 0.55)); g.stroke(); }
}
/** 一隊扛的水晶：木棍加水晶。a、b 是兩個人的位置，e 是彎的那一點 */
export function crystal(g, a, b, e, bend, c, hp, id, now, o = {}) {
  const up = o.up ?? 0.42, L = hypot(b.x - a.x, b.y - a.y) || 1, legs = bend > 0.15 ? [[a, { x: e[0], y: e[1] }], [{ x: e[0], y: e[1] }, b]] : [[a, b]]; g.lineCap = 'round';
  for (const [p, q] of legs) { g.strokeStyle = alpha(INK, 0.28); g.lineWidth = 0.62; g.beginPath(); g.moveTo(p.x + 0.1, p.y + 0.1); g.lineTo(q.x + 0.1, q.y + 0.1); g.stroke(); } g.save(); g.translate(0, -up);
  for (const [p, q] of legs) { line(g, '#4a2a1c', 0.24, p.x, p.y, q.x, q.y); line(g, '#c98d55', 0.14, p.x, p.y, q.x, q.y); line(g, '#f0c48a', 0.045, p.x - 0.02, p.y - 0.04, q.x - 0.02, q.y - 0.04); }
  const M = [(a.x + b.x) / 2, (a.y + b.y) / 2]; glow(g, ...M, L * 0.62, c, o.glow ?? 0.3); const cut = (p, q, u, v) => { const l = hypot(q.x - p.x, q.y - p.y) || 1, x = (q.x - p.x) / l, y = (q.y - p.y) / l; return [p.x + x * u, p.y + y * u, q.x - x * v, q.y - y * v]; }, w = 0.36 + (o.fat || 0);
  if (legs.length > 1) { prism(g, ...cut(...legs[0], 0.58, 0.02), w, c, hp, id, [1, 0]); prism(g, ...cut(...legs[1], 0.02, 0.58), w, c, hp, id + 3, [0, 1]); oval(g, e[0], e[1], w * 0.98); g.fillStyle = mix(c, '#ffffff', 0.35); g.fill(); g.strokeStyle = tone(c).k; g.lineWidth = 0.08; g.stroke(); oval(g, e[0] - 0.1, e[1] - 0.12, w * 0.42, w * 0.3); g.fillStyle = '#ffffffc0'; g.fill(); } else prism(g, ...cut(...legs[0], 0.58, 0.58), w, c, hp, id);
  const k = (now / 2600 + id * 0.37) % 1; if (k < 0.3) { const u = 0.22 + 0.56 * seed(floor(now / 2600) + id), x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u - 0.1, z = sin((k / 0.3) * PI) * 0.34; g.fillStyle = '#ffffff'; g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? z * 0.22 : z, t = (i / 8) * PI * 2; g.lineTo(x + cos(t) * r, y + sin(t) * r); } g.fill(); } // 偶爾閃一下
  g.restore();
}
/** 立在地上展示的水晶，底部在 (0, 0) */
export function trophy(g, h, c, hp, id, now, big) { shadow(g, 0, 0.05, 0.62, 0.16); glow(g, 0, -h * 0.5, h * 0.9, c, big ? 0.7 : 0.35); prism(g, 0, -h, 0, 0.12, 0.44, c, hp, id); const k = (now / 1900 + id * 0.37) % 1, z = k < 0.35 ? sin((k / 0.35) * PI) * 0.34 : 0; if (!z) return; g.fillStyle = '#ffffff'; g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? z * 0.22 : z, t = (i / 8) * PI * 2; g.lineTo(-0.16 + cos(t) * r, -h * 0.72 + sin(t) * r); } g.fill(); }
/** 路邊的小水晶 */
export function gem(g, x, y, now, i) { const b = sin(now / 380 + i) * 0.08; shadow(g, x, y + 0.25, 0.34, 0.14); glow(g, x, y - 0.3, 1, '#c9a2ff', 0.5); for (const [u, h, r, c] of [[-0.18, 0.5, -0.4, '#b58cff'], [0.2, 0.46, 0.42, '#9a6cf0'], [0, 0.78, 0, '#d3b5ff']]) { g.save(); g.translate(x + u, y + 0.22 + b); g.rotate(r); g.beginPath(); g.moveTo(-0.14, 0); g.lineTo(-0.16, -h * 0.66); g.lineTo(0, -h); g.lineTo(0.16, -h * 0.66); g.lineTo(0.14, 0); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = '#3b1f7a'; g.lineWidth = 0.07; g.lineJoin = 'round'; g.stroke(); g.beginPath(); g.moveTo(-0.1, -0.04); g.lineTo(-0.11, -h * 0.62); g.lineTo(-0.01, -h * 0.85); g.lineTo(-0.02, -0.04); g.fillStyle = '#ffffff90'; g.fill(); g.restore(); } }
/** 礦車 */
export function wagon(g, x, y, d, now) { shadow(g, x, y + 0.6, 1.4, 0.4); g.save(); g.translate(x, y + sin(now / 40) * 0.03); g.scale(d, 1); for (const u of [-0.72, 0.72]) { oval(g, u, 0.52, 0.3); g.fillStyle = '#23233a'; g.fill(); oval(g, u, 0.52, 0.13); g.fillStyle = '#aab4cf'; g.fill(); }
  for (const [u, v, z, c] of [[-0.6, -0.82, 0.34, '#6b6f8c'], [0.1, -0.98, 0.42, '#8b90ad'], [0.66, -0.8, 0.3, '#5d617d']]) { oval(g, u, v, z, z * 0.85); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 0.07; g.stroke(); oval(g, u - z * 0.3, v - z * 0.3, z * 0.4, z * 0.25); g.fillStyle = '#ffffff40'; g.fill(); }
  const t = tone('#c2473a'); g.beginPath(); g.moveTo(-1.25, -0.78); g.lineTo(1.25, -0.78); g.lineTo(0.98, 0.4); g.lineTo(-0.98, 0.4); g.closePath(); g.fillStyle = t.b; g.fill(); g.save(); g.clip(); g.fillStyle = t.l; g.fillRect(-1.3, -0.8, 2.6, 0.28); g.fillStyle = t.d; g.fillRect(-1.3, 0.1, 2.6, 0.4); g.fillStyle = '#e8c35a'; g.fillRect(-1.3, -0.3, 2.6, 0.16); g.restore(); g.strokeStyle = t.k; g.lineWidth = 0.1; g.lineJoin = 'round'; g.stroke(); oval(g, 1.12, -0.3, 0.17); g.fillStyle = '#fff6c9'; g.fill(); g.stroke(); glow(g, 1.9, -0.25, 1.5, '#ffe9a0', 0.55); g.restore(); }
/** 地鼠：s 是 mole() 的結果 */
export function molehill(g, m, s, now) {
  const x = m.x, y = m.y + 0.05; if (s.warn && !s.up) { const k = s.warn, j = sin(now / 22) * 0.05 * k; for (let i = 0; i < 5; i++) { const a = PI + (i / 4) * PI; oval(g, x + cos(a) * 0.34 + j, y + 0.02 - k * 0.16 + sin(a) * 0.1, 0.2, 0.15); g.fillStyle = i % 2 ? '#8d6b45' : '#a8824f'; g.fill(); } } if (!s.up) return;
  g.save(); g.beginPath(); g.rect(x - 1, y - 2, 2, 2.12); g.ellipse(x, y + 0.05, 0.56, 0.36, 0, 0, 7); g.clip(); g.translate(x, y + (1 - s.up) * 1.15); const t = tone('#9a6a4c'); g.beginPath(); g.moveTo(-0.5, 0.3); g.bezierCurveTo(-0.6, -1.25, 0.6, -1.25, 0.5, 0.3); g.closePath(); g.fillStyle = t.b; g.fill(); g.strokeStyle = t.k; g.lineWidth = 0.09; g.stroke(); oval(g, -0.16, -0.55, 0.16, 0.22, 0.5); g.fillStyle = alpha(t.ll, 0.35); g.fill();
  oval(g, 0, -0.28, 0.26, 0.19); g.fillStyle = '#e9c39a'; g.fill(); oval(g, 0, -0.4, 0.13, 0.1); g.fillStyle = '#ff6f8a'; g.fill(); for (const u of [-1, 1]) { oval(g, u * 0.2, -0.52, 0.055, 0.075); g.fillStyle = INK; g.fill(); line(g, INK, 0.05, u * 0.12, -0.68, u * 0.3, -0.63); oval(g, u * 0.5, -0.08, 0.16, 0.13); g.fillStyle = '#e9c39a'; g.fill(); g.strokeStyle = t.k; g.lineWidth = 0.06; g.stroke(); } g.fillStyle = '#fff'; g.fillRect(-0.07, -0.2, 0.14, 0.1);
  g.beginPath(); g.ellipse(0, -0.72, 0.42, 0.3, 0, PI, 0); g.closePath(); g.fillStyle = '#ffce3d'; g.fill(); g.strokeStyle = '#7a4d00'; g.lineWidth = 0.07; g.stroke(); oval(g, 0, -0.88, 0.1); g.fillStyle = '#fff8d8'; g.fill(); g.restore();
}
const BOULDER = new Path2D('M-0.95 0.1L-0.7-0.6L-0.1-0.88L0.62-0.66L0.95-0.02L0.7 0.6L0 0.82L-0.68 0.62Z');
export function boulder(g, x, y, z, r, c = '#8a6a62') { const t = tone(c); g.save(); g.translate(x, y); g.scale(z, z); g.rotate(r); g.fillStyle = t.b; g.fill(BOULDER); g.save(); g.clip(BOULDER); g.rotate(-r); g.fillStyle = t.l; oval(g, -0.35, -0.45, 0.8, 0.6); g.fill(); g.fillStyle = alpha(t.dd, 0.6); oval(g, 0.5, 0.75, 1, 0.55); g.fill(); g.restore(); g.strokeStyle = t.k; g.lineWidth = 0.1; g.lineJoin = 'round'; g.stroke(BOULDER); g.restore(); }
/** 裂掉的石牆。k：撞一下的晃動 */
export function gate(g, w, k) { g.save(); g.translate(sin(k * 30) * k * 0.08, 0); const n = Math.round(w.h / 0.9); for (let i = 0; i < n; i++) boulder(g, w.x + w.w / 2 + (i % 2 ? 0.14 : -0.12), w.y + ((i + 0.5) * w.h) / n, 0.66, seed(i + w.i * 7) * 6, i % 3 ? '#9a8a86' : '#86767a'); const x = w.x + w.w / 2, y = w.y + w.h / 2; g.strokeStyle = '#ffd23f'; g.lineWidth = 0.1; g.lineCap = 'round'; for (const [a, b, c, d, e, f] of [[-0.1, -0.9, 0.16, -0.4, -0.12, 0.1], [0.16, -0.4, 0.4, -0.2, 0.44, 0.1], [-0.12, 0.1, 0.1, 0.5, -0.06, 0.95]]) line(g, '#ffd23f', 0.09, x + a, y + b, x + c, y + d, x + e, y + f); g.restore(); }
export function splinter(g, w) { for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1; boulder(g, w.x + w.w / 2 + s * (0.3 + seed(i) * 0.5), w.y + 0.5 + (i * (w.h - 1)) / 6, 0.16 + seed(i + 4) * 0.14, i, '#9a8a86'); } }
