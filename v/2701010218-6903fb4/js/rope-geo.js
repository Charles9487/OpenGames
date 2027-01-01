// 霓虹牽線隊的繩子：純計算，畫面、規則、電腦成員共用。
// 把釘子連成三角形網，每一端只記「自己走過哪些邊」。同一條邊來回各一次就抵消。
// 兩端的紀錄接起來，就知道整條繩子怎麼繞，再用漏斗法拉緊成最短的樣子。
// 每支手機只算自己那一端，所以網路再慢，大家看到的繩子還是同一條。
// 一人一色的樓層：繩子中間鎖在一個固定點（F.A），兩半各自拉緊，誰也幫不了誰。
export const W = 14, H = 9, PEG = 0.27, BODY = 0.45, SOCK = 0.8, SPEED = 4.5;
export const SPAWN = [[5.7, 8.35], [8.3, 8.35]];
const FAR = [[-30, -31], [44, -30], [45, 40], [-31, 41]];
export const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const AB = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
export const pack = (w) => w.map((e) => AB[e]).join(''), unpack = (s) => [...String(s || '')].map((c) => AB.indexOf(c)).filter((e) => e >= 0);

/** 三角形網。回傳 { P 點, T 三角形, E 邊的兩端, X 每個三角形的 [邊, 隔壁三角形] } */
export function mesh(pegs) {
  const n = pegs.length, P = [...pegs, ...FAR], J = P.map(([x, y], i) => [x + Math.sin(i * 7.3) * 1e-4, y + Math.cos(i * 5.1) * 1e-4]); let T = [];
  const S = J.length; J.push([-900, -900], [900, -900], [0, 1500]); T.push([S, S + 1, S + 2]); if (turn(...T[0].map((i) => J[i])) < 0) T[0].reverse();
  const inC = ([a, b, c], p) => { const [A, B, C] = [a, b, c].map((i) => [J[i][0] - p[0], J[i][1] - p[1]]), q = (v) => v[0] * v[0] + v[1] * v[1]; return (A[0] * (B[1] * q(C) - q(B) * C[1]) - A[1] * (B[0] * q(C) - q(B) * C[0]) + q(A) * (B[0] * C[1] - B[1] * C[0])) > 0; };
  for (let i = 0; i < S; i++) { const bad = T.filter((t) => inC(t, J[i])), ed = []; for (const t of bad) for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3]; if (!bad.some((u) => u !== t && u.includes(a) && u.includes(b))) ed.push([a, b]); } T = T.filter((t) => !bad.includes(t)); for (const [a, b] of ed) T.push([a, b, i]); }
  T = T.filter((t) => t.every((i) => i < S)); const E = [], key = {}, own = [];
  const X = T.map((t, ti) => [0, 1, 2].map((k) => { const a = t[k], b = t[(k + 1) % 3], q = Math.min(a, b) + '_' + Math.max(a, b); if (key[q] === undefined) { key[q] = E.length; E.push([a, b]); own.push([]); } own[key[q]].push(ti); return [key[q], -1]; }));
  X.forEach((x, ti) => x.forEach((y) => { y[1] = own[y[0]].find((o) => o !== ti) ?? -1; }));
  return { n, P, T, E, X };
}
export const locate = (M, p) => { let best = 0, bv = -1e9; M.T.forEach((t, i) => { const v = Math.min(turn(M.P[t[0]], M.P[t[1]], p), turn(M.P[t[1]], M.P[t[2]], p), turn(M.P[t[2]], M.P[t[0]], p)); if (v > bv) { bv = v; best = i; } }); return best; };
export const push = (w, e) => { if (w.length && w[w.length - 1] === e) w.pop(); else w.push(e); };
export const join = (...ws) => { const o = []; for (const w of ws) for (const e of w) push(o, e); return o; };
export const back = (w) => [...w].reverse();

/** 從 (s.x, s.y) 直線走到 (x, y)，沿路把穿過的邊記進 s.w。s = { x, y, t 所在三角形, w } */
export function walk(M, s, x, y) {
  const a = [s.x, s.y], b = [x, y];
  for (let g = 0; g < 90; g++) {
    const t = M.T[s.t]; let bu = 2, k = -1;
    for (let i = 0; i < 3; i++) { const A = M.P[t[i]], B = M.P[t[(i + 1) % 3]], d1 = turn(A, B, b); if (d1 >= 0) continue; const d0 = turn(A, B, a), u = d0 <= 0 ? 0 : d0 / (d0 - d1); if (u < bu) { bu = u; k = i; } }
    if (k < 0 || M.X[s.t][k][1] < 0) break; push(s.w, M.X[s.t][k][0]); s.t = M.X[s.t][k][1];
  }
  s.x = x; s.y = y; return s;
}
export const start = (M, p) => ({ x: p[0], y: p[1], t: locate(M, p), w: [] });
export const trace = (M, pts) => { const s = start(M, pts[0]); for (let i = 1; i < pts.length; i++) walk(M, s, pts[i][0], pts[i][1]); return s; };

/** 沿著 seq 這串邊，從 a（在三角形 ta）到 b 的最短路。回傳中途勾到的釘子 [{ i, s }]，s：1 釘子在左手邊、-1 在右手邊 */
export function taut(M, a, ta, seq, b) {
  const out = [], P = M.P; let ap = { p: a, i: -1 }, L = [], R = [], t = ta, l = -1, r = -1;
  const add = (C, D, sg, v, side) => { // C：同側的鏈，D：對側的鏈
    while (C.length) { const q = C.length > 1 ? C[C.length - 2] : ap; if (turn(q.p, C[C.length - 1].p, v.p) * sg <= 0) C.pop(); else break; }
    if (!C.length) while (D.length && turn(ap.p, D[0].p, v.p) * sg <= 0) { ap = D.shift(); out.push({ i: ap.i, s: -side }); }
    C.push(v);
  };
  for (const e of seq) {
    const k = M.X[t].findIndex((x) => x[0] === e); if (k < 0) break; const A = M.T[t][k], B = M.T[t][(k + 1) % 3]; t = M.X[t][k][1]; // 逆時針的邊 A→B，往外走時 B 在左、A 在右
    if (B !== l) { l = B; add(L, R, 1, { p: P[B], i: B }, 1); } if (A !== r) { r = A; add(R, L, -1, { p: P[A], i: A }, -1); }
  }
  add(L, R, 1, { p: b, i: -1 }, 1); for (const v of L) if (v.i >= 0) out.push({ i: v.i, s: 1 });
  return out.filter((v, i) => !i || v.i !== out[i - 1].i);
}

/** 整條繩子：兩端各自的紀錄 + 起點之間的直線 */
export const ropeSeq = (F, e0, e1) => join(back(e0.w), F.base, e1.w);
export const rope = (F, e0, e1) => (F.A === undefined ? taut(F.M, [e0.x, e0.y], e0.t, ropeSeq(F, e0, e1), [e1.x, e1.y]) : [...taut(F.M, [e0.x, e0.y], e0.t, join(back(e0.w), back(F.ab[0])), F.mid), { i: F.A, s: 0 }, ...taut(F.M, F.mid, F.tm, join(F.ab[1], e1.w), [e1.x, e1.y])]);
/** 第 e 個人那一半勾到的釘子。沒有固定點的時候是整條 */
export const half = (F, v, e) => { if (F.A === undefined) return v; const q = v.findIndex((x) => x.i === F.A); return e ? v.slice(q + 1) : v.slice(0, q); };
/** 第 e 個人那一半的折線，從固定點到人 */
export const arm = (F, v, e, s) => { const a = half(F, v, e).map((x) => F.M.P[x.i]); return [F.mid, ...(e ? a : a.reverse()), [s.x, s.y]]; };
const len = (P) => { let d = 0; for (let i = 1; i < P.length; i++) d += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return d; };
/** 兩端各拉得多緊，0 沒事、1 拉到底。沒有固定點的時候兩端一樣 */
export const tight = (F, e0, e1, v) => { const k = (d, m) => Math.max(0, Math.min(1, (d - m) / 3)); if (F.A === undefined) { const x = k(length(F, e0, e1, v), F.max); return [x, x]; } return [k(len(arm(F, v, 0, e0)), F.maxs[0]), k(len(arm(F, v, 1, e1)), F.maxs[1])]; };
/** 線段 a→b 有沒有穿過折線 P。回傳穿過的那一段 [p, q]，沒有就是 null */
export const cross = (P, a, b) => { for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i]; if (turn(p, q, a) * turn(p, q, b) < 0 && turn(a, b, p) * turn(a, b, q) < 0) return [p, q]; } return null; };
export const length = (F, e0, e1, v) => { let d = 0, a = [e0.x, e0.y]; for (const q of [...v.map((x) => F.M.P[x.i]), [e1.x, e1.y]]) { d += Math.hypot(q[0] - a[0], q[1] - a[1]); a = q; } return d; };

/** 繞著有粗細的釘子畫：回傳 [{ a, b }] 直線段，加上中間每根釘子的弧 { i, c, r, a0, a1, s } */
export function shape(F, a, b, v, r = PEG + 0.07) {
  const C = [{ p: a, s: 0 }, ...v.map((x) => ({ p: F.M.P[x.i], s: x.s, i: x.i })), { p: b, s: 0 }], seg = [];
  for (let k = 0; k + 1 < C.length; k++) { const p = C[k], q = C[k + 1], dx = q.p[0] - p.p[0], dy = q.p[1] - p.p[1], d = Math.hypot(dx, dy) || 1e-6, f = Math.atan2(dy, dx) - Math.asin(Math.max(-1, Math.min(1, ((q.s - p.s) * r) / d))), n = [-Math.sin(f), Math.cos(f)]; seg.push({ a: [p.p[0] - p.s * r * n[0], p.p[1] - p.s * r * n[1]], b: [q.p[0] - q.s * r * n[0], q.p[1] - q.s * r * n[1]], f }); }
  const arc = []; for (let k = 1; k + 1 < C.length; k++) { const c = C[k], f0 = seg[k - 1].f, f1 = seg[k].f; let w = (f1 - f0) * c.s; while (w < 0) w += 2 * Math.PI; while (w >= 2 * Math.PI) w -= 2 * Math.PI; if (w > 2 * Math.PI - 0.9) w = 0; const at = f0 - (Math.PI / 2) * c.s; arc.push({ i: c.i, c: c.p, r: c.s ? r : 0, a0: at, a1: at + w * c.s, s: c.s }); }
  return { seg, arc };
}

/** 拼對了嗎。回傳 0 沒有、1 正著、-1 反過來。每一段對到的樣子放在 lit */
export function match(F, e0, e1, v) {
  const near = (e, k) => Math.hypot(e.x - F.sock[k][0], e.y - F.sock[k][1]) < SOCK, ids = v.map((x) => x.i), eq = (a) => a.length === ids.length && a.every((x, i) => x === ids[i]);
  if (near(e0, 0) && near(e1, 1) && eq(F.path)) return 1; if (F.A === undefined && near(e0, 1) && near(e1, 0) && eq([...F.path].reverse())) return -1; return 0;
}
/** 圖樣的每一段（插座、釘子、…、插座），現在的繩子有沒有拼到 */
export function lit(F, e0, e1, v) {
  const two = F.A !== undefined, on = (e, k) => Math.hypot(e.x - F.sock[k][0], e.y - F.sock[k][1]) < SOCK, near = (e, k) => (on(e, 0) && !(two && k) ? 's0' : on(e, 1) && !(two && !k) ? 's1' : 'x'), a = [near(e0, 0), ...v.map((x) => x.i), near(e1, 1)], b = ['s0', ...F.path, 's1'], has = new Set(); for (let i = 0; i + 1 < a.length; i++) { has.add(a[i] + '|' + a[i + 1]); has.add(a[i + 1] + '|' + a[i]); }
  return b.slice(1).map((x, i) => has.has(b[i] + '|' + x));
}

/** 圖樣本身的邊序列：沿著圖樣走，在每根釘子外側一點點繞過去 */
function goal(M, S, path) {
  const C = [S[0], ...path.map((i) => M.P[i]), S[1]], pts = [S[0]];
  for (let k = 1; k + 1 < C.length; k++) { const a = C[k - 1], b = C[k], c = C[k + 1], s = Math.sign(turn(a, b, c)) || 1, f0 = Math.atan2(b[1] - a[1], b[0] - a[0]), f1 = Math.atan2(c[1] - b[1], c[0] - b[0]); let w = (f1 - f0) * s; while (w < 0) w += 2 * Math.PI; for (let j = 0; j <= 6; j++) { const g = f0 + ((w * j) / 6) * s - (Math.PI / 2) * s; pts.push([b[0] + Math.cos(g) * 0.12, b[1] + Math.sin(g) * 0.12]); } }
  pts.push(S[1]); return pts;
}
/** 把一層樓的資料變成可以算的樣子。d = { pegs, path, sock }；一人一色時再加 mid 固定點、q 固定點前面有幾根釘子 */
export function floor(d) {
  const M = mesh(d.pegs), F = { ...d, M, spawn: d.spawn || SPAWN }; F.base = trace(M, F.spawn).w;
  if (d.mid) {
    F.A = M.P.length; M.P.push(d.mid); F.tm = locate(M, d.mid); F.ab = F.spawn.map((p) => trace(M, [d.mid, p]).w);
    const H = [d.path.slice(0, d.q).reverse(), d.path.slice(d.q)], P = H.map((h, e) => [d.mid, ...h.map((i) => M.P[i]), d.sock[e]]); F.path = [...d.path.slice(0, d.q), F.A, ...d.path.slice(d.q)];
    F.arms = P; F.g = H.map((h, e) => trace(M, goal(M, [d.mid, d.sock[e]], h)).w); F.lens = P.map(len); F.maxs = F.lens.map((l) => Math.max(8, l * 1.2 + 3)); F.len = F.lens[0] + F.lens[1]; F.max = F.maxs[0] + F.maxs[1]; return F;
  }
  if (d.path) { F.way = goal(M, d.sock, d.path); F.goal = trace(M, F.way).w; F.len = [d.sock[0], ...d.path.map((i) => d.pegs[i]), d.sock[1]].reduce((a, p, i, A) => (i ? a + Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) : 0), 0); F.max = Math.max(9, F.len * 1.2 + 4); } else F.max = 15;
  return F;
}

// ---------- 走路 ----------
/** 推開釘子和牆。ox：招牌正在左右搖時的位移（釘子座標跟著招牌走，牆不動） */
export function keep(F, x, y, ox = 0) {
  for (let g = 0; g < 2; g++) for (const [a, b] of F.pegs) { const dx = x - a, dy = y - b, d = Math.hypot(dx, dy), r = PEG + BODY; if (d < r) { const k = d < 1e-4 ? [0, 1] : [dx / d, dy / d]; x = a + k[0] * r; y = b + k[1] * r; } }
  return [Math.max(0.5 - ox, Math.min(W - 0.5 - ox, x)), Math.max(0.5, Math.min(H - 0.45, y))];
}
/** 照著一串邊走到 goal 的方向（單位向量），會跟釘子保持距離 */
export function steer(F, s, seq, to, r = PEG + BODY + 0.12) {
  // 貼到旁邊的釘子就沿著它滑過去
  const slip = (o) => { for (const [a, b] of F.pegs) { const nx = s.x - a, ny = s.y - b, d = Math.hypot(nx, ny); if (d > PEG + BODY + 0.1) continue; const c = (o.x * nx + o.y * ny) / d; if (c < 0) { let tx = o.x - (c * nx) / d, ty = o.y - (c * ny) / d; const m = Math.hypot(tx, ty); if (m < 1e-3) { tx = -ny / d; ty = nx / d; } else { tx /= m; ty /= m; } o.x = tx; o.y = ty; } } return o; };
  const v = taut(F.M, [s.x, s.y], s.t, seq, to), q = v[0], S = [s.x, s.y], T = q ? F.M.P[q.i] : to, D = Math.hypot(T[0] - s.x, T[1] - s.y); if (!q && D < 0.02) return { x: 0, y: 0, d: D, v };
  const aim = (p, sd) => { const dx = p[0] - s.x, dy = p[1] - s.y, d = Math.hypot(dx, dy) || 1e-6, f = Math.atan2(dy, dx) - Math.asin(Math.max(-1, Math.min(1, (sd * r) / d))), over = d < r ? (r - d) * 3 : 0, ux = Math.cos(f) - (dx / d) * over, uy = Math.sin(f) - (dy / d) * over, m = Math.hypot(ux, uy) || 1; return { x: ux / m, y: uy / m }; };
  let o = q ? aim(T, q.s) : { x: (T[0] - s.x) / D, y: (T[1] - s.y) / D }, hit = null, near = D - 0.05; // 中間有別的釘子擋路：從拉緊的線原本經過的那一側繞
  F.pegs.forEach((p, i) => { if (q && i === q.i) return; const dx = p[0] - s.x, dy = p[1] - s.y, al = dx * o.x + dy * o.y; if (al > 0 && al < near && Math.abs(dx * o.y - dy * o.x) < r - 0.04) { near = al; hit = p; } });
  if (hit) o = aim(hit, turn(S, T, hit) > 0 ? 1 : -1); return Object.assign(slip(o), { d: q ? 9 : D, v });
}
/** 兩個人分工：各自該走的邊序列。flip：0 號去 s1、1 號去 s0。k：0 號負責圖樣的前幾段 */
export function plan(F, flip = null, k = null) {
  if (F.A !== undefined) return { flip: 0, k: F.q, w: [0, 1].map((e) => join(back(F.ab[e]), F.g[e])), L: F.lens };
  const best = { c: 1e9 }, n = F.path.length, node = [F.sock[0], ...F.path.map((i) => F.pegs[i]), F.sock[1]], mid = [(F.spawn[0][0] + F.spawn[1][0]) / 2, F.spawn[0][1]];
  for (const f of flip === null ? [0, 1] : [flip]) for (const j of k === null ? [...Array(n + 1).keys()] : [k]) {
    // 圖樣在第 j 段的中點被兩人分開
    const wp = F.way, cut = [(node[j][0] + node[j + 1][0]) / 2, (node[j][1] + node[j + 1][1]) / 2], at = j === 0 ? 1 : 1 + j * 7, A = [mid, cut, ...wp.slice(0, at).reverse()], B = [mid, cut, ...wp.slice(at)];
    const w = [trace(F.M, [F.spawn[0], ...(f ? B : A)]).w, trace(F.M, [F.spawn[1], ...(f ? A : B)]).w], L = [0, 1].map((e) => { const to = F.sock[e ^ f], s = start(F.M, F.spawn[e]), v = taut(F.M, F.spawn[e], s.t, w[e], to); return length({ M: F.M }, s, { x: to[0], y: to[1] }, v) + v.length * 0.5; }), c = Math.max(...L) + 0.25 * Math.min(...L);
    if (c < best.c) Object.assign(best, { c, w, flip: f, k: j, L });
  }
  return best;
}

// ---------- 傳給別支手機的樣子 ----------
/** [時間, 第幾次重綁, (哪一端, x, y, 三角形, 走過的邊)…]。重綁編號不同就代表是舊的 */
export const enc = (now, ep, ends) => [Math.round(now), ep, ...ends.flatMap(([e, s]) => [e, +s.x.toFixed(2), +s.y.toFixed(2), s.t, pack(s.w)])];
export const dec = (d, e) => { if (Array.isArray(d)) for (let i = 2; i + 4 < d.length; i += 5) if (d[i] === e) return { x: d[i + 1], y: d[i + 2], t: d[i + 3], w: unpack(d[i + 4]) }; return null; };
