// 史萊姆末班車的乘客：誰長什麼樣子、幾點走到哪裡、這一站的正確答案。
// 全部由種子算出來，所以每支手機看到的乘客都一樣，不用一直傳位置。純邏輯，畫面在 games/train.js，規則在 train.js。
// 單位：一節車廂長 CL，乘客寬約 1。x 從車尾到車頭，z 是深度：0 靠窗、1 靠鏡頭，小於 0 是車外的月台。

export const CL = 12, DOORS = [3, 9], HALF = 0.85, SEATS = [1.2, 4.9, 6, 7.1, 10.8];
const { max, min, abs, round, floor } = Math, clamp = (v, a, b) => max(a, min(b, v));

/** 每一段。cars 幾節車廂、m 乘客數、ms 數多久、ans 答案範圍、walk 幾成的人會走動、sp 走多快；
 *  stop 停靠的時間、dark 熄燈的時間、brake 緊急煞車、bags 史萊姆造型的行李箱、x 分數倍率、many 一次數三種 */
export const LEGS = [
  { n: '先數數看', to: '學校', tip: '有人會走來走去，別數兩次。頭上有名字的是玩家，不算！', cars: 3, m: 25, ms: 26000, ans: [6, 10], walk: 0.35, sp: 2 },
  { n: '有人上下車', to: '夜市', tip: '中途會停一站。要數的是關門以後還在車上的。', cars: 3, m: 27, ms: 38000, ans: [7, 11], walk: 0.4, sp: 2.2, stop: [12000, 22000], via: '菜市場', out: 8, in: 10 },
  { n: '進隧道，燈壞了', to: '水族館', tip: '只看得到自己旁邊。行李箱和窗戶上的倒影都不算！', cars: 4, m: 33, ms: 38000, ans: [7, 11], walk: 0.4, sp: 2.1, dark: [4500, 1e9], bags: 7 },
  { n: '一次數三種', to: '美術館', tip: '三種都要數，到站才知道考哪一種。', cars: 4, m: 33, ms: 38000, ans: [5, 11], walk: 0.45, sp: 2.3, many: 1 },
  { n: '全車大混亂', to: '終點站', tip: '會緊急煞車，帽子會飛到別人頭上！這站分數加倍。', cars: 5, m: 45, ms: 52000, ans: [9, 15], walk: 0.75, sp: 3.3, brake: 11000, stop: [24000, 33500], via: '廟口', out: 9, in: 12, bags: 6, dark: [40000, 47000], x: 2 },
];
/** 長度：1 短（三段）、2 長（五段） */
export const PLAN = { 1: [0, 2, 4], 2: [0, 1, 2, 3, 4] };

/** 乘客會用到的顏色（避開太像的）和帽子 */
export const CROWD = [0, 1, 2, 3, 4, 5, 9];
const COLOR = { 0: '綠色', 1: '紅色', 2: '藍色', 3: '黃色', 4: '紫色', 5: '粉紅色', 9: '灰色' }, HAT = ['沒戴帽子', '頭上有葉子', '戴皇冠', '綁蝴蝶結', '戴圓頂帽', '戴派對帽', '戴兔耳朵', '戴廚師帽'];

export function dice(seed) {
  let a = seed >>> 0; const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = (n) => floor(f() * n); f.to = (a, b) => a + f() * (b - a); f.pick = (x) => x[f.int(x.length)];
  f.mix = (x) => { const b = [...x]; for (let i = b.length - 1; i > 0; i--) { const j = f.int(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; }; return f;
}

/* ---------- 題目 ----------
   q：{ hat 帽子編號、any 1 有戴 0 沒戴、c 顏色、mask 1 有 0 沒有、tea 1 }，全部符合才算 */
export const fits = (q, p, hat = p.hat) => (q.hat == null || hat === q.hat) && (q.any == null || !!hat === !!q.any) && (q.c == null || p.c === q.c) && (q.mask == null || !!p.mask === !!q.mask) && (q.tea == null || !!p.tea === !!q.tea);
export function words(q) {
  const a = []; if (q.c != null) a.push(COLOR[q.c] + '的'); if (q.hat != null) a.push(HAT[q.hat]); if (q.any != null) a.push(q.any ? '頭上有東西' : '頭上空空'); if (q.mask != null) a.push(q.mask ? '戴口罩' : '沒戴口罩'); if (q.tea) a.push('拿珍奶'); return a.join('，又');
}
function ask(r, i, used) {
  const hat = () => { const o = r.mix([1, 2, 3, 4, 5, 6, 7]).find((h) => !used.has('h' + h)); used.add('h' + o); return { hat: o }; }, col = () => { const o = r.mix(CROWD).find((c) => !used.has('c' + c)); used.add('c' + o); return { c: o }; };
  const side = () => { const o = r.mix([{ mask: 1 }, { tea: 1 }]).find((q) => !used.has(Object.keys(q)[0])) || { mask: 1 }; used.add(Object.keys(o)[0]); return o; };
  if (i === 0) return [r() < 0.6 ? hat() : col()]; if (i === 1) return [side()]; if (i === 2) return [r() < 0.65 ? hat() : col()]; if (i === 3) return [hat(), col(), side()];
  return [r.pick([{ any: 1, mask: 1 }, { any: 1, tea: 1 }, { any: 0, mask: 1 }, { any: 0, tea: 1 }])];
}

/* ---------- 位置 ---------- */
/** 乘客在第 t 毫秒的樣子，寫進 o：x、z、on 在不在、sit 坐著、mv 走動中、d 面向（1 右 -1 左） */
export function where(p, t, o = {}) {
  const k = p.k; o.on = t >= k[0][0] && t < (p.off ?? 1e9); let i = k.length - 1; while (i > 0 && k[i][0] > t) i--;
  const a = k[i], b = k[i + 1]; o.d = a[4]; o.sit = a[3] >= 0; o.mv = false; o.x = a[1]; o.z = a[2];
  if (b && (b[1] !== a[1] || b[2] !== a[2])) { const u = clamp((t - a[0]) / max(1, b[0] - a[0]), 0, 1); o.x += (b[1] - a[1]) * u; o.z += (b[2] - a[2]) * u; o.mv = true; o.sit = false; o.d = b[1] === a[1] ? a[4] : b[1] > a[1] ? 1 : -1; } return o;
}
/** 第 t 毫秒戴哪頂帽子；-1 是帽子正在空中 */
export const hatAt = (p, t) => (p.fly == null || t < p.fly ? p.hat : t < p.land ? (p.hat || p.hat2 ? -1 : 0) : p.hat2);
export const TOSS = 1500; // 帽子在空中多久

/** 排一段路：每個人從哪裡開始、什麼時候走到哪。key 是 [毫秒, x, z, 座位編號或 -1, 面向] */
function route(r, L, pop, sp) {
  const len = L.cars * CL, seat = {}, all = []; for (let c = 0; c < L.cars; c++) for (const s of SEATS) all.push(c * CL + s);
  const free = r.mix(all.map((_, i) => i)), put = []; const open = (x, z) => put.every(([a, b]) => abs(a - x) > 1.05 || abs(b - z) > 0.3);
  const stand = () => { let x = 1, z = 0.5; for (let i = 0; i < 14; i++) { x = r.to(0.8, len - 0.8); z = r.to(0.2, 0.95); if (open(x, z)) break; } put.push([x, z]); return [x, z]; };
  const bags = []; for (const b of L.B || []) { const s = r() < 0.5 && free.length ? free.pop() : -1; if (s >= 0) { seat[s] = 1; bags.push({ ...b, x: all[s], z: 0, sit: 1, d: 1 }); } else { const [x, z] = stand(); bags.push({ ...b, x, z: max(0.25, z), sit: 0, d: r() < 0.5 ? 1 : -1 }); } }
  const quit = new Set(L.stop ? r.mix(pop.filter((p) => !p.in)).slice(0, L.out) : []);
  for (const p of pop) {
    p.k = []; p.off = null; if (p.in) continue;
    if (r() < 0.52 && free.length) { const s = free.pop(); seat[s] = p; p.k.push([-1, all[s], 0, s, r() < 0.5 ? 1 : -1]); } else { const [x, z] = stand(); p.k.push([-1, x, z, -1, r() < 0.5 ? 1 : -1]); }
    p.w = r() < L.walk || p.k[0][3] < 0 && r() < 0.3; p.t = r.to(600, 5200);
  }
  const go = (p, t, x, z, s, v = sp) => { const a = p.k.at(-1), d = max(abs(x - a[1]), abs(z - a[2]) * 2.2), T = round(t + max(260, (d / v) * 1000)); if (t > a[0]) p.k.push([round(t), a[1], a[2], -1, a[4]]); p.k.push([T, x, z, s, x === a[1] ? a[4] : x > a[1] ? 1 : -1]); return T; };
  const leave = (p) => { const s = p.k.at(-1)[3]; if (s >= 0) delete seat[s]; }, spot = (from, far) => { for (let i = 0; i < 8; i++) { const c = [...Array(all.length).keys()].filter((s) => !seat[s] && abs(all[s] - from) < far); if (c.length && r() < 0.35) { const s = r.pick(c); return [all[s], 0, s]; } const x = from + (r() < 0.5 ? -1 : 1) * r.to(3, far); if (x > 0.7 && x < len - 0.7) return [x, r.to(0.2, 0.96), -1]; } return [clamp(from, 1, len - 1), r.to(0.3, 0.9), -1]; };
  const door = (x) => { let b = 0, d = 1e9; for (let c = 0; c < L.cars; c++) for (const q of DOORS) { const e = abs(c * CL + q - x); if (e < d) { d = e; b = c * CL + q; } } return b; };
  // 依時間一步一步排，座位才不會兩個人搶同一個
  const list = pop.filter((p) => !p.in && p.w), [s0, s1] = L.stop || [1e9, 1e9];
  const steps = []; for (const p of list) steps.push([p.t, p]); for (const p of quit) steps.push([s0 - r.to(600, 2600), p, 'out']);
  for (const p of pop) if (p.in) { const q = p.door = r.int(L.cars) * CL + r.pick(DOORS), x = q + r.to(-1.9, 1.9); p.k.push([s0 - 6400, x, -r.to(0.5, 0.95), -1, r() < 0.5 ? 1 : -1]); steps.push([s0 + r.to(2600, 6200), p, 'in']); }
  while (steps.length) {
    let b = 0; for (let i = 1; i < steps.length; i++) if (steps[i][0] < steps[b][0]) b = i; const [t, p, k] = steps.splice(b, 1)[0]; if (t > L.ms) continue;
    if (k === 'out') { const at = max(t, p.k.at(-1)[0]); leave(p); const d = door(where(p, at).x) + r.to(-0.45, 0.45), far = abs(d - p.k.at(-1)[1]), T = go(p, at, d, 0.1, -1, max(sp, (far / max(700, s0 + 2200 - at)) * 1000)), T2 = go(p, max(T, s0 + r.to(300, 1500)), d, -0.4, -1, 1.7); p.off = go(p, T2, clamp(d + (r() < 0.5 ? -1 : 1) * r.to(1.5, 3), 0.5, len - 0.5), -0.85, -1, 2.2); continue; }
    if (k === 'in') { const T = go(p, t, p.door + r.to(-0.4, 0.4), -0.35, -1, 2.4), T2 = go(p, T, p.door + r.to(-0.4, 0.4), 0.2, -1, 2), [x, z, s] = spot(p.door, 7); if (s >= 0) seat[s] = p; const T3 = go(p, T2, x, z, s, max(2, sp)); if (r() < L.walk) steps.push([T3 + r.to(1200, 5000), p]); continue; }
    if (quit.has(p) && t > s0 - 4600) continue; leave(p); const a = p.k.at(-1), [x, z, s] = spot(a[1], 8 + sp * 2); if (s >= 0) seat[s] = p; const T = go(p, t, x, z, s); steps.push([T + r.to(900, 5200) * (2.2 / sp), p]);
  }
  return { bags, s1 };
}

/** 一位乘客。like 有給就照題目做，near 做成很像但不對的 */
function person(r, id, q, like) {
  for (let i = 0; i < 40; i++) {
    const p = { id, c: r.pick(CROWD), hat: r() < 0.3 ? 0 : 1 + r.int(7), mask: +(r() < 0.33), tea: +(r() < 0.28), s: r() }; if (!q) return p;
    if (like) { if (q.c != null) p.c = q.c; if (q.hat != null) p.hat = q.hat; if (q.any === 1 && !p.hat) p.hat = 1 + r.int(7); if (q.any === 0) p.hat = 0; if (q.mask != null) p.mask = q.mask; if (q.tea) p.tea = 1; return p; } if (!fits(q, p)) return p;
  } return { id, c: 0, hat: 0, mask: 0, tea: 0, s: 0.5 };
}

function build(seed, plan, lv) {
  const r = dice(seed), used = new Set(), out = []; let old = [], id = 0;
  for (const [n, i] of plan.entries()) {
    const B = LEGS[i], many = [0.85, 1, 1.18][lv - 1], L = { ...B, i, n: B.n, m: round(B.m * many), sp: B.sp * [0.8, 1, 1.25][lv - 1], ms: B.ms, bags: B.bags ? round(B.bags * many) : 0 }, Q = ask(r, i, used), [lo, hi] = B.ans; L.from = n ? LEGS[plan[n - 1]].to : '廟口前'; let best = null;
    for (let k = 0; k < 80; k++) {
      const rr = dice(seed + 7919 * (i + 1) + k * 104729), want = rr.to(lo, hi + 0.99) / (L.m + ((L.in || 0) - (L.out || 0))), pop = rr.mix(old).slice(0, round(L.m * 0.5)).map((p) => ({ ...p }));
      let nid = id;
      const fill = (o) => { const like = Q.length === 1 && rr() < want * (o?.in ? 1.25 : 1); const p = person(rr, ++nid, Q.length === 1 ? Q[0] : null, like); if (Q.length > 1) { Q.forEach((q) => { if (rr() < 0.17) { if (q.c != null) p.c = q.c; if (q.hat != null) p.hat = q.hat; } }); } return { ...p, ...o }; };
      while (pop.length < L.m) pop.push(fill()); for (let j = 0; j < (L.in || 0); j++) pop.push(fill({ in: 1 }));
      // 行李箱做得跟題目要找的一樣，才會騙到人
      const P = { ...L, B: Array.from({ length: L.bags }, (_, j) => { const b = person(rr, 'b' + j, null); if (j < L.bags * 0.7) { const q = Q[0]; if (q.c != null) b.c = q.c; if (q.hat != null) b.hat = q.hat; if (q.any === 1 && !b.hat) b.hat = 1 + rr.int(7); if (q.any === 0) b.hat = 0; } return { ...b, mask: 0, tea: 0 }; }) }, { bags } = route(rr, P, pop, L.sp);
      if (L.brake) { // 帽子飛起來，落到別人頭上
        const on = pop.filter((p) => where(p, L.brake).on && !p.in), from = rr.mix(on.filter((p) => p.hat)), bald = rr.mix(on.filter((p) => !p.hat)), move = from.slice(0, round(from.length * 0.7)), to = rr.mix([...move, ...bald.slice(0, round(bald.length * 0.7))]).slice(0, move.length);
        for (const p of [...move, ...to]) { p.fly = L.brake + 150; p.land = p.fly + TOSS; p.hat2 = 0; } move.forEach((p, j) => { to[j].hat2 = p.hat; p.to = to[j].id; });
      }
      const end = pop.filter((p) => where(p, L.ms).on), ids = Q.map((q) => end.filter((p) => fits(q, p, hatAt(p, L.ms))).sort((a, b) => where(a, L.ms).x - where(b, L.ms).x).map((p) => p.id)), bad = ids.reduce((s, a) => s + max(0, lo - a.length) + max(0, a.length - hi), 0);
      const d0 = Q.length === 1 && L.stop ? pop.filter((p) => fits(Q[0], p) && p.off).length : 9, cost = bad + (L.stop && d0 < 2 ? 1 : 0);
      if (!best || cost < best.cost) best = { cost, pop, bags, ids, nid }; if (!cost) break;
    }
    id = best.nid; old = best.pop.filter((p) => where(p, L.ms).on).map(({ id, c, hat, mask, tea, s, hat2, fly }) => ({ id, c, hat: fly != null ? hat2 : hat, mask, tea, s }));
    out.push({ ...L, q: Q, pop: best.pop, bags: best.bags, ids: best.ids, len: L.cars * CL });
  }
  return out;
}
let memo = ['', null];
/** 整趟車。同一個種子算出來的都一樣，算過就記著 */
export function trip(seed, len, lv) { const k = [seed, len, lv].join(); if (memo[0] !== k) memo = [k, build(seed, PLAN[len] || PLAN[2], lv)]; return memo[1]; }

/* ---------- 車子怎麼開 ---------- */
const V = 15, SLOW = 3200; // 平常一秒幾格、煞車和起步要多久
/** 停靠時離停好還差幾格（進站前是正的，離站後是負的）；沒有要停回傳 null */
export function gap(L, t) { if (!L.stop) return null; const [a, b] = L.stop; if (t < a - SLOW || t > b + SLOW) return null; if (t < a) { const u = (a - t) / SLOW; return (V * SLOW / 2000) * u * u; } if (t <= b) return 0; const u = (t - b) / SLOW; return -(V * SLOW / 2000) * u * u; }
/** 離停靠站還有幾格，過站以後是負的。跟 gap 不同，還在全速開的時候也算，月台才會從遠處滑進來 */
export function ahead(L, t) { if (!L.stop) return null; const [a, b] = L.stop, G = (V * SLOW) / 2000; return t < a - SLOW ? G + (V * (a - SLOW - t)) / 1000 : t > b + SLOW ? -G - (V * (t - b - SLOW)) / 1000 : gap(L, t); }
/** 開了多遠，窗外的風景用 */
export function dist(L, t) { const full = (a, b) => ((b - a) / 1000) * V, h = (V * SLOW) / 2000; if (!L.stop || t < L.stop[0] - SLOW) return full(0, t); const [a, b] = L.stop, d0 = full(0, a - SLOW) + h; if (t <= b + SLOW) return d0 - gap(L, t); return d0 + h + full(b + SLOW, t); }
/** 車門開多大，0 到 1 */
export const doors = (L, t) => (!L.stop ? 0 : clamp(min((t - L.stop[0] - 250) / 600, (L.stop[1] - 300 - t) / 600), 0, 1));
/** 有多暗，0 到 1。隧道裡的燈每 4.6 秒掃過去一次 */
export function dark(L, t) { if (!L.dark || t < L.dark[0]) return 0; const k = clamp((t - L.dark[0]) / 700, 0, 1) * clamp((L.dark[1] - t) / 600, 0, 1), w = (t - L.dark[0]) % 4600; return k * (w > 3900 ? 0.45 + 0.55 * abs((w - 4250) / 350) : 1); }
