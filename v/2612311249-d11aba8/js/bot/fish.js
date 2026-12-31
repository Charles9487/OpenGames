// 史萊姆拉大網的電腦成員：會移網角、會跟著真人的口令拉，也會慢半拍。真人一直沒喊時，由一隻電腦帶頭喊。
import { FISH, LEGS, AIR, shoal, at, layout, clampTip, ring, inside, sway, kingAt, kingPts, cues } from '../engine/games/fish-sea.js';
import { LOCK, LUNGE } from '../engine/games/fish.js';

const rnd = (a, b) => a + Math.random() * (b - a);
/** 網子圍到的東西值多少；別撈的東西倒扣。see：起霧時只算自己看得到的 */
function worth(fish, poly, t, got, see) { let v = 0, bad = false; if (poly.length < 3) return [0, false]; for (const f of fish) { if (f.t > t) break; if (got.includes(f.id)) continue; const a = at(f, t); if (!a || a[0] < 0 || a[2] > AIR || (see && !see(f, a)) || !inside(poly, a[0], a[1])) continue; const F = FISH[f.k]; if (F.bad) { v -= 9; bad = f.k; } else v += f.k === 'ch' ? 6 : F.$; } return [v, bad]; }

export function fish(x) {
  const { id, g, m, now, dt, act, wait, again, R } = x, i = g.ps.indexOf(id), slots = layout(g.ps.length), s = slots[i], off = (p) => g.out[p] > now;
  if (m.x == null || m.n !== g.ps.length) { m.n = g.ps.length; [m.x, m.y] = [s.x, s.y]; m.to = [s.x, s.y]; }
  const put = () => x.put([Math.round(now), +m.x.toFixed(2), +m.y.toFixed(2)]), say = (text, gap = 7000) => { if (now - (g.said || 0) < gap) return; g.said = now; R.event({ k: 'say', pid: id, text }); };
  if (g.phase === 'fork') { if (g.vote[id] == null && wait('v' + g.z, 1800, 5500)) { const h = g.ps.filter((p) => !R.s.players[p]?.bot).map((p) => g.vote[p]).find((v) => v != null); act({ k: 'v', v: h != null && Math.random() < 0.7 ? h : Math.floor(Math.random() * 2) }); } return put(); }
  if (g.phase !== 'run' && g.phase !== 'king') return put();
  if (g.torn) { if (wait('sew', 120, 260 - m.lv * 80)) { again('sew'); act({ k: 'sew', n: 1 }); } return put(); }
  const leg = LEGS[g.route[g.z]], u = (now - g.t0) / 1000, K = g.king, swim = K && K.st === 'swim', tip = (p, j) => { if (p === id) return [m.x, m.y]; const o = p && x.spots[p]; return o ? clampTip(slots[j], o[1], o[2]) : [slots[j].x, slots[j].y]; }, tips = slots.map((_, j) => tip(g.ps[j], j)), poly = (mine) => ring(slots, mine ? tips.map((t, j) => (j === i ? mine : t)) : tips, (j) => g.ps[j] && off(g.ps[j]));
  // 魚王拔河：照節拍，偶爾失手
  if (K && K.st === 'fight') { const L = cues(K.seed, K.rage); for (let j = K.i; j < Math.min(L.length, K.i + 2); j++) { const key = K.rage + '/' + j; if (now > K.t + L[j][0] + (L[j][1] === 'h' ? L[j][2] : 0) && m.cue !== key) { m.cue = key; act({ k: 'cue', i: j, ok: Math.random() < 0.74 + m.lv * 0.22 ? 1 : 0 }); break; } } return put(); }
  const school = K ? [] : shoal(g.seed, g.route[g.z], g.bait), see = leg.fog ? (f, a) => f.k === 'gl' || Math.hypot(a[0] - m.x, a[1] - m.y) < 3.4 : null, king = (p, t) => (p.length < 3 ? 0 : kingPts(kingAt(K.seed, (t - K.t) / 1000, K.rage)).filter(([a, b]) => inside(p, a, b)).length);
  // 移網角：半秒想一次，挑等一下圍得到最多魚的位置
  if (wait('mv', 350, 800)) { again('mv'); let best = -1e9; for (const [a, b] of [[m.x, m.y], [s.cx - s.hw, s.y0], [s.cx + s.hw, s.y0], [s.cx - s.hw, s.y1], [s.cx + s.hw, s.y1], [s.x, s.y], [s.cx, (s.y0 + s.y1) / 2], [s.cx, s.y0], [s.cx, s.y1], [s.cx - s.hw, (s.y0 + s.y1) / 2], [s.cx + s.hw, (s.y0 + s.y1) / 2]]) { const p = poly([a, b]), v = (K ? king(p, now + 700) * 3 : worth(school, p, u + 0.8, g.got, see)[0]) - Math.hypot(a - m.x, b - m.y) * 0.35 + rnd(0, 2 - m.lv * 1.6); if (v > best) { best = v; m.to = [a, b]; } } }
  const S = g.shark; if (S?.pid === id) { if (now > S.t0 + LOCK && m.dodge !== S.id) { m.dodge = S.id; m.safe = Math.random() < 0.5 + m.lv * 0.4; if (m.safe) m.to = [m.x > s.cx ? s.cx - s.hw : s.cx + s.hw, m.y > (s.y0 + s.y1) / 2 ? s.y0 : s.y1]; } if (now > S.t0 + LUNGE) act({ k: 'bit', id: S.id, ok: m.safe ? 1 : 0 }); }
  const dx = m.to[0] - m.x, dy = m.to[1] - m.y, d = Math.hypot(dx, dy), v = Math.min(d, (3 + m.lv * 1.6) * dt); if (d > 0.02) { m.x += (dx / d) * v; m.y += (dy / d) * v; } if (leg.sway) { const w = sway(u, i); m.x += w[0] * dt * 0.6; m.y += w[1] * dt * 0.6; } [m.x, m.y] = clampTip(s, m.x, m.y); put();
  if (off(id)) return;
  const pull = () => { m.done = g.n; act({ k: 'pull', n: g.n, t: Math.round(now), x: +m.x.toFixed(2), y: +m.y.toFixed(2) }); };
  if (g.pull) { // 有人拉了，跟上。強的反應快，偶爾恍神
    if (g.pull.w[id]) return; if (m.pn !== g.n) { m.pn = g.n; m.lag = now + (Math.random() < 0.05 - m.lv * 0.03 ? 900 : rnd(40, 300 - m.lv * 170)); } if (now >= m.lag) pull(); return;
  }
  // 沒有真人，或真人一直沒動，由第一隻電腦帶頭
  const bots = g.ps.filter((p) => R.s.players[p]?.bot && !off(p)), men = g.ps.filter((p) => R.on(p) && !R.s.players[p]?.bot && !off(p)); if (now < g.netAt + 60) { m.free = now; return; }
  const [w, bad] = K ? [swim && king(poly(), now + 120) >= 8 ? 20 : 0, false] : worth(school, poly(), u + 0.12, g.got, null);
  if (!K && leg.fog && worth(school, poly(), u + 0.2, g.got, see)[0] > 5) say('我這邊有好多魚！'); if (bad && Math.random() < 0.02) say(bad === 'jl' ? '有水母！' : bad === 'lg' ? '有木頭，等一下！' : '有河豚，先不要！', 9000);
  if (bots[0] !== id) return; if (men.length && now - (m.free || 0) < 4500) return;
  if (m.call) { if (now >= m.call) { m.call = 0; pull(); } return; }
  const next = K ? 0 : Math.max(worth(school, poly(), u + 0.5, g.got, null)[0], worth(school, poly(), u + 0.9, g.got, null)[0]); if (w >= (K ? 1 : 4) && next <= w + 1 && !bad) { if (men.length) { say('一、二，拉！', 2500); m.call = now + 380; } else pull(); }
}
