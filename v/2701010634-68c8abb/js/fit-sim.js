// 史萊姆疊高塔共用的數學：方塊的方向和形狀、吊車怎麼晃、塔什麼時候會倒。規則、畫面、電腦成員都用同一份。
// 一塊方塊佔 [-1, 1]³，被一片凹凸的接縫（大約在 x=0）切成左右兩半。兩半轉到同一個方向，就能合成完整的方塊。
// 方向用四元數 [x, y, z, w] 表示，世界座標是 x 向右、y 向上、z 朝玩家。

export const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const inv = (q) => [-q[0], -q[1], -q[2], q[3]];
export const norm = (q) => { const l = Math.hypot(...q) || 1; return q.map((v) => v / l); };
/** 繞軸 (x, y, z) 轉 a 弧度 */
export const rot = (x, y, z, a) => { const l = Math.hypot(x, y, z); if (l < 1e-9) return [0, 0, 0, 1]; const s = Math.sin(a / 2) / l; return [x * s, y * s, z * s, Math.cos(a / 2)]; };
export const apply = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
export const slerp = (a, b, k) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (d < 0) { d = -d; s = -1; } if (d > 0.9995) return norm(a.map((v, i) => v + (b[i] * s - v) * k)); const t = Math.acos(d), u = Math.sin(t), p = Math.sin((1 - k) * t) / u, q = (Math.sin(k * t) / u) * s; return a.map((v, i) => v * p + b[i] * q); };
/** 兩個方向差幾度 */
export const gap = (a, b) => (2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]))) * 180) / Math.PI;
/** 從 a 轉到 b 要繞哪個軸（世界座標），長度是度數 */
export const turn = (a, b) => { let d = mul(b, inv(a)); if (d[3] < 0) d = d.map((v) => -v); const s = Math.hypot(d[0], d[1], d[2]); if (s < 1e-6) return [0, 0, 0]; const g = (2 * Math.atan2(s, d[3]) * 180) / Math.PI / s; return [d[0] * g, d[1] * g, d[2] * g]; };
/** 往 b 轉，最多 max 度 */
export const toward = (a, b, max) => { const g = gap(a, b); return g <= max ? b : slerp(a, b, max / g); };

/** 該往哪邊轉：[箭頭代號, 說法]。隊友要喊的就是這句話 */
export function advice(a, b) {
  const v = turn(a, b), m = v.map(Math.abs), i = m.indexOf(Math.max(...m)); if (m[i] < 8) return ['ok', '就是這樣，停！'];
  return i === 0 ? (v[0] > 0 ? ['down', '往下翻'] : ['up', '往上翻']) : i === 1 ? (v[1] > 0 ? ['right', '往右轉'] : ['left', '往左轉']) : v[2] > 0 ? ['ccw', '逆時針轉'] : ['cw', '順時針轉'];
}

export const KINDS = {
  plain: { n: '一般', tip: '圖案對齊就算對準，一個人先別動' },
  blind: { n: '蒙眼', tip: '一個人看不到，另一個人告訴他怎麼轉' },
  slip: { n: '滑溜溜', tip: '一放手就會自己轉，兩個人都要按住' },
  pick: { n: '挑零件', tip: '三塊只有一塊合得起來' },
  gray: { n: '沒圖案', tip: '沒有圖案，只能看凹凸' },
};
/** 難度只調「要對得多準」：1 簡單、2 普通、3 困難。tol 容許誤差加減幾度，far 比容許誤差再遠幾度就開始吸（蒙眼用 dark），pull 吸過去的速度，drop 放下去差幾塊寬以內算完美 */
export const SNAP = { 1: { tol: 8, far: 26, dark: 16, pull: 1.3, drop: 0.24 }, 2: { tol: 0, far: 16, dark: 8, pull: 1, drop: 0.17 }, 3: { tol: -8, far: 5, dark: 3, pull: 0.7, drop: 0.11 } };
const snap = (b) => SNAP[b.d] || SNAP[2];
/** 差幾度以內算合體 */
export const tol = (b) => ({ plain: b.lv > 1 ? 23 : 27, blind: 34, slip: 26, pick: 24, gray: 24 })[b.kind] + (b.easy ? 5 : 0) + snap(b).tol;
/** 差幾度以內會自己吸過去 */
export const reach = (b) => tol(b) + (b.kind === 'blind' ? snap(b).dark : snap(b).far);
export const tug = (b) => snap(b).pull;

const rand = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const quarter = (h, n) => h.map((_, i) => h[(n - 1 - (i % n)) * n + Math.floor(i / n)]); // 接縫轉 90 度
const unlike = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0);

/** 接縫的高低：n×n 格，每格 -1、0、1。轉 90、180、270 度都跟自己不一樣，才不會看起來合得上卻不算 */
export function seam(seed, lv) {
  const r = rand(seed), n = lv > 1 ? 3 : 2;
  for (let k = 0; k < 200; k++) {
    const h = Array.from({ length: n * n }, () => (lv > 1 ? Math.floor(r() * 3) - 1 : r() < 0.5 ? -1 : 1)); let q = h, ok = Math.max(...h) - Math.min(...h) === 2 && Math.abs(h.reduce((a, b) => a + b)) <= n;
    for (let i = 0; ok && i < 3; i++) { q = quarter(q, n); if (unlike(h, q) < (lv > 1 ? 5 : 4)) ok = false; } if (ok) return { n, h };
  }
  return lv > 1 ? { n: 3, h: [1, 1, -1, 0, 1, -1, -1, 0, -1] } : { n: 2, h: [1, -1, -1, -1] };
}
/** 挑零件的三個選項；第 ans 個才跟另一半合得上 */
export function choices(seed, lv, ans) {
  const S = seam(seed, lv), r = rand(seed + 77), out = [];
  for (let i = 0; i < 3; i++) { if (i === ans) { out.push(S); continue; } for (let k = 0; k < 90; k++) { const h = [...S.h]; for (let j = 0; j < 3; j++) { const c = Math.floor(r() * h.length); h[c] = h[c] > 0 ? -1 : h[c] < 0 ? 1 : r() < 0.5 ? 1 : -1; } if (unlike(h, S.h) >= 5 && out.every((o) => unlike(h, o.h) >= 3)) { out.push({ n: S.n, h }); break; } if (k === 89) out.push({ n: S.n, h: S.h.map((v) => -v) }); } }
  return out;
}
/** 一開始的方向：兩半都斜斜的，看得到接縫、一面圖案和頂面，但朝上的圖案不一樣。難的還會歪一邊。side 0 是左半，1 是右半 */
export function first(seed, side, lv = 1) {
  const r = rand(seed + 5), k = Math.floor(r() * 4), w = Math.floor(r() * (lv > 1 ? 6 : 4)), t = lv > 1 ? (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6) : 0;
  return norm(mul(rot(0, 0, 1, side ? -t / 2 : t / 2), mul(rot(1, 0, 0, 0.12), mul(rot(0, 1, 0, side ? 0.5 : -0.5), rot(1, 0, 0, ((k + (side ? (w > 3 ? 2 : w % 2 ? 1 : -1) : 0)) * Math.PI) / 2)))));
}
/** 方向打包成整數，省流量 */
export const pack = (q) => q.map((v) => Math.round(v * 1000));
export const unpack = (a) => norm(a.map((v) => v / 1000));

// ---------- 塔：方塊寬 1、高 1，x 是離塔底中心多遠 ----------
/** 吊車左右晃的幅度，以及疊了 f 層時晃一趟要多久：越高風越大，晃得越快 */
export const SWING = 1.3, period = (f) => Math.max(2500, 3900 - f * 95);
/** 吊著的方塊現在在哪裡。h：{ t0 開始晃的時間, p 一趟幾毫秒, s 從哪一邊開始 } */
export const crane = (h, t) => h.s * SWING * Math.cos((2 * Math.PI * Math.max(0, t - h.t0)) / h.p);
/** 對準以後兩個人要同時按「合體」。差幾毫秒以內算超同步（黏超牢）、幾毫秒以內算黏住，再多就彈開。彈開過會放寬一點，不會卡住 */
export const SYNC = { 1: [220, 750], 2: [150, 500], 3: [100, 320] }, GLUE = 0.25;
const pair = (b) => SYNC[b.d] || SYNC[2]; export const span = (b) => pair(b)[1] + 130 * Math.min(4, b.i || 0), sync = (b, d) => (d <= pair(b)[0] ? 'great' : d <= span(b) ? 'ok' : 'miss');
/** 塔有多危險。X：每一塊的位置；push：風推的力道（正的往右）；G：哪幾塊黏超牢（比較不容易倒）。一塊上面的重心超出它的邊緣（差半塊寬）就會倒。
 *  回傳 { r: 最危險的程度（1 就倒）, s: 往哪邊歪, k: 從第幾塊開始掉（-1 不會掉） }。有好幾個地方會斷時，從最上面那個斷，掉得最少 */
export function lean(X, push = 0, G = []) {
  let sum = 0, r = 0, s = 0, k = -1;
  for (let i = X.length - 1; i > 0; i--) { sum += X[i]; const m = X.length - i, d = (sum / m - X[i - 1] + push * Math.min(m, 7)) / (0.5 * (1 + (G[i] ? GLUE : 0))); if (Math.abs(d) > r) { r = Math.abs(d); s = Math.sign(d); } if (r > 1 && k < 0) k = i; }
  return { r, s, k };
}
/** 放在 x 會怎樣：[落點, 結果]。差太多就掉下去，差一點點會幫忙拉回來站好 */
export function settle(X, x, b) {
  if (!X.length) return Math.abs(x) <= snap(b).drop * 1.5 ? [0, 'perfect'] : [Math.max(-0.5, Math.min(0.5, x)), 'ok'];
  const top = X[X.length - 1], d = x - top, a = Math.abs(d); return a <= snap(b).drop ? [top, 'perfect'] : a <= 0.64 ? [top + Math.sign(d) * Math.min(a, 0.47), 'ok'] : [x, 'miss'];
}
