// 抖抖釣的電腦成員：開船、停在影子上感覺、猜大小（會猜錯）、下竿、拉魚、搶別人的魚。
// 只知道真人也知道的事：影子的位置要停上去才「摸得到」大小，雷雨時看不到影子，魚王只能憑心跳慢慢靠近。
import { W, H, DAY, NEAR, fishAt, dock, kingRun } from '../engine/games/rumble.js';

const rnd = (a, b) => a + Math.random() * (b - a), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function rumble(x) {
  const { id, g, m, now, dt, act, wait, again } = x, P = g.P[id]; if (!P) return;
  if (m.st === undefined) { const [a, b] = dock(g.ps.indexOf(id), g.ps.length); Object.assign(m, { st: -1, x: a, y: b, vx: 0, vy: 0, face: 1, known: {}, to: null }); }
  const me = [m.x, m.y], send = (s) => x.put([Math.round(now), +m.x.toFixed(2), +m.y.toFixed(2), m.face, s]);
  if (g.phase === 'feel') { if (!g.ok[id] && wait('ok', 2500, 5500)) act({ k: 'ok' }); return send(0); }
  if (g.phase === 'pull') { if (g.pick[id] && !g.up.includes(id) && wait('up', 500, 2300)) act({ k: 'up' }); return send(0); } if (g.phase === 'show') return send(0);
  if (m.st !== g.st) { m.st = g.st; m.known = {}; m.to = null; m.seen = 0; m.best = null; m.w = {}; }
  if (now < P.stun) return send(0);

  // ---- 手上有魚：拉。暴衝時放開，弱的電腦偶爾來不及放 ----
  if (P.on) {
    const f = g.fish[P.on]; if (!f) return; if (m.on !== P.on) { m.on = P.on; m.held = 0; again('p'); m.snap = Math.random() < (0.1 + f.cm / 900) * (1.25 - m.lv) ? now + rnd(900, 5000) : Infinity; }
    if (f.k === 'king') { if (!kingRun(f, now)) m.held += dt; m.snap = Infinity; } else m.held += dt * (0.52 + m.lv * 0.3);
    if (now > m.snap) { m.on = null; act({ k: 'snap' }); return; } if (wait('p', 340)) { again('p'); act({ k: 'pull', f: P.on, d: +m.held.toFixed(2) }); m.held = 0; } return send(2);
  }
  m.on = null; const fish = Object.values(g.fish).filter((f) => now >= f.b + 300), at = (f) => fishAt(f, now), king = fish.find((f) => f.k === 'king');
  const go = (p, stop = 0.25) => { const dx = p[0] - m.x, dy = p[1] - m.y, d = Math.hypot(dx, dy) || 1, sp = d < stop ? 0 : Math.min(3.9 * (0.8 + m.lv * 0.18), d * 3.2); m.vx += ((dx / d) * sp - m.vx) * Math.min(1, dt * 5); m.vy += ((dy / d) * sp - m.vy) * Math.min(1, dt * 5); if (Math.abs(dx) > 0.3) m.face = Math.sign(dx); m.x = Math.max(0.5, Math.min(W - 0.5, m.x + m.vx * dt)); m.y = Math.max(0.6, Math.min(H - 0.4, m.y + m.vy * dt)); return d; };
  for (const q of g.ps) { const o = q !== id && x.spots[q]; if (!o) continue; const d = far(me, [o[1], o[2]]); if (d < 0.85 && d > 0.01) { m.x += ((m.x - o[1]) / d) * dt * 1.6; m.y += ((m.y - o[2]) / d) * dt * 1.6; } }
  /** 停在上面一陣子，得到一個不太準的長度；電鰻和拖鞋有機會認出來 */
  const sense = (f) => { const e = 1.15 - m.lv; if (f.k === 'eel') return Math.random() < 0.35 + m.lv * 0.5 ? 0 : 135; if (f.k === 'shoe') return Math.random() < 0.55 + m.lv * 0.4 ? 0 : 60; return f.cm * (1 + rnd(-0.4, 0.4) * e); };

  // ---- 最後一竿：摸幾條，挑最好的回去下竿 ----
  if (g.phase === 'last') {
    if (g.pick[id]) { m.vx = m.vy = 0; return send(1); } const left = (g.until - now) / (g.until - g.t0); m.many ??= 3 + Math.floor(m.lv * 5); m.best = m.best && g.fish[m.best.id] ? m.best : null;
    if (now < g.t0) { return send(0); } if (m.to && !g.fish[m.to]) m.to = null;
    if (m.best && (m.seen >= m.many || left < 0.45 || m.best.cm > 165)) { const f = g.fish[m.best.id]; if (go(at(f)) < 0.7 && wait('last', 400, 1100)) { act({ k: 'hook', f: f.id, x: m.x, y: m.y }); again('last'); } return send(1); }
    if (!m.to) { const o = fish.filter((f) => !(f.id in m.known)).sort((a, b) => far(me, at(a)) - far(me, at(b))); m.to = (o[Math.random() < 0.7 ? 0 : 1] || o[0])?.id; again('dwell'); if (!m.to) { m.seen = 99; if (!m.best) m.known = {}; return send(0); } }
    if (go(at(g.fish[m.to])) < 0.6 && wait('dwell', 800, 1900)) { const f = g.fish[m.to], cm = (m.known[f.id] = sense(f)); m.seen++; if (!m.best || cm > m.best.cm) m.best = { id: f.id, cm }; m.to = null; } return send(1);
  }

  // ---- 魚王：憑心跳慢慢靠過去；有人勾到就去幫忙拉 ----
  if (king) {
    const K = at(king), d = far(me, K), up = !!g.pull.king; if (m.hunt === undefined || wait('hunt', 5000, 9000)) { m.hunt = Math.random() < 0.75; again('hunt'); }
    if (up || m.hunt) { if (!m.aim || wait('aim', 1200, 2400)) { const e = up ? 0 : Math.min(3.2, d * 0.55) * (1.3 - m.lv); m.aim = [rnd(-e, e), rnd(-e, e)]; again('aim'); } go([K[0] + m.aim[0], K[1] + m.aim[1]], up ? 1.2 : 0.2); if (d < (up ? 2.2 : NEAR)) { if (wait('kh', 500, 1500)) { act({ k: 'hook', f: 'king', x: m.x, y: m.y }); again('kh'); } } else again('kh'); return send(1); }
  }

  // ---- 搶線 ----
  const prey = Object.keys(g.pull).map((q) => g.fish[q]).filter((f) => f && f.k !== 'king' && !(id in g.pull[f.id]) && far(me, f.at) < 5.5 && now - f.h > 900 && Math.max(...Object.values(g.pull[f.id])) < 0.7)[0];
  if (prey && m.not !== prey.id) { if (m.rob !== prey.id) { if (Math.random() < (P.bait ? 0.28 : 0.6) + (now - prey.h > 3500 ? 0.2 : 0)) m.rob = prey.id; else m.not = prey.id; } if (m.rob === prey.id) { if (go(prey.at, 1.35) < 1.75 && wait('rob' + prey.id, 200, 800)) act({ k: 'hook', f: prey.id, x: m.x, y: m.y }); return send(1); } }

  // ---- 找魚 ----
  if (m.to && (!g.fish[m.to] || g.fish[m.to].at)) m.to = null; const D = DAY[g.st], dark = g.st === 2;
  if (!m.to) { const o = fish.filter((f) => f.k !== 'king' && !f.at && !(f.id in m.known)).sort((a, b) => far(me, at(a)) - far(me, at(b))); m.to = (dark ? o[Math.floor(Math.random() * Math.min(4, o.length))] : o[Math.random() < 0.75 ? 0 : 1] || o[0])?.id; again('dwell'); if (!m.to) { m.known = {}; return send(0); } }
  const f = g.fish[m.to]; if (!f) { m.to = null; return send(0); } const d = go(at(f)); if (d > 0.75) { if (wait('lost' + m.to, 6000, 9000)) { m.known[m.to] = 0; m.to = null; } return send(0); }
  if (!wait('dwell', 900, 2300 - m.lv * 700)) return send(1); const cm = (m.known[f.id] ??= sense(f)), worst = P.net.length >= 3 ? P.net[2] : 0, left = (g.until - now) / (D.ms || 1);
  const need = Math.max(worst * 1.12, D.cm[0] + (D.cm[1] - D.cm[0]) * (P.net.length < 3 ? 0.12 : 0.28) * (0.6 + left));
  if (cm < need || !P.bait) { if (P.bait || cm < need) { m.to = null; return send(1); } return send(1); } act({ k: 'hook', f: f.id, x: m.x, y: m.y }); m.to = null; send(1);
}
