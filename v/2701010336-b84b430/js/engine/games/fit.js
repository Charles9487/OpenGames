// 史萊姆疊高塔：兩個人各轉半塊方塊，對準後兩個人同時按「合體」，越同步黏得越牢，差太多會彈開；合好的方塊吊在吊車上晃，點一下放下去。放得準塔就直，放歪了塔會晃，歪太多就倒。
// 中間有大風、夜鷺、隕石，最後再吹一陣大風，還站著的樓層才算。
// 轉動由每支手機自己算（走 fast），有沒有對上也由手機判定；兩支只要有一支看到對上就算，網路慢不吃虧。放下去的時間用玩家畫面上看到的那一刻，合體用手指按下去的那一刻（手機跟房主對過時間），都不看訊息什麼時候送到。
import { KINDS, crane, lean, settle, period, span, sync } from '../../fit-sim.js';

export const TEAM = 12000, QUICK = 120000, END = 11000, HANG = 1500, WAIT = 12000, DROP = 1500, LATE = 900, AGAIN = 800, JOIN = 15000, QUICK_N = 3, GOAL = 12;
/** 一場的順序：[做什麼, 多久]。突發狀況的長度看 EV */
export const PLAN = [['build', 70000], ['wind'], ['build', 55000], ['bird'], ['build', 55000], ['rock'], ['build', 40000], ['storm']];
/** 突發狀況：名稱、要做什麼、先給幾毫秒看說明 */
export const EV = {
  wind: { n: '起風了！', how: '塔往哪邊歪，就按住哪一邊扶好', in: 3600 },
  bird: { n: '夜鷺來了！', how: '一直點把牠趕走，不然牠會搬走一塊', in: 3600, len: 7500, need: 24 },
  rock: { n: '隕石來了！', how: '看到石頭就點，別讓它撞到塔', in: 3600 },
  storm: { n: '最後一陣大風！', how: '撐住！掉下來的方塊就不算了', in: 3800 },
};
/** 疊到第幾層會換到哪裡 */
export const ZONE = [[4, '跟大樓一樣高了'], [8, '疊到雲上面了'], [13, '疊到太空了']];
const NAMES = ['珍奶隊', '雞排隊', '滷味隊', '蔥油餅隊', '臭豆腐隊', '麻辣鍋隊', '鹽酥雞隊', '芋圓隊'], BLOW = { wind: [1100, 1700, 0.035], storm: [900, 1700, 0.065] };

const team = (g, pid) => g.T.find((T) => T.m.includes(pid)), xs = (T) => T.tw.map((q) => q[0]), gs = (T) => T.tw.map((q) => q[5]), bend = (T, push = 0) => lean(xs(T), push, gs(T)), r3 = (v) => Math.round(v * 1000) / 1000;

/** 真人排前面，兩人一組；人數是單數時最後一隊三個人輪流 */
function split(R, g) {
  const bot = (p) => !!R.s.players[p]?.bot, L = [...R.shuffle(g.ps.filter((p) => !bot(p))), ...R.shuffle(g.ps.filter(bot))], k = Math.max(1, Math.min(4, Math.floor(L.length / 2))), out = Array.from({ length: k }, () => []);
  if (L.length <= k * 2 + 1) L.forEach((p, i) => out[Math.min(k - 1, Math.floor(i / 2))].push(p)); else L.forEach((p, i) => out[i % k].push(p));
  const nm = R.shuffle(NAMES); return out.map((m, i) => ({ i, name: nm[i], m, n: 0, ok: 0, good: 0, sync: 0, lost: 0, best: 0, tw: [], blk: null, hang: null, next: 0, side: i % 2, ev: null }));
}

/** 下一塊：前三層形狀簡單，第四層開始難一點，第六層以後每三塊有一塊要一個人蒙眼 */
function give(R, g, T, t) {
  T.next = 0; T.hang = null; const f = T.tw.length, on = T.m.filter((p) => R.on(p)), m = on.length ? on : T.m, i = T.n++; let a = m[0], b = m[1] ?? null; if (m.length > 2) { a = m[i % m.length]; b = m[(i + 1) % m.length]; }
  const blind = !!b && !g.quick && f >= 5 && T.n % 3 === 0; if (blind) T.side ^= 1; const lead = Math.max(...g.T.map((q) => q.tw.length)) - f;
  T.blk = { n: T.n, kind: blind ? 'blind' : 'plain', lv: blind || f < (g.quick ? 2 : 3) ? 1 : 2, seed: 1 + R.int(1e6), d: g.d, a, b, who: blind ? T.side : 0, t, on: 0, i: 0, tap: {}, due: 0, end: 0, cnt: 0, glue: 0, gap: 0, fit: 0, easy: lead >= 3 ? 1 : 0 };
}
/** 對準了：等兩個人一起按。只有一個人能按的時候直接合起來 */
function meet(R, g, T, pid, t) { const b = T.blk; b.by = pid; if (!b.b || !R.on(b.a) || !R.on(b.b)) return done(R, g, T, pid, t); b.on = t; b.end = t + JOIN; R.event({ k: 'meet', T: T.i, n: b.n }); }
function press(R, g, T, pid, at, t) { // at 是手指按下去的時間
  const b = T.blk; b.tap[pid] = at; const o = b.a === pid ? b.b : b.a, p = b.tap[o]; if (p == null) { b.due = Math.max(at + span(b) + LATE, t + 300); return; } // 隊友的訊息可能還在路上，多等一下
  const d = Math.round(Math.abs(at - p)), q = sync(b, d); if (q === 'miss') return bounce(R, T, d, at < p ? pid : o, t); b.gap = d; if (q === 'great') { b.glue = 1; T.sync++; } done(R, g, T, pid, t);
}
function bounce(R, T, d, pid, t) { const b = T.blk; b.i++; b.tap = {}; b.due = 0; b.cnt = 0; b.on = t + AGAIN; R.event({ k: 'bounce', T: T.i, n: b.n, d, pid }); }
function done(R, g, T, pid, t) { // 拼好了，吊起來
  const b = T.blk, f = T.tw.length, bot = (p) => !!R.s.players[p]?.bot; b.fit = t; b.by = pid; T.ok++; R.stat(pid, 'hands');
  let who = b.b && T.ok % 2 ? b.b : b.a; const mate = who === b.a ? b.b : b.a; if (mate && ((bot(who) && !bot(mate)) || !R.on(who))) who = mate; // 兩個人輪流放，有真人就讓真人放
  T.hang = { n: b.n, pid: who, t0: t + HANG, p: period(f), s: R.rand() < 0.5 ? -1 : 1, until: t + HANG + WAIT }; R.event({ k: 'fit', T: T.i, n: b.n, d: b.gap, glue: b.glue });
}
/** 從第 k 塊開始往上全部掉下來 */
function fall(R, T, k, s, why) { const B = T.tw.splice(k); T.lost += B.length; R.event({ k: 'fall', T: T.i, at: k, s, B, why }); }
function check(R, T, push, why) { const L = bend(T, push); if (L.k >= 0) fall(R, T, L.k, L.s, why); return L.k >= 0; }
function drop(R, g, T, at, t) { // 放下去
  const b = T.blk, h = T.hang, raw = crane(h, at), [x, q] = settle(xs(T), raw, b), f = T.tw.length; T.hang = null; T.next = t + DROP;
  if (q === 'miss') T.lost++; else { T.tw.push([r3(x), b.seed, b.lv, b.a, b.b, b.glue]); if (q === 'perfect') { T.good++; for (const c of T.tw) c[0] = r3(c[0] * 0.82); } } // 放得完美，整座塔會跟著扶正一點
  T.blk = null; R.event({ k: 'land', T: T.i, n: b.n, pid: h.pid, x: r3(raw), f, q, b: [r3(x), b.seed, b.lv, b.a, b.b, b.glue] }); if (q === 'ok') check(R, T, 0, 'drop');
  const now = T.tw.length; if (now > T.best) { T.best = now; const z = ZONE.find((w) => w[0] === now); if (z && !g.quick) R.event({ k: 'zone', T: T.i, z: ZONE.indexOf(z), first: g.T.every((o) => o === T || o.best < now) }); }
  if (g.quick && now >= QUICK_N) { T.at = t; over(R, g, t + 1200); }
}

// ---------- 突發狀況 ----------
function start(R, g, k, t) {
  const e = (g.ev = { k, t0: t, go: t + EV[k].in, list: [], i: 0 });
  if (k === 'wind' || k === 'storm') { const [warn, blow, str] = BLOW[k], n = k === 'wind' ? 4 : 6; let s = R.rand() < 0.5 ? -1 : 1, at = e.go; for (let i = 0; i < n; i++) { if (i && R.rand() < (i === 1 ? 1 : 0.65)) s = -s; e.list.push({ w: at, t: at + warn, e: at + warn + blow, s, str: str * (1 + i * 0.08) }); at += warn + blow + 150; } g.until = at + 1300; }
  if (k === 'rock') { let at = e.go; for (let i = 0; i < 8; i++) { const s = R.rand() < 0.5 ? -1 : 1; e.list.push({ t: at, e: at + 2700 - i * 90, s, a: r3(0.15 + R.rand() * 0.75), y: r3(R.rand()) }); at += i < 3 ? 1500 : 1000; } g.until = e.list.at(-1).e + 1600; }
  if (k === 'bird') { e.end = e.go + EV.bird.len; g.until = e.end + 1700; }
  for (const T of g.T) { const n = Math.max(1, T.m.filter((p) => R.on(p)).length); T.ev = k === 'bird' ? { hp: EV.bird.need * n, max: EV.bird.need * n, out: 0 } : k === 'rock' ? { hit: {} } : { hold: Object.fromEntries(T.m.map((p) => [p, [0, t, 0]])), got: [] }; if (k === 'bird' && !T.tw.length) T.ev.out = e.go; }
  R.event({ k: 'ev', v: k });
}
/** 結算一個人從上次到現在，有多久按在對的那一邊 */
function held(g, h, t) { const w = g.ev.list[g.ev.i]; if (w && h[0] === w.s) h[2] += Math.max(0, Math.min(t, w.e) - Math.max(h[1], w.t)); h[1] = t; }
function gust(R, g, t) { // 一陣風吹完：扶住的時間越長，推得越輕
  const w = g.ev.list[g.ev.i]; for (const T of g.T) { const L = T.m.filter((p) => R.on(p)); let sum = 0; for (const p of T.m) { const h = (T.ev.hold[p] ??= [0, t, 0]); held(g, h, t); if (L.includes(p)) sum += Math.min(1, h[2] / ((w.e - w.t) * 0.72)); h[2] = 0; } const k = L.length ? sum / L.length : 0, push = w.s * w.str * (1 - k); T.ev.got.push(r3(k));
    if (k < 0.97 && T.tw.length > 1 && !check(R, T, push, 'wind')) { const n = T.tw.length, c = Math.max(1, n - 1 - R.int(Math.min(4, n - 1))); for (let i = c; i < n; i++) T.tw[i][0] = r3(T.tw[i][0] + push * 2.4); check(R, T, 0, 'wind'); } } // 沒扶好：上面那幾塊被吹歪
  g.ev.i++;
}
function rock(R, g, t) { const i = g.ev.i++, w = g.ev.list[i]; for (const T of g.T) if (!T.ev.hit[i] && T.tw.length) { const n = T.tw.length, c = Math.max(0, n - 1 - Math.floor(w.y * 2)); R.event({ k: 'bump', T: T.i, i }); if (n > 1) { for (let j = Math.max(1, c); j < n; j++) T.tw[j][0] = r3(T.tw[j][0] - w.s * 0.16); check(R, T, 0, 'rock'); } } }
function bird(R, g, t) { g.ev.end = 0; for (const T of g.T) if (!T.ev.out) { T.ev.out = -t; if (T.tw.length) { const b = T.tw.pop(); T.lost++; R.event({ k: 'steal', T: T.i, b }); } } g.until = t + 1900; }

// ---------- 階段 ----------
const LEN = { wind: 16700, bird: 12800, rock: 15800, storm: 21600 }; // 突發狀況大約多久，算剩下的時間用
function enter(R, g, t) {
  g.fin = t + g.plan.slice(g.st).reduce((a, [k, l]) => a + (l || LEN[k]), 0);
  const [k, len] = g.plan[g.st]; if (k !== 'build') { g.phase = 'ev'; for (const T of g.T) T.hold = t; return start(R, g, k, t); }
  g.phase = 'build'; g.ev = null; g.until = t + len; for (const T of g.T) { const d = T.hold ? t - T.hold : 0; T.hold = 0; T.ev = null; if (T.next) T.next += d; if (T.blk) { const b = T.blk; b.t += d; if (b.on && !b.fit) { b.on = t + 600; b.end += d; b.tap = {}; b.due = 0; b.cnt = 0; b.i++; } } if (T.hang) { T.hang.t0 += d; T.hang.until += d; } if (!T.blk && !T.next) give(R, g, T, t); } // 突發狀況時停住，過完接著拼
}
function phase(R, g, t) {
  if (g.phase === 'team') { g.t0 = t; g.phase = 'build'; g.st = 0; return enter(R, g, t); }
  if (g.phase === 'end') return finish(R, g);
  if (g.phase === 'build' && g.st >= g.plan.length - 2) for (const T of g.T) { if (T.hang && t >= T.hang.t0) drop(R, g, T, t, t); if (g.phase === 'end') return; T.blk = null; T.hang = null; T.next = 0; } // 時間到，還吊著的直接放下去
  if (++g.st >= g.plan.length) return over(R, g, t); enter(R, g, t);
}
/** 名次：先比幾層，一樣高就比誰的塔比較直 */
function over(R, g, t) {
  const rank = [...g.T].sort((a, b) => b.tw.length - a.tw.length || bend(a).r - bend(b).r), top = rank[0]; g.win = !top.tw.length ? [] : rank.filter((T) => T === top || (T.tw.length === top.tw.length && Math.abs(bend(T).r - bend(top).r) < 0.01)).map((T) => T.i);
  g.tie = g.win.length === 1 && rank.length > 1 && rank[1].tw.length === top.tw.length; if (g.T.length === 1) g.win = top.tw.length >= g.goal ? [0] : []; g.phase = 'end'; g.end = Math.max(t, R.now()); g.until = g.end + (g.quick ? 6500 : END); g.ev = null; for (const T of g.T) { T.blk = null; T.hang = null; T.next = 0; T.ev = null; } R.event({ k: 'over' });
}
function finish(R, g) {
  const win = new Set(g.win), W = g.win.map((i) => g.T[i].name).join('、'), f = Math.max(...g.T.map((T) => T.tw.length)), notes = [], top = (k) => [...g.T].sort((a, b) => b[k] - a[k])[0], solo = g.T.length === 1;
  if (g.quick) { const T = g.T[g.win[0]]; if (T?.at) notes.push(`疊完三層花了 ${Math.round((T.at - g.t0) / 1000)} 秒`); } else { if (g.tie) notes.push('兩隊一樣高，塔比較直的那隊贏'); if (top('sync').sync) notes.push(`${top('sync').name}最有默契，超同步 ${top('sync').sync} 次`); if (top('good').good) notes.push(`${top('good').name}放得最準，完美 ${top('good').good} 次`); if (top('lost').lost) notes.push(`${top('lost').name}掉最多塊，一共掉了 ${top('lost').lost} 塊`); }
  notes.unshift(...g.T.map((T) => `${T.name} ${T.tw.length} 層：${T.m.map((p) => `{${p}}`).join('、')}`)); notes.length = Math.min(notes.length, Math.max(3, g.T.length)); // 手機橫放最多放得下三行
  const sc = {}; for (const T of g.T) for (const p of T.m) sc[p] = (win.has(T.i) ? 100 : 0) + T.tw.length * 10; for (const p of g.ps) sc[p] ??= 0;
  if (solo) { const good = win.has(0); return R.finish(sc, { coop: good ? 4 : 2, extra: { good, title: g.quick ? (good ? '三層都疊好了！' : '時間到，還沒疊到三層') : good ? `疊到 ${f} 層，達成目標！` : `疊了 ${f} 層，目標是 ${g.goal} 層`, notes } }); }
  R.finish(sc, { extra: { title: !W ? '時間到，沒有人疊起來' : g.win.length > 1 ? `平手！${W}都是 ${f} 層` : g.quick ? `${W}最先疊到三層！` : `${W}疊得最高，${f} 層！`, notes } });
}

function next(R, g) {
  let b = [g.until, (t) => phase(R, g, t)]; const see = (t, f) => { if (t < b[0]) b = [t, f]; };
  if (g.phase === 'build') for (const T of g.T) { const b = T.blk; if (b?.on && !b.fit) { if (b.due) see(b.due, (t) => bounce(R, T, -1, b.tap[b.a] == null ? b.b : b.a, t)); see(b.end, (t) => done(R, g, T, b.a, t)); } if (T.next) see(T.next, (t) => give(R, g, T, t)); if (T.hang) see(T.hang.until, (t) => { const h = T.hang, x = T.tw.at(-1)?.[0] ?? 0; let at = t; for (let q = t; q > t - h.p; q -= 30) if (Math.abs(crane(h, q) - x) < 0.3) { at = q; break; } drop(R, g, T, at, t); }); } // 太久沒放：自己掉下去，大致對準
  if (g.phase === 'ev') { const e = g.ev, w = e.list[e.i]; if (w) see(w.e, (t) => (e.k === 'rock' ? rock : gust)(R, g, t)); if (e.end) see(e.end, (t) => bird(R, g, t)); }
  return b;
}

export default {
  min: 1, opts: { len: [1, 2], lv: [1, 2, 3] },
  start(R, g) { g.quick = g.opt.len === 1; g.d = g.opt.lv || 2; g.goal = g.quick ? QUICK_N : GOAL; g.plan = g.quick ? [['build', QUICK]] : PLAN; g.st = 0; g.T = split(R, g); g.ev = null; g.win = []; g.phase = 'team'; g.t0 = R.now(); g.until = g.t0 + TEAM; g.fin = 0; },
  late(R, g, pid) { if (g.ps.includes(pid)) return; g.ps.push(pid); const T = [...g.T].sort((a, b) => a.m.length - b.m.length)[0]; T.m.push(pid); if (T.blk && !T.blk.fit && !T.blk.b && T.blk.a !== pid) T.blk.b = pid; },
  gone(R, g, pid) { // 有人離線：同隊沒上場的人頂上，沒有人就讓另一半固定不動
    const T = team(g, pid), b = T?.blk; if (T?.hang?.pid === pid) { const o = T.m.find((p) => p !== pid && R.on(p)); if (o) T.hang.pid = o; }
    if (!b || b.fit || (b.a !== pid && b.b !== pid)) return; if (b.on) return done(R, g, T, b.a === pid ? b.b : b.a, R.now()); const sub = T.m.find((p) => p !== b.a && p !== b.b && R.on(p)), mate = b.a === pid ? b.b : b.a; if (!sub && !(mate && R.on(mate))) return; // 整隊都離線：留著等他們回來
    if (b.a === pid) b.a = sub ?? b.b; if (b.b === pid) b.b = sub ?? null; if (b.a === b.b) b.b = null; if (!b.b) { b.who = 0; if (b.kind === 'blind') b.kind = 'plain'; } b.n = ++T.n;
  },
  act(R, g, pid, m) {
    const now = R.now(); this.tick(R, g, now); if (R.s.phase !== 'play') return; const T = team(g, pid); if (!T) return; const b = T.blk, h = T.hang;
    if (g.phase === 'build') {
      const in2 = b && !b.fit && m.n === b.n && (b.a === pid || b.b === pid); if (m.k === 'fit' && in2 && !b.on && now > b.t + 500) meet(R, g, T, pid, now);
      if (m.k === 'press' && in2 && b.on && m.i === b.i && b.tap[pid] == null && Number.isFinite(m.t)) { const at = Math.round(Math.max(now - 1500, Math.min(now + 80, m.t))); if (at >= b.on) press(R, g, T, pid, at, now); }
      if (m.k === 'count' && in2 && b.on && !b.cnt && R.s.players[pid]?.bot) b.cnt = Math.min(now + 4000, +m.t || 0); // 電腦隊友數三二一
      if (m.k === 'drop' && h && h.pid === pid && m.n === h.n && Number.isFinite(m.t)) { const at = Math.max(now - 1500, Math.min(now + 80, m.t)); if (at >= h.t0 + 200) drop(R, g, T, at, now); }
    } else if (g.phase === 'ev') {
      const e = g.ev, v = T.ev; if (m.k === 'hold' && v.hold && [-1, 0, 1].includes(m.v)) { const q = (v.hold[pid] ??= [0, now, 0]); held(g, q, now); q[0] = m.v; }
      if (m.k === 'tap' && e.k === 'bird' && !v.out && now >= e.go && Number.isFinite(m.v)) { const q = (v.at ??= {}), room = Math.floor((now - (q[pid] ?? e.go - 250)) / 70); const c = Math.max(0, Math.min(8, room, Math.floor(m.v))); if (!c) return; q[pid] = now; v.hp = Math.max(0, v.hp - c); if (!v.hp) { v.out = now; R.event({ k: 'shoo', T: T.i }); if (g.T.every((o) => o.ev.out)) { e.end = 0; g.until = now + 1900; } } } // 一秒最多算 14 下
      if (m.k === 'rock' && e.k === 'rock' && Number.isInteger(m.i) && e.list[m.i] && m.i >= e.i && !v.hit[m.i] && now >= e.list[m.i].t) { v.hit[m.i] = pid; R.event({ k: 'pow', T: T.i, i: m.i, pid }); }
    }
  },
  wake(R, g) { return next(R, g)[0]; },
  tick(R, g, now) { for (let n = 0; n < 200 && R.s.phase === 'play'; n++) { const [t, f] = next(R, g); if (t > now) return; f(t); } },
  view(R, g) { const { ps, phase, quick, d, goal, st, until, t0, end, fin, ev, win, tie } = g; return { ps, phase, quick, d, goal, st, until, t0, end, fin, ev, win, tie, T: g.T.map(({ i, name, m, ok, tw, blk, hang, ev: e }) => ({ i, name, m, ok, tw, blk, hang, ev: e })) }; },
};
export { KINDS };
