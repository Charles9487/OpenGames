// 躲貓貓的 3D 畫面（WebGL 1，沒有外部套件）：房間、事先算好的光影、塗色的身體、面向鏡頭的小圖。
// 光影存在每個頂點上，進房間時分批算，所以每格只要貼圖乘上顏色，舊手機也跑得動。
import { MAPS, clear, dot, add, sub, cross, norm, len, frame, dims, ray } from '../engine/games/hide-map.js';
import { MATS, canvasOf, forget, texel } from './hide-art.js';

const { sin, cos, tan, min, max, PI, abs, hypot, sqrt, ceil, round, floor } = Math;
export const N = 128; // 塗色的貼圖邊長
const VS = `attribute vec3 p;attribute vec2 u;attribute vec4 e,c;uniform mat4 V;varying vec2 U;varying vec4 E;varying vec3 C;varying float D;void main(){gl_Position=V*vec4(p,1.);D=gl_Position.w;U=u;E=e;C=c.rgb*2.;}`;
const FS = `precision highp float;varying vec2 U;varying vec4 E;varying vec3 C;varying float D;uniform sampler2D T;uniform float G;
void main(){vec3 b=texture2D(T,U).rgb;float d=min(min(E.x,E.z-E.x),min(E.y,E.w-E.y)),w=.009+.0016*D;vec3 o=b*C;o+=.13*b*smoothstep(w*3.4,w*2.4,d);o=mix(o*vec3(.32,.26,.42),o,smoothstep(w*.7,w*1.5,d));gl_FragColor=vec4(mix(o,b,G),1.);}`;
const BV = `attribute vec3 p,n;attribute vec2 u;uniform mat4 V,M;uniform vec3 C[4],Y;uniform vec2 H;varying vec2 U;varying vec3 Q,K,Z;void main(){vec4 w=M*vec4(p,1.);gl_Position=V*w;Z=Y-w.xyz;U=u;vec2 k=clamp(p.xy/H*.5+.5,0.,1.);K=mix(mix(C[0],C[1],k.x),mix(C[2],C[3],k.x),k.y);Q=mat3(M[0].xyz,M[1].xyz,M[2].xyz)*n;}`;
// B：躲著的時候是 1。明暗變淡，邊緣慢慢透明，融進後面的背景，形狀才不會一眼就看出來
const BF = `precision highp float;varying vec2 U;varying vec3 Q,K,Z;uniform sampler2D T;uniform vec3 S,F;uniform float A,B;
void main(){vec3 n=normalize(Q),b=texture2D(T,U).rgb;float l=1.+(.2*(dot(n,S)-dot(F,S))-.17*(1.-dot(n,F)))*(1.-.7*B);vec2 q=abs(U*2.-1.);float r=max(q.x,q.y),a=A*mix(1.,smoothstep(0.,.36,dot(n,normalize(Z)))*(1.-smoothstep(.8,1.,r)),B);gl_FragColor=vec4(b*K*l*a,a);}`;
const SV = `attribute vec3 p;attribute vec2 u;attribute vec4 c;uniform mat4 V;varying vec2 U;varying vec4 C;void main(){gl_Position=V*vec4(p,1.);U=u;C=c;}`;
const SF = `precision mediump float;varying vec2 U;varying vec4 C;uniform sampler2D T;void main(){vec4 t=texture2D(T,U);gl_FragColor=vec4(t.rgb*C.rgb,t.a)*C.a;}`;

/* ---------- 矩陣 ---------- */
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3]; return o; };
/** 鏡頭：從 eye 看向 f 方向。sx 是把畫面中心往右移多少（-1 到 1） */
export function view(eye, f, up, fov, as, sx = 0) {
  const r = norm(cross(f, up)), u = cross(r, f), T = 1 / tan(fov / 2), n = 0.04, F = 40, P = new Float32Array([T / as, 0, 0, 0, 0, T, 0, 0, -sx, 0, (F + n) / (n - F), -1, 0, 0, (2 * F * n) / (n - F), 0]);
  const W = new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1]);
  return { m: mul(P, W), eye, f, r, u, T, as, sx };
}
/** 畫面上的點（-1 到 1）→ 射線方向 */
export const unproject = (v, x, y) => norm(add(add(v.f, v.r, ((x - v.sx) * v.as) / v.T), v.u, y / v.T));
/** 世界座標 → 畫面（-1 到 1），z 小於 0 代表在後面 */
export function project(v, p) { const m = v.m, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w, w]; }

/* ---------- 物體表面 → 材質和貼圖座標 ---------- */
const rgb = (h) => (h ? [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) : [1, 1, 1]);
const SIDE = [['left', 'right'], ['bottom', 'top'], ['back', 'front']];
/** 方塊一面：a 軸、s 正負。回傳 { m 材質, w, h 這一面多大, at(p) 面上的位置（公尺，左下角是 0） } */
function face(b, a, s) {
  const [x0, x1, y0, y1, z0, z1] = b.b, m = b.m[SIDE[a][s > 0 ? 1 : 0]] || b.m.all, W = [z1 - z0, x1 - x0, x1 - x0][a], H = a === 1 ? z1 - z0 : y1 - y0;
  const at = a === 0 ? (s > 0 ? (p) => [z1 - p[2], p[1] - y0] : (p) => [p[2] - z0, p[1] - y0]) : a === 2 ? (s > 0 ? (p) => [p[0] - x0, p[1] - y0] : (p) => [x1 - p[0], p[1] - y0]) : s > 0 ? (p) => [p[0] - x0, z1 - p[2]] : (p) => [p[0] - x0, p[2] - z0];
  return { m, W, H, at };
}
const uvOf = (m, W, H, x, y) => { const q = MATS[m] || MATS.plain; return q.fit ? [x / W, y / H] : [x / q.w, q.h ? y / q.h : y / H]; };
const boxOf = (q) => ({ b: [q.x - q.w / 2, q.x + q.w / 2, q.y, q.y + q.h, q.z - q.d / 2, q.z + q.d / 2], m: { all: q.m, left: q.left, right: q.right, top: q.top, front: q.front, back: q.back } });
/** 房間本身：面朝裡，所以正負相反 */
const shell = (M) => ({ b: [0, M.W, 0, M.H, 0, M.D], m: { all: M.wall, top: M.floor, bottom: M.ceil } });
/** 打到的那一點是什麼顏色（沒有光影）。給電腦玩家塗色和算像不像用 */
export function albedo(M, h) {
  const q = h.q, n = h.n; let a = 0; if (abs(n[1]) > 0.7) a = 1; else if (abs(n[2]) > abs(n[0])) a = 2;
  if (!q || q.k === 'b') { const f = face(q ? boxOf(q) : shell(M), a, n[a]), [x, y] = f.at(h.p), [u, v] = uvOf(f.m, f.W, f.H, x, y), c = texel(f.m, u, v), t = rgb(f.m === q?.m ? q.t : null); return c.map((k, i) => k * t[i]); }
  const m = MATS[q.m] || MATS.plain, t = rgb(q.t), an = Math.atan2(n[0], n[2]) / (2 * PI); if (q.k === 's') return texel(q.m, m.fit ? an : (an * 2 * PI * q.r) / m.w, 0.5 + Math.asin(max(-1, min(1, n[1]))) / PI).map((k, i) => k * t[i]);
  if (abs(n[1]) > 0.999) return rgb(m.cap || '#ffffff').map((k, i) => k * t[i]); return texel(q.m, m.fit ? an : (an * 2 * PI * q.r) / m.w, (h.p[1] - q.y) / (m.fit || !m.h ? q.h : m.h)).map((k, i) => k * t[i]);
}

/* ---------- 房間的網格 ---------- */
/** 看不到的面不用畫：貼著牆、地板、天花板，或是整面被另一個方塊蓋住。少一到三成的頂點，進場和畫面都比較快 */
function covered(M) {
  const R = shell(M).b, B = M.P.filter((q) => q.k === 'b').map((q) => boxOf(q).b);
  return (b, a, s) => {
    const k = a * 2, v = b[k + (s > 0 ? 1 : 0)], p = ((a + 1) % 3) * 2, q = ((a + 2) % 3) * 2; if (s > 0 ? v > R[k + 1] - 0.022 : v < R[k] + 0.022) return true;
    return B.some((o) => (s > 0 ? o[k] < v + 0.004 && o[k + 1] > v + 0.004 : o[k + 1] > v - 0.004 && o[k] < v - 0.004) && o[p] < b[p] + 0.001 && o[p + 1] > b[p + 1] - 0.001 && o[q] < b[q] + 0.001 && o[q + 1] > b[q + 1] - 0.001);
  };
}
function build(M) {
  const G = new Map(), put = (m) => { let g = G.get(m); if (!g) G.set(m, (g = { v: [], i: [] })); return g; }; // v：位置3 法線3 貼圖2 邊4 顏色3
  const quad = (b, a, s, t, flip) => {
    const f = face(b, a, flip ? -s : s), g = put(f.m), [x0, x1, y0, y1, z0, z1] = b.b, lo = [x0, y0, z0], hi = [x1, y1, z1], p = (a + 1) % 3, q = (a + 2) % 3, big = flip || max(hi[p] - lo[p], hi[q] - lo[q]) > 5 ? 0.42 : 0.3, nx = max(1, ceil((hi[p] - lo[p]) / big)), ny = max(1, ceil((hi[q] - lo[q]) / big)), o = g.v.length / 15, n = [0, 0, 0]; n[a] = flip ? -s : s; const T = rgb(f.m === b.m.all ? t : null); // 細的桿子兩邊都是邊線，會整根變黑，所以不畫邊線
    const rod = [0, 1, 2].filter((i) => hi[i] - lo[i] < 0.06).length > 1;
    const E = b.b; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const P = [0, 0, 0]; P[a] = s > 0 ? hi[a] : lo[a]; P[p] = lo[p] + ((hi[p] - lo[p]) * i) / nx; P[q] = lo[q] + ((hi[q] - lo[q]) * j) / ny; const [x, y] = face({ b: E, m: b.m }, a, flip ? -s : s).at(P), [u, v] = uvOf(f.m, f.W, f.H, x, y); g.v.push(...P, ...n, u, v, ...(rod ? [9, 9, 18, 18] : [x, y, f.W, f.H]), ...T); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = o + j * (nx + 1) + i; g.i.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1); }
  };
  const S = shell(M), hid = covered(M); for (const [a, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) quad(S, a, s, null, true);
  for (const q of M.P) {
    if (q.k === 'b') { const b = boxOf(q); for (const [a, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) if (!hid(b.b, a, s)) quad(b, a, s, q.t); continue; }
    const m = MATS[q.m] || MATS.plain, T = rgb(q.t), g = put(q.m), r1 = q.r1 ?? q.r, sl = (r1 - q.r) / (q.h || 1), nl = hypot(1, sl), sg = q.r > 0.12 ? 18 : 10, o = g.v.length / 15, rows = q.k === 's' ? 9 : max(1, ceil(q.h / 0.35)); g.rep = 1;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= sg; i++) { const an = (i / sg - 0.5) * 2 * PI, u = m.fit ? i / sg - 0.5 : ((i / sg - 0.5) * 2 * PI * q.r) / m.w; if (q.k === 's') { const la = (j / rows - 0.5) * PI, n = [sin(an) * cos(la), sin(la), cos(an) * cos(la)]; g.v.push(q.x + n[0] * q.r, q.y + n[1] * q.r, q.z + n[2] * q.r, ...n, u, j / rows, 9, 9, 18, 18, ...T); } else { const y = (q.h * j) / rows, r = q.r + sl * y; g.v.push(q.x + sin(an) * r, q.y + y, q.z + cos(an) * r, sin(an) / nl, -sl / nl, cos(an) / nl, u, m.fit || !m.h ? j / rows : y / m.h, 9, y, 18, q.h, ...T); } }
    for (let j = 0; j < rows; j++) for (let i = 0; i < sg; i++) { const k = o + j * (sg + 1) + i; g.i.push(k, k + 1, k + sg + 2, k, k + sg + 2, k + sg + 1); }
    if (q.k === 'c') { const c = put('plain'), cc = rgb(m.cap || '#ffffff').map((v, i) => v * T[i]); for (const up of q.y > 0.05 ? [1, 0] : [1]) { const z = c.v.length / 15, y = q.y + (up ? q.h : 0), R = up ? r1 : q.r; c.v.push(q.x, y, q.z, 0, up ? 1 : -1, 0, 0.5, 0.5, 9, 9, 18, 18, ...cc); for (let i = 0; i <= sg; i++) { const an = (i / sg) * 2 * PI; c.v.push(q.x + sin(an) * R, y, q.z + cos(an) * R, 0, up ? 1 : -1, 0, 0.5, 0.5, 9, 0, 18, 18, ...cc); if (i) c.i.push(z, z + i, z + i + 1); } } }
  }
  // 三角形都轉成正面朝外，畫的時候背面就不用畫
  for (const { v, i } of G.values()) for (let k = 0; k < i.length; k += 3) { const [a, b, c] = [i[k] * 15, i[k + 1] * 15, i[k + 2] * 15], P = (o) => [v[o], v[o + 1], v[o + 2]], n = cross(sub(P(b), P(a)), sub(P(c), P(a))); if (n[0] * (v[a + 3] + v[b + 3] + v[c + 3]) + n[1] * (v[a + 4] + v[b + 4] + v[c + 4]) + n[2] * (v[a + 5] + v[b + 5] + v[c + 5]) < 0) { const t = i[k + 1]; i[k + 1] = i[k + 2]; i[k + 2] = t; } }
  // 牆、地板、天花板一定在最後面，最後才畫，被東西擋住的地方就省下來
  for (const m of [M.ceil, M.wall, M.floor]) { const g = G.get(m); G.delete(m); G.set(m, g); } return G;
}
const DIRS = (() => { const o = []; for (let i = 0; i < 9; i++) { const r = sqrt((i + 0.5) / 9), a = i * 2.399963; o.push([r * cos(a), r * sin(a), sqrt(1 - r * r)]); } return o; })();
const REACH = 0.8, boxes = new WeakMap();
/** 這一點旁邊有哪些東西。角落的陰影只看 0.8 公尺內，先挑出來比較快 */
function around(M, [x, y, z]) { let b = boxes.get(M); if (!b) boxes.set(M, (b = M.P.map((q) => { const w = q.w / 2 || max(q.r, q.r1 || 0), d = q.d / 2 || w, lo = q.k === 's' ? q.y - q.r : q.y; return [q.x - w - REACH, q.x + w + REACH, lo - REACH, (q.k === 's' ? q.y + q.r : q.y + q.h) + REACH, q.z - d - REACH, q.z + d + REACH]; }))); return { W: M.W, H: M.H, D: M.D, P: M.P.filter((_, i) => { const e = b[i]; return x > e[0] && x < e[1] && y > e[2] && y < e[3] && z > e[4] && z < e[5]; }) }; }
/** 會擋住燈光的東西。細線、貼在牆上的海報、地上的墊子影子看不出來，不用算；大的排前面，先碰到就不用再找 */
const casts = new WeakMap();
function casters(M) {
  let c = casts.get(M); if (c) return c; const size = (q) => (q.k === 'b' ? [q.w, q.h, q.d] : [2 * max(q.r, q.r1 || 0), q.k === 's' ? 2 * q.r : q.h, 2 * max(q.r, q.r1 || 0)]), big = (q) => size(q).sort((x, y) => y - x), R = [M.W, M.H, M.D];
  const P = M.P.filter((q) => { const d = size(q), lo = [q.x - d[0] / 2, q.k === 's' ? q.y - q.r : q.y, q.z - d[2] / 2]; return big(q)[1] > 0.1 && !d.some((t, i) => t < 0.07 && (lo[i] < 0.05 || lo[i] + t > R[i] - 0.05)); }).map((q) => [q, big(q)]).sort((x, y) => y[1][0] * y[1][1] - x[1][0] * x[1][1]).map((x) => x[0]);
  casts.set(M, (c = { W: M.W, H: M.H, D: M.D, P })); return c;
}
/** 一個點的光：環境光（角落比較暗）加上每盞燈 */
export function light(M, p, n, ao = 9) {
  const t = abs(n[1]) > 0.9 ? [1, 0, 0] : norm(cross([0, 1, 0], n)), b = cross(n, t), o = add(p, n, 0.02), near = around(M, o); let k = 0; for (let i = 0; i < ao; i++) { const d = DIRS[i], h = ray(near, o, [t[0] * d[0] + b[0] * d[1] + n[0] * d[2], t[1] * d[0] + b[1] * d[1] + n[1] * d[2], t[2] * d[0] + b[2] * d[1] + n[2] * d[2]], REACH); if (h) k += 1 - h.t / REACH; }
  const a = (1 - (k / ao) * 0.95) * (n[1] < -0.7 ? 1.25 : 0.86 + 0.14 * n[1]), c = M.amb.map((v) => v * a), C = casters(M);
  for (const q of M.lamps) { const v = sub(q.p, p), l = len(v), g = dot(v, n) / l; if (g <= 0) continue; const s = clear(C, o, q.p) ? 1 : 0.12, e = (q.i * g * s * 1.25) / (1 + l * l * 0.11); for (let i = 0; i < 3; i++) c[i] += q.c[i] * e; }
  return c;
}

/* ---------- 身體的形狀 ---------- */
const profs = new Map();
/** 從頂點到邊緣的剖面，照實際長度平均分，塗色的格子才不會有的很擠有的很鬆 */
function profile(D) { const k = JSON.stringify(D); let q = profs.get(k); if (q) return q; const R = (D.a + D.b) / 2, pt = [], L = [0]; for (let i = 0; i <= 80; i++) { const a = ((i / 80) * PI) / 2; pt.push([sin(a) ** D.e, cos(a) ** D.e]); if (i) L.push(L[i - 1] + hypot((pt[i][0] - pt[i - 1][0]) * R, (pt[i][1] - pt[i - 1][1]) * D.h)); } const all = L[80]; q = []; for (let i = 0, j = 0; i <= 64; i++) { const t = (i / 64) * all; while (j < 79 && L[j + 1] < t) j++; const f = L[j + 1] > L[j] ? (t - L[j]) / (L[j + 1] - L[j]) : 0; q.push([pt[j][0] + (pt[j + 1][0] - pt[j][0]) * f, pt[j][1] + (pt[j + 1][1] - pt[j][1]) * f]); } profs.set(k, q); return q; }
/** 貼圖上的 (u, v)（-1 到 1）→ 身體上的位置 */
export function onBody(D, u, v) { const q = profile(D), r = min(1, max(abs(u), abs(v))), i = min(63, floor(r * 64)), f = r * 64 - i, R = q[i][0] + (q[i + 1][0] - q[i][0]) * f, z = q[i][1] + (q[i + 1][1] - q[i][1]) * f; if (r < 1e-5) return [0, 0, D.h]; const x = u / r, y = v / r, l = hypot(x, y), k = D.k + (1 - D.k) / l; return [x * k * R * D.a, y * k * R * D.b, z * D.h]; }
const SEG = 26, meshes = new Map();
export function mesh(D) {
  const key = JSON.stringify(D); let m = meshes.get(key); if (m) return m; const P = [], v = new Float32Array((SEG + 1) ** 2 * 8), ix = [];
  for (let j = 0; j <= SEG; j++) for (let i = 0; i <= SEG; i++) P.push(onBody(D, (i / SEG) * 2 - 1, (j / SEG) * 2 - 1));
  P.forEach((p, k) => { const i = k % (SEG + 1), j = floor(k / (SEG + 1)), e = 0.012, u = (i / SEG) * 2 - 1, w = (j / SEG) * 2 - 1, c = (t) => max(-1, min(1, t)), dx = sub(onBody(D, c(u + e), w), onBody(D, c(u - e), w)), dy = sub(onBody(D, u, c(w + e)), onBody(D, u, c(w - e))); let n = cross(dx, dy); n = len(n) > 1e-9 ? norm(n) : [0, 0, 1]; v.set([...p, ...n, i / SEG, j / SEG], k * 8); });
  for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) { const k = j * (SEG + 1) + i; ix.push(k, k + 1, k + SEG + 2, k, k + SEG + 2, k + SEG + 1); } m = { P, v, ix: new Uint16Array(ix), key }; meshes.set(key, m); return m;
}
/** 射線打到身體的哪裡（身體自己的座標）。沒打到回傳 null */
export function pick(s, o, d) {
  const f = frame(s), m = mesh(dims(s)), L = (a) => [dot(a, f.T), dot(a, f.U), dot(a, f.N)], O = L(sub(o, s.p)), D = L(d); let best = Infinity;
  for (let i = 0; i < m.ix.length; i += 3) { const a = m.P[m.ix[i]], e1 = sub(m.P[m.ix[i + 1]], a), e2 = sub(m.P[m.ix[i + 2]], a), h = cross(D, e2), q = dot(e1, h); if (abs(q) < 1e-10) continue; const g = sub(O, a), u = dot(g, h) / q; if (u < -1e-4 || u > 1.0001) continue; const w = cross(g, e1), v = dot(D, w) / q; if (v < -1e-4 || u + v > 1.0001) continue; const t = dot(e2, w) / q; if (t > 1e-4 && t < best) best = t; }
  return best < 40 ? { t: best, p: add(O, D, best) } : null;
}
/** 身體在世界裡的矩陣 */
export const place = (s) => { const f = frame(s); return new Float32Array([...f.T, 0, ...f.U, 0, ...f.N, 0, ...add(s.p, s.n, 0.004), 1]); };

/* ---------- 畫 ---------- */
export class Stage {
  constructor(cv) { this.cv = cv; this.gen = 0; this.make(); cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.g = null; }); cv.addEventListener('webglcontextrestored', () => { this.make(); if (this.M) this.load(this.M); }); }
  make() {
    const g = (this.g = this.cv.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' })); this.gen++; this.tex = new Map(); this.bodies = new Map(); if (!g) return;
    const prog = (v, f, at) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(x)); g.attachShader(p, x); } at.forEach((n, i) => g.bindAttribLocation(p, i, n)); g.linkProgram(p); const u = {}; for (let i = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) || 0; i--; ) { const n = g.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = g.getUniformLocation(p, n); } return { p, u }; };
    this.room = prog(VS, FS, ['p', 'u', 'e', 'c']); this.body = prog(BV, BF, ['p', 'n', 'u']); this.spr = prog(SV, SF, ['p', 'u', 'c']); this.sb = g.createBuffer(); g.enable(g.DEPTH_TEST); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
  }
  texture(src, rep) { const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); g.generateMipmap(g.TEXTURE_2D); const w = rep ? g.REPEAT : g.CLAMP_TO_EDGE; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, w); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, w); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); const x = (this.aniso ??= g.getExtension('EXT_texture_filter_anisotropic') || 0); if (x) g.texParameterf(g.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; }
  /** 換房間。貼圖和光影分批做，bake() 每格叫一次；貼圖還沒好的東西先用灰色頂著 */
  load(M) {
    const g = this.g; this.M = M; for (const d of this.draws || []) { g?.deleteBuffer(d.vb); g?.deleteBuffer(d.ib); g?.deleteTexture(d.t); } this.draws = []; if (!g) return;
    if (this.blank) g.deleteTexture(this.blank); this.blank = this.texture(new ImageData(new Uint8ClampedArray([150, 140, 160, 255]), 1, 1), true); for (const [m, q] of build(M)) { const n = q.v.length / 15, buf = new ArrayBuffer(n * 40), F = new Float32Array(buf), C = new Uint8Array(buf), d = { m, n, F, C, q, vb: g.createBuffer(), ib: g.createBuffer(), c: q.i.length, t: this.blank, G: MATS[m]?.glow || 0 }; for (let i = 0; i < n; i++) { const s = i * 15, o = i * 10; F.set([q.v[s], q.v[s + 1], q.v[s + 2], q.v[s + 6], q.v[s + 7], q.v[s + 8], q.v[s + 9], q.v[s + 10], q.v[s + 11]], o); for (let k = 0; k < 3; k++) C[i * 40 + 36 + k] = min(255, 105 * q.v[s + 12 + k] * (0.85 + 0.15 * q.v[s + 4])); } g.bindBuffer(g.ARRAY_BUFFER, d.vb); g.bufferData(g.ARRAY_BUFFER, F, g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, d.ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(q.i), g.STATIC_DRAW); this.draws.push(d); }
    forget(new Set(this.draws.map((d) => d.m))); this.job = this.baker(M);
  }
  *baker(M) {
    for (const d of this.draws) { if (!this.g) return; d.t = this.texture(canvasOf(d.m), d.q.rep || !MATS[d.m]?.fit); yield; }
    for (const d of this.draws) { const v = d.q.v; for (let i = 0; i < d.n; i++) { const s = i * 15, c = light(M, [v[s], v[s + 1], v[s + 2]], [v[s + 3], v[s + 4], v[s + 5]]); for (let k = 0; k < 3; k++) d.C[i * 40 + 36 + k] = min(255, c[k] * v[s + 12 + k] * 127.5); if (i % 12 === 11) yield; } const g = this.g; if (g) { g.bindBuffer(g.ARRAY_BUFFER, d.vb); g.bufferSubData(g.ARRAY_BUFFER, 0, d.F); } yield; }
  }
  /** 房間這一點畫出來有多亮。跟畫面用同一份算好的光，身體塗上一樣的顏色才會真的看起來一樣 */
  lightAt(p, n) {
    if (this.job || !this.draws?.length) return null; const a = abs(n[0]) > 0.9 ? 0 : abs(n[1]) > 0.9 ? 1 : abs(n[2]) > 0.9 ? 2 : -1; if (a < 0) return null; const i1 = (a + 1) % 3, i2 = (a + 2) % 3, best = [null, null, null, null], far = [9, 9, 9, 9];
    for (const d of this.draws) { const v = d.q.v; for (let i = 0; i < d.n; i++) { const o = i * 15; if (v[o + 3 + a] * n[a] < 0.99 || abs(v[o + a] - p[a]) > 0.03) continue; const x = v[o + i1] - p[i1], y = v[o + i2] - p[i2], k = (x >= 0 ? 1 : 0) + (y >= 0 ? 2 : 0), l = abs(x) + abs(y); if (l < far[k]) { far[k] = l; best[k] = [abs(x), abs(y), [0, 1, 2].map((j) => d.C[i * 40 + 36 + j] / 127.5 / max(0.02, v[o + 12 + j]))]; } } }
    const ok = best.filter((b, k) => b && far[k] < 1.1); if (!ok.length) return null; if (ok.length < 4) { const b = ok.reduce((q, o) => (o[0] + o[1] < q[0] + q[1] ? o : q)); return b[0] + b[1] < 0.6 ? b[2] : null; }
    const w = best.map(([x, y], k) => { const X = best[k ^ 1][0], Y = best[k ^ 2][1]; return (X / (x + X || 1)) * (Y / (y + Y || 1)); }), W = w.reduce((q, x) => q + x, 0) || 1; return [0, 1, 2].map((j) => best.reduce((q, b, k) => q + b[2][j] * w[k], 0) / W);
  }
  bake(ms = 6) { if (!this.job) return true; const t = performance.now(); while (performance.now() - t < ms) if (this.job.next().done) { this.job = null; return true; } return false; }
  size(w, h, d) { const W = max(1, round(w * d)), H = max(1, round(h * d)); if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; } this.d = d; }
  /** 開始畫一格：先畫房間 */
  begin(V) {
    const g = this.g; if (!g || g.isContextLost()) return false; this.V = V; g.viewport(0, 0, this.cv.width, this.cv.height); g.clearColor(0.1, 0.08, 0.2, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    for (const q of [this.body, this.room]) { g.useProgram(q.p); g.uniformMatrix4fv(q.u.V, false, V.m); }
    for (let i = 0; i < 4; i++) g.enableVertexAttribArray(i); g.enable(g.CULL_FACE);
    for (const d of this.draws) { g.bindBuffer(g.ARRAY_BUFFER, d.vb); g.vertexAttribPointer(0, 3, g.FLOAT, false, 40, 0); g.vertexAttribPointer(1, 2, g.FLOAT, false, 40, 12); g.vertexAttribPointer(2, 4, g.FLOAT, false, 40, 20); g.vertexAttribPointer(3, 4, g.UNSIGNED_BYTE, true, 40, 36); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, d.ib); g.bindTexture(g.TEXTURE_2D, d.t); g.uniform1f(this.room.u.G, d.G); g.drawElements(g.TRIANGLES, d.c, g.UNSIGNED_SHORT, 0); }
    g.disable(g.CULL_FACE); return true;
  }
  /** 身體。px：N×N 的 RGB；ver 變了才重傳；L 是那個位置的光（一個，或左下、右下、左上、右上四個角）；a 透明度；soft 是不是正在躲 */
  slime(id, s, px, ver, L, a = 1, M = null, soft = 0) {
    const g = this.g, m = mesh(dims(s)); let b = this.bodies.get(id); if (!b) { b = { t: this.texture(new ImageData(N, N)), ver: null }; this.bodies.set(id, b); }
    if (b.ver !== ver) { b.ver = ver; const d = (this.up ??= new Uint8Array(N * N * 4)); for (let i = 0, j = 0; i < N * N; i++) { d[j++] = px[i * 3]; d[j++] = px[i * 3 + 1]; d[j++] = px[i * 3 + 2]; d[j++] = 255; } g.bindTexture(g.TEXTURE_2D, b.t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, N, N, g.RGBA, g.UNSIGNED_BYTE, d); g.generateMipmap(g.TEXTURE_2D); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); }
    if (m.gen !== this.gen) { m.gen = this.gen; m.vb = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, m.vb); g.bufferData(g.ARRAY_BUFFER, m.v, g.STATIC_DRAW); m.ib = g.createBuffer(); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, m.ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, m.ix, g.STATIC_DRAW); }
    const { p, u } = this.body; g.useProgram(p); if (a < 1 || soft) { g.enable(g.BLEND); g.enable(g.CULL_FACE); } g.disableVertexAttribArray(3); g.bindBuffer(g.ARRAY_BUFFER, m.vb); g.vertexAttribPointer(0, 3, g.FLOAT, false, 32, 0); g.vertexAttribPointer(1, 3, g.FLOAT, false, 32, 12); g.vertexAttribPointer(2, 2, g.FLOAT, false, 32, 24); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, m.ib);
    const F = s.n, S = norm([-0.35, 0.8, 0.45]); g.bindTexture(g.TEXTURE_2D, b.t); g.uniformMatrix4fv(u.M, false, M || place(s)); g.uniform3fv(u.C, L.length > 3 ? L : [...L, ...L, ...L, ...L]); g.uniform2f(u.H, dims(s).a, dims(s).b); g.uniform3fv(u.S, S); g.uniform3fv(u.F, F); g.uniform1f(u.A, a); g.uniform1f(u.B, soft); g.uniform3fv(u.Y, this.V.eye); g.drawElements(g.TRIANGLES, m.ix.length, g.UNSIGNED_SHORT, 0); g.disable(g.BLEND); g.disable(g.CULL_FACE);
  }
  /** 小圖：面向鏡頭，或貼在面上（給 r、u 兩個方向）。每張：{ t 貼圖名稱, p, w, h, c [r,g,b], a, r, u, top 不被擋住 } */
  sprites(list) {
    const g = this.g; if (!list.length) return; g.useProgram(this.spr.p); g.uniformMatrix4fv(this.spr.u.V, false, this.V.m); g.enable(g.BLEND); g.depthMask(false); g.disable(g.CULL_FACE); g.disableVertexAttribArray(3); g.bindBuffer(g.ARRAY_BUFFER, this.sb);
    let i = 0; while (i < list.length) { const t = list[i].t, top = !!list[i].top, D = []; for (; i < list.length && list[i].t === t && !!list[i].top === top; i++) { const q = list[i], r = q.r || this.V.r, u = q.u || this.V.u, c = q.c || [1, 1, 1], a = q.a ?? 1; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) D.push(q.p[0] + (r[0] * x * q.w + u[0] * y * q.h) / 2, q.p[1] + (r[1] * x * q.w + u[1] * y * q.h) / 2, q.p[2] + (r[2] * x * q.w + u[2] * y * q.h) / 2, (x + 1) / 2, (y + 1) / 2, ...c, a); }
      const T = this.tex.get(t); if (!T) continue; if (top) g.disable(g.DEPTH_TEST); g.bindTexture(g.TEXTURE_2D, T); g.bufferData(g.ARRAY_BUFFER, new Float32Array(D), g.STREAM_DRAW); g.vertexAttribPointer(0, 3, g.FLOAT, false, 36, 0); g.vertexAttribPointer(1, 2, g.FLOAT, false, 36, 12); g.vertexAttribPointer(2, 4, g.FLOAT, false, 36, 20); g.drawArrays(g.TRIANGLES, 0, D.length / 9); if (top) g.enable(g.DEPTH_TEST); }
    g.depthMask(true); g.disable(g.BLEND);
  }
  /** 小圖用的貼圖。cv 是畫布 */
  art(name, cv) { if (!this.g || this.tex.has(name)) return; this.g.pixelStorei(this.g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); this.tex.set(name, this.texture(cv, false)); this.g.pixelStorei(this.g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }
  has(name) { return this.tex.has(name); }
  close() { this.g?.getExtension('WEBGL_lose_context')?.loseContext(); this.g = null; }
}
export { MAPS };
