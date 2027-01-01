// 三秒史萊姆：所有手機同時玩同一個小挑戰，手機自己判定，只回傳結果。
export const MICRO = {
  react: 4200, lights: 4200, catch: 3000, pair: 4600, simon: 5600, spin: 4400, slice: 3800,
  bubbles: 4000, green: 4000, swipe: 2600, hold: 3600, hands: 3000, count: 3600, odd: 3800, math: 3800,
  order: 4600, stroop: 3000, mash: 4000, stop: 4000, drag: 3400, memory: 4400, big: 3000, wipe: 4800, rps: 3000,
};
const SPEED = [1, 0.88, 0.78, 0.7];
const TOTAL = 12;
const CUE = 1700, LAG = 1000, SHOW = 2600;

function nextRound(R, g) {
  g.round++;
  if (!g.bag.length) g.bag = R.shuffle(Object.keys(MICRO));
  g.mg = g.bag.pop();
  g.lvl = Math.min(3, Math.floor((g.round - 1) / 3));
  g.seed = R.int(1e9);
  g.dur = Math.round(MICRO[g.mg] * SPEED[g.lvl]);
  g.at = R.now() + (g.round === 1 ? CUE + 900 : CUE);
  g.res = {};
  g.phase = 'play';
  g.until = g.at + g.dur + LAG;
}

function closeRound(R, g) {
  g.phase = 'show';
  g.until = R.now() + SHOW;
}

function maybeClose(R, g) {
  if (g.phase === 'play' && g.ps.filter((p) => R.on(p)).every((p) => g.res[p])) closeRound(R, g);
}

export default {
  min: 1,
  start(R, g) {
    g.round = 0; g.score = {}; g.bag = R.shuffle(Object.keys(MICRO));
    for (const p of g.ps) g.score[p] = 0;
    nextRound(R, g);
  },
  late(R, g, pid) { if (!g.ps.includes(pid)) { g.ps.push(pid); g.score[pid] = 0; } },
  gone(R, g) { maybeClose(R, g); },
  act(R, g, pid, m) {
    if (m.k !== 'res' || m.round !== g.round || g.phase !== 'play' || g.res[pid] || !g.ps.includes(pid)) return;
    if (R.now() < g.at) return;
    const ms = Math.max(0, Math.min(g.dur, Number(m.ms) || 0));
    let pts = 0;
    if (m.ok) pts = Math.round(50 + 50 * (1 - ms / g.dur));
    if (g.round > TOTAL - 3) pts *= 2;
    g.res[pid] = { ok: !!m.ok, pts };
    g.score[pid] += pts; R.stat(pid, m.ok ? 'fast' : 'flop');
    maybeClose(R, g);
  },
  tick(R, g) {
    if (g.phase === 'play') closeRound(R, g);
    else if (g.round >= TOTAL) R.finish(g.score);
    else nextRound(R, g);
  },
  view(R, g, pid) {
    const show = g.phase === 'show';
    return {
      ps: g.ps, phase: g.phase, round: g.round, total: TOTAL, mg: g.mg, lvl: g.lvl, seed: g.seed, at: g.at, dur: g.dur, until: g.until,
      score: g.score, done: Object.keys(g.res).length, fin: Object.keys(g.res), mine: g.res[pid] || null, res: show ? g.res : null, dbl: g.round > TOTAL - 3,
    };
  },
};
