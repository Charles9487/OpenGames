// 電腦成員：史萊姆趕下班。看下面哪幾塊接得到，挑一塊走過去；會撿錢、躲公文、有機會就把人撞下去，也會估錯。
import { W, VH, TEETH, FLOOR, R, SPEED, WARN, LIFE, camAt, step, bump, spawn, pack, platX, holds, holeAt, rowFrom, coinAt, shove, size, windAt } from '../engine/games/stair-map.js';
import { mapOf } from '../engine/games/stair.js';
import { rnd, any } from './util.js';

const VT = 9.4, GR = 27;
/** 從速度 v 掉 d 格要幾秒 */
const fall = (d, v = 0) => { v = Math.max(v, -9); const a = (VT - v) / GR, da = ((v + VT) / 2) * a; if (d >= da) return a + (d - da) / VT; return (-v + Math.sqrt(Math.max(0, v * v + 2 * GR * d))) / GR; };
/** 身上的東西：補血、雨傘、變大 */
export const use = (b, k, t) => { if (k === 'bento') b.life = Math.min(LIFE, b.life + 5); if (k === 'umb') b.umb = t + 7000; if (k === 'boba') b.big = t + 7000; };
export const seen = (d) => ({ x: d[1], y: d[2], dash: d[4] === 3, z: d[6] & 2 ? 1.65 : 1, t: d[0] });

function think(b, M, E, t, m, got, lv) {
  const cam = camAt(M.P, t), p = b.on >= 0 ? M.plats[b.on] : null, h = (b.y - cam) / VH, list = [], noise = (1 - lv) * 2.6, rush = b.y - 0.9 - cam - TEETH < 1.3;
  const worth = (q, at, land) => {
    let v = { n: 1, L: 3, c: 0.4, i: 0.3, f: 0, b: h < 0.4 ? -4 : -0.6, m: 0.2, s: t < b.big - 900 ? 1 : b.life > 9 ? -3 : -8 }[q.k] - (q.y - b.y) * 0.16 + rnd(-noise, noise); if (land - camAt(M.P, at) > VH - 1.5) v -= 7; if (q.k !== 'L') v -= 1.3 * m.near.filter((o) => Math.abs(o.y - q.y) < 1.2 && o.x > q.x - 0.5 && o.x < q.x + q.w + 0.5).length; if (land - camAt(M.P, at) < TEETH + 1.6) v -= 5;
    for (const c of m.coins[q.i] || []) if (!got.has(c.i)) v += c.k === 'bento' ? (b.life < 7 ? 4 : 0.6) : c.v ? c.v * 0.9 : 2; return v;
  };
  const scan = (x0, y0, v0, wait, back) => { // 從 (x0, y0) 開始掉，接得到哪幾塊
    for (let i = rowFrom(M, y0 + 0.2); i < M.rows.length && M.rows[i].y < y0 + 5.4; i++) for (const q of M.rows[i].p) {
      const d = q.y - y0; if (d < 0.25 || (p && q.i === p.i)) continue; const s = fall(d, v0), at = t + (wait + s) * 1000; if (E.brk[q.i] != null && E.brk[q.i] < at + 60) continue; const l = platX(q, at), r = l + q.w, run = SPEED * s * 0.86, a = x0 - (back === 1 ? run * 0.5 : run), c = x0 + (back === -1 ? run * 0.5 : run); let tx;
      if (q.k === 'L') tx = Math.max(a, Math.min(c, x0)); else { if (r - 0.3 < a || l + 0.3 > c) continue; tx = Math.max(Math.max(l + 0.45, a), Math.min(Math.min(r - 0.45, c), x0)); }
      let block = false; for (let j = rowFrom(M, y0 + 0.2); j <= i && !block; j++) for (const k of M.rows[j].p) { if (k.y >= q.y - 0.1 || k.y < y0 + 0.2 || (p && k.i === p.i)) continue; const u = fall(k.y - y0, v0) / s; if (holds(k, x0 + (tx - x0) * u, t + (wait + s * u) * 1000, E.brk)) { block = true; break; } } if (block) continue;
      list.push({ q: q.i, tx, x0: back != null ? x0 : null, v: worth(q, at, q.y) - wait * 0.5, s });
    }
  };
  if (!p) scan(b.x, b.y, b.vy, 0, null);
  else if (p.k === 'L') { if (p.open != null && t > p.open - 1200) for (const c of p.hs) scan(c, b.y, 0, Math.abs(c - b.x) / SPEED, 0); }
  else { const l = platX(p, t), pad = R * 0.62 + 0.06; for (const d of [-1, 1]) { const e = d < 0 ? l - pad : l + p.w + pad; if (e > R && e < W - R) scan(e, b.y, 0, Math.abs(e - b.x) / SPEED, d); } }
  if (!list.length) return null; list.sort((x, y) => y.v - x.v); const best = list[0]; best.go = !p || rush || h < 0.46 || p.k === 'f' || (best.v > 2.4 && h < 0.66) || (p.k === 'L' && h < 0.7); return best;
}

/** 決定搖桿往哪推、要不要衝。教學短片和測試也用這個腦袋來玩 */
export function pilot({ m, b, M, E, g, t, now, others, got, id = 'p1', lv = m.lv, wait = () => false, again = () => {} }) {
  if (!m.coins) { m.coins = {}; for (const c of M.coins) if (c.p != null) (m.coins[c.p] ??= []).push(c); }
  m.near = others; // 每 0.12 到 0.3 秒想一次
  if (t >= (m.at || 0) || (b.on >= 0) !== m.was) { m.at = t + rnd(110, 320 - lv * 170); m.was = b.on >= 0; m.go = think(b, M, E, t, m, got, lv); m.off = rnd(-0.5, 0.5) * (1.1 - lv); }
  const p = b.on >= 0 ? M.plats[b.on] : null, go = m.go; let ix = 0, dash = false; const near = others.find((o) => Math.abs(o.y - b.y) < 0.7 && Math.abs(o.x - b.x) < 2.3);
  if (go && (go.go || !p)) { const tx = (p && go.x0 != null ? go.x0 : go.tx) + (p ? 0 : m.off), d = tx - b.x; if (p && go.x0 != null) ix = Math.abs(d) < 0.05 ? Math.sign(go.tx - go.x0) || 1 : Math.sign(d); else ix = Math.abs(d) < 0.12 ? 0 : Math.max(-1, Math.min(1, d * 3)); if (!p && Math.abs(d) > SPEED * go.s * 1.02 && lv > 0.45 && t > b.cd) dash = true; }
  else if (p) { const l = platX(p, t), mid = l + p.w / 2, coin = (m.coins[p.i] || []).find((c) => !got.has(c.i)), d = (coin ? coinAt(M, coin, t)[0] : p.k === 'L' ? b.x + (Math.sin(now / 900 + id.length + +id.slice(1)) * 2) : mid) - b.x; ix = p.k === 'c' ? -p.d * 0.45 + d * 0.4 : Math.abs(d) < 0.3 ? 0 : Math.max(-1, Math.min(1, d * 1.5)); ix -= windAt(M, t) * 0.25; }
  if (lv > 0.5) for (const l of [M.papers, g.drops]) for (const d of l) if (t > d.t + 300 && t < d.t + WARN + 700 && Math.abs(d.x - b.x) < 1.1) ix = b.x > d.x ? 1 : -1;
  if (near && g.phase !== 'rest' && t > b.cd && p && wait('atk', 900, 6500 - lv * 4200)) { again('atk'); const d = Math.sign(near.x - b.x) || 1; if (Math.abs(near.x - b.x) > 0.5) { ix = d; dash = true; } }
  return [ix, dash];
}

export function stair(x) {
  const { id, g, m, now, act, wait, again } = x, P = g.P?.[id]; if (!P || g.phase === 'end') return; const M = mapOf(g), t = now - g.T0, lv = m.lv;
  if (!m.coins || m.M !== M) { m.M = M; m.coins = {}; for (const c of M.coins) if (c.p != null) (m.coins[c.p] ??= []).push(c); m.sp = 0; }
  if (P.st === 'out') { if (g.phase !== 'last' || now < (P.cd || 0) || !wait('drop', 300, 1800)) return; again('drop'); const v = g.ps.filter((q) => g.P[q].st === 'ok' && x.spots[q]); if (v.length) act({ k: 'drop', x: x.spots[any(v)][1] + rnd(-1.6, 1.6) }); return; }
  if (P.st !== 'ok') return;
  if (m.sp !== P.sp) { m.sp = P.sp; const first = P.sp === 1 && t < 500; m.b = first ? spawn(P.x, FLOOR, t) : spawn(P.x, camAt(M.P, t) + TEETH + 1, t, { umb: t + 2400 }); m.hb = P.hb?.[0] || 0; m.sb = P.sb?.[0] || 0; m.go = null; m.at = 0; }
  const b = m.b, E = { M, brk: g.brk, drops: g.drops }, got = new Set(g.got); if (m.ph !== g.phase) { if (g.phase === 'rest') b.life = Math.min(LIFE, b.life + 4); m.ph = g.phase; }
  if (P.hb && P.hb[0] !== m.hb) { m.hb = P.hb[0]; if (t > b.inv - 1500 && shove(b, P.hb[2], t, P.hb[3] ? 1.2 : 1)) b.by = { id: P.hb[1], t }; } if (P.sb && P.sb[0] !== m.sb) { m.sb = P.sb[0]; b.sq = t + 450; b.by = { id: P.sb[1], t }; }
  if (g.phase === 'ready') return x.put([Math.round(now), ...pack(b, t)]);
  const others = []; for (const q of g.ps) if (q !== id && g.P[q].st === 'ok' && x.spots[q] && now - x.spots[q][0] < 700) others.push({ id: q, ...seen(x.spots[q]) });
  const [ix, dash] = pilot({ m, b, M, E, g, t, now, others, got, id, wait, again });
  const n = Math.max(1, Math.round(x.dt / 0.0167)), d = x.dt / n; b.ev.length = 0;
  for (let i = 0; i < n; i++) { const q = t - (n - 1 - i) * d * 1000; step(b, { x: ix, dash: dash && !i }, E, q, d); for (const o of bump(b, others, q, d)) act(o[0] === 'hit' ? { k: 'hit', pid: o[1], d: o[2], big: o[3] } : { k: 'stomp', pid: o[1] }); if (b.ev.some((e) => e[0] === 'dead' || e[0] === 'fell')) break; }
  const live = () => x.R.s.phase === 'play' && g.phase !== 'end' && P.st === 'ok';
  for (const e of b.ev) { if (!live()) return; if (e[0] === 'box') { delete g.brk[e[1]]; act({ k: 'box', i: e[1], t: Math.round(t) }); } if (e[0] === 'paper' && e[1].id) act({ k: 'paper', id: e[1].id }); if (e[0] === 'dead' || e[0] === 'fell') return act({ k: 'out', sp: P.sp, why: e[0] === 'dead' ? 'life' : 'fall', by: b.by && t - b.by.t < 2600 ? b.by.id : null }); }
  const z = size(b, t), grab = (c) => { const [cx, cy] = coinAt(M, c, t); if (Math.abs(cx - b.x) < 0.42 + R * z && Math.abs(cy - (b.y - 0.4 * z)) < 0.45 + 0.4 * z && !got.has(c.i)) { got.add(c.i); use(b, c.k, t); act({ k: 'take', i: c.i }); } };
  for (let i = rowFrom(M, b.y - 0.8); i < M.rows.length && M.rows[i].y < b.y + 1.6; i++) for (const q of M.rows[i].p) for (const c of m.coins[q.i] || []) { if (!live()) return; grab(c); } if (g.rain && now > g.rain[0] && now < g.rain[1] + 3000) for (const c of M.coins) if (c.t0 != null && t > c.t0 && t < c.t0 + 3200) { if (!live()) return; grab(c); }
  if (live()) x.put([Math.round(now), ...pack(b, t)]);
}
