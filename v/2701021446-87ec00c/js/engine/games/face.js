// 史萊姆吊臂拼臉：兩人一隊開一台吊臂，一人管左右、一人管前後，把五官吊回臉上。底圖可以用玩家自己上傳的照片；不是人臉的照片不拆五官，切成四塊拼圖（工作和照片上的 q）。
// 吊臂怎麼動由各自的手機算（face-sim.js），按「放」的時候把位置送來，這裡算放得多準。
// 照片不能放進 g：g 會存進房主手機的儲存空間。照片只放在 PHOTO（記憶體），分段用一次性事件傳給大家，這一款結束就清掉。
import { PARTS, CUTS, CUT, EDGE, STAGE, PLAN, LEVEL, BUILT, SCENES, GRACE, shape, jig, extra, gap, angle, onBoard, off, rate } from '../../face-sim.js';

export const PICK = 90000, TEAM = 9000, CARD = 5000, SHOW = 13000, VOTE = 20000, END = 8000, PRIZE = 20, CHUNK = 12000;
const PHOTO = new Map(), OPEN = 60000; // 開著相簿選照片時，最多等這麼久
const store = (R) => { let s = PHOTO.get(R.s.code); if (!s) PHOTO.set(R.s.code, (s = { pic: {}, up: {}, q: [], at: 0 })); return s; };
const isBot = (R, p) => !!R.s.players[p]?.bot, num = (v, a, b) => (typeof v === 'number' && v >= a && v <= b ? v : null);

/** 分隊：至少兩隊，不夠的補電腦；真人先跟真人一隊，上一場同隊的盡量拆開 */
function teams(R, g) {
  const men = R.shuffle(g.ps.filter((p) => !isBot(R, p))), com = R.shuffle(g.ps.filter((p) => isBot(R, p))), n = Math.max(2, Math.ceil(g.ps.length / 2)), mates = (R.s.faceMate ??= {});
  if (men.length > 2) for (let z = 0; z < 30; z++) { const o = R.shuffle(men); if (o.every((p, i) => i % 2 || !o[i + 1] || mates[p] !== o[i + 1])) { men.splice(0, men.length, ...o); break; } }
  const all = [...men, ...com]; while (all.length < n * 2) all.push(R.addBot({ fill: 1 })); g.ps = all; const T = Array.from({ length: n }, (_, i) => all.slice(i * 2, i * 2 + 2)); for (const [a, b] of T) { mates[a] = b; mates[b] = a; } return T;
}
const mine = (g, pid) => g.T.findIndex((t) => t.m.includes(pid));
/** [管左右的人, 管前後的人]。每一張臉交換一次；隊友離線時，留下來的人兩個方向都管 */
export const owners = (R, g, t) => { const [a, b] = g.z % 2 ? [t.m[1], t.m[0]] : t.m; return R.on(a) || !R.on(b) ? [a, R.on(b) || !R.on(a) ? b : a] : [b, b]; };
export const ranking = (T) => T.map((t, i) => i).sort((a, b) => T[b].s - T[a].s || a - b);

/** 決定每一張臉用誰的照片、零件從哪裡來 */
function build(R, g) {
  const pics = R.shuffle(Object.keys(g.F)), cut = (f) => jig(g.F, f), faces = R.shuffle(BUILT.map((_, i) => 'b' + i)), scenes = R.shuffle(SCENES.map((_, i) => 's' + i)), pool = [...pics, ...(pics.length && pics.every(cut) ? scenes : faces)], all = [...pics, ...faces, ...scenes], plan = PLAN[g.opt.len || 2], n = plan.length, tilt = (a, b) => (R.rand() < 0.5 ? -1 : 1) * (a + R.int(b - a));
  return plan.map((st, z) => {
    const S = STAGE[st], last = z === n - 1, f = last && pics.length && pics.length < n ? R.pick(pics) : pool[z], q = cut(f), K = q ? CUTS : PARTS, P = shape(g.F, f), rest = all.filter((x) => x !== f && cut(x) === q), /* 臉只配臉、拼圖只配拼圖，不會在風景照上冒出眼睛 */ far = R.shuffle(rest.slice(0, Math.max(6, pics.length)));
    const part = (k, src) => { const [x, y] = P[k], [, , w, h] = shape(g.F, src)[k]; return { k, f: src, x, y, w, h }; };
    let parts = K.map((k, i) => part(k, last ? rest[i % rest.length] : f));
    if (last && q) for (const k of R.shuffle(['bow', 'crown', 'band']).slice(0, 2)) { const [x, y, w, h] = gap(k, parts.map((p) => [p.x, p.y])); parts.push({ k, f: '+', x, y, w, h }); }
    else if (last) for (const k of [R.pick(['glasses', 'stache']), R.pick(['bow', 'crown', 'band'])]) { const [x, y, w, h] = extra(k, P); parts.push({ k, f: '+', x, y, w, h }); }
    const job = { st, f, parts, dir: R.rand() < 0.5 ? -1 : 1, ...(q ? { q: 1 } : {}) };
    if (S.mode === 'line') job.parts = R.shuffle(parts).map((p) => ({ ...p, r: S.tilt ? tilt(40, 100) : 0 }));
    else { const fake = K.flatMap((k) => { const own = parts.find((p) => p.k === k).f; return far.filter((x) => x !== own).slice(0, last ? 1 : 2).map((x) => ({ k, f: x })); }), L = R.shuffle([...parts.map(({ k, f }) => ({ k, f })), ...R.shuffle(fake).slice(0, 6)]); job.belt = L.map((p) => ({ ...p, r: S.tilt ? tilt(25, 80) : tilt(0, 9) })); }
    return job;
  });
}
const sec = (g) => STAGE[g.job.st].sec * 1000 * LEVEL[g.lv].time;
function card(R, g, now) {
  g.z++; g.job = g.jobs[g.z]; g.phase = 'card'; g.ok = {}; g.t0 = now; g.until = now + (STAGE[g.job.st].peek || CARD); g.wrap = 0;
  for (const t of g.T) Object.assign(t, { put: {}, i: 0, n: t.n + 1, lk: {}, hold: null, done: 0, full: 0, at: 0, end: 0 });
}
function play(R, g, now) {
  g.phase = 'play'; g.t0 = now; g.until = STAGE[g.job.st].mode === 'belt' ? now + sec(g) : 0;
  for (const t of g.T) { t.at = now + 900; if (STAGE[g.job.st].mode === 'line') next(g, t, now); else t.end = g.until; }
}
function next(g, t, now) { const p = g.job.parts[t.i]; if (!p) { t.hold = null; t.done = now; return; } t.hold = { k: p.k, f: p.f, r: p.r }; t.at = now + 900; t.end = t.at + sec(g); }
/** 零件放下去。a 是 { 方向: [位置, 轉了幾度] } */
function drop(R, g, t, now) {
  const i = g.T.indexOf(t), h = t.hold, line = STAGE[g.job.st].mode === 'line', [X, Y] = [0, 1].map((a) => t.lk[a] || [0, 0]), deg = angle(g.job, now - g.t0, g.lv), [x, y] = onBoard(X[0], Y[0], deg), r = h.r + X[1] + Y[1], out = off(x, y), goal = g.job.parts.find((p) => p.k === h.k);
  const p = out || !goal ? 0 : rate(goal, x, y, r - deg, h.f, g.lv); if (!out && goal) { t.put[h.k] = { f: h.f, x, y, r: r - deg, p, n: t.n }; }
  R.event({ k: 'put', i, h: h.k, f: h.f, x: X[0], y: Y[0], r, p, out: out ? 1 : 0, no: goal && goal.f !== h.f ? 1 : 0 }); if (p >= 95) for (const q of t.m) R.stat(q, 'hands', 1);
  t.n++; t.lk = {}; t.hold = null; t.at = now + 700; if (line) { t.i++; next(g, t, now + 900); } else if (g.job.parts.every((q) => t.put[q.k])) t.full = 1;
}
/** 時間到還沒送來的，用最後看到的位置 */
function force(R, g, t, now) { owners(R, g, t).forEach((p, a) => { if (!t.lk[a]) { const d = R.env.spot?.(p), tilt = STAGE[g.job.st].tilt && (a === 0 || owners(R, g, t)[0] !== p); t.lk[a] = [num(d?.[1 + a], -3, 3) ?? 0, tilt ? num(d?.[5], -3600, 3600) ?? 0 : 0]; } }); drop(R, g, t, now); }
function show(R, g, now) {
  g.phase = 'show'; g.ok = {}; g.t0 = now; g.until = now + SHOW; const S = STAGE[g.job.st];
  g.T.forEach((t, i) => { const L = g.job.parts, p = Math.round(L.reduce((n, q) => n + (t.put[q.k]?.p || 0), 0) / L.length); t.st.push(p); t.s += p * (S.dbl || 1); g.art.push({ t: i, z: g.z, p, put: Object.entries(t.put).map(([k, q]) => [k, q.f, q.x, q.y, q.r]) }); });
  const best = Math.max(...g.T.map((t) => t.st.at(-1))); for (const t of g.T) if (t.st.at(-1) === best && best > 0) for (const q of t.m) R.stat(q, 'fast', 2);
}
/** 投票：每隊至少一張，優先挑最歪的，最多八張 */
function vote(R, g, now) {
  const by = [...g.art.keys()].filter((i) => g.art[i].put.length).sort((a, b) => g.art[a].p - g.art[b].p), out = []; for (const t of g.T.keys()) { const i = by.find((q) => g.art[q].t === t); if (i !== undefined && out.length < 8) out.push(i); } for (const i of by) if (out.length < 8 && !out.includes(i)) out.push(i);
  g.pool = out.sort((a, b) => a - b); g.phase = 'vote'; g.v = {}; g.t0 = now; g.until = now + (out.length > 1 ? VOTE : 0);
}
function end(R, g, now) {
  const n = {}; for (const i of Object.values(g.v)) n[i] = (n[i] || 0) + 1; const top = Math.max(0, ...Object.values(n)); g.fun = top ? Object.keys(n).map(Number).filter((i) => n[i] === top) : []; for (const t of new Set(g.fun.map((i) => g.art[i].t))) g.T[t].s += PRIZE;
  g.phase = 'end'; g.t0 = now; g.until = now + END;
}
function finish(R, g) {
  const o = ranking(g.T), nm = (t) => t.m.map((p) => `{${p}}`).join('和'), sc = {}, notes = []; for (const t of g.T) for (const p of t.m) sc[p] = t.s;
  if (g.fun.length) notes.push(`大家覺得最好笑的一張，是${nm(g.T[g.art[g.fun[0]].t])}拼的`); const a = [...g.art].sort((x, y) => y.p - x.p)[0], b = [...g.art].filter((x) => x.put.length).sort((x, y) => x.p - y.p)[0];
  if (a) notes.push(`拼得最像：${nm(g.T[a.t])}，${STAGE[g.jobs[a.z].st].n.split('：').at(-1)}那張 ${a.p} 分`); if (b && b !== a) notes.push(`拼得最不像：${nm(g.T[b.t])}，只有 ${b.p} 分`);
  R.finish(sc, { extra: { title: `${nm(g.T[o[0]])}拼得最像！`, notes } }); PHOTO.delete(R.s.code);
}
const wait = (R, g) => g.ps.filter((p) => R.on(p) && !isBot(R, p));
const allOk = (R, g) => wait(R, g).every((p) => g.ok[p]);
/** 選照片：每個人都好了就開始。開著相簿的人會暫時離線，多等他一下 */
function picked(R, g, now) { const late = g.ps.some((p) => !isBot(R, p) && !g.ok[p] && (R.on(p) || (g.busy[p] && now - g.busy[p] < OPEN))); if (!late && g.phase === 'pick') g.until = Math.min(g.until, now + 900); }

export default {
  min: 1, opts: { len: [1, 2], lv: [1, 2, 3] },
  start(R, g) { PHOTO.delete(R.s.code); const now = R.now(); g.lv = g.opt.lv || 2; g.T = teams(R, g).map((m) => ({ m, s: 0, st: [], put: {}, i: 0, n: 0, lk: {}, hold: null, done: 0, full: 0, at: 0, end: 0 })); g.F = {}; g.ok = {}; g.busy = {}; g.art = []; g.v = {}; g.fun = []; g.pool = []; g.z = -1; g.jobs = []; g.job = null; g.phase = 'pick'; g.t0 = now; g.until = now + PICK; },
  /** 中途進來的人接手一位電腦，優先救沒有真人的隊 */
  late(R, g, pid) {
    const t = !['vote', 'end'].includes(g.phase) && !g.ps.includes(pid) && g.T.filter((x) => x.m.some((p) => isBot(R, p))).sort((a, b) => a.m.filter((p) => isBot(R, p)).length - b.m.filter((p) => isBot(R, p)).length)[0]; if (!t) return;
    const out = t.m.find((p) => isBot(R, p)); t.m[t.m.indexOf(out)] = pid; g.ps[g.ps.indexOf(out)] = pid; if (R.s.players[out]?.fill) R.drop(out);
  },
  gone(R, g) { const now = R.now(); if (g.phase === 'pick') picked(R, g, now); else if (['team', 'card', 'show'].includes(g.phase) && wait(R, g).length && allOk(R, g)) g.until = Math.min(g.until, now + 300); },
  act(R, g, pid, m) {
    const now = R.now(), S = store(R), i = mine(g, pid), t = g.T[i];
    if (m.k === 'need') { if (S.pic[m.f] && Object.hasOwn(S.pic, m.f) && !S.q.some((q) => q.to === pid && q.f === m.f)) S.pic[m.f].forEach((_, c) => S.q.push({ f: m.f, c, to: pid })); return; }
    if (!t) return; const early = g.phase === 'pick' || g.phase === 'team';
    if (m.k === 'ph') { // 照片的一段。只收自己的新照片，或房主重新整理後弄丟的
      const n = m.n | 0, c = m.i | 0; if (typeof m.f !== 'string' || !/^p\d+\.[a-z0-9]{1,8}$/.test(m.f) || n < 1 || n > 12 || c < 0 || c >= n || typeof m.d !== 'string' || m.d.length > CHUNK || !/^[A-Za-z0-9+/=]*$/.test(m.d)) return;
      const lost = Object.hasOwn(g.F, m.f) && !S.pic[m.f]; if (!lost && !(early && m.f.startsWith(pid + '.'))) return; const id = lost ? m.f : pid; let u = S.up[id]; if (u?.f !== m.f || u.d.length !== n) u = S.up[id] = { f: m.f, d: Array(n).fill(null) }; u.d[c] = m.d;
      if (lost && u.d.every((x) => x !== null)) { S.pic[m.f] = u.d; delete S.up[id]; } return;
    }
    if (early) {
      if (m.k === 'busy') { g.busy[pid] = m.on ? now : 0; if (!m.on) picked(R, g, now); }
      if (m.k === 'none') { g.ok[pid] = 1; if (g.phase === 'pick') { for (const f of Object.keys(g.F)) if (g.F[f].o === pid) { delete g.F[f]; delete S.pic[f]; } picked(R, g, now); } }
      if (m.k === 'mine') {
        const u = S.up[pid], p = {}; if (!u || u.f !== m.f || u.d.some((x) => x === null)) return; if (m.q) for (const k of CUTS) { const q = m.p?.[k], v = [num(q?.[0], -EDGE - 0.01, EDGE + 0.01), num(q?.[1], -EDGE - 0.01, EDGE + 0.01)]; if (v.includes(null)) return; p[k] = [...v, CUT, CUT]; }
        else for (const k of PARTS) { const q = m.p?.[k], v = [num(q?.[0], -1, 1), num(q?.[1], -1, 1), num(q?.[2], 0.1, 1.3), num(q?.[3], 0.1, 1.3)]; if (v.includes(null)) return; p[k] = v; }
        for (const f of Object.keys(g.F)) if (g.F[f].o === pid) { delete g.F[f]; delete S.pic[f]; } S.q = S.q.filter((q) => S.pic[q.f]); g.F[m.f] = { o: pid, p, ...(m.q ? { q: 1 } : {}) }; S.pic[m.f] = u.d; delete S.up[pid]; u.d.forEach((_, c) => S.q.push({ f: m.f, c, not: pid })); if (g.phase === 'pick') { g.ok[pid] = 1; g.busy[pid] = 0; picked(R, g, now); }
      }
      if (m.k === 'redo' && g.phase === 'pick') { delete g.ok[pid]; g.until = Math.max(g.until, Math.min(g.t0 + PICK, now + 20000)); }
    }
    if (m.k === 'ok' && ['team', 'card', 'show'].includes(g.phase) && !(g.phase === 'card' && STAGE[g.job.st].peek)) { g.ok[pid] = 1; if (allOk(R, g)) g.until = Math.min(g.until, now + 300); return; }
    if (m.k === 'vote' && g.phase === 'vote' && g.pool.includes(m.i) && g.art[m.i].t !== i) { g.v[pid] = m.i; if (g.ps.every((p) => g.v[p] !== undefined || !R.on(p) || !g.pool.some((a) => g.art[a].t !== mine(g, p)))) g.until = Math.min(g.until, now + 1200); return; }
    if (g.phase !== 'play' || m.n !== t.n || t.done) return; const own = owners(R, g, t);
    if (m.k === 'lock' && t.hold && now > t.at) { const tilt = STAGE[g.job.st].tilt; for (const a of [0, 1]) if (own[a] === pid && num(m.v?.[a], -3, 3) !== null) t.lk[a] = [m.v[a], tilt && (a === 0 || own[0] !== pid) ? num(m.r, -3600, 3600) ?? 0 : 0]; if (t.lk[0] && t.lk[1]) drop(R, g, t, now); }
    if (m.k === 'free') for (const a of [0, 1]) if (own[a] === pid) delete t.lk[a];
    if (m.k === 'grab' && g.job.belt?.[m.i] && !t.hold && now > t.at - 250 && now < g.until) { const b = g.job.belt[m.i]; t.hold = { k: b.k, f: b.f, r: b.r, b: m.i }; t.lk = {}; t.at = now + 250; R.event({ k: 'grab', i, b: m.i, h: b.k }); }
  },
  wake(R, g) {
    const S = store(R), q = S.q.length ? S.at : Infinity; if (g.phase !== 'play' || g.wrap) return Math.min(g.until, q);
    return Math.min(q, STAGE[g.job.st].mode === 'belt' ? g.until + (g.T.some((t) => t.hold) ? GRACE : 0) : g.T.every((t) => t.done) ? g.t0 : Math.min(...g.T.filter((t) => !t.done).map((t) => t.end + GRACE)));
  },
  tick(R, g, now) {
    const S = store(R); while (S.q.length && now >= S.at) { const q = S.q.shift(), d = S.pic[q.f]; if (!d) continue; const e = { k: 'ph', f: q.f, i: q.c, n: d.length, d: d[q.c] }; if (q.to) { if (R.on(q.to)) R.env.send(q.to, { t: 'e', ...e }); } else R.event(e, q.not); S.at = now + 90; }
    if (g.phase === 'play' && !g.wrap) {
      const belt = STAGE[g.job.st].mode === 'belt'; for (const t of g.T) if (t.hold && !t.done && now >= (belt ? g.until : t.end) + GRACE) force(R, g, t, now);
      if (belt ? now >= g.until && g.T.every((t) => !t.hold) : g.T.every((t) => t.done)) { g.wrap = 1; g.until = now + 1500; }
      else if (belt && g.T.every((t) => t.full && !t.hold) && g.until > now + 10000) { g.until = now + 10000; for (const t of g.T) t.end = g.until; R.event({ k: 'soon' }); } return;
    }
    if (now < g.until) return;
    if (g.phase === 'pick') { g.phase = 'team'; g.ok = {}; g.t0 = now; g.until = now + TEAM; } else if (g.phase === 'team') { g.jobs = build(R, g); card(R, g, now); } else if (g.phase === 'card') play(R, g, now); else if (g.phase === 'play') show(R, g, now);
    else if (g.phase === 'show') { if (g.z + 1 < g.jobs.length) card(R, g, now); else vote(R, g, now); } else if (g.phase === 'vote') end(R, g, now); else finish(R, g);
  },
  view(R, g) {
    const { ps, phase, until, t0, lv, z, job, F, ok, pool, v, fun, art, wrap, busy } = g, S = store(R), full = ['vote', 'end'].includes(phase);
    return { ps, phase, until, t0, lv, z, of: PLAN[g.opt.len || 2].length, job, F, ok, pool, v: phase === 'end' ? v : Object.fromEntries(Object.keys(v).map((p) => [p, 1])), my: null, fun, wrap, busy, art: full ? art : phase === 'show' ? art.filter((a) => a.z === z) : [], jobs: full ? g.jobs.map(({ st, f, parts, q }) => ({ st, f, parts, q })) : null, lack: Object.keys(F).filter((f) => !S.pic[f]), T: g.T.map((t) => ({ ...t, o: owners(R, g, t) })) };
  },
};
