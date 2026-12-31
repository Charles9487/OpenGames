// 史萊姆夜市：合作經營攤位。點一下檯子，史萊姆就走過去做該做的事。
// 一場三晚，一晚比一晚長：試營運（熟悉動線）、中間那晚（突發事件、秘密任務）、跨年夜（全菜單、兩個事件、倒數）。升級和它的代價一路帶到最後。
// 六人以上分成兩隊，各顧一攤，比誰賺得多，還能互相搗蛋。時間相關的事都用「幾點發生」記錄，手機自己補動畫。
export const W = 9, H = 7;
// 每種食材只要做一個動作（切、炒、煮、炸其中一個，奶茶直接拿），每道菜最多兩種食材，第一次玩也記得住
export const ING = {
  scal: { n: '蔥', cut: 1 }, egg: { n: '蛋', cook: 'pan' }, cab: { n: '高麗菜', cook: 'pan' }, nood: { n: '麵', cook: 'pot' },
  chick: { n: '雞排', cook: 'fry' }, tea: { n: '奶茶' }, pearl: { n: '珍珠', cook: 'pot' },
};
export const DISH = {
  egg: { n: '蔥蛋', c: ['egg', 'scal'], $: 45 }, cab: { n: '炒高麗菜', c: ['cab'], $: 35 }, chick: { n: '大雞排', c: ['chick'], $: 40 },
  nood: { n: '蔥油拌麵', c: ['nood', 'scal'], $: 55 }, boba: { n: '珍珠奶茶', c: ['tea', 'pearl'], $: 45 }, set: { n: '跨年拼盤', c: ['chick', 'cab'], $: 70 },
};
/** 每個檯子做什麼：畫面上的檯子、訂單、按鈕都用同一個字和顏色 */
export const JOB = { b: ['切', '#2f7de0'], p: ['炒', '#e0561f'], o: ['煮', '#0f8c9c'], f: ['炸', '#a86b00'] };
export const KIND = { p: 'pan', o: 'pot', f: 'fry' }, KNAME = { pan: '炒鍋', pot: '湯鍋', fry: '炸鍋' };
/** 這種食材要去哪種檯子；不用處理就是空字串 */
export const siteOf = (i) => (ING[i].cut ? 'b' : ING[i].cook ? Object.keys(KIND).find((k) => KIND[k] === ING[i].cook) : '');
export const CRATE = { S: 'scal', E: 'egg', C: 'cab', N: 'nood', K: 'chick', T: 'tea', Q: 'pearl' };
const COOK = { pan: 6000, pot: 8000, fry: 7000 }, CHOP = 2200, WASH = 1900, OUT = 2300, BURN = 9000, FIRE = 7000, SPREAD = 9000;
const DIR = { '>': 1, '<': -1, v: W, '^': -W }, DOOR = 12000, BELT = 650, SPEED = 4.3;
const LONG = { 2: [80000, 150000], 3: [80000, 120000, 150000] }, OVER = 40000, WARN = 8000;

// . 地板　= 檯面　b 砧板　p 炒鍋　o 湯鍋　f 炸鍋　k 水槽　d 盤架　$ 出餐　x 垃圾桶　>v 輸送帶　12 輪流開的鐵門　D 平常關著的門
// hide：跑警察時的暗巷，每一區一格；第一格也是停電時的發電機
export const NIGHTS = [
  { name: '試營運', tip: '先記住東西放哪裡，說好誰顧鍋、誰切蔥、誰洗碗。', menu: ['egg', 'cab'], spawn: [20, 38, 23, 41, 22], hide: [34, 28],
    map: 'Sppp==bx=' + 'E.......S' + 'C.......E' + '=..====.C' + 'b.......=' + 'b.......=' + '=dk=$$===' },
  { name: '隔壁攤', tip: '中間隔著一排桌子，走不過去。上面的人拿食材、切蔥，放在中間給下面的人煮。', menu: ['cab', 'nood', 'egg'], spawn: [21, 48, 23, 50, 20], hide: [43, 16],
    map: '=bb=x=CE=' + 'C.......=' + 'S.......=' + 'N=====D==' + '=.......=' + 'o.......x' + 'oopppdk$$' },
  { name: '鐵捲門', tip: '兩邊鐵門每 12 秒輪流開。過不去就把東西放上輸送帶。', menu: ['chick', 'nood', 'egg'], spawn: [20, 24, 38, 42, 33], hide: [52, 28],
    map: 'Kbb.1.ffp' + 'S...v...p' + '=...v...o' + '=...v...o' + 'N...v...=' + 'E...v...$' + '=bx.2.dk$' },
  { name: '跨年夜', tip: '什麼菜都有人點，客人不會停。撐到倒數！', menu: ['nood', 'chick', 'boba', 'set'], spawn: [20, 47, 23, 50, 21], hide: [43, 16],
    map: 'Tbb=ff=x=' + 'K.......C' + 'S.......=' + '=1>>>>>2=' + 'N.......=' + 'Q.......$' + '=oopppkd$' },
];
// 跑警察之後攤位左右對調，用鏡射的地圖
const mirror = (m) => Array.from({ length: H }, (_, y) => [...m.slice(y * W, y * W + W)].reverse().map((c) => ({ '>': '<', '<': '>' })[c] || c).join('')).join(''), FM = NIGHTS.map((n) => mirror(n.map));
export const mapOf = (n, flip) => (flip ? FM[n] : NIGHTS[n].map), flipCell = (i) => i - (i % W) + W - 1 - (i % W), hides = (n, flip) => NIGHTS[n].hide.map((i) => (flip ? flipCell(i) : i));

/** 每晚收攤挑一個，免費，但都有代價（bad） */
export const UPS = {
  shoe: { n: '藍白拖', d: '走路快 25%', bad: '切菜慢 20%' }, knife: { n: '阿嬤的菜刀', d: '切菜快一倍', bad: '中途走開要重切' }, gas: { n: '快速爐', d: '煮東西快 30%', bad: '煮好 5 秒就燒焦' },
  coat: { n: '不沾鍋', d: '多 8 秒才燒焦', bad: '煮東西慢 15%' }, wash: { n: '洗碗機', d: '髒盤子自己會洗', bad: '盤子少一個' }, plate: { n: '多三個盤子', d: '盤子變七個', bad: '髒盤子超過三個，每道少賺 $5' },
  sign: { n: '霓虹招牌', d: '每道菜多賺 $12', bad: '客人來得快 15%' }, chair: { n: '塑膠椅', d: '客人多等 30% 時間', bad: '出餐快也沒有小費' }, spray: { n: '自動灑水器', d: '起火兩秒就熄', bad: '旁邊的鍋也要重煮' },
};
export const EV = {
  cop: { n: '跑警察', w: '警察來了！快躲進亮起來的格子', d: '沒躲好罰 $40，手上的東西沒收', ms: 2800 }, bus: { n: '遊覽車到站', w: '一整車的人要點同一道菜，先準備', d: '三組客人點一樣的，價錢 1.5 倍', ms: 2500 },
  dark: { n: '停電', w: '快停電了！', d: '鍋子沒火了，站到發電機旁邊', ms: 20000 }, star: { n: '網紅拍片', w: '網紅要拍{p}送餐，其他人幫忙煮', d: '{p}親自送餐，多賺 $100', ms: 20000 },
};
/** 秘密任務：乖的 1 分、壞的 3 分。f 看這一晚自己做了什麼 */
export const MIS = {
  wash: { n: '洗五個盤子', p: 1, k: 'wash', to: 5 }, serve: { n: '自己送出四盤菜', p: 1, k: 'serve', to: 4 }, chop: { n: '切五次蔥', p: 1, k: 'chop', to: 5 }, fire: { n: '滅一次火', p: 1, k: 'fire', to: 1 },
  burn: { n: '讓一鍋菜燒焦', p: 3, k: 'burn', to: 1 }, toss: { n: '丟掉兩份煮好的菜', p: 3, k: 'toss', to: 2 }, lazy: { n: '整晚不洗碗', p: 3, k: 'wash', to: 0 }, vip: { n: '氣走一組 VIP 客人', p: 3, k: 'vip', to: 1 },
};
export const SAB = { plate: { n: '借盤子', d: '拿走對面一個乾淨盤子' }, rat: { n: '放老鼠', d: '吃掉對面桌上一份食材' }, menu: { n: '亂改菜單', d: '對面 10 秒看不到訂單' }, guest: { n: '找奧客去', d: '對面多一組沒耐心的客人' } };

// ---------- 走路（手機端也用同一份，先在自己畫面上動） ----------
const xy = (i) => [i % W, Math.floor(i / W)];
const near = (i) => { const [x, y] = xy(i); return [x && i - 1, x < W - 1 && i + 1, y && i - W, y < H - 1 && i + W].filter((v, k) => v !== false && !(v === 0 && ((k === 0 && !x) || (k === 2 && !y)))); };
export const floor = (ch) => ch === '.' || ch === '1' || ch === '2' || ch === 'D';
export const can = (map, door, i) => map[i] === '.' || (floor(map[i]) && door.includes(map[i]));
/** 站在哪些格子可以碰到 c；四角碰不到就算斜的 */
export function sides(map, c) {
  const a = near(c).filter((i) => floor(map[i])); if (a.length) return a;
  const [x, y] = xy(c), o = []; for (const dx of [-1, 1]) for (const dy of [-1, 1]) { const X = x + dx, Y = y + dy; if (X >= 0 && X < W && Y >= 0 && Y < H && floor(map[Y * W + X])) o.push(Y * W + X); } return o;
}
export function posAt(p, t) {
  const a = p.pts; let s = Math.max(0, ((t - p.t0) / 1000) * p.sp);
  for (let i = 0; i + 3 < a.length; i += 2) { const d = Math.abs(a[i + 2] - a[i]) + Math.abs(a[i + 3] - a[i + 1]); if (s <= d && d) return [a[i] + ((a[i + 2] - a[i]) * s) / d, a[i + 1] + ((a[i + 3] - a[i + 1]) * s) / d]; s -= d; }
  return a.slice(-2);
}
export function route(map, door, [px, py], c) {
  const goals = (can(map, door, c) ? [c] : floor(map[c]) ? [] : sides(map, c)).filter((i) => can(map, door, i)), D = Array(W * H).fill(-1), q = [...goals]; for (const i of goals) D[i] = 0;
  for (let k = 0; k < q.length; k++) for (const n of near(q[k])) if (D[n] < 0 && can(map, door, n)) { D[n] = D[q[k]] + 1; q.push(n); }
  let best = null, bd = 1e9;
  for (const x of new Set([Math.floor(px + 1e-6), Math.ceil(px - 1e-6)])) for (const y of new Set([Math.floor(py + 1e-6), Math.ceil(py - 1e-6)])) { const i = y * W + x; if (D[i] < 0) continue; const d = D[i] + Math.abs(px - x) + Math.abs(py - y); if (d < bd) { bd = d; best = i; } }
  if (best == null) return null;
  const pts = [Math.round(px * 100) / 100, Math.round(py * 100) / 100]; let i = best;
  for (;;) { const [x, y] = xy(i); if (x !== pts.at(-2) || y !== pts.at(-1)) pts.push(x, y); if (!D[i]) break; i = near(i).find((n) => D[n] === D[i] - 1); }
  let len = 0; for (let k = 2; k < pts.length; k += 2) len += Math.abs(pts[k] - pts[k - 2]) + Math.abs(pts[k + 1] - pts[k - 1]);
  return { pts, len };
}

// ---------- 食材規則 ----------
export const last = (i) => (ING[i].cook ? 2 : ING[i].cut ? 1 : 0);
export const ready = (x) => !!x?.i && x.s === last(x.i);
export const fits = (menu, list) => new Set(list).size === list.length && menu.some((r) => list.every((i) => DISH[r].c.includes(i)));
export const dish = (menu, list) => menu.find((r) => DISH[r].c.length === list.length && list.every((i) => DISH[r].c.includes(i)));
/** 兩樣做好的東西（食材或盤子）合得起來就回傳一整盤有什麼，合不起來是 null */
export const join = (menu, a, b) => { const l = [a, b].flatMap((x) => (x?.p ? x.c : ready(x) ? [x.i] : [null])); return !l.includes(null) && fits(menu, l) ? l : null; };
/** 鍋子裡的東西現在算什麼：煮好了就是做好的食材，不然是 null */
export const cooked = (x, t) => (x?.b && x.d <= t && t < x.b ? { i: x.i, s: 2 } : null);
/** 手上拿著 h，這格 (ch, x) 有沒有用；畫面拿來發亮提示。clean 是還有幾個乾淨盤子 */
export function useful(menu, ch, x, h, t, clean = 1) {
  if (x?.fire) return true; if (!h) return false;
  const kind = KIND[ch], y = kind ? cooked(x, t) : x;
  if (y && (h.p || y.p || clean) && join(menu, y, h)) return true;
  if (ch === '$') return h.p ? !!dish(menu, h.c) : ready(h) && !!clean && !!dish(menu, [h.i]);
  if (ch === 'b') return !x && !!h.i && !h.s && !!ING[h.i].cut;
  if (kind) return (!x || (!!y && !!clean)) && !!h.i && !h.s && ING[h.i].cook === kind;
  if (ch === 'd') return !!clean && ready(h) && fits(menu, [h.i]);
  if (CRATE[ch]) return last(CRATE[ch]) === 0 && (h.p || !!clean) && !!join(menu, { i: CRATE[ch], s: 0 }, h);
  return false;
}

const has = (K, u) => K.ups.includes(u), other = (g, K) => g.k.find((k) => k !== K), NS = () => ({ wash: 0, serve: 0, chop: 0, fire: 0, burn: 0, toss: 0, vip: 0 });
const crewOf = (R, K) => K.ps.filter((p) => R.on(p)), crew = (R, K) => crewOf(R, K).length || 1;
const gap = (g, m) => [19000, 15000, 10000][(g.opt.lv || 2) - 1] / m ** 0.72; // 幾毫秒來一張單

function openNight(R, g, t) {
  const N = NIGHTS[g.night]; g.dur = g.durs[g.at]; g.flip = 0; g.over = 0; g.ev = null; g.evs = []; g.phase = 'ready'; g.until = t + (g.at ? 11000 : 8000);
  for (const K of g.k) {
    Object.assign(K, { cells: {}, ord: [], on: 0, oid: 0, money: 0, ok: 0, miss: 0, combo: 0, run: 0, tk: null, fog: 0, off: null, star: null, ot: 0, dirty: 0, clean: 4 + (has(K, 'plate') ? 3 : 0) - (has(K, 'wash') ? 1 : 0), back: [], door: '', doorAt: null, beltAt: null, auto: null, pay: null, lost: null, news: null, bet: {}, ns: {}, mis: null, gv: {}, truth: null });
    K.P = {}; K.ps.forEach((id, i) => spawnAt(K, id, N.spawn[i % N.spawn.length], t)); setDoors(R, g, K); if (g.at && g.opt.mis !== 0 && crew(R, K) > 2) { K.mis = {}; for (const id of K.ps) dealt(R, K, id); }
    const avg = N.menu.reduce((a, r) => a + DISH[r].$, 0) / N.menu.length, pot = (g.dur / gap(g, crew(R, K))) * avg; K.goal = [0.35, 0.7, 1.05].map((x) => Math.round((pot * x) / 10) * 10);
  }
}
/** 一乖一壞兩張任務，自己選 */
function dealt(R, K, id) { const ks = Object.keys(MIS); K.mis[id] = { a: R.shuffle([R.pick(ks.filter((k) => MIS[k].p === 1)), R.pick(ks.filter((k) => MIS[k].p === 3))]), v: null }; }
function spawnAt(K, id, c, t) { K.P[id] = { id, pts: xy(c), t0: t, sp: SPEED * (has(K, 'shoe') ? 1.25 : 1), hold: null, busy: null, arr: null, goal: null, mt: t, msg: null }; K.st[id] ??= { chop: 0, serve: 0, wash: 0, fire: 0, burn: 0 }; K.ns[id] ??= NS(); }

/** 有隔牆的關卡，如果有一邊沒人就把中間的門打開 */
function setDoors(R, g, K) {
  const map = K.map, toggles = map.includes('1'); let d = K.door.replace('D', ''); if (toggles && !d) d = '1';
  if (map.includes('D')) {
    const seen = {}; let n = 0; for (let i = 0; i < map.length; i++) if (map[i] === '.' && seen[i] == null) { const q = [i]; seen[i] = n; while (q.length) for (const k of near(q.pop())) if (map[k] === '.' && seen[k] == null) { seen[k] = n; q.push(k); } n++; }
    const got = new Set(K.ps.filter((id) => R.on(id)).map((id) => { const [x, y] = posAt(K.P[id], R.now()); return seen[Math.round(y) * W + Math.round(x)]; })); if (got.size < n) d += 'D';
  }
  K.door = d;
}

function startNight(R, g, t) {
  g.phase = 'cook'; g.t0 = t; g.until = t + g.dur; const last = g.at === g.nights.length - 1, at = !g.at ? [] : last ? [0.3, 0.66] : [0.45];
  g.evs = at.map((x) => ({ k: globalThis.__ev?.shift() || g.bag.shift(), at: Math.round(t + g.dur * x) })).filter((e) => e.k && e.at - WARN > t);
  for (const K of g.k) { K.next = t + 300; if (K.map.includes('1')) K.doorAt = t + DOOR; if (has(K, 'wash')) K.auto = t + 4000; for (const p of Object.values(K.P)) { p.mt = t; } for (const m of Object.values(K.mis || {})) m.v ??= m.a.findIndex((k) => MIS[k].p === 1); }
}

function add(R, g, K, t, r, wait, o = {}) { const m = crew(R, K), D = DISH[r]; K.ord.push({ id: ++K.oid, r, t0: t, end: t + (38000 + 13000 * D.c.length) * (m === 1 ? 1.5 : m === 2 ? 1.25 : 1) * (has(K, 'chair') ? 1.3 : 1) * wait, ...o }); }
function order(R, g, K, t) {
  if (K.ord.length >= 5) { K.next = t + 2500; return; }
  const [r, j, v] = g.seq[g.night][K.on++ % 80], m = crew(R, K), vip = g.at > 0 && (v < 0.14 || (K.on === 4 && Object.values(K.mis || {}).some((q) => q.a[q.v] === 'vip'))); add(R, g, K, t, r, vip ? 0.8 : 1, { vip });
  const late = g.over ? 0.45 : g.until - t < 40000 ? 0.75 : 1; K.next = t + gap(g, m) * (0.75 + j * 0.5) * late * (has(K, 'sign') ? 0.85 : 1); if (K.on === 1) K.next = t + 4000;
}

// ---------- 停電：鍋子的時間停住，電來了再整個往後推 ----------
function shift(K, d) { for (const x of Object.values(K.cells)) if (x && (x.b || x.fire)) for (const k of ['t0', 'd', 'b', 'f', 'sp']) if (x[k] != null) x[k] += d; }
function power(R, g, K, t, dark = g.ev?.k === 'dark' && g.ev.on) {
  const gen = hides(g.night, g.flip)[0], [gx, gy] = xy(gen), lit = !dark || crewOf(R, K).some((id) => { const p = K.P[id]; if (!p || (p.arr != null && p.arr > t)) return false; const [x, y] = posAt(p, t); return Math.abs(x - gx) + Math.abs(y - gy) < 0.5; });
  if (!lit && K.off == null) { K.off = t; for (const p of Object.values(K.P)) if (p.busy?.k === 'wait') p.busy = null; } else if (lit && K.off != null) { shift(K, t - K.off); K.off = null; }
}
const news = (K, k, d = {}) => { K.news = [(K.news?.[0] || 0) + 1, k, d]; };

// ---------- 突發事件：提前 8 秒預告 ----------
function warn(R, g, t) {
  const e = g.evs.shift(); g.ev = { k: e.k, at: t + WARN, on: 0, end: t + WARN + EV[e.k].ms, who: {}, r: null }; if (e.k === 'bus') { g.ev.r = R.pick(NIGHTS[g.night].menu); for (const K of g.k) K.next = Math.max(K.next, t + WARN + 6000); }
  if (e.k === 'star') for (const [i, K] of g.k.entries()) { const on = crewOf(R, K), men = on.filter((p) => !R.s.players[p].bot); g.ev.who[i] = R.pick(men.length ? men : on) ?? null; }
}
function strike(R, g, t) {
  const e = g.ev; e.on = 1; for (const [i, K] of g.k.entries()) {
    if (e.k === 'cop') { const safe = hides(g.night, g.flip).map(xy), got = []; for (const id of crewOf(R, K)) { const p = K.P[id], [x, y] = posAt(p, t); if (safe.some(([a, b]) => Math.hypot(a - x, b - y) < 0.6)) continue; got.push(id); const f = Math.min(K.money, 40); K.money -= f; K.total -= f; if (p.hold?.p) K.back.push(t + 5000); p.hold = null; } K.back.sort((a, b) => a - b); news(K, 'cop', { got }); }
    if (e.k === 'bus') for (let n = 0; n < 3 && K.ord.length < 6; n++) add(R, g, K, t, e.r, 0.5, { bus: 1 });
    if (e.k === 'dark') power(R, g, K, t);
    if (e.k === 'star') { K.star = { pid: e.who[i], n: 0, need: crew(R, K) < 3 ? 2 : 3 }; for (let n = K.ord.length; n < 4; n++) { const N = NIGHTS[g.night]; add(R, g, K, t, N.menu.filter((r) => DISH[r].c.length < 3)[n % 2] || N.menu[0], 1); } }
  }
  if (e.k === 'cop') { // 警察走了，攤位左右對調
    g.flip ^= 1; for (const K of g.k) { K.cells = Object.fromEntries(Object.entries(K.cells).map(([c, x]) => [flipCell(+c), x])); for (const p of Object.values(K.P)) { stop(K, p, t); const [x, y] = posAt(p, t); Object.assign(p, { pts: [W - 1 - x, y].map((v) => Math.round(v * 100) / 100), t0: t, arr: null, goal: null }); } }
  }
}
function calm(R, g, t) {
  const e = g.ev; if (!e) return; g.ev = null; for (const K of g.k) { if (K.off != null) power(R, g, K, t, false); if (K.star) { if (!K.star.ok && e.on) news(K, 'flop', { pid: K.star.pid }); K.star = null; } }
}

// ---------- 兩攤互相搗蛋 ----------
function prank(R, g, K, kind, t) {
  const F = other(g, K); K.tk = null; if (!F || !SAB[kind]) return; let c = null;
  if (kind === 'plate') { if (F.clean) { F.clean--; K.clean++; } else if (F.dirty) { F.dirty--; K.dirty++; } }
  if (kind === 'rat') { const cs = Object.keys(F.cells).filter((i) => F.cells[i] && !F.cells[i].b && !F.cells[i].fire && !F.cells[i].by && (F.cells[i].i || F.cells[i].c?.length)); c = cs.length ? +R.pick(cs) : null; if (c != null) { if (F.cells[c].p) F.cells[c].c = []; else F.cells[c] = null; } }
  if (kind === 'menu') F.fog = t + 10000; if (kind === 'guest') add(R, g, F, t, R.pick(NIGHTS[g.night].menu), 0.42, { rude: 1 });
  news(F, 'hit', { kind, c }); news(K, 'did', { kind });
}

const say = (p, m) => { p.msg = [(p.msg?.[0] || 0) + 1, m]; };
function stop(K, p, t) { // 離開手邊的工作，切到一半的進度留著（用阿嬤的菜刀就歸零）
  const b = p.busy; if (!b) return; p.busy = null; const x = K.cells[b.c];
  if (b.k === 'chop' && x) { x.w = has(K, 'knife') ? 0 : Math.min(0.95, b.w + ((t - b.t0) / (b.end - b.t0)) * (1 - b.w)); x.by = null; }
}

/** 這口鍋從 t 開始煮：幾點好、幾點焦、幾點起火 */
const timing = (K, kind, t) => { const d = t + COOK[kind] * (has(K, 'gas') ? 0.7 : 1) * (has(K, 'coat') ? 1.15 : 1), b = d + (has(K, 'gas') ? 5000 : BURN) + (has(K, 'coat') ? 8000 : 0); return { t0: t, d, b, f: b + FIRE }; };

function touch(R, g, K, p, c, t) {
  const N = NIGHTS[g.night], ch = K.map[c], x = K.cells[c], h = p.hold, st = K.st[p.id], ns = K.ns[p.id], menu = N.menu, kind = KIND[ch]; p.mt = t;
  const work = (k, d, o = {}) => { p.busy = { k, c, t0: t, end: t + d, ...o }; };
  const T = K.off ?? t, DRY = K.dirty ? '沒有乾淨的盤子了，先去洗碗' : '盤子都在客人那邊，等一下'; // 停電時鍋子的時間不走
  /** 做好的東西拿起來就自動裝盤，用掉一個乾淨盤子 */
  const plate = (l) => { if (!K.clean) { say(p, DRY); return false; } K.clean--; p.hold = { p: 1, c: l }; return true; };
  /** 手上的跟 y 合成一盤，拿在手上 */
  const mix = (y) => { const l = join(menu, y, h); if (!l) return null; if (h.p) { h.c = l; if (y.p) K.clean++; return true; } if (y.p) { p.hold = { p: 1, c: l }; return true; } return plate(l); };
  if (x?.fire) return work('out', OUT);
  if (CRATE[ch]) {
    const i = CRATE[ch];
    if (!h) p.hold = { i, s: 0 }; else if (h.i === i && !h.s) p.hold = null; else if (last(i) === 0 && mix({ i, s: 0 }) != null) return; else say(p, '手上有東西，先找地方放');
  } else if (ch === 'd') {
    if (h?.p && !h.c.length) { K.clean++; p.hold = null; } else if (ready(h) && fits(menu, [h.i])) plate([h.i]); else say(p, K.clean ? '做好的菜拿起來就會自動裝盤' : DRY);
  } else if (ch === 'k') {
    if (!K.dirty) say(p, '沒有髒盤子'); else if (h) say(p, '先把手上的東西放下'); else work('wash', WASH);
  } else if (ch === '$') {
    const l = h?.p ? h.c : ready(h) ? [h.i] : []; if (!l.length) return say(p, h ? '這個還沒做好' : '做好的菜拿來這裡');
    const r = dish(menu, l), o = r && K.ord.filter((q) => q.r === r).sort((a, b) => a.end - b.end)[0]; if (!o) return say(p, r ? `現在沒人點${DISH[r].n}` : '這盤還少一樣'); if (!h.p) { if (!K.clean) return say(p, DRY); K.clean--; }
    K.ord.splice(K.ord.indexOf(o), 1); p.hold = null; K.combo++; K.ok++; st.serve++; ns.serve++; K.back.push(t + 5000);
    const tip = !has(K, 'chair') && (o.end - t) / (o.end - o.t0) > 0.5 ? 10 : 0, pay = Math.round((DISH[r].$ + tip + Math.min(5, K.combo - 1) * 4 + (has(K, 'sign') ? 12 : 0) - (has(K, 'plate') && K.dirty > 3 ? 5 : 0)) * (o.vip ? 2 : 1) * (o.bus ? 1.5 : 1) * (g.over ? 2 : 1)); K.money += pay; K.total += pay;
    K.pay = [K.ok, pay, r, p.id]; if (!K.ord.length) K.next = Math.min(K.next, t + 900); if (g.over) K.otn++;
    if (K.star && !K.star.ok && K.star.pid === p.id && ++K.star.n >= K.star.need) { K.star.ok = 1; K.money += 100; K.total += 100; news(K, 'star', { pid: p.id }); }
    const F = other(g, K); if (F && g.at && !g.over) { K.run++; if (!K.tk && K.run >= (K.money < F.money * 0.8 ? 4 : 5)) { K.run = 0; K.tk = { by: p.id, until: t + 12000 }; } }
  } else if (ch === 'x') { if (!h) say(p, '這裡是垃圾桶'); else { ns.toss += h.p ? h.c.filter((i) => ING[i].cook).length : h.s === 2 ? 1 : 0; if (h.p) K.clean++; p.hold = null; } } else if (ch === 'b') {
    const chop = () => { const w = K.cells[c].w || 0; K.cells[c].by = p.id; work('chop', CHOP * (has(K, 'knife') ? 0.5 : 1) * (has(K, 'shoe') ? 1.2 : 1) * (1 - w), { w }); };
    if (!x) { if (h?.i && !h.s && ING[h.i].cut) { K.cells[c] = { ...h, w: 0 }; p.hold = null; chop(); } else say(p, !h ? '拿要切的東西過來' : h.i && !h.s ? `${ING[h.i].n}不用切` : '這個不用切'); } else if (x.by && x.by !== p.id) say(p, '有人在切了'); else if (h) say(p, '砧板上有東西'); else chop();
  } else if (kind) {
    if (!x) {
      if (h?.i && ING[h.i].cook === kind && h.s === (ING[h.i].cut ? 1 : 0)) { K.cells[c] = { i: h.i, o: p.id, ...timing(K, kind, T) }; p.hold = null; } else say(p, !h ? '鍋子是空的' : !h.i || h.s || !siteOf(h.i) ? '這個不用下鍋' : ING[h.i].cut ? `${ING[h.i].n}要用切的` : `${ING[h.i].n}要用${KNAME[ING[h.i].cook]}`);
    } else if (T >= x.b) { if (h) say(p, '燒焦了，空手來清'); else work('clean', 1300); } else if (T >= x.d) {
      const y = { i: x.i, s: 2 }; if (!h) { if (!plate([x.i])) p.hold = y; K.cells[c] = null; } else if (h.i && !h.s && ING[h.i].cook === kind) { const o = h.i; if (plate([x.i])) K.cells[c] = { i: o, o: p.id, ...timing(K, kind, T) }; } else { const m = mix(y); if (m) K.cells[c] = null; else if (m == null) say(p, h.p ? '這道菜不用加這個' : '先把手上的東西放下'); }
    } else if (K.off != null) say(p, '停電了，鍋子沒火'); else if (!h || join(menu, { i: x.i, s: 2 }, h)) work('wait', x.d - t); else say(p, '這口鍋還在煮');
  } else { // 檯面和輸送帶
    if (!x && h) { K.cells[c] = h; p.hold = null; } else if (x && !h) { p.hold = x; K.cells[c] = null; } else if (x && h) { const m = mix(x); if (m) K.cells[c] = null; else if (m == null) { K.cells[c] = h; p.hold = x; } }
    if (DIR[ch] && K.beltAt == null) K.beltAt = t + BELT;
  }
}

function finishWork(R, g, K, p, t) {
  const b = p.busy, x = K.cells[b.c], st = K.st[p.id]; p.busy = null; p.mt = t;
  if (b.k === 'chop' && x) { p.hold = { i: x.i, s: 1 }; K.cells[b.c] = null; st.chop++; K.ns[p.id].chop++; }
  if (b.k === 'wash' && K.dirty) { K.dirty--; K.clean++; st.wash++; K.ns[p.id].wash++; if (K.dirty) touch(R, g, K, p, b.c, t); }
  if (b.k === 'out' || b.k === 'clean') { if (x && (x.fire || (K.off ?? t) >= x.b)) K.cells[b.c] = null; if (b.k === 'out') { st.fire++; K.ns[p.id].fire++; } }
  if (b.k === 'wait') touch(R, g, K, p, b.c, t);
}

function step(K, p, c, t) { const r = route(K.map, K.door, posAt(p, t), c); if (!r) return false; Object.assign(p, { pts: r.pts, t0: t, arr: t + (r.len / p.sp) * 1000, goal: floor(K.map[c]) ? null : c, to: c }); return true; }

function toggle(K, t) {
  K.door = K.door.replace(/[12]/, (d) => (d === '1' ? '2' : '1')); K.doorAt = t + DOOR; const shut = K.door.includes('1') ? '2' : '1', dc = K.map.indexOf(shut);
  for (const p of Object.values(K.P)) {
    const [x, y] = posAt(p, t); // 門關上時站在門口的人往旁邊擠一格
    if (Math.abs(x - (dc % W)) + Math.abs(y - Math.floor(dc / W)) < 0.99) { const to = near(dc).find((i) => K.map[i] === '.'); p.pts = xy(to); p.t0 = t; if (p.arr != null && !step(K, p, p.to, t)) p.arr = null; } else if (p.arr != null && p.arr > t && !step(K, p, p.to, t)) { p.pts = [Math.round(x), Math.round(y)]; p.t0 = t; p.arr = null; say(p, '門關了，過不去'); }
  }
}
function belts(K, t) {
  const cs = [...K.map].map((c, i) => (DIR[c] ? i : -1)).filter((i) => i >= 0); let more = false; if (DIR[K.map[cs[0]]] > 0) cs.reverse(); // 從最前面的開始推
  for (const i of cs) { const n = i + DIR[K.map[i]]; if (!K.cells[i]) continue; if (DIR[K.map[n]] && !K.cells[n]) { K.cells[n] = K.cells[i]; K.cells[i] = null; } if (DIR[K.map[n]]) more = true; }
  K.beltAt = more ? t + BELT : null;
}

function next(R, g) {
  let b = null; const see = (t, f) => { if (t != null && (!b || t < b[0])) b = [t, f]; };
  see(g.until, (t) => phase(R, g, t)); if (g.phase !== 'cook') return b;
  if (!g.over) { if (g.ev) see(g.ev.on ? g.ev.end : g.ev.at, (t) => (g.ev.on ? calm : strike)(R, g, t)); else if (g.evs[0]) see(g.evs[0].at - WARN, (t) => warn(R, g, t)); }
  for (const K of g.k) {
    if (g.over && !K.ot) continue;
    for (const p of Object.values(K.P)) { if (p.arr != null) see(p.arr, (t) => { p.arr = null; if (g.ev?.k === 'dark') power(R, g, K, t); if (p.goal != null) touch(R, g, K, p, p.goal, t); }); if (p.busy) see(p.busy.end, (t) => finishWork(R, g, K, p, t)); }
    if (K.off == null) for (const [c, x] of Object.entries(K.cells)) if (x?.fire) see(x.sp, (t) => {
      const pots = near(+c).filter((i) => KIND[K.map[i]] && !K.cells[i]?.fire); if (has(K, 'spray')) { K.cells[c] = null; for (const i of pots) if (K.cells[i]?.b) Object.assign(K.cells[i], timing(K, KIND[K.map[i]], t), { bn: 0 }); return; }
      x.sp = t + SPREAD; if (pots[0] != null) K.cells[pots[0]] = { fire: 1, t0: t, sp: t + SPREAD };
    }); else if (x?.f) { if (!x.bn) see(x.b, () => { x.bn = 1; if (K.ns[x.o]) K.ns[x.o].burn++; }); see(x.f, (t) => { K.cells[c] = { fire: 1, t0: t, sp: t + (has(K, 'spray') ? 2000 : SPREAD) }; }); }
    if (!g.over) for (const o of K.ord) see(o.end, () => { K.ord.splice(K.ord.indexOf(o), 1); K.miss++; K.combo = 0; K.run = 0; if (o.vip) for (const n of Object.values(K.ns)) n.vip++; const f = Math.min(K.money, o.rude ? 25 : 10); K.money -= f; K.total -= f; K.lost = [K.miss, o.r]; });
    see(K.next, (t) => order(R, g, K, t)); see(K.back[0], () => { K.back.shift(); K.dirty++; }); see(K.beltAt, (t) => belts(K, t)); see(K.doorAt, (t) => toggle(K, t)); if (K.tk) see(K.tk.until, (t) => prank(R, g, K, R.pick(Object.keys(SAB)), t));
    see(K.auto, (t) => { K.auto = t + 4000; if (K.dirty && !Object.values(K.P).some((p) => p.busy?.k === 'wash')) { K.dirty--; K.clean++; } });
  }
  return b;
}

/** 加碼：投票那幾秒廚房停住，時間整個往後推，鍋子和檯面都留著 */
function overtime(R, g, t) {
  const d = t - g.paused; g.over = 1; g.phase = 'cook'; g.t0 = t; g.until = t + (globalThis.__dur ? 12000 : OVER);
  for (const K of g.k) if (K.ot) { shift(K, d); for (const o of K.ord) { o.t0 += d; o.end += d; } K.back = K.back.map((x) => x + d); for (const k of ['beltAt', 'doorAt', 'auto']) if (K[k] != null) K[k] += d; K.next = t + 300; K.otn = 0; K.need = crew(R, K); for (const p of Object.values(K.P)) p.mt = t; }
}
const freeze = (g, t) => { for (const K of g.k) for (const p of Object.values(K.P)) { stop(K, p, t); if (p.arr != null) { p.pts = posAt(p, t).map((v) => Math.round(v)); p.t0 = t; p.arr = null; } } };
function closing(R, g, t) {
  g.phase = 'close'; g.until = t + 8000; for (const K of g.k) { K.stars.push(K.s); K.log.push([K.money, K.ok, K.miss]); } if (g.k.length > 1) { const [a, b] = g.k; if (a.money !== b.money) (a.money > b.money ? a : b).win++; }
}
function reveal(R, g, t) { // 誰在搞鬼：票數最高的人如果真的拿壞任務，3 分沒收，投中的各得 1 分
  g.phase = 'truth'; g.until = t + 8000;
  for (const K of g.k) if (K.mis) {
    const c = {}; for (const [a, b] of Object.entries(K.gv)) if (R.on(a)) c[b] = (c[b] || 0) + 1; const top = Math.max(0, ...Object.values(c)), who = Object.keys(c).filter((p) => c[p] === top);
    K.truth = K.ps.filter((p) => K.mis[p]).map((p) => { const k = K.mis[p].a[K.mis[p].v ?? 0], M = MIS[k], n = K.ns[p]?.[M.k] || 0, ok = M.to ? n >= M.to : n === 0, bad = M.p > 1, got = bad && who.includes(p); return { p, k, ok, got, v: c[p] || 0, pt: ok && !got ? M.p : 0 }; });
    for (const [a, b] of Object.entries(K.gv)) { const x = K.truth.find((q) => q.p === b), me = K.truth.find((q) => q.p === a); if (x?.got && me) { me.pt++; me.hit = 1; } } for (const x of K.truth) K.pts[x.p] = (K.pts[x.p] || 0) + x.pt;
  }
}
function leave(R, g, t) { // 離開這一晚：收工，或挑升級再開下一晚
  if (g.at + 1 >= g.nights.length) return end(R, g); g.phase = 'shop'; g.until = t + 20000;
  for (const K of g.k) { const n = K.stars.at(-1) > 0 ? 1 : 2; K.shop = { a: R.shuffle(Object.keys(UPS).filter((u) => !has(K, u))).slice(0, n + 2), n, v: {} }; }
}
function phase(R, g, t) {
  if (g.phase === 'ready') return startNight(R, g, t);
  if (g.phase === 'cook') {
    freeze(g, t); if (g.over) { for (const K of g.k) if (K.ot) { const win = K.otn >= K.need; K.s += win ? 1 : -1; K.gold[g.at] = win ? 1 : -1; } return closing(R, g, t); }
    calm(R, g, t); g.evs = []; g.paused = t; for (const K of g.k) { K.s = K.goal.filter((x) => K.money >= x).length; K.tk = null; K.fog = 0; } if (!g.k.some((K) => K.s > 1)) return closing(R, g, t); g.phase = 'bet'; g.until = t + 8000; return;
  }
  if (g.phase === 'bet') { for (const K of g.k) K.ot = K.s > 1 && crewOf(R, K).filter((p) => K.bet[p]).length > crew(R, K) / 2 ? 1 : 0; return g.k.some((K) => K.ot) ? overtime(R, g, t) : closing(R, g, t); }
  if (g.phase === 'close') { if (!g.k.some((K) => K.mis)) return leave(R, g, t); g.phase = 'ghost'; g.until = t + 12000; return; }
  if (g.phase === 'ghost') return reveal(R, g, t); if (g.phase === 'truth') return leave(R, g, t);
  if (g.phase === 'shop') { for (const K of g.k) { const c = {}; for (const [p, v] of Object.entries(K.shop.v)) if (R.on(p)) for (const u of v) c[u] = (c[u] || 0) + 1; K.neu = [...K.shop.a].sort((a, b) => (c[b] || 0) - (c[a] || 0)).slice(0, K.shop.n); K.ups.push(...K.neu); } g.at++; g.night = g.nights[g.at]; openNight(R, g, t); }
}

function end(R, g) {
  const s = {}, bonus = {}, notes = [], all = {}; for (const K of g.k) { for (const [id, x] of Object.entries(K.st)) { all[id] = x; s[id] = K.total; } Object.assign(bonus, K.pts); }
  const best = Object.entries(bonus).sort((a, b) => b[1] - a[1])[0]; if (best?.[1] > 0) notes.push(`秘密任務最高分：{${best[0]}}，${best[1]} 分`);
  for (const [k, n, u] of [['chop', '切菜王', '份'], ['serve', '出餐王', '盤'], ['wash', '洗碗王', '個'], ['fire', '消防隊長', '次']]) { const w = Object.entries(all).sort((a, b) => b[1][k] - a[1][k])[0]; if (w && w[1][k] > 0) { notes.push(`${n}：{${w[0]}}（${w[1][k]} ${u}）`); R.stat(w[0], 'hands', 4); } }
  if (g.k.length > 1) {
    const [a, b] = g.k; R.finish(s, { unit: '元', bonus, extra: { title: a.total === b.total ? '兩攤打平！' : `${a.total > b.total ? '紅' : '藍'}攤賺比較多！`, notes: [`紅攤 $${a.total}，藍攤 $${b.total}`, ...notes] } });
  } else { const K = g.k[0], n = K.stars.reduce((a, b) => a + b, 0), m = g.nights.length * 3, q = n / m; R.finish(s, { coop: q > 0.85 ? 5 : q > 0.6 ? 4 : q > 0.35 ? 3 : 2, unit: '元', bonus, extra: { good: q > 0.5, title: q > 0.85 ? '夜市傳奇！' : q > 0.6 ? '生意超好！' : q > 0.35 ? '勉強打平' : '還是回去上班吧', notes: [`${g.nights.length} 晚共拿 ${n} 顆星，賺了 $${K.total}`, ...notes] } }); }
}

export default {
  min: 1, opts: { len: [3, 2], lv: [1, 2, 3], mis: [1, 0] },
  start(R, g) {
    const ps = R.shuffle(g.ps), two = ps.length >= 6; g.nights = g.opt.len === 2 ? [0, 3] : [0, R.rand() < 0.5 ? 1 : 2, 3]; g.at = 0; g.night = g.nights[0]; g.durs = LONG[g.nights.length].map((d) => globalThis.__dur || d); g.bag = R.shuffle(Object.keys(EV)); g.flip = 0; // __dur、__ev 只給測試用
    g.seq = NIGHTS.map((N) => { const out = []; while (out.length < 80) for (const r of R.shuffle(N.menu)) out.push([r, Math.round(R.rand() * 100) / 100, Math.round(R.rand() * 100) / 100]); return out; });
    g.k = (two ? [ps.filter((_, i) => i % 2 === 0), ps.filter((_, i) => i % 2)] : [ps]).map((p) => ({ ps: p, ups: [], neu: [], st: {}, ns: {}, stars: [], gold: [], log: [], pts: {}, total: 0, win: 0, door: '' }));
    link(g); openNight(R, g, R.now());
  },
  late(R, g, pid) { if (g.ps.includes(pid)) return; g.ps.push(pid); const K = [...g.k].sort((a, b) => crew(R, a) - crew(R, b))[0]; K.ps.push(pid); if (K.mis) dealt(R, K, pid); spawnAt(K, pid, NIGHTS[g.night].spawn[K.ps.length % 5], R.now()); setDoors(R, g, K); },
  gone(R, g, pid) { const K = g.k.find((k) => k.ps.includes(pid)); if (!K?.P?.[pid]) return; const p = K.P[pid]; stop(K, p, R.now()); if (p.hold?.p) K.clean++; p.hold = null; p.arr = null; setDoors(R, g, K); if (g.ev?.k === 'dark') power(R, g, K, R.now()); this.ready(R, g, R.now()); },
  /** 大家都選好就不用等時間到 */
  ready(R, g, now) { const all = (f) => g.k.every((K) => crewOf(R, K).every((p) => f(K, p))); if ((g.phase === 'bet' && all((K, p) => K.s < 2 || K.bet[p] != null)) || (g.phase === 'ghost' && all((K, p) => !K.mis || K.gv[p])) || (g.phase === 'shop' && all((K, p) => K.shop.v[p]?.length === K.shop.n))) g.until = Math.min(g.until, now + 1500); },
  act(R, g, pid, m) {
    link(g); const now = R.now(); this.tick(R, g, now); if (R.s.phase !== 'play') return;
    const K = g.k.find((k) => k.ps.includes(pid)), p = K?.P[pid];
    if (m.k === 't' && p && g.phase === 'cook' && !(g.over && !K.ot) && Number.isInteger(m.c) && m.c >= 0 && m.c < W * H) {
      const t = Math.max(p.mt, now - 450, Math.min(now, Number(m.at) || now)); p.mt = t; stop(K, p, t);
      if (!step(K, p, m.c, t)) { const [x, y] = posAt(p, t); p.pts = [Math.round(x), Math.round(y)]; p.t0 = t; p.arr = null; say(p, '走不過去'); } if (g.ev?.k === 'dark') power(R, g, K, t); this.tick(R, g, now);
    }
    if (!K) return; const yes = (q) => K.ps.includes(q) && q !== pid;
    if (m.k === 'mis' && g.phase === 'ready' && K.mis?.[pid] && (m.i === 0 || m.i === 1)) K.mis[pid].v = m.i;
    if (m.k === 'tk' && g.phase === 'cook' && K.tk?.by === pid && Object.hasOwn(SAB, m.x)) prank(R, g, K, m.x, now);
    if (m.k === 'bet' && g.phase === 'bet' && K.s > 1) K.bet[pid] = m.v ? 1 : 0; if (m.k === 'ghost' && g.phase === 'ghost' && K.mis && yes(m.to)) K.gv[pid] = m.to;
    if (m.k === 'up' && g.phase === 'shop' && K.shop.a.includes(m.u)) { const v = K.shop.v[pid] || []; K.shop.v[pid] = v.includes(m.u) ? v.filter((x) => x !== m.u) : [...v, m.u].slice(-K.shop.n); }
    this.ready(R, g, now);
  },
  wake(R, g) { link(g); return next(R, g)[0]; },
  tick(R, g, now) { link(g); for (let n = 0; n < 500 && R.s.phase === 'play'; n++) { const [t, f] = next(R, g); if (t > now) return; f(t); } },
  view(R, g, pid) {
    link(g); let T = g.k.findIndex((k) => k.ps.includes(pid)); if (T < 0) T = g.k.length > 1 ? Math.floor(R.now() / 15000) % 2 : 0;
    const K = g.k[T], F = g.k[1 - T], on = K.ps.includes(pid), ph = g.phase, v = { ps: g.ps, team: T, crew: K.ps, phase: ph, night: g.night, flip: g.flip, at: g.at, of: g.nights.length, until: g.until, t0: g.t0, dur: g.over ? OVER : g.dur, ord: K.ord, money: K.money, goal: K.goal, ups: K.ups, neu: K.neu, dirty: K.dirty, clean: K.clean, door: K.door, doorAt: K.doorAt, pay: K.pay || null, lost: K.lost || null, news: K.news, combo: K.combo, run: K.run, stars: K.stars, gold: K.gold, log: K.log, foe: F ? { money: F.money, total: F.total, log: F.log, ot: F.ot, s: ph === 'bet' ? F.s : null } : null, total: K.total, two: g.k.length > 1,
      ev: g.ev ? { ...g.ev, who: g.ev.who[T] || null } : null, off: K.off, star: K.star, fog: K.fog || 0, tk: K.tk, over: g.over, ot: K.ot, otn: K.otn || 0, need: K.need || crew(R, K), s: K.s || 0, bet: ph === 'bet' ? K.bet : null, shop: ph === 'shop' ? K.shop : null, mis: (on && K.mis?.[pid]) || null, ns: on && K.mis ? K.ns[pid] : null, hasMis: !!K.mis, gv: ph === 'ghost' ? { me: K.gv[pid] || null, n: Object.keys(K.gv).length } : null, truth: ph === 'truth' ? K.truth : null, pts: ph === 'truth' ? K.pts : null, msg: K.P[pid]?.msg || null };
    [...K.map].forEach((ch, i) => { if (ch !== '.' && !'12D#$xkd'.includes(ch) && !CRATE[ch]) v['c' + i] = K.cells[i] || null; });
    for (const p of Object.values(K.P)) v['p_' + p.id] = R.s.players[p.id] ? { id: p.id, pts: p.pts, t0: p.t0, sp: p.sp, hold: p.hold, busy: p.busy, to: p.arr != null || p.busy ? p.to : null } : null;
    return v;
  },
};
// 存檔還原後補回地圖
function link(g) { for (const K of g.k) if (!K.map) Object.defineProperty(K, 'map', { get: () => mapOf(g.night, g.flip), configurable: true }); }
