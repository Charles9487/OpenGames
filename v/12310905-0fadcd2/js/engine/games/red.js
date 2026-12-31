// 一二三史萊姆：怪獸睡著時搖手機前進，睜眼時還在動就退後。
const GOAL = 100, LEN = 100000, LEAD = 700, PENALTY = 25;

function flip(R, g) {
  // 狀態切換提早 LEAD 毫秒公布，讓每支手機在同一刻切換
  g.prev = g.seg;
  g.seg = g.nextSeg;
  const asleep = !g.seg.awake;
  const stay = asleep ? 2600 + R.int(4200) : 2200 + R.int(1600);
  // 睡著時偶爾假裝要醒：眼睛動一下又睡回去
  if (asleep && g.seg.n > 1 && stay > 3200 && R.rand() < 0.5) g.seg.fake = g.seg.at + 900 + R.int(stay - 2300);
  g.nextSeg = { awake: asleep, at: g.seg.at + stay, n: g.seg.n + 1 };
  g.until = g.nextSeg.at - LEAD;
}

function end(R, g) {
  const s = {};
  g.done.forEach((p, i) => { s[p] = 200 - i * 10; });
  for (const p of g.ps) if (!(p in s)) s[p] = Math.round(g.pos[p]);
  R.finish(s, { extra: { done: g.done } });
}

export default {
  min: 1,
  start(R, g) {
    g.pos = {}; g.done = []; g.caught = {}; g.mode = {};
    for (const p of g.ps) g.pos[p] = 0;
    g.t0 = R.now() + 4000;
    g.seg = { awake: true, at: R.now(), n: 0 };
    g.prev = g.seg;
    g.nextSeg = { awake: false, at: g.t0, n: 1 };
    g.until = g.t0 - LEAD;
    g.phase = 'run';
  },
  late(R, g, pid) { if (!g.ps.includes(pid)) { g.ps.push(pid); g.pos[pid] = 0; } },
  act(R, g, pid, m) {
    if (!g.ps.includes(pid) || g.done.includes(pid)) return;
    if (m.k === 'run') {
      const add = Math.max(0, Math.min(8, Number(m.d) || 0)); // 每次回報最多前進 8，避免灌水
      if (R.now() < g.t0) return;
      g.pos[pid] = Math.min(GOAL, g.pos[pid] + add);
      if (g.pos[pid] >= GOAL) {
        g.done.push(pid);
        R.event({ k: 'goal', pid, n: g.done.length });
        const need = g.ps.length <= 2 ? g.ps.length : Math.max(3, Math.ceil(g.ps.length / 2));
        if (g.done.length >= Math.min(need, g.ps.filter((p) => R.on(p)).length)) end(R, g);
      }
    }
    if (m.k === 'caught' && R.now() >= g.t0 && g.caught[pid] !== m.n) {
      g.caught[pid] = m.n;
      g.pos[pid] = Math.max(0, g.pos[pid] - PENALTY);
      R.stat(pid, 'caught');
      R.event({ k: 'caught', pid });
    }
  },
  wake(R, g) { return Math.min(g.until, g.t0 + LEN); },
  tick(R, g, now) {
    if (now >= g.t0 + LEN) return end(R, g);
    flip(R, g);
  },
  view(R, g) {
    return { ps: g.ps, phase: g.phase, pos: g.pos, done: g.done, segs: [g.prev, g.seg], t0: g.t0, end: g.t0 + LEN, goal: GOAL };
  },
};
