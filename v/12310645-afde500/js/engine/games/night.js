// 史萊姆夜市：合作經營攤位。點一下檯子，史萊姆就走過去做該做的事。
// 六人以上分成兩隊，各顧一攤，比誰賺得多。時間相關的事都用「幾點發生」記錄，手機自己補動畫。
export const W = 7, H = 9;
export const ING = {
  scal: { n: '蔥', cut: 1 }, egg: { n: '蛋', cook: 'pan' }, cab: { n: '高麗菜', cut: 1, cook: 'pan' }, pork: { n: '豬肉', cut: 1, cook: 'pan' },
  nood: { n: '麵', cook: 'pot' }, chick: { n: '雞排', cut: 1, cook: 'fry' }, tea: { n: '奶茶' }, pearl: { n: '珍珠', cook: 'pot' },
};
export const DISH = {
  egg: { n: '蔥蛋', c: ['egg', 'scal'], $: 45 }, cab: { n: '炒高麗菜', c: ['cab'], $: 35 }, chick: { n: '大雞排', c: ['chick'], $: 45 },
  nood: { n: '肉絲炒麵', c: ['nood', 'pork', 'scal'], $: 80 }, boba: { n: '珍珠奶茶', c: ['tea', 'pearl'], $: 45 }, set: { n: '跨年拼盤', c: ['chick', 'cab', 'egg'], $: 105 },
};
export const KIND = { p: 'pan', o: 'pot', f: 'fry' }, KNAME = { pan: '炒鍋', pot: '湯鍋', fry: '炸鍋' };
export const CRATE = { S: 'scal', E: 'egg', C: 'cab', M: 'pork', N: 'nood', K: 'chick', T: 'tea', Q: 'pearl' };
const COOK = { pan: 6000, pot: 8000, fry: 7000 }, CHOP = 2200, WASH = 1900, OUT = 2300, BURN = 9000, FIRE = 7000, SPREAD = 9000;
const DIR = { '>': 1, '<': -1, v: W, '^': -W }, DOOR = 12000, BELT = 650, SPEED = 4.3;
export const DUR = 150000;

// . 地板　= 檯面　b 砧板　p 炒鍋　o 湯鍋　f 炸鍋　k 水槽　d 盤架　$ 出餐　x 垃圾桶　>v 輸送帶　12 輪流開的鐵門　D 平常關著的門
export const NIGHTS = [
  { name: '第一晚：試營運', tip: '先熟悉動線，誰切菜、誰顧鍋、誰洗碗，喊一下。', menu: ['egg', 'cab'], spawn: [16, 18, 37, 39, 30],
    map: 'SEC=bb=' + 'p.....d' + 'p.....k' + 'p..=..=' + '=..=..$' + '=..=..$' + 'b..=..=' + 'x.....=' + '=SEC===' },
  { name: '第二晚：隔壁攤', tip: '中間隔著一排檯面，走不過去。左邊備料，右邊下鍋，東西放中間傳。', menu: ['cab', 'nood', 'egg'], spawn: [23, 26, 37, 40, 16],
    map: '=CSN=oo' + 'b..=..o' + 'b..=..p' + 'b..=..p' + 'x..=..p' + '=..=..d' + 'M..D..k' + 'E..=..$' + '=====x$' },
  { name: '第三晚：鐵捲門', tip: '兩邊鐵門每 12 秒輪流開。過不去就把東西丟上輸送帶。', menu: ['chick', 'nood', 'egg'], spawn: [16, 44, 18, 46, 45],
    map: 'KSM=NE=' + 'b.....b' + 'b.....x' + '.......' + '1>>>>>2' + '.......' + 'f.....d' + 'f.....k' + 'ppoo=$$' },
  { name: '第四晚：跨年夜', tip: '全菜單上陣，人潮不會停。撐到倒數！', menu: ['nood', 'chick', 'boba', 'set'], spawn: [16, 19, 37, 40, 23],
    map: 'TKS=NQE' + 'b..1..o' + 'b..v..o' + 'b..v..p' + 'f..v..p' + 'f..v..p' + 'M..v..k' + 'x..2..d' + '=C===$$' },
];
export const UPS = {
  shoe: { n: '藍白拖', d: '大家走路快 25%', k: 0.35 }, knife: { n: '阿嬤的菜刀', d: '切菜快一倍', k: 0.3 }, gas: { n: '快速爐', d: '煮東西快 30%', k: 0.4 },
  coat: { n: '不沾鍋', d: '多 8 秒才會燒焦', k: 0.25 }, wash: { n: '洗碗機', d: '髒盤子自己會洗', k: 0.35 }, plate: { n: '多三個盤子', d: '再也不怕沒盤子', k: 0.2 },
  sign: { n: '霓虹招牌', d: '每道菜多賺 $12', k: 0.4 }, chair: { n: '塑膠椅', d: '客人多等 30%', k: 0.3 }, spray: { n: '自動灑水器', d: '起火兩秒就自己熄', k: 0.2 },
};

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
/** 手上拿著 h，這格 (ch, x) 有沒有用；畫面拿來發亮提示 */
export function useful(menu, ch, x, h, t) {
  if (x?.fire) return true; if (!h) return false;
  const kind = KIND[ch], put = h.p && x?.i && ready(kind ? { i: x.i, s: x.d <= t && t < x.b ? 2 : 0 } : x) && fits(menu, [...h.c, x.i]);
  if (put) return true;
  if (ch === '$') return !!h.p && !!dish(menu, h.c);
  if (ch === 'b') return !x && !!h.i && !h.s && !!ING[h.i].cut;
  if (kind) return !x && !!h.i && ING[h.i].cook === kind && h.s === (ING[h.i].cut ? 1 : 0);
  if (ch === 'd') return ready(h);
  if (CRATE[ch]) return !!h.p && last(CRATE[ch]) === 0 && fits(menu, [...h.c, CRATE[ch]]);
  return !!(x?.p && ready(h) && fits(menu, [...x.c, h.i]));
}

const has = (K, u) => K.ups.includes(u);
const crew = (R, K) => K.ps.filter((p) => R.on(p)).length || 1;
const cooks = (map) => [...map].map((c, i) => (KIND[c] ? i : -1)).filter((i) => i >= 0);
const gap = (g, m) => [19000, 15000, 11500][(g.opt.lv || 2) - 1] / m ** 0.72; // 幾毫秒來一張單

function openNight(R, g, t) {
  const N = NIGHTS[g.night]; g.phase = 'ready'; g.until = t + (g.night ? 6500 : 8000);
  for (const K of g.k) {
    Object.assign(K, { cells: {}, ord: [], on: 0, oid: 0, money: 0, ok: 0, miss: 0, combo: 0, dirty: 0, clean: 4 + (has(K, 'plate') ? 3 : 0), back: [], door: '', doorAt: null, beltAt: null, auto: null, pay: null, lost: null });
    K.P = {}; K.ps.forEach((id, i) => spawnAt(K, id, N.spawn[i % N.spawn.length], t)); setDoors(R, g, K);
    const avg = N.menu.reduce((a, r) => a + DISH[r].$, 0) / N.menu.length, pot = (g.dur / gap(g, crew(R, K))) * avg; K.goal = [0.35, 0.65, 0.95].map((x) => Math.round((pot * x) / 10) * 10);
  }
}
function spawnAt(K, id, c, t) { K.P[id] = { id, pts: xy(c), t0: t, sp: SPEED * (has(K, 'shoe') ? 1.25 : 1), hold: null, busy: null, arr: null, goal: null, mt: t, msg: null }; K.st[id] ??= { chop: 0, serve: 0, wash: 0, fire: 0, burn: 0 }; }

/** 有隔牆的關卡，如果有一邊沒人就把中間的門打開 */
function setDoors(R, g, K) {
  const map = NIGHTS[g.night].map, toggles = map.includes('1'); let d = K.door.replace('D', ''); if (toggles && !d) d = '1';
  if (map.includes('D')) {
    const seen = {}; let n = 0; for (let i = 0; i < map.length; i++) if (map[i] === '.' && seen[i] == null) { const q = [i]; seen[i] = n; while (q.length) for (const k of near(q.pop())) if (map[k] === '.' && seen[k] == null) { seen[k] = n; q.push(k); } n++; }
    const got = new Set(K.ps.filter((id) => R.on(id)).map((id) => { const [x, y] = posAt(K.P[id], R.now()); return seen[Math.round(y) * W + Math.round(x)]; })); if (got.size < n) d += 'D';
  }
  K.door = d;
}

function startNight(R, g, t) {
  g.phase = 'cook'; g.t0 = t; g.until = t + g.dur;
  for (const K of g.k) { const map = NIGHTS[g.night].map; K.next = t + 300; if (map.includes('1')) K.doorAt = t + DOOR; if (has(K, 'wash')) K.auto = t + 4000; for (const p of Object.values(K.P)) { p.mt = t; } }
}

function order(R, g, K, t) {
  if (K.ord.length >= 5) { K.next = t + 2500; return; }
  const [r, j, v] = g.seq[g.night][K.on++ % 80], m = crew(R, K), D = DISH[r], vip = g.night > 0 && v < 0.14;
  const wait = (38000 + 13000 * D.c.length) * (m === 1 ? 1.5 : m === 2 ? 1.25 : 1) * (has(K, 'chair') ? 1.3 : 1) * (vip ? 0.8 : 1);
  K.ord.push({ id: ++K.oid, r, t0: t, end: t + wait, vip }); const late = g.until - t < 40000 ? 0.75 : 1; K.next = t + gap(g, m) * (0.75 + j * 0.5) * late; if (K.on === 1) K.next = t + 4000;
}

const say = (p, m) => { p.msg = [(p.msg?.[0] || 0) + 1, m]; };
function stop(K, p, t) { // 離開手邊的工作，切到一半的進度留著
  const b = p.busy; if (!b) return; p.busy = null; const x = K.cells[b.c];
  if (b.k === 'chop' && x) { x.w = Math.min(0.95, b.w + ((t - b.t0) / (b.end - b.t0)) * (1 - b.w)); x.by = null; }
}

function touch(R, g, K, p, c, t) {
  const N = NIGHTS[g.night], ch = N.map[c], x = K.cells[c], h = p.hold, st = K.st[p.id], menu = N.menu, kind = KIND[ch]; p.mt = t;
  const work = (k, d, o = {}) => { p.busy = { k, c, t0: t, end: t + d, ...o }; };
  const add = (plate, i) => fits(menu, [...plate.c, i]) && plate.c.push(i);
  if (x?.fire) return work('out', OUT);
  if (CRATE[ch]) {
    const i = CRATE[ch];
    if (!h) p.hold = { i, s: 0 }; else if (h.i === i && !h.s) p.hold = null; else if (h.p && last(i) === 0 && add(h, i)) return; else say(p, '手上有東西，先找地方放');
  } else if (ch === 'd') {
    if (!h) { if (K.clean) { K.clean--; p.hold = { p: 1, c: [] }; } else say(p, K.dirty ? '沒有乾淨的盤子，去水槽洗' : '盤子都在外面，等一下'); } else if (h.p && !h.c.length) { K.clean++; p.hold = null; } else if (ready(h) && K.clean && fits(menu, [h.i])) { K.clean--; p.hold = { p: 1, c: [h.i] }; } else say(p, ready(h) ? '沒有乾淨的盤子' : h.p ? '這盤還有東西' : '還沒煮好，不能裝盤');
  } else if (ch === 'k') {
    if (!K.dirty) say(p, '沒有髒盤子'); else if (h) say(p, '先把手上的東西放下'); else work('wash', WASH);
  } else if (ch === '$') {
    if (!h?.p || !h.c.length) return say(p, h?.i ? '要裝盤才能出餐' : '裝好盤再來出餐');
    const r = dish(menu, h.c), o = r && K.ord.filter((q) => q.r === r).sort((a, b) => a.end - b.end)[0]; if (!o) return say(p, r ? `現在沒人點${DISH[r].n}` : '這盤還沒做完');
    K.ord.splice(K.ord.indexOf(o), 1); p.hold = null; K.combo++; K.ok++; st.serve++; K.back.push(t + 5000);
    const tip = (o.end - t) / (o.end - o.t0) > 0.5 ? 10 : 0, pay = (DISH[r].$ + tip + Math.min(5, K.combo - 1) * 4 + (has(K, 'sign') ? 12 : 0)) * (o.vip ? 2 : 1); K.money += pay; K.fund += pay; K.total += pay;
    K.pay = [K.ok, pay, r, p.id]; if (!K.ord.length) K.next = Math.min(K.next, t + 900);
  } else if (ch === 'x') { if (!h) say(p, '這裡是垃圾桶'); else if (h.p) h.c = []; else p.hold = null; } else if (ch === 'b') {
    const chop = () => { const w = K.cells[c].w || 0; K.cells[c].by = p.id; work('chop', CHOP * (has(K, 'knife') ? 0.5 : 1) * (1 - w), { w }); };
    if (!x) { if (h?.i && !h.s && ING[h.i].cut) { K.cells[c] = { ...h, w: 0 }; p.hold = null; chop(); } else say(p, !h ? '拿要切的東西過來' : h.i ? (h.s ? '已經處理過了' : `${ING[h.i].n}不用切`) : '盤子不能放砧板'); } else if (x.by && x.by !== p.id) say(p, '有人在切了'); else if (h) say(p, '砧板上有東西'); else chop();
  } else if (kind) {
    if (!x) {
      if (h?.i && ING[h.i].cook === kind && h.s === (ING[h.i].cut ? 1 : 0)) { const d = t + COOK[kind] * (has(K, 'gas') ? 0.7 : 1), b = d + BURN + (has(K, 'coat') ? 8000 : 0); K.cells[c] = { i: h.i, t0: t, d, b, f: b + FIRE }; p.hold = null; } else say(p, !h || h.p ? '鍋子是空的' : h.s === 2 ? '已經煮好了' : ING[h.i].cook !== kind ? (ING[h.i].cook ? `${ING[h.i].n}要用${KNAME[ING[h.i].cook]}` : `${ING[h.i].n}不用煮`) : `${ING[h.i].n}要先切`);
    } else if (t >= x.b) { if (h) say(p, '燒焦了，空手來清'); else work('clean', 1300); } else if (t >= x.d) {
      if (!h) { p.hold = { i: x.i, s: 2 }; K.cells[c] = null; } else if (h.p && add(h, x.i)) K.cells[c] = null; else say(p, h.p ? '這道菜不用加這個' : '鍋子裡有東西，先裝盤');
    } else if (!h || h.p) work('wait', x.d - t); else say(p, '這口鍋還在煮');
  } else { // 檯面和輸送帶
    if (!x && h) { K.cells[c] = h; p.hold = null; } else if (x && !h) { p.hold = x; K.cells[c] = null; } else if (x && h) { if (x.p && ready(h) && add(x, h.i)) p.hold = null; else if (h.p && ready(x) && add(h, x.i)) K.cells[c] = null; else { K.cells[c] = h; p.hold = x; } }
    if (DIR[ch] && K.beltAt == null) K.beltAt = t + BELT;
  }
}

function finishWork(R, g, K, p, t) {
  const b = p.busy, x = K.cells[b.c], st = K.st[p.id]; p.busy = null; p.mt = t;
  if (b.k === 'chop' && x) { p.hold = { i: x.i, s: 1 }; K.cells[b.c] = null; st.chop++; }
  if (b.k === 'wash' && K.dirty) { K.dirty--; K.clean++; st.wash++; if (K.dirty) touch(R, g, K, p, b.c, t); }
  if (b.k === 'out' || b.k === 'clean') { if (x && (x.fire || t >= x.b)) K.cells[b.c] = null; if (b.k === 'out') st.fire++; }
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
  const cs = [...K.map].map((c, i) => (DIR[c] ? i : -1)).filter((i) => i >= 0).reverse(); let more = false;
  for (const i of cs) { const n = i + DIR[K.map[i]]; if (!K.cells[i]) continue; if (DIR[K.map[n]] && !K.cells[n]) { K.cells[n] = K.cells[i]; K.cells[i] = null; } if (DIR[K.map[n]]) more = true; }
  K.beltAt = more ? t + BELT : null;
}

function next(R, g) {
  let b = null; const see = (t, f) => { if (t != null && (!b || t < b[0])) b = [t, f]; };
  see(g.until, (t) => phase(R, g, t));
  if (g.phase === 'cook') for (const K of g.k) {
    for (const p of Object.values(K.P)) { if (p.arr != null) see(p.arr, (t) => { p.arr = null; if (p.goal != null) touch(R, g, K, p, p.goal, t); }); if (p.busy) see(p.busy.end, (t) => finishWork(R, g, K, p, t)); }
    for (const [c, x] of Object.entries(K.cells)) if (x?.fire) see(x.sp, (t) => { if (has(K, 'spray')) { K.cells[c] = null; return; } x.sp = t + SPREAD; const n = near(+c).find((i) => KIND[K.map[i]] && !K.cells[i]?.fire); if (n != null) K.cells[n] = { fire: 1, t0: t, sp: t + SPREAD }; }); else if (x?.f) see(x.f, (t) => { K.cells[c] = { fire: 1, t0: t, sp: t + (has(K, 'spray') ? 2000 : SPREAD) }; });
    for (const o of K.ord) see(o.end, () => { K.ord.splice(K.ord.indexOf(o), 1); K.miss++; K.combo = 0; const f = Math.min(K.money, 10); K.money -= f; K.fund = Math.max(0, K.fund - f); K.total -= f; K.lost = [K.miss, o.r]; });
    see(K.next, (t) => order(R, g, K, t)); see(K.back[0], () => { K.back.shift(); K.dirty++; }); see(K.beltAt, (t) => belts(K, t)); see(K.doorAt, (t) => toggle(K, t));
    see(K.auto, (t) => { K.auto = t + 4000; if (K.dirty && !Object.values(K.P).some((p) => p.busy?.k === 'wash')) { K.dirty--; K.clean++; } });
  }
  return b;
}

function phase(R, g, t) {
  if (g.phase === 'ready') startNight(R, g, t);
  else if (g.phase === 'cook') {
    g.phase = 'close'; g.until = t + 8000;
    for (const K of g.k) { K.stars.push(K.goal.filter((x) => K.money >= x).length); K.log.push([K.money, K.ok, K.miss]); for (const p of Object.values(K.P)) { p.busy = null; p.arr = null; } }
    if (g.k.length > 1) { const [a, b] = g.k; if (a.money !== b.money) (a.money > b.money ? a : b).win++; }
  } else if (g.phase === 'close') {
    if (g.night + 1 >= g.nights.length) return end(R, g);
    g.phase = 'shop'; g.until = t + 30000; const pool = R.shuffle(Object.keys(UPS));
    for (const K of g.k) { K.rdy = []; K.shop = pool.filter((u) => !has(K, u)).slice(0, 4).map((u) => ({ u, $: Math.round((UPS[u].k * K.goal[1] * 2.6) / 10) * 10, v: [] })); }
  } else if (g.phase === 'shop') { g.at++; g.night = g.nights[g.at]; openNight(R, g, t); }
}

function end(R, g) {
  const s = {}, top = (K, k) => Object.entries(K.st).sort((a, b) => b[1][k] - a[1][k])[0], notes = [];
  const all = {}; for (const K of g.k) for (const [id, x] of Object.entries(K.st)) { all[id] = x; s[id] = K.total; }
  for (const [k, n, u] of [['chop', '切菜王', '份'], ['serve', '出餐王', '盤'], ['wash', '洗碗王', '個'], ['fire', '消防隊長', '次']]) { const w = Object.entries(all).sort((a, b) => b[1][k] - a[1][k])[0]; if (w && w[1][k] > 0) { notes.push(`${n}：{${w[0]}}（${w[1][k]} ${u}）`); R.stat(w[0], 'hands', 4); } }
  if (g.k.length > 1) {
    const [a, b] = g.k; R.finish(s, { unit: '元', extra: { title: a.total === b.total ? '兩攤打平！' : `${a.total > b.total ? '紅' : '藍'}攤賺比較多！`, notes: [`紅攤 $${a.total}，藍攤 $${b.total}`, ...notes] } });
  } else { const K = g.k[0], n = K.stars.reduce((a, b) => a + b, 0), m = g.nights.length * 3, q = n / m; R.finish(s, { coop: q > 0.85 ? 5 : q > 0.6 ? 4 : q > 0.35 ? 3 : 2, unit: '元', extra: { good: q > 0.5, title: q > 0.85 ? '夜市傳奇！' : q > 0.6 ? '生意超好！' : q > 0.35 ? '勉強打平' : '還是回去上班吧', notes: [`${g.nights.length} 晚共拿 ${n} / ${m} 顆星，賺了 $${K.total}`, ...notes] } }); }
}

export default {
  min: 1, opts: { len: [2, 4], lv: [1, 2, 3] },
  start(R, g) {
    const ps = R.shuffle(g.ps), two = ps.length >= 6; g.nights = g.opt.len === 2 ? [0, 2] : [0, 1, 2, 3]; g.at = 0; g.night = g.nights[0]; g.dur = globalThis.__dur || DUR; // __dur 只給測試縮短時間用
    g.seq = NIGHTS.map((N) => { const out = []; while (out.length < 80) for (const r of R.shuffle(N.menu)) out.push([r, Math.round(R.rand() * 100) / 100, Math.round(R.rand() * 100) / 100]); return out; });
    g.k = (two ? [ps.filter((_, i) => i % 2 === 0), ps.filter((_, i) => i % 2)] : [ps]).map((p) => ({ ps: p, ups: [], st: {}, stars: [], log: [], fund: 0, total: 0, win: 0, door: '' }));
    openNight(R, g, R.now()); for (const K of g.k) Object.defineProperty(K, 'map', { get: () => NIGHTS[g.night].map, configurable: true });
  },
  late(R, g, pid) { if (g.ps.includes(pid)) return; g.ps.push(pid); const K = [...g.k].sort((a, b) => crew(R, a) - crew(R, b))[0]; K.ps.push(pid); spawnAt(K, pid, NIGHTS[g.night].spawn[K.ps.length % 5], R.now()); setDoors(R, g, K); },
  gone(R, g, pid) { const K = g.k.find((k) => k.ps.includes(pid)); if (!K?.P?.[pid]) return; const p = K.P[pid]; stop(K, p, R.now()); if (p.hold?.p) K.clean++; p.hold = null; p.arr = null; setDoors(R, g, K); if (g.phase === 'shop') this.act(R, g, null, { k: 'chk' }); },
  act(R, g, pid, m) {
    link(g); const now = R.now(); this.tick(R, g, now); if (R.s.phase !== 'play') return;
    const K = g.k.find((k) => k.ps.includes(pid)), p = K?.P[pid];
    if (m.k === 't' && p && g.phase === 'cook' && Number.isInteger(m.c) && m.c >= 0 && m.c < W * H) {
      const t = Math.max(p.mt, now - 450, Math.min(now, Number(m.at) || now)); p.mt = t; stop(K, p, t);
      if (!step(K, p, m.c, t)) { const [x, y] = posAt(p, t); p.pts = [Math.round(x), Math.round(y)]; p.t0 = t; p.arr = null; say(p, '走不過去'); } this.tick(R, g, now);
    }
    if (g.phase === 'shop') {
      if (m.k === 'buy' && K) { const q = K.shop.find((s) => s.u === m.u); if (q && !q.got && q.$ <= K.fund) { q.v = q.v.includes(pid) ? q.v.filter((x) => x !== pid) : [...q.v, pid]; if (q.v.length >= Math.ceil(crew(R, K) / 2)) { q.got = 1; K.fund -= q.$; K.ups.push(q.u); } } }
      if (m.k === 'rdy' && K && !K.rdy.includes(pid)) K.rdy.push(pid);
      if (g.k.every((k) => k.ps.every((id) => !R.on(id) || k.rdy.includes(id)))) phase(R, g, now);
    }
  },
  wake(R, g) { link(g); return next(R, g)[0]; },
  tick(R, g, now) { link(g); for (let n = 0; n < 500 && R.s.phase === 'play'; n++) { const [t, f] = next(R, g); if (t > now) return; f(t); } },
  view(R, g, pid) {
    link(g); let T = g.k.findIndex((k) => k.ps.includes(pid)); if (T < 0) T = g.k.length > 1 ? Math.floor(R.now() / 15000) % 2 : 0;
    const K = g.k[T], F = g.k[1 - T], v = { ps: g.ps, team: T, crew: K.ps, phase: g.phase, night: g.night, at: g.at, of: g.nights.length, until: g.until, t0: g.t0, dur: g.dur, ord: K.ord, money: K.money, goal: K.goal, fund: K.fund, ups: K.ups, dirty: K.dirty, clean: K.clean, door: K.door, doorAt: K.doorAt, pay: K.pay || null, lost: K.lost || null, combo: K.combo, stars: K.stars, log: K.log, foe: F ? { money: F.money, total: F.total, log: F.log } : null, total: K.total, shop: g.phase === 'shop' ? K.shop : null, rdy: g.phase === 'shop' ? K.rdy : null, msg: K.P[pid]?.msg || null };
    [...K.map].forEach((ch, i) => { if (ch !== '.' && !'12D#$xkd'.includes(ch) && !CRATE[ch]) v['c' + i] = K.cells[i] || null; });
    for (const p of Object.values(K.P)) v['p_' + p.id] = R.s.players[p.id] ? { id: p.id, pts: p.pts, t0: p.t0, sp: p.sp, hold: p.hold, busy: p.busy, to: p.arr != null || p.busy ? p.to : null } : null;
    return v;
  },
};
// 存檔還原後補回地圖
function link(g) { for (const K of g.k) if (!K.map) Object.defineProperty(K, 'map', { get: () => NIGHTS[g.night].map, configurable: true }); }
