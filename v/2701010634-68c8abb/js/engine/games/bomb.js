// 史萊姆傳炸彈：炸彈爆在誰手上誰就噴錢，每爆一次地板破一個洞，爆滿次數整層樓塌掉，大家掉到下一層。
// 走路由每支手機自己算（bomb-map.js），這裡只管大家要一致的事：炸彈在誰手上、什麼時候爆、誰有多少錢。
// 炸彈 b：id、k 種類（b 黑 g 金 f 胖）、st 狀態（in 從天上掉下來 lie 在地上 hold 在手上 fly 在飛）、h 在誰手上或飛向誰、by 誰丟的、t0 t1 飛行時間、sg 顏色（0 黑 1 橘 2 紅）、
//   v 換手一次加一（手機回報時要對得上才算）、n 傳了幾次、rl 連續打回去幾次、z 胖了幾圈、got 拿到的時間、c 賺錢算到哪時候。end 什麼時候爆、s1 s2 什麼時候變色只有房主知道，view 不會送出去。
// 玩家 P[pid]：m 錢、st（ok 在場上 hole 掉進洞 out 出局變幽靈）、lf 最後決戰剩幾條命、bb 被炸飛 [第幾次, 落點 x, y, 幾毫秒, 開始時間]、hb 被撞 [第幾次, 誰撞的, 角度]、dz 在這之前不能丟給他、wt 被水球弄濕到幾點、rt 從洞裡回來的時間
import { FLOORS, W, H, RANGE, SKYT, plan, furn, radius, gapTo, clear, inHole, skyCoins, flight } from './bomb-map.js';

const { min, max, round, floor, hypot, cos, sin, PI, ceil } = Math;
export const READY = 3800, REST = 1500, SHOW = 6500, LIVES = 2, PAY = [5, 10, 20], GOLD = 100, LOSE = 0.3, NEAR = 0.1, HOLEFEE = 10;
/** 最後決戰撐到第幾名多拿多少 */
export const BONUS = (n) => (n <= 2 ? [100, 40] : n === 3 ? [120, 70, 20] : [150, 100, 60, 30, 10]);
const crew = (n) => (n <= 5 ? 1 : n <= 10 ? 2 : n <= 15 ? 3 : 4), FUSE = [1.18, 1, 0.84];
const ok = (R, g) => g.ps.filter((p) => g.P[p].st === 'ok' && R.on(p)), alive = (g) => g.ps.filter((p) => g.P[p].st !== 'out');
const fresh = (x, y) => ({ m: 0, st: 'ok', x, y, lf: 0, n: 0, kill: 0, bat: 0, gold: 0, cnt: 0, dz: 0, wt: 0, rt: 0 });
const env = (g) => ({ furn: furn(g.seed, g.z), brk: g.brk, holes: g.holes });
/** 這一層同時有幾顆要傳的炸彈 */
export const want = (g) => { const c = crew(g.n0); if (g.z === 4) { const a = alive(g).length; return a <= 3 ? 1 : ceil(a / 3); } return g.z === 2 ? c + 1 : g.z === 3 ? c + (g.ex >= 2 ? 1 : 0) : c; };
/** 這一層爆幾次會塌。短版少兩層樓，所以每層多撐一下 */
const needOf = (z, n, len) => [3, 4, 6, 5][z] + (crew(n) - 1) * 2 + (len === 1 ? (z ? 2 : 1) : 0);
const where = (R, g, id) => { const d = R.env.spot?.(id), p = g.P[id]; return Array.isArray(d) && Number.isFinite(d[1]) && Number.isFinite(d[2]) && R.now() - d[0] < 4000 ? [max(0.4, min(W - 0.4, d[1])), max(0.4, min(H, d[2]))] : [p.x, p.y]; };
const dist = (R, g, a, b) => { if (!R.env.spot) return 0; const p = where(R, g, a), q = where(R, g, b); return hypot(p[0] - q[0], p[1] - q[1]); };

// ---------- 樓層 ----------
function enter(R, g, t) {
  g.z = plan(g.opt)[g.i]; const last = FLOORS[g.z].last; g.phase = last ? 'last' : 'run'; g.t0 = t; g.until = 9e15; g.ex = 0; g.need = last ? 0 : needOf(g.z, g.n0, g.opt.len); g.brk = []; g.holes = []; g.coins = []; g.bombs = []; g.dr = []; g.q = []; g.ct = t + 4000;
  for (const id of g.ps) { const p = g.P[id]; p.lf = last ? LIVES : 0; if (p.st === 'hole') p.st = 'ok'; p.bb = null; p.dz = 0; p.wt = 0; } for (let i = 0; i < 3 + g.n0; i++) coin(R, g, 10, t);
  for (let i = 0, n = want(g); i < n; i++) g.q.push({ t: t + 1700 + i * 1300, k: kind(g, i) }); if (g.z === 1) g.q.push({ t: t + 9000, k: 'g' }, { t: t + 36000, k: 'g' }); if (g.z === 2) g.q.push({ t: t + 20000, k: 'g' }); if (g.z === 3) g.q.push({ t: t + 24000, k: 'g' });
  if (last) { for (const id of g.ps) if (!R.on(id)) drop(g, id, t); check(R, g, t); }
}
const kind = (g, i = 0) => (g.z === 3 && !g.bombs.some((b) => b.k === 'f') && !g.q.some((q) => q.k === 'f') && !i ? 'f' : 'b');
/** 找一個站得住的位置 */
function place(R, g, x, y, r0, r1) { const E = env(g); for (let n = 0; n < 24; n++) { const a = R.rand() * 2 * PI, d = r0 + R.rand() * (r1 - r0) + n * 0.06, X = x + cos(a) * d, Y = y + sin(a) * d * 0.85; if (clear(E, X, Y)) return [+X.toFixed(2), +Y.toFixed(2)]; } for (let n = 0; n < 60; n++) { const X = 0.8 + R.rand() * (W - 1.6), Y = 0.8 + R.rand() * (H - 1.6); if (clear(E, X, Y)) return [+X.toFixed(2), +Y.toFixed(2)]; } return [x, y]; }
function coin(R, g, v, t, from) { if (g.coins.length > 30) g.coins.shift(); const [x, y] = from ? place(R, g, from[0], from[1], 0.9, 3) : place(R, g, W / 2, H / 2, 0, 7); g.coins.push({ i: ++g.did, x, y, v, t: round(t), ...(from ? { fx: +from[0].toFixed(2), fy: +from[1].toFixed(2) } : {}) }); }
function spill(R, g, v, t, from) { const n = min(9, ceil(v / 10)); for (let i = 0; i < n; i++) coin(R, g, floor(v / n) + (i < v % n ? 1 : 0), t, from); }

// ---------- 炸彈 ----------
function make(R, g, k, t) { // 掉下來：黑的給一個人，金的掉在地上大家搶
  const b = { id: ++g.did, k, st: 'in', h: null, by: null, t0: round(t), t1: round(t + 1500), v: 0, n: 0, rl: 0, z: 0, sg: 0, got: 0, c: 0, im: 0 }; if (k === 'g') { const [x, y] = place(R, g, W / 2, H / 2, 0, 1.6); b.x = x; b.y = y; }
  else { const busy = new Set(g.bombs.map((q) => q.h)), a = R.shuffle(ok(R, g).filter((p) => !busy.has(p))); if (!a.length) { g.q.push({ t: t + 600, k }); return; } a.sort((p, q) => g.P[p].cnt - g.P[q].cnt); b.h = a[0]; g.P[a[0]].cnt++; }
  g.bombs.push(b);
}
function light(R, g, b, t) { // 點火：這時候才決定什麼時候爆
  const last = g.phase === 'last', base = FLOORS[g.z].fuse * FUSE[g.opt.lv - 1] * (last ? max(0.64, 0.95 ** g.ex) : 1) * (b.k === 'g' ? 1.15 : 1), all = base * (0.78 + R.rand() * 0.44) * 1000, red = min(all * 0.5, (2300 + R.rand() * 2400) * (last ? 0.85 : 1)); b.end = round(t + all); b.s2 = round(b.end - red); b.s1 = round(t + (all - red) * (0.4 + R.rand() * 0.25));
}
/** 把拿著炸彈賺的錢算給他 */
function credit(g, b, t) { if (b.st !== 'hold') return; const r = b.k === 'g' ? PAY[0] : PAY[b.sg], v = floor((r * max(0, t - b.c)) / 1000); if (v > 0) { g.P[b.h].m += v; b.c += (v / r) * 1000; if (b.sg === 2) g.P[b.h].hot = (g.P[b.h].hot || 0) + v / r; } }
function hold(R, g, b, id, t) { b.st = 'hold'; b.h = id; b.got = b.c = round(t); b.v++; if (!b.end) light(R, g, b, t); }
function fly(R, g, b, from, to, t, rl = 0) { credit(g, b, t); const [x, y] = from ? where(R, g, from) : [W / 2, 0]; b.st = 'fly'; b.by = from; b.h = to; b.x = +x.toFixed(2); b.y = +y.toFixed(2); b.rl = rl; b.n++; if (b.k === 'f') b.z = min(7, b.z + 1); b.t0 = round(t); b.t1 = round(t + flight(from ? dist(R, g, from, to) : 5, rl)); b.v++; }
/** 打回去、閃開之後炸彈要找誰：丟的人，不在了就找最近的 */
function back(R, g, b, me, to) { const fit = (p) => p && p !== me && g.ps.includes(p) && g.P[p].st !== 'out' && R.on(p); if (fit(to) && dist(R, g, me, to) < RANGE + 2) return to; if (fit(b.by)) return b.by; return g.ps.filter(fit).sort((p, q) => dist(R, g, me, p) - dist(R, g, me, q))[0] || null; }
function blow(R, g, id, x, y, t, far) { const p = g.P[id], [X, Y] = place(R, g, x, y, far ? 2 : 1.6, far ? 3.4 : 3), ms = far ? 1150 : 850; p.bb = [(p.bb?.[0] || p.bn || 0) + 1, X, Y, ms, round(t)]; p.bn = p.bb[0]; p.dz = round(t + ms + 250); p.x = X; p.y = Y; }
function boom(R, g, b, t) {
  credit(g, b, t); g.bombs = g.bombs.filter((q) => q !== b); const h = b.h, p = g.P[h], [x, y] = where(R, g, h), last = g.phase === 'last', r = radius(b), ev = { k: 'boom', id: b.id, b: b.k, pid: h, by: b.by, n: b.n, x: +x.toFixed(2), y: +y.toFixed(2), r };
  if (b.k === 'g') { p.m += GOLD; p.gold++; R.event({ ...ev, m: GOLD, hit: [] }); return; }
  const hit = []; for (const q of g.ps) { const Q = g.P[q]; if (q === h || Q.st !== 'ok' || t < Q.dz - 250) continue; const a = where(R, g, q), d = hypot(a[0] - x, a[1] - y); if (d > r) continue; const v = min(Q.m, round(Q.m * (last ? NEAR / 2 : NEAR))); Q.m -= v; hit.push([q, v]); }
  const v = min(p.m, max(30, round(p.m * (last ? LOSE / 2 : LOSE)))); p.m -= v; p.n++; if (b.by && b.by !== h && g.P[b.by]) { g.P[b.by].kill++; R.stat(b.by, 'boom'); } g.ex++; const down = !last && g.ex >= g.need;
  for (const f of furn(g.seed, g.z)) if (!g.brk.includes(f.i) && gapTo(f, x, y) < max(0.9, r * 0.62)) g.brk.push(f.i);
  if (!last && !down) { const hr = b.k === 'f' ? min(1.35, 0.8 + b.z * 0.07) : 0.85, X = max(hr + 0.3, min(W - hr - 0.3, x)), Y = max(hr + 0.3, min(H - hr - 0.1, y)); if (g.holes.length < 4 && !inHole(g.holes, X, Y, hr * 0.5)) g.holes.push([+X.toFixed(2), +Y.toFixed(2), +hr.toFixed(2)]); g.coins = g.coins.filter((c) => !inHole(g.holes, c.x, c.y, 0.2)); }
  const s = v + hit.reduce((a, q) => a + q[1], 0); if (!down) spill(R, g, s, t, [x, y]); if (last) { p.lf--; if (p.lf <= 0) { drop(g, h, t); ev.out = 1; } } if (p.st === 'hole') { p.st = 'ok'; p.rt = 0; } if (p.st === 'ok') blow(R, g, h, x, y, t, 1); for (const [q] of hit) blow(R, g, q, x, y, t, 0);
  ev.m = v; ev.hit = hit; ev.ex = g.ex; if (last) { ev.lf = p.lf; ev.left = alive(g).length; } R.event(ev);
  if (down) { fall(R, g, t); return; } if (last && check(R, g, t)) return; fill(R, g, t);
}
function fill(R, g, t) { const have = g.bombs.filter((b) => b.k !== 'g').length + g.q.filter((q) => q.k !== 'g').length; for (let i = have, n = want(g); i < n; i++) g.q.push({ t: round(t + 1300 + R.rand() * 700 + (i - have) * 900), k: kind(g) }); }
function fall(R, g, t) { // 整層塌掉。手上的金炸彈直接換成錢
  for (const b of g.bombs) { credit(g, b, t); if (b.k === 'g' && b.st === 'hold') { g.P[b.h].m += GOLD; g.P[b.h].gold++; } } g.bombs = []; g.q = []; g.holes = []; g.coins = []; g.phase = 'rest'; g.t0 = round(t); g.until = round(t + REST);
}
function sky(R, g, t) { g.phase = 'sky'; g.i++; g.t0 = round(t); g.until = round(t + SKYT); g.sg = []; for (const id of g.ps) { const p = g.P[id]; p.bb = null; p.dz = 0; if (p.st === 'hole') p.st = 'ok'; } }
function drop(g, id, t) { const p = g.P[id]; if (p.st === 'out') return; p.st = 'out'; p.lf = 0; p.cd = round(t + 1500); g.rank.push(id); }
function check(R, g, t) { const a = alive(g); if (a.length > (g.ps.length > 1 ? 1 : 0)) return false; const B = BONUS(g.ps.length), o = [...a, ...g.rank.filter((p) => !a.includes(p)).reverse()]; for (const b of g.bombs) credit(g, b, t); g.win = o[0]; g.bon = {}; o.forEach((p, i) => { g.bon[p] = B[i] || 0; g.P[p].m += g.bon[p]; }); g.phase = 'end'; g.t0 = round(t); g.until = round(t + SHOW); g.bombs = []; g.q = []; g.dr = []; return true; }
function finish(R, g) {
  const best = (k, min1 = 1) => { const v = max(...g.ps.map((p) => g.P[p][k] || 0)); return v >= min1 ? [g.ps.filter((p) => (g.P[p][k] || 0) === v).slice(0, 2).map((p) => `{${p}}`).join('、'), v] : null; }, notes = [`撐到最後：{${g.win}}`], a = best('kill'), b = best('bat'), c = best('n'), d = best('gold'), e = best('hot', 6);
  if (a) notes.push(`害最多人被炸：${a[0]}（${a[1]} 次）`); if (c) notes.push(`被炸最多次：${c[0]}（${c[1]} 次）`); if (b) notes.push(`最會打回去：${b[0]}（${b[1]} 次）`); if (e) notes.push(`炸彈紅了還不丟：${e[0]}（${round(e[1])} 秒）`); if (d) notes.push(`搶到最多金炸彈：${d[0]}（${d[1]} 顆）`);
  for (const p of g.ps) { if (g.P[p].bat) R.stat(p, 'hands', g.P[p].bat); if (g.P[p].hot) R.stat(p, 'guts', round(g.P[p].hot * 3)); } R.finish(Object.fromEntries(g.ps.map((p) => [p, g.P[p].m])), { unit: '元', extra: { notes: notes.slice(0, 5) } });
}

/** 接下來最早會發生的事：[時間, 做什麼] */
function next(R, g) {
  let b = [g.until, (t) => (g.phase === 'ready' ? enter(R, g, t) : g.phase === 'rest' ? sky(R, g, t) : g.phase === 'sky' ? enter(R, g, t) : finish(R, g))]; const see = (t, f) => { if (t < b[0]) b = [t, f]; }; if (g.phase !== 'run' && g.phase !== 'last') return b;
  for (const q of g.bombs) {
    if (q.st === 'in') { see(q.t1, (t) => { if (q.k === 'g') { q.st = 'lie'; q.v++; light(R, g, q, t); } else if (g.P[q.h].st === 'out' || !R.on(q.h)) { g.bombs = g.bombs.filter((x) => x !== q); g.q.push({ t: t + 300, k: q.k }); } else hold(R, g, q, q.h, t); }); continue; }
    if (q.sg < 1) see(q.s1, (t) => { credit(g, q, t); q.sg = 1; }); else if (q.sg < 2) see(q.s2, (t) => { credit(g, q, t); q.sg = 2; });
    if (q.st === 'lie') see(q.end, (t) => { g.bombs = g.bombs.filter((x) => x !== q); spill(R, g, GOLD, t, [q.x, q.y]); R.event({ k: 'boom', id: q.id, b: 'g', pid: null, x: q.x, y: q.y, r: 1.75, m: 0, hit: [] }); });
    if (q.st === 'hold') see(max(q.end, q.got + 320), (t) => boom(R, g, q, t)); if (q.st === 'fly') see(q.t1 + 480, (t) => { if (g.P[q.h].st === 'out') { const to = back(R, g, q, q.h); if (to) return fly(R, g, q, q.by, to, t); } hold(R, g, q, q.h, t); });
  }
  for (const q of g.q) see(q.t, (t) => { g.q = g.q.filter((x) => x !== q); make(R, g, q.k, t); });
  for (const id of g.ps) if (g.P[id].st === 'hole') see(g.P[id].rt, (t) => { const p = g.P[id]; p.st = 'ok'; p.rt = 0; const [x, y] = place(R, g, W / 2, H / 2, 0, 6); p.bb = [(p.bn || 0) + 1, x, y, 500, round(t), 1]; p.bn = p.bb[0]; p.x = x; p.y = y; p.dz = round(t + 700); });
  see(g.ct, (t) => { g.ct = round(t + 4200 - min(1800, g.n0 * 120)); if (g.coins.length < 8 + g.n0) coin(R, g, R.rand() < 0.15 ? 30 : 10, t); }); return b;
}

export default {
  min: 2, opts: { len: [1, 2], lv: [1, 2, 3] },
  start(R, g) {
    const t = R.now(), o = R.shuffle(g.ps), n = o.length; g.opt = { len: g.opt.len || 2, lv: g.opt.lv || 2 }; g.seed = R.int(2 ** 30); g.n0 = n; g.i = 0; g.z = 0; g.phase = 'ready'; g.t0 = t; g.until = t + READY; g.brk = []; g.holes = []; g.coins = []; g.bombs = []; g.q = []; g.dr = []; g.sg = []; g.rank = []; g.win = null; g.bon = null; g.ex = 0; g.need = needOf(0, n, g.opt.len); g.did = 0; g.ct = 0; g.P = {};
    const E = env(g); o.forEach((id, i) => { const a = (i / n) * 2 * PI + 0.5; let x = W / 2 + cos(a) * 3.4, y = H / 2 + 0.2 + sin(a) * 1.9; if (!clear(E, x, y)) [x, y] = place(R, g, x, y, 0.3, 1.4); g.P[id] = fresh(+x.toFixed(2), +y.toFixed(2)); });
  },
  late(R, g, pid) { if (g.ps.includes(pid)) return; g.ps.push(pid); const t = R.now(), [x, y] = place(R, g, W / 2, H / 2, 0, 5), p = (g.P[pid] = fresh(x, y)); p.cnt = min(...g.ps.map((q) => g.P[q].cnt)); if (g.phase === 'last' || g.phase === 'end') { p.st = 'out'; p.cd = t; g.rank.unshift(pid); } },
  gone(R, g, pid) {
    const p = g.P[pid], t = R.now(); if (!p || g.phase === 'end') return; for (const b of g.bombs) if (b.h === pid && b.st !== 'in') { const to = back(R, g, b, pid); if (to && b.k !== 'g') fly(R, g, b, pid, to, t); else if (b.k === 'g') { const [x, y] = where(R, g, pid); credit(g, b, t); b.st = 'lie'; b.x = x; b.y = y; b.v++; } }
    if (g.phase === 'last' && p.st !== 'out') { drop(g, pid, t); if (!check(R, g, t)) fill(R, g, t); }
  },
  act(R, g, pid, m) {
    const now = R.now(); this.tick(R, g, now); if (R.s.phase !== 'play' || !g.ps.includes(pid)) return; const p = g.P[pid], run = g.phase === 'run' || g.phase === 'last';
    if (m.k === 'sky') { const c = g.phase === 'sky' && p.st !== 'out' && Number.isInteger(m.i) ? skyCoins(g.seed, g.i, g.n0)[m.i] : null; if (!c || g.sg.includes(m.i) || now - g.t0 < c[1] - 300) return; g.sg.push(m.i); p.m += c[2]; R.event({ k: 'sky', pid, i: m.i }); return; } if (!run) return;
    if (m.k === 'wat') { if (p.st !== 'out' || now < (p.cd || 0) || !Number.isFinite(m.x) || !Number.isFinite(m.y)) return; p.cd = round(now + 2600 + 300 * g.rank.length); g.dr = g.dr.filter((d) => now - d.t < 1500); g.dr.push({ id: ++g.did, t: round(now + 800), x: +max(0, min(W, m.x)).toFixed(2), y: +max(0, min(H, m.y)).toFixed(2), by: pid }); return; }
    if (p.st !== 'ok') return; const b = Number.isInteger(m.b) ? g.bombs.find((q) => q.id === m.b) : null, mine = g.bombs.find((q) => q.st === 'hold' && q.h === pid);
    if (m.k === 'coin') { const c = g.coins.find((q) => q.i === m.i); if (!c) return; g.coins = g.coins.filter((q) => q !== c); p.m += c.v; R.event({ k: 'coin', pid, i: c.i, v: c.v }); }
    if (m.k === 'thr') { const q = g.P[m.to]; if (!b || b !== mine || b.v !== m.v || b.k === 'g' || now >= b.end || !q || m.to === pid || q.st === 'out' || now < q.dz - 150 || dist(R, g, pid, m.to) > RANGE + 2) return; fly(R, g, b, pid, m.to, now); }
    if (b && b.st === 'fly' && b.h === pid && b.v === m.v) {
      if (m.k === 'got') { hold(R, g, b, pid, now); }
      if (m.k === 'bat' || m.k === 'dge') { const to = now < b.end + 2600 ? back(R, g, b, pid, m.k === 'bat' ? m.to : null) : null; if (!to) return hold(R, g, b, pid, now); const rl = m.k === 'bat' ? b.rl + 1 : b.rl; let v = 0; if (m.k === 'bat') { v = 5 * min(3, rl); p.m += v; p.bat++; } const from = b.by; fly(R, g, b, pid, to, now, rl); R.event({ k: m.k, pid, by: from, to, n: rl, m: v, id: b.id }); }
    }
    if (m.k === 'take' && b?.k === 'g' && b.st === 'lie' && !mine) { const a = where(R, g, pid); if (hypot(a[0] - b.x, a[1] - b.y) < 2) { hold(R, g, b, pid, now); R.event({ k: 'take', pid, id: b.id }); } }
    if (m.k === 'ram') {
      const q = typeof m.pid === 'string' && m.pid !== pid && g.ps.includes(m.pid) ? g.P[m.pid] : null; if (!q || q.st !== 'ok' || now < q.dz - 250 || now - (p.hit || 0) < 220 || dist(R, g, pid, m.pid) > 2.8) return; p.hit = now; q.hb = [(q.hb?.[0] || 0) + 1, pid, +(Number(m.a) || 0).toFixed(2)];
      const his = g.bombs.find((x) => x.st === 'hold' && x.h === m.pid); let x = null, to = null; if (his?.k === 'g' && !mine) { x = his; to = pid; } else if (mine && mine.k !== 'g' && !his) { x = mine; to = m.pid; } else if (his && his.k !== 'g' && !mine) { x = his; to = pid; } if (x && now < x.im) x = null;
      if (x) { const from = x.h; credit(g, x, now); x.by = from; x.n++; x.rl = 0; if (x.k === 'f') x.z = min(7, x.z + 1); hold(R, g, x, to, now); x.im = round(now + 800); } R.event({ k: 'ram', by: pid, pid: m.pid, b: x?.k || null, id: x?.id, to });
    }
    if (m.k === 'hole' && g.holes.length) { const v = min(p.m, HOLEFEE); p.m -= v; p.st = 'hole'; p.rt = round(now + 1300); p.fell = (p.fell || 0) + 1; R.event({ k: 'hole', pid, m: v }); }
    if (m.k === 'wet') { const d = g.dr.find((q) => q.id === m.id); if (d && !d.hit && now >= d.t - 200) { d.hit = pid; p.wt = round(now + 1900); R.event({ k: 'wet', pid, by: d.by }); } }
  },
  wake(R, g) { return next(R, g)[0]; },
  tick(R, g, now) { for (let n = 0; n < 200 && R.s.phase === 'play' && R.s.g === g; n++) { const [t, f] = next(R, g); if (t > now) return; f(t); } },
  view(R, g) { const { ps, phase, opt, seed, n0, i, z, t0, until, P, brk, holes, coins, bombs, dr, sg, rank, ex, need, win, bon } = g; return { ps, phase, opt, seed, n0, i, z, t0, until: until > 8e15 ? 0 : until, P, brk, holes, coins, sg, dr, rank, ex, need, win, bon, bombs: bombs.map(({ end, s1, s2, ...b }) => b) }; },
};
