// 史萊姆傳炸彈的場地和走路。房主、每支手機、電腦成員、測試都用這一份，算出來才會一樣。
// 單位是「格」：場地寬 W、深 H。自己的史萊姆由自己的手機用 step() 算，再把 pack() 的結果用即時通道送出去。
const { hypot, abs, min, max, cos, sin, PI, atan2, sqrt } = Math, cl = (v, a, b) => max(a, min(b, v));
export const W = 14, H = 6.6, R = 0.4, RANGE = 6.4, SPEED = 4.5, DASH = 2300, DASHT = 240, DODGE = 340, SKYV = 4.6, SKYT = 4800, TOP = R + 0.35, EDGE = 2.5;
/** 五層樓。f：家具 [種類, 中心 x, 中心 y, 寬, 深, 高不高（高的擋炸彈）]；belt：跑步機 [左, 上, 寬, 深, 速度]；spin：轉盤 [x, y, 半徑, 轉速] */
export const FLOORS = [
  { k: 'roof', n: '頂樓曬衣場', d: '躲在床單後面，就丟不到你', fl: '頂樓', fuse: 14.5, f: [['sheet', 4.1, 2.5, 2.7, 0.34, 1], ['sheet', 9.9, 4.2, 2.7, 0.34, 1], ['tank', 1.5, 1.1, 1.5, 1, 1], ['plant', 7, 5.9, 0.9, 0.6, 0], ['plant', 7.1, 1, 0.9, 0.6, 0], ['ac', 12.5, 1.1, 1.5, 0.9, 1], ['plant', 2.2, 5.3, 0.9, 0.6, 0]] },
  { k: 'gym', n: '健身房', d: '跑步機會把你送走。金色炸彈要用搶的', fl: '4 樓', fuse: 13.5, belt: [[2.4, 1.3, 3.8, 1.2, 2.7], [7.8, 4.2, 3.8, 1.2, -2.7]], f: [['bag', 7, 2.9, 0.85, 0.7, 1], ['rack', 12, 1.3, 2, 0.8, 1], ['rack', 2, 5.2, 2, 0.8, 1], ['ball', 11.9, 3.6, 0.9, 0.7, 0], ['ball', 5.6, 4.4, 0.9, 0.7, 0]] },
  { k: 'disco', n: '舞廳', d: '舞台會轉，而且多一顆炸彈', fl: '3 樓', fuse: 13.5, spin: [7, 3.35, 2.25, 0.95], f: [['amp', 7, 3.35, 1.1, 0.8, 1], ['amp', 2.5, 1.5, 1.2, 0.8, 1], ['amp', 11.5, 1.5, 1.2, 0.8, 1], ['table', 2.6, 5.1, 1.1, 0.8, 0], ['table', 11.4, 5.1, 1.1, 0.8, 0]] },
  { k: 'ice', n: '冷凍倉庫', d: '地板很滑。紫色炸彈越傳越胖', fl: '2 樓', fuse: 13.5, ice: 1, f: [['cube', 4.2, 2.1, 1.5, 0.9, 1], ['cube', 9.8, 4.6, 1.5, 0.9, 1], ['fish', 7, 3.3, 1.4, 0.8, 0], ['cube', 12.2, 1.6, 1.3, 0.9, 1], ['fish', 1.9, 5, 1.4, 0.8, 0]] },
  { k: 'park', n: '地下停車場', d: '停電了。每人兩條命，爆兩次就出局', fl: '地下室', fuse: 10.5, dark: 1, last: 1, f: [['car', 3.5, 1.8, 2.5, 1.15, 1], ['van', 10.5, 4.7, 2.5, 1.15, 1], ['post', 7, 3.3, 0.9, 0.7, 1], ['cone', 11.9, 1.8, 0.6, 0.45, 0], ['cone', 2.3, 5, 0.6, 0.45, 0], ['cone', 7.1, 5.6, 0.6, 0.45, 0]] },
];
export const plan = (opt) => (opt.len === 1 ? [0, 2, 4] : [0, 1, 2, 3, 4]);
/** 這一層的家具，一半的機會左右相反 */
const made = new Map();
export function furn(seed, z) { const m = (seed >> (z + 3)) & 1, k = z * 2 + m; let a = made.get(k); if (!a) made.set(k, (a = FLOORS[z].f.map(([t, x, y, w, d, tall], i) => ({ i, k: t, x: m ? W - x : x, y, w, d, tall })))); return a; }
/** 跑步機也跟著左右相反 */
export function belts(seed, z) { const b = FLOORS[z].belt; if (!b) return []; return (seed >> (z + 3)) & 1 ? b.map(([x, y, w, d, v]) => [W - x - w, y, w, d, -v]) : b; }
/** 炸彈爆的範圍。胖炸彈每傳一次大一圈 */
export const radius = (b) => (b.k === 'f' ? 1.5 + 0.3 * min(7, b.z || 0) : 1.75);
export const solid = (E) => E.furn.filter((f) => !E.brk.includes(f.i));
const near = (f, x, y) => [cl(x, f.x - f.w / 2, f.x + f.w / 2), cl(y, f.y - f.d / 2, f.y + f.d / 2)];
export const gapTo = (f, x, y) => { const [a, b] = near(f, x, y); return hypot(x - a, y - b); };
/** 兩點之間有沒有高的東西擋著 */
export function blocked(E, x0, y0, x1, y1) {
  for (const f of E.furn) { if (!f.tall || E.brk.includes(f.i)) continue; const l = f.x - f.w / 2, r = f.x + f.w / 2, t = f.y - f.d / 2, b = f.y + f.d / 2, dx = x1 - x0, dy = y1 - y0; let a = 0, c = 1;
    for (const [p, q] of [[-dx, x0 - l], [dx, r - x0], [-dy, y0 - t], [dy, b - y0]]) { if (abs(p) < 1e-6) { if (q < 0) { a = 2; break; } continue; } const u = q / p; if (p < 0) a = max(a, u); else c = min(c, u); } if (a <= c) return f; } return null;
}
export const inHole = (holes, x, y, pad = 0) => holes.find((h) => hypot((x - h[0]), (y - h[1]) * 1.15) < h[2] + pad);
/** 這個位置站得住嗎：不在洞裡、不在家具裡 */
export const clear = (E, x, y, pad = 0.15) => x > R && x < W - R && y > TOP && y < H - R + 0.1 && !inHole(E.holes, x, y, 0.35 + pad) && !E.furn.some((f) => !E.brk.includes(f.i) && gapTo(f, x, y) < R + pad);
/** 掉到下一層的路上，空中的錢：[x, 幾毫秒後從下面冒出來, 多少錢] */
export function skyCoins(seed, i, n) { let s = (seed ^ (i * 7919 + 13)) >>> 0; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296), out = [], m = min(40, 9 + n * 3); let x = 7; for (let k = 0; k < m; k++) { x = cl(x + (r() - 0.5) * 7, EDGE, W - EDGE); out.push([+x.toFixed(2), Math.round(250 + (k / m) * 3000 + r() * 160), r() < 0.14 ? 30 : 10]); } return out; }
export const skyY = (c, t) => H + 1 - (SKYV * (t - c[1])) / 1000;

export const spawn = (x, y) => ({ x, y, vx: 0, vy: 0, f: PI / 2, cd: 0, du: 0, dg: 0, da: 0, kx: 0, ky: 0, kt: 0, stun: 0, air: null, hole: 0, ev: [] });
/** 走一步。i：{x, y, dash}；E：{z 第幾層, furn, brk, holes, belt, sky 正在往下掉, ghost 出局的小幽靈, mul 速度倍數} */
export function step(b, i, E, t, dt) {
  const fl = FLOORS[E.z]; if (b.air) { const a = b.air, u = cl((t - a.t0) / (a.t1 - a.t0), 0, 1); b.x = a.x0 + (a.x1 - a.x0) * u; b.y = a.y0 + (a.y1 - a.y0) * u; b.vx = b.vy = 0; if (u >= 1) { b.air = null; b.ev.push(['land']); } return; } if (b.hole) return;
  let ix = i.x || 0, iy = i.y || 0; const m = hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; } if (m < 0.14) ix = iy = 0; else b.f = atan2(iy, ix);
  if (i.dash && t >= b.cd && !E.ghost && t > b.stun) { b.cd = t + DASH; b.du = t + DASHT; b.dg = t + DODGE; b.da = b.f; b.ev.push(['dash']); }
  const top = (E.sky ? 6 : SPEED) * (E.ghost ? 1.15 : 1) * (E.mul ?? 1) * (t < b.stun ? 0.35 : 1), k = E.sky ? 5 : E.ghost ? 7 : fl.ice ? (m > 0.14 ? 2.3 : 1.1) : 16, q = 1 - Math.exp(-k * dt);
  if (t < b.du) { const v = 11.2; b.vx = cos(b.da) * v; b.vy = sin(b.da) * v; } else { if (b.was) { const s = fl.ice ? 0.62 : 0.4; b.vx *= s; b.vy *= s; } b.vx += (ix * top - b.vx) * q; b.vy += (iy * top * 0.92 - b.vy) * q; } b.was = t < b.du;
  let vx = b.vx, vy = b.vy; if (b.kt > t) { const s = (b.kt - t) / 300; vx += b.kx * s; vy += b.ky * s; }
  if (!E.sky && !E.ghost) { for (const c of E.belt) if (b.x > c[0] && b.x < c[0] + c[2] && b.y > c[1] && b.y < c[1] + c[3]) vx += c[4]; if (fl.spin) { const [x, y, r, w] = fl.spin, dx = b.x - x, dy = (b.y - y) / 0.9; if (hypot(dx, dy) < r) { vx -= dy * w; vy += dx * w * 0.9; } } }
  b.x = E.sky ? cl(b.x + vx * dt, EDGE, W - EDGE) : cl(b.x + vx * dt, R, W - R); b.y = cl(b.y + vy * dt, TOP, H - R + 0.15); if (E.sky || E.ghost) return;
  for (const f of E.furn) { if (E.brk.includes(f.i)) continue; const [a, c] = near(f, b.x, b.y), dx = b.x - a, dy = b.y - c, d = hypot(dx, dy); if (d >= R) continue; if (d > 1e-4) { b.x = a + (dx / d) * R; b.y = c + (dy / d) * R; } else { const l = b.x - (f.x - f.w / 2), r = f.x + f.w / 2 - b.x, u = b.y - (f.y - f.d / 2), w = f.y + f.d / 2 - b.y, s = min(l, r, u, w); if (s === l) b.x -= l + R; else if (s === r) b.x += r + R; else if (s === u) b.y -= u + R; else b.y += w + R; } if (t < b.du) { b.du = 0; b.ev.push(['bonk']); } }
  const o = t >= b.du && t > (b.safe || 0) && inHole(E.holes, b.x, b.y, -0.12); if (o) { b.hole = t; b.hx = o[0]; b.hy = o[1]; b.vx = b.vy = 0; b.ev.push(['hole']); }
}
/** 衝的時候有沒有撞到人。os：[{id, x, y}]，回傳撞到的那個。同一次衝只算一個人一次 */
export function ram(b, os, t) { if (t >= b.du + 60 || b.air || b.hole || !b.cd) return null; if (b.rk !== b.cd) { b.rk = b.cd; b.rs = new Set(); } for (const o of os) if (!b.rs.has(o.id) && hypot(o.x - b.x, (o.y - b.y) * 1.1) < 0.98) { b.rs.add(o.id); b.du = min(b.du, t + 40); return o; } return null; }
/** 被撞：往那個方向滑出去 */
export const shove = (b, ang, t, p = 1) => { b.kx = cos(ang) * 9 * p; b.ky = sin(ang) * 9 * p; b.kt = t + 300; b.du = 0; };
/** 跟別人太近就讓開一點，才不會疊在一起 */
export function part(b, os, dt) { if (b.air || b.hole || b.was) return; for (const o of os) { const dx = b.x - o.x, dy = b.y - o.y, d = hypot(dx, dy); if (d < 0.66 && d > 1e-3) { const p = (0.66 - d) * min(1, dt * 9); b.x = cl(b.x + (dx / d) * p, R, W - R); b.y = cl(b.y + (dy / d) * p, TOP, H - R + 0.15); } } }
/** 面向誰就丟給誰：先看搖桿方向，那邊沒有人就找最近的。回傳 {id, x, y, d} 或 null */
export function target(b, os, E, { dir = b.f, old = null, strict = false } = {}) {
  let best = null, bs = 1e9; for (const o of os) { const dx = o.x - b.x, dy = o.y - b.y, d = hypot(dx, dy); if (d > RANGE || blocked(E, b.x, b.y, o.x, o.y)) continue; let a = abs(atan2(dy, dx) - dir) % (2 * PI); if (a > PI) a = 2 * PI - a; const on = a < 0.95; if (strict && !on) continue; const s = (on ? a * 2.2 : 6 + a * 0.4) + d * 0.22 - (o.id === old ? 0.35 : 0); if (s < bs) { bs = s; best = { ...o, d, on }; } } return best;
}
const A = ['idle', 'walk', 'dash', 'air', 'hole', 'dizzy', 'swing'];
export const actOf = (n) => A[n] || 'idle';
export const pack = (b, t) => [+b.x.toFixed(2), +b.y.toFixed(2), +b.f.toFixed(2), b.hole ? 4 : b.air ? 3 : t < b.du ? 2 : t < (b.sw || 0) ? 6 : t < b.stun ? 5 : hypot(b.vx, b.vy) > 0.7 ? 1 : 0];
/** 炸彈飛多久：越遠越久，連續打回去越來越快 */
export const flight = (d, rl = 0) => Math.round((400 + d * 62) * max(0.56, 0.87 ** rl));
/** 打回去的時機：炸彈到之前幾毫秒內按都算 */
export const BAT = [260, 200, 150];
