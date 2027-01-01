// 史萊姆末班車：在一列很長的電車裡左右跑，數指定的乘客有幾隻。一路坐到終點，乘客會留在車上，每一段多一種狀況。
// 乘客和答案由種子算出來，在 train-sim.js。每個人數到幾隻只有自己看得到，公布答案時才給大家看。
import { trip, PLAN } from './train-sim.js';

export const CARD = 7500, LOCK = 7000, ROLL = 3200, WAIT = 9000, BIG = 3000; // 看題目、填答案、抽題目、搗亂要等多久、變大多久
/** 公布答案：第幾毫秒開始數、每隻隔多久、總共多久 */
export const beat = (n) => { const e = Math.max(230, Math.min(460, 4600 / n)); return { at: 1500, e, done: 1500 + n * e + 500, ms: 1500 + n * e + 5200 }; };
/** 差幾隻拿幾分 */
export const points = (v, ans) => (v ? [10, 7, 5, 3][Math.abs(v - ans)] ?? 1 : 0);
export const legs = (g) => trip(g.seed, g.opt?.len ?? g.len, g.opt?.lv ?? g.lv);
/** 這一段考的是第幾種（平常只有一種） */
export const asked = (g) => g.pick ?? 0;

function card(R, g, i) {
  g.i = i; g.phase = 'card'; g.t0 = R.now(); g.until = g.t0 + CARD + (i ? 0 : 1500); g.ok = []; g.pick = null; g.res = null; g.puff = {};
  for (const p of g.ps) g.n[p] = [0, 0, 0];
}
function next(R, g) {
  const L = legs(g)[g.i], now = R.now();
  if (g.phase === 'card') { g.phase = 'ride'; g.t0 = now; g.until = now + L.ms; g.ok = []; return; }
  if (g.phase === 'ride') { g.phase = 'lock'; g.ok = []; g.pick = R.int(L.q.length); g.t0 = now + (L.many ? ROLL : 0); g.until = g.t0 + LOCK; return; }
  if (g.phase === 'lock') {
    const ans = L.ids[g.pick].length, row = {}, hit = g.ps.filter((p) => g.n[p]?.[g.pick] === ans);
    for (const p of g.ps) { const v = g.n[p]?.[g.pick] || 0, only = hit.length === 1 && hit[0] === p && g.ps.length > 2 ? 3 : 0, d = (points(v, ans) + only) * (L.x || 1); row[p] = { v, d, only }; g.score[p] = (g.score[p] || 0) + d; g.err[p] = (g.err[p] || 0) + Math.abs(v - ans); if (v === ans) { g.hit[p] = (g.hit[p] || 0) + 1; R.stat(p, 'count'); } if (v && (!g.worst || Math.abs(v - ans) > Math.abs(g.worst[1]))) g.worst = [p, v - ans]; }
    g.res = { ans, row }; g.phase = 'show'; g.t0 = now; g.until = now + beat(ans).ms; return;
  }
  if (g.i + 1 < legs(g).length) return card(R, g, g.i + 1);
  const notes = [], top = (o) => Object.entries(o).filter(([p]) => g.ps.includes(p)).sort((a, b) => b[1] - a[1])[0], h = top(g.hit), u = top(g.naughty);
  if (h) notes.push(`數得最準：{${h[0]}}，完全猜中 ${h[1]} 次`); if (u) notes.push(`最愛搗亂：{${u[0]}}，搗亂了 ${u[1]} 次`); if (g.worst && Math.abs(g.worst[1]) > 2) notes.push(`差最多的一次：{${g.worst[0]}}${g.worst[1] > 0 ? '多' : '少'}數了 ${Math.abs(g.worst[1])} 隻`);
  R.finish(Object.fromEntries(g.ps.map((p) => [p, g.score[p] || 0])), { extra: { notes } });
}
const int = (v, a) => (Number.isInteger(v) ? Math.max(0, Math.min(a, v)) : 0);

export default {
  min: 1, opts: { len: [1, 2], lv: [1, 2, 3] },
  start(R, g) {
    g.opt = { len: PLAN[g.opt.len] ? g.opt.len : 2, lv: g.opt.lv || 2 }; g.seed = 1 + R.int(2e9); g.of = PLAN[g.opt.len].length; g.n = {}; g.score = {}; g.err = {}; g.hit = {}; g.naughty = {}; for (const p of g.ps) g.score[p] = 0; card(R, g, 0);
  },
  late(R, g, pid) { if (!g.ps.includes(pid)) { g.ps.push(pid); g.score[pid] = 0; } g.n[pid] ??= [0, 0, 0]; },
  act(R, g, pid, m) {
    if (!g.ps.includes(pid)) return; const now = R.now();
    if (m.k === 'n' && Array.isArray(m.v) && (g.phase === 'ride' || (g.phase === 'lock' && !g.ok.includes(pid)))) g.n[pid] = [0, 1, 2].map((i) => int(m.v[i], 99));
    if (m.k === 'ok' && (g.phase === 'card' || (g.phase === 'lock' && now >= g.t0)) && !g.ok.includes(pid)) { g.ok.push(pid); this.gone(R, g); }
    if (m.k === 'puff' && g.phase === 'ride' && now - (g.puff[pid] ?? -1e9) >= WAIT - 400) { g.puff[pid] = now; g.naughty[pid] = (g.naughty[pid] || 0) + 1; R.event({ k: 'puff', pid, n: int(m.n, 99) }); }
  },
  /** 大家都按好了就不用等 */
  gone(R, g) { if (['card', 'lock'].includes(g.phase) && g.ps.every((p) => g.ok.includes(p) || !R.on(p))) g.until = Math.min(g.until, R.now() + 500); },
  tick(R, g) { next(R, g); },
  view(R, g, pid) { return { ps: g.ps, phase: g.phase, t0: g.t0, until: g.until, i: g.i, of: g.of, seed: g.seed, len: g.opt.len, lv: g.opt.lv, n: g.n[pid] || null, ok: g.ok, pick: g.pick, puff: g.puff, score: g.score, res: g.res }; },
};
