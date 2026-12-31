// 史萊姆拉大網：河道、魚群和網子的幾何。規則、手機畫面和電腦成員共用這一份。
// 魚的位置是「種子＋時間」算出來的，每支手機自己算，不用傳，所以不管網路快慢，大家看到的魚都在同一個地方。
export const H = 9, X0 = 23.5; // 河寬 9 單位；魚從 X0 游進來，往左游

/** n 名稱、$ 價錢、r 判定半徑、bad 別撈 */
export const FISH = {
  sp: { n: '溪哥', $: 1, r: 0.4 }, mk: { n: '虱目魚', $: 2, r: 0.55 }, gl: { n: '夜光魚', $: 3, r: 0.45 }, sq: { n: '小卷', $: 4, r: 0.5 }, tn: { n: '鮪魚', $: 8, r: 0.95 }, gd: { n: '黃金魚', $: 6, r: 0.5, hop: 1 },
  ch: { n: '寶箱', $: 0, r: 0.6 }, pf: { n: '河豚', $: 0, r: 0.6, bad: 1 }, lg: { n: '漂流木', $: 0, r: 0.9, bad: 1 }, jl: { n: '水母', $: 0, r: 0.6, bad: 1 },
};

/** 每一段河。s 秒數、v 流速、gap 兩群魚隔幾秒（開頭、結尾）、mix 魚種比重、haz 每隔幾秒來一個麻煩、tip 進場時的一句話 */
export const LEGS = {
  creek: { n: '山溪', tip: '一起喊「一二，拉！」，同時按', s: 48, v: 2.5, gap: [2.3, 1.5], size: [4, 8], mix: { sp: 1 }, gold: 6.5 },
  market: { n: '夜市旁的河', tip: '別撈到河豚，會刺破網子', card: '魚值錢、寶箱多，但有河豚', s: 58, v: 2.6, gap: [1.9, 1.4], size: [4, 9], mix: { sp: 1, mk: 2 }, gold: 8, haz: { pf: 2.7 }, chest: 13 },
  rapids: { n: '急流', tip: '水流很快，漂流木會勾破網子', card: '魚很多但游很快，還有漂流木', s: 56, v: 3.7, gap: [1.35, 0.95], size: [5, 10], mix: { sp: 3, mk: 2 }, gold: 5, haz: { lg: 3.6 }, chest: 20 },
  fog: { n: '起霧的水庫', tip: '只看得到自己附近，看到魚就喊大家！', s: 60, v: 2.2, gap: [2, 1.5], size: [4, 8], mix: { mk: 2, gl: 2 }, gold: 9, haz: { pf: 4.5 }, chest: 18, fog: 1 },
  mangrove: { n: '紅樹林', tip: '小卷很值錢但會噴墨，水母會電人', card: '小卷很值錢，但水母會電人', s: 58, v: 2.6, gap: [1.8, 1.2], size: [4, 8], mix: { mk: 2, sq: 2 }, gold: 8, haz: { jl: 3.6 }, chest: 15 },
  storm: { n: '風浪很大的出海口', tip: '浪會把網子推走，看到鯊魚快閃開', card: '大魚多，但浪很大，還有鯊魚', s: 58, v: 2.9, gap: [1.8, 1.2], size: [4, 8], mix: { mk: 3, tn: 0.5 }, gold: 7, haz: { pf: 6 }, chest: 15, sway: 1, shark: [12, 25, 37, 48] },
  sea: { n: '外海，好多魚！', tip: '這裡很安全，能撈多少就撈多少！', s: 30, v: 3.4, gap: [0.95, 0.7], size: [6, 11], mix: { mk: 2, sq: 1, tn: 0.5 }, gold: 2.8, rush: 1 },
  king: { n: '大魚王來了！', tip: '用網子圍住牠，再一起拉！', s: 95, v: 2 },
};
export const ROUTE = [['creek'], ['market', 'rapids'], ['fog'], ['mangrove', 'storm'], ['sea'], ['king']];

export function rng(seed) { let a = seed >>> 0; const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.r = (a, b) => a + f() * (b - a); f.pick = (x) => x[Math.floor(f() * x.length)]; return f; }
const weigh = (R, o) => { let x = R() * Object.values(o).reduce((a, b) => a + b, 0); for (const [k, w] of Object.entries(o)) if ((x -= w) < 0) return k; return Object.keys(o)[0]; };

// 隊形：第 i 條（共 n 條）相對於領頭魚的位置
const FORM = [
  (i, n) => [i * 0.95, 0], // 一列
  (i) => [Math.ceil(i / 2) * 0.85, (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.62], // 人字
  (i, n) => [(i % 3) * 0.95 + (Math.floor(i / 3) % 2) * 0.4, (Math.floor(i / 3) - (Math.ceil(n / 3) - 1) / 2) * 0.85], // 一團
  (i, n) => [Math.sin((i / n) * 6.283) * 1.25 + 1.2, Math.cos((i / n) * 6.283) * 1.25], // 一圈
  (i, n) => [Math.abs(i - (n - 1) / 2) * 0.35, (i - (n - 1) / 2) * 0.72], // 一排橫的
];
function school(R, out, t, leg, k, n, id) {
  const f = R.pick(FORM), v = leg.v, big = k === 'tn', m = big ? Math.max(1, Math.round(n / 4)) : n, pts = Array.from({ length: m }, (_, i) => f(i, m).map((q) => q * (big ? 2 : 1))), hi = Math.max(...pts.map((p) => Math.abs(p[1]))), y = R.r(0.9 + Math.min(hi, 3.4), H - 0.9 - Math.min(hi, 3.4)), p = R.r(0, 6), a = R.r(0.05, 0.3), d = R() < 0.35 ? R.r(-0.2, 0.2) : 0;
  for (const [dx, dy] of pts) out.push({ id: id(), k, t: t + dx / v, y: y + dy, v, a, p, d });
}
const cache = new Map();
/** 這一段河的所有魚，照出現時間排。bait：吃到魚餌寶箱的時間（秒），每次多來一大群 */
export function shoal(seed, name, bait = []) {
  const key = seed + name + bait.join(); if (cache.has(key)) return cache.get(key); if (cache.size > 12) cache.clear();
  const leg = LEGS[name], R = rng(seed * 31 + name.length * 977 + name.charCodeAt(0)), out = []; let n = 0; const id = () => n++; const cross = X0 / leg.v, end = leg.s - cross * 0.62, from = 3 - cross * 0.55;
  if (leg.gap) {
    for (let t = from, c = 0; t < end; c++) { const k = Math.max(0, Math.min(1, (t - from) / (end - from))); school(R, out, t, leg, weigh(R, leg.mix), Math.round(R.r(leg.size[0], leg.size[0] + (leg.size[1] - leg.size[0]) * (0.35 + k * 0.65))), id); t += leg.gap[0] + (leg.gap[1] - leg.gap[0]) * k + R.r(-0.25, 0.25); }
    const one = (k, every, o = {}) => { for (let t = from + every * R.r(0.5, 0.9); t < end; t += every * R.r(0.75, 1.25)) out.push({ id: id(), k, t, y: R.r(1.4, H - 1.4), v: leg.v, a: 0.2, p: R.r(0, 6), d: 0, ...o }); };
    if (leg.gold) one('gd', leg.gold, { v: leg.v * 1.3, a: 0.45 }); for (const [k, e] of Object.entries(leg.haz || {})) one(k, e, k === 'lg' ? { a: 0, v: leg.v * 0.9 } : { v: leg.v * 0.85 }); if (leg.chest) one('ch', leg.chest, { a: 0.1, v: leg.v * 0.9 });
  }
  bait.forEach((t, b) => { const Q = rng(seed + t * 1000 + b); let q = 10000 + b * 200; for (let j = 0; j < 4; j++) school(Q, out, t + 0.2 + j * 0.8, { v: leg.v }, weigh(Q, leg.mix), 9, () => q++); });
  out.sort((a, b) => a.t - b.t); cache.set(key, out); return out;
}
const HOP = 1.7;
/** 魚在這一段第 t 秒的位置 [x, y, 離水面多高]。還沒出現是 null */
export function at(f, t) {
  const u = t - f.t; if (u < 0) return null; const x = X0 - f.v * u, y = f.y + f.d * u + f.a * Math.sin(f.p + u * 2.1); if (!FISH[f.k].hop) return [x, y, 0];
  const c = ((u + f.p) % HOP) / HOP, k = (c - 0.62) / 0.38; return [x, y, k > 0 ? 4 * k * (1 - k) : 0];
}
export const AIR = 0.3; // 跳得比這個高就撈不到

/** 每個網角的位置：偶數在上面的竹筏，奇數在下面。人不夠四個就用木樁補滿 */
const made = new Map();
export function layout(n) {
  const m = Math.max(4, n); if (made.has(m)) return made.get(m);
  const top = Math.ceil(m / 2), o = Array.from({ length: m }, (_, i) => { const up = i % 2 === 0, k = up ? top : m - top, j = i >> 1, w = 9.2 / k, cx = 3.8 + (j + 0.5) * w, side = k > 1 ? (j / (k - 1)) * 2 - 1 : 0; return { up, cx, hw: (w / 2) * 0.94, x: cx + side * w * 0.18, y: up ? 2.1 : 6.9, y0: up ? 0.7 : 4.75, y1: up ? 4.25 : 8.3 }; }); made.set(m, o); return o;
}
export const clampTip = (s, x, y) => [Math.max(s.cx - s.hw, Math.min(s.cx + s.hw, x)), Math.max(s.y0, Math.min(s.y1, y))];
/** 圍成網子的順序：上面由左到右，下面由右到左。skip：暫時沒有這一角 */
export function ring(slots, tips, skip = () => false) { const v = slots.map((s, i) => [i, ...tips[i]]).filter(([i]) => !skip(i)); return [...v.filter(([i]) => slots[i].up).sort((a, b) => a[1] - b[1]), ...v.filter(([i]) => !slots[i].up).sort((a, b) => b[1] - a[1])]; }
export function inside(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [, xi, yi] = poly[i], [, xj, yj] = poly[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; }
export function area(p) { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][1] * p[i][2] - p[i][1] * p[j][2]; return Math.abs(a) / 2; }
export const nearest = (poly, x, y) => poly.reduce((a, b) => (Math.hypot(b[1] - x, b[2] - y) < Math.hypot(a[1] - x, a[2] - y) ? b : a));

/** 風浪：每一角被推的速度 */
export const sway = (t, i) => [Math.sin(t * 1.15 + i * 0.7) * 1.7 + Math.sin(t * 2.3 + i) * 0.5, Math.cos(t * 0.9 + i * 1.3) * 1.3];

/** 魚王游的路線 [x, y, 面向角度]；rage 越高越快 */
export function kingAt(seed, t, rage = 0) {
  const w = 1 + rage * 0.22, a = (seed % 7) * 0.9, f = (u) => [8.4 + Math.sin(u * 0.62 * w + a) * 3.3, 4.5 + Math.sin(u * 0.97 * w + a * 2) * 1.55], e = Math.max(0, 1 - t / 2.6), [x, y] = f(t), [x2, y2] = f(t + 0.05); return [x + e * e * 18, y, e > 0 ? Math.PI : Math.atan2(y2 - y, x2 - x)];
}
export const KING = { a: 2.5, b: 0.95 };
/** 魚王身體的九個點，網子要蓋住七個 */
export const kingPts = ([x, y, r]) => [[0, 0], [0.45, 0], [-0.45, 0], [0.9, 0], [-0.9, 0], [0.3, 0.8], [-0.3, 0.8], [0.3, -0.8], [-0.3, -0.8]].map(([u, v]) => { const p = u * KING.a, q = v * KING.b; return [x + p * Math.cos(r) - q * Math.sin(r), y + p * Math.sin(r) + q * Math.cos(r)]; });
/** 拔河的節拍：[離開始幾毫秒, 'p' 拉 或 'h' 按住, 按住多久] */
export function cues(seed, rage) {
  const R = rng(seed + rage * 101), out = []; let t = 2600, gap = 1250 - rage * 130, run = 0; for (let i = 0; i < 9 + rage; i++) { if (run >= 2 && R() < 0.45 + run * 0.12) { const d = 1300 + Math.round(R() * 500); out.push([t, 'h', d]); t += d + Math.round(gap * 0.95); run = 0; } out.push([Math.round(t), 'p', 0]); run++; const quick = rage > 0 && R() < 0.3; t += quick ? Math.max(480, gap * 0.55) : gap; gap = Math.max(700, gap - 28); } return out;
}
