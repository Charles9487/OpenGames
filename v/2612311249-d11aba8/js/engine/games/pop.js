// 打爆史萊姆：輪流打氣，貪心的人分數高，打爆的人扣分。
const TURN = 9000;
const gain = (k) => 5 + 5 * k; // 同一輪第 k 下：10、15、20…

function roundSetup(R, g) {
  g.round++;
  const n = g.ps.filter((p) => R.on(p)).length || 1;
  const lo = Math.max(5, n + 2), hi = Math.max(14, n * 2 + 8);
  g.burst = lo + R.int(hi - lo + 1);
  g.max = hi;
  g.pumps = 0;
  g.phase = 'turn';
  setTurn(R, g, g.turn);
}

function setTurn(R, g, idx) {
  const n = g.ps.length;
  for (let i = 0; i < n; i++) {
    const j = (idx + i) % n;
    if (R.on(g.ps[j])) { g.turn = j; break; }
  }
  g.mine = 0; g.pot = 0;
  g.until = R.now() + TURN;
}

function pump(R, g) {
  const pid = g.ps[g.turn];
  g.pumps++; g.mine++;
  if (g.pumps >= g.burst) {
    g.phase = 'boom';
    g.victim = pid;
    g.lost = g.pot + 40;
    g.score[pid] -= 40; R.stat(pid, 'boom');
    g.until = R.now() + 4200;
    R.event({ k: 'boom', pid });
  } else {
    g.pot += gain(g.mine);
    R.event({ k: 'pump', pid, n: g.pumps });
  }
}

function pass(R, g) {
  const pid = g.ps[g.turn];
  g.score[pid] += g.pot; R.stat(pid, 'guts', g.pot, true);
  R.event({ k: 'bank', pid, pts: g.pot });
  setTurn(R, g, g.turn + 1);
}

export default {
  min: 2,
  start(R, g) {
    g.ps = R.shuffle(g.ps);
    g.round = 0; g.total = g.ps.length <= 4 ? 4 : g.ps.length <= 10 ? 3 : 2; g.turn = 0; g.score = {};
    for (const p of g.ps) g.score[p] = 0;
    roundSetup(R, g);
  },
  late(R, g, pid) { if (!g.ps.includes(pid)) { g.ps.push(pid); g.score[pid] = 0; } },
  gone(R, g, pid) {
    if (g.phase === 'turn' && g.ps[g.turn] === pid) { if (g.mine) pass(R, g); else setTurn(R, g, g.turn + 1); }
  },
  act(R, g, pid, m) {
    if (g.phase !== 'turn' || g.ps[g.turn] !== pid) return;
    if (m.k === 'pump') pump(R, g);
    if (m.k === 'pass' && g.mine > 0) pass(R, g);
  },
  tick(R, g) {
    if (g.phase === 'turn') {
      if (!g.ps.some((p) => R.on(p))) { g.until = R.now() + TURN; return; }
      if (g.mine === 0) pump(R, g);
      if (g.phase === 'turn') pass(R, g);
    } else if (g.round >= g.total) R.finish(g.score);
    else { g.turn = g.ps.indexOf(g.victim); roundSetup(R, g); }
  },
  view(R, g) {
    return {
      ps: g.ps, phase: g.phase, round: g.round, total: g.total, who: g.ps[g.turn], pumps: g.pumps, max: g.max, mine: g.mine, pot: g.pot,
      next: gain(g.mine + 1), until: g.until, score: g.score, victim: g.phase === 'boom' ? g.victim : null, lost: g.lost,
    };
  },
};
