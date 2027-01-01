// 電腦成員：環島尋寶和裡面的小遊戲
import { SHOT, RING } from '../engine/arena.js';
import { GOODS } from '../engine/games/trip.js';
import { rnd, any, lerpTo } from './util.js';

export function trip(x) {
  const { id, g, act, wait } = x, K = g.round + g.phase;
  if (g.phase === 'intro') { if (wait(K, 900, 2200)) { act({ k: 'ok' }); } return; }
  if (g.phase === 'mini') return MINIS[g.mini.id]?.(x, g.mini, x.now - g.mini.t0);
  if (g.phase !== 'plan') return; const my = g.my[id], P = g.P[id]; if (!my || my.path) return;
  if (!my.n) {
    if (!x.m.w['b' + K] && wait('buy' + K, 1200, 3500)) { x.m.w['b' + K] = 1; const it = g.shop.find((q) => GOODS[q].p + 6 < P.coin && Math.random() < 0.5); if (it && !P.bought && P.bag.length < 3) act({ k: 'buy', it }); }
    if (!x.m.w['u' + K] && wait('use' + K, 3600, 6500)) { x.m.w['u' + K] = 1; const it = P.bag.find((q) => q !== 'charm' && Math.random() < 0.6), foe = [...g.ps].filter((p) => p !== id).sort((a, b) => g.P[b].pine - g.P[a].pine || g.P[b].coin - g.P[a].coin)[0]; if (it) act({ k: 'use', it, to: it === 'rail' ? any([0, 6, 12, 21].filter((q) => q !== P.at)) : foe }); }
    if (wait('roll' + K, 6600, 10500)) act({ k: 'roll', d: my.dice === 'pin' ? 6 : 'one' }); return;
  }
  if (wait('walk' + K + my.n, 1500, 3800)) { const k = my.ways.findIndex((p) => p.some((n) => g.stand.includes(n))); act({ k: 'walk', i: k >= 0 && P.coin >= 20 ? k : Math.floor(Math.random() * my.ways.length) }); }
}

// 環島尋寶的十三款小遊戲。t：開始後幾毫秒
const pickOnce = (x, k, a, b, v) => { if (!x.m.w['x' + k] && x.wait(k, a, b)) { x.m.w['x' + k] = 1; x.act({ k: 'm', ...v() }); } };
const key = (x) => x.g.round + x.g.mini.id;
const MINIS = {
  chest: (x, m) => pickOnce(x, key(x), 1500, 6000, () => ({ v: Math.floor(Math.random() * m.box.length) })),
  low: (x) => pickOnce(x, key(x), 1500, 7000, () => ({ v: 1 + Math.floor(Math.random() ** 1.5 * 7) })),
  air: (x, m) => { if (!m.open) pickOnce(x, key(x) + m.k, 1200, 5000, () => ({ v: Math.floor(Math.random() * m.gold.length) })); },
  mine: (x, m) => { if (m.open.length && !m.boom && m.out[x.id] == null) pickOnce(x, key(x) + m.open.length, 900, 3200, () => { const warn = new Set(m.open.filter((c) => typeof c === 'string')).size; return { v: Math.random() < [0.97, 0.72, 0.42, 0.2][warn] - ((m.bag[x.id] || 0) > 12 ? 0.25 : 0) ? 1 : 0 }; }); },
  tug: (x, m, t) => { if (t > 1700 && x.wait('tug', 250)) { x.again('tug'); x.act({ k: 'm', v: Math.random() < 0.55 + x.m.lv * 0.3 ? 2 : 1 }); } },
  clock: (x, m, t) => { const k = 'c' + key(x); x.m.w[k] ??= m.goal * 1000 + rnd(-1, 1) * (1900 - x.m.lv * 1100); if (t > x.m.w[k] && m.hit[x.id] == null) x.act({ k: 'm', v: Math.round(t) }); },
  hot: (x, m) => { if (m.burst || m.hold[x.id] == null) return void x.again('hot'); if (x.now > m.hold[x.id] && x.wait('hot', 350, 1500 - x.m.lv * 500)) { x.again('hot'); const o = m.ps.filter((p) => p !== x.id && m.hold[p] == null && x.R.on(p)); if (o.length) x.act({ k: 'm', to: any(o) }); } },
  count: (x, m) => pickOnce(x, key(x), 6500, 12000, () => ({ v: Math.max(1, Math.round(m.goal * (1 + rnd(-0.32, 0.32) * (1.15 - x.m.lv)))), end: 1 })),
  simon: (x, m, t) => climb(x, t, 3600, 1200), odd: (x, m, t) => climb(x, t, 2300, 0), ink: (x, m, t) => climb(x, t, 1500, 0),
  photo(x, m, t) {
    const F = SHOT.f, i = Math.min(3, Math.floor(t / 5600)), me = body(x, m, () => SHOT.at(m.ps.indexOf(x.id), m.ps.length)); if (me.i !== i) { me.i = i; me.ox = rnd(-0.8, 0.8) * (1.3 - x.m.lv); me.oy = rnd(-0.6, 0.9) * (1.3 - x.m.lv); }
    const [cx, cy, w, h] = F[i], dx = cx + me.ox - me.x, dy = cy + me.oy - me.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d) * (t % 5600 < 900 ? 0.2 : 0.9); me.vx = lerpTo(me.vx, (dx / d) * 5 * k, Math.min(1, x.dt * 7)); me.vy = lerpTo(me.vy, (dy / d) * 5 * k, Math.min(1, x.dt * 7)); const oth = shove(x, m, me, 1.1, 0.95); me.x += me.vx * x.dt; me.y += me.vy * x.dt; SHOT.keep(me);
    const s = Math.floor(t / 5600) - 1; if (s >= 0 && s < 4 && s > (me.snap ?? -1)) { me.snap = s; const [a, b, c, e] = F[s], u = Math.abs(me.x - a) / c, v = Math.abs(me.y - b) / e, hid = oth.some((q) => q.y > me.y && q.y - me.y < 1 && Math.abs(q.x - me.x) < 0.65); x.act({ k: 'm', i: s, v: Math.round((Math.max(u, v) < 1 ? 10 * (1 - Math.min(1, Math.hypot(u, v)) * 0.8) : 0) / (hid ? 2 : 1)) }); }
    x.put([Math.round(x.now), +me.x.toFixed(2), +me.y.toFixed(2), +me.vx.toFixed(1), +me.vy.toFixed(1), 0]);
  },
  sumo(x, m, t) {
    const { now } = x, R = RING.r(t), { x: RX, y: RY } = RING, me = body(x, m, () => ({ ...RING.at(m.ps.indexOf(x.id), m.ps.length), f: 0 }));
    if (me.dead) { if (now > me.dead) { const a = rnd(0, 6.28); Object.assign(me, { dead: 0, x: RX + Math.cos(a), y: RY + Math.sin(a), vx: 0, vy: 0, f: 0, safe: now + 1200 }); } } else {
      const oth = near(x, m).filter((q) => q.f !== 9), foe = oth.sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0], out = RING.out(me), edge = out > R * 0.72; let tx = foe ? foe.x : RX, ty = foe ? foe.y : RY; if (edge) { tx = RX; ty = RY; } const dx = tx - me.x, dy = ty - me.y, d = Math.hypot(dx, dy) || 1, dash = now < (me.dash || 0);
      if (t > 1200) { me.vx += (dx / d) * 11 * x.dt; me.vy += (dy / d) * 11 * x.dt; if (foe && !edge && d < 3 && x.wait('dash', 900, 3200 - x.m.lv * 1400)) { x.again('dash'); const p = rnd(8, 12); me.vx = (dx / d) * p; me.vy = (dy / d) * p; me.dash = now + 380; } } const fr = Math.exp(-(dash ? 1 : 3) * x.dt); me.vx *= fr; me.vy *= fr; me.f = dash ? 1 : 0;
      if (!(now < me.safe)) shove(x, m, me, 1.2, 1, (q, f) => { if (f > 1) { me.by = q.p; me.byAt = now; } }); me.x += me.vx * x.dt; me.y += me.vy * x.dt; if (RING.out(me) > R + 0.25) { me.dead = now + 1900; me.f = 9; x.act({ k: 'm', fall: 1, by: now - (me.byAt || 0) < 3500 ? me.by : null }); me.by = null; }
    }
    x.put([Math.round(now), +me.x.toFixed(2), +me.y.toFixed(2), +me.vx.toFixed(1), +me.vy.toFixed(1), me.f]);
  },
};
const climb = (x, t, ms, more) => { const k = key(x), c = (x.m.c ??= {}); c[k] ??= { n: 0, at: ms * rnd(1, 1.7) }; if (t > c[k].at) { c[k].n++; c[k].at = t + (ms + more * c[k].n * 0.5) * rnd(0.75, 1.5) * (1.35 - x.m.lv * 0.5); x.act({ k: 'm', v: c[k].n }); } };
const body = (x, m, at) => { const k = key(x); if (x.m.bk !== k) { x.m.bk = k; x.m.b = { vx: 0, vy: 0, ...at() }; } return x.m.b; };
const near = (x, m) => m.ps.filter((p) => p !== x.id).map((p) => [p, x.spots[p]]).filter(([, d]) => d?.length === 6 && d[0] > m.t0 - 500 && x.now - d[0] < 1500).map(([p, d]) => ({ p, x: d[1], y: d[2], vx: d[3], vy: d[4], f: d[5] || 0 }));
const shove = (x, m, me, r, k, cb) => { const oth = near(x, m); for (const q of oth) { if (q.f === 9) continue; const dx = me.x - q.x, dy = me.y - q.y, d = Math.hypot(dx, dy) || 0.01; if (d >= r) continue; const nx = dx / d, ny = dy / d, rv = (q.vx - me.vx) * nx + (q.vy - me.vy) * ny, p = (r - d) * 0.45; me.x += nx * p; me.y += ny * p; if (rv > 0.2) { const f = q.f === 1 ? 1.45 : k; me.vx += nx * rv * f; me.vy += ny * rv * f; cb?.(q, rv); } } return oth; };
