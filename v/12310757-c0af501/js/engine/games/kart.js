// 史萊姆甩尾盃：道具賽車。每支手機自己跑自己的車（零延遲），引擎只管道具、名次和積分。
export const SIZE = 120, N = 480; // 世界 120×120，每條賽道取樣 480 點
export const KARTS = {
  even: { n: '均衡', d: '什麼都還可以', max: 1, acc: 1, turn: 1, drift: 1 }, fast: { n: '極速', d: '直線最快，過彎較笨', max: 1.028, acc: 0.8, turn: 0.92, drift: 1 },
  zip: { n: '爆衝', d: '被打到後恢復最快', max: 0.985, acc: 1.5, turn: 1, drift: 1 }, slide: { n: '甩尾', d: '集氣最快，直線稍慢', max: 0.985, acc: 1, turn: 1.07, drift: 1.5 },
};
export const ITEM = {
  jet: { n: '噴射' }, jet3: { n: '三連噴射' }, goo: { n: '黏液陷阱' }, seek: { n: '追追球' }, bub: { n: '護身泡泡' }, tea: { n: '奶茶潑臉' }, hot: { n: '辣椒衝刺' }, sneeze: { n: '大噴嚏' }, rocket: { n: '衝天炮' },
};
// p：中心線控制點；w：半寬；mob：來回橫越的障礙 [位置比例, 週期]；ice：結冰路段；pad：加速板 [位置比例, 左右偏移]；box：道具箱那排的位置比例
export const TRACKS = [
  { name: '夜市環道', theme: 0, w: 5.2, p: [[18, 62], [18, 30], [34, 14], [66, 18], [100, 16], [106, 42], [84, 52], [62, 44], [46, 58], [58, 76], [92, 72], [106, 92], [88, 108], [46, 104], [22, 92]],  pad: [[0.08, 0], [0.43, -2], [0.78, 1.5]], box: [0.16, 0.5, 0.82], mob: [[0.3, 2600]] },
  { name: '海灘髮夾彎', theme: 1, w: 4.9, p: [[14, 34], [14, 74], [18, 102], [36, 106], [42, 86], [38, 54], [50, 38], [64, 54], [60, 88], [72, 106], [88, 92], [84, 58], [100, 42], [106, 18], [82, 10], [52, 16], [28, 10]],  pad: [[0.05, 1.5], [0.36, 0], [0.86, -1.5]], box: [0.12, 0.42, 0.74], mob: [[0.22, 2300], [0.62, 2900]] },
  { name: '雪山蛇道', theme: 2, w: 4.7, p: [[60, 110], [24, 108], [10, 88], [26, 72], [52, 80], [66, 66], [48, 50], [18, 52], [10, 30], [28, 12], [54, 24], [78, 10], [106, 18], [104, 46], [82, 52], [86, 74], [108, 86], [96, 108]],  pad: [[0.04, 0], [0.46, 1.5], [0.7, -1]], box: [0.14, 0.4, 0.66, 0.9], mob: [[0.55, 2500]], ice: [[0.2, 0.34], [0.74, 0.86]] },
  { name: '霓虹高架', theme: 3, w: 4.6, p: [[60, 14], [96, 12], [110, 32], [92, 46], [68, 38], [54, 52], [74, 66], [106, 64], [108, 92], [84, 106], [64, 90], [42, 106], [14, 100], [12, 74], [34, 66], [32, 44], [10, 34], [22, 12]],  pad: [[0.07, 0], [0.33, 0], [0.58, 1.5], [0.8, -1.5]], box: [0.18, 0.44, 0.7, 0.92], mob: [[0.25, 2100], [0.5, 2700], [0.87, 2400]] },
];
const made = new Map();
/** 賽道取樣：每點 [x, y, 方向]，長度平均 */
export function track(i) {
  if (made.has(i)) return made.get(i); const P = TRACKS[i].p, n = P.length, raw = []; const at = (k) => P[((k % n) + n) % n];
  for (let k = 0; k < n; k++) for (let s = 0; s < 40; s++) { const t = s / 40, [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)], f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); raw.push([f(0), f(1)]); }
  let len = 0; const L = [0]; for (let k = 1; k <= raw.length; k++) { const a = raw[k - 1], b = raw[k % raw.length]; len += Math.hypot(b[0] - a[0], b[1] - a[1]); L.push(len); }
  const out = []; let j = 0; for (let k = 0; k < N; k++) { const s = (k / N) * len; while (L[j + 1] < s) j++; const f = (s - L[j]) / (L[j + 1] - L[j] || 1), a = raw[j], b = raw[(j + 1) % raw.length]; out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 0]); }
  out.forEach((p, k) => { const q = out[(k + 1) % N], r = out[(k - 1 + N) % N]; p[2] = Math.atan2(q[1] - r[1], q[0] - r[0]); }); const o = { pts: out, len }; made.set(i, o); return o;
}
export const point = (T, frac, off = 0) => { const [x, y, a] = T.pts[Math.round((((frac % 1) + 1) % 1) * N) % N]; return [x - Math.sin(a) * off, y + Math.cos(a) * off, a]; };
/** 起跑格：排在起跑線後面，兩兩一排 */
export const grid = (T, i) => point(T, 1 - (2.4 + Math.floor(i / 2) * 2.6 + (i % 2) * 1.2) / T.len, i % 2 ? 2 : -2);
export const boxes = (i) => TRACKS[i].box.flatMap((f) => [-3, -1, 1, 3].map((o) => point(track(i), f, o * (TRACKS[i].w / 5) * 1.02)));

export const LAPS = 3, PTS = [10, 8, 6, 5, 4, 3, 2, 1];
const COUNT = 6000, SHOW = 9000, PICK = 15000, GRACE = 25000, MAX = 180000;
// 名次越後面，拿到越強的道具
const ODDS = [
  { goo: 5, bub: 4, jet: 2 }, { goo: 3, bub: 2, jet: 4, seek: 3, tea: 1 }, { jet: 3, seek: 4, tea: 3, jet3: 2, hot: 1 }, { jet3: 4, seek: 3, tea: 2, hot: 3, sneeze: 2, rocket: 1 }, { jet3: 3, hot: 4, sneeze: 3, rocket: 4 },
];
function roll(R, rank, n) { const k = n <= 1 ? 2 : Math.round((rank / (n - 1)) * 4), o = ODDS[Math.max(0, Math.min(4, k))], sum = Object.values(o).reduce((a, b) => a + b, 0); let x = R.rand() * sum; for (const [i, w] of Object.entries(o)) if ((x -= w) < 0) return i; return 'jet'; }

function lineup(R, g, t) { // 前一場成績差的排前面
  g.race++; g.track = g.order[(g.race - 1) % g.order.length]; g.phase = 'count'; g.t0 = t + COUNT; g.until = g.t0; const ps = R.shuffle(g.ps).sort((a, b) => g.score[a] - g.score[b]);
  g.slot = Object.fromEntries(ps.map((p, i) => [p, i])); g.box = {}; g.goo = []; g.shots = []; g.fin = {}; g.prog = {}; g.have = {}; g.fx = []; g.endAt = null;
}
function close(R, g, t) {
  g.phase = 'show'; g.until = t + SHOW; const ps = g.ps.filter((p) => R.on(p) || g.fin[p] != null || g.prog[p]); const o = [...ps].sort((a, b) => (g.fin[a] ?? 1e9) - (g.fin[b] ?? 1e9) || (g.prog[b] || 0) - (g.prog[a] || 0)); g.res = o; g.gain = {};
  o.forEach((p, i) => { g.gain[p] = PTS[i] ?? 1; g.score[p] += g.gain[p]; if (!i) { g.win[p] = (g.win[p] || 0) + 1; } }); for (const [p, ms] of Object.entries(g.fin)) if (!g.best || ms < g.best[1]) g.best = [p, ms, g.track];
}
const fmt = (ms) => `${Math.floor(ms / 60000)}:${String(((ms % 60000) / 1000).toFixed(2)).padStart(5, '0')}`;
function finish(R, g) { const notes = [`跑了 ${g.race} 條賽道`]; if (g.best) notes.push(`最快單場：{${g.best[0]}} ${fmt(g.best[1])}（${TRACKS[g.best[2]].name}）`); const h = Object.entries(g.hits).sort((a, b) => b[1] - a[1])[0]; if (h) notes.push(`最愛陷害人：{${h[0]}}（打中 ${h[1]} 次）`); R.finish(g.score, { extra: { notes } }); }
function phase(R, g, t) {
  if (g.phase === 'pick') lineup(R, g, t); else if (g.phase === 'count') { g.phase = 'race'; g.until = t + MAX; } else if (g.phase === 'race') close(R, g, t); else if (g.race >= g.races) finish(R, g); else lineup(R, g, t);
}
const racing = (R, g) => g.ps.filter((p) => R.on(p) && g.fin[p] == null);

export default {
  min: 1, opts: { len: [2, 4], sp: [1, 2] },
  start(R, g) { g.races = g.opt.len || 4; g.order = R.shuffle([1, 2, 3]); g.order.unshift(0); g.race = 0; g.kart = {}; g.score = {}; g.win = {}; g.hits = {}; g.best = null; for (const p of g.ps) g.score[p] = 0; g.phase = 'pick'; g.until = R.now() + PICK; g.id = 0; },
  late(R, g, pid) { if (g.ps.includes(pid)) return; g.ps.push(pid); g.score[pid] = 0; if (g.slot) g.slot[pid] = Object.keys(g.slot).length; },
  gone(R, g) { if (g.phase === 'race' && Object.keys(g.fin).length && !racing(R, g).length) close(R, g, R.now()); if (g.phase === 'pick' && g.ps.every((p) => g.kart[p] || !R.on(p))) lineup(R, g, R.now()); },
  act(R, g, pid, m) {
    const now = R.now(); this.tick(R, g, now); if (R.s.phase !== 'play' || !g.ps.includes(pid)) return; const num = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0));
    if (m.k === 'kart' && KARTS[m.v] && (g.phase === 'pick' || g.phase === 'show')) { g.kart[pid] = m.v; if (g.phase === 'pick' && g.ps.every((p) => g.kart[p] || !R.on(p))) lineup(R, g, now); return; }
    if (g.phase !== 'race') return;
    if (m.k === 'box' && Number.isInteger(m.i) && !(g.box[m.i] > now)) { g.box[m.i] = now + 4500; if (!g.have[pid] && g.fin[pid] == null) { const it = roll(R, num(m.r, 0, 20), racing(R, g).length); g.have[pid] = it; R.env.send(pid, { t: 'e', k: 'item', it }); } }
    if (m.k === 'use' && g.have[pid]) {
      const it = g.have[pid]; delete g.have[pid]; const x = num(m.x, 0, SIZE), y = num(m.y, 0, SIZE), to = g.ps.includes(m.to) ? m.to : null, ahead = (Array.isArray(m.a) ? m.a : []).filter((p) => g.ps.includes(p) && p !== pid && g.fin[p] == null);
      if (it === 'goo') { g.goo.push({ id: ++g.id, x, y, by: pid }); if (g.goo.length > 24) g.goo.shift(); }
      if (it === 'seek' && to) { const d = num(m.d, 0, 1.5), t = now + 1300 + Math.min(2400, d * 9000); g.shots = [...g.shots.filter((s) => s.t > now - 500), { id: ++g.id, by: pid, to, t0: now, t }]; }
      if ((it === 'tea' || it === 'sneeze') && ahead.length) g.fx = [...g.fx.filter((f) => now - f.t < 9000), { id: ++g.id, k: it, t: now, by: pid, to: ahead }];
      R.event({ k: 'used', pid, it, to: it === 'seek' ? to : null });
    }
    if (m.k === 'hit') { // 被打到由自己的手機回報
      if (m.goo) g.goo = g.goo.filter((q) => q.id !== m.goo); const by = g.ps.includes(m.by) ? m.by : null; if (by && by !== pid && !m.ok) { g.hits[by] = (g.hits[by] || 0) + 1; R.stat(by, 'boom'); } R.event({ k: 'bang', pid, by, w: String(m.w || '').slice(0, 8), ok: !!m.ok });
    }
    if (m.k === 'p') g.prog[pid] = num(m.v, 0, LAPS + 1);
    if (m.k === 'fin' && g.fin[pid] == null && now - g.t0 > 15000) { g.fin[pid] = num(m.ms, 15000, now - g.t0); g.prog[pid] = LAPS; R.event({ k: 'goal', pid, n: Object.keys(g.fin).length }); if (g.endAt == null) { g.endAt = now + GRACE; g.until = Math.min(g.until, g.endAt); } if (!racing(R, g).length) { g.until = now + 1500; } }
  },
  wake(R, g) { return g.until; },
  tick(R, g, now) { for (let n = 0; n < 20 && R.s.phase === 'play' && now >= g.until; n++) phase(R, g, g.until); },
  view(R, g, pid) { const { ps, phase, race, races, track, until, t0, slot, kart, score, box, goo, shots, fx, fin, res, gain, endAt } = g; return { ps, phase, race, races, track: track ?? 0, until, t0: t0 || 0, slot: slot || {}, kart, score, box: box || {}, goo: goo || [], shots: shots || [], fx: fx || [], fin: fin || {}, res: phase === 'show' ? res : null, gain: phase === 'show' ? gain : null, endAt: endAt || null, sp: g.opt.sp || 1, have: g.have?.[pid] || null, win: g.win, last: race >= races }; },
};
