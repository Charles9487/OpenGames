// 史萊姆躲貓貓：把白色的自己塗成背景的樣子躲好，鬼來找。被找到的人就不能再躲，在房間裡走動看大家。
// 一場只在一個場景，兩或三回合，每一回合時間往後走一段（早上、傍晚、晚上），燈光和東西會變。鬼輪流當，最後一回合分數加倍。
// 走路、轉頭、塗色、水球有沒有丟到，都由每支手機自己算；引擎管大家要一致的事：誰黏在哪裡、塗成什麼樣子、誰被找到、分數。
import { MAPS, scene, anySpot, seenFrom, tidy, core, len, NEED } from './hide-map.js';

/** 場景，順序跟 MAPS 一樣。hide、hunt：躲和找的時間 */
export const PLACE = [
  { n: '柑仔店', hide: 70000, hunt: 100000 },
  { n: '阿嬤家', hide: 75000, hunt: 110000 },
  { n: '夜市', hide: 80000, hunt: 120000 },
  { n: '學校', hide: 75000, hunt: 110000 },
  { n: '捷運站', hide: 75000, hunt: 110000 },
  { n: '廟口', hide: 80000, hunt: 120000 },
  { n: '美術館', hide: 75000, hunt: 110000 },
  { n: '夾娃娃機店', hide: 75000, hunt: 105000 },
  { n: '摩洛哥市集', hide: 80000, hunt: 120000 },
  { n: 'KTV 包廂', hide: 75000, hunt: 110000 },
  { n: '菜市場', hide: 80000, hunt: 120000 },
  { n: '溫泉旅館', hide: 75000, hunt: 110000 },
  { n: '復古餐廳', hide: 75000, hunt: 110000 },
  { n: '亡靈節街道', hide: 80000, hunt: 120000 },
  { n: '水族館', hide: 80000, hunt: 120000 },
  { n: '聖誕玩具工廠', hide: 75000, hunt: 115000 },
];
const rounds = (g) => (g.opt.len === 2 ? 2 : 3);
/** 現在這一回合：在哪裡（map）、第幾段時間（act）、什麼時候（when）、分數倍數（x）。g 可以是引擎的狀態，也可以是手機收到的資料 */
export const stage = (g) => { const act = g.act ?? g.st, { when, tip } = scene(g.at, act); return { map: g.at, act, when, tip, ...PLACE[g.at], x: g.st === (g.n ?? 3) - 1 ? 2 : 1 }; };
/** 這一回合幾隻鬼。三回合的話，每個人差不多都當一次：4 人是 1、1、2，5 人是 1、2、2，6 人是 2、2、2 */
export const crowd = (n, st, all = 3) => (n < 2 ? 0 : Math.max(1, Math.min(5, Math.floor((n + st + 3 - all) / 3))));
export const AMMO = 6, REFILL = 5000, HINT = 20000, SHOW = 3800, LEAD = 1400;
const CARD = 6000, GO = 3600, CAP = 200, FIND = 100, STAY = 100, LIKE = 10, WHISTLE = 10, WAIT = 7000, INK = 24000;
/** 每秒加幾分：鬼越近越多 */
export const rate = (k) => (k > 0 ? 2 + k * 10 : 0);
export const ammo = (p, t) => Math.min(AMMO, p.am + Math.floor(Math.max(0, t - p.ar) / REFILL));

const num = (v, a, b) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : null);
/** 手機送來的位置，內容不可信 */
function spot(M, m) {
  if (!Array.isArray(m.p) || !Array.isArray(m.n)) return null; const p = [num(m.p[0], 0, M.W), num(m.p[1], 0, M.H), num(m.p[2], 0, M.D)], n = [0, 1, 2].map((i) => num(m.n[i], -1, 1)); if (p.includes(null) || n.includes(null) || Math.abs(len(n) - 1) > 0.05) return null;
  return tidy({ p, n, r: num(m.r, -7, 7) || 0, sh: [0, 1, 2, 3].includes(m.sh) ? m.sh : 0 });
}
const fresh = () => ({ pts: 0, find: 0, look: 0, like: 0, am: AMMO, ar: 0, w: 0, sv: 0 });
const body = () => ({ s: null, ok: 0, q: 0.2, by: null, v: 0, auto: 0, run: 0 });
const give = (g, pid, n) => { const p = g.P[pid]; if (p) p.pts += n * stage(g).x; };
export const hidden = (g) => Object.keys(g.B).filter((p) => !g.B[p].by);

/** 這一場去哪裡。房主有指定就去那裡；隨機就先去這個房間還沒去過的，都去過就重來，但不會馬上又去剛剛那裡 */
function where(R, g) {
  const seen = ((R.s.seen ??= {}).hide ??= []), all = PLACE.map((_, i) => i), left = all.filter((i) => !seen.includes(i)), at = all.includes(g.opt.at - 1) ? g.opt.at - 1 : R.pick(left.length ? left : all.filter((i) => i !== seen.at(-1)));
  R.s.seen.hide = left.length ? [...seen.filter((i) => i !== at), at] : [at]; return at;
}
/** 這一回合誰當鬼：還沒當過的優先，其中上一回合最早被找到的先當 */
function ghosts(R, g) {
  const on = g.ps.filter((p) => R.on(p)), n = crowd(on.length, g.st, g.n), first = g.log.filter(([, by]) => by !== 'stay').map(([p]) => p), at = (p) => (g.was.includes(p) ? 100 : 0) + (first.includes(p) ? first.indexOf(p) : 50);
  const S = R.shuffle(on).sort((a, b) => at(a) - at(b)).slice(0, n); g.was.push(...S); return S;
}
function card(R, g, st, t) {
  g.phase = 'card'; g.st = st; g.act = g.n === 2 && st ? 2 : st; g.t0 = t; g.until = t + CARD; g.S = ghosts(R, g); g.S0 = [...g.S]; g.B = {}; g.X = {}; g.log = []; g.lk = {}; g.ord = [];
  for (const p of g.ps) { if (!g.S.includes(p)) g.B[p] = body(); Object.assign(g.P[p], { am: AMMO, ar: t, sv: 0, w: 0 }); }
}
function hide(R, g, t) { g.phase = 'hide'; g.t0 = t; g.until = t + stage(g).hide * (g.opt.tm === 2 ? 1.5 : 1); }
function go(R, g, t) { g.phase = 'go'; g.t0 = t; g.until = t + GO; }
function hunt(R, g, t) {
  const S = stage(g), M = scene(g.at, g.act); g.phase = 'hunt'; g.t0 = t; g.until = t + (g.S.length ? S.hunt + (g.ps.length > 7 ? 20000 : 0) : 1500); g.end = 0;
  for (const p of Object.keys(g.B)) { const b = g.B[p]; if (!b.s) b.s = anySpot(M, () => R.rand()); }
  for (const p of g.ps) Object.assign(g.P[p], { am: AMMO, ar: t, sv: t });
}
function show(R, g, t) {
  g.phase = 'show'; g.t0 = t; for (const p of hidden(g)) { give(g, p, STAY); g.log.push([p, 'stay']); }
  g.ord = Object.keys(g.B).filter((p) => g.B[p].s).sort((a, b) => !g.B[a].by - !g.B[b].by || g.B[a].v - g.B[b].v); g.until = t + LEAD + SHOW * g.ord.length + 1800;
}
function over(R, g) {
  const s = {}, top = (k) => Object.entries(g.P).map(([id, p]) => [id, p[k]]).sort((a, b) => b[1] - a[1])[0], notes = [], f = top('find'), l = top('look'), k = top('like'), w = top('pts'); for (const p of g.ps) s[p] = g.P[p].pts;
  if (f?.[1]) { notes.push(`找到最多人：{${f[0]}}，找到 ${f[1]} 個`); } if (l?.[1] >= 1000) notes.push(`最會躲：{${l[0]}}，被盯著看 ${Math.round(l[1] / 1000)} 秒都沒被認出來`); if (k?.[1]) notes.push(`收到最多「厲害」：{${k[0]}}，${k[1]} 個`);
  R.finish(s, { extra: { notes, ...(w?.[1] ? { title: `{${w[0]}} 躲貓貓第一名！` } : {}) } });
}
function turn(R, g, t) {
  if (g.phase === 'card') return hide(R, g, t); if (g.phase === 'hide') return go(R, g, t); if (g.phase === 'go') return hunt(R, g, t); if (g.phase === 'hunt') return show(R, g, t);
  if (g.phase === 'show') return g.st + 1 < g.n ? card(R, g, g.st + 1, t) : over(R, g);
}
const ready = (R, g) => { const w = Object.keys(g.B).filter((p) => R.on(p)); return w.length > 0 && w.every((p) => g.B[p].ok); };
const check = (R, g, t) => { if (g.phase === 'hide' && ready(R, g)) g.until = Math.min(g.until, t + 900); if (g.phase === 'hunt' && !g.end && !hidden(g).length) { g.end = 1; g.until = Math.min(g.until, t + 2200); } };

export default {
  min: 1, opts: { len: [2, 3], at: [0, ...PLACE.map((_, i) => i + 1)], tm: [1, 2] }, // at：0 隨機，1 開始是指定第幾個場景
  start(R, g) { g.P = {}; g.log = []; g.was = []; for (const p of g.ps) g.P[p] = fresh(); g.n = rounds(g); g.at = where(R, g); card(R, g, 0, R.now()); g.until += 1000; },
  late(R, g, pid) {
    if (g.ps.includes(pid)) return; g.ps.push(pid); g.P[pid] = { ...fresh(), ar: R.now(), sv: R.now() };
    if (['card', 'hide'].includes(g.phase)) g.B[pid] = body(); // 找人的時候才進來，就先在房間裡走動看大家
  },
  gone(R, g) { // 鬼都斷線了，就請一個還在躲的人當鬼
    if (['card', 'hide', 'go', 'hunt'].includes(g.phase) && g.S0.length && !g.S.some((p) => R.on(p))) { const h = hidden(g).filter((p) => R.on(p)).sort((a, b) => !!g.B[a].s - !!g.B[b].s)[0]; if (h && hidden(g).length > 1) { delete g.B[h]; delete g.X[h]; g.S.push(h); g.was.push(h); Object.assign(g.P[h], { am: AMMO, ar: R.now() }); R.event({ k: 'ghost', pid: h }); } }
    check(R, g, R.now());
  },
  act(R, g, pid, m) {
    const t = R.now(), S = stage(g), M = scene(g.at, g.act), b = Object.hasOwn(g.B, pid) ? g.B[pid] : null, p = g.P[pid]; if (!p || !g.ps.includes(pid)) return; const bot = !!R.s.players[pid]?.bot;
    if (m.k === 'stick' && b && !b.by && (g.phase === 'hide' || (g.phase === 'hunt' && b.run))) { const s = spot(M, m); if (!s || seenFrom(M, s, NEED) < NEED) return void R.env.send(pid, { t: 'e', k: 'nospot' }); b.s = s; if (b.run) { b.run = 0; R.event({ k: 'settle', pid }); } if (bot) { b.auto = Number(m.auto) || 1; b.q = num(m.q, 0, 1) ?? 0.5; } return; }
    if (m.k === 'paint' && b && !b.by && ['hide', 'go', 'hunt'].includes(g.phase)) { if (typeof m.d !== 'string' || m.d.length > INK) return; g.X[pid] = m.d; b.q = num(m.q, 0, 1) ?? b.q; return; }
    if (m.k === 'done' && b?.s && g.phase === 'hide') { b.ok = m.on === false ? 0 : 1; return check(R, g, t); }
    if (g.phase === 'hunt') {
      if (m.k === 'run' && b?.s && !b.by && !b.run) { b.run = 1; return void R.event({ k: 'run', pid }); }
      if (m.k === 'seen' && b && !b.by) { const v = num(m.v, 0, 60) || 0, d = Math.min(v, ((t - p.sv) / 1000) * 13 + 4, CAP - b.v); p.sv = t; if (d > 0) { b.v += d; p.pts += d * S.x; p.look += num(m.ms, 0, 3000) || 0; } return; }
      if (m.k === 'whistle' && b?.s && !b.by && t >= p.w) { p.w = t + WAIT; const near = Object.entries(R.env.spot ? Object.fromEntries(g.S.map((q) => [q, R.env.spot(q)])) : {}).some(([, q]) => Array.isArray(q) && Math.hypot(q[1] - b.s.p[0], q[2] - b.s.p[2]) < 6); if (near) give(g, pid, WHISTLE); return void R.event({ k: 'whistle', pid, near: near ? 1 : 0 }); }
      if (m.k === 'throw' && g.S.includes(pid) && Array.isArray(m.to)) {
        const n = ammo(p, t), to = m.to.slice(0, 3).map((v, i) => num(v, -1, 20) ?? 0), nn = Array.isArray(m.n) ? m.n.slice(0, 3).map((v) => num(v, -1, 1) ?? 0) : [0, 1, 0]; if (n < 1 || to.length < 3) return;
        const o = typeof m.hit === 'string' && m.hit !== pid && Object.hasOwn(g.B, m.hit) ? g.B[m.hit] : null, e = { k: 'splat', pid, to: to.map((v) => +v.toFixed(2)), n: nn }; if (n !== p.am) { p.ar = n >= AMMO ? t : p.ar + (n - p.am) * REFILL; p.am = n; } if (p.am === AMMO) p.ar = t;
        if (o && !o.by && (o.s || o.run)) {
          o.by = pid; o.run = 0; p.find++; R.stat(pid, 'hunter'); give(g, pid, FIND); g.log.push([m.hit, pid]); R.event({ ...e, hit: m.hit }); return check(R, g, t);
        }
        p.am--; R.event(e);
      }
    }
    if (g.phase === 'show' && m.k === 'like' && typeof m.pid === 'string' && m.pid !== pid && Object.hasOwn(g.B, m.pid)) { const l = (g.lk[m.pid] ??= []); if (l.includes(pid)) return; l.push(pid); give(g, m.pid, LIKE); g.P[m.pid].like++; R.event({ k: 'like', pid, to: m.pid }); }
  },
  tick(R, g, t) { turn(R, g, t); },
  view(R, g, pid) {
    const { ps, phase, st, n, at, act, t0, until, S, S0, ord, lk } = g, open = ['hunt', 'show'].includes(phase), P = {}, B = {}; for (const [p, q] of Object.entries(g.P)) P[p] = { pts: Math.round(q.pts), find: q.find, ...(p === pid ? { am: q.am, ar: q.ar, w: q.w } : {}) };
    // 躲的時候，別人躲在哪裡是祕密，直播畫面也不能看到
    for (const [p, b] of Object.entries(g.B)) B[p] = open || p === pid ? { ...b, v: Math.round(b.v) } : { ok: b.ok, has: b.s ? 1 : 0 };
    return { ps, phase, st, n, at, act, t0, until, tm: g.opt.tm, S, S0, ord, lk, P, B, ...(open ? Object.fromEntries(Object.entries(g.X).map(([p, d]) => ['x_' + p, d])) : {}) };
  },
};
export { core };
