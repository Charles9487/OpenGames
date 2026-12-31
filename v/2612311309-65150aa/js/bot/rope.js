// 霓虹牽線隊的電腦成員：可以當隊友，也可以當對手。
// 隊友是真人時先照自己的分工走；等真人站上插座不動，就把剩下的部分補完。
import { SPEED, SOCK, start, walk, keep, steer, trace, join, back, enc, dec } from '../rope-geo.js';
import { build, judge, splits } from '../rope-map.js';
import { owners } from '../engine/games/rope.js';
const rnd = (a, b) => a + Math.random() * (b - a);

export function rope(x) {
  const { g, id, now, m } = x, R = x.R; if (g.phase === 'end') return; if (g.phase !== 'play') return void (x.wait('ok', 2500, 4500) && !g.ok?.[id] && x.act({ k: 'ok' }));
  const ti = g.T.findIndex((t) => t.m.includes(id)), t = g.T[ti]; if (!t || t.fin) return; const f = g.fl[t.f], F = build(f), own = owners(R, t), my = [0, 1].filter((e) => own[e] === id), man = (p) => !R.s.players[p]?.bot;
  const helper = t.m.some(man), rival = Math.max(-1, ...g.T.filter((q) => q !== t && q.m.some(man)).map((q) => q.f)), lead = helper || rival < 0 ? 0 : t.f - rival;
  if (m.ep !== t.ep) { const again = m.f === t.f; Object.assign(m, { ep: t.ep, f: t.f, e: {}, k: {}, still: 0, rest: 0, go: Math.max(now, t.t0) + (again ? rnd(500, 1500) : f.m === 'roof' ? rnd(700, 2200) : helper ? rnd(1200, 2600) : rnd(2600, 8000 - m.lv * 2800) + (f.m2 ? rnd(500, 3000) : 0) + (lead >= 2 ? 9000 : lead >= 1 ? 5000 : lead <= -1 ? -1500 : 0)), oops: !again && f.m !== 'guide' && f.m !== 'roof' && Math.random() < 0.55 - m.lv * 0.4 ? { p: [rnd(2, 12), rnd(1.5, 6)], ms: rnd(1100, 2300) } : null }); for (const e of [0, 1]) m.e[e] = start(F.M, F.spawn[e]); }
  const oth = my.length === 2 ? null : 1 - my[0]; if (oth !== null) { const d = x.spots[own[oth]], s = d?.[1] === t.ep ? dec(d, oth) : null; if (s) { const o = m.e[oth]; if (Math.hypot(s.x - o.x, s.y - o.y) > 0.12) m.still = now; m.e[oth] = s; } }
  const send = () => x.put(enc(now, t.ep, my.map((e) => [e, m.e[e]]))); if (now < t.t0) return send();
  if (now > m.go && now > m.rest) {
    if (Math.random() < x.dt * 0.12) m.rest = now + rnd(250, 900);
    const sp = SPEED * (0.46 + m.lv * 0.3) * (lead >= 2 ? 0.55 : lead >= 1 ? 0.7 : lead <= -2 ? 1.2 : 1) * x.dt;
    for (const e of my) {
      const s = m.e[e]; let to, seq = null, d;
      if (m.oops && now < m.go + m.oops.ms) to = m.oops.p; // 走錯一下
      else {
        const P = splits(F); let so = e ^ P.flip, w = P.w[e]; const o = oth === null ? null : m.e[oth], at = o && man(own[oth]) && now - m.still > 700 ? [0, 1].find((k) => Math.hypot(o.x - F.sock[k][0], o.y - F.sock[k][1]) < SOCK) : undefined;
        if (at !== undefined) { // 隊友已經就位：照繩子現在的樣子，算出自己還要怎麼繞
          so = 1 - at; const c = walk(F.M, { ...o, w: [] }, ...F.sock[at]).w, G = at === 0 ? F.goal : back(F.goal); w = e === 1 ? join(back(F.base), o.w, c, G) : join(F.base, o.w, c, G);
        }
        to = F.sock[so]; seq = join(back(s.w), w);
      }
      seq ??= trace(F.M, [[s.x, s.y], to]).w; d = steer(F, s, seq, to); const n = Math.min(sp, d.d), [a, b] = keep(F, s.x + d.x * n, s.y + d.y * n); walk(F.M, s, a, b);
    }
  }
  send(); judge(F, f, t, m.e[0], m.e[1], now, m.k, x.act);
}
