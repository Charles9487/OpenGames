// 史萊姆疊高塔的電腦成員。跟真人同隊時先擺好、停住，讓真人來配合；真人太久沒對上，才慢慢轉過去幫忙。
import { crane, lean, first, gap, tol, toward, mul, rot, norm, pack, unpack } from '../fit-sim.js';
import { rnd } from './util.js';
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.283 * Math.random());

/** 先擺好等隊友的樣子：正正的、好看懂，但離隊友現在的方向夠遠，才不會一開始就碰巧拼起來 */
const pose = (his) => { let q; for (let i = 0; i < 20; i++) { q = norm(mul(rot(0, 1, 0, rnd(-0.6, 0.6)), mul(rot(1, 0, 0, rnd(-0.1, 0.4)), mul(rot(0, 0, 1, rnd(-0.25, 0.25)), rot(1, 0, 0, (Math.floor(rnd(0, 4)) * Math.PI) / 2))))); if (gap(q, his) > 75) break; } return q; };

/** 放下去：等方塊晃到對準的位置才點。塔歪了就往另一邊放一點；每一隻的準度不同 */
function drop(x, T) {
  const { m, now, act, g } = x, h = T.hang; if (h.pid !== x.id) return;
  if (m.hang !== T.i + '/' + h.n) { const X = T.tw.map((q) => q[0]), L = lean(X, 0, T.tw.map((q) => q[5])), aim = (X.at(-1) ?? 0) - (L.r > 0.6 ? L.s * 0.2 : 0); let t = h.t0 + rnd(500, 1900); for (let k = 0; k < 400 && Math.sign(crane(h, t) - aim) === Math.sign(crane(h, t + 20) - aim); k++) t += 20; m.hang = T.i + '/' + h.n; m.at = t + gauss() * (125 - m.lv * 65); }
  if (now >= m.at) act({ k: 'drop', n: h.n, t: Math.min(now, m.at) }); void g;
}
/** 一起合體：隊友是真人就數「三、二、一」再按，真人搶先按了就馬上跟；都是電腦就照同一個拍子按，各自有點誤差 */
function join(x, T, b, mate, human) {
  const { id, m, now, act } = x, k = 'j' + T.i + '/' + b.n + '/' + b.i; if (now < b.on || b.tap[id] != null) return; const his = b.tap[mate];
  if (m.join !== k) { m.join = k; m.press = b.on + 700 + (b.seed % 700) + gauss() * (320 - m.lv * 150) * (1 + 0.2 * (3 - b.d)) / 1.4; m.late = rnd(90, 260); if (human) act({ k: 'count', n: b.n, i: b.i, t: Math.round((m.press = now + 2500)) }); m.press += human ? gauss() * 30 : 0; }
  const at = human && his != null && his + m.late < m.press ? Math.max(now - 60, his + m.late) : m.press; if (now >= at) act({ k: 'press', n: b.n, i: b.i, t: Math.round(at) });
}
/** 突發狀況：扶塔、趕鳥、點隕石。反應有快有慢，偶爾會按錯邊、漏掉幾顆 */
function event(x, T) {
  const { m, now, act, g } = x, e = g.ev, v = T.ev; if (!v || now < e.go) return;
  if (v.hold) { const w = e.list[e.i], k = 'w' + e.t0 + e.i; if (w && now > w.w && x.wait(k, 350, 1500 - m.lv * 600) && m.did !== k) { m.did = k; act({ k: 'hold', v: Math.random() < 0.08 ? -w.s : w.s }); } }
  else if (e.k === 'bird') { if (!v.out && x.wait('b', 150, 470 - m.lv * 190)) { x.again('b'); act({ k: 'tap', v: 1 }); } }
  else e.list.forEach((w, i) => { if (now < w.t || now > w.e || v.hit[i]) return; const k = e.t0 + '/' + i; m.rock ??= {}; m.rock[k] ??= Math.random() < 0.34 + m.lv * 0.3 ? w.t + rnd(900, 2300) : 1e15; if (now > m.rock[k]) act({ k: 'rock', i }); });
}

export function fit(x) {
  const { id, g, m, now, act } = x, T = g.T.find((q) => q.m.includes(id)); if (!T) return; const bot = (p) => !!x.R.s.players[p]?.bot, men = T.m.some((p) => !bot(p) && x.R.on(p));
  if (g.phase === 'ev') return event(x, T); if (T.hang) return drop(x, T);
  const b = T.blk; if (g.phase !== 'build' || !b || (b.a !== id && b.b !== id)) return; const side = b.b === id ? 1 : 0, mate = side ? b.a : b.b, key = T.i + '/' + b.n; if (b.on && !b.fit) return join(x, T, b, mate, mate && !bot(mate));
  if (m.key !== key) { // 新的一塊
    const hard = (b.kind === 'blind' ? 4500 : 0) + (b.lv > 1 ? 1500 : 0);
    Object.assign(m, { key, q: first(b.seed, side, b.lv), nice: pose(first(b.seed, 1 - side, b.lv)), t0: now + rnd(500, 1300), help: now + (men ? rnd(13000, 19000) : rnd(5500, 11500) + hard - m.lv * 3000), hold: 0, wob: rnd(0, 6) });
    if (men) m.help += hard;
  }
  const o = mate && x.spots[mate], live = o && o[5] === b.n, his = live ? unpack(o.slice(1, 5)) : first(b.seed, 1 - side, b.lv), lead = !mate ? false : bot(mate) ? side === 0 : true, locked = b.kind === 'blind' && b.who !== side, still = !live || !o[6] || now - o[0] > 700;
  const speed = (deg) => Math.min(1, x.dt) * deg;
  if (!b.fit && now > m.t0 && !locked) {
    const blind = b.kind === 'blind';
    if (blind) { // 被蒙眼：照隊友喊的慢慢轉，偶爾轉錯邊
      if (now > m.t0 + 1500) { const k = Math.sin(now / 900 + m.wob); m.q = k > -0.35 ? toward(m.q, his, speed(men ? 26 : 42)) : norm(mul(rot(0.2, 1, 0.3, speed(22) * 0.0174), m.q)); }
    } else if (lead && now < m.help) m.q = toward(m.q, m.nice, speed(110));
    else if (now > m.help) { if (!men || still) m.q = toward(m.q, his, speed(men ? 38 : 95)); }
    else if (!lead) m.q = norm(mul(rot(Math.sin(now / 1300 + m.wob), Math.cos(now / 900), 0.4, speed(38) * 0.0174), m.q)); // 還在找方向
  }
  const ok = !b.fit && gap(m.q, his) < tol(b) * 0.9;
  if (ok) { m.hold ||= now; if (now - m.hold > 380 && x.wait('say' + key, 0)) { x.again('say' + key); m.hold = now; act({ k: 'fit', n: b.n }); } } else m.hold = 0;
  if (!m.sent || now - m.sent > 60) { m.sent = now; x.put([Math.round(now), ...pack(m.q), b.n, 0]); }
}
