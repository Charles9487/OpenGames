// 電腦成員：趕企鵝。挑一群還沒進門的企鵝，繞到牠們後面，慢慢往門口推；也會叫醒睡著的、踩開關、趕海豹、圍皮蛋。
import { PLACES, SPEED, FREE, SLIP, NAP, CLINGY, BRAT, TOOLS, DASH_CD, dash, walk, bump, yellR, cool, toExit, field, flow, raftAt, inWater, solids, startAt } from '../engine/games/herd-sim.js';
import { rnd, any } from './util.js';

const { hypot, min, max, abs, floor } = Math, trips = new Map(), claim = {};
/** 走到某個地方的路線圖，同一格共用 */
const to = (st, x, y) => { x = floor(x) + 0.5; y = floor(y) + 0.5; const k = `${st}/${x}/${y}`; let F = trips.get(k); if (!F) { if (trips.size > 700) trips.clear(); trips.set(k, (F = field(st, [[x, y]], 0.5))); } return F; };
const seg = (w, x, y) => { const ux = w[2] - w[0], uy = w[3] - w[1], l = ux * ux + uy * uy, k = l ? max(0, min(1, ((x - w[0]) * ux + (y - w[1]) * uy) / l)) : 0; return hypot(x - w[0] - ux * k, y - w[1] - uy * k); };

export function herd(x) {
  const { id, g, m, now, act, wait, again } = x, M = PLACES[g.st], key = g.n + (g.phase === 'brat' ? 'b' : ''), tool = g.tool[id];
  if (m.key !== key) { const [a, b] = g.phase === 'brat' ? [m.x ?? 3, m.y ?? 6] : startAt(g, id); Object.assign(m, { key, x: a, y: b, u: 0, v: 0, f: 1, w: {}, goal: null, out: 0, sl: 0, dz: 0, yt: m.yt || 0, dt: m.dt || 0 }); }
  if (g.phase === 'pick') { if (!g.tool[id] && wait('tool', 1200, 6000)) { const free = TOOLS.filter((t) => !Object.values(g.tool).includes(t)); act({ k: 'tool', v: any(free.length ? free : TOOLS) }); } return; }
  const live = g.phase === 'run' || (g.phase === 'brat' && now >= g.t0), G = { st: g.st, tt: g.phase === 'card' ? 0 : now - g.t0, op: g.op.map((t) => t > now) }, put = () => x.put([Math.round(now), +m.x.toFixed(2), +m.y.toFixed(2), m.f, m.yt, now < m.out ? 1 : 0, +m.u.toFixed(1), +m.v.toFixed(1), m.sl ? 1 : m.dz > 0 ? 2 : 0]);
  if (!live) { m.u = m.v = 0; return put(); } if (now < m.out) return put(); if (m.out) { m.out = 0; [m.x, m.y] = m.dry || startAt(g, id); m.u = m.v = 0; }
  const lv = m.lv, P = g.b.filter((p) => p.s <= NAP), at = (q) => x.spots[q], mates = g.ps.filter((q) => q !== id && at(q) && now - at(q)[0] < 2500), rank = g.ps.filter((q) => q === id || mates.includes(q)).indexOf(id), d = (a, b) => hypot(a - m.x, b - m.y);
  const shout = (why, a = 300, b = 1400) => { if (now - m.yt < cool(tool) || !wait('y' + why, a, b)) return false; again('y' + why); m.yt = Math.round(now); act({ k: 'yell', x: +m.x.toFixed(2), y: +m.y.toFixed(2) }); return true; };
  const open = (a, b) => a > 0.7 && a < M.W - 0.7 && b > 1.1 && b < M.H - 0.5 && !solids(G).some((w) => seg(w, a, b) < w[4] + 0.4);
  let gx = null, gy = null, pace = 1;
  const go = (a, b, k = 1) => { gx = a; gy = b; pace = k; };

  /** 前面 n 格都沒有水也沒有牆，才敢趴下去滑 */
  const lane = (ax, ay, n) => { for (let i = 0.8; i <= n; i += 0.5) { const a = m.x + ax * i, b = m.y + ay * i; if (!open(a, b) || inWater(G, a, b, undefined, 0.35)) return false; } return true; };
  const slide = (ax, ay, n, why, a = 200, b = 1100) => { const l = hypot(ax, ay) || 1; if (m.sl || m.dz > 0 || now - m.dt < DASH_CD || !lane(ax / l, ay / l, n) || !wait('s' + why, a, b)) return false; again('s' + why); m.dt = now; dash(m, ax, ay); return true; };

  const S = g.seals.filter((s) => s.s === 1 || s.s === 2).sort((a, b) => d(a.x, a.y) - d(b.x, b.y))[0], near = S && mates.every((q) => hypot(at(q)[1] - S.x, at(q)[2] - S.y) > d(S.x, S.y) - 0.01);
  if (S && (near || d(S.x, S.y) < 4) && tool !== 'snack') { go(S.x, S.y); if (d(S.x, S.y) < yellR(tool) - 0.4) shout('seal', 150, 900 - lv * 500); }
  else if (g.phase === 'brat') { // 一個人堵在中間，其他人從外面圍，把牠往門的方向逼
    const p = P[0]; if (!p) return put(); const [fx, fy] = flow(toExit(g.st, p.y > M.H / 2 ? 1 : 0), p.x, p.y), n = mates.length + 1, a = Math.atan2(-fy, -fx) + (n > 1 ? (rank / (n - 1) - 0.5) * 3.4 : 0), r = d(p.x, p.y) > 4 ? 2.4 : 1.1; go(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); if (d(p.x, p.y) < 2.6 && (p.x - m.x) * fx + (p.y - m.y) * fy > 0) { if (!slide(p.x - m.x, p.y - m.y, d(p.x, p.y), 'brat', 300, 1600)) shout('brat', 200, 1500); }
  } else {
    const plates = M.plates || [], room = (q) => (M.doors ? (q > M.doors[1][0] ? 2 : q > M.doors[0][0] ? 1 : 0) : 0);
    if (M.doors) { // 有人要踩開關：最後面那間還有企鵝就先開那間的門
      const used = []; for (const r of [0, 1]) { if (!P.some((p) => room(p.x) === r && p.x > M.doors[r][0] - 5) || g.op[r] > now + 2500) continue; // 有企鵝快到門口、門又快關了，離開關最近的人去踩一下
        let best = null, bs = 1e9; for (const z of [id, ...mates]) { if (used.includes(z)) continue; const [zx, zy] = z === id ? [m.x, m.y] : [at(z)[1], at(z)[2]]; for (const q of plates) { if (q[2] !== r || (room(zx) !== room(q[0]) && !(G.op[min(room(zx), room(q[0]))] && abs(room(zx) - room(q[0])) === 1))) continue; const e = hypot(zx - q[0], zy - q[1]) + (q === plates[r * 2] ? 0 : 3); if (e < bs - 0.01 || (abs(e - bs) < 0.01 && z < best[0])) { bs = e; best = [z, q]; } } }
        if (!best) continue; used.push(best[0]); if (best[0] === id && (mates.length || (now >> 12) % 3)) { go(best[1][0], best[1][1]); m.goal = null; } }
    }
    if (gx == null) {
      // 挑一隻：落在最後面、離我近、沒有別人在顧的
      if (!m.goal || wait('pick', 700, 1500) || !P.some((p) => p.i === m.goal)) { again('pick'); let best = null, bs = 1e9; for (const p of P) { const far = flow(toExit(g.st, p.c), p.x, p.y)[2], busy = mates.filter((q) => hypot(at(q)[1] - p.x, at(q)[2] - p.y) < 2.6 || (claim[q] && now - claim[q][2] < 2500 && hypot(claim[q][0] - p.x, claim[q][1] - p.y) < 2)).length, s = d(p.x, p.y) * 1.1 - min(30, far) * 0.5 + (far > 99 ? 20 : 0) + busy * 3.5 + (p.i === m.goal ? -2.5 : 0) + (m.skip?.[p.i] > now ? 14 : 0) + (M.river && p.x < M.river[1] !== m.x < M.river[1] ? 7 : 0) + ((p.i * 7 + rank * 13) % 5) * 0.3; if (s < bs) { bs = s; best = p; } } m.goal = best?.i ?? null; if (best) claim[id] = [best.x, best.y, now]; }
      const p = P.find((q) => q.i === m.goal); if (!p) return step2();
      { const f = flow(toExit(g.st, p.c), p.x, p.y)[2], T = (m.try ??= {}); if (T.i !== p.i || f < T.f - 0.8) Object.assign(T, { i: p.i, f, t: now }); else if (now - T.t > 5500) { (m.skip ??= {})[p.i] = now + 7000; T.t = now; m.goal = null; } } // 趕了很久都沒有進展，先換一隻
      const C = P.filter((q) => q.k !== CLINGY && q.c === (M.exits.length > 1 ? p.c : q.c) && hypot(q.x - p.x, q.y - p.y) < 1.8), cx = C.length ? C.reduce((s, q) => s + q.x, 0) / C.length : p.x, cy = C.length ? C.reduce((s, q) => s + q.y, 0) / C.length : p.y, [fx, fy, far] = flow(toExit(g.st, p.c), cx, cy), rad = min(1.5, 0.35 + C.length * 0.09);
      if (p.k === CLINGY && p.s === FREE) { if (d(p.x, p.y) > 2.6) go(p.x, p.y); else { const [a, b] = flow(toExit(g.st, p.c), m.x, m.y); go(m.x + a * 2, m.y + b * 2, 0.75); } } // 黏人的帶著走
      else {
        let hold = 0; if (M.river) { const lane = M.rafts.map((_, i) => [i, abs(M.rafts[i][0] - cy)]).sort((a, b) => a[1] - b[1])[0][0], R = raftAt(g.st, lane, G.tt); if (cx < M.river[0] + 0.3 && cx > M.river[0] - 2.2) hold = R.on !== 0 || R.left < 900; if (cx > M.river[0] && cx < M.river[1]) hold = R.on !== 1; if (hold && cx > M.river[0] && m.x < M.river[0]) hold = 2; }
        if (M.doors) { const r = room(cx); if (r < 2 && cx > M.doors[r][0] - 2.4 && !G.op[r]) hold = 1; }
        const bx = cx - fx * (rad + 1.15), by = cy - fy * (rad + 1.15), side = (m.x - cx) * fx + (m.y - cy) * fy; // side > 0 代表跑到前面去了，要繞回後面
        if (side > -0.4 * rad && d(cx, cy) < rad + 3) { const s = (m.x - cx) * -fy + (m.y - cy) * fx > 0 ? 1 : -1; const ax = cx - fy * s * (rad + 2.2) - fx * 1.2, ay = cy + fx * s * (rad + 2.2) - fy * 1.2; if (open(ax, ay) || d(cx, cy) > rad + 2) go(ax, ay); else go(cx, cy, 0.8); }
        else if (!open(bx, by)) go(cx, cy, 0.75); // 後面沒有空間（牆邊、角落），直接靠過去，牠會沿著牆溜出來
        else if (d(bx, by) > 0.7) go(bx, by, 1); else if (hold) { const q = rad + 2; if (d(cx, cy) < q - 0.3) go(cx - fx * q, cy - fy * q, 0.6); else gx = null; m.try && (m.try.t = now); } else go(cx + fx * 0.5, cy + fy * 0.5, 0.5 + lv * 0.25);
        if (!hold && side < -0.4 && C.length > 2 && far < 8.5 && d(cx, cy) < 3 && lv > 0.3) slide(fx, fy, min(far - 1, M.ice ? 6.5 : 4.5), 'bowl', 300, 2600);
        if (p.s === NAP && d(p.x, p.y) < 1.9) shout('nap', 200, 900); else if (!hold && side < -0.5 && d(cx, cy) < 2.4 && far > 5 && tool !== 'snack' && !M.pools.length && lv > 0.5) shout('push', 2500, 9000);
        if (tool === 'snack' && C.length > 3 && !hold && far < 7 && d(cx, cy) < 3.5 && now - m.yt > cool(tool)) { shout('snack', 300, 1500); }
        if (tool === 'snack' && now < m.yt + 2600) { const [a, b] = flow(toExit(g.st, p.c), m.x, m.y); go(m.x + a * 2, m.y + b * 2, 0.7); }
      }
    }
  }
  return step2();
  function step2() {
    if (gx != null && d(gx, gy) > 6.5 && !M.river && !P.some((q) => d(q.x, q.y) < 3)) slide(gx - m.x, gy - m.y, M.ice ? 7.5 : 5.5, 'run', 400, 2500); // 離很遠，用滑的比較快
    let ix = 0, iy = 0; if (gx != null) { gx = max(0.6, min(M.W - 0.9, gx)); gy = max(1.2, min(M.H - 0.5, gy)); const e = d(gx, gy); if (e > 0.25) { const str = e < 1.6, sl = tool === 'skate' ? 0.05 : M.ice ? 0.22 : 0.1, ax = gx - m.x - m.u * sl, ay = gy - m.y - m.v * sl, al = max(0.3, hypot(ax, ay)), [a, b] = str ? [ax / al, ay / al] : flow(to(g.st, gx, gy), m.x, m.y); let k = min(1, pace) * (e < 0.6 ? 0.5 : 1) * (0.8 + lv * 0.2); ix = a * k; iy = b * k; } }
    const gl = tool === 'skate' ? 0.14 : M.ice ? 0.3 : 0.2, fx = m.x + ix * 1.1 + m.u * gl, fy = m.y + iy * 1.1 + m.v * gl; // 會滑，要早一點煞車
    if (inWater(G, fx, fy, undefined, 0.15)) { if (M.river) { ix = iy = 0; } else if (M.pools.length) { const q = M.pools.reduce((a, b) => (hypot(b[0] - m.x, b[1] - m.y) - b[2] < hypot(a[0] - m.x, a[1] - m.y) - a[2] ? b : a)), ex = m.x - q[0], ey = m.y - q[1], l = hypot(ex, ey) || 1, s = ((gx ?? m.x) - m.x) * -ey + ((gy ?? m.y) - m.y) * ex > 0 ? 1 : -1; ix = (ex / l) * 0.45 - (ey / l) * s * 0.8; iy = (ey / l) * 0.45 + (ex / l) * s * 0.8; } } // 前面是水就繞開
    bump(m, mates.map((q) => at(q)).filter((q) => !q[5]).map((q) => ({ x: q[1], y: q[2], u: q[6] || 0, v: q[7] || 0, tool: null })), tool, min(0.1, x.dt));
    const wet = walk(G, m, ix, iy, min(0.1, x.dt), tool); if (abs(m.u) > 0.3) m.f = m.u > 0 ? 1 : -1; if (wet) { m.out = now + 1300; } else if (!inWater(G, m.x, m.y, undefined, 0.5)) m.dry = [m.x, m.y]; put();
  }
}
