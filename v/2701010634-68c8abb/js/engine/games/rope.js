// 霓虹牽線隊：兩個人拉一條燈繩，繞過釘子拼出店家的圖樣，一層一層爬到頂樓拼 2027。
// 固定兩人一組、一場四個人：人不夠由電腦補位，人太多就輪流上場。
// 每隻史萊姆怎麼走、繩子怎麼繞，由玩家自己的手機算（rope-geo.js）。這裡只管大家要一致的事：分隊、每隊在第幾層、什麼時候結束。
import { SHOP, SYM, TWIST } from '../../rope-map.js';

export const INTRO = 7500, RIDE = 3300, HOP = 1100, LAST = 45000, CAP = [0, 540000, 600000, 720000], END = 9000, SEATS = 4;
/** 每種難度的樓層。k：1 一條繩、2 一人一色、3 線會交叉；n：疊幾種機關；s：從哪些圖案裡挑。前三層是一條繩，之後改成一人一色，再後面線會交叉 */
const A = ['bun', 'wheel'];
export const TOWER = {
  1: { mech: ['hot', 'blink', 'quake', 'mirror'], fl: [
    { m: 'guide', s: A }, { m: 'card', s: ['volt', 'tie', 'sand', 'note'] }, { m: 'card2', s: ['fish', 'house', 'gem', 'hill'] },
    { k: 2, s: ['house', 'hill', 'volt', 'note'] }, { k: 2, n: 1, s: ['gem', 'boba', 'snake', 'hill'] }, { k: 2, n: 1, s: ['heart', 'crown', 'tree', 'gem'] },
    { k: 3, s: ['tie', 'sand', 'fish'] }, { k: 3, n: 1, s: ['tie', 'sand', 'fish', 'cut'] }, { k: 2, n: 1, s: ['heart', 'crown', 'umb', 'boat', 'plane'] }] },
  2: { mech: TWIST, fl: [
    { m: 'guide', s: A }, { m: 'card', s: ['gem', 'heart', 'crown', 'boba', 'tree', 'snake'] }, { n: 1, s: ['star', 'cat', 'umb', 'boat', 'coil', 'twist', 'cut', 'plane'] },
    { k: 2, s: ['gem', 'boba', 'tree', 'plane', 'heart'] }, { k: 2, n: 1, s: ['heart', 'crown', 'snake', 'plane', 'umb'] }, { k: 2, n: 1, s: ['cat', 'boat', 'coil', 'umb', 'crown'] },
    { k: 3, s: ['tie', 'sand', 'fish', 'cut'] }, { k: 3, n: 1, s: ['cut', 'star', 'twist', 'fish'] }, { k: 3, n: 2, s: ['twist', 'magic', 'star', 'cut'] }] },
  3: { mech: TWIST, fl: [
    { m: 'card', s: ['tie', 'fish', 'gem', 'tree'] }, { n: 1, s: ['star', 'cat', 'coil', 'twist', 'cut', 'boat'] }, { n: 2, s: ['magic', 'boom', 'star', 'twist', 'coil', 'umb', 'plane'] },
    { k: 2, n: 1, s: ['heart', 'crown', 'umb', 'plane', 'boba'] }, { k: 2, n: 2, s: ['cat', 'boat', 'coil', 'snake', 'crown'] }, { k: 2, n: 2, s: ['cat', 'boat', 'coil', 'umb', 'heart'] },
    { k: 3, n: 1, s: ['cut', 'star', 'sand', 'fish'] }, { k: 3, n: 2, s: ['twist', 'star', 'cut', 'magic'] }, { k: 3, n: 2, s: ['magic', 'boom', 'twist', 'star'] }] },
};
/** 短的一場走哪幾層 */
const SHORT = { 1: [0, 2, 3, 5, 7], 2: [0, 2, 3, 5, 7], 3: [0, 1, 4, 5, 8] };
/** 這兩種不能疊在一起。普通難度再避開最難的組合 */
const clash = (a, b, l) => a === b || [a, b].sort().join() === 'mirror,spin' || (l < 3 && [a, b].includes('blink') && (a === 'dark' || b === 'dark' || a === 'spin' || b === 'spin'));

/** 一棟樓：每一層 { s 店, k 玩法, m 機關, m2 疊上來的機關, l 難度, r 左右翻轉, t 交叉時誰在上面, new 這種玩法第一次出現, no 樓層 } */
function tower(R, short, l) {
  const T = TOWER[l], plan = short ? SHORT[l].map((i) => T.fl[i]) : T.fl; let S = [], M = [];
  for (let z = 0; z < 800; z++) { // 同一場不重複同一家店；機關輪流出現，左右對稱的圖不配左右相反
    S = plan.map((p) => R.pick(p.s)); const bag = []; M = plan.map((p) => Array.from({ length: p.n || 0 }, () => { if (!bag.length) bag.push(...R.shuffle(T.mech)); return bag.pop(); }));
    if (new Set(S).size === S.length && M.every((m, i) => !(m.length > 1 && clash(...m, l)) && !(m.includes('mirror') && !plan[i].k && SYM.includes(S[i])))) break;
  }
  let no = 1; const F = plan.map((p, i) => { const n = no, k = p.k || 1, [m, m2] = M[i]; no += no === 3 ? 2 : 1; return { s: S[i], k, m: m || p.m || (k === 3 ? 'cross' : 'duo'), ...(m2 ? { m2 } : {}), l, no: n + ' 樓', r: R.int(2), ...(k === 3 ? { t: R.int(2) } : {}), ...(k > 1 && !plan.slice(0, i).some((q) => q.k === k) ? { new: 1 } : {}) }; }); // 四樓不停
  const d = new Date(R.now()), y = String(d.getFullYear() + (d.getMonth() === 11 ? 1 : 0)); for (const c of y) F.push({ s: 'd' + c, k: 2, m: 'roof', ...(l > 1 ? { m2: 'quake' } : {}), l, no: '頂樓', r: 0 });
  return F;
}
/** 這場誰上場：真人優先，玩過最少次的先上；不夠四個人就補電腦 */
function seats(R, g) {
  const bot = (p) => !!R.s.players[p]?.bot, n = (R.s.rope ??= {}), men = R.shuffle(g.ps.filter((p) => !bot(p))).sort((a, b) => (n[a] || 0) - (n[b] || 0)).slice(0, SEATS), com = R.shuffle(g.ps.filter(bot)).slice(0, SEATS - men.length);
  for (const p of men) n[p] = (n[p] || 0) + 1; while (men.length + com.length < SEATS) com.push(R.addBot({ fill: 1 })); return [...R.shuffle(men), ...com];
}

/** 兩端現在由誰控制：[0 號端, 1 號端] */
export const owners = (R, t) => { const [a, b = a] = t.m; return R.on(a) || !R.on(b) ? [a, R.on(b) || !R.on(a) ? b : a] : [b, b]; };
const mine = (g, pid) => g.T.findIndex((t) => t.m.includes(pid));
/** 名次：先看樓層，再看誰先到 */
export const order = (T) => T.map((t, i) => i).sort((a, b) => (T[a].fin ?? 9e15) - (T[b].fin ?? 9e15) || T[b].f - T[a].f || T[a].t0 - T[b].t0 || a - b);
function enter(t, now, gap) { t.ep++; t.t0 = now + gap; }
const fresh = (m) => ({ m, f: 0, ep: 0, t0: 0, ms: [], fin: null, cuts: 0, re: 0 });
function up(R, g, t, now) {
  t.ms.push(now - t.t0); t.f++; t.re = 0; for (const p of t.m) R.stat(p, 'rope'); R.event({ k: 'up', i: g.T.indexOf(t), f: t.f });
  if (t.f >= g.fl.length) { t.fin = now; if (g.T.every((x) => x.fin)) return stop(R, g, now); g.end = Math.min(g.end, now + LAST); g.rush = 1; R.event({ k: 'fin', i: g.T.indexOf(t) }); return; }
  enter(t, now, g.fl[t.f].m === 'roof' && g.fl[t.f - 1].m === 'roof' ? HOP : RIDE);
}
function stop(R, g, now) { g.phase = 'end'; g.until = now + END; g.over = now; }
function finish(R, g) {
  const o = order(g.T), n = g.fl.length, bonus = [40, 20], sc = {}; o.forEach((i, k) => { const t = g.T[i]; for (const p of t.m) sc[p] = t.f * 10 + (t.f ? bonus[k] : 0); });
  const w = g.T[o[0]], nm = (t) => t.m.map((p) => `{${p}}`).join('和'), notes = [], sec = (ms) => (ms / 1000).toFixed(1) + ' 秒';
  const S = Math.round((w.fin - g.go) / 1000); if (w.fin) notes.push(`花了${S >= 60 ? ` ${Math.floor(S / 60)} 分` : ''} ${S % 60} 秒爬到頂樓`); else notes.push(`最高爬到${g.fl[Math.min(n - 1, w.f)].no}`);
  let best = null; g.T.forEach((t) => t.ms.forEach((ms, f) => { if (f > 1 && g.fl[f].m !== 'roof' && (!best || ms < best.ms)) best = { ms, t, f }; })); if (best) notes.push(`最快過關：${nm(best.t)}，${SHOP[g.fl[best.f].s].n}只花 ${sec(best.ms)}`);
  const k = [...g.T].sort((a, b) => b.cuts - a.cuts)[0]; if (k.cuts > 1) notes.push(`最常打結：${nm(k)}，重來了 ${k.cuts} 次`);
  R.finish(sc, { extra: { title: w.fin ? `${nm(w)}點亮跨年燈！` : `${nm(w)}爬得最高！`, notes } });
}

export default {
  min: 1, seats: SEATS, opts: { len: [1, 2], lv: [1, 2, 3] },
  start(R, g) {
    const now = R.now(), all = seats(R, g); // 真人先跟真人一隊，落單的才跟電腦
    g.ps = all; g.fl = tower(R, g.opt.len === 1, g.opt.lv || 2); g.T = [all.slice(0, 2), all.slice(2)].map((m) => fresh(R.shuffle(m))); g.phase = 'team'; g.until = now + INTRO; g.end = now + CAP[g.opt.lv || 2]; g.rush = 0;
  },
  /** 中途進來的人接手一位電腦；四個都是真人就先看，下一場優先 */
  late(R, g, pid) {
    const bot = (p) => !!R.s.players[p]?.bot, t = g.phase !== 'end' && !g.ps.includes(pid) && g.T.filter((x) => !x.fin && x.m.some(bot)).sort((a, b) => a.m.filter(bot).length - b.m.filter(bot).length)[0]; if (!t) return;
    const out = t.m.find(bot); t.m[t.m.indexOf(out)] = pid; g.ps[g.ps.indexOf(out)] = pid; if (R.s.players[out]?.fill) R.drop(out); const n = (R.s.rope ??= {}); n[pid] = (n[pid] || 0) + 1; if (g.phase === 'play') { t.ep++; R.event({ k: 'cut', i: g.T.indexOf(t), w: 'in', pid }); }
  },
  act(R, g, pid, m) {
    const now = R.now(); this.tick(R, g, now); if (R.s.phase !== 'play') return; const i = mine(g, pid), t = g.T[i]; if (!t) return;
    if (g.phase === 'team') { if (m.k === 'ok') { (g.ok ??= {})[pid] = 1; if (g.ps.every((p) => g.ok[p] || !R.on(p) || R.s.players[p]?.bot)) g.until = Math.min(g.until, now + 300); } return; }
    if (g.phase !== 'play' || t.fin || m.f !== t.f || m.ep !== t.ep || now < t.t0) return;
    if (m.k === 'done' && now > t.t0 + 500) up(R, g, t, now);
    if (m.k === 'cut') { const half = g.fl[t.f].k > 1; if (!half) t.ep++; t.cuts++; t.re++; R.event({ k: 'cut', i, w: m.w === 'hot' ? 'hot' : 'me', pid, ...(half ? { half: 1 } : {}) }); } // 一人一色的樓層只重來自己那一半
  },
  wake(R, g) { return g.phase === 'play' ? g.end : g.until; },
  tick(R, g, now) {
    if (g.phase === 'team' && now >= g.until) { g.phase = 'play'; g.go = now; g.end = now + CAP[g.opt.lv || 2]; for (const t of g.T) enter(t, now, 1600); return; }
    if (g.phase === 'play' && now >= g.end) return stop(R, g, now);
    if (g.phase === 'end' && now >= g.until) finish(R, g);
  },
  view(R, g) {
    const { ps, phase, until, fl, end, rush, go, over } = g;
    // o：兩端現在由誰控制。隊友離線時，留下來的人兩端都管
    const T = g.T.map((t) => ({ ...t, o: owners(R, t) })); return { ps, phase, until, fl, T, end, rush, go: go || 0, over: over || 0 };
  },
};
