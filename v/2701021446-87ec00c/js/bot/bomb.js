// 電腦成員：史萊姆傳炸彈。拿到炸彈會先賺一點錢再丟，紅了就急著丟；沒拿到的會躲、撿錢、搶金炸彈。打回去和閃開都要抓時機，會失手。
import { W, H, R, FLOORS, RANGE, DODGE, furn, belts, blocked, clear, inHole, gapTo, radius, skyCoins, skyY, spawn, step, ram, shove, part, target, pack, BAT } from '../engine/games/bomb-map.js';
import { rnd, any } from './util.js';
const { hypot, atan2, cos, sin, abs, max, min, PI } = Math, d2 = (a, b) => hypot(a.x - b.x, a.y - b.y);

/** 繞過洞和家具往目標走：看好幾個方向，挑最順的 */
function steer(b, E, tx, ty, avoid = [], dist = 0) {
  const dx = tx - b.x, dy = ty - b.y, d = hypot(dx, dy); if (d < 0.22 + dist) return [0, 0]; const a0 = atan2(dy, dx); let best = null, bs = -1e9;
  for (let k = 0; k < 12; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.52, ux = cos(a), uy = sin(a); let s = cos(a - a0) * 1.2; for (const r of [0.45, 0.95]) { const x = b.x + ux * min(r, d), y = b.y + uy * min(r, d); if (inHole(E.holes, x, y, 0.32)) s -= 3.2; if (x < R || x > W - R || y < R || y > H - R + 0.1) s -= 1; for (const f of E.furn) if (!E.brk.includes(f.i) && gapTo(f, x, y) < R + 0.06) s -= 1.3; } for (const o of avoid) { const e = hypot(b.x + ux * 0.9 - o.x, b.y + uy * 0.9 - o.y); if (e < o.r) s -= (o.r - e) * (o.w || 1.1); } if (s > bs) { bs = s; best = [ux, uy]; } }
  return best;
}
/** 決定搖桿、衝、丟。回傳 { x, y, dash, thr: 要丟給誰, hit: 現在按打回去 }。教學短片也用這個腦袋 */
export function pilot({ m, b, E, g, now, others, id, lv }) {
  const mine = g.bombs.find((q) => q.st === 'hold' && q.h === id), inc = g.bombs.find((q) => q.st === 'fly' && q.h === id), out = { x: 0, y: 0 }, P = g.P[id]; const rich = others.reduce((a, o) => (!a || g.P[o.id].m > g.P[a.id].m ? o : a), null);
  const avoid = []; for (const q of g.bombs) if (q.st === 'hold' && q.h !== id && q.k !== 'g') { const o = others.find((p) => p.id === q.h); if (o) avoid.push({ x: o.x, y: o.y, r: q.sg === 2 ? radius(q) + 1.1 : 1.9, w: q.sg === 2 ? 1.6 : 0.7 }); } for (const d of g.dr) if (now < d.t + 100) avoid.push({ x: d.x, y: d.y, r: 1.4 });
  if (inc && inc.k !== 'g') { // 飛過來了：想好要打回去、閃開，還是認命接住
    if (m.iv !== inc.id + ':' + inc.v) { m.iv = inc.id + ':' + inc.v; const r = Math.random(), want = inc.sg === 0 ? 0.55 : 1; m.pl = r < (0.16 + lv * 0.5) * want ? 'bat' : r < (0.3 + lv * 0.62) * want && now > b.cd - 200 ? 'dodge' : ''; const w = BAT[g.opt.lv - 1]; m.pt = m.pl === 'bat' ? inc.t1 - w * 0.5 + rnd(-1, 1) * (w * (1.55 - lv)) : inc.t1 - rnd(60, DODGE - 60) * (1.1 - lv * 0.1); m.side = Math.random() < 0.5 ? 1 : -1; }
    if (m.pl && now >= m.pt) { if (m.pl === 'bat') out.hit = true; else { const a = atan2(b.y - (inc.y ?? b.y), b.x - (inc.x ?? b.x)) + 1.5 * m.side; out.x = cos(a); out.y = sin(a); out.dash = true; } m.pl = ''; return out; }
  }
  if (mine && mine.k !== 'g') {
    if (m.hv !== mine.id + ':' + mine.v) { m.hv = mine.id + ':' + mine.v; m.keep = now + (mine.sg === 2 ? rnd(200, 620) : mine.sg === 1 ? rnd(500, 2600) : rnd(900, 4200)) * (1.25 - lv * 0.5); m.react = 0; } if (mine.sg === 2 && !m.react) m.react = now + rnd(180, 900 - lv * 500) + (Math.random() < 0.16 ? 900 : 0);
    const go = now > m.keep || (m.react && now > m.react), list = others.filter((o) => now > g.P[o.id].dz + 50 && !g.bombs.some((q) => (q.st === 'hold' || q.st === 'fly') && q.h === o.id && q.k !== 'g')), see = list.filter((o) => d2(o, b) < RANGE - 0.2 && !blocked(E, b.x, b.y, o.x, o.y));
    if (see.length && go && now > mine.got + 260) { const lead = see.find((o) => o.id === rich?.id), who = lead && Math.random() < 0.6 ? lead : see.find((o) => o.id === m.tg) || any(see); out.thr = who.id; const a = atan2(who.y - b.y, who.x - b.x); out.x = cos(a); out.y = sin(a); return out; }
    const aim = (list.length ? list : others).slice().sort((p, q) => d2(p, b) - d2(q, b))[0]; if (aim) { const near = d2(aim, b); [out.x, out.y] = steer(b, E, aim.x, aim.y, [], go ? 0.4 : 3); if (go && near < 1.9 && now > b.cd && !inHole(E.holes, b.x + (aim.x - b.x), b.y + (aim.y - b.y), 0.1)) { const a = atan2(aim.y - b.y, aim.x - b.x); out.x = cos(a); out.y = sin(a); out.dash = true; } } return out;
  }
  const gold = g.bombs.find((q) => q.k === 'g' && (q.st === 'hold' || q.st === 'lie' || q.st === 'in'));
  if (gold && !mine) { const o = gold.st === 'hold' ? others.find((p) => p.id === gold.h) : gold; if (o && o.x != null && (gold.st !== 'hold' || (m.brave ??= Math.random()) < 0.75)) { [out.x, out.y] = steer(b, E, o.x, o.y, avoid); const d = d2(o, b); if (gold.st === 'hold' && d < 2.2 && now > b.cd && (m.gw = m.gw || now + rnd(80, 600 - lv * 400)) < now) { m.gw = 0; const a = atan2(o.y - b.y, o.x - b.x) + rnd(-0.35, 0.35) * (1.1 - lv); out.x = cos(a); out.y = sin(a); out.dash = true; } return out; } }
  if (mine) { let a = [0, 0]; for (const o of others) { const d = max(0.6, d2(o, b)); a[0] += (b.x - o.x) / d ** 2; a[1] += (b.y - o.y) / d ** 2; } a[0] += (W / 2 - b.x) * 0.1; a[1] += (H / 2 - b.y) * 0.16; const l = hypot(...a) || 1; [out.x, out.y] = steer(b, E, b.x + (a[0] / l) * 2, b.y + (a[1] / l) * 2, others.map((o) => ({ x: o.x, y: o.y, r: 2 }))); if (now > b.cd && others.some((o) => d2(o, b) < 1.5) && Math.random() < 0.1) out.dash = true; return out; }
  // 沒事做：撿錢、躲到有遮的地方、到處晃
  if (now > (m.nx || 0) || (m.gx && m.gx.i && !g.coins.some((c) => c.i === m.gx.i))) { m.nx = now + rnd(700, 1900); const cs = g.coins.map((c) => ({ ...c, s: c.v / 10 - d2(c, b) * 0.5 - avoid.reduce((a, o) => a + max(0, o.r + 0.6 - hypot(o.x - c.x, o.y - c.y)) * 2, 0) + rnd(0, 1.2) })).sort((p, q) => q.s - p.s)[0]; m.gx = null; if (cs && cs.s > -3.4) m.gx = { x: cs.x, y: cs.y, i: cs.i }; else for (let k = 0; k < 8 && !m.gx; k++) { const x = rnd(1, W - 1), y = rnd(1, H - 0.8); if (clear(E, x, y, 0.3) && !avoid.some((o) => hypot(o.x - x, o.y - y) < o.r)) m.gx = { x, y }; } }
  const red = avoid.find((o) => o.w > 1 && hypot(o.x - b.x, o.y - b.y) < o.r + 0.3); if (red) { const a = atan2(b.y - red.y, b.x - red.x); [out.x, out.y] = steer(b, E, b.x + cos(a) * 2, b.y + sin(a) * 2, avoid); } else if (m.gx) [out.x, out.y] = steer(b, E, m.gx.x, m.gx.y, avoid); return out;
}

export function bomb(x) {
  const { id, g, m, now, act, wait, again, spots } = x, P = g.P?.[id]; if (!P || g.phase === 'end') return; const lv = m.lv, run = g.phase === 'run' || g.phase === 'last';
  m.b ??= spawn(P.x, P.y); const b = m.b; if (m.ph !== g.phase + g.i) { m.ph = g.phase + g.i; b.air = null; b.hole = 0; b.kt = 0; m.bb = P.bb?.[0] || P.bn || 0; m.hb = P.hb?.[0] || 0; m.gx = null; m.got = new Set(); m.sky = null; }
  const E = { z: g.z, furn: furn(g.seed, g.z), belt: belts(g.seed, g.z), brk: g.brk, holes: run ? g.holes : [], sky: g.phase === 'sky', ghost: P.st === 'out', mul: 1 }, mine = () => g.bombs.find((q) => q.st === 'hold' && q.h === id); { const q = mine(); if (q?.k === 'f') E.mul = max(0.7, 1 - 0.045 * q.z); if (q?.k === 'g') E.mul = 0.9; if (now < P.wt) E.mul *= 0.55; }
  if (P.bb && P.bb[0] !== m.bb) { m.bb = P.bb[0]; b.hole = 0; b.du = 0; b.kt = 0; b.air = { x0: P.bb[5] ? P.bb[1] : b.x, y0: P.bb[5] ? P.bb[2] : b.y, x1: P.bb[1], y1: P.bb[2], t0: P.bb[4], t1: P.bb[4] + P.bb[3] }; } if (P.hb && P.hb[0] !== m.hb) { m.hb = P.hb[0]; if (!b.air && !b.hole) shove(b, P.hb[2], now); }
  const others = []; for (const q of g.ps) if (q !== id && g.P[q].st === 'ok' && spots[q] && now - spots[q][0] < 900) others.push({ id: q, x: spots[q][1], y: spots[q][2] });
  if (P.st === 'out') { if (run) { m.gx = m.gx && hypot(m.gx.x - b.x, m.gx.y - b.y) > 0.5 ? m.gx : { x: rnd(1, W - 1), y: rnd(1, H - 1) }; const a = atan2(m.gx.y - b.y, m.gx.x - b.x); move({ x: cos(a) * 0.6, y: sin(a) * 0.6 }); if (now > (P.cd || 0) && others.length && wait('wat', 300, 1600)) { again('wat'); const o = any(others); act({ k: 'wat', x: o.x + rnd(-1, 1), y: o.y + rnd(-0.8, 0.8) }); } } return send(); }
  let o = { x: 0, y: 0 };
  if (g.phase === 'sky') { m.sky ??= skyCoins(g.seed, g.i, g.n0); const t = now - g.t0; let best = null; m.sky.forEach((c, i) => { const y = skyY(c, t); if (g.sg.includes(i) || y < 0.3 || y > H + 1.2) return; const s = c[2] / 12 - abs(c[0] - b.x) * 0.7 - abs(y - b.y) * 0.4 + (i % g.ps.length === g.ps.indexOf(id) ? 2.4 : 0) + lv * rnd(-0.2, 0.2); if (!best || s > best[0]) best = [s, c[0], y, i]; }); if (best) { o.x = max(-1, min(1, (best[1] - b.x) * 2)); o.y = max(-1, min(1, (best[2] - b.y) * 1.2)); } }
  else if (run && P.st === 'ok') o = pilot({ m, b, E, g, now, others, id, lv });
  if (o.thr) { const q = mine(); if (q) { const to = target(b, others, E, { dir: atan2(o.y, o.x) }); act({ k: 'thr', b: q.id, v: q.v, to: to?.id || o.thr }); } } if (o.hit) { const q = g.bombs.find((y) => y.st === 'fly' && y.h === id); if (q) { b.sw = now + 260; if (now >= q.t1 - BAT[g.opt.lv - 1] && now <= q.t1 + 60) act({ k: 'bat', b: q.id, v: q.v }); } }
  if (!alive()) return; move(o); for (const e of b.ev) if (e[0] === 'hole') { act({ k: 'hole' }); if (!alive()) return; }
  if (run && !b.air && !b.hole) { const q = ram(b, others, now); if (q) act({ k: 'ram', pid: q.id, a: b.da }); if (!alive()) return; for (const c of g.coins) if (now > c.t + 350 && hypot(c.x - b.x, c.y - b.y) < 0.62 && !m.got.has(c.i)) { m.got.add(c.i); act({ k: 'coin', i: c.i }); break; } for (const d of g.dr) if (!d.hit && now > d.t && now < d.t + 200 && hypot(d.x - b.x, d.y - b.y) < 0.85) { act({ k: 'wet', id: d.id }); break; } const y = g.bombs.find((z) => z.st === 'lie' && hypot(z.x - b.x, z.y - b.y) < 0.75); if (y) act({ k: 'take', b: y.id }); }
  if (g.phase === 'sky' && m.sky) { const t = now - g.t0; m.sky.forEach((c, i) => { if (alive() && !g.sg.includes(i) && !m.got.has(i) && hypot(c[0] - b.x, skyY(c, t) - b.y) < 0.65) { m.got.add(i); act({ k: 'sky', i }); } }); }
  if (!alive()) return; const q = g.bombs.find((y) => y.st === 'fly' && y.h === id); if (q && now >= q.t1 + 60) { if (q.k !== 'g' && now < b.dg) act({ k: 'dge', b: q.id, v: q.v }); else { act({ k: 'got', b: q.id, v: q.v }); b.stun = now + 420; } } if (alive()) send();
  function alive() { return x.R.s.phase === 'play' && x.R.s.g === g && g.phase !== 'end'; }
  function move(i) { const n = max(1, Math.round(x.dt / 0.0167)), d = x.dt / n; b.ev.length = 0; for (let k = 0; k < n; k++) step(b, { ...i, dash: i.dash && !k }, E, now - (n - 1 - k) * d * 1000, d); if (!E.ghost) part(b, others, x.dt); }
  function send() { x.put([Math.round(now), ...pack(b, now)]); }
}
