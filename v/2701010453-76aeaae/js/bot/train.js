// 末班車的電腦成員：在車上來回走、偶爾變大擋路，最後填一個不太準的數字。段數越後面越容易數錯。
import { legs, asked, WAIT } from '../engine/games/train.js';
import { rnd } from './util.js';

const HARD = [1, 1.6, 2.1, 2.5, 3], bell = () => Math.random() + Math.random() + Math.random() - 1.5; // -1.5 到 1.5，中間最多
export function train(x) {
  const { id, g, m, now, dt, act, wait, again } = x; if (g.phase === 'card') { m.leg = null; if (!g.ok.includes(id) && wait('see' + g.i, 2200, 4200)) act({ k: 'ok' }); return; }
  const L = legs(g)[g.i]; if (m.leg !== g.i) { const n = g.ps.length, i = g.ps.indexOf(id); Object.assign(m, { leg: g.i, x: (((i + g.i) % n) + 0.5) / n * L.len, z: 0.35 + ((i * 0.37) % 0.5), d: 1, to: null, w: {} }); }
  if (g.phase === 'ride') {
    const big = now - (g.puff[id] ?? -1e9) < 3000; if (m.to == null || (Math.abs(m.to - m.x) < 0.4 && wait('look', 500, 2200))) { m.to = m.x < L.len / 2 ? rnd(L.len * 0.45, L.len - 1) : rnd(1, L.len * 0.55); m.tz = rnd(0.25, 0.92); again('look'); }
    const sp = (big ? 2.4 : 3.6 + m.lv * 2.4) * dt, dx = m.to - m.x; m.x += Math.max(-sp, Math.min(sp, dx)); m.z += Math.max(-dt, Math.min(dt, (m.tz - m.z) * 2)) * 0.8; if (Math.abs(dx) > 0.3) m.d = dx > 0 ? 1 : -1;
    for (const q of g.ps) { const o = q !== id && x.spots[q]; if (!o) continue; const e = m.x - o[1], r = now - (g.puff[q] ?? -1e9) < 3000 ? 1.6 : 0.8; if (Math.abs(e) < r && Math.abs(m.z - o[2]) < r * 0.45) m.x += Math.sign(e || 1) * dt * (r > 1 ? 7 : 2); if (Math.abs(e) < 2.6 && now - (g.puff[id] ?? -1e9) > WAIT && now > g.t0 + 3000 && wait('mad', 1500, 11000)) { again('mad'); act({ k: 'puff', n: Math.max(1, Math.round(4 + Math.random() * 12)) }); } }
    m.x = Math.max(0.5, Math.min(L.len - 0.5, m.x)); if (wait('put', 80)) { again('put'); x.put([Math.round(now), +m.x.toFixed(2), +m.z.toFixed(2), m.d]); } return;
  }
  if (g.phase === 'lock' && now >= g.t0 && !g.ok.includes(id) && wait('fill' + g.i, 900, 3800)) { const k = asked(g), ans = L.ids[k].length, v = Math.max(1, Math.round(ans + bell() * HARD[L.i] * (1.45 - m.lv) * (1 + ans / 30))), a = [0, 0, 0]; a[k] = v; act({ k: 'n', v: a }); act({ k: 'ok' }); }
}
