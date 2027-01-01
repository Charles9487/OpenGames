// 史萊姆吊臂拼臉的電腦成員。跟真人一樣只推自己那個方向，用同一套吊臂（face-sim.js），對準了才按「放」。
import { STAGE, LEVEL, Axis, BELT, REACH, TURN, home, beltAt, angle, wrap } from '../face-sim.js';
import { owners } from '../engine/games/face.js';
const rnd = (a, b) => a + Math.random() * (b - a), cl = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v)), bell = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

export function face(x) {
  const { g, id, now, m, R } = x;
  if (g.phase === 'vote') { if (x.wait('vote', 3000, 11000) && g.v[id] === undefined) { const t = g.T.findIndex((q) => q.m.includes(id)), L = g.pool.filter((i) => g.art[i].t !== t).sort((a, b) => g.art[a].p - g.art[b].p); if (L.length) x.act({ k: 'vote', i: L[Math.floor(Math.random() ** 2 * L.length)] }); } return; }
  if (g.phase !== 'play') { m.z = -1; return; } const t = g.T.find((q) => q.m.includes(id)); if (!t) return;
  const o = owners(R, g, t), own = [o[0] === id, o[1] === id], solo = own[0] && own[1], S = STAGE[g.job.st], lv = g.lv, skill = cl(m.lv + (lv - 2) * 0.14, 0.15, 1), A = (m.A ||= [new Axis(0), new Axis(1)]), mate = solo ? null : x.spots[own[0] ? o[1] : o[0]];
  if (m.z !== g.z) Object.assign(m, { z: g.z, n: -1, want: null }); if (m.n !== t.n) Object.assign(m, { n: t.n, h: null, r: 0, e: null, mine: false, idle: now }); const ms = now - g.t0, pos = (a) => (own[a] ? A[a].p : mate?.[1 + a] ?? 0);
  const to = [null, null], h = t.hold, homing = S.mode === 'line' && now < t.at; let deg = 0, rem = 0;
  if (h && !m.h) { m.h = h; m.r = 0; m.at = now; const s = (S.dark ? 0.46 : 0.36) * (1.3 - skill); m.e = [bell() * s, bell() * s, Math.sin(t.n * 12.9 + g.z * 78.2 + h.r) ** 3 * (26 - lv * 5)]; if (Math.random() < 0.13 * (1.5 - skill)) m.e[Math.random() < 0.5 ? 0 : 1] += rnd(-0.28, 0.28); m.slow = rnd(0.75, 1) * (0.72 + skill * 0.28); for (const a of A) a.lock = null; }
  if (!h) { m.h = null; for (const a of A) a.lock = null; }
  if (homing) { const H = home(t.n, g.z); for (const a of [0, 1]) if (own[a]) { A[a].lock = null; A[a].c += (H[a] - A[a].c) * (1 - Math.exp(-x.dt * 6)); A[a].v = A[a].w = A[a].o = 0; } }
  else if (h) {
    const q = g.job.parts.find((p) => p.k === h.k); deg = angle(g.job, ms, lv); const a = (deg * Math.PI) / 180, X = (q?.x ?? 1.25) + m.e[0], Y = (q?.y ?? 0.9) + m.e[1]; to[0] = X * Math.cos(a) - Y * Math.sin(a); to[1] = X * Math.sin(a) + Y * Math.cos(a);
    if (q && q.f !== h.f && Math.random() < 1 && m.bad !== t.n) { m.bad = t.n; m.toss = Math.random() < 0.35 + skill * 0.6; } if (m.bad === t.n && m.toss) { to[0] = 1.3; to[1] = 0.8; } // 拿錯人的零件：丟到旁邊
    rem = wrap(deg + m.e[2] - h.r - m.r - (mate?.[5] || 0)); if (S.tilt) { const mineDir = own[0] && rem < -3 ? -1 : own[1] && rem > 3 ? 1 : 0, lazy = !mineDir && !solo && Math.abs(rem) > 9 && Math.abs(mate?.[5] || 0) === (m.mr || 0) && now - m.idle > 2600; if (Math.abs(mate?.[5] || 0) !== (m.mr || 0)) { m.mr = Math.abs(mate?.[5] || 0); m.idle = now; } if (now - m.at > 500 && (mineDir || lazy)) m.r += (mineDir || (own[0] ? -1 : 1)) * TURN * x.dt; }
  } else if (S.mode === 'belt') {
    const L = g.job.belt, todo = g.job.parts.filter((p) => !t.put[p.k]), need = todo.length ? todo : g.job.parts.filter((p) => (t.put[p.k].p < 50 || t.put[p.k].f !== p.f) && g.until - now > 15000), good = (i) => need.some((p) => p.k === L[i].k && (p.f === L[i].f || (m.oops ||= {})[g.z + '/' + i])), at = (i, d = 0) => beltAt(i, L.length, ms + d, lv);
    m.oops ||= {}; if (!m.seen) m.seen = {}; for (const i of L.keys()) if (m.seen[g.z + '/' + i] === undefined) { m.seen[g.z + '/' + i] = 1; m.oops[g.z + '/' + i] = Math.random() < 0.1 * (1.4 - skill); }
    if (own[0]) { if (m.want === null || Math.abs(at(m.want)) > 1.3 || !good(m.want)) { const c = [...L.keys()].filter((i) => good(i) && at(i) > -1.3 && at(i) < 0.95); m.want = c.length ? c.sort((p, q) => Math.abs(at(p) - A[0].p) - Math.abs(at(q) - A[0].p))[0] : null; } to[0] = m.want === null ? -0.9 : cl(at(m.want, 260), -1.3, 1.3); }
    if (own[1]) { const px = pos(0), i = [...L.keys()].find((k) => Math.abs(at(k, 250) - px) < 0.13), ok = i !== undefined && (good(i) || (!solo && !R.s.players[o[0]]?.bot && now - (m.near?.i === i ? m.near.t : now) > 1300)); if (m.near?.i !== i) m.near = { i, t: now }; to[1] = ok ? BELT : BELT + 0.34; }
    const px = pos(0), py = pos(1), i = L.findIndex((_, k) => Math.abs(at(k) - px) < REACH); if (i >= 0 && Math.abs(py - BELT) < REACH && now > t.at && (solo || own[1]) && need.length && now < g.until) x.act({ k: 'grab', n: t.n, i });
  }
  // 推搖桿：離目標越近推越小力，順便把晃動吃掉
  const left = (S.mode === 'belt' ? g.until : t.end) - now; let ok = true;
  for (const a of [0, 1]) if (own[a] && !homing) { const k = A[a], d = to[a] === null ? 0 : to[a] - k.c - k.o * 0.3, v = cl(d * 1.9) * (h ? m.slow : 1); k.step(Math.sign(v) * Math.abs(v) ** 0.67, x.dt, lv); if (h && (Math.abs(to[a] - k.p) > 0.05 + (1 - skill) * 0.05 || Math.abs(k.v + k.w) > 0.14)) ok = false; }
  if (h && !homing && now > t.at) {
    if (S.tilt && Math.abs(rem) > 9) ok = false; if (m.mine && S.spin) for (const a of [0, 1]) if (own[a] && Math.abs(A[a].lock - to[a]) > 0.11) { m.mine = false; for (const q of A) q.lock = null; x.act({ k: 'free', n: t.n }); break; }
    if (!m.mine && ((ok && now - m.at > 900 && x.wait('p' + t.n, 150, 700)) || left < 60)) { m.mine = true; const v = [0, 1].map((a) => (own[a] ? A[a].p : 0)); for (const a of [0, 1]) if (own[a]) A[a].lock = v[a]; x.act({ k: 'lock', n: t.n, v, r: m.r }); }
  }
  x.put([now, A[0].p, A[1].p, A[0].c, A[1].c, Math.round(m.r)]);
}
