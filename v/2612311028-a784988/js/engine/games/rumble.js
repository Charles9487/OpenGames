// 史萊姆抖抖釣：影子看起來都一樣，靠手機震動的節奏猜魚多大。一場是連續的一天，不分回合。
// 開船和拉魚由每支手機自己算，引擎管大家要一致的事：魚在哪裡、誰勾到、誰先拉上來、魚王的進度、最後一竿。
// 魚的長度會傳到手機上，因為手感要馬上出來，不能等網路來回；畫面不會顯示，要靠感覺。
export const W = 18, H = 9, NEAR = 1.05, REACH = 1.9, BAIT = 3, SLOTS = 3, KING = 300, ROB = 1.2; // ROB：搶線的人拉得快一點
const BAIT_MS = 14000, STUN = 2000, LAZY = 22000, FEEL = 30000, UP = 6000;
/** 時段。cm：魚的長度範圍；swim：魚會不會游走；junk：拖鞋和電鰻的比例 */
export const DAY = [
  { n: '清晨', tip: '把船開到魚的影子上，手機震得越快，魚越大', ms: 65000, cm: [12, 60], swim: 0, junk: 0 },
  { n: '午後', tip: '魚會游走了。每下都震很久的是拖鞋，震一震會停一下的是電鰻', ms: 85000, cm: [25, 110], swim: 1, junk: 0.24 },
  { n: '雷雨', tip: '看不到魚的影子了，要邊開船邊找。打雷的時候會看到魚真正的大小', ms: 75000, cm: [30, 150], swim: 0.5, junk: 0.18 },
  { n: '深夜', tip: '魚王快出現了。震動會像心跳一樣，跳得越快代表離魚王越近', ms: 80000, cm: [20, 90], swim: 0.6, junk: 0.12 },
];
export const LAST = { n: '最後一竿', tip: '每個人只能再釣一條，選了就不能換', ms: 45000, cm: [25, 200] };
export const FISH = [[20, '小魚'], [45, '吳郭魚'], [72, '虱目魚'], [100, '鱸魚'], [135, '紅甘'], [170, '石斑魚'], [999, '旗魚']];
export const kind = (cm) => FISH.findIndex(([m]) => cm <= m);

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** 魚在某個時間的位置。m：0 原地漂、1 游來游去、3 魚王 */
export function fishAt(f, t) {
  if (f.at) return f.at; const s = t / 1000 + f.o;
  if (f.m === 3) return [W / 2 + Math.sin(s * 0.17) * 7, H / 2 + Math.sin(s * 0.27) * 3.1];
  if (f.m === 1) return [f.x + Math.sin(s * f.w) * f.r, f.y + Math.sin(s * f.w * 1.31) * f.r * 0.5];
  return [f.x + Math.sin(s * 0.55) * 0.26, f.y + Math.cos(s * 0.43) * 0.2];
}
/** 手感：[震, 停, 震, 停…]（毫秒）。網頁不能控制震動強弱，所以用「多密、多長」表示大小 */
export const feel = (cm) => { const v = clamp((cm - 10) / 190, 0, 1) ** 0.75, p = 900 * (150 / 900) ** v, on = 28 * (95 / 28) ** v; return [Math.round(on), Math.round(p - on)]; };
export function rhythm(f) {
  if (f.k === 'shoe') return [230, 850];
  if (f.k === 'eel') { const [a, b] = feel(135); return [a, b, a, b, a, b * 2 + a, a, b, a, b * 2 + a]; }
  return feel(f.cm);
}
/** 魚王的心跳：離越近越快 */
export const heart = (d) => [45, 110, 75, Math.round(clamp(110 + d * 150, 150, 1700))];
/** 拉一條魚要按住幾秒 */
export const pullSec = (cm) => 1 + cm / 25;
/** 魚王什麼時候暴衝：全場同一個拍子，大家可以一起喊「放！」 */
export const kingRun = (f, t) => f.h != null && (t - f.h) % 3300 > 2150;
export const dock = (i, n) => { const a = (i / Math.max(1, n)) * 6.283 + 0.5; return [W / 2 + Math.cos(a) * (n > 8 ? 6.5 : 4.5), H / 2 + Math.sin(a) * (n > 8 ? 3.4 : 2.6)]; };
export const total = (p) => p.net.reduce((a, b) => a + b, 0) + p.king;

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const span = (g, ms) => Math.round(ms * (g.opt.len === 1 ? 0.6 : 1));
const fresh = () => ({ bait: BAIT, bt: 0, net: [], king: 0, stun: 0, on: null, pt: 0, got: 0, rob: 0, zap: 0, best: 0 });

function place(R, g, f, t, away = null) {
  const pad = f.m === 1 ? f.r + 0.7 : 1; const others = Object.values(g.fish).filter((q) => q !== f && q.k !== 'king').map((q) => fishAt(q, t)); let best = null, score = -1;
  for (let i = 0; i < 14; i++) { const x = pad + R.rand() * (W - pad * 2), y = Math.min(pad, 2.2) + R.rand() * (H - Math.min(pad, 2.2) * 2), d = Math.min(9, ...others.map((o) => dist(o, [x, y]))) + (away ? Math.min(6, dist(away, [x, y])) : 0); if (d > score) { score = d; best = [x, y]; } if (d > (away ? 7 : 2.3)) break; }
  f.x = +best[0].toFixed(2); f.y = +best[1].toFixed(2); f.b = t; delete f.at; delete f.h;
}
function spawn(R, g, t, d) {
  const id = 'f' + ++g.seq, r = R.rand(), [lo, hi] = d.cm, big = !Object.values(g.fish).some((f) => f.k === 'fish' && f.cm > hi * 0.75);
  const k = r < d.junk * 0.5 ? 'shoe' : r < d.junk ? 'eel' : 'fish', cm = k !== 'fish' ? 0 : Math.round(big && R.rand() < 0.5 ? hi * (0.78 + R.rand() * 0.22) : lo + (hi - lo) * R.rand() ** 1.7);
  const m = R.rand() < d.swim ? 1 : 0, f = { id, k, cm, m, o: +(R.rand() * 60).toFixed(1) }; if (m) { f.r = +(0.9 + R.rand() * 1.5).toFixed(1); f.w = +(0.3 + R.rand() * 0.25).toFixed(2); }
  place(R, g, f, t); g.fish[id] = f; return f;
}
const crowd = (R, g) => Math.max(1, g.ps.filter((p) => R.on(p)).length);
const stock = (R, g) => Math.min(22, g.st === 3 ? crowd(R, g) + 5 : crowd(R, g) * 2 + 5);

function dawn(R, g, st, t) { // 換時段。沒被勾住的魚整批換掉
  g.phase = 'lake'; g.st = st; g.t0 = t; g.until = t + span(g, DAY[st].ms); g.more = 0;
  for (const f of Object.values(g.fish)) if (!f.at) delete g.fish[f.id];
  for (let i = Object.keys(g.fish).length; i < stock(R, g); i++) spawn(R, g, t + R.int(1200), DAY[st]);
  g.born = []; g.flash = []; if (st === 2) for (let a = t + 5200; a < g.until - 1500; a += 7000 + R.int(3200)) g.flash.push(a);
  if (st === 3) { g.fish.king = { id: 'king', k: 'king', cm: KING, m: 3, o: R.int(90), x: 0, y: 0, b: t + span(g, 20000) }; g.hp = 14 + 9 * crowd(R, g); g.share = {}; }
}
function drop(g, pid) { // 放掉手上的線
  const p = g.P[pid], id = p.on; p.on = null; if (!id) return null; const f = g.fish[id]; if (g.pull[id]) { delete g.pull[id][pid]; if (!Object.keys(g.pull[id]).length) { delete g.pull[id]; return f; } } return null;
}
function flee(R, g, f, t) { if (!f) return; if (f.k === 'king') { f.b = t; delete f.at; delete f.h; } else place(R, g, f, t, f.at || [f.x, f.y]); }
function gone(R, g, f, t) { delete g.fish[f.id]; delete g.pull[f.id]; if (g.phase === 'lake' && f.k !== 'king') g.born.push(t + 1200 + R.int(2600)); }
function keep(p, cm) { p.net.push(cm); p.net.sort((a, b) => b - a); p.best = Math.max(p.best, cm); return p.net.length > SLOTS ? p.net.pop() : 0; }

function land(R, g, f, pid, t) { // 拉上來了
  const p = g.P[pid], lost = Object.keys(g.pull[f.id] || {}).filter((q) => q !== pid), first = f.own; for (const q of lost) g.P[q].on = null; p.on = null; const out = keep(p, f.cm), rob = first && first !== pid ? first : null;
  p.got++; if (rob) { p.rob++; R.stat(pid, 'hands'); } gone(R, g, f, t); R.event({ k: 'catch', pid, cm: f.cm, out, rob, lost, at: f.at });
}
function crown(R, g, t, done) { // 魚王拉上來，或時間到跑掉了
  const f = g.fish.king; if (!f) return; const sum = Object.values(g.share).reduce((a, b) => a + b, 0), cut = {};
  for (const [q, s] of Object.entries(g.share)) { const cm = Math.round(done ? (KING * s) / sum : (KING * 0.4 * s) / g.hp); if (cm > 0 && g.P[q]) { cut[q] = cm; g.P[q].king += cm; } }
  for (const q of Object.keys(g.pull.king || {})) if (g.P[q]) g.P[q].on = null; delete g.pull.king; delete g.fish.king; g.kinged = done ? 1 : 0; if (done || sum) R.event({ k: done ? 'king!' : 'kingoff', cut, at: f.at });
}

function last(R, g, t) { // 最後一竿：原作的規則，一人一次
  crown(R, g, t, false); g.phase = 'last'; g.st = 4; g.t0 = t + 5000; g.until = g.t0 + span(g, LAST.ms); g.fish = {}; g.pull = {}; g.born = []; g.flash = []; g.pick = {}; g.up = [];
  for (const p of Object.values(g.P)) Object.assign(p, { on: null, stun: 0 });
  const n = Math.min(26, crowd(R, g) * 2 + 6), [lo, hi] = LAST.cm; for (let i = 0; i < n; i++) { const f = { id: 'f' + ++g.seq, k: 'fish', cm: Math.round(lo + (hi - lo) * clamp((i / (n - 1)) ** 1.35 + (R.rand() - 0.5) * 0.05, 0, 1)), m: 0, o: +(R.rand() * 60).toFixed(1) }; place(R, g, f, t); g.fish[f.id] = f; }
}
const yank = (g, t) => { g.phase = 'pull'; g.until = t + UP; g.t0 = t; };
/** 公布一個人的魚要多久（人多就快一點） */
export const step = (n) => (1700 * Math.min(12, n)) / n;
function show(g, t) { g.phase = 'show'; g.t0 = t; g.order = [...g.ps].sort((a, b) => (g.pick[a] || 0) - (g.pick[b] || 0)); g.until = t + 1500 + step(g.order.length) * g.order.length + 4200; }
const waiting = (R, g, box) => g.ps.some((p) => R.on(p) && !box(p));

function finish(R, g) {
  const s = {}, notes = [], top = (k) => Object.entries(g.P).map(([id, p]) => [id, p[k]]).sort((a, b) => b[1] - a[1])[0]; for (const p of g.ps) { g.P[p].best = Math.max(g.P[p].best, g.pick[p] || 0); s[p] = total(g.P[p]) + (g.pick[p] || 0); }
  const big = top('best'), rob = top('rob'), zap = top('zap'), w = Object.entries(s).sort((a, b) => b[1] - a[1])[0]; if (big?.[1]) notes.push(`釣到最大的魚：{${big[0]}}，${big[1]} 公分的${FISH[kind(big[1])][1]}`); if (rob?.[1]) notes.push(`搶最多別人的魚：{${rob[0]}}，搶了 ${rob[1]} 條`); if (zap?.[1]) notes.push(`最常釣錯：{${zap[0]}}，釣到拖鞋或電鰻 ${zap[1]} 次`);
  R.finish(s, { unit: '公分', extra: { notes, ...(w && w[1] ? { title: `{${w[0]}} 總共釣了 ${w[1]} 公分！` } : {}) } });
}

function next(R, g) { // 下一件要發生的事
  let b = [g.until, (t) => turn(R, g, t)]; const see = (t, f) => { if (t < b[0]) b = [t, f]; };
  if (g.phase === 'lake') {
    g.born.forEach((t, i) => see(t, (n) => { g.born.splice(i, 1); if (Object.keys(g.fish).length < stock(R, g) + 2) spawn(R, g, n, DAY[g.st]); }));
    for (const p of Object.values(g.P)) if (p.bt) see(p.bt, (t) => { p.bait++; p.bt = p.bait < BAIT ? t + BAIT_MS : 0; });
    for (const f of Object.values(g.fish)) { if (f.h && f.k !== 'king') see(f.h + LAZY, (t) => { for (const q of Object.keys(g.pull[f.id] || {})) { g.P[q].on = null; R.event({ k: 'snap', pid: q }); } delete g.pull[f.id]; flee(R, g, f, t); }); }
  }
  return b;
}
function turn(R, g, t) {
  if (g.phase === 'feel') return dawn(R, g, 0, t);
  if (g.phase === 'lake') { if (g.st < DAY.length - 1) return dawn(R, g, g.st + 1, t); if (g.pull.king && !g.more) { g.more = 1; g.until = t + 15000; return; } return last(R, g, t); } // 正在拉魚王就多給 15 秒
  if (g.phase === 'last') return yank(g, t); if (g.phase === 'pull') return show(g, t); if (g.phase === 'show') finish(R, g);
}

export default {
  min: 1, opts: { len: [1, 2] },
  start(R, g) { Object.assign(g, { phase: 'feel', st: 0, t0: R.now(), until: R.now() + FEEL, ok: {}, fish: {}, pull: {}, born: [], flash: [], share: {}, hp: 1, pick: {}, up: [], order: [], seq: 0, P: {} }); for (const p of g.ps) g.P[p] = fresh(); },
  late(R, g, pid) { if (g.ps.includes(pid)) return; g.ps.push(pid); g.P[pid] = fresh(); },
  gone(R, g, pid) {
    const t = R.now(); if (g.P[pid]?.on) flee(R, g, drop(g, pid), t); if (!g.ps.some((p) => R.on(p))) return;
    if (g.phase === 'feel' && !waiting(R, g, (p) => g.ok[p])) dawn(R, g, 0, t); else if (g.phase === 'last' && t > g.t0 && !waiting(R, g, (p) => g.pick[p])) yank(g, t); else if (g.phase === 'pull' && !waiting(R, g, (p) => g.up.includes(p) || !g.pick[p])) show(g, t);
  },
  act(R, g, pid, m) {
    const t = R.now(); this.tick(R, g, t); if (R.s.phase !== 'play' || !g.ps.includes(pid)) return; const p = g.P[pid], xy = [clamp(Number(m.x) || 0, 0, W), clamp(Number(m.y) || 0, 0, H)];
    if (g.phase === 'feel') { if (m.k === 'ok') { g.ok[pid] = 1; if (!waiting(R, g, (q) => g.ok[q])) dawn(R, g, 0, t); } return; }
    if (g.phase === 'pull') { if (m.k === 'up' && !g.up.includes(pid)) { g.up.push(pid); if (!waiting(R, g, (q) => g.up.includes(q) || !g.pick[q])) g.until = Math.min(g.until, t + 700); } return; }
    const f = typeof m.f === 'string' && Object.hasOwn(g.fish, m.f) ? g.fish[m.f] : null;
    if (g.phase === 'last') {
      if (m.k !== 'hook' || t < g.t0 || g.pick[pid]) return; if (!f) return void R.event({ k: 'late', pid }); if (dist(fishAt(f, t), xy) > 2.4) return;
      g.pick[pid] = f.cm; delete g.fish[f.id]; R.event({ k: 'pick', pid, at: fishAt(f, t).map((v) => +v.toFixed(2)) }); if (!waiting(R, g, (q) => g.pick[q])) yank(g, t + 900); return;
    }
    if (g.phase !== 'lake') return;
    if (m.k === 'hook' && f && !p.on && t >= p.stun && t >= f.b) {
      const at = fishAt(f, t), join = !!g.pull[f.id]; if (dist(at, xy) > (join || f.k === 'king' ? 3.4 : 2.4)) return; if (!join && f.k !== 'king') { if (p.bait < 1) return; p.bait--; p.bt ||= t + BAIT_MS; }
      if (f.k === 'shoe') { p.zap++; gone(R, g, f, t); return void R.event({ k: 'shoe', pid }); }
      if (f.k === 'eel') { p.zap++; p.stun = t + STUN; if (p.bait) { p.bait--; } gone(R, g, f, t); return void R.event({ k: 'zap', pid }); }
      if (!join) { f.at = at.map((v) => +v.toFixed(2)); f.h = t; f.own = pid; g.pull[f.id] = {}; } g.pull[f.id][pid] = 0; p.on = f.id; p.pt = t; R.event({ k: f.k === 'king' ? 'kinghook' : join ? 'rob' : 'hook', pid, f: f.id, own: f.own, n: Object.keys(g.pull[f.id]).length });
    }
    if (m.k === 'pull' && f && p.on === f.id && g.pull[f.id]) { // d：這段時間按住收線的秒數
      const q = g.pull[f.id], d = clamp(Number(m.d) || 0, -0.4, ((t - p.pt) / 1000) * 1.7 + 0.35); p.pt = t;
      if (f.k === 'king') { if (d <= 0) return; g.share[pid] = +((g.share[pid] || 0) + d).toFixed(2); q[pid] = +(q[pid] + d).toFixed(2); if (Object.values(g.share).reduce((a, b) => a + b, 0) >= g.hp) crown(R, g, t, true); return; }
      const k = (d / pullSec(f.cm)) * (f.own === pid ? 1 : ROB); q[pid] = +clamp(q[pid] + k, 0, 1).toFixed(3); const foes = Object.keys(q).filter((o) => o !== pid); if (k > 0) for (const o of foes) q[o] = +Math.max(0, q[o] - (k * 0.4) / foes.length).toFixed(3); // 人再多也拉得上來
      if (q[pid] >= 1) land(R, g, f, pid, t);
    }
    if (m.k === 'snap' && p.on) { const k = p.on === 'king'; if (k) { g.share[pid] = +((g.share[pid] || 0) * 0.85).toFixed(2); p.stun = t + 1500; } const left = drop(g, pid); if (left) flee(R, g, left, t); R.event({ k: 'snap', pid, king: k ? 1 : 0 }); }
  },
  wake(R, g) { return next(R, g)[0]; },
  tick(R, g, now) { for (let n = 0; n < 400 && R.s.phase === 'play'; n++) { const [t, f] = next(R, g); if (t > now) return; f(t); } },
  view(R, g) {
    const { ps, phase, st, t0, until, fish, pull, flash, P, up, order, ok, hp } = g, end = phase === 'show', sum = Object.values(g.share).reduce((a, b) => a + b, 0);
    return { ps, phase, st, t0, until, len: g.opt.len || 2, fish, pull, flash, P, ok: phase === 'feel' ? ok : null, up: phase === 'pull' ? up : null, order: end ? order : null, king: g.fish.king ? +(sum / hp).toFixed(3) : 0, pick: end ? g.pick : Object.fromEntries(Object.keys(g.pick).map((q) => [q, 1])) };
  },
};
