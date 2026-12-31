// 史萊姆拉大網：全隊合作撈魚。每人拉網子的一角，要同時拉。一趟從山溪漂到外海，中間不分局，最後把魚王拉上船。
// 魚的位置由 fish-sea.js 用種子算，這裡只判定「誰什麼時候拉、網子圍到哪些魚」。
import { FISH, LEGS, ROUTE, AIR, shoal, at, layout, clampTip, ring, inside, area, nearest, kingAt, kingPts, cues } from './fish-sea.js';

/** 難度：win 等大家跟上的時間、perf 完美同步、good 漂亮、beat 魚王節拍的容許誤差（毫秒） */
export const LV = { 1: { win: 950, perf: 280, good: 500, beat: 320 }, 2: { win: 750, perf: 220, good: 400, beat: 260 }, 3: { win: 600, perf: 160, good: 300, beat: 200 } };
export const GRACE = 300, VOTE = 9000, SHOCK = 3500, BITE = 4500, INTRO = 2800, LOCK = 2000, LUNGE = 2800;
/** 默契加成：每 3 點多半倍，最多 3 倍 */
export const mult = (combo) => 1 + 0.5 * Math.min(4, Math.floor(combo / 3));
/** 一到三顆星要賺多少錢 */
export const STARS = { 1: [900, 2000, 3800], 2: [1200, 2600, 5000], 3: [1200, 2600, 5000] };
const LOOT = ['gold', 'glue', 'bait'];

const real = (R, g, p) => R.on(p) && g.ps.includes(p);
const out = (g, p, now) => g.out[p] > now;
/** 這一網需要跟上的人：在線、沒被電也沒被咬 */
const crew = (R, g, now) => g.ps.filter((p) => R.on(p) && !out(g, p, now));
const legOf = (g) => g.route[g.z];

function enter(R, g, t) { // 進下一段河
  g.z++; const v = ROUTE[g.z], leg = v.length > 1 ? g.pickd : v[0]; g.pickd = null; g.route.push(leg); g.phase = leg === 'king' ? 'king' : 'run'; g.t0 = t; g.until = t + LEGS[leg].s * 1000; g.got = []; g.bait = []; g.pull = null; g.shark = null; g.sharks = 0; g.out = {}; if (g.torn) g.torn = null;
  if (leg === 'king') g.king = { hp: 100, rage: 0, st: 'swim', t: t + 1200, i: 0, bad: 0, seed: R.int(1e6) };
}
function leave(R, g, t) { // 這一段結束：下一段有兩條路就先投票
  if (g.pull) haul(R, g, t); if (g.z >= ROUTE.length - 1) return land(R, g, t, false);
  if (ROUTE[g.z + 1].length > 1) { g.phase = 'fork'; g.vote = {}; g.pickd = null; g.pull = null; g.torn = null; g.out = {}; g.until = t + VOTE; } else enter(R, g, t);
}
function choose(R, g, t) { const o = ROUTE[g.z + 1], n = [0, 0]; for (const p of g.ps) if (g.vote[p] != null) n[g.vote[p]]++; const k = n[0] === n[1] ? R.int(2) : n[1] > n[0] ? 1 : 0; g.pickd = o[k]; g.phase = 'turn'; g.until = t + 1900; }
function land(R, g, t, win) { g.phase = 'land'; g.won = win; g.pull = null; g.torn = null; if (win) { g.bonus = 300 + Math.max(0, Math.round((g.until - t) / 1000)) * 10; g.money += g.bonus; } g.until = t + (win ? 6500 : 4500); }

function end(R, g) {
  const S = STARS[g.lv], stars = S.filter((x) => g.money >= x).length, notes = [`撈到 ${g.fish} 條，最長默契 ${g.best}`], s = Object.entries(g.st).filter(([p]) => R.s.players[p]);
  const top = (f, min, low, no) => { const o = s.filter(([p]) => !no.has(p)).map(([p, q]) => [p, f(q)]).filter((x) => x[1] != null && !Number.isNaN(x[1]) && (low || x[1] >= min)).sort((a, b) => (low ? a[1] - b[1] : b[1] - a[1])); return o.length && (o.length < 2 || o[0][1] !== o[1][1]) ? o[0] : null; };
  if (s.length > 1) { // 一人最多一個稱號，結算頁才不會都是同一個人
    const seen = new Set(), pick = (f, min, text, low) => { const o = top((q) => f(q), min, low, seen); if (o && notes.length < 5) { seen.add(o[0]); notes.push(text(o)); return o[0]; } };
    pick((q) => q.lead, 4, (o) => `喊口令的人：{${o[0]}}（帶頭拉 ${o[1]} 次）`); pick((q) => q.miss + q.late, 2, (o) => `漏魚王：{${o[0]}}（慢了或忘了拉 ${o[1]} 次）`);
    const a = pick((q) => (q.n - q.lead > 4 ? q.sum / (q.n - q.lead) : null), 0, (o) => `跟得最緊：{${o[0]}}（平均只慢 ${(o[1] / 1000).toFixed(2)} 秒）`, true); if (a) R.stat(a, 'hands', 3); pick((q) => q.hurt, 1, (o) => `最倒楣：{${o[0]}}（被電、被噴、被咬 ${o[1]} 次）`);
    for (const [p, q] of s) if (q.lead > 3) R.stat(p, 'shout', q.lead);
  }
  const boat = g.won ? '魚王上船！' : ''; R.finish(Object.fromEntries(g.ps.map((p) => [p, g.money])), { coop: 2 + stars, unit: '元', extra: { title: `${boat}${['勉強夠吃', '小豐收', '大豐收', '滿載而歸'][stars]} $${g.money}`, good: stars >= 2 || g.won, stars, notes } });
}

/** 結算一網 */
function haul(R, g, now) {
  const p = g.pull; g.pull = null; g.n++; const L = LV[g.lv], C = crew(R, g, now), slots = layout(g.ps.length), who = Object.keys(p.w); if (!who.length) return;
  const ts = who.map((q) => p.w[q][0]), lead = Math.min(...ts), spread = Math.max(...ts) - lead, tc = lead + ts.reduce((a, t) => a + t - lead, 0) / ts.length, miss = C.filter((q) => !p.w[q]);
  const tips = slots.map((s, i) => { const q = g.ps[i]; return p.w[q] ? [p.w[q][1], p.w[q][2]] : g.tip[q] || [s.x, s.y]; }), poly = ring(slots, tips, (i) => g.ps[i] && out(g, g.ps[i], now)), pid = (v) => g.ps[v[0]], u = (tc - g.t0) / 1000;
  const dt = Object.fromEntries(who.map((q) => [q, Math.round(p.w[q][0] - lead)])), late = new Set(who.filter((q) => dt[q] > L.good)); for (const q of who) { const s = g.st[q]; s.n++; s.sum += dt[q]; if (late.has(q)) s.late++; if (!dt[q] && who.length > 1) s.lead++; } for (const q of miss) g.st[q].miss++;
  const ev = { k: 'haul', n: g.n, w: dt, miss, got: [], lost: [], gain: 0, tags: {} };
  if (g.phase === 'king') { // 魚王：網子要蓋住身體，而且每個人都要拉
    const K = g.king, on = poly.length > 2 ? kingPts(kingAt(K.seed, (tc - K.t) / 1000, K.rage)).filter(([x, y]) => inside(poly, x, y)).length : 0; ev.king = on >= 7 && !miss.length; ev.on = on;
    if (ev.king) { K.st = 'fight'; K.t = now + 500; K.i = 0; K.bad = 0; g.cue = {}; g.netAt = 9e15; g.combo++; } else g.netAt = now + 1300; ev.q = ev.king ? 'hook' : miss.length ? 'miss' : 'near'; ev.combo = g.combo; R.event(ev); return;
  }
  let sum = 0, bad = null; const got = [];
  if (poly.length > 2) for (const f of shoal(g.seed, legOf(g), g.bait)) {
    if (g.got.includes(f.id)) continue; const a = at(f, u); if (!a) { if (f.t > u) break; continue; } if (a[2] > AIR || !inside(poly, a[0], a[1])) continue;
    const v = nearest(poly, a[0], a[1]), q = pid(v), F = FISH[f.k]; if (!F.bad && q && (miss.includes(q) || (late.has(q) && f.id % 2))) { ev.lost.push([f.id, q]); continue; } got.push(f);
    if (f.k === 'jl' || f.k === 'sq') { const near = poly.filter((z) => pid(z) && real(R, g, pid(z))); if (near.length) { const z = pid(nearest(near, a[0], a[1])); if (f.k === 'jl') { g.out[z] = now + SHOCK; ev.tags.shock = z; } else ev.tags.ink = z; g.st[z].hurt++; } }
    if (F.bad && f.k !== 'jl') bad = f.k; if (f.k === 'ch') { const it = LOOT[(R.int(3) + g.n) % 3]; ev.tags.loot = it; if (it === 'gold') g.gold = now + 10000; if (it === 'glue') g.glue = 1; if (it === 'bait') g.bait = [...g.bait, +((now - g.t0) / 1000).toFixed(1)]; }
    sum += F.$;
  }
  const n = got.filter((f) => !FISH[f.k].bad && f.k !== 'ch').length; ev.got = got.map((f) => f.id); ev.q = !got.length && !ev.lost.length ? 'empty' : miss.length ? 'miss' : late.size ? 'late' : spread <= L.perf ? 'perfect' : 'good';
  if (miss.length && ev.q !== 'empty') g.combo = 0; else if (n) g.combo += ev.q === 'perfect' ? 2 : ev.q === 'good' ? 1 : 0;
  if (bad) { if (g.glue) { g.glue = 0; ev.tags.saved = bad; } else { g.combo = 0; ev.tags.torn = bad; g.torn = { need: 4 * Math.max(1, C.length) + 4, got: 0, t: now }; } }
  g.best = Math.max(g.best, g.combo); g.fish += n; ev.x = mult(g.combo) * (ev.q === 'perfect' ? 1.5 : 1) * (g.gold > now ? 2 : 1); ev.gain = Math.round(sum * ev.x); g.money += ev.gain; ev.combo = g.combo;
  const keep = shoal(g.seed, legOf(g), g.bait); g.got = [...g.got.filter((id) => { const f = keep.find((q) => q.id === id), a = f && at(f, u); return a && a[0] > -2; }), ...ev.got];
  g.netAt = now + (650 + area(poly) * 8) * (LEGS[legOf(g)].rush ? 0.7 : 1); R.event(ev);
}

/** 魚王的節拍到了就結算 */
function beat(R, g, now) {
  const K = g.king, L = cues(K.seed, K.rage), c = L[K.i], C = crew(R, g, now), ok = C.filter((p) => g.cue[p]?.[K.i]), f = ok.length / Math.max(1, C.length); if (c[1] === 'p') K.hp = Math.max(0, +(K.hp - 6.2 * f * (f === 1 ? 1.25 : 1)).toFixed(1));
  for (const p of C) if (!ok.includes(p)) g.st[p].miss++; if (f < 0.5) K.bad++; R.event({ k: 'beat', i: K.i, c: c[1], ok, miss: C.filter((p) => !ok.includes(p)), hp: K.hp, bad: K.bad }); K.i++;
  if (K.hp <= 0) return land(R, g, now, true); if (K.bad >= 3 || K.i >= L.length) { R.event({ k: 'dive', broke: K.bad >= 3 }); K.rage++; K.st = 'swim'; K.t = now - 2600; K.i = 0; K.bad = 0; g.netAt = now + 900; g.pull = null; }
}
const beatAt = (g) => { const K = g.king, c = cues(K.seed, K.rage)[K.i]; return K.t + c[0] + (c[1] === 'h' ? c[2] : LV[g.lv].beat) + GRACE + 50; };
const mark = (R, g, p) => { g.st[p] ??= { n: 0, sum: 0, late: 0, miss: 0, lead: 0, hurt: 0 }; };

export default {
  min: 1, opts: { lv: [1, 2, 3] },
  start(R, g) { Object.assign(g, { lv: g.opt.lv || 2, z: -1, route: [], seed: R.int(1e6) + 1, money: 0, combo: 0, best: 0, fish: 0, n: 0, netAt: 0, pull: null, torn: null, out: {}, glue: 0, gold: 0, tip: {}, st: {}, vote: {}, cue: {}, sewAt: {}, shark: null, king: null, id: 0, won: null }); for (const p of g.ps) mark(R, g, p); const J = globalThis.__leg; if (J) { g.z = ROUTE.findIndex((r) => r.includes(J)) - 1; g.route = ROUTE.slice(0, g.z + 1).map((r) => r[0]); g.pickd = J; } /* __leg 只給測試和錄影用：直接跳到某一段 */ enter(R, g, R.now() + 400); g.netAt = g.t0; },
  late(R, g, pid) { if (!g.ps.includes(pid)) { g.ps.push(pid); g.tip = {}; } mark(R, g, pid); },
  gone(R, g) { if (g.phase === 'fork' && g.ps.every((p) => g.vote[p] != null || !R.on(p))) g.until = Math.min(g.until, R.now() + 600); if (g.pull && crew(R, g, R.now()).every((p) => g.pull.w[p])) haul(R, g, R.now()); },
  act(R, g, pid, m) {
    const now = R.now(); this.tick(R, g, now); if (R.s.phase !== 'play' || !g.ps.includes(pid)) return; const num = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0)), slot = layout(g.ps.length)[g.ps.indexOf(pid)];
    if (m.k === 'at') { g.tip[pid] = clampTip(slot, num(m.x, 0, 24), num(m.y, 0, 9)); return; }
    if (m.k === 'v' && g.phase === 'fork' && (m.v === 0 || m.v === 1)) { g.vote[pid] = m.v; if (g.ps.every((p) => g.vote[p] != null || !R.on(p))) g.until = Math.min(g.until, now + 700); return; }
    if (m.k === 'sew' && g.torn) { const n = Math.min(num(m.n, 0, 8), Math.ceil((now - (g.sewAt[pid] || now - 400)) / 70)); g.sewAt[pid] = now; g.torn.got += n; if (g.torn.got >= g.torn.need) { g.torn = null; g.netAt = now + 250; R.event({ k: 'sewn' }); } return; }
    if (m.k === 'bit' && g.shark && g.shark.id === m.id && g.shark.pid === pid) { const hit = !m.ok; g.shark = null; if (hit) { g.out[pid] = now + BITE; g.st[pid].hurt++; } R.event({ k: 'bit', pid, ok: !hit }); return; }
    if (m.k === 'cue' && g.phase === 'king' && g.king.st === 'fight' && Number.isInteger(m.i) && m.i >= g.king.i && m.i < 40) { (g.cue[pid] ??= {})[m.i] ??= m.ok ? 1 : 0; return; }
    if (m.k !== 'pull' || !['run', 'king'].includes(g.phase) || g.torn || out(g, pid, now) || (g.king && g.king.st === 'fight') || m.n !== g.n) return;
    const L = LV[g.lv], t = num(m.t, now - 1500, now + 80), [x, y] = clampTip(slot, num(m.x, 0, 24), num(m.y, 0, 9)); g.tip[pid] = [x, y]; if (t < g.netAt - 60) return;
    if (!g.pull) g.pull = { t0: t, w: {} }; if (g.pull.w[pid] || t > g.pull.t0 + L.win) return; g.pull.w = { ...g.pull.w, [pid]: [t, x, y] }; if (t < g.pull.t0) g.pull.t0 = t;
    if (crew(R, g, now).every((p) => g.pull.w[p])) haul(R, g, now);
  },
  wake(R, g) {
    let t = g.until; if (g.pull) t = Math.min(t, g.pull.t0 + LV[g.lv].win + GRACE); if (g.torn) t = Math.min(t, g.torn.t + 7000); if (g.shark) t = Math.min(t, g.shark.t0 + LUNGE + 1100);
    const S = LEGS[legOf(g)]?.shark; if (g.phase === 'run' && S && g.sharks < S.length) t = Math.min(t, g.t0 + S[g.sharks] * 1000); if (g.phase === 'king' && g.king.st === 'fight') t = Math.min(t, beatAt(g)); return t;
  },
  tick(R, g, now) {
    for (let n = 0; n < 60 && R.s.phase === 'play' && now >= this.wake(R, g); n++) {
      if (g.pull && now >= g.pull.t0 + LV[g.lv].win + GRACE) { haul(R, g, now); continue; }
      if (g.torn && now >= g.torn.t + 7000) { g.torn = null; g.netAt = now + 250; R.event({ k: 'sewn' }); continue; }
      if (g.shark && now >= g.shark.t0 + LUNGE + 1100) { g.shark = null; continue; }
      const S = LEGS[legOf(g)]?.shark; if (g.phase === 'run' && S && g.sharks < S.length && now >= g.t0 + S[g.sharks] * 1000) { g.sharks++; const c = crew(R, g, now); if (c.length) { const p = R.pick(c.filter((q) => q !== g.last).length ? c.filter((q) => q !== g.last) : c); g.last = p; g.shark = { id: ++g.id, pid: p, t0: now }; } continue; }
      if (g.phase === 'king' && g.king.st === 'fight' && now >= beatAt(g)) { beat(R, g, now); continue; }
      if (now < g.until) break;
      if (g.phase === 'run' || g.phase === 'king') leave(R, g, g.phase === 'king' ? now : g.until); else if (g.phase === 'fork') choose(R, g, g.until); else if (g.phase === 'turn') enter(R, g, g.until); else end(R, g);
    }
  },
  view(R, g) {
    const { ps, phase, z, route, t0, until, seed, lv, money, combo, n, netAt, torn, out: o, glue, gold, bait, got, shark, king, vote, pickd, won, bonus, fish } = g;
    return { ps, phase, z, leg: legOf(g), t0, until, seed, lv, money, combo, n, netAt, torn, out: o, glue, gold, bait, got, shark, king, vote: phase === 'fork' || phase === 'turn' ? vote : null, ways: phase === 'fork' || phase === 'turn' ? ROUTE[z + 1] : null, next: pickd, won, bonus: bonus || 0, fish, pull: g.pull ? { t0: g.pull.t0, w: Object.keys(g.pull.w) } : null, stars: STARS[lv] };
  },
};
