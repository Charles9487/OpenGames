// 甩尾盃的車子物理。純計算，手機畫面和測試共用。
import { N, LAPS, KARTS, TRACKS, track, point } from './engine/games/kart.js';
export const TOP = [0, 13.6, 16.2], LEVEL = [0.5, 1.2, 2.1], BOOST = [0, 650, 1150, 1900];
export const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
export const spawn = (T, [x, y, a], kart) => { const k = { x, y, a, va: a, v: 0, dr: 0, ch: 0, hop: 0, boost: 0, spin: 0, inv: 0, bub: 0, hot: 0, rocket: 0, stall: 0, idx: 0, laps: -1, off: false, d: 0, kart: kart || 'even', slip: 0, steer: 0 }; locate(T, k, true); return k; };
function locate(T, k, all) {
  let m = 1e9, b = k.idx; for (let j = all ? 0 : -12; j < (all ? N : 16); j++) { const i = (((all ? j : k.idx + j) % N) + N) % N, d = (T.pts[i][0] - k.x) ** 2 + (T.pts[i][1] - k.y) ** 2; if (d < m) { m = d; b = i; } }
  let q = b - k.idx; if (!all) { if (q > N / 2) { q -= N; k.laps--; } else if (q < -N / 2) { q += N; k.laps++; } } k.idx = b; const [x, y, a] = T.pts[b]; k.d = -(k.x - x) * Math.sin(a) + (k.y - y) * Math.cos(a); return Math.sqrt(m);
}
export const prog = (k) => k.laps + k.idx / N;
export const level = (k) => LEVEL.filter((l) => k.ch >= l).length;
/** 目前保護中（泡泡、辣椒、衝天炮、剛被打完） */
export const safe = (k, now) => now < k.bub || now < k.hot || now < k.rocket || now < k.inv;
/** 被打到。回傳 true 表示真的打滑 */
export function hurt(k, now, ms = 1100) { if (now < k.inv && now >= k.bub) return false; if (now < k.bub) { k.bub = 0; k.inv = now + 900; return false; } if (now < k.hot || now < k.rocket) return false; k.spin = now + ms; k.inv = now + ms + 1800; k.v *= 0.3; k.dr = 0; k.ch = 0; k.boost = 0; return true; }

/** i：{ s：方向 -1 到 1, drift：甩尾鍵 }；o：{ top, ti：賽道編號, gap：落後第一名幾圈, auto } → 回傳發生的事 */
export function step(k, i, dt, now, T, o) {
  const K = KARTS[k.kart], D = TRACKS[o.ti], ev = []; let s = Math.max(-1, Math.min(1, i.s)); const spin = now < k.spin, rocket = now < k.rocket, auto = o.auto || rocket;
  if (auto) { const p = T.pts[(k.idx + (rocket ? 9 : 7)) % N]; s = Math.max(-1, Math.min(1, wrap(Math.atan2(p[1] - k.y, p[0] - k.x) - k.a) * 2.6)); k.dr = 0; k.ch = 0; }
  k.steer += (s - k.steer) * Math.min(1, dt * 14); s = k.steer;
  // 甩尾：按住並轉向，放開就噴出去
  if (!auto && !spin) {
    if (i.drift && !k.held) { k.held = true; k.hop = now; } if (!i.drift) k.held = false;
    if (k.held && !k.dr && Math.abs(s) > 0.3 && k.v > o.top * 0.45 && now - k.hop > 60) { k.dr = Math.sign(s); k.ch = 0; ev.push('drift'); }
    if (k.dr && (!i.drift || k.off || k.v < o.top * 0.35)) { const l = k.off ? 0 : level(k); if (l) { k.boost = Math.max(k.boost, now + BOOST[l]); ev.push('boost' + l); } k.dr = 0; k.ch = 0; }
  }
  const boosting = now < k.boost, max = o.top * K.max * (rocket ? 1.85 : now < k.hot ? 1.24 : 1) * (boosting && !rocket ? 1.36 : 1) * (1 + Math.min(0.06, Math.max(0, o.gap || 0) * 0.16)) * (o.auto && !rocket ? 0.75 : 1) * (k.off && !boosting && !rocket && now >= k.hot ? 0.5 : 1);
  const turn = K.turn * (1.95 + (o.top - 13.6) * 0.09) * Math.min(1, k.v / 5); let w = s * turn;
  if (k.dr) { const l = level(k), into = s * k.dr; w = k.dr * turn * (0.72 + 0.62 * into); k.ch += dt * (0.62 + 0.55 * Math.max(-0.4, into)) * K.drift; if (level(k) > l) ev.push('lv' + level(k)); }
  if (spin) w = 0; k.a = wrap(k.a + w * dt); const ice = (D.ice || []).some(([a, b]) => k.idx / N >= a && k.idx / N < b); k.ice = ice; const grip = auto ? 14 : ice ? 2.1 : k.dr ? 4.6 : 9; k.va = wrap(k.va + wrap(k.a - k.va) * Math.min(1, grip * dt));
  if (now < k.stall) k.v *= 1 - 3 * dt; else if (spin) k.v += (o.top * 0.12 - k.v) * Math.min(1, 3 * dt); else if (k.v < max) k.v += (max - k.v) * Math.min(1, (boosting || rocket ? 5 : 0.95 * K.acc) * dt) + 1.2 * dt; else k.v += (max - k.v) * Math.min(1, (k.off ? 3.2 : 1.8) * dt);
  k.x += Math.cos(k.va) * k.v * dt; k.y += Math.sin(k.va) * k.v * dt; const dist = locate(T, k); k.off = dist > D.w; const lim = D.w + 2.8;
  if (dist > lim) { const [x, y, a] = T.pts[k.idx], f = lim / dist; k.x = x + (k.x - x) * f; k.y = y + (k.y - y) * f; const way = Math.cos(wrap(k.va - a)) >= 0 ? a : wrap(a + Math.PI); k.va = wrap(k.va + wrap(way - k.va) * Math.min(1, 9 * dt)); k.a = wrap(k.a + wrap(way - k.a) * Math.min(1, 4 * dt)); k.v *= 1 - 1.1 * dt; if (!k.bump || now - k.bump > 700) { k.bump = now; ev.push('wall'); } }
  if (prog(k) >= LAPS) ev.push('goal'); return ev;
}
/** 橫越障礙現在在哪 */
export const mobs = (ti, now) => (TRACKS[ti].mob || []).map(([f, per]) => point(track(ti), f, Math.sin((now / per) * Math.PI) * TRACKS[ti].w * 0.85));
/** 電腦駕駛：看前面幾格決定方向，彎大就甩尾 */
export function pilot(k, T, ti, skill = 1, lane = 0) {
  const L = 8 + Math.round(k.v * 0.55), p = T.pts[(k.idx + L) % N], q = T.pts[(k.idx + L + 14) % N], x = p[0] - Math.sin(p[2]) * lane, y = p[1] + Math.cos(p[2]) * lane, e = wrap(Math.atan2(y - k.y, x - k.x) - k.a), bend = wrap(q[2] - T.pts[k.idx][2]);
  const drift = skill > 0.5 && (k.dr ? Math.abs(bend) > 0.35 && Math.sign(bend) === k.dr && Math.abs(k.d) < TRACKS[ti].w * 0.8 : Math.abs(bend) > 0.9 && Math.abs(e) > 0.12); return { s: Math.max(-1, Math.min(1, e * (k.dr ? 2.2 : 3))), drift };
}
