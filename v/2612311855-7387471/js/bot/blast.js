// 電腦成員：炸彈對戰，躲爆炸、炸箱子、搶金果凍、打大王、追被黏住的人
import { solid, bombAt, filled, power, rays, body as bulk, powered, FLAME, FUSE, TASTE, HELP } from '../engine/games/blast.js';
import { rnd, any } from './util.js';

const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export function blast(x) {
  const { id, g, m, now, act, wait, again } = x, P = g.P?.[id]; if (!P) return;
  if (g.phase === 'pick' || g.phase === 'swap') { if (!g.pick[id] && P.st !== 'out' && wait(g.phase, 1200, 6000)) act({ k: 'pick', p: any(Object.keys(TASTE).filter((k) => !P.taste.includes(k))) }); return; }
  const [W, H] = g.size, mate = (q) => g.team && g.team[q] === g.team[id]; m.hit ??= new Set(); m.skip ??= {};
  if (m.sp !== P.sp) { Object.assign(m, { sp: P.sp, x: P.at[0], y: P.at[1], face: 1, w: {} }); }
  const pos = (q) => { const o = x.spots[q]; return q === id ? [m.x, m.y] : o && o[0] >= g.P[q].inv - 2100 ? [o[1], o[2]] : g.P[q].at; }, put = () => x.put([Math.round(now), +m.x.toFixed(2), +m.y.toFixed(2), m.face, 0]);
  if (g.phase === 'ready' || g.phase === 'gap') return put(); if (g.phase !== 'play') return;
  if (P.st === 'out') {
    if (P.betT && !P.bet && wait('bet', 900, 3000)) { const v = g.ps.filter((q) => g.P[q].st !== 'out').sort((a, b) => g.P[b].lives - g.P[a].lives); if (v.length) act({ k: 'bet', pid: Math.random() < 0.7 ? v[0] : any(v) }); }
    if (now > (P.gt || 0) && wait('ghost', 900, 5000)) { again('ghost'); const v = g.ps.filter((q) => g.P[q].st === 'ok' && !mate(q) && q !== P.bet); if (v.length) { const [a, b] = pos(any(v)); act({ k: 'gb', c: Math.max(0, Math.min(W * H - 1, Math.round(b) * W + Math.round(a) + any([0, 1, -1, W, -W]))) }); } } return;
  }
  if (P.st === 'down') return; put(); if (P.st === 'stuck') { if (P.u.pin && wait('cut' + P.t, 700, 1600)) act({ k: 'pin' }); else if (!P.help && P.gold >= HELP && powered(g) && wait('help' + P.t, 500, 2600)) act({ k: 'help' }); return; }
  const owe = g.ps.find((q) => g.P[q].deal?.by === id); if (owe && wait('deal' + g.P[owe].t, 350, 1100)) act({ k: 'deal', pid: owe, v: Math.random() < 0.5 ? 1 : 0 });
  const can = power(P), cx = Math.round(m.x), cy = Math.round(m.y), at0 = cy * W + cx, sunk = new Set(g.spiral.slice(0, filled(g, now))), wet = new Set(g.spiral.slice(0, filled(g, now + 2600))), bs = g.bombs.map((b) => ({ ...b, at: bombAt(g, b, now) })), K = g.boss && !g.boss.dead ? g.boss : null, KB = K ? new Set(bulk(g, K)) : null;
  if (sunk.has(at0)) return act({ k: 'crush', c: at0 });
  // 危險的格子；弱的電腦偶爾會漏看一顆
  const bad = new Map(), worse = (i, t) => bad.set(i, Math.min(t, bad.get(i) ?? 1e15)), mark = (c, r, t, all) => { for (const i of rays(g, c, r, all)) worse(i, t); };
  for (const b of bs) { m.skip[b.id] ??= b.by !== id && Math.random() < (1 - m.lv) * 0.3; if (!m.skip[b.id]) mark(b.at, b.r, b.t, b.all); } for (const f of g.fl) if (now < f.t + FLAME + 80) for (const q of Object.keys(f.c)) bad.set(+q, 0); for (const q of wet) bad.set(q, now + 1500);
  if (K && m.lv > 0.2) { for (let a = -1; a <= 2; a++) for (let b = -1; b <= 2; b++) { const ax = K.x + a, ay = K.y + b; if (ax >= 0 && ay >= 0 && ax < W && ay < H) worse(ay * W + ax, now + 450); } if (now > K.sp - 1700) for (const i of KB) mark(i, 4, K.sp); }
  const free = (i) => !solid(g, i) && !sunk.has(i) && !bs.some((b) => b.at === i && i !== at0);
  const path = (goal, avoid) => { const from = { [at0]: null }, q = [at0]; for (let n = 0; n < q.length; n++) { const a = q[n]; if (goal(a)) { const r = []; for (let z = a; z !== at0; z = from[z]) r.unshift(z); return r; } const ax = a % W, ay = Math.floor(a / W); for (const [dx, dy] of DIR) { const bx = ax + dx, by = ay + dy, b = by * W + bx; if (bx < 0 || by < 0 || bx >= W || by >= H || b in from || !free(b)) continue; const t = bad.get(b); if (t !== undefined && (avoid || t < now + 500)) continue; from[b] = a; q.push(b); } } return null; };
  const near = (a) => DIR.map(([dx, dy]) => ((a % W) + dx < 0 || (a % W) + dx >= W ? -1 : a + dx + dy * W)), foes = g.ps.filter((q) => q !== id && !['out', 'down'].includes(g.P[q].st) && !mate(q));
  const fp = foes.filter((q) => g.P[q].st === 'ok' && now >= g.P[q].inv && !x.spots[q]?.[4]).map(pos), own = g.bombs.filter((b) => b.by === id && !b.gh), aim = (c, r, all) => { const s = new Set(rays(g, c, r, all)); return { king: !!KB && [...KB].some((i) => s.has(i)), foe: fp.some((f) => s.has(Math.round(f[1]) * W + Math.round(f[0]))) }; };
  if (own.length && P.taste.includes('pop') && !bad.has(at0) && wait('det', 200, 700)) { const a = aim(bombAt(g, own[0], now), own[0].r); if (a.king || a.foe) act({ k: 'det' }); again('det'); }
  let go = null; if (bad.has(at0)) go = path((a) => !bad.has(a));
  else {
    const glue = g.ps.filter((q) => q !== id && g.P[q].st === 'stuck' && !g.P[q].deal).map((q) => pos(q).map(Math.round)).map(([a, b]) => b * W + a); if (glue.length && (m.lv > 0.5 || wait('greed', 800, 2500))) go = path((a) => glue.includes(a) || near(a).some((q) => glue.includes(q) && a === at0), true);
    if (!go?.length) {
      const close = (a, d) => fp.some((f) => Math.abs(f[0] - (a % W)) + Math.abs(f[1] - Math.floor(a / W)) < d), a0 = aim(at0, can.fire);
      if (own.length < can.bomb && !(powered(g) && g.hole.includes(at0)) && (near(at0).some((q) => g.box[q] != null) || a0.king || close(at0, 2.3) || (a0.foe && m.lv > 0.6)) && wait('bomb', 250, 1500 - m.lv * 900)) {
        const keep = new Map(bad), mega = P.u.mega && g.seg === 3 && a0.foe ? 1 : 0; mark(at0, mega ? 99 : can.fire, now + FUSE, mega); const esc = path((a) => !bad.has(a)); if (esc?.length && esc.length < 7) { act({ k: 'b', c: at0, at: Math.round(now), n: Math.round(now % 1e6), ...(mega ? { mega } : {}) }); again('bomb'); go = esc; } else { bad.clear(); keep.forEach((v, q) => bad.set(q, v)); } }
      go ??= path((a) => a !== at0 && (g.item[a] || near(a).some((q) => g.box[q] != null) || close(a, 1.6) || (KB && aim(a, can.fire).king)), true); if (!go && wait('roam', 600, 1600)) { again('roam'); go = path((a) => a !== at0 && Math.random() < 0.2, true); }
    }
  }
  // 走過去：一次走一格，永遠貼著走道中線
  let left = now < P.glue ? 0 : can.speed * (0.82 + m.lv * 0.16) * x.dt; const cells = go?.length ? go : [at0]; for (const n of cells.slice(0, 2)) { const tx = n % W, ty = Math.floor(n / W); while (left > 0.0001) { const dx = tx - m.x, dy = ty - m.y; if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) break; const onX = Math.abs(dx) > 0.001 && (Math.abs(dy) < 0.001 || Math.round(m.y) !== ty ? Math.abs(m.x - Math.round(m.x)) > 0.001 || Math.abs(dy) < 0.001 : true), d = onX ? dx : dy, s = Math.min(Math.abs(d), left); if (onX) { m.x += Math.sign(d) * s; m.face = Math.sign(d); } else m.y += Math.sign(d) * s; left -= s; } }
  const i = Math.round(m.y) * W + Math.round(m.x); if (g.item[i]) act({ k: 'take', c: i }); if (g.phase !== 'play' || P.st !== 'ok') return;
  if (now >= P.inv) { if (K && now > K.t0 && now > K.h + 260 && Math.abs(m.x - K.x - 0.5) < 1.1 && Math.abs(m.y - K.y - 0.5) < 1.1) act({ k: 'hit', by: 'boss', c: i }); for (const f of g.fl) if (!m.hit.has(f.id) && now >= f.t && now < f.t + FLAME && f.c[i] !== undefined) { m.hit.add(f.id); act({ k: 'hit', f: f.id, by: f.c[i], c: i }); break; } }
  for (const q of g.ps) { if (x.R.s.phase !== 'play' || g.phase !== 'play') return; if (q === id || g.P[q].st !== 'stuck' || g.P[q].deal || now - g.P[q].t < 600) continue; const [a, b] = pos(q); if (Math.hypot(a - m.x, b - m.y) < 0.8) act({ k: 'touch', pid: q }); }
}
