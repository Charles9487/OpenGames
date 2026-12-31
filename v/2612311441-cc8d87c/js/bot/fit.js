// 合體機甲的電腦成員。跟真人同隊時先擺好、停住，讓真人來配合；真人太久沒對上，才慢慢轉過去幫忙。
import { first, gap, tol, toward, mul, rot, norm, pack, unpack } from '../fit-sim.js';
const rnd = (a, b) => a + Math.random() * (b - a);

/** 先擺好等隊友的樣子：正正的、好看懂，但離隊友現在的方向夠遠，才不會一開始就碰巧合體 */
const pose = (his) => { let q; for (let i = 0; i < 20; i++) { q = norm(mul(rot(0, 1, 0, rnd(-0.6, 0.6)), mul(rot(1, 0, 0, rnd(-0.1, 0.4)), mul(rot(0, 0, 1, rnd(-0.25, 0.25)), rot(1, 0, 0, (Math.floor(rnd(0, 4)) * Math.PI) / 2))))); if (gap(q, his) > 75) break; } return q; };

export function fit(x) {
  const { id, g, m, now, act } = x, T = g.T.find((q) => q.m.includes(id)); if (!T) return; const bot = (p) => !!x.R.s.players[p]?.bot, men = T.m.some((p) => !bot(p) && x.R.on(p));
  if (T.menu) { const k = 'mv' + T.menu.until; if (x.wait(k, men ? 5200 : 1500, men ? 6500 : 3800)) act({ k: 'mv', v: T.menu.fix && T.hp <= 3 && Math.random() < 0.6 ? 'fix' : Math.random() < 0.45 ? 'heavy' : 'jab' }); return; }
  const b = T.blk; if (!b || (b.a !== id && b.b !== id)) return; const side = b.b === id ? 1 : 0, mate = side ? b.a : b.b, key = T.i + '/' + b.n;
  if (m.key !== key) { // 新的一塊
    const hard = { plain: 0, slip: 1500, gray: 5000, pick: 4000, blind: 4500 }[b.kind] + (b.lv > 1 ? 1500 : 0);
    Object.assign(m, { key, q: first(b.seed, side, b.lv), nice: pose(first(b.seed, 1 - side, b.lv)), t0: now + rnd(500, 1300), help: now + (men ? rnd(13000, 19000) : rnd(5500, 11500) + hard - m.lv * 3000), c: b.kind === 'pick' && b.who === side ? Math.floor(Math.random() * 3) : 0, hold: 0, wob: rnd(0, 6) });
    if (men) m.help += hard;
  }
  const o = mate && x.spots[mate], live = o && o[5] === b.n, his = live ? unpack(o.slice(1, 5)) : first(b.seed, 1 - side, b.lv), lead = !mate ? false : bot(mate) ? side === 0 : true, locked = b.kind === 'blind' && b.who !== side, still = !live || !o[6] || now - o[0] > 700;
  const speed = (deg) => Math.min(1, x.dt) * deg;
  if (!b.fit && now > m.t0 && !locked) {
    if (b.kind === 'pick' && b.who === side && now > m.help - 2500 && m.c !== b.ans && x.wait('c' + key + m.c, 700, 1600)) m.c = (m.c + 1) % 3;
    const blind = b.kind === 'blind';
    if (blind) { // 被蒙眼：照隊友喊的慢慢轉，偶爾轉錯邊
      if (now > m.t0 + 1500) { const k = Math.sin(now / 900 + m.wob); m.q = k > -0.35 ? toward(m.q, his, speed(men ? 26 : 42)) : norm(mul(rot(0.2, 1, 0.3, speed(22) * 0.0174), m.q)); }
    } else if (lead && now < m.help) m.q = toward(m.q, m.nice, speed(110));
    else if (now > m.help) { if (!men || still) m.q = toward(m.q, his, speed(men ? 38 : 95)); }
    else if (!lead) m.q = norm(mul(rot(Math.sin(now / 1300 + m.wob), Math.cos(now / 900), 0.4, speed(38) * 0.0174), m.q)); // 還在找方向
  }
  const c = b.kind === 'pick' ? (b.who === side ? m.c : live ? o[7] : -1) : 0, ok = !b.fit && gap(m.q, his) < tol(b) * 0.9 && (b.kind !== 'pick' || c === b.ans);
  if (ok) { m.hold ||= now; if (now - m.hold > 380 && x.wait('say' + key, 0)) { x.again('say' + key); m.hold = now; act({ k: 'fit', n: b.n, c }); } } else m.hold = 0;
  if (!m.sent || now - m.sent > 60) { m.sent = now; x.put([Math.round(now), ...pack(m.q), b.n, 0, m.c]); }
}

