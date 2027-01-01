// 史萊姆趕下班：大家擠同一座樓梯往下逃。走路、掉落、踩到什麼由每支手機自己算（stair-map.js），
// 這裡只管大家要一致的事：現在哪一段、誰的年終多少、誰掉下去、紙箱塌了沒、錢被誰撿走。
// P[pid]：m 年終幾萬、st ok 在跑 down 掉下去等回來 out 出局、sp 第幾次出場、x 出場位置、rt 幾點回來、hb [第幾次, 誰撞的, 方向, 是不是變大撞的]、sb [第幾次, 誰踩的]、n 掉幾次、lf 最後決戰剩幾條命、kill 推下去幾個、st2 踩幾次頭
import { ZONE, READY, REST, SHOW, BACK, BOX, WARN, W, build, plan } from './stair-map.js';

export const LOSE = 5, FULL = 3, LIVES = 2; // 掉下去少 5 萬；整段沒掉下去給 3 萬全勤獎金；最後決戰每人兩條命
/** 最後決戰撐到第幾名多拿幾萬 */
export const BONUS = (n) => (n <= 2 ? [18, 6] : n === 3 ? [20, 12, 5] : [20, 14, 9, 5, 3, 1]);
const maps = new Map();
/** 同一場的樓梯只排一次 */
export const mapOf = (g) => { const k = [g.seed, g.opt.len, g.opt.lv, g.n0].join(); let m = maps.get(k); if (!m) { if (maps.size > 3) maps.clear(); maps.set(k, (m = build(g.seed, g.opt, g.n0))); } return m; };
const alive = (g) => g.ps.filter((p) => g.P[p].st !== 'out');
const fresh = (i, n) => ({ m: 0, st: 'ok', sp: 1, x: +(W * ((i + 1) / (n + 1))).toFixed(2), rt: 0, n: 0, kill: 0, hit: 0, st2: 0, zn: 0 });

function enter(R, g, t) { // 開始往下跑這一段
  const s = plan(g.opt)[g.i], M = mapOf(g); g.z = s.z; g.phase = s.last ? 'last' : 'run'; g.t0 = g.T0 + s.t0; g.until = g.T0 + s.t1; g.brk = {}; g.got = []; g.drops = []; g.full = null;
  g.rain = s.z === 1 && M.rain ? M.rain.map((x) => Math.round(g.T0 + x)) : null; g.dark = s.z === 2 && M.dark ? M.dark.map((x) => Math.round(g.T0 + x)) : null; g.said = {};
  for (const id of g.ps) { const p = g.P[id]; p.zn = 0; p.lf = s.last ? LIVES : 0; if (p.st === 'down' && s.last) back(R, g, id, t); } if (s.last) { for (const id of g.ps) if (!R.on(id)) drop(R, g, id, t); check(R, g, t); }
}
function back(R, g, id, t) { const p = g.P[id]; if (!R.on(id)) { p.rt = t + 2000; return; } Object.assign(p, { st: 'ok', sp: p.sp + 1, x: +(2 + R.rand() * (W - 4)).toFixed(2), rt: 0 }); }
function drop(R, g, id, t) { g.P[id].st = 'out'; g.P[id].lf = 0; g.P[id].cd = t + 1500; if (!g.rank.includes(id)) g.rank.push(id); }
function out(R, g, id, by, why, t) {
  const p = g.P[id], q = by && by !== id ? g.P[by] : null, lose = Math.min(LOSE, p.m); p.m -= lose; p.n++; p.zn++; if (q) { q.m += lose; q.kill++; R.stat(by, 'boom'); }
  if (g.phase === 'last' && --p.lf <= 0) drop(R, g, id, t); else { p.st = 'down'; p.rt = g.phase === 'rest' ? t + 1200 : g.phase === 'last' ? t + 2500 : t + BACK; }
  R.event({ k: 'out', pid: id, by: q ? by : null, why, m: lose, ...(g.phase === 'last' ? { left: alive(g).length, lf: p.lf } : {}) }); check(R, g, t);
}
function check(R, g, t) { if (g.phase !== 'last') return; const a = alive(g); if (a.length > (g.ps.length > 1 ? 1 : 0)) return; end(R, g, a, t); }
function end(R, g, a, t) { // 一起撐到時間到的人算同名次
  const n = g.ps.length, B = BONUS(n); g.win = a.length ? a : g.rank.slice(-1); const rest = g.rank.filter((p) => !g.win.includes(p)).reverse(); g.bon = {}; for (const p of g.win) g.bon[p] = B[0]; rest.forEach((p, i) => { g.bon[p] = B[g.win.length + i] || 0; });
  if (n === 1) g.bon[g.win[0]] = Math.min(25, Math.floor((t - g.t0) / 3000)); for (const [p, v] of Object.entries(g.bon)) g.P[p].m += v; g.phase = 'end'; g.until = t + SHOW; g.t1 = t; g.drops = [];
}
function rest(R, g, t) { // 踩到整層平地，喘口氣
  g.phase = 'rest'; g.t0 = t; g.until = g.T0 + plan(g.opt)[g.i + 1].t0; g.full = g.ps.filter((p) => R.on(p) && !g.P[p].zn); for (const p of g.full) g.P[p].m += FULL; for (const p of g.ps) if (g.P[p].st === 'down') g.P[p].rt = t + 300; g.drops = []; g.dark = g.rain = null;
}
function finish(R, g) {
  const s = Object.fromEntries(g.ps.map((p) => [p, g.P[p].m])), best = (k) => { const v = Math.max(...g.ps.map((p) => g.P[p][k] || 0)); return v ? [g.ps.filter((p) => (g.P[p][k] || 0) === v).slice(0, 2).map((p) => `{${p}}`).join('、'), v] : null; }, notes = [`撐到最後、準時下班：${g.win.slice(0, 3).map((p) => `{${p}}`).join('、')}`];
  const a = best('kill'), b = best('st2'), c = best('n'); if (a) notes.push(`把最多人推下去：${a[0]}（${a[1]} 次）`); if (b) notes.push(`踩最多人的頭：${b[0]}（${b[1]} 次）`); if (c) notes.push(`最常被抓回去加班：${c[0]}（${c[1]} 次）`); for (const p of g.win) R.stat(p, 'boss');
  R.finish(s, { unit: '萬', extra: { notes: notes.slice(0, 4) } });
}
function next(R, g) {
  let b = [g.until, (t) => (g.phase === 'ready' ? enter(R, g, t) : g.phase === 'run' ? rest(R, g, t) : g.phase === 'rest' ? (g.i++, enter(R, g, t)) : g.phase === 'last' ? end(R, g, alive(g), t) : finish(R, g))]; if (g.phase === 'end') return b;
  const see = (t, f) => { if (t < b[0]) b = [t, f]; }; for (const id of g.ps) if (g.P[id].st === 'down') see(g.P[id].rt, (t) => back(R, g, id, t));
  for (const k of ['rain', 'dark']) if (g[k] && !g.said[k]) see(g[k][0], () => { g.said[k] = 1; R.event({ k }); }); return b;
}

export default {
  min: 1, opts: { len: [1, 2], lv: [1, 2, 3] },
  start(R, g) {
    const t = R.now(); g.opt = { len: g.opt.len || 2, lv: g.opt.lv || 2 }; g.seed = R.int(2 ** 30); g.n0 = g.ps.length; g.i = 0; g.z = 0; g.phase = 'ready'; g.t0 = t; g.T0 = g.until = t + READY; g.P = {}; const o = R.shuffle(g.ps); o.forEach((id, i) => { g.P[id] = fresh(i, o.length); });
    g.brk = {}; g.got = []; g.drops = []; g.rank = []; g.win = null; g.bon = null; g.full = null; g.rain = g.dark = null; g.said = {}; g.did = 0;
  },
  late(R, g, pid) { if (g.ps.includes(pid)) return; g.ps.push(pid); const p = (g.P[pid] = { ...fresh(0, 1), zn: 1 }), t = R.now(); if (g.phase === 'last' || g.phase === 'end') { p.st = 'out'; p.cd = t; g.rank.unshift(pid); } else Object.assign(p, { st: 'down', rt: t + 1500 }); },
  gone(R, g, pid) { const p = g.P[pid], t = R.now(); if (!p || p.st === 'out' || g.phase === 'end') return; if (g.phase === 'last') { drop(R, g, pid, t); check(R, g, t); } else { p.zn++; Object.assign(p, { st: 'down', rt: t + 2000 }); } },
  act(R, g, pid, m) {
    const now = R.now(); this.tick(R, g, now); if (R.s.phase !== 'play' || g.phase === 'end' || !g.ps.includes(pid)) return; const p = g.P[pid], M = mapOf(g), t = now - g.T0, other = typeof m.pid === 'string' && g.ps.includes(m.pid) && m.pid !== pid ? g.P[m.pid] : null;
    if (m.k === 'drop') { if (g.phase !== 'last' || p.st !== 'out' || now < (p.cd || 0) || !Number.isFinite(m.x)) return; p.cd = now + 2600 + 500 * g.rank.length; g.drops = g.drops.filter((d) => t - d.t < 3000); g.drops.push({ id: ++g.did, t: Math.round(t), x: +Math.max(0.6, Math.min(W - 0.6, m.x)).toFixed(2), by: pid }); return; }
    if (p.st !== 'ok') return;
    if (m.k === 'take') { const c = Number.isInteger(m.i) ? M.coins[m.i] : null; if (!c || g.got.includes(c.i)) return; g.got.push(c.i); p.m += c.v; R.event({ k: 'got', pid, i: c.i }); }
    if (m.k === 'box') { const q = Number.isInteger(m.i) ? M.plats[m.i] : null; if (q?.k === 'f' && g.brk[q.i] == null) g.brk[q.i] = Math.round(Math.max(t - 400, Math.min(t, Number(m.t) || t)) + BOX); }
    if (m.k === 'hit' && other?.st === 'ok' && now - (p.hit || 0) > 250) { p.hit = now; const d = m.d < 0 ? -1 : 1, big = m.big ? 1 : 0; other.hb = [(other.hb?.[0] || 0) + 1, pid, d, big]; R.event({ k: 'hit', by: pid, pid: m.pid, d, big }); }
    if (m.k === 'stomp' && other?.st === 'ok' && now - (other.sqt || 0) > 1500) { other.sqt = now; const v = Math.min(1, other.m); other.m -= v; p.m += v; p.st2++; other.sb = [(other.sb?.[0] || 0) + 1, pid]; R.event({ k: 'stomp', by: pid, pid: m.pid, m: v }); }
    if (m.k === 'paper') { const d = g.drops.find((x) => x.id === m.id); if (d && !d.hit) { d.hit = pid; if (d.by !== pid && p.m > 0) { p.m--; g.P[d.by].m++; } R.event({ k: 'paper', by: d.by, pid }); } }
    if (m.k === 'out' && (!Number.isInteger(m.sp) || m.sp === p.sp) && g.phase !== 'ready') out(R, g, pid, typeof m.by === 'string' && g.ps.includes(m.by) ? m.by : null, m.why === 'life' ? 'life' : 'fall', now);
  },
  wake(R, g) { return next(R, g)[0]; },
  tick(R, g, now) { for (let n = 0; n < 200 && R.s.phase === 'play'; n++) { const [t, f] = next(R, g); if (t > now) return; f(t); } },
  view(R, g) { const { ps, phase, opt, seed, n0, i, z, T0, t0, until, t1, P, brk, got, drops, rank, win, bon, full, rain, dark } = g; return { ps, phase, opt, seed, n0, i, z, T0, t0, until, t1, P, brk, got, drops, rank, win: phase === 'end' ? win : null, bon: phase === 'end' ? bon : null, full, rain, dark }; },
};
export { ZONE, WARN };
