// 電腦成員：六款快玩
import { match } from '../engine/games/color.js';
import { rnd, any } from './util.js';

export function micro(x) { const { g, m, now, act, id } = x; if (g.phase !== 'play' || g.res[id] || now < g.at) return; if (m.round !== g.round) { m.round = g.round; m.ms = g.dur * rnd(0.3, 0.92 - m.lv * 0.25); m.ok = Math.random() < 0.6 + m.lv * 0.35; } if (now >= g.at + m.ms) act({ k: 'res', round: g.round, ok: m.ok, ms: Math.round(m.ms) }); }
export function pop(x) { const { g, m, act, wait, again, id } = x; if (g.phase !== 'turn' || g.ps[g.turn] !== id) { m.want = 0; m.w = {}; return; } if (!m.want) m.want = 1 + Math.floor(Math.random() ** 1.6 * 5); if (!wait('p', 650, 1500)) return; again('p'); if (g.mine < m.want) act({ k: 'pump' }); else act({ k: 'pass' }); }
export function kitchen(x) {
  const { g, m, act, wait, again, id, R } = x; if (g.phase === 'rush') { if (wait('mash', 180, 320)) { again('mash'); act({ k: 'mash', n: 1 }); } return; } if (g.phase !== 'cook') return;
  const o = g.ord[id]; if (o && m.said !== o.n && wait('say' + o.n, 300, 900)) { m.said = o.n; if (!R.s.players[g.ctl[o.cid].pid]?.bot) R.event({ k: 'botsay', pid: id, text: o.text }); } // 廚具在真人手上，喊給他看
  for (const [p, q] of Object.entries(g.ord)) if (g.ctl[q.cid]?.pid === id && wait('do' + p + q.n, 1700, 5200 - m.lv * 1800)) { const c = g.ctl[q.cid]; act({ k: 'set', id: c.id, v: q.want }); return; }
}
export function draw(x) {
  const { g, id, act, wait } = x;
  if (g.phase === 'draw' && g.order[g.i % g.order.length] === id && wait('l' + g.i, 2200, 4500)) { let a = rnd(250, 750), b = rnd(250, 750), d = rnd(0, 6.28); const pts = [], turn = rnd(-0.5, 0.5); for (let i = 0; i < 14; i++) { pts.push(Math.round(a), Math.round(b)); d += turn + rnd(-0.15, 0.15); a = Math.max(60, Math.min(940, a + Math.cos(d) * 34)); b = Math.max(60, Math.min(940, b + Math.sin(d) * 34)); } act({ k: 'line', pts }); }
  if (g.phase === 'vote' && !g.votes[id] && wait('v', 3000, 8000)) act({ k: 'vote', pid: any(g.order.filter((p) => p !== id)) });
  if (g.phase === 'guess' && g.fake === id && wait('g', 3000, 6000)) act({ k: 'guess', w: any(g.opts) });
}
export function color(x) { const { g, id, act, wait } = x; if (g.phase !== 'find' || g.shot[id]?.lock) return; if (!g.shot[id]) { if (!wait('s' + g.round, 6000, 17000)) return; const n = parseInt(g.target[1].slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v + rnd(-1, 1) * (62 - x.m.lv * 34))))); return act({ k: 'shot', hex: '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('') }); } if (wait('k' + g.round, 1200, 6000)) act({ k: 'lock' }); }
export function red(x) {
  const { g, id, m, now, act, wait, again } = x; if (now < g.t0 || g.done.includes(id)) return; const s = now >= g.seg.at ? g.seg : g.prev; if (m.seg !== s.n) { m.seg = s.n; m.stop = now + rnd(150, 420); if (s.awake && s.n > 1 && Math.random() < 0.3 - m.lv * 0.2) return act({ k: 'caught', n: s.n }); }
  if (!s.awake && wait('r', 400)) { again('r'); act({ k: 'run', d: rnd(0.9, 1.5 + m.lv * 0.9) }); }
}
