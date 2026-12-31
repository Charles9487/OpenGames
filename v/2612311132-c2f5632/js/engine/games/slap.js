// 史萊姆心臟病：輪流翻牌、一起數數，數字對上就搶拍。
// 誰快誰慢用「自己手機看到牌之後多久拍下」來比，網路快慢不影響輸贏。
export const RULE = {
  pair: { n: '跟上一張一樣', d: '跟上一張數字一樣，也要拍' }, sand: { n: '跟上上張一樣', d: '跟上上張數字一樣，也要拍' }, ten: { n: '加起來是 10', d: '跟上一張加起來是 10，也要拍' }, joker: { n: '看到鬼牌', d: '牌裡混了鬼牌，看到就拍' },
  spade: { n: '黑桃不能拍', d: '翻到黑桃，就算數字對了也不能拍' }, back: { n: '倒著數', d: '從 K 往回數到 A' }, two: { n: '跳著數', d: '每次跳一個數字：A、3、5…' }, mute: { n: '不顯示數到幾', d: '畫面不再顯示數到幾，要自己記' }, side: { n: '紅拍左、黑拍右', d: '紅色的牌拍左半邊，黑色的牌拍右半邊' },
};
/** 道具卡，每一局發兩張，沒用完的留到下一局，只有自己看得到。at：翻牌時夾帶（flip）或收牌時救自己（take）；aim：要點一個人 */
export const TRICK = {
  more: { n: '多加 4 張', d: '偷偷加的，收牌的人要多拿 4 張', at: 'flip' }, swap: { n: '最快的收牌', d: '下一次改成拍最快的人收牌', at: 'flip' }, duel: { n: '兩人對決', d: '選一個人，下一次只有你們兩個拍', at: 'flip', aim: 1 },
  blame: { n: '分給別人', d: '你要收牌時，選一個人分他一半', at: 'take', aim: 1 }, shell: { n: '只收一半', d: '你要收牌時，只收一半', at: 'take' },
};
/** 動作牌。do：手機自己判定，最慢的收牌；still：誰動誰收牌；vote：大家投票抓人
 *  lead：翻牌的人現場出題時看到的話；safe：出題的人不能被點名；touch：會碰到或模仿別人，可以在大廳拿掉；ms、open：總共多久、多久後開始投票 */
export const ACT = {
  shake: { n: '搖珍奶', d: '狂搖手機，搖到滿！', m: 'do' }, dead: { n: '裝死', d: '手機蓋到桌上，螢幕朝下！', m: 'do' }, bug: { n: '打蚊子', d: '把蚊子全部打死！', m: 'do' }, wipe: { n: '擦窗戶', d: '手指來回擦，擦乾淨！', m: 'do' }, up: { n: '投降', d: '兩隻手一起按住兩邊！', m: 'do' }, stone: { n: '木頭人', d: '誰都不准動，也不准碰手機！', m: 'still' },
  king: { n: '國王下令', d: '聽國王喊什麼，馬上照做', lead: '你是國王！喊一個動作', m: 'vote', safe: 1, ms: 18000, open: 6000 }, copy: { n: '有樣學樣', d: '學他擺的姿勢，越像越好', lead: '擺一個怪姿勢，停住！', m: 'vote', safe: 1, ms: 18000, open: 6000 },
  left: { n: '模仿左邊', d: '學左邊的人平常講話，講一句', m: 'vote', touch: 1, ms: 18000, open: 6000 }, chain: { n: '接話', d: '照題目輪流講，講不出來就被點名', lead: '你出題！例如「油炸的小吃」', m: 'vote', ms: 32000, open: 7000 },
  monkey: { n: '學猴子叫', d: '邊叫邊抓癢', m: 'vote' }, year: { n: '新年快樂', d: '站起來大喊「新年快樂」', m: 'vote' }, nose: { n: '摸鼻子', d: '摸右邊那個人的鼻子', m: 'vote', touch: 1 }, boss: { n: '老闆！', d: '大喊「老闆，再來一碗」', m: 'vote' }, pose: { n: '最帥姿勢', d: '擺出你最帥的姿勢，停住', m: 'vote' }, laugh: { n: '反派大笑', d: '用反派的聲音笑三聲', m: 'vote' }, heart: { n: '比愛心', d: '對左邊的人比愛心，要看著對方', m: 'vote' }, duck: { n: '學鴨子', d: '蹲著走兩步，邊走邊叫', m: 'vote' }, cry: { n: '假哭', d: '哭給大家看，越慘越好', m: 'vote' }, five: { n: '擊掌', d: '跟兩個人擊掌，再坐好', m: 'vote', touch: 1 }, slow: { n: '慢動作', d: '用慢動作假裝中彈', m: 'vote' }, news: { n: '主播上身', d: '用播新聞的語氣介紹你旁邊的人', m: 'vote' },
};
export const NAMES = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SHOWN = 280, GAP = 620, WAIT = 2300, FAST = 120, PT = [6, 4, 3, 2, 1, 0];
/** 一場三局，每一局多一樣新東西。bell：手牌丟一半；max：最後一拍；LAST：再過這麼久還沒人拍就算張數。做動作牌的時間不算 */
export const STAGE = [null, { n: '先練習一下', d: '還沒有特別規則，先熟悉怎麼玩', bell: 40000, max: 65000 }, { n: '贏的人當國王', d: '第一局的贏家當國王，動作牌由國王出題', bell: 50000, max: 80000 }, { n: '贏這局就是冠軍', d: '牌堆一開始就有 8 張', bell: 60000, max: 95000 }];
const LAST = 25000, PILE = 8, FIN = [10, 7, 5, 3, 2, 1];
/** 房主選的速度：慢、正常、快。k 乘在翻牌間隔和搶拍時限上，t 乘在搖鈴和最後一拍的時間上（收牌、看結果的時間不變，所以差比較少），三種速度翻的牌數差不多，輸贏的機會才不會變。
 *  act 乘在動作牌上：慢的多給時間，快的不縮短，因為動作要做得完。gap 是一輪開始前的喘息 */
export const SPEED = [{ k: 1.4, t: 1.2, act: 1.3, gap: 1 }, { k: 1, t: 1, act: 1, gap: 1 }, { k: 0.72, t: 0.9, act: 1, gap: 0.75 }], sp = (g) => SPEED[g.opt?.sp ?? 1] ?? SPEED[1];
const T = (g) => { const S = STAGE[g.stage], { t } = sp(g); return S && { bell: S.bell * t, max: S.max * t, last: LAST * t }; };
/** 每人發幾張：人越多，輪到自己的次數越少，所以發得越少。最後一局多一張，讓前兩局賺到的優勢看得出來 */
export const deal = (n, st = 3) => (n < 4 ? 5 : n < 5 ? 4 : 3) + (st === 3 && n > 3 ? 1 : 0);
export const callAt = (rules, i) => { const k = (i * (rules.includes('two') ? 2 : 1)) % 13; return rules.includes('back') ? 13 - k : k + 1; };
/** 這張牌該不該拍 */
export function should(rules, c, p1, p2) { if (!c) return false; if (c.v === 0) return true; if (rules.includes('spade') && c.s === 0) return false; return c.v === c.call || (rules.includes('pair') && p1?.v === c.v) || (rules.includes('sand') && p2?.v === c.v) || (rules.includes('ten') && !!p1?.v && p1.v + c.v === 10); }
const TIME = { do: 9000, still: 4300, vote: 14000 }, DO = TIME.do, OPEN = 3200;
const live = (R, g) => g.ps.filter((p) => R.on(p)), human = (R, p) => R.on(p) && !R.s.players[p].bot;
const tricks = (R, old = []) => [...old, ...R.shuffle(Object.keys(TRICK).filter((k) => !old.includes(k))).slice(0, 2)].slice(0, 4), has = (g, p, at) => (g.sec[p] || []).some((k) => TRICK[k].at === at);
const limit = (g, t) => { const { k } = sp(g); return k * Math.max(1150, 2300 - ((t - g.t0) / k / 1000) * 14); };

function intro(R, g, t) {
  g.round++; g.stage = g.round + 3 - g.rounds; const left = Object.keys(RULE).filter((k) => !g.rules.includes(k)); if (g.stage === 1 || !left.length) return ready(R, g, t);
  const lo = R.shuffle(live(R, g)).sort((a, b) => g.score[a] - g.score[b]); g.who = lo[0] ?? g.ps[0]; g.offer = R.shuffle(left).slice(0, 3); g.phase = 'rule'; g.until = t + 12000;
}
/** 墊底的人挑一條。最後一局再多送一條 */
function add(R, g, k, t) { g.rules.push(k); g.fresh = [k]; if (g.stage === 3) { const x = R.pick(Object.keys(RULE).filter((q) => !g.rules.includes(q))); g.rules.push(x); g.fresh.push(x); } ready(R, g, t); }
/** 前兩局的成績決定最後一局發幾張：第一名和戴王冠的各少一張，最後一名多一張 */
function edge(R, g) { const a = {}, who = live(R, g), v = who.map((p) => g.score[p]), hi = Math.max(...v), lo = Math.min(...v); for (const p of who) { const d = (hi > lo ? (g.score[p] === hi ? -1 : g.score[p] === lo ? 1 : 0) : 0) - (p === g.king ? 1 : 0); if (d) a[p] = d; } return a; }
function ready(R, g, t) {
  const n = deal(live(R, g).length, g.stage), last = g.stage === 3; if (g.stage > 1 && !live(R, g).includes(g.king)) g.king = R.pick(live(R, g)) ?? null; g.adv = last ? edge(R, g) : {};
  g.phase = 'ready'; g.until = t + 9000; g.deal = n; g.hand = Object.fromEntries(g.ps.map((p) => [p, n + (g.adv[p] || 0)])); g.sec = Object.fromEntries(g.ps.map((p) => [p, tricks(R, g.sec?.[p])])); g.arm = {}; g.trap = []; g.win = null; g.bell = 0; g.sudden = 0; g.acts = 0; g.bag = null;
  g.pile = last ? PILE : 0; g.card = null; g.p1 = g.p2 = null; g.i = 0; g.sl = {}; g.bad = {}; g.sr = null; g.t0 = g.until; g.order = R.shuffle(live(R, g)); g.turn = g.order[0]; g.since = 0; g.quiet = g.stage === 2 ? 2 : 0; g.act = null;
}
/** 下一個翻牌的人。手牌出完的人沒牌可翻，跳過；大家都出完就照順序翻 */
function nextUp(R, g, from) { const o = g.ps, i = o.indexOf(from), up = o.map((_, k) => o[(i + k + 1) % o.length]).filter((p) => R.on(p)); return up.find((p) => g.hand[p] > 0) ?? up[0] ?? from; }
function drop(R, g, p) { if (g.hand[p] > 0 && !--g.hand[p]) R.event({ k: 'listen', pid: p }); }
function draw(R, g, call) { // 控制機率，大約五張就有一次要拍
  const s = Math.floor(R.rand() * 4), x = R.rand(), has = (k) => g.rules.includes(k); if (has('joker') && x < 0.06) return { v: 0, s: 1 }; if (x < (g.sudden ? 0.4 : 0.2) && g.since > 0) return { v: call, s }; if (has('pair') && x < 0.27 && g.p1?.v) return { v: g.p1.v, s }; if (has('sand') && x < 0.34 && g.p2?.v) return { v: g.p2.v, s }; if (has('ten') && x < 0.4 && g.p1?.v && g.p1.v < 10) return { v: 10 - g.p1.v, s };
  if (x < 0.55) return { v: Math.max(1, Math.min(13, call + (R.rand() < 0.5 ? 1 : -1))), s }; return { v: 1 + Math.floor(R.rand() * 13), s };
}
function flip(R, g, t) {
  g.quiet++; const lv = g.opt.act ?? 1; if (lv && !g.sudden && g.acts < lv * 3 - (g.stage === 1) && g.quiet > (lv > 1 ? 2 : 3) && R.rand() < (lv > 1 ? 0.4 : 0.26) && action(R, g, t)) return;
  const p = g.turn, call = callAt(g.rules, g.i++), c = draw(R, g, call), a = g.arm[p]; if (a && !g.sudden) { g.trap.push({ k: g.sec[p].splice(a.i, 1)[0], by: p, to: a.to }); delete g.arm[p]; }
  g.p2 = g.p1; g.p1 = g.card; g.card = { n: ++g.n, v: c.v, s: c.s, call, at: t + SHOWN, by: p }; drop(R, g, p); g.pile++; g.sl = {}; g.hot = should(g.rules, g.card, g.p1, g.p2); g.since = g.hot ? 0 : g.since + 1; g.turn = nextUp(R, g, p);
  g.until = g.card.at + (g.hot ? WAIT * sp(g).k : limit(g, t));
}
/** 國王出題；國王是電腦就換翻牌的人出 */
const boss = (R, g, k) => (ACT[k].safe && human(R, g.king) ? g.king : g.turn);
/** 這張動作牌現在能不能出：投票的第二局才開始，要三個真人以上，出題的也要是真人 */
const fits = (R, g, k) => { const A = ACT[k]; return A.m !== 'vote' || (g.stage > 1 && g.ps.filter((p) => human(R, p)).length >= 3 && (!A.lead || human(R, boss(R, g, k))) && (!A.touch || g.opt.touch !== 0)); };
function action(R, g, t) { // 手機判定和投票輪流出，投票的先出「現場想」的，第一張一定是國王下令
  const p = g.turn; if (!g.bag?.length) { const k = Object.keys(ACT), a = R.shuffle(k.filter((x) => ACT[x].m !== 'vote')), own = [...R.shuffle(['copy', 'left', 'chain']), 'king'], b = R.shuffle(k.filter((x) => ACT[x].m === 'vote' && !own.includes(x))); g.bag = []; while (a.length || b.length || own.length) for (const q of [own, a, b]) if (q.length) g.bag.push(q.pop()); }
  let k = globalThis.__act?.shift(); if (!k) { const i = g.bag.findIndex((x) => fits(R, g, x)); if (i < 0) { g.bag = null; return false; } k = g.bag.splice(i, 1)[0]; } g.acts++;
  const A = ACT[k], at = t + SHOWN; g.quiet = 0; g.p2 = g.p1; g.p1 = g.card; g.card = { n: ++g.n, v: -1, s: 0, call: 0, at, by: p }; drop(R, g, p); g.pile++; g.sl = {}; g.hot = false; g.act = { k, m: A.m, at, by: boss(R, g, k), t, open: at + (A.open ?? OPEN) * sp(g).act }; g.vote = {}; g.phase = 'act'; g.until = at + (A.ms ?? TIME[A.m]) * (A.m === 'still' ? 1 : sp(g).act); g.turn = nextUp(R, g, p); return true;
}
/** 牌堆分給收牌的人，除不盡的從前面開始多拿。道具卡「加料」在這裡才算進去 */
function collect(R, g, t, lose, sr, wait) {
  const more = g.trap.filter((x) => x.k === 'more').length * 4, take = {}, n = lose.length ? g.pile + more : 0; for (let i = 0; i < n; i++) take[lose[i % lose.length]] = (take[lose[i % lose.length]] || 0) + 1; for (const [p, v] of Object.entries(take)) g.hand[p] += v;
  const shown = sr.mode === 'slap' ? g.trap : g.trap.filter((x) => x.k === 'more'); g.trap = g.trap.filter((x) => !shown.includes(x)); g.sr = { ...sr, take, pile: g.pile + more, traps: shown, saves: [] }; g.pile = 0; if (sr.fast && lose.includes(g.king)) { g.king = sr.fast; R.event({ k: 'king', pid: sr.fast }); } g.phase = 'res'; g.i = 0; g.since = 0; g.until = t + wait + (g.win ? 0 : shown.length ? 1400 : 0) + (Object.keys(take).some((p) => has(g, p, 'take')) ? 2400 : 0); g.turn = lose.find((p) => g.hand[p] > 0) ?? nextUp(R, g, g.card.by);
}
function acted(R, g, t) {
  const m = g.act.m, who = live(R, g); g.t0 += t - g.act.t; g.act = null; if (m === 'do') return judge(R, g, t, 'do'); let lose = [], rows;
  if (m === 'still') { lose = who.filter((p) => g.sl[p] != null).sort((a, b) => g.sl[a] - g.sl[b]).slice(0, 1); rows = [...who.filter((p) => !lose.includes(p)).map((p) => [p, null]), ...lose.map((p) => [p, g.sl[p]])]; }
  else { const c = {}; for (const [a, b] of Object.entries(g.vote)) if (R.on(a)) c[b] = (c[b] || 0) + 1; const top = Math.max(0, ...Object.values(c)); lose = top ? who.filter((p) => c[p] === top) : []; rows = who.filter((p) => human(R, p)).map((p) => [p, c[p] || 0]).sort((a, b) => b[1] - a[1]); for (const p of lose) R.stat(p, 'silly'); }
  collect(R, g, t, lose, { mode: m, rows, fast: null }, 3400);
}
function judge(R, g, t, mode = 'slap') { // 收齊大家的反應時間，最慢的收走整疊
  const slap = mode === 'slap', duel = slap && g.trap.findLast((x) => x.k === 'duel' && R.on(x.by) && R.on(x.to)), swap = slap && g.trap.filter((x) => x.k === 'swap').length % 2 === 1;
  const who = live(R, g).filter((p) => !duel || p === duel.by || p === duel.to), got = who.filter((p) => g.sl[p] != null).sort((a, b) => g.sl[a] - g.sl[b]), none = who.filter((p) => g.sl[p] == null);
  const lose = who.length < 2 ? [] : swap ? got.slice(0, 1) : none.length ? none : got.slice(-1), fast = who.length > 1 && !swap && got[0] && !lose.includes(got[0]) ? got[0] : null;
  if (slap && fast && (g.sudden || !g.hand[fast])) g.win = fast; if (fast) { drop(R, g, fast); R.stat(fast, 'quick'); } if (slap) { if (got[0] && (!g.best || g.sl[got[0]] < g.best[1])) g.best = [got[0], g.sl[got[0]]]; for (const p of got) (g.rt[p] ??= []).push(g.sl[p]); }
  collect(R, g, t, lose, { mode, rows: [...got.map((p) => [p, Math.round(g.sl[p])]), ...none.map((p) => [p, null])], fast, swap }, 3000);
}
function close(R, g, t) { // 拍贏的人第一，其他人比剩幾張。最後一局的名次就是總名次，同分看前兩局
  const last = g.stage === 3, key = (p) => (p === g.win ? -1 : g.hand[p]) - (last ? g.score[p] / 1000 : 0), o = live(R, g).sort((a, b) => key(a) - key(b)); g.gain = {};
  for (const p of o) { const j = o.findIndex((q) => key(q) === key(p)); g.gain[p] = last ? FIN[j] ?? 0 : PT[Math.min(5, j)]; } if (last) for (const p of g.ps) g.score[p] = g.gain[p] ?? 0; else for (const p of o) g.score[p] += g.gain[p];
  if (g.stage === 1) g.king = g.win ?? o[0] ?? null; g.top = o[0] ?? null; g.phase = 'show'; g.until = t + 6500;
}
/** 鈴聲：手牌丟一半。時間到：最後一拍 */
function ring(R, g, t) { const e = t - g.t0; if (e > T(g).max && !g.sudden) { g.sudden = 1; g.bell = 1; g.arm = {}; g.trap = []; } else if (e > T(g).bell && !g.bell) { g.bell = 1; for (const p of g.ps) g.hand[p] = Math.ceil(g.hand[p] / 2); } else return false; g.phase = 'bell'; g.until = t + 2800; return true; }
function over(R, g) { const avg = Object.entries(g.rt).filter(([, a]) => a.length > 1).map(([p, a]) => [p, a.reduce((x, y) => x + y, 0) / a.length]).sort((a, b) => a[1] - b[1]), w = Object.entries(g.wrong).sort((a, b) => b[1] - a[1])[0]; const notes = []; if (g.best) notes.push(`全場最快一拍：{${g.best[0]}} ${(g.best[1] / 1000).toFixed(2)} 秒`); if (avg[0]) notes.push(`平均最快：{${avg[0][0]}} ${(avg[0][1] / 1000).toFixed(2)} 秒`); if (w) notes.push(`最常拍錯：{${w[0]}}，${w[1]} 次`); R.finish(g.score, { extra: { notes } }); }
function phase(R, g, t) {
  if (g.phase === 'rule') return add(R, g, g.offer[0], t); if (g.phase === 'ready') { g.phase = 'play'; g.until = t + 2600; return; } if (g.phase === 'show') return g.round >= g.rounds ? over(R, g) : intro(R, g, t);
  if (g.phase === 'act') return acted(R, g, t); if (g.phase === 'play' && g.hot) { g.hot = false; return judge(R, g, t); }
  if (g.phase === 'res') { g.sr = null; g.card = g.p1 = g.p2 = null; if (g.win) return close(R, g, t); } if (g.sudden && t - g.t0 > T(g).max + T(g).last) return close(R, g, t);
  if (ring(R, g, t)) return; if (g.phase !== 'play') { const wait = (g.phase === 'res' ? 2600 : 1600) * sp(g).gap; g.phase = 'play'; g.until = t + wait; return; } flip(R, g, t);
}
export default {
  min: 2, opts: { len: [3, 2], sp: [1, 0, 2], act: [0, 1, 2], touch: [1, 0] },
  start(R, g) { g.rounds = g.opt.len || 3; g.round = 0; g.king = null; g.sec = null; g.rules = []; g.fresh = []; g.n = 0; g.score = {}; g.rt = {}; g.wrong = {}; g.best = null; for (const p of g.ps) g.score[p] = 0; intro(R, g, R.now()); },
  late(R, g, pid) { if (g.ps.includes(pid)) return; g.ps.push(pid); g.score[pid] = 0; if (g.hand) { g.hand[pid] = g.deal; g.sec[pid] = tricks(R); } },
  gone(R, g, pid) { const t = R.now(); if (g.king === pid) g.king = R.pick(live(R, g).filter((p) => p !== pid)) ?? null; if (g.phase === 'rule' && g.who === pid) g.until = t; if (g.turn === pid) g.turn = nextUp(R, g, pid); this.ready(R, g, t); },
  ready(R, g, now) { if (g.phase === 'play' && g.hot && live(R, g).every((p) => g.sl[p] != null)) g.until = Math.min(g.until, now + 150); if (g.phase === 'act' && ((g.act.m === 'do' && live(R, g).every((p) => g.sl[p] != null)) || (g.act.m === 'vote' && live(R, g).every((p) => g.vote[p] || !human(R, p))))) g.until = Math.min(g.until, now + 250); },
  act(R, g, pid, m) {
    const now = R.now(); this.tick(R, g, now); if (R.s.phase !== 'play' || !g.ps.includes(pid)) return;
    if (m.k === 'rule' && g.phase === 'rule' && pid === g.who && g.offer.includes(m.r)) return add(R, g, m.r, now);
    if (m.k === 'flip' && g.phase === 'play' && pid === g.turn && !g.hot && (!g.card || now >= g.card.at + GAP * sp(g).k)) return ring(R, g, now) || flip(R, g, now);
    if (m.k === 'arm' && g.sec?.[pid] && !g.sudden && ['ready', 'play', 'act', 'res', 'bell'].includes(g.phase)) { const K = TRICK[g.sec[pid][m.i]]; if (!K) { delete g.arm[pid]; return; } if (K.at === 'flip' && (!K.aim || (m.to !== pid && g.ps.includes(m.to)))) g.arm[pid] = { i: m.i, to: K.aim ? m.to : null }; return; }
    if (m.k === 'save' && g.phase === 'res') { // 收牌的人用道具卡救自己
      const k = g.sec[pid]?.[m.i], K = TRICK[k], n = g.sr.take[pid]; if (!n || K?.at !== 'take' || g.sr.saves.some((x) => x.by === pid) || (K.aim && (m.to === pid || !g.ps.includes(m.to)))) return; const v = Math.ceil(n / 2), a = g.arm[pid]; g.sec[pid].splice(m.i, 1); if (a && a.i > m.i) a.i--; g.hand[pid] -= v; if (K.aim) g.hand[m.to] += v;
      g.sr.saves.push({ k, by: pid, to: K.aim ? m.to : null, n: v }); g.until = Object.keys(g.sr.take).some((p) => has(g, p, 'take') && !g.sr.saves.some((x) => x.by === p)) ? g.until : Math.max(now + 1800, Math.min(g.until, now + 2200)); return;
    }
    if (g.phase === 'act' && m.n === g.card.n) { if (m.k === 'done' && g.act.m !== 'vote' && g.sl[pid] == null) { g.sl[pid] = Math.max(1, Math.min(DO * sp(g).act, Number(m.ms) || DO * sp(g).act)); this.ready(R, g, now); } if (m.k === 'v' && g.act.m === 'vote' && now > g.act.open - 600 && m.to !== pid && human(R, pid) && human(R, m.to) && g.ps.includes(m.to) && !(ACT[g.act.k].safe && m.to === g.act.by)) { g.vote[pid] = m.to; this.ready(R, g, now); } return; }
    if (m.k === 'slap' && g.phase === 'play' && g.card) {
      let ms = Number(m.ms) || 0, n = m.n; if (ms < FAST) n--; const wrongSide = g.rules.includes('side') && g.card.v && m.side !== (g.card.s === 1 || g.card.s === 2 ? 0 : 1);
      if (n === g.card.n && g.hot && !wrongSide) { if (g.sl[pid] == null) { g.sl[pid] = Math.max(FAST, Math.min(WAIT * sp(g).k + 500, ms)); this.ready(R, g, now); } return; }
      if (n < g.card.n - 1 || (g.bad[pid] || 0) >= g.card.n) return; g.bad[pid] = g.card.n; g.pile = Math.max(0, g.pile - 2); g.hand[pid] += 2; g.wrong[pid] = (g.wrong[pid] || 0) + 1; R.event({ k: 'oops', pid, side: n === g.card.n && g.hot && wrongSide });
    }
  },
  wake(R, g) { return g.until; }, tick(R, g, now) { for (let n = 0; n < 30 && R.s.phase === 'play' && now >= g.until; n++) phase(R, g, g.until); },
  view(R, g, pid) {
    const { ps, phase, round, rounds, rules, fresh, until, t0, turn, card, p1, p2, pile, hand, score, who, offer, sr, gain, i } = g; const act = phase === 'act';
    return {
      stage: g.stage, sp: g.opt?.sp ?? 1, king: g.stage > 1 || phase === 'show' ? g.king : null, adv: phase === 'ready' ? g.adv : null, max: T(g)?.max || 1, top: phase === 'show' ? g.top : null, ps, phase, round, rounds, rules, fresh, until, t0: t0 || 0, turn: turn || null, score, pile: pile || 0, hand: hand || {}, i: i || 0, deal: g.deal || 0, bell: g.bell || 0, sudden: g.sudden || 0, win: g.win || null, call: card ? card.call : 0, out: Object.keys(g.sl || {}).length,
      card: card ? { n: card.n, v: card.v, s: card.s, at: card.at, by: card.by } : null, prev: [p1, p2].map((c) => (c ? [c.v, c.s] : null)), who: phase === 'rule' ? who : null, offer: phase === 'rule' ? offer : null, sr: phase === 'res' ? sr : null, gain: phase === 'show' ? gain : null,
      act: act ? g.act : null, voted: act ? Object.keys(g.vote) : [], done: act && g.act.m === 'do' ? Object.keys(g.sl) : [], voters: act ? ps.filter((p) => human(R, p)) : [],
      sec: g.sec?.[pid] || [], arm: g.arm?.[pid] || null, secN: Object.fromEntries(ps.map((p) => [p, g.sec?.[p]?.length || 0])), // 道具卡內容只給本人；夾帶了什麼，拍完才揭曉
    };
  },
};
