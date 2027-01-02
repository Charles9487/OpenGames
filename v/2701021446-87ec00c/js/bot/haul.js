// 史萊姆扛水晶的電腦成員。走法是事先算好的（haul-path.js）：兩個都是電腦就照著走；
// 隊友是真人時讓真人帶路，看他走到哪裡，就把自己這一頭擺到配合的位置。
import { build, LEVEL, front } from '../haul-map.js';
import { Carry, nearest, danger, bones, exposed, assist, dec, enc, BOOST_MS } from '../haul-sim.js';
import { owners } from '../engine/games/haul.js';
const rnd = (a, b) => a + Math.random() * (b - a), cl = (x, y) => { const m = Math.hypot(x, y); return m > 1 ? { x: x / m, y: y / m } : { x, y }; };
/** 兩個電腦一隊時共用的決定：在等機關、哪一段已經決定衝了 */
const shared = new WeakMap();
export function haul(x) {
  const { g, id, now, m, R } = x; if (g.phase === 'team') return void (x.wait('ok', 2500, 4500) && !g.ok?.[id] && x.act({ k: 'ok' })); if (g.phase !== 'play') return;
  const ti = g.T.findIndex((t) => t.m.includes(id)), t = g.T[ti]; if (!t) return; const M = build(g.zs), o = owners(R, t), own = [o[0] === id, o[1] === id]; if (!own[0] && !own[1]) return; const me = own[0] ? 0 : 1, he = 1 - me, solo = own[0] && own[1], man = (p) => !R.s.players[p]?.bot, helper = !solo && man(o[he]);
  m.c ||= new Carry(M, x.act); m.c.act = x.act; if (m.c.M !== M) m.c = new Carry(M, x.act); const c = m.c, d = solo ? null : dec(x.spots[o[he]], he), mate = [null, null]; if (d && d[2] === t.ep) mate[he] = d;
  const q = M.z[t.z], input = [{ x: 0, y: 0 }, { x: 0, y: 0 }]; if (!c.s) { c.tick({ g, t, own, mate, input, now, dt: 0.01 }); } const { a, b } = c.s, E = [a, b];
  if (t.fin) { if (!helper) for (const e of [0, 1]) input[e] = cl((M.mouth + (ti - (g.T.length - 1) / 2) * 4 + (e ? 1.5 : -1.5) - E[e].x) * 0.6, (4.6 - E[e].y) * 0.6); c.tick({ g, t, own, mate, input, now, dt: x.dt }); return x.put(enc(now, c)); }
  // 找自己在路線的哪裡
  if (m.z !== t.z || m.ep !== t.ep) { m.z = t.z; m.ep = t.ep; m.at = null; } const w = helper ? (he ? [0.25, 1] : [1, 0.25]) : [1, 1]; let n = nearest(q, a, b, w, m.at); if (!m.at || n[2] > 5) { const f = nearest(q, a, b, w); if (!m.at || f[2] < n[2] * 0.5) n = f; } m.at = n; const [dir, i] = n, P = q.path[dir], X = exposed(M, t.z, dir), lv = m.lv;
  const T = now - g.go, free = now >= t.st && now >= g.go; if (T < 0) { c.tick({ g, t, own, mate, input, now, dt: x.dt }); return x.put(enc(now, c)); }
  const rival = Math.max(-1, ...g.T.filter((u) => u !== t && u.m.some(man)).map((u) => (u.fin ? 9 : u.z + u.s))), lead = helper || rival < 0 ? 0 : t.z + t.s - rival, soft = [0, 1, 0.6, 0.25][g.lv]; // 領先真人太多就放慢，落後就快一點
  const sp = helper ? 1 : (0.5 + lv * 0.32 + g.lv * 0.04) * (lead > 0.35 ? 1 - 0.42 * soft : lead < -0.5 ? 1.15 : 1); const wall = M.gates.find((v) => v.z === t.z && !g.open.includes(v.i)), near = wall && E.some((e) => e.x > wall.x - 1.5 && e.x < wall.x + wall.w + 1.5 && e.y > wall.y - 0.5 && e.y < wall.y + wall.h + 0.5), up = now < t.up + BOOST_MS;
  let go = i + (up ? 7 : 3), stop = false;
  if (!helper && free) {
    // 前面有機關：先算整段過不過得去，過不去就在外面等。兩個電腦要一起停、一起走，所以由甲決定，乙照著做
    let S = shared.get(t); if (!S || S.ep !== t.ep || S.z !== t.z) shared.set(t, (S = { ep: t.ep, z: t.z, skip: -1, hold: 0, lv: 1, oops: null })); S.lv = Math.min(S.lv, lv);
    if (me === 0 || solo) {
      let p = i; while (p < P.length && p < i + 4 && !X[p]) p++;
      if (!X[i] && p < P.length && p < i + 4 && S.skip !== p) { const v = 2.9 * Math.min(1, sp); let ok = true; for (let j = p; j < P.length && X[j] && ok; j++) { const at = T + ((j - i) * 450) / v + 100, B = bones(q.shape, { x: P[j][0], y: P[j][1] }, { x: P[j][2], y: P[j][3] }); for (const k of [-300, -100, 100, 300, 520]) if (danger(q, B, at + k, g.lv)) { ok = false; break; } } if (ok || (S.hold && now - S.hold > 9000) || Math.random() < x.dt * (1 - S.lv) * 0.12) { S.hold = 0; S.skip = p; } else S.hold ||= now; } else S.hold = 0; // 偶爾會等不及
    }
    stop = !!S.hold; m.hold = S.hold;
    if (!stop && Math.random() < x.dt * (0.13 - lv * 0.09)) m.oops = { t: now + rnd(250, 520), a: rnd(0, 6.28) }; // 手滑一下
    if (Math.random() < x.dt * 0.05) m.rest = now + rnd(300, 1100);
  }
  if (stop) go = i; const to = P[Math.min(P.length - 1, go)];
  for (const e of [0, 1]) {
    if (!own[e] || !free) continue; if (helper) { input[e] = assist(q, P, i, E, e, now, m, up, X); continue; }
    const k = E[e], dx = to[e * 2] - k.x, dy = to[e * 2 + 1] - k.y;
    let v = cl(dx * 1.5, dy * 1.5); if (now < (m.rest || 0) && !X[i]) v = { x: 0, y: 0 }; if (m.oops && now < m.oops.t) v = { x: Math.cos(m.oops.a), y: Math.sin(m.oops.a) }; const l = Math.hypot(v.x, v.y); if (l > 0.35) v = { x: (v.x / l) * sp, y: (v.y / l) * sp }; input[e] = v;
  }
  c.tick({ g, t, own, mate, input, now, dt: x.dt }); x.put(enc(now, c));
  // 嘿咻：隊友按了就跟著按；兩個都是電腦時，遇到石牆或落石快追上才按
  const call = !solo && now - (t.hv[o[he]] || -1e9) < LEVEL[g.lv].sync; if (call && free && now > t.up + 1100) { if (x.wait('hv', 70, 300)) { x.again('hv'); if (Math.random() < 0.96) x.act({ k: 'heave' }); } } else if (!helper && free && now > t.up + 1500 && me === 0) { const late = q.chase && front(t, now, g.lv) > c.far - 3.5; if (near || (late && !X[i] && !m.hold)) { if (x.wait('hey', 500, 1700)) { x.again('hey'); x.act({ k: 'heave' }); } } }
}
