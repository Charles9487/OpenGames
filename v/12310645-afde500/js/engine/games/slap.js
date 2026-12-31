// 史萊姆心臟病：輪流翻牌、一起數數，數字對上就搶拍。
// 誰快誰慢用「自己手機看到牌之後多久拍下」來比，網路快慢不影響輸贏。
export const RULE = {
  pair: { n: '對子', d: '跟上一張同數字，也要拍' }, sand: { n: '三明治', d: '跟上上張同數字，也要拍' }, ten: { n: '湊十', d: '跟上一張加起來是 10，也要拍' }, joker: { n: '鬼牌', d: '混進鬼牌，看到就拍' },
  spade: { n: '黑桃禁拍', d: '黑桃就算對上也不能拍' }, back: { n: '倒著數', d: '從 K 一路數回 A' }, two: { n: '跳著數', d: '每次跳兩號：A、3、5…' }, mute: { n: '默數', d: '畫面不再顯示數到幾，自己喊' }, side: { n: '紅左黑右', d: '紅牌拍左半邊，黑牌拍右半邊' },
};
/** 動作牌。do：手機自己判定，最慢的收牌；still：誰動誰收牌；vote：大家投票抓人 */
export const ACT = {
  shake: { n: '搖珍奶', d: '狂搖手機，搖到滿！', m: 'do' }, dead: { n: '裝死', d: '手機蓋到桌上，螢幕朝下！', m: 'do' }, bug: { n: '打蚊子', d: '把蚊子全部打死！', m: 'do' }, wipe: { n: '擦窗戶', d: '手指來回擦，擦乾淨！', m: 'do' }, up: { n: '投降', d: '兩隻手一起按住兩邊！', m: 'do' }, stone: { n: '木頭人', d: '誰都不准動，也不准碰手機！', m: 'still' },
  monkey: { n: '學猴子叫', d: '邊叫邊抓癢', m: 'vote' }, year: { n: '新年快樂', d: '站起來大喊「新年快樂」', m: 'vote' }, nose: { n: '摸鼻子', d: '摸右邊那個人的鼻子', m: 'vote' }, boss: { n: '老闆！', d: '大喊「老闆，再來一碗」', m: 'vote' }, pose: { n: '最帥姿勢', d: '擺出你最帥的姿勢，停住', m: 'vote' }, laugh: { n: '反派大笑', d: '用反派的聲音笑三聲', m: 'vote' }, heart: { n: '比愛心', d: '對左邊的人比愛心，要看著對方', m: 'vote' }, duck: { n: '學鴨子', d: '蹲著走兩步，邊走邊叫', m: 'vote' }, cry: { n: '假哭', d: '哭給大家看，越慘越好', m: 'vote' }, five: { n: '擊掌', d: '跟兩個人擊掌，再坐好', m: 'vote' }, slow: { n: '慢動作', d: '用慢動作假裝中彈', m: 'vote' }, news: { n: '主播上身', d: '用播新聞的語氣介紹你旁邊的人', m: 'vote' },
};
export const NAMES = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const HAND = 9, SHOWN = 280, GAP = 620, WAIT = 2300, FAST = 120, MAXR = 130000, PT = [6, 4, 3, 2, 1, 0];
export const callAt = (rules, i) => { const k = (i * (rules.includes('two') ? 2 : 1)) % 13; return rules.includes('back') ? 13 - k : k + 1; };
/** 這張牌該不該拍 */
export function should(rules, c, p1, p2) { if (!c) return false; if (c.v === 0) return true; if (rules.includes('spade') && c.s === 0) return false; return c.v === c.call || (rules.includes('pair') && p1?.v === c.v) || (rules.includes('sand') && p2?.v === c.v) || (rules.includes('ten') && !!p1?.v && p1.v + c.v === 10); }
const DO = 9000, STILL = 4300, VOTE = 14000;
const live = (R, g) => g.ps.filter((p) => R.on(p));
const limit = (g, t) => Math.max(1150, 2300 - ((t - g.t0) / 1000) * 14);

function intro(R, g, t) {
  g.round++; const left = Object.keys(RULE).filter((k) => !g.rules.includes(k)); if (g.round === 1 || !left.length) return ready(R, g, t);
  const lo = live(R, g).sort((a, b) => g.score[a] - g.score[b]); g.who = lo[0] ?? g.ps[0]; g.offer = R.shuffle(left).slice(0, 3); g.phase = 'rule'; g.until = t + 12000;
}
function add(R, g, k, t) { g.rules.push(k); g.fresh = [k]; if (g.rounds <= 3) { const left = Object.keys(RULE).filter((x) => !g.rules.includes(x)); if (left.length) { const x = R.pick(left); g.rules.push(x); g.fresh.push(x); } } ready(R, g, t); }
function ready(R, g, t) { g.phase = 'ready'; g.until = t + (g.round === 1 ? 4500 : 6000); g.hand = Object.fromEntries(g.ps.map((p) => [p, HAND])); g.pile = 0; g.card = null; g.p1 = g.p2 = null; g.i = 0; g.sl = {}; g.bad = {}; g.sr = null; g.t0 = g.until; g.order = R.shuffle(live(R, g)); g.turn = g.order[0]; g.since = 0; g.quiet = 0; g.act = null; }
function nextUp(R, g, from) { const o = g.ps, i = o.indexOf(from); for (let k = 1; k <= o.length; k++) { const p = o[(i + k) % o.length]; if (R.on(p) && g.hand[p] > 0) return p; } return from; }
function draw(R, g, call) { // 控制機率，大約五張就有一次要拍
  const s = Math.floor(R.rand() * 4), x = R.rand(), has = (k) => g.rules.includes(k); if (has('joker') && x < 0.06) return { v: 0, s: 1 }; if (x < 0.2 && g.since > 0) return { v: call, s }; if (has('pair') && x < 0.27 && g.p1?.v) return { v: g.p1.v, s }; if (has('sand') && x < 0.34 && g.p2?.v) return { v: g.p2.v, s }; if (has('ten') && x < 0.4 && g.p1?.v && g.p1.v < 10) return { v: 10 - g.p1.v, s };
  if (x < 0.55) return { v: Math.max(1, Math.min(13, call + (R.rand() < 0.5 ? 1 : -1))), s }; return { v: 1 + Math.floor(R.rand() * 13), s };
}
function flip(R, g, t) {
  g.quiet++; const lv = g.opt.act ?? 1; if (lv && g.quiet > (lv > 1 ? 2 : 5) && R.rand() < (lv > 1 ? 0.34 : 0.17)) return action(R, g, t);
  const p = g.turn, call = callAt(g.rules, g.i++), c = draw(R, g, call); g.p2 = g.p1; g.p1 = g.card; g.card = { n: ++g.n, v: c.v, s: c.s, call, at: t + SHOWN, by: p }; g.hand[p]--; g.pile++; g.sl = {}; g.hot = should(g.rules, g.card, g.p1, g.p2); g.since = g.hot ? 0 : g.since + 1; g.turn = nextUp(R, g, p); g.end = false;
  g.until = g.card.at + (g.hot ? WAIT : g.hand[p] <= 0 ? 1300 : limit(g, t));
}
function action(R, g, t) { // 動作牌
  const p = g.turn; g.quiet = 0; if (!g.bag?.length) { const k = Object.keys(ACT), a = R.shuffle(k.filter((x) => ACT[x].m !== 'vote')), b = R.shuffle(k.filter((x) => ACT[x].m === 'vote')); g.bag = []; while (a.length || b.length) { if (a.length) g.bag.push(a.pop()); if (b.length) g.bag.push(b.pop()); } if (live(R, g).length < 3) g.bag = g.bag.filter((x) => ACT[x].m !== 'vote'); }
  const k = globalThis.__act?.shift() ?? g.bag.shift(), at = t + SHOWN; g.p2 = g.p1; g.p1 = g.card; g.card = { n: ++g.n, v: -1, s: 0, call: 0, at, by: p }; g.hand[p]--; g.pile++; g.sl = {}; g.hot = false; g.act = { k, m: ACT[k].m, at }; g.vote = {}; g.phase = 'act'; g.until = at + { do: DO, still: STILL, vote: VOTE }[ACT[k].m]; g.turn = nextUp(R, g, p);
}
function acted(R, g, t) {
  const m = g.act.m, who = live(R, g); g.act = null; if (m === 'do') return judge(R, g, t, 'do'); let lose = [], rows;
  if (m === 'still') { lose = who.filter((p) => g.sl[p] != null).sort((a, b) => g.sl[a] - g.sl[b]).slice(0, 1); rows = [...who.filter((p) => !lose.includes(p)).map((p) => [p, null]), ...lose.map((p) => [p, g.sl[p]])]; }
  else { const c = {}; for (const [a, b] of Object.entries(g.vote)) if (R.on(a)) c[b] = (c[b] || 0) + 1; const top = Math.max(0, ...Object.values(c)); lose = top ? who.filter((p) => c[p] === top) : []; rows = who.map((p) => [p, c[p] || 0]).sort((a, b) => b[1] - a[1]); for (const p of lose) R.stat(p, 'silly'); }
  const take = {}; for (let i = 0, n = g.pile; lose.length && n > 0; i++, n--) take[lose[i % lose.length]] = (take[lose[i % lose.length]] || 0) + 1; for (const [p, n] of Object.entries(take)) g.hand[p] += n; g.sr = { mode: m, rows, take, fast: null, pile: g.pile }; g.pile = 0; g.phase = 'res'; g.until = t + 3400; g.i = 0; g.since = 0; g.turn = lose.find((p) => g.hand[p] > 0) ?? nextUp(R, g, g.card.by);
}
function judge(R, g, t, mode = 'slap') { // 收齊大家的反應時間，最慢的收走整疊
  const who = live(R, g), got = who.filter((p) => g.sl[p] != null).sort((a, b) => g.sl[a] - g.sl[b]), none = who.filter((p) => g.sl[p] == null), take = {}; const lose = none.length ? none : got.slice(-1); if (who.length > 1) { let n = g.pile; for (let i = 0; n > 0; i++, n--) take[lose[i % lose.length]] = (take[lose[i % lose.length]] || 0) + 1; }
  for (const [p, n] of Object.entries(take)) g.hand[p] += n; const fast = got[0] ?? null; if (fast && who.length > 1 && !take[fast]) { g.hand[fast] = Math.max(0, g.hand[fast] - 1); R.stat(fast, 'quick'); } if (mode === 'slap' && fast && (!g.best || g.sl[fast] < g.best[1])) g.best = [fast, g.sl[fast]]; if (mode === 'slap') for (const p of got) (g.rt[p] ??= []).push(g.sl[p]);
  g.sr = { mode, rows: [...got.map((p) => [p, Math.round(g.sl[p])]), ...none.map((p) => [p, null])], take, fast, pile: g.pile }; g.pile = 0; g.phase = 'res'; g.until = t + 3000; g.i = 0; g.since = 0; g.turn = lose.find((p) => g.hand[p] > 0) ?? nextUp(R, g, g.card.by);
}
function close(R, g, t) { const o = live(R, g).sort((a, b) => g.hand[a] - g.hand[b]); g.gain = {}; o.forEach((p) => { const j = o.findIndex((q) => g.hand[q] === g.hand[p]); g.gain[p] = PT[Math.min(5, j)]; g.score[p] += g.gain[p]; }); g.phase = 'show'; g.until = t + 7000; }
function over(R, g) { const avg = Object.entries(g.rt).filter(([, a]) => a.length > 1).map(([p, a]) => [p, a.reduce((x, y) => x + y, 0) / a.length]).sort((a, b) => a[1] - b[1]), w = Object.entries(g.wrong).sort((a, b) => b[1] - a[1])[0]; const notes = []; if (g.best) notes.push(`全場最快一拍：{${g.best[0]}} ${(g.best[1] / 1000).toFixed(2)} 秒`); if (avg[0]) notes.push(`平均最快：{${avg[0][0]}} ${(avg[0][1] / 1000).toFixed(2)} 秒`); if (w) notes.push(`手最癢：{${w[0]}}，拍錯 ${w[1]} 次`); R.finish(g.score, { extra: { notes } }); }
function phase(R, g, t) {
  if (g.phase === 'rule') return add(R, g, g.offer[0], t); if (g.phase === 'ready') { g.phase = 'play'; g.until = t + 2600; return; } if (g.phase === 'show') return g.round >= g.rounds ? over(R, g) : intro(R, g, t);
  const out = () => g.ps.some((p) => R.on(p) && g.hand[p] <= 0) || t - g.t0 > MAXR; if (g.phase === 'res') { if (out()) return close(R, g, t); g.phase = 'play'; g.sr = null; g.card = g.p1 = g.p2 = null; g.until = t + 2600; return; } if (g.phase === 'act') return acted(R, g, t); if (g.hot) { g.hot = false; return judge(R, g, t); } if (g.card && out()) return close(R, g, t); flip(R, g, t);
}
export default {
  min: 2, opts: { len: [3, 5, 7], act: [0, 1, 2] },
  start(R, g) { g.rounds = g.opt.len || 5; g.round = 0; g.rules = []; g.fresh = []; g.n = 0; g.score = {}; g.rt = {}; g.wrong = {}; g.best = null; for (const p of g.ps) g.score[p] = 0; intro(R, g, R.now()); },
  late(R, g, pid) { if (g.ps.includes(pid)) return; g.ps.push(pid); g.score[pid] = 0; g.hand[pid] = HAND; },
  gone(R, g, pid) { const t = R.now(); if (g.phase === 'rule' && g.who === pid) g.until = t; if (g.turn === pid) g.turn = nextUp(R, g, pid); this.ready(R, g, t); },
  ready(R, g, now) { if (g.phase === 'play' && g.hot && live(R, g).every((p) => g.sl[p] != null)) g.until = Math.min(g.until, now + 150); if (g.phase === 'act' && ((g.act.m === 'do' && live(R, g).every((p) => g.sl[p] != null)) || (g.act.m === 'vote' && live(R, g).every((p) => g.vote[p])))) g.until = Math.min(g.until, now + 250); },
  act(R, g, pid, m) {
    const now = R.now(); this.tick(R, g, now); if (R.s.phase !== 'play' || !g.ps.includes(pid)) return;
    if (m.k === 'rule' && g.phase === 'rule' && pid === g.who && g.offer.includes(m.r)) return add(R, g, m.r, now);
    if (m.k === 'flip' && g.phase === 'play' && pid === g.turn && !g.hot && (!g.card || (now >= g.card.at + GAP && g.ps.every((p) => g.hand[p] > 0)))) return flip(R, g, now);
    if (g.phase === 'act' && m.n === g.card.n) { if (m.k === 'done' && g.act.m !== 'vote' && g.sl[pid] == null) { g.sl[pid] = Math.max(1, Math.min(DO, Number(m.ms) || DO)); this.ready(R, g, now); } if (m.k === 'v' && g.act.m === 'vote' && now > g.act.at + 1500 && m.to !== pid && g.ps.includes(m.to)) { g.vote[pid] = m.to; this.ready(R, g, now); } return; }
    if (m.k === 'slap' && g.phase === 'play' && g.card) {
      let ms = Number(m.ms) || 0, n = m.n; if (ms < FAST) n--; const wrongSide = g.rules.includes('side') && g.card.v && m.side !== (g.card.s === 1 || g.card.s === 2 ? 0 : 1);
      if (n === g.card.n && g.hot && !wrongSide) { if (g.sl[pid] == null) { g.sl[pid] = Math.max(FAST, Math.min(WAIT + 500, ms)); this.ready(R, g, now); } return; }
      if (n < g.card.n - 1 || (g.bad[pid] || 0) >= g.card.n) return; g.bad[pid] = g.card.n; g.pile = Math.max(0, g.pile - 2); g.hand[pid] += 2; g.wrong[pid] = (g.wrong[pid] || 0) + 1; R.event({ k: 'oops', pid, side: n === g.card.n && g.hot && wrongSide });
    }
  },
  wake(R, g) { return g.until; }, tick(R, g, now) { for (let n = 0; n < 30 && R.s.phase === 'play' && now >= g.until; n++) phase(R, g, g.until); },
  view(R, g) { const { ps, phase, round, rounds, rules, fresh, until, t0, turn, card, p1, p2, pile, hand, score, who, offer, sr, gain, i } = g; return { ps, phase, round, rounds, rules, fresh, until, t0: t0 || 0, turn: turn || null, card: card ? { n: card.n, v: card.v, s: card.s, at: card.at, by: card.by } : null, prev: [p1, p2].map((c) => (c ? [c.v, c.s] : null)), pile: pile || 0, hand: hand || {}, score, who: phase === 'rule' ? who : null, offer: phase === 'rule' ? offer : null, sr: phase === 'res' ? sr : null, act: phase === 'act' ? g.act : null, voted: phase === 'act' ? Object.keys(g.vote) : [], done: phase === 'act' && g.act.m === 'do' ? Object.keys(g.sl) : [], gain: phase === 'show' ? gain : null, i: i || 0, call: card ? card.call : 0, out: Object.keys(g.sl || {}).length }; },
};
