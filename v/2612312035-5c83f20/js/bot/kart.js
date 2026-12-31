// 電腦成員：道具賽車，用跟真人一樣的物理開車
import { KARTS, TRACKS, track, grid, boxes, point } from '../engine/games/kart.js';
import { TOP, step, spawn, pilot, prog, safe, hurt, mobs } from '../kart-sim.js';
import { rnd, any } from './util.js';

export function kart(x) {
  const { id, g, m, now, act, wait, again } = x;
  if (g.phase === 'pick' || g.phase === 'show') { if (g.phase === 'pick' && !g.kart[id] && wait('pick' + g.race, 1200, 5000)) act({ k: 'kart', v: any(Object.keys(KARTS)) }); return; }
  const T = track(g.track); if (m.race !== g.race) { Object.assign(m, { race: g.race, k: spawn(T, grid(T, g.slot[id] ?? 0), g.kart[id]), done: false, lane: rnd(-2, 2), seen: new Set(), w: {}, tea: 0, uses: 0, launch: Math.random() < m.lv }); }
  const k = m.k, D = TRACKS[g.track]; const fl = () => (now < k.boost ? 2 : 0) | (now < k.bub ? 4 : 0) | (now < k.spin ? 8 : 0) | (now < k.rocket ? 16 : 0) | (now < k.hot ? 32 : 0);
  const send = () => x.put([Math.round(now), +k.x.toFixed(2), +k.y.toFixed(2), +k.a.toFixed(3), +k.v.toFixed(1), fl(), +prog(k).toFixed(4), k.dr]);
  if (g.phase !== 'race') return send(); if (m.launch) { m.launch = false; k.boost = now + 1300; }
  if (g.fin[id] != null) m.done = true; const where = (p) => (p === id ? null : x.spots[p]), pr = (p) => (g.fin[p] != null ? 1e7 - g.fin[p] : p === id ? prog(k) : where(p)?.[6] ?? g.prog[p] ?? -9);
  const order = [...g.ps].sort((a, b) => pr(b) - pr(a)), rank = order.indexOf(id), ahead = order.slice(0, rank).filter((p) => g.fin[p] == null);
  // 跟真人保持差不多的距離：領先太多就放慢，落後就追
  const men = g.ps.filter((p) => !x.R.s.players[p]?.bot && g.fin[p] == null), lead = men.length ? prog(k) - Math.max(...men.map((p) => Math.min(9, pr(p)))) : 0, top = TOP[g.opt.sp || 1] * (0.9 + m.lv * 0.09 - Math.max(-0.05, Math.min(0.12, lead * 0.4)));
  if (wait('lane', 1500, 5000)) { m.lane = rnd(-D.w * 0.45, D.w * 0.45); again('lane'); }
  const i = pilot(k, T, g.track, m.lv > 0.55 ? 1 : 0.3, m.lane); if (now < m.tea) i.s = Math.max(-1, Math.min(1, i.s + Math.sin(now / 260) * 0.8)); const cfg = { ti: g.track, top, gap: 0, auto: m.done }, n = Math.max(1, Math.ceil(x.dt / 0.03)); let ev = [];
  for (let q = 0; q < n; q++) ev = ev.concat(step(k, i, x.dt / n, now, T, cfg));
  if (k.v < 1.5 && now > k.spin && now > k.stall && now - g.t0 > 3000) { if (wait('stuck', 1800)) { const [a, b, c] = T.pts[k.idx]; Object.assign(k, { x: a, y: b, a: c, va: c, v: 5 }); again('stuck'); } } else again('stuck');
  if (!m.done) {
    const bang = (by, w, goo, ms = 1100) => { const had = now < k.bub, ok = !hurt(k, now, ms); if (ok && !had && !goo) return; act({ k: 'hit', by, w, goo, ok: ok ? 1 : 0 }); };
    for (const p of g.ps) { const o = where(p); if (!o || g.fin[p] != null) continue; const dx = k.x - o[1], dy = k.y - o[2], d = Math.hypot(dx, dy) || 0.01; if (d < 1.75 && !(o[5] & 16) && now > k.rocket) { const f = (1.75 - d) * 0.4; k.x += (dx / d) * f; k.y += (dy / d) * f; } if (d < 1.9 && o[5] & 48 && !safe(k, now)) bang(p, o[5] & 16 ? 'rocket' : 'hot'); }
    boxes(g.track).forEach(([a, b], j) => { if (!(g.box[j] > now) && Math.hypot(k.x - a, k.y - b) < 1.7) act({ k: 'box', i: j, r: rank }); });
    for (const [f, off] of D.pad) { const [a, b] = point(T, f, off); if (Math.hypot(k.x - a, k.y - b) < 1.9) k.boost = Math.max(k.boost, now + 800); }
    for (const q of [...g.goo]) if (!m.seen.has('g' + q.id) && Math.hypot(k.x - q.x, k.y - q.y) < 1.35) { m.seen.add('g' + q.id); bang(q.by, 'goo', q.id); }
    for (const [a, b] of mobs(g.track, now)) if (Math.hypot(k.x - a, k.y - b) < 1.7 && !safe(k, now)) bang(null, 'mob');
    for (const s of g.shots) if (s.to === id && now >= s.t && !m.seen.has('s' + s.id)) { m.seen.add('s' + s.id); if (now - s.t < 3000) bang(s.by, 'seek'); }
    for (const f of g.fx) if (f.to.includes(id) && !m.seen.has('f' + f.id) && now >= f.t + 700) { m.seen.add('f' + f.id); if (f.k === 'sneeze') bang(f.by, 'sneeze', null, 800); else if (!safe(k, now)) m.tea = now + 3500; }
    const it = g.have[id]; if (it || m.uses) { if (wait('item', 1500, 6000) && now > k.spin) { const u = it || 'jet3', to = ahead.at(-1); if (u === 'seek' && !to) { if (wait('drop', 9000)) again('item'); } else { if (it) act({ k: 'use', x: +(k.x - Math.cos(k.a) * 2).toFixed(2), y: +(k.y - Math.sin(k.a) * 2).toFixed(2), to, a: ahead, d: to ? Math.max(0, Math.min(3, pr(to)) - prog(k)) : 0 }); if (u === 'jet' || u === 'jet3') k.boost = Math.max(k.boost, now + 1300); if (u === 'bub') k.bub = now + 9000; if (u === 'hot') k.hot = now + 6500; if (u === 'rocket') { k.rocket = now + 4000; k.dr = 0; } m.uses = u === 'jet3' ? (it ? 2 : m.uses - 1) : 0; again('item'); again('drop'); } } } else again('item');
    if (wait('p', 1300)) { again('p'); act({ k: 'p', v: +prog(k).toFixed(3) }); }
    if (ev.includes('goal')) { m.done = true; act({ k: 'fin', ms: Math.round(now - g.t0) }); }
  }
  send();
}
