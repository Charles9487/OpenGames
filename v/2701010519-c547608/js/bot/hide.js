// 躲貓貓的電腦成員：找地方黏好、塗色（塗得多像看強度）、走來走去找人。
// 找人時只能靠「看著」慢慢起疑：塗得越像、離得越遠，要看越久；有時候會丟錯。
import { HINT, rate, ammo } from '../engine/games/hide.js';
import { scene, EYE, anySpot, core, gaze, route, grid, ray, look, sub, len, norm } from '../engine/games/hide-map.js';
import { rnd, any } from './util.js';

const SHARP = 1.4; // 電腦鬼的眼力。1.4 大約每關找到三到四成的人（test/bots/hide.mjs）
const turnTo = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; return a + d * k; };
export function hide(x) {
  const { id, g, m, now, dt, act, wait, again } = x, M = scene(g.at, g.act), b = g.B[id], P = g.P[id]; if (!P) return;
  if (m.st !== g.st) Object.assign(m, { st: g.st, w: {}, x: M.spawn[0] + rnd(-1, 1), z: M.spawn[1], yaw: Math.PI, pitch: 0, path: [], sus: {}, been: [], aim: null, mine: 0, ms: 0 });
  if (g.phase === 'hide' && b) {
    if (!b.s) { if (wait('spot', 2500, 9000)) { act({ k: 'stick', ...anySpot(M, Math.random), auto: 1 + Math.floor(Math.random() * 9999), q: +(0.42 + m.lv * 0.5 + rnd(-0.06, 0.06)).toFixed(2) }); again('spot'); } return; }
    if (!b.ok && wait('ok', 9000, 26000)) act({ k: 'done' }); return;
  }
  if (g.phase === 'show') { const n = g.ord[Math.floor((now - g.t0 - 1400) / 3800)]; if (n && n !== id && m.lk !== n) { m.lk = n; again('lk'); m.yes = Math.random() < 0.25 + (g.B[n].by ? 0 : 0.35); } if (n && m.lk === n && m.yes && wait('lk', 1500, 2600)) { m.yes = 0; act({ k: 'like', pid: n }); } return; }
  if (g.phase !== 'hunt') return; const seek = g.S.includes(id);
  // 有沒有人正在看我的身體
  if (b?.s && !b.by && !b.run) {
    let k = 0; for (const q of g.S) { const o = q !== id && x.spots[q]; if (o && now - o[0] < 1500) k = Math.max(k, gaze(M, b.s, [o[1], o[2], o[3], o[4]])); } m.mine += rate(k) * dt; if (k) m.ms += dt * 1000;
    if (m.mine > 0.5 && wait('seen', 1300)) { again('seen'); act({ k: 'seen', v: +m.mine.toFixed(1), ms: Math.round(m.ms) }); m.mine = m.ms = 0; }
    if (wait('whistle', 14000, 34000)) { again('whistle'); act({ k: 'whistle' }); }
  }
  if (!seek && !b?.by) return; // 被找到的就到處走走
  // ---- 找人 ----
  const eye = [m.x, EYE, m.z], late = g.until - now < HINT, left = Object.keys(g.B).filter((p) => p !== id && !g.B[p].by);
  let best = null;
  if (seek) for (const p of left) {
    const o = g.B[p]; if (o.run) { const f = x.spots[p]; if (f && len([f[1] - m.x, 0, f[2] - m.z]) < 6 && Math.random() < dt * 0.5) best = [p, [f[1], 0.3, f[2]]]; continue; }
    if (!o.s) continue; const k = gaze(M, o.s, [m.x, m.z, m.yaw, m.pitch]); m.sus[p] = Math.max(0, (m.sus[p] || 0) + (k ? k * SHARP * (0.1 + (1 - o.q) * 1.15) * (0.5 + m.lv) * (late ? 1.7 : 1) : -0.03) * dt); if (m.sus[p] > 1 && k) best = [p, core(o.s, 0.6)];
  }
  if (best && !m.aim && ammo(P, now) > 0) { m.aim = best; again('fire'); }
  if (seek && !m.aim && wait('miss', 9000, 24000)) { again('miss'); const h = ray(M, eye, look(m.yaw + rnd(-0.4, 0.4), rnd(-0.5, 0.2)), 6); if (h && ammo(P, now) > 2) m.aim = [null, h.p]; }
  if (m.aim) {
    const v = sub(m.aim[1], eye), l = len(v), y = Math.atan2(v[0], v[2]), pi = Math.asin(v[1] / l); m.yaw = turnTo(m.yaw, y, Math.min(1, dt * 6)); m.pitch += (pi - m.pitch) * Math.min(1, dt * 6);
    if (wait('fire', 450, 1100)) { act({ k: 'throw', to: m.aim[1].map((q) => +q.toFixed(2)), n: norm(sub(eye, m.aim[1])).map((q) => +q.toFixed(2)), hit: m.aim[0] || '' }); if (m.aim[0]) delete m.sus[m.aim[0]]; m.aim = null; }
  } else if (m.look > 0) { // 停下來東看西看
    m.look -= dt; if (!m.to || Math.abs(m.to[0] - m.yaw) < 0.06) m.to = [m.yaw + rnd(-1.6, 1.6), rnd(-0.45, 0.25)]; m.yaw = turnTo(m.yaw, m.to[0], Math.min(1, dt * 1.9)); m.pitch += (m.to[1] - m.pitch) * Math.min(1, dt * 1.9);
  } else {
    if (!m.path.length) { const G = grid(M); let to = null, far = -1; for (let i = 0; i < 6; i++) { const q = G.at(any(G.free)), d = Math.min(6, ...m.been.map((b) => Math.hypot(b[0] - q[0], b[1] - q[1]))) + Math.random(); if (d > far) { far = d; to = q; } } if (seek && late && left.length && Math.random() < 0.6) { const s = g.B[any(left)].s; if (s) to = [s.p[0] + s.n[0] * 1.8 + rnd(-1, 1), s.p[2] + s.n[2] * 1.8 + rnd(-1, 1)]; to = G.at(G.free.reduce((a, i) => { const [p, q] = G.at(i), [r, t] = G.at(a); return Math.hypot(p - to[0], q - to[1]) < Math.hypot(r - to[0], t - to[1]) ? i : a; }, G.free[0])); } m.path = route(M, [m.x, m.z], to); m.been.push(to); if (m.been.length > 9) m.been.shift(); m.look = rnd(0.8, 2.4); if (!m.path.length) return; m.next = m.look; m.look = 0; }
    const [tx, tz] = m.path[0], dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz); if (d < 0.14) { m.path.shift(); if (!m.path.length) m.look = m.next || 1.5; } else { const v = Math.min(d, 2.1 * dt); m.x += (dx / d) * v; m.z += (dz / d) * v; m.yaw = turnTo(m.yaw, Math.atan2(dx, dz), Math.min(1, dt * 4)); m.pitch += (-0.08 - m.pitch) * dt * 2; }
  }
  x.put([Math.round(now), +m.x.toFixed(2), +m.z.toFixed(2), +m.yaw.toFixed(2), +m.pitch.toFixed(2), 0]);
}
