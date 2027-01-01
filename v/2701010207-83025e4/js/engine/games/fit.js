// 史萊姆合體機甲：兩個人各轉半塊凹凸磚，轉到同一個方向就合體。先拼出機甲的五個部位，再用「拼好就出招」對打。
// 轉動由每支手機自己算（走 fast），有沒有對上也由手機判定；兩支只要有一支看到對上就算，網路慢不吃虧。
// 引擎管：分隊、每隊現在拼哪一塊、出拳和擋拳、血量、輸贏。
import { choices, KINDS } from '../../fit-sim.js';

export const TEAM = 12000, BUILD = 150000, LAST = 25000, FACE = 5200, DUEL = 170000, HEAT = 95000, HEAT2 = 135000, END = 7000, GAP = 1700, MENU = 7000, WIND = 3000, BOSS_WIND = 6000, QUICK = 100000;
export const PARTS = ['雙腳', '身體', '左手', '右手', '頭', '裝甲'];
/** 造機甲的五塊：[玩法, 難度, 誰被蒙眼或誰挑零件（0 左 1 右）] */
export const PLAN = [['plain', 1, 0], ['plain', 2, 0], ['blind', 1, 0], ['blind', 1, 1], ['pick', 2, 1]];
export const MOVES = { jab: { n: '輕拳', dmg: 1, d: '對方扣 1 滴血' }, heavy: { n: '重拳', dmg: 2, d: '對方扣 2 滴血' }, fix: { n: '修理', dmg: 0, d: '自己補 2 滴血' } };
export const MORE = false; // 「挑零件、沒圖案、滑溜溜」先不做（Charles 2026-12-31 在企劃裡選的）。改成 true 就會出現，畫面和電腦成員都還支援
const HARD = MORE ? ['blind', 'pick', 'gray'] : ['blind'], ARMOR = MORE ? ['gray', 'slip', 'plain'] : ['plain', 'blind', 'plain'], NAMES = ['珍奶號', '雞排號', '滷味號', '蔥油餅號', '臭豆腐號', '麻辣鍋號', '鹽酥雞號', '芋圓號'];

const team = (g, pid) => g.T.find((T) => T.m.includes(pid));
const alive = (g) => g.T.filter((T) => !T.down);

/** 真人排前面，兩人一組；人數是單數時最後一隊三個人輪流 */
function split(R, g) {
  const bot = (p) => !!R.s.players[p]?.bot, L = [...R.shuffle(g.ps.filter((p) => !bot(p))), ...R.shuffle(g.ps.filter(bot))], k = Math.max(1, Math.min(4, Math.floor(L.length / 2))), out = Array.from({ length: k }, () => []);
  if (L.length <= k * 2 + 1) L.forEach((p, i) => out[Math.min(k - 1, Math.floor(i / 2))].push(p)); else L.forEach((p, i) => out[i % k].push(p));
  const nm = R.shuffle(NAMES), T = out.map((m, i) => ({ i, name: nm[i], m, n: 0, ok: 0, parts: 0, armor: 0, hp: 0, max: 0, down: false, blk: null, menu: null, next: 0, last: 0, side: 0, hard: R.shuffle(HARD) }));
  if (k === 1) T.push({ i: 1, name: '大魔王', boss: 1, m: [], n: 0, ok: 0, parts: 5, armor: 0, hp: 0, max: 0, down: false, blk: null, menu: null, next: 0, last: 0, side: 0, hard: [], atk: 0, w: 0 });
  return T;
}

function give(R, g, T, kind, lv, who, t, extra = {}) {
  const on = T.m.filter((p) => R.on(p)), m = on.length ? on : T.m, i = T.n++; let a = m[0], b = m[1] ?? null; if (m.length > 2) { a = m[i % m.length]; b = m[(i + 1) % m.length]; }
  if (!b && kind === 'blind') kind = 'gray'; if (!b) who = 0; // 只剩一個人：另一半固定不動
  if (!MORE && kind !== 'blind') kind = 'plain';
  T.blk = { n: T.n, kind, lv, seed: 1 + R.int(1e6), d: g.d, a, b, who, ans: R.int(3), t, fit: 0, easy: T.max && Math.max(...alive(g).map((q) => q.hp)) - T.hp >= 3 ? 1 : 0, ...extra };
}
const build = (R, g, T, t) => { const [k, lv, who] = g.quick ? [['plain', 1, 0], ['plain', 2, 0], ['pick', 2, T.i % 2]][T.parts] : PLAN[T.parts]; give(R, g, T, k, lv, who, t, { part: T.parts }); };

function advance(R, g, T, t) { // 合體動畫播完，換下一塊
  T.next = 0; if (g.phase === 'build') { if (T.parts < g.need) build(R, g, T, t); else if (T.armor < 3) { T.side ^= 1; give(R, g, T, ARMOR[T.armor], 2, T.side, t, { part: 5 }); } return; } // 先拼完的隊伍可以多拼裝甲
  if (T.down) { T.blk = null; if (t >= g.t0 + HEAT2) return; return give(R, g, T, 'slip', 2, 0, t, { mv: 'up' }); } // 最後衝刺不能再復活
  T.blk = null; T.menu = { until: t + MENU, k: T.hard[0], fix: T.hp < T.max };
}
function choose(R, g, T, mv, t) {
  if (!T.menu || !MOVES[mv] || (mv === 'fix' && !T.menu.fix)) return; T.menu = null; T.side ^= 1; let k = mv === 'fix' ? 'slip' : 'plain'; if (mv === 'heavy') { k = T.hard.shift(); T.hard.push(k); }
  give(R, g, T, k, mv === 'jab' ? 1 : 2, T.side, t, { mv }); // 輕拳的形狀最簡單
}

function done(R, g, T, pid, t) { // 合體！
  const b = T.blk; b.fit = t; b.by = pid; T.ok++; T.last = t; T.next = t + GAP; R.stat(pid, 'hands'); R.event({ k: 'fit', T: T.i, n: b.n });
  if (g.phase === 'build') {
    if (b.part === 5) { T.armor++; return; } T.parts++; if (T.parts < g.need) return; T.at = t; if (g.quick) return over(R, g, [T], t + 1200);
    const left = g.T.filter((q) => !q.boss && q.parts < g.need && q.m.some((p) => R.on(p))); if (!left.length) g.until = Math.min(g.until, t + GAP + 300); else if (g.until > t + LAST) { g.until = t + LAST; g.first = T.i; R.event({ k: 'first', T: T.i }); }
    return;
  }
  if (b.mv === 'up') { T.down = false; T.hp = 2; R.event({ k: 'up', T: T.i }); } else if (b.mv === 'fix') T.hp = Math.min(T.max, T.hp + 2); else punch(R, g, T, MOVES[b.mv].dmg, t, WIND);
}
function punch(R, g, T, dmg, t, wind) {
  const foes = alive(g).filter((q) => q !== T); if (!foes.length) return; const top = Math.max(...foes.map((q) => q.hp)), to = R.pick(foes.filter((q) => q.hp === top));
  g.hits = g.hits.filter((h) => !h.st || t - h.t < 4000); g.hits.push({ id: ++g.hid, from: T.i, to: to.i, dmg, t0: t, t: t + wind, st: '' });
}
function land(R, g, h, t) {
  const T = g.T[h.to], heat = (t >= g.t0 + HEAT) + (t >= g.t0 + HEAT2);
  h.st = T.last > h.t0 ? 'block' : 'hit'; if (h.st === 'block') { g.saves++; return; } if (T.down) return; // 飛過來的 3 秒內拼好一塊，就完全擋下
  h.n = h.dmg + heat; T.hp = Math.max(0, T.hp - h.n); if (T.hp) return;
  T.down = true; R.event({ k: 'down', T: T.i }); const a = alive(g); if (a.length <= 1) return over(R, g, a, t);
  T.menu = null; T.blk = null; T.next = t + 1500;
}
function over(R, g, win, t) { g.phase = 'end'; g.win = win.map((T) => T.i); g.end = t; g.until = t + END; for (const T of g.T) { T.menu = null; T.next = 0; } R.event({ k: 'over' }); }

function phase(R, g, t) {
  if (g.phase === 'team') { g.phase = 'build'; g.t0 = t; g.until = t + (g.quick ? QUICK : BUILD); for (const T of g.T) if (!T.boss) build(R, g, T, t); }
  else if (g.phase === 'build') {
    const own = g.T.filter((T) => !T.boss); if (g.quick) { const top = Math.max(...own.map((T) => T.parts)); return over(R, g, top ? own.filter((T) => T.parts === top) : [], t); }
    g.phase = 'face'; g.until = t + FACE; for (const T of g.T) { T.hp = T.max = T.boss ? 8 : 3 + T.parts + T.armor; T.blk = null; T.next = 0; }
  } else if (g.phase === 'face') { g.phase = 'duel'; g.t0 = t; g.until = t + DUEL; for (const T of g.T) if (T.boss) T.atk = t + 16000; else advance(R, g, T, t); }
  else if (g.phase === 'duel') { const a = alive(g), top = Math.max(...a.map((T) => T.hp)); over(R, g, a.filter((T) => T.hp === top), t); } else finish(R, g);
}
function finish(R, g) {
  const win = new Set(g.win), W = g.win.map((i) => g.T[i].name).join('、'), best = [...g.T].filter((T) => !T.boss).sort((a, b) => b.ok - a.ok)[0], notes = [];
  if (g.quick) { const T = g.T[g.win[0]]; if (T?.at) notes.push(`拼完三塊花了 ${Math.round((T.at - g.t0) / 1000)} 秒`); } else { notes.push(`${best.name}拼得最多，一共 ${best.ok} 塊`); if (g.saves) notes.push(`大家一共擋住 ${g.saves} 拳`); }
  for (const T of g.T) if (!T.boss) notes.push(`${T.name}：${T.m.map((p) => `{${p}}`).join('、')}`);
  const sc = {}; for (const T of g.T) for (const p of T.m) sc[p] = (win.has(T.i) ? 100 : 0) + T.ok * 10 + T.hp * 2; for (const p of g.ps) sc[p] ??= 0;
  const solo = g.T.some((T) => T.boss) || g.T.length === 1, good = win.has(0);
  if (solo) return R.finish(sc, { coop: good ? 4 : 2, extra: { good, title: g.quick ? (good ? '三塊都拼好了！' : '時間到，三塊沒拼完') : good ? '打倒大魔王！' : '大魔王贏了，再來一次！', notes } });
  R.finish(sc, { extra: { title: !W ? '時間到，沒有人拼好' : g.win.length > 1 ? `平手！${W}` : g.quick ? `${W}最先拼完三塊！` : `${W}打贏了！`, notes } });
}

function next(R, g) {
  let b = [g.until, (t) => phase(R, g, t)]; const see = (t, f) => { if (t < b[0]) b = [t, f]; };
  if (g.phase === 'build' || g.phase === 'duel') for (const T of g.T) {
    if (T.next) see(T.next, (t) => advance(R, g, T, t)); if (T.menu) see(T.menu.until, (t) => choose(R, g, T, 'jab', t));
    if (T.boss && T.atk && g.phase === 'duel') see(T.atk, (t) => { T.w++; T.atk = t + Math.max(12000, 21000 - T.w * 1500); punch(R, g, T, T.w % 3 ? 1 : 2, t, BOSS_WIND); });
  }
  if (g.phase === 'duel') for (const h of g.hits) if (!h.st) see(h.t, (t) => land(R, g, h, t));
  return b;
}

export default {
  min: 1, opts: { len: [1, 2], lv: [1, 2, 3] },
  start(R, g) { g.quick = g.opt.len === 1; g.d = g.opt.lv || 2; g.need = g.quick ? 3 : 5; g.T = split(R, g); if (g.quick) g.T = g.T.filter((T) => !T.boss); g.hits = []; g.hid = 0; g.saves = 0; g.win = []; g.first = null; g.phase = 'team'; g.t0 = R.now(); g.until = g.t0 + TEAM; },
  late(R, g, pid) { if (g.ps.includes(pid)) return; g.ps.push(pid); const T = [...g.T].filter((q) => !q.boss).sort((a, b) => a.m.length - b.m.length)[0]; T.m.push(pid); if (T.blk && !T.blk.fit && !T.blk.b && T.blk.a !== pid) T.blk.b = pid; },
  gone(R, g, pid) { // 有人離線：同隊沒上場的人頂上，沒有人就讓另一半固定不動
    const T = team(g, pid), b = T?.blk; if (!b || b.fit || (b.a !== pid && b.b !== pid)) return; const sub = T.m.find((p) => p !== b.a && p !== b.b && R.on(p)), mate = b.a === pid ? b.b : b.a; if (!sub && !(mate && R.on(mate))) return; // 整隊都離線：留著等他們回來
    if (b.a === pid) b.a = sub ?? b.b; if (b.b === pid) b.b = sub ?? null; if (b.a === b.b) b.b = null; if (!b.b) { b.who = 0; if (b.kind === 'blind') b.kind = 'plain'; } b.n = ++T.n;
  },
  act(R, g, pid, m) {
    const now = R.now(); this.tick(R, g, now); if (R.s.phase !== 'play') return; const T = team(g, pid); if (!T || !(g.phase === 'build' || g.phase === 'duel')) return; const b = T.blk;
    if (m.k === 'fit' && b && !b.fit && m.n === b.n && (b.a === pid || b.b === pid) && now > b.t + 500 && (b.kind !== 'pick' || m.c === b.ans)) done(R, g, T, pid, now);
    if (m.k === 'mv' && typeof m.v === 'string' && Object.hasOwn(MOVES, m.v)) choose(R, g, T, m.v, now);
  },
  wake(R, g) { return next(R, g)[0]; },
  tick(R, g, now) { for (let n = 0; n < 200 && R.s.phase === 'play'; n++) { const [t, f] = next(R, g); if (t > now) return; f(t); } },
  view(R, g) { const { ps, phase, quick, d, need, until, t0, end, first, hits, win } = g; return { ps, phase, quick, d, need, until, t0, end, first, hits, win, T: g.T.map(({ i, name, boss, m, ok, parts, armor, hp, max, down, blk, menu, last }) => ({ i, name, boss, m, ok, parts, armor, hp, max, down, blk, menu, last })) }; },
};
export { choices, KINDS };
