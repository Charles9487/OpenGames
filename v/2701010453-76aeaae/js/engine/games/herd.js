// 史萊姆趕企鵝：全隊合作，把走失的小企鵝一路趕回家。六個地方，同一群企鵝一直帶著走，沒趕上的就走丟了。最後大家一起抓皮蛋。
// 史萊姆的位置由每支手機自己算（c.fast），企鵝由房主算，走法在 herd-sim.js。企鵝的位置不放在 view，用即時通道傳（R.env.cast）。
import { PLACES, STEP, FREE, NAP, WET, HOME, HELD, NORMAL, SLEEPY, CLINGY, BIG, BRAT, TOOLS, YELL, LURE_MS, yellR, cool, step, scare, pack } from './herd-sim.js';

export const CARD = 5200, CLEAR = 4200, PICK = 14000, HUNT = 38000, CHEER = 7500, DOOR_MS = 12000, SOAK = 3600;
/** 難度：time 時間倍數、n 企鵝多幾隻、stars 幾成的企鵝回家給幾顆星 */
export const LV = { 1: { time: 1.25, n: -2, stars: [0.35, 0.6, 0.85] }, 2: { time: 1, n: 0, stars: [0.45, 0.7, 0.92] }, 3: { time: 0.82, n: 3, stars: [0.5, 0.78, 0.96] } };
/** 每一關新加入哪些企鵝 */
const NEW = [[], [SLEEPY, SLEEPY, SLEEPY], [CLINGY, CLINGY], [CLINGY, SLEEPY], [BIG, BIG], [BIG, CLINGY]];
const { hypot, min, max } = Math;

const stat = (g, p) => (g.st0[p] ??= { home: 0, yell: 0, dunk: 0, save: 0, plate: 0, bowl: 0 });
const add = (g, k, x, y) => { const p = { i: g.id++, k, c: g.id % 2, x, y, u: 0, v: 0, s: k === SLEEPY ? NAP : FREE, t: 0 }; g.b.push(p); return p; };
/** 手機回報的位置：[時間, x, y, 面向, 大叫時間, 掉進水裡, 走路速度 u, v] */
function slimes(R, g, now) {
  const out = []; for (const id of g.ps) { if (!R.on(id)) continue; const a = R.env.spot?.(id), q = Array.isArray(a) && a.length >= 4 ? a : g.at[id]; if (!q || now - q[0] > 2500 || q[5]) continue; const k = max(0, min(0.2, (now - q[0]) / 1000)), u = max(-9, min(9, +q[6] || 0)), v = max(-9, min(9, +q[7] || 0)), x = +q[1] + u * k, y = +q[2] + v * k; if (!(x >= 0 && x <= 40 && y >= 0 && y <= 14)) continue; out.push({ id, x, y, u, v, sl: q[8] === 1, tool: g.tool[id], lure: (g.lure[id] || 0) > now }); } return out;
}

function enter(R, g, now) { // 走到下一個地方
  g.n++; g.st = g.way[g.n]; const M = PLACES[g.st], J = (v) => v + (R.rand() - 0.5) * 1.5, old = g.herd; g.b = []; g.inn = 0; g.wet = 0; g.op = [0, 0]; g.seals = []; g.nextSeal = 0; g.lure = {}; g.yell = {};
  const spot = (i) => { const [x, y] = M.from[i % M.from.length]; return M.from.length > 1 ? [J(x), J(y)] : [x + (R.rand() - 0.5) * 4.6, y + (R.rand() - 0.5) * 6]; };
  old.forEach((q, i) => { const [x, y] = spot(i), p = { ...q, x: max(0.6, x), y: max(1.3, min(M.H - 0.7, y)), u: 0, v: 0, s: FREE, t: 0 }; g.b.push(p); });
  if (g.n) { const list = [...NEW[g.st]]; while (list.length < g.add) list.push(NORMAL); list.slice(0, max(g.add, NEW[g.st].length)).forEach((k, i) => { const [x, y] = M.fresh[i % M.fresh.length]; add(g, k, x + (R.rand() - 0.5) * 1.3, y + (R.rand() - 0.5) * 1.3); g.all++; }); }
  g.b.forEach((p, i) => { if (p.late) Object.assign(p, { s: WET, x: 0, t: now + CARD + 14000 + (i % 9) * 300 }); }); // 上一關沒趕上的，晚一點追上來
  if (M.wave) g.b.forEach((p, i) => { if (i % 5 > 2) Object.assign(p, { s: WET, x: 0, t: now + CARD + M.wave + (i % 7) * 260 }); }); // 第二批晚一點才到
  g.need = g.b.length; g.phase = 'card'; g.t0 = now; g.until = now + CARD; g.sim = now; g.kinds = g.b.map((p) => [p.i, p.k, p.c]);
}
function run(R, g, now) { const M = PLACES[g.st], few = g.ps.filter((p) => R.on(p)).length; g.phase = 'run'; g.t0 = now; g.sim = now; g.dur = Math.round((M.s + max(0, g.need - 26) * 0.6) * LV[g.lv].time * (few < 2 ? 1.4 : few < 3 ? 1.25 : 1) + (g.n === g.way.length - 1 ? g.full * 5 : 0)) * 1000; // 每次全員到齊，最後一關多 5 秒
  g.until = now + g.dur; g.nextSeal = now + 5000; }
function clear(R, g, now, all) { // 時間到或全部到齊
  const inn = g.b.filter((p) => p.s === HOME), out = g.b.filter((p) => p.s !== HOME); const last = g.n === g.way.length - 1, chase = last ? [] : out.filter((p) => !p.late); g.herd = [...inn.map(({ i, k, c }) => ({ i, k, c })), ...chase.map(({ i, k, c }) => ({ i, k, c, late: 1 }))]; g.chase = chase.length; g.miss = out.length - chase.length; g.lost += g.miss; // 連續兩關都沒趕上才算走丟
  g.log.push([g.st, inn.length, g.need]); g.full += all ? 1 : 0; g.fast = all ? Math.round((g.until - now) / 1000) : 0;
  if (all) R.event({ k: 'all', s: g.fast }); g.phase = 'clear'; g.t0 = now; g.until = now + CLEAR; g.seals = [];
}
function hunt(R, g, now) { // 最後一隻：皮蛋
  const M = PLACES[g.st]; g.b = [{ i: g.id++, k: BRAT, c: 0, x: M.W * 0.45, y: M.H / 2, u: 0, v: 0, s: FREE, t: 0, e: 1, z: 0 }]; g.all++; g.need = 1; g.inn = 0; g.kinds = g.b.map((p) => [p.i, p.k, p.c]); g.phase = 'brat'; g.t0 = now + 3200; g.dur = HUNT * LV[g.lv].time; g.until = g.t0 + g.dur; g.sim = now; R.event({ k: 'brat' });
}
function party(R, g, now, got) { g.got = got ? 1 : 0; if (got) { g.herd.push({ i: g.b[0].i, k: BRAT, c: 0 }); R.event({ k: 'got', s: Math.round((g.until - now) / 1000), by: g.by }); } else g.lost++; g.phase = 'end'; g.t0 = now; g.until = now + CHEER; }
function finish(R, g) {
  const n = g.herd.length, k = n / g.all, L = LV[g.lv].stars, stars = L.filter((x) => k >= x).length, s = Object.entries(g.st0).filter(([p]) => R.s.players[p]), notes = [`一共帶 ${n} 隻企鵝回家${g.lost ? `，走丟 ${g.lost} 隻` : '，一隻都沒少'}`], seen = new Set();
  const top = (f, least, text) => { const o = s.filter(([p]) => !seen.has(p)).map(([p, q]) => [p, q[f]]).sort((a, b) => b[1] - a[1]); if (!o.length || o[0][1] < least || (o[1] && o[1][1] === o[0][1])) return; seen.add(o[0][0]); notes.push(text(...o[0])); return o[0][0]; };
  if (g.got && g.by) notes.push(`抓到皮蛋的人：{${g.by}}`); if (s.length > 1) { top('home', 3, (p, v) => `趕最多企鵝進門：{${p}}（${v} 隻）`); top('bowl', 8, (p, v) => `撞飛最多企鵝：{${p}}（${v} 隻）`); top('dunk', 3, (p, v) => `害最多企鵝掉進水裡：{${p}}（${v} 隻）`); top('save', 2, (p, v) => `從海豹嘴裡搶回最多：{${p}}（${v} 隻）`); top('yell', 12, (p, v) => `叫最大聲：{${p}}（叫了 ${v} 次）`); for (const [p, q] of s) { if (q.yell > 5) R.stat(p, 'shout', Math.round(q.yell / 4)); } }
  R.finish(Object.fromEntries(g.ps.map((p) => [p, n])), { coop: 2 + stars, unit: '隻', extra: { title: `${['好多企鵝走丟了…', '帶回一些企鵝', '大部分都到家了', g.lost ? '幾乎全部到家！' : '全部到家！'][stars]}（${n} / ${g.all}）`, good: stars >= 2, stars, notes: notes.slice(0, 5) } });
}

// ---------- 海豹：從水洞鑽出來，叼走一隻企鵝帶回洞裡 ----------
function seal(R, g, now, S) {
  const M = PLACES[g.st], dt = STEP / 1000; if (now >= g.nextSeal && g.seals.length < (g.ps.length > 3 ? 2 : 1) && g.b.some((p) => p.s <= NAP)) {
    const used = g.seals.map((s) => s.h), A = g.b.filter((p) => p.s <= NAP), H = M.pools.map((q, i) => [i, min(...A.map((p) => hypot(p.x - q[0], p.y - q[1])))]).filter(([i, d]) => !used.includes(i) && d < 9).sort((a, b) => a[1] - b[1]).slice(0, 3); if (H.length) { const [h] = R.pick(H), [x, y] = M.pools[h]; g.seals.push({ i: g.id++, h, x, y, s: 0, t: now + 1700, p: -1, f: 1 }); } g.nextSeal = now + (g.lv === 1 ? 11000 : g.lv === 2 ? 8500 : 6500);
  }
  for (const q of [...g.seals]) {
    const [hx, hy] = M.pools[q.h], go = (x, y, v) => { const dx = x - q.x, dy = y - q.y, d = hypot(dx, dy) || 0.01, k = min(d, v * dt); q.x += (dx / d) * k; q.y += (dy / d) * k; if (abs(dx) > 0.05) q.f = dx > 0 ? 1 : -1; return d; };
    if (q.s === 0) { if (now >= q.t) { q.s = 1; q.t = now + 6500; } continue; } // 冒泡泡，準備出來
    if (q.s === 1) { const A = g.b.filter((p) => p.s <= NAP && p.k !== BIG).sort((a, b) => hypot(a.x - q.x, a.y - q.y) - hypot(b.x - q.x, b.y - q.y)), p = A[0]; if (!p || now > q.t) { q.s = 3; continue; } if (go(p.x, p.y, 3.5) < 0.75) { p.s = HELD; q.p = p.i; q.s = 2; R.event({ k: 'grab', i: q.i }); } continue; }
    const p = g.b.find((z) => z.i === q.p), d = go(hx, hy, q.s === 2 ? 2.1 : 4); if (p && q.s === 2) { p.x = q.x + q.f * 0.7; p.y = q.y - 0.1; } if (d < 0.25) { if (p && q.s === 2) { p.s = WET; p.t = now + SOAK + 1500; g.wet++; } g.seals.splice(g.seals.indexOf(q), 1); }
  }
  // 史萊姆站在海豹旁邊擋路，海豹會繞一下；真正趕走要靠大叫
  for (const q of g.seals) if (q.s === 1 || q.s === 2) for (const s of S) { const dx = q.x - s.x, dy = q.y - s.y, d = hypot(dx, dy) || 0.01; if (s.sl && d < 1.15) { bark(R, g, s.x, s.y, 0.6, s.id); break; } if (d < 1) { q.x += (dx / d) * (1 - d) * 0.5; q.y += (dy / d) * (1 - d) * 0.5; } }
}
const abs = Math.abs;
/** 大叫嚇跑海豹，嘴裡的企鵝會掉出來 */
function bark(R, g, x, y, r, pid) { for (const q of g.seals) if ((q.s === 1 || q.s === 2) && hypot(q.x - x, q.y - y) < r + 0.6) { const p = g.b.find((z) => z.i === q.p); if (p && q.s === 2) { p.s = FREE; stat(g, pid).save++; R.event({ k: 'save', pid, i: q.i }); } q.p = -1; q.s = 3; } }

function sim(R, g, now) { // 走一步（50 毫秒）
  const S = slimes(R, g, now), M = PLACES[g.st], G = { st: g.st, tt: now - g.t0, op: g.op.map((t) => t > now) }, live = g.phase !== 'card' && !(g.phase === 'brat' && now < g.t0), who = live ? S : []; if (g.phase === 'card') G.tt = 0;
  if (M.doors && live) { M.plates.forEach(([x, y, d], i) => { const s = S.find((q) => hypot(q.x - x, q.y - y) < 0.85), p = s || g.b.find((q) => q.s <= NAP && hypot(q.x - x, q.y - y) < 0.75); if (p) { if (s) stat(g, s.id).plate++; g.op[d] = max(g.op[d], now + DOOR_MS); } }); for (let i = 0; i < 2; i++) { const d = M.doors[i]; if (g.op[i] > now && g.op[i] < now + 300 && [...S, ...g.b.filter((p) => p.s <= NAP)].some((q) => abs(q.x - d[0]) < 0.85 && q.y > d[1] && q.y < d[3])) g.op[i] = now + 400; } } // 門口還有人就先不關
  if (M.seals && live && g.phase === 'run') seal(R, g, now, S);
  const close = (p, r) => { let b = null, d = r; for (const s of S) { const q = hypot(s.x - p.x, s.y - p.y); if (q < d) { d = q; b = s.id; } } return b; };
  step(G, g.b, who, now, g.seals, {
    home(p) { g.inn++; const s = close(p, 5); if (s) stat(g, s).home++; if (p.k === BRAT) g.by = s; },
    wrong(p) { p.t = now + 1500; p.fly = 1; }, splash(p) { p.t = now + SOAK; g.wet++; const s = close(p, 3.4); if (s) stat(g, s).dunk++; },
  }, (p, s) => { // 趴著滑撞飛企鵝：同一次滑行撞到五隻就喊全倒
    const b = (g.bowl[s.id] ??= { t: 0, n: 0, h: [] }); if (now - b.t > 1500) Object.assign(b, { t: now, n: 0, h: [] }); if (b.h.includes(p.i)) return; b.h.push(p.i); stat(g, s.id).bowl++; if (++b.n === 5) R.event({ k: 'strike', pid: s.id });
  });
  for (const p of g.b) { if (p.s === WET && now >= p.t) { const [x, y] = p.fly ? [11 + R.rand() * 3, M.H / 2 + (p.c ? 1.6 : -1.6)] : p.k === BRAT ? [M.W * 0.4, M.H / 2] : M.spout; Object.assign(p, { s: 1, x, y: y + (R.rand() - 0.5) * 0.6, u: 3 + R.rand() * 2, v: (R.rand() - 0.5) * 6 }); if (p.fly) { p.fly = 0; p.u = p.v = 0; } } if (p.k === SLEEPY && p.s === FREE && hypot(p.u, p.v) < 0.7) { p.t ||= now + 9000 + R.int(4000); if (now >= p.t && !S.some((s) => hypot(s.x - p.x, s.y - p.y) < 3)) { p.s = NAP; p.t = 0; } } else if (p.k === SLEEPY && p.s < WET && p.s !== NAP) p.t = 0; }
}
const cast = (R, g, now) => R.env.cast?.('#', [Math.round(g.sim), g.n + g.phase, pack(g.b), Object.fromEntries(Object.entries(g.yell).filter(([, t]) => now - t < 1500)), g.seals.map((s) => [s.i, +s.x.toFixed(2), +s.y.toFixed(2), s.s, s.f, s.h])]);
const LIVE = ['card', 'run', 'brat'];

export default {
  min: 1, opts: { len: [1, 2], lv: [1, 2, 3] },
  start(R, g) {
    const n = min(10, g.ps.length), lv = g.opt.lv || 2; Object.assign(g, { lv, way: g.opt.len === 1 ? [0, 1, 2, 5] : [0, 1, 2, 3, 4, 5], n: -1, id: 0, b: [], herd: [], add: n < 3 ? 2 + n : 4 + Math.ceil(n / 2), lost: 0, chase: 0, full: 0, log: [], tool: {}, at: {}, lure: {}, yell: {}, st0: {}, got: null, by: null, seals: [], op: [0, 0], bowl: {} });
    for (let i = 0; i < (n < 3 ? 6 + n * 4 : 12 + n * 2) + LV[lv].n; i++) g.herd.push({ i: g.id++, k: NORMAL, c: i % 2 }); g.all = g.herd.length; const J = globalThis.__place; if (J != null) { const k = g.way.indexOf(J); if (k > 0) { g.n = k - 1; for (let i = 1; i < k; i++) for (const t of NEW[g.way[i]]) { g.herd.push({ i: g.id++, k: t, c: g.id % 2 }); g.all++; } } } // __place 只給測試和錄影用：直接跳到某個地方
    for (const p of g.ps) stat(g, p); enter(R, g, R.now() + 300);
  },
  late(R, g, pid) { if (!g.ps.includes(pid)) g.ps.push(pid); stat(g, pid); },
  gone(R, g) { if (g.phase === 'pick' && g.ps.every((p) => g.tool[p] || !R.on(p))) g.until = min(g.until, R.now() + 800); },
  act(R, g, pid, m) {
    const now = R.now(); this.tick(R, g, now); if (R.s.phase !== 'play' || !g.ps.includes(pid)) return; const ok = (v) => Number.isFinite(v) && v >= 0 && v <= 40;
    if (m.k === 'at' && ok(m.x) && ok(m.y)) { g.at[pid] = [now, m.x, m.y, 1, 0, m.w ? 1 : 0, 0, 0]; return; } // 沒有即時通道時（測試）才用
    if (m.k === 'tool' && g.phase === 'pick' && TOOLS.includes(m.v)) { g.tool[pid] = m.v; if (g.ps.every((p) => g.tool[p] || !R.on(p))) g.until = min(g.until, now + 1200); return; }
    if (m.k !== 'yell' || !['run', 'brat'].includes(g.phase) || now < g.t0 || !ok(m.x) || !ok(m.y) || now - (g.yell[pid] || 0) < cool(g.tool[pid]) - 350) return;
    g.yell[pid] = now; stat(g, pid).yell++; if (g.tool[pid] === 'snack') { g.lure[pid] = now + LURE_MS; return; }
    const r = yellR(g.tool[pid]); scare(g.b, m.x, m.y, r); bark(R, g, m.x, m.y, r, pid); cast(R, g, now);
  },
  wake(R, g) { return LIVE.includes(g.phase) ? min(g.until, g.sim + STEP) : g.until; },
  tick(R, g, now) {
    for (let k = 0; k < 400 && R.s.phase === 'play' && now >= this.wake(R, g); k++) {
      if (LIVE.includes(g.phase) && now < g.until) { let n = 0; if (now - g.sim > 4000) g.sim = now - STEP; while (g.sim + STEP <= now && n++ < 90) { g.sim += STEP; sim(R, g, g.sim); if ((g.phase === 'run' || g.phase === 'brat') && g.inn >= g.need) break; } if (g.inn >= g.need && g.phase !== 'card') { g.phase === 'run' ? clear(R, g, now, true) : party(R, g, now, true); } cast(R, g, now); return; }
      const t = g.until; if (g.phase === 'card') run(R, g, t); else if (g.phase === 'run') clear(R, g, t, false);
      else if (g.phase === 'clear') { if (!g.n) { g.phase = 'pick'; g.t0 = t; g.until = t + PICK; } else if (g.n < g.way.length - 1) enter(R, g, t); else hunt(R, g, t); }
      else if (g.phase === 'pick') { for (const p of g.ps) g.tool[p] ||= R.pick(TOOLS); enter(R, g, t); } else if (g.phase === 'brat') party(R, g, t, false); else finish(R, g);
    }
  },
  view(R, g) {
    const { ps, phase, n, st, way, t0, until, dur, need, inn, all, lost, miss, chase, fast, op, tool, lure, kinds, got, by, lv, full } = g, H = g.herd.length;
    return { ps, phase, n, st, way, t0, until, dur, need, inn, all, lost, miss, chase, fast, op, tool, lure, kinds, got, by, lv, full, home: H, herd: phase === 'end' || phase === 'brat' ? g.herd : null, seals: g.seals.length, stars: LV[lv].stars };
  },
};
export { YELL };
