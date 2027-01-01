// 電腦成員：打群架。用跟真人一樣的搖桿和三顆按鈕，會撿東西、追人、抓人丟、閃垃圾車，也會慢半拍和揮空
import { Fighter, ITEM, SKILL, DEEP, TRUCK, SHOUT, bounds, energy, foe, bossAt, truckX, inLane, ringR } from '../brawl-sim.js';
import { rnd, any } from './util.js';

const { abs, hypot, sign, max, min } = Math;
export function brawl(x) {
  const { id, g, m, now, act, wait, again } = x, P = g.P?.[id]; if (!P || P.off) return; const lv = m.lv;
  if (g.phase === 'pick' || g.phase === 'learn') { if (!g.pick[id] && wait(g.phase, 1200, 6000)) act({ k: 'pick', p: any(Object.keys(SKILL).filter((k) => !P.mv.includes(k))) }); return; }
  const f = (m.f ??= new Fighter(id)), pos = (q) => { if (q === id) return [f.x, f.y, f.z, f.d]; const o = x.spots[q], Q = g.P[q]; return !Q || Q.off ? null : o && o[0] >= Q.born ? [o[1], o[2], o[3], o[4], o[5]] : [...Q.at, 0, 1, 0]; };
  const I = { x: 0, y: 0 }, go = (tx, ty, stop = 0.25) => { const dx = tx - f.x, dy = ty - f.y; if (abs(dx) > stop) I.x = sign(dx) * min(1, abs(dx) / 0.6 + 0.35); if (abs(dy) > 0.16) I.y = sign(dy) * min(1, abs(dy) / 0.5 + 0.3); };
  const step = () => { f.step({ g, now, dt: x.dt, in: I, pos, act: (a) => { if (x.R.s.g === g) act(a); } }); x.put(f.pack(now)); }; if (g.phase !== 'play') return step();
  const tap = (k, a, b) => { if (wait('b' + k, a, b)) { again('b' + k); I[k] = true; return true; } return false; };
  if (P.up || now < P.ice || now < P.dz) { tap('hit', 130, 420 - lv * 200); return step(); } if (P.st !== 'ok') return step();

  const all = g.ps.filter((q) => foe(g, id, q) && g.P[q].st === 'ok' && !g.P[q].up && !g.P[q].off).map((q) => ({ q, o: pos(q), P: g.P[q] })).filter((a) => a.o), dist = (o) => hypot(o[0] - f.x, (o[1] - f.y) * 1.3), h = f.hold(g, now), b = g.boss && g.boss.hp > 0 ? g.boss : null, B = b && bossAt(b, now);
  // 每隔一下重新想：追誰、撿什麼
  if (!m.think || now > m.think || !m.goal) {
    m.think = now + rnd(280, 800 - lv * 350); m.side = Math.random() < 0.5 ? -1 : 1; let best = [-9, null]; const put = (v, o) => { v += Math.random() * 1.5; if (v > best[0]) best = [v, o]; };
    for (const a of all) { const hot = a.P.hold && g.it[a.P.hold]?.k === 'bucket'; put(7 - dist(a.o) * 0.9 + (now < a.P.dz ? 3 : 0) + (100 - a.P.hp) * 0.02 + (hot ? 5 : 0) + (a.P.by === id ? 0.8 : 0) + min(3, a.P.n * 0.12) - (now < a.P.inv ? 2 : 0), { q: a.q }); }
    if (b) put(7 - dist(B) * 0.4 + (b.a === 'dizzy' ? 5 : 0), { boss: 1 }); for (const r of g.run) put(7.2 - dist([r.x, r.y]) * 1.1, { r: r.id });
    if (!h) for (const it of Object.values(g.it)) if (!it.by && !it.fl && now > it.t + 300) { const d = dist([it.x, it.y]); put(it.k === 'bucket' ? 12 - d * 0.6 : it.k === 'boba' ? (P.hp < 60 ? 9 : 1) - d : it.k === 'soda' ? (P.en < 40 ? 6 : 1) - d : 6.2 - d, { i: it.id }); } m.goal = best[1];
  }
  const G = m.goal || {}, T = G.q && all.find((a) => a.q === G.q), near = all.map((a) => [dist(a.o), a]).sort((a, c) => a[0] - c[0])[0];
  const fight = (o, reach, wide = 0) => { const s = abs(o[0] - f.x) < 0.3 + wide ? m.side : sign(f.x - o[0]); go(o[0] + s * (reach + wide), o[1], 0.22); const dx = o[0] - f.x; if (abs(dx) < reach + 0.55 + wide && abs(o[1] - f.y) < 0.7 + wide * 0.4) { I.x = sign(dx) * 0.4; return true; } return false; };
  const car = f.car(g, now);
  if (car) { const t = near?.[1]?.o; if (t) I.x = sign(t[0] - f.x); else I.x = f.d; if (wait('toss', 300, 1100 - lv * 500)) { again('toss'); I.hit = true; } }
  else if (h?.k === 'bucket') { const t = near?.[1]?.o, [lo, hi] = bounds(g, now); if (t && near[0] < 4.5) { let dx = sign(f.x - t[0]) || 1; if ((dx > 0 && f.x > hi - 1.5) || (dx < 0 && f.x < lo + 1.5)) dx = -dx; I.x = dx; I.y = f.y > DEEP / 2 ? -0.7 : 0.7; if (near[0] < 1.6) tap('jump', 200, 1400); } else if (wait('stroll', 700, 1500)) { again('stroll'); m.st = [rnd(-1, 1), rnd(-0.7, 0.7)]; } if (!I.x && m.st) [I.x, I.y] = m.st; }
  else if (h && ITEM[h.k].use === 'throw') { const t = T?.o || (b && B) || near?.[1]?.o; if (t) { const dx = t[0] - f.x; if (abs(dx) > 5.5) go(t[0], t[1]); else if (abs(dx) < 1.6 && !b) { I.x = -sign(dx) || 1; } else go(f.x, t[1]); if (abs(dx) < 6.5 && abs(dx) > 1 && abs(t[1] - f.y) < 1.1 && wait('aim', 220, 1100 - lv * 600)) { again('aim'); I.x = sign(dx); I.hit = true; } } }
  else if (T || (G.boss && b)) {
    const o = T ? T.o : B, w = h ? (h.k === 'broom' ? 1.7 : 1.2) : 0.9; const dizzy = T && (now < T.P.dz || now < T.P.ice), inr = fight(o, w, T ? 0 : 0.9); if (inr && (!T || !(now < T.P.inv))) { const k = f.plan({ g, now, pos }).k; if (k !== 'take' && k !== 'catch') tap('hit', dizzy ? 160 : 150, dizzy ? 500 - lv * 250 : 520 - lv * 330); } else if (T && f.running(now) && abs(o[0] - f.x) < 2.6 && abs(o[1] - f.y) < 0.6) tap('hit', 120, 900 - lv * 400); if (T && abs(o[0] - f.x) < 1.8 && abs(o[0] - f.x) > 0.7) { if (wait('hop', 2500, 9000)) { again('hop'); I.jump = true; m.kick = now + 220; } } if (f.air && m.kick && now > m.kick) { m.kick = 0; I.hit = true; }
  } else if (G.r) { const r = g.run.find((a) => a.id === G.r); if (r) go(r.x, r.y, 0.3); else m.goal = null; } else if (G.i) { const it = g.it[G.i]; if (it && !it.by && !it.fl) { go(it.x, it.y, 0.35); if (dist([it.x, it.y]) < 0.95) { const k = f.plan({ g, now, pos }).k; if (k === 'take' || k === 'drink') tap('hit', 90, 380); } } else m.goal = null; } else if (near) go(...near[1].o);
  // 絕招：能量夠、人在打得到的地方才用
  const mk = f.air && P.mv[1] ? 1 : 0, S = P.mv[mk]; if (S && !car && h?.k !== 'bucket' && energy(P, now) >= SKILL[S].cost) {
    const R = { spit: [8, 0.6], roll: [5, 0.6], fire: [2.6, 0.8], ice: [2.4, 0.8], zap: [1.9, 1.3], slam: [1.9, 1.3] }[S], list = [...all.filter((a) => !(now < a.P.inv)).map((a) => a.o), ...(b ? [B] : [])], n = list.filter((o) => abs(o[0] - f.x) < R[0] && abs(o[1] - f.y) < R[1]).length; if (n && wait('sp', 250, n > 1 ? 900 : 3200 - lv * 1400)) { again('sp'); const t = list.filter((o) => abs(o[1] - f.y) < R[1]).sort((a, c) => abs(a[0] - f.x) - abs(c[0] - f.x))[0]; if (t && !['zap', 'slam'].includes(S)) f.d = sign(t[0] - f.x) || f.d; I.sp = true; } }
  else if (P.mv[1] && !f.air && near && near[0] < 2.2 && energy(P, now) >= SKILL[P.mv[1]].cost && wait('sky', 1500, 6000)) { again('sky'); I.jump = true; }
  // 躲：垃圾車、煙火、里長的大聲公和衝撞。反應看強度，偶爾會忘記躲
  const care = (k) => { m.care ??= {}; return (m.care[k] ??= Math.random() < 0.35 + lv * 0.6 ? 1 : 2) === 1; };
  if (g.truck && inLane(g.truck.lane, f.y) && care('t' + g.truck.t) && now > g.truck.t + 900 - lv * 500) { const X = truckX(g, now); if (X == null ? now < g.truck.t + TRUCK.warn : (X - f.x) * g.truck.d < 1) { I.y = g.truck.lane ? -1 : 1; } }
  for (const o of g.boom) if (o.t > now - 100 && o.t < now + 1300 && hypot(f.x - o.x, f.y - o.y) < o.r + 0.3 && care('m' + o.id)) { I.x = sign(f.x - o.x) || 1; I.y = sign(f.y - o.y) || 1; }
  if (b) { if (b.a === 'shout' && care('o' + b.n)) { const u = hypot(f.x - b.x, (f.y - b.y) * 1.3) - ringR(b, now), v = SHOUT.r / SHOUT.ms; if (u > 0 && u / v < 190 && !f.air) I.jump = true; } if ((b.a === 'aim' || b.a === 'rush') && abs(f.y - b.y) < 1.15 && (f.x - B[0]) * b.d > -0.5 && care('o' + b.n)) I.y = f.y > b.y ? (f.y > DEEP - 0.5 && b.y > DEEP - 1.3 ? -1 : 1) : f.y < 0.5 && b.y < 1.3 ? 1 : -1; }
  step();
}
