// 史萊姆扛水晶的礦坑：六段路的形狀、機關，和「牆離多遠」的距離場。規則、畫面、電腦成員都用這一份。
// 一段路用「路線加半寬」挖出來（way）、房間（room）、再補回來的石頭（rock）。座標單位是格，y 往下；從下面（y = h）進來、上面（y = 0）出去。
// 改了路線、水晶長度或寬度後，要重跑 node test/bots/haulgen.mjs，重算電腦走的路（haul-path.js）。
import { PATH } from './haul-path.js';

/** 每一段的泉水固定在 (in, h - 4)，水晶在那裡變形。水晶：L 兩個人相距多遠、bend 中間折起來多高（0 是直的） */
export const ZONE = [
  { n: '礦道', tip: '轉彎時一個人先停，另一個人繞過去', say: '路很彎，兩個人要說好誰先轉', w: 30, h: 22, in: 5, out: 25, L: 3, bend: 0,
    way: [[1.5, 5, 22, 5, 18, 14, 18, 16.5, 16.5, 25, 16.5, 25, 11, 5, 11, 5, 4.2, 18.5, 4.2, 20.5, 6.2, 25, 6.2, 25, 0], [1.15, 21, 16.5, 21, 19.4], [1.2, 5, 4.2, 2.4, 4.2], [1.2, 25, 11, 27.6, 11]],
    room: [[5, 18, 2.6], [15.5, 11, 2.55]], rock: [[15.5, 11, 0.6]], gate: [[9, 9, 1, 4]], gem: [[21, 19.5], [2.3, 4.2], [27.7, 11]] },
  { n: '地鼠洞', tip: '土堆在動就是地鼠要出來了，等牠縮回去再走', say: '地鼠會突然冒出來撞水晶', w: 32, h: 24, in: 7, out: 26, L: 3.8, bend: 0,
    way: [[1.55, 7, 24, 7, 20, 12, 19.5, 27, 19.5, 27, 12.5, 5, 12.5, 5, 5.5, 26, 5.5, 26, 0], [1.2, 27, 12.5, 29.4, 12.5], [1.2, 5, 12.5, 2.6, 12.5]],
    room: [[7, 20, 2.9], [11.5, 16.6, 22, 22.4], [20, 12.5, 2.6], [12, 12.5, 2.6], [3.2, 2.8, 14, 8.2]], rock: [], gem: [[29.5, 12.5], [2.5, 12.5], [12.9, 21.4]],
    mole: [[14.2, 18.4], [16.4, 21], [18.4, 18], [20.6, 20.8], [25, 19.5], [20, 12.5], [12, 12.5], [6.6, 4.3], [9, 6.8], [11.6, 4.3], [20.5, 5.5]] },
  { n: '礦車軌道', tip: '先在兩條軌道中間轉成橫的，等礦車過去再走', say: '看準空檔，整根水晶一起過軌道', w: 30, h: 31, in: 6, out: 4, L: 4.6, bend: 0,
    way: [[1.6, 6, 31, 6, 26], [1.6, 18, 10.6, 25, 10.6, 25, 4.6], [1.35, 1.6, 4.6, 28.4, 4.6], [1.6, 4, 4.6, 4, 0]],
    room: [[2.5, 9.2, 20, 28.4], [15.6, 1.9, 22, 4], [7, 1.9, 13.4, 4]], rock: [], via: [[10.5, 25.7], [11, 21.2], [11, 17.6], [13.5, 11.1], [18.8, 2.9], [10.2, 2.9]], gem: [[3.6, 10.2], [18.9, 21.2], [3.4, 17.6]],
    rail: [[2.5, 20, 23, 1], [2.5, 20, 19.4, -1], [2.5, 20, 15.8, 1], [2.5, 20, 13.6, -1], [1.4, 28.6, 4.6, 1, 1]] },
  { n: '停電的坑道', tip: '你只看得到自己這邊，把看到的告訴隊友', say: '每個人只看得到自己那一頭，要用說的', w: 32, h: 26, in: 16, out: 7, L: 4, bend: 1.1, dark: 1,
    way: [[1.65, 16, 26, 16, 22, 27, 22, 27, 14.5, 18.5, 14.5, 18.5, 8, 7, 8, 7, 0], [1.5, 16, 22, 6, 22, 6, 16.5], [1.5, 18.5, 14.5, 11, 14.5], [1.5, 18.5, 8, 27, 8]],
    room: [[16, 22, 3.2]], rock: [], gem: [[6, 16], [10.4, 14.5], [27.6, 8]] },
  { n: '地下湖', tip: '一人走一條木板，走太快會把隊友拉下水', say: '一人走一條木板，走太快隊友會掉下水', w: 31, h: 28, in: 6, out: 6, L: 4.2, bend: 0,
    way: [[1.6, 6, 28, 6, 23], [1.6, 6, 6, 6, 0]], room: [[2.4, 3, 28.6, 25.2]], rock: [[12, 12.5, 1.5], [16.6, 15.2, 1.1], [9, 14.6, 0.8]], gem: [[15.5, 20.6], [24.9, 12.2], [16.2, 10.5]],
    lake: [2, 3, 29, 25.2], land: [[2.4, 18.3, 9, 25.2], [22, 18.3, 28.6, 25.2], [22, 3, 28.6, 8.8], [2.4, 3, 9.8, 8]],
    plank: [[0.62, 9, 19.2, 12, 19.2, 14, 20.6, 17, 20.6, 19, 19.2, 22, 19.2], [0.62, 9, 23.2, 12.4, 23.2, 14, 23.9, 17, 23.9, 18.6, 23.1, 22, 23.1], [0.62, 22.7, 18.4, 22.7, 15.5, 21.5, 13.6, 21.5, 11, 22.7, 9.4, 22.7, 8.6], [0.62, 26.7, 18.4, 26.7, 15, 24.9, 13, 24.9, 11.5, 26.7, 9.6, 26.7, 8.6], [0.68, 22, 6.2, 18.4, 6.2, 18.4, 10.5, 14, 10.5, 14, 5.6, 9.6, 5.6]] },
  { n: '洞要塌了', tip: '石頭從後面追上來了，快跑！', say: '石頭從後面追上來，快往洞口跑', w: 30, h: 35, in: 7, out: 15, L: 5.2, bend: 0, chase: 1,
    way: [[1.85, 7, 35, 7, 31, 20, 29.5, 24, 25.5, 20, 22, 9, 21, 6, 17, 10, 13.5, 21, 12.5, 24, 8.5, 20, 5, 15, 4, 15, 0], [1.2, 24, 25.5, 27.4, 25.5], [1.2, 6, 17, 2.8, 17]],
    room: [[7, 31, 3.5]], rock: [], gate: [[14, 19, 1, 5], [15.2, 10.4, 1, 5]], gem: [[27.5, 25.5], [2.7, 17], [26.2, 8.4]],
    drop: [[13, 30.9], [18.4, 29.1], [22.6, 27.4], [22.4, 23.6], [17.4, 21.1], [10.4, 21.8], [7, 18.6], [8.2, 14.6], [13, 12.6], [19, 13.4], [22.9, 10.4], [21.4, 6.6]] },
];
/** 這場走哪幾段。via（礦車軌道）：電腦一定會停的安全位置，水晶要轉成橫的 */
export const PLAN = { 1: [0, 1, 2, 5], 2: [0, 1, 2, 3, 4, 5] };
/** 難度：dmg 撞到掉多少、gap 礦車和地鼠多久一次、lamp 停電照多遠、run 落石追多快（格／秒）、sync 一起按可以差多久 */
export const LEVEL = { 1: { dmg: 0.6, gap: 1.3, lamp: 4.2, run: 0.95, sync: 800 }, 2: { dmg: 1, gap: 1, lamp: 3.3, run: 1.25, sync: 600 }, 3: { dmg: 1.25, gap: 0.88, lamp: 2.6, run: 1.6, sync: 450 } };
export const N = 5, R = 0.42, TOP = 12, SPRING = 4; // 一格切幾份、身體半徑、洞口外面留幾格、泉水離每一段底部幾格

const segD = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, u = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(px - ax - dx * u, py - ay - dy * u); };
/** 這一點在不在路線裡（zone 座標） */
const inWay = (ws, x, y) => { for (const p of ws) for (let i = 1; i + 3 < p.length; i += 2) if (segD(x, y, p[i], p[i + 1], p[i + 2], p[i + 3]) < p[0]) return true; return false; };
const inRoom = (rs, x, y) => rs.some((r) => (r.length === 3 ? Math.hypot(x - r[0], y - r[1]) < r[2] : x > r[0] && x < r[2] && y > r[1] && y < r[3]));
/** 每一格離最近的 0 多遠（平方），Felzenszwalb 的做法，先橫再直 */
function edt(src, w, h) {
  const INF = 1e9, out = new Float32Array(w * h), n = Math.max(w, h), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const line = (m, get, put) => { for (let i = 0; i < m; i++) f[i] = get(i); let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < m; q++) { let s; do { s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < m; q++) { while (z[k + 1] < q) k++; put(q, (q - v[k]) ** 2 + f[v[k]]); } };
  for (let y = 0; y < h; y++) line(w, (i) => (src[y * w + i] ? 1e7 : 0), (i, d) => { out[y * w + i] = d; });
  const col = new Float32Array(h); for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) col[y] = out[y * w + x]; line(h, (i) => col[i], (i, d) => { out[i * w + x] = d; }); }
  return out;
}
function soften(a, w, h, r, times) { const b = new Float32Array(a.length); for (let t = 0; t < times; t++) { for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x < w; x++) { s += x + r < w ? a[y * w + Math.max(0, x + r)] : 0; if (x - r - 1 >= 0) s -= a[y * w + x - r - 1]; if (x >= 0) b[y * w + x] = s / (2 * r + 1); } } for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h; y++) { s += y + r < h ? b[Math.max(0, y + r) * w + x] : 0; if (y - r - 1 >= 0) s -= b[(y - r - 1) * w + x]; if (y >= 0) a[y * w + x] = s / (2 * r + 1); } } } return a; }
/** 慢慢起伏的雜訊（-1 到 1），讓牆邊不要太直 */
const lump = (x, y) => (Math.sin(x * 1.7 + Math.sin(y * 0.9) * 1.6) + Math.sin(y * 2.1 + Math.sin(x * 1.3) * 1.4) + Math.sin((x + y) * 3.4) * 0.5) / 2.5;
/** 有號距離：裡面是正的，單位是格 */
function signed(mask, w, h, blur, rough = 0) {
  const m = soften(Float32Array.from(mask), w, h, blur, 2), n = w * h, on = new Uint8Array(n), off = new Uint8Array(n), d = new Float32Array(n); for (let i = 0; i < n; i++) { const v = m[i]; on[i] = v > 0.5 + (rough && v > 0.02 && v < 0.98 ? rough * lump((i % w) / N, Math.floor(i / w) / N) : 0) ? 1 : 0; off[i] = 1 - on[i]; } const a = edt(on, w, h), b = edt(off, w, h);
  for (let i = 0; i < d.length; i++) d[i] = (on[i] ? Math.sqrt(a[i]) - 0.5 : 0.5 - Math.sqrt(b[i])) / N; return soften(d, w, h, 1, 1);
}

const made = new Map();
/** 把幾段路接成一張地圖。z：每一段在整張圖的位置；牆 wall、水邊 dry 都是距離場 */
export function build(ids, lead = 0, tail = false) {
  const key = ids.join() + '/' + lead + tail; if (made.has(key)) return made.get(key);
  const off = [0]; ids.slice(1).forEach((id, k) => off.push(off[k] + ZONE[ids[k]].out - ZONE[id].in)); const x0 = -Math.min(...off) + 1, H = ids.reduce((s, id) => s + ZONE[id].h, 0) + TOP + lead, W = Math.ceil(Math.max(...ids.map((id, k) => off[k] + x0 + ZONE[id].w)) + 1); let y = H - lead;
  const z = ids.map((id, k) => { const Z = ZONE[id]; y -= Z.h; return { ...Z, id, k, x: off[k] + x0, y, shape: { L: Z.L, bend: Z.bend }, way: Z.way, rail: (Z.rail || []).map(([a, b, yy, d, long], i) => ({ a: a + off[k] + x0, b: b + off[k] + x0, y: yy + y, d, long: long || 0, i })), mole: (Z.mole || []).map(([a, b], i) => ({ x: a + off[k] + x0, y: b + y, i })), drop: (Z.drop || []).map(([a, b], i) => ({ x: a + off[k] + x0, y: b + y, i })) }; });
  const w = W * N, h = H * N, free = new Uint8Array(w * h), dry = new Uint8Array(w * h).fill(1), last = z.at(-1);
  for (const q of z) for (let j = (q.y - 1) * N; j < (q.y + q.h + 1) * N; j++) for (let i = (q.x - 1) * N; i < (q.x + q.w + 1) * N; i++) {
    if (j < 0 || j >= h || i < 0 || i >= w) continue; const px = (i + 0.5) / N - q.x, py = (j + 0.5) / N - q.y; if (py < 0 || py > q.h - (q.k || lead ? 0 : 0.8)) continue;
    if ((inWay(q.way, px, py) || inRoom(q.room, px, py)) && !inRoom(q.rock, px, py)) free[j * w + i] = 1;
    if (q.lake && px > q.lake[0] && px < q.lake[2] && py > q.lake[1] && py < q.lake[3] && !inRoom(q.land, px, py) && !inWay(q.plank, px, py)) dry[j * w + i] = 0;
  }
  const mouth = last.x + last.out, first = z[0].x + z[0].in; // 洞口外面是一片草地；算路的時候（tail）上面改接下一段的泉水，下面也接一小段路
  for (let j = 0; j < TOP * N; j++) for (let i = 0; i < w; i++) { const px = (i + 0.5) / N, py = (j + 0.5) / N, d = Math.abs(px - mouth); if (tail) { if (d < 1.5 && py > TOP - SPRING || Math.hypot(d, py - TOP + SPRING) < 3.1) free[j * w + i] = 1; continue; } if (d < 1.7 + Math.max(0, TOP - 1 - py) * 1.6 && py > 1.2 && d < 11) free[j * w + i] = 1; }
  for (let j = (H - lead) * N; j < h; j++) for (let i = 0; i < w; i++) if (Math.abs((i + 0.5) / N - first) < 1.5) free[j * w + i] = 1;
  const M = { key, W, H, w, h, z, mouth, wall: signed(free, w, h, 2, 0.3), dry: null, gates: [], gems: [] }, lake = z.find((q) => q.lake);
  if (lake) { const A = (lake.y - 2) * N * w, B = (lake.y + lake.h + 2) * N * w; M.dry = new Float32Array(w * h).fill(9); M.dry.set(signed(dry.subarray(A, B), w, (B - A) / w, 1), A); } // 水只在湖那一段，其他地方不用算
  for (const q of z) { for (const g of q.gate || []) M.gates.push({ i: M.gates.length, z: q.k, x: g[0] + q.x, y: g[1] + q.y, w: g[2], h: g[3] }); for (const g of q.gem || []) M.gems.push({ i: M.gems.length, z: q.k, x: g[0] + q.x, y: g[1] + q.y }); }
  // 電腦走的路：每一段兩個方向各一條（誰走前面），一筆是 [甲 x, 甲 y, 乙 x, 乙 y]
  for (const q of z) { q.path = [0, 1].map((o) => (PATH[q.id]?.[o] || []).map((p) => [p[0] + q.x, p[1] + q.y, p[2] + q.x, p[3] + q.y])); q.mid = q.path[0].map((p) => [(p[0] + p[2]) / 2, (p[1] + p[3]) / 2]); q.run = [0]; q.mid.forEach((p, i) => i && q.run.push(q.run[i - 1] + Math.hypot(p[0] - q.mid[i - 1][0], p[1] - q.mid[i - 1][1]))); q.len = q.run.at(-1) || 1; }
  made.set(key, M); return M;
}
/** 距離場取樣：回傳距離，G 放往空地的方向。f 是 M.wall（牆）或 M.dry（水邊） */
export function field(M, f, x, y, G) {
  const u = Math.max(0, Math.min(M.w - 2, x * N - 0.5)), v = Math.max(0, Math.min(M.h - 2, y * N - 0.5)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * M.w + i, p = f[k], q = f[k + 1], r = f[k + M.w], s = f[k + M.w + 1];
  if (G) { const gx = (q - p) * (1 - b) + (s - r) * b, gy = (r - p) * (1 - a) + (s - q) * a, l = Math.hypot(gx, gy) || 1; G[0] = gx / l; G[1] = gy / l; } return (p * (1 - a) + q * a) * (1 - b) + (r * (1 - a) + s * a) * b;
}
/** 走到第幾段 */
export const zoneAt = (M, y) => { let k = 0; while (k + 1 < M.z.length && y < M.z[k + 1].y + M.z[k + 1].h) k++; return k; };
/** 這一段走了多少（0 到 1），從 hint 附近找最近的點 */
export function along(q, x, y, hint = -1) { let b = 0, bd = 1e9; const A = hint < 0 ? 0 : Math.max(0, hint - 25), B = hint < 0 ? q.mid.length : Math.min(q.mid.length, hint + 26); for (let i = A; i < B; i++) { const d = Math.hypot(q.mid[i][0] - x, q.mid[i][1] - y); if (d < bd) { bd = d; b = i; } } return { i: b, d: bd, s: q.run[b] || 0, k: (q.run[b] || 0) / q.len }; }

// ---------- 機關：全部照時間算，每支手機看到的都一樣 ----------
const mod = (a, b) => ((a % b) + b) % b;
/** 地鼠：up 冒出來多少（0 到 1）、warn 土在動 */
export function mole(m, t, lv) { const T = (3300 + (m.i % 3) * 350) * LEVEL[lv].gap, p = mod(t + m.i * 1270, T), a = T - 1900; return p < a ? { up: 0, warn: 0 } : p < a + 750 ? { up: 0, warn: (p - a) / 750 } : { up: Math.min(1, (p - a - 750) / 110, (T - p) / 150), warn: 1 }; }
/** 礦車：現在的 x（沒有車是 null）、還要多久才到（毫秒） */
export const CART = { v: 8.2, half: 1.25, wide: 0.82 };
export function cart(r, t, lv) { const T = (r.long ? 8600 : 5200 + (r.i % 2) * 700) * LEVEL[lv].gap, run = ((r.b - r.a + 5) / CART.v) * 1000, p = mod(t + r.i * 1830, T); return p < run ? { x: r.d > 0 ? r.a - 2.5 + (p / 1000) * CART.v : r.b + 2.5 - (p / 1000) * CART.v, next: 0 } : { x: null, next: T - p }; }
/** 掉下來的石頭：warn 影子、hit 正在砸 */
export function drop(o, t, lv) { const T = (4300 + (o.i % 4) * 500) * LEVEL[lv].gap, p = mod(t + o.i * 1990, T); return p < 1150 ? { warn: p / 1150, hit: 0, age: 0 } : p < 1400 ? { warn: 0, hit: 1, age: p - 1150 } : { warn: 0, hit: 0, age: p - 1150 }; }
/** 落石追到哪裡（沿路的距離）。at：什麼時候開始追，被追上會往後退一段 */
export const front = (t, now, lv) => -7 + Math.max(0, now - t.zt - 5000) / 1000 * LEVEL[lv].run - (t.back || 0);
