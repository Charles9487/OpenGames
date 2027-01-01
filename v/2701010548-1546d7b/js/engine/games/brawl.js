// 史萊姆打群架。大亂鬥（g.free）：每個人好幾條命，打到剩一幫。闖四關：巷口搶小弟、菜市場搶炸雞、公園一起打里長、頂樓最後一戰。命或小弟用完又被打倒，就變對方的小弟繼續打。
// 大亂鬥就是用最後一戰的規則（seg 3），p.n 是剩下幾條命，g.map 是在哪裡打。
// 一起打魔王（g.co）用公園那關的規則（seg 2，打不到自己人），g.bi 是第幾隻，g.life 是大家一共還有幾條命。
// 每隻史萊姆怎麼動、打到誰，由手機自己算（brawl-sim.js）。這裡管大家要一致的事：血、小弟、地上的東西、誰抓著誰、里長、哪一幫贏。
import { DEEP, HP, EN, HIT, ITEM, SKILL, SHOT, ROW, ROLE, SHOUT, TRUCKMS, wide, bounds, energy, foe, airtime, itemAt, shotAt, firm, spawn, can, bossAt, BOSSES } from '../../brawl-sim.js';

export const PICK = 30000, READY = 4500, GAP = 5500, SHOW = 8500, DOWN = 3000, SEATS = 4, TIP = 90, FREE = 420000, LIVES = 6, SOFT = 0.34, HUNT = 180000;
export const SEG = [
  { n: '巷口', ms: 72000, t: '搶小弟', d: '把人打倒，他的小弟會跑掉一半，誰撿到算誰的。' },
  { n: '菜市場', ms: 75000, t: '搶炸雞桶', d: '抱著炸雞桶，小弟會一直跑來找你。可是抱著不能打人。' },
  { n: '公園', ms: 80000, t: '大家一起打里長', d: '里長嫌你們太吵。這關打不到自己人，打里長越多，小弟越多。' },
  { n: '頂樓', ms: 125000, t: '最後一戰', d: '被打倒會跑掉幾個小弟。小弟跑光又被打倒，就變成對方的小弟。' },
];
const { max, min, abs, sign, round, floor, ceil, hypot, sin, cos } = Math, clamp = (v, a, b) => max(a, min(b, v)), num = (v, d = 0) => (Number.isFinite(+v) ? +v : d);
const RAIN = [['melon', 4], ['crate', 3], ['chair', 4], ['broom', 3], ['slip', 3], ['bang', 3], ['boba', 2], ['soda', 2]];
/** 最後一戰被打倒一次跑掉幾個小弟，越後面越多 */
export const cost = (g, t) => g.free ? 1 : 3 + floor(max(0, t - g.t0) / 14000);
export const gang = (g, s) => g.ps.filter((p) => g.side[p] === s && g.P[p] && !g.P[p].off);
export const sides = (g) => [...new Set(g.ps.filter((p) => !g.P[p].off).map((p) => g.side[p]))];
/** 一幫的人數：老大、小弟和跟班全部加起來。大亂鬥是這一幫總共剩幾條命 */
export const crew = (g, s) => gang(g, s).reduce((a, p) => a + 1 + g.P[p].n, 0);

const where = (R, g, id) => { const d = R.env.spot?.(id), p = g.P[id]; return Array.isArray(d) && d[0] >= p.born && d.length >= 4 ? [clamp(num(d[1]), 0, g.w), clamp(num(d[2]), 0, DEEP), max(0, num(d[3]))] : [...p.at, 0]; };
const live = (g) => g.ps.filter((p) => g.P[p] && !g.P[p].off);
function item(R, g, k, x, y, t) { const id = 'i' + ++g.nid, [lo, hi] = bounds(g, t); g.it[id] = { id, k, x: +clamp(x, lo, hi).toFixed(2), y: +clamp(y, 0.1, DEEP - 0.1).toFixed(2), t, u: ITEM[k].left || 1, by: null, fl: null }; return id; }
const roll = (R) => { let r = R.rand() * RAIN.reduce((a, b) => a + b[1], 0); for (const [k, w] of RAIN) if ((r -= w) < 0) return k; return 'melon'; };
/** 小弟散落在地上，等人撿 */
function strew(R, g, x, y, n, t) { const [lo, hi] = bounds(g, t); for (let i = 0; i < n; i++) { const a = R.rand() * 6.28, r = 1 + R.rand() * 1.8; g.run.push({ id: ++g.nid, x: +clamp(x + Math.cos(a) * r, lo, hi).toFixed(2), y: +clamp(y + Math.sin(a) * r * 0.7, 0.1, DEEP - 0.1).toFixed(2), fx: +x.toFixed(2), fy: +y.toFixed(2), t }); } while (g.run.length > 30) g.run.shift(); }

function drop(R, g, id, t) { const p = g.P[id], it = p.hold && g.it[p.hold]; p.hold = null; if (!it) return; const [x, y] = where(R, g, id); Object.assign(it, { by: null, fl: null, x: +x.toFixed(2), y: +clamp(y + 0.3, 0.1, DEEP - 0.1).toFixed(2), t }); }
/** 放開。結冰時被抓的人身上的冰塊（cub）也一起拿掉，不然之後會一直罩著 */
function let_go(g, id) { const p = g.P[id], q = p.car && g.P[p.car]; if (q) { q.up = null; q.cub = 0; } if (p.up && g.P[p.up]) g.P[p.up].car = null; p.car = p.up = null; p.cub = 0; }
function react(p, o) { p.h = { n: (p.h?.n || 0) + 1, vy: 0, ...o, f: o.f || 0 }; }

/** 扣血。o：{ by 誰打的, dmg, k 打到會怎樣, d 往哪邊飛, f 飛多遠 }。回傳有沒有打到 */
function hurt(R, g, id, o, t) {
  const p = g.P[id]; if (!p || p.off || p.st !== 'ok' || t < p.inv || p.up || (g.co && g.beat)) return false; const b = o.by && g.P[o.by], C = ROLE[p.role]; let { k, dmg, f = 0 } = o; if (o.by === 'boss') o = { ...o, by: null }; dmg = max(1, Math.round(dmg * (C?.hard || 1) * (g.free ? SOFT : 1) * 10) / 10); if (k === 'jab') { const same = t - p.ct < 1100; p.cb = same ? p.cb + 1 : 1; p.ct = t; if (t < p.dz) { k = 'fly'; f = 6; dmg += 5; } else k = p.cb >= 3 ? 'dizzy' : 'stag'; }
  if (t < p.ice) { p.ice = 0; if (k !== 'ice') { k = 'fly'; f = max(f, 6); dmg = round(dmg * 1.5); } else return false; }
  if (o.by && b) { p.by = o.by; p.bt = t; b.en = min(EN, energy(b, t) + 5); b.et = t; b.dealt += dmg; } p.en = min(EN, energy(p, t) + 3); p.et = t; p.hp = Math.round((p.hp - dmg) * 10) / 10; let_go(g, id);
  if (p.hp <= 0) { down(R, g, id, { ...o, f: max(6, f) }, t); return true; }
  if (k === 'stag' && C?.firm && p.cb < 2) k = 'nudge'; if (k !== 'stag' && k !== 'nudge') drop(R, g, id, t); p.dz = k === 'dizzy' ? t + 1900 : 0; p.burn = k === 'burn' ? t + 1700 : k === 'stag' || k === 'nudge' ? p.burn : 0; p.ice = k === 'ice' ? t + 2300 : 0; if (k === 'burn') p.bd = o.bd || 0; if (k === 'dizzy') p.cb = 0;
  if (k === 'fly' || k === 'up') { p.inv = t + (k === 'up' ? 1900 : 1500); p.cb = 0; } react(p, { k, d: o.d, f, vy: o.vy || 0, t, by: o.by || null }); return true;
}
function down(R, g, id, o, t) { // 倒下
  const p = g.P[id], by = o.by && g.P[o.by] ? o.by : p.by && t - p.bt < 7000 && g.P[p.by] && !g.P[p.by].off ? p.by : null, [x, y] = where(R, g, id); drop(R, g, id, t); let_go(g, id); Object.assign(p, { hp: 0, st: 'ko', dz: 0, ice: 0, burn: 0, inv: t, cb: 0, ko: t }); react(p, { k: o.k === 'toss' ? 'toss' : 'ko', d: o.d || 1, f: o.f || 6, vy: o.vy || 0, t, by }); p.lost++;
  if (by && by !== id) { const b = g.P[by]; b.kill++; R.stat(by, 'ko'); (g.grudge[id] ??= {})[by] = (g.grudge[id][by] || 0) + 1; if (g.seg === 3) b.last++; }
  if (g.co) { g.life = max(0, g.life - 1); p.rt = g.life ? t + DOWN : t + 1e9; R.event({ k: 'ko', pid: id, by: null, n: 0, left: g.life }); wiped(R, g, t); return; }
  if (g.seg < 3) { const n = g.seg === 2 ? min(2, p.n) : min(8, ceil(p.n / 2)); p.n -= n; strew(R, g, x, y, n, t + 150); p.rt = t + DOWN; R.event({ k: 'ko', pid: id, by, n }); return; }
  const s = g.side[id], lead = g.team ? !g.out.includes(id) : s === id;
  if (!lead) { p.rt = t + DOWN + 1200; R.event({ k: 'ko', pid: id, by, n: 0 }); return; }
  if (p.n > 0) { const n = min(p.n, cost(g, t)); p.n -= n; p.rt = t + 1900; p.stay = 1; R.event({ k: 'ko', pid: id, by, n, left: p.n }); return; }
  yieldTo(R, g, id, by, t);
}
/** 小弟跑光又被打倒：變成對方的小弟，原本的跟班也一起過去 */
function yieldTo(R, g, id, by, t) {
  const s = g.side[id], p = g.P[id]; let to = by && g.side[by] !== s ? g.side[by] : null; if (!to) to = sides(g).filter((x) => x !== s).sort((a, b) => crew(g, b) - crew(g, a))[0]; if (!to) { p.rt = t + DOWN; return; }
  g.out.push(id); if (g.team) g.side[id] = to; else for (const q of g.ps) if (g.side[q] === s) g.side[q] = to; p.rt = t + 2600; p.stay = 1; R.event({ k: 'join', pid: id, to: g.team ? by || gang(g, to)[0] : to, by }); check(R, g, t);
}
function check(R, g, t) { // 剩一幫就結束
  if (g.phase !== 'play' || g.seg !== 3) return; if (g.team) { for (const s of ['A', 'B']) if (!g.ps.some((p) => g.home[p] === s && !g.out.includes(p) && !g.P[p].off)) return crown(R, g, s === 'A' ? 'B' : 'A', t); } else if (sides(g).length <= 1) crown(R, g, sides(g)[0], t);
}
/** 一起打魔王：沒有人站著、也沒有人會再站起來，就輸了 */
function wiped(R, g, t) { if (g.co && g.phase === 'play' && !g.beat && !live(g).some((q) => g.P[q].st === 'ok' || g.P[q].rt < t + 1e8)) over(R, g, 0, t); }
/** 一起打魔王結束了。won：三隻都打倒 */
function over(R, g, won, t) { if (g.phase === 'show') return; g.phase = 'show'; g.until = t + SHOW; g.won = won; g.win = won ? live(g) : []; g.top = null; for (const p of g.ps) let_go(g, p); g.mvp = [...live(g)].sort((a, b) => g.P[b].bash - g.P[a].bash)[0]; R.event({ k: 'win', pid: null }); }
function crown(R, g, s, t) {
  if (g.phase === 'show') return; g.phase = 'show'; g.until = t + SHOW; g.top = s; g.win = g.team ? g.ps.filter((p) => g.home[p] === s) : [s].filter((p) => g.P[p]);
  const help = gang(g, s).filter((p) => !g.win.includes(p) && g.P[p].last > 0).sort((a, b) => g.P[b].last - g.P[a].last); g.ace = help[0] && g.P[help[0]].last > (g.P[help[1]]?.last || 0) ? help[0] : null; for (const p of g.ps) let_go(g, p); R.event({ k: 'win', pid: g.win[0] });
}
function revive(R, g, id, t) {
  const p = g.P[id]; if (!R.on(id)) { p.rt = t + 2000; return; } const [lo, hi] = bounds(g, t), at = p.stay ? where(R, g, id).slice(0, 2) : [R.rand() < 0.5 ? lo + 0.6 : hi - 0.6, 0.6 + R.rand() * (DEEP - 1.2)]; Object.assign(p, { st: 'ok', hp: HP, inv: t + 2000, at: at.map((v) => +v.toFixed(2)), sn: p.sn + 1, born: t, stay: 0, dz: 0, ice: 0, burn: 0, by: null, fl: null, en: max(40, energy(p, t)), et: t });
}

// ---------- 里長 ----------
const face = (b, x) => { b.d = sign(x - b.x) || b.d; };
function bossIn(R, g, t) { const n = live(g).length, kind = g.co ? g.bi : 0, hp = round((g.co ? (1100 + 780 * n) * BOSSES[kind].hp : 700 + 520 * n) / 10) * 10; g.boss = { kind, x: g.w + 2.5, y: 2, tx: g.w * 0.68, ty: 2, t0: t, t1: t + 2400, a: 'in', d: -1, hp, max: hp, n: 1, c: 0, ht: 0 }; R.event({ k: 'boss', i: kind }); }
/** 魔王把這一招放完，接下來要做什麼。先做動作讓大家看得到（aim、inhale、wind、crouch、heat、look、gulp），再真的打 */
function bossDo(R, g, t) {
  const b = g.boss, [x, y] = bossAt(b, t), ok = live(g).filter((p) => g.P[p].st === 'ok'), hot = b.hp < b.max * 0.5, B = BOSSES[b.kind], r2 = (v) => +v.toFixed(2), at = (p) => where(R, g, p), some = (n) => R.shuffle(ok).slice(0, n).map(at), set = (a, ms, o = {}) => Object.assign(b, { x: r2(x), y: r2(y), tx: null, ty: null, t0: t, t1: t + ms, a, n: b.n + 1, ...o }); if (b.a === 'ko' || b.a === 'out') { g.boss = null; return; }
  if (b.a === 'aim') { const far = b.d > 0 ? g.w - 1.2 : 1.2; return set('rush', 260 + abs(far - x) * 75, { tx: far, ty: y }); } if (b.a === 'rush') { R.event({ k: 'wall' }); return set('dizzy', hot ? 2300 : 2900); } if (b.a === 'inhale') { R.event({ k: 'shout' }); return set('shout', SHOUT.ms, { land: 0 }); }
  if (b.a === 'wind') { const who = R.shuffle(ok).slice(0, hot ? 3 : 2); who.forEach((p, i) => { const [a, c] = at(p), id = item(R, g, 'slip', x, y, t), d = sign(a - x) || 1; g.it[id].u = 3; g.it[id].fl = { by: 'boss', x, y, z: 1.1, d, vy: clamp(c - y, -2.5, 2.5), t: t + i * 260 }; g.it[id].at = t + i * 260 + airtime('slip'); }); return set('rest', 900); }
  if (b.a === 'crouch') return set('leap', 720, { tx: b.gx, ty: b.gy }); if (b.a === 'leap') { R.event({ k: 'land' }); return set('shout', SHOUT.ms, { land: 1 }); } if (b.a === 'shout' && b.land) return set('dizzy', hot ? 1700 : 2200, { land: 0 });
  if (b.a === 'heat') { const W = ROW[B.row]; for (const a of b.rw) for (let i = 0; i < 9; i++) { const X = x + cos(a) * (1.5 + i * 1.1), Y = y + sin(a) * (1.5 + i * 1.1); if (X < 0 || X > g.w || Y < -0.3 || Y > DEEP + 0.3) break; g.boom.push({ id: 'q' + ++g.nid, x: r2(X), y: r2(clamp(Y, 0, DEEP)), t: t + 60 + i * 80, r: W.r, by: 'boss', dmg: W.dmg, k: B.row, hk: W.k, f: W.f, d: sign(cos(a)) || 1, s: 1 }); } R.event({ k: 'bcast', m: B.row }); return set('rest', hot ? 1000 : 1400, { rw: null }); }
  if (b.a === 'look') { const S = SHOT[B.shot]; some(hot ? 5 : 3).forEach(([a, c], i) => { const l = hypot(a - x, c - y) || 1, u = t + i * 170; g.sp.push({ id: ++g.nid, k: B.shot, by: 'boss', x: r2(x), y: r2(y), z: 0.9, d: sign(a - x) || 1, vx: r2(((a - x) / l) * S.v * 0.8), vy: r2(((c - y) / l) * S.v * 0.8), t: u, b: u }); }); R.event({ k: 'bcast', m: B.shot }); return set('rest', 1200); }
  if (b.a === 'gulp') { for (let w = 0; w < (hot ? 2 : 1); w++) for (const [a, c] of [...some(6), ...(w ? [[R.rand() * g.w, R.rand() * DEEP], [R.rand() * g.w, R.rand() * DEEP]] : [])]) g.boom.push({ id: 'r' + ++g.nid, x: r2(clamp(a + (w ? R.rand() * 2 - 1 : 0), 0.3, g.w - 0.3)), y: r2(clamp(c, 0, DEEP)), t: t + 1150 + w * 800 + R.int(200), r: 1.35, by: null, dmg: 15, k: b.kind === 2 ? 'hail' : 'meat' }); R.event({ k: 'sky' }); return set('rest', hot ? 1700 : 1400); }
  if (['in', 'dizzy', 'shout', 'rest'].includes(b.a) && ok.length) { const q = ok.map((p) => [p, at(p)]).sort((a, c) => hypot(a[1][0] - x, a[1][1] - y) - hypot(c[1][0] - x, c[1][1] - y)), w = (R.rand() < 0.6 ? q[0] : R.pick(q))[1], dx = w[0] - x, dy = w[1] - y, l = hypot(dx, dy) || 1, go = min(l, 2.2 + R.rand() * 2), ms = max(350, (go / (hot ? 3.1 : 2.4)) * 1000); set('walk', ms); b.tx = +clamp(x + (dx / l) * go, 1.5, g.w - 1.5).toFixed(2); b.ty = +clamp(y + (dy / l) * go, 0.3, DEEP - 0.3).toFixed(2); b.d = sign(dx) || b.d; return; }
  if (!ok.length) return set('rest', 800); const k = B.mv[(b.c + R.int(2)) % B.mv.length]; b.c++; const t2 = at(R.pick(ok));
  if (k === 'leap') set('crouch', hot ? 650 : 850, { gx: r2(clamp(t2[0], 1.5, g.w - 1.5)), gy: r2(clamp(t2[1], 0.4, DEEP - 0.4)) }); else if (k === 'row') { const A = some(hot ? 3 : 2).map(([a, c]) => Math.atan2(c - y, a - x)); set('heat', hot ? 750 : 950, { rw: [0, Math.PI, ...A].map(r2) }); } else if (k === 'drop') set('gulp', 600); else if (k === 'spit') set('look', 650); else set(k, k === 'aim' ? (hot ? 750 : 950) : k === 'inhale' ? 850 : 600);
  face(b, t2[0]); if (k === 'aim') b.y = +clamp(t2[1], 0.4, DEEP - 0.4).toFixed(2);
}
function bash(R, g, by, dmg, t) {
  const b = g.boss, p = g.P[by]; if (!b || b.hp <= 0 || !p) return; const was = p.bash; dmg = round(dmg * (b.a === 'dizzy' ? 1.6 : 1)); b.hp = max(0, b.hp - dmg); b.ht = t; p.bash += dmg; p.en = min(EN, energy(p, t) + 4); p.et = t; const up = g.co ? 0 : floor(p.bash / TIP) - floor(was / TIP); if (up) { p.n += up; R.event({ k: 'tip', pid: by, n: up }); }
  if (b.hp > 0) return; const [x, y] = bossAt(b, t); Object.assign(b, { x, y, tx: null, ty: null, a: 'ko', t0: t, t1: t + 3500, n: b.n + 1 }); const top = [...live(g)].sort((a, c) => g.P[c].bash - g.P[a].bash)[0]; if (!g.co) for (const q of live(g)) g.P[q].n += q === top ? 4 : 2; g.sp = g.sp.filter((o) => o.by !== 'boss'); g.boom = g.boom.filter((o) => o.by && o.by !== 'boss'); g.mvp = top; g.beat = 1; R.event({ k: 'bossko', pid: top, i: b.kind }); g.until = min(g.until, t + 4200);
}

// ---------- 流程 ----------
const fresh = (at, t) => ({ hp: HP, st: 'ok', n: 3, role: null, en: 50, et: t, inv: 0, at, sn: 1, born: t, h: null, hold: null, car: null, up: null, dz: 0, ice: 0, burn: 0, bd: 0, cb: 0, ct: 0, by: null, bt: 0, kill: 0, last: 0, lost: 0, dealt: 0, bash: 0, tossed: 0, fl: null });
const spots = (g, n) => Array.from({ length: n }, (_, i) => [+(g.w * (0.12 + (0.76 * (i + 0.5)) / n)).toFixed(2), +(i % 2 ? DEEP * 0.72 : DEEP * 0.3).toFixed(2)]);
function stage(R, g, t, seg) {
  g.seg = seg; g.it = {}; g.run = []; g.sp = []; g.boom = []; g.truck = null; g.boss = null; g.beat = 0; g.tt = []; g.ni = g.nm = g.nb = g.nf = 0; const at = R.shuffle(spots(g, g.ps.length));
  g.ps.forEach((id, i) => { const p = g.P[id]; let_go(g, id); Object.assign(p, { hp: HP, st: 'ok', at: at[i], sn: p.sn + 1, born: t, inv: 0, hold: null, dz: 0, ice: 0, burn: 0, by: null, fl: null, h: p.h && { ...p.h, k: 'none' }, en: max(50, p.en), et: t, stay: 0 }); if (seg === 3) g.side[id] = g.team ? g.home[id] : id; });
}
function play(R, g, t) {
  g.phase = 'play'; g.t0 = t; g.until = t + (g.free ? FREE : g.co ? HUNT : SEG[g.seg].ms); g.ni = t + 300; for (const p of live(g)) Object.assign(g.P[p], { inv: t + 1200, et: t }); const n = live(g).length; if (g.seg === 0) { g.nm = t + 1500; g.tt = [t + 27000, t + 52000]; } if (g.seg === 1) { item(R, g, 'bucket', g.w / 2, 2, t); } if (g.seg === 2) bossIn(R, g, t); if (g.seg === 3) g.nf = t + (g.free ? (g.map === 3 ? 40000 : 150000) : 24000); if (g.free && g.map === 0) g.tt = [t + 35000, t + 85000, t + 135000];
  for (let i = 0; i < min(6, 2 + floor(n / 2)); i++) item(R, g, roll(R), 1 + R.rand() * (g.w - 2), R.rand() * DEEP, t + i * 130); check(R, g, t);
}
function next(R, g, t) {
  if (g.phase === 'pick') { g.pick = {}; g.phase = 'ready'; g.until = t + READY; }
  else if (g.phase === 'ready' || g.phase === 'gap') play(R, g, t);
  else if (g.phase === 'play') {
    if (g.co) { if (!g.beat) return over(R, g, 0, t); if (++g.bi >= BOSSES.length) { g.bi = BOSSES.length - 1; return over(R, g, 1, t); } g.map = BOSSES[g.bi].at; g.life += Math.ceil(g.ps.length / 2); stage(R, g, t, 2); g.phase = 'gap'; g.until = t + GAP; return; }
    if (g.seg === 3) return crown(R, g, sides(g).sort((a, b) => crew(g, b) - crew(g, a) || lead(g, b) - lead(g, a))[0], t);
    stage(R, g, t, g.seg + 1); g.phase = 'gap'; g.until = t + GAP;
  } else if (g.phase === 'show') finish(R, g);
}
const lead = (g, s) => max(0, ...gang(g, s).map((p) => g.P[p].hp));
/** 還沒有人用的角色先給 */
const choice = (R, g) => { const all = Object.keys(ROLE), used = Object.values(g.P).map((p) => p.role), rest = all.filter((k) => !used.includes(k)); return R.pick(rest.length ? rest : all); };
function finish(R, g) {
  if (g.co) { const s = Object.fromEntries(g.ps.map((p) => [p, g.P[p].bash])), rank = [...g.ps].sort((a, b) => s[b] - s[a]), k = [...g.ps].sort((a, b) => g.P[b].lost - g.P[a].lost)[0]; return R.finish(s, { coop: g.won ? 5 : 2 + g.bi, extra: { good: !!g.won, notes: [`打魔王最兇：{${rank[0]}}`, ...(g.P[k].lost ? [`被打倒最多次：{${k}}（${g.P[k].lost} 次）`] : [])], title: g.won ? '三隻魔王都打倒了！' : `打到第 ${g.bi + 1} 隻魔王` } }); }
  const s = {}, nm = (l) => l.map((p) => `{${p}}`).join('、'), best = (k) => { const v = max(...g.ps.map((p) => g.P[p][k] || 0)); return v ? [g.ps.filter((p) => (g.P[p][k] || 0) === v).slice(0, 2), v] : null; }; g.win.forEach((p) => { s[p] = 10; }); if (g.ace) s[g.ace] = 8;
  const rest = g.ps.filter((p) => s[p] == null).sort((a, b) => { const oa = g.out.indexOf(a), ob = g.out.indexOf(b); return (ob < 0 ? 1e6 + crew(g, g.side[b]) : ob) - (oa < 0 ? 1e6 + crew(g, g.side[a]) : oa) || g.P[b].kill - g.P[a].kill; }); rest.forEach((p, i) => { s[p] = g.team ? 5 : max(1, (g.ace ? 6 : 7) - i); });
  const notes = []; if (g.ace) notes.push(`最強的小弟：{${g.ace}}，拿第二名的分數`); const kill = best('kill'), lost = best('lost'), toss = best('tossed'); if (kill) notes.push(`打倒最多人：${nm(kill[0])}（${kill[1]} 次）`); if (g.mvp) notes.push(`打里長最兇：{${g.mvp}}`); if (toss) notes.push(`最愛丟人：${nm(toss[0])}（${toss[1]} 次）`); if (lost) notes.push(`被打倒最多次：${nm(lost[0])}（${lost[1]} 次）`);
  let feud = null; for (const [a, o] of Object.entries(g.grudge)) for (const [b, n] of Object.entries(o)) if (n > (feud?.[2] || 2)) feud = [a, b, n]; if (feud) notes.unshift(`最會欺負同一個人：{${feud[1]}}打倒{${feud[0]}} ${feud[2]} 次`);
  R.finish(s, { extra: { notes: notes.slice(0, 4), title: g.team ? (g.top === 'A' ? '紅隊獲勝！' : '藍隊獲勝！') : g.win[0] ? (g.free ? `{${g.win[0]}} 打到最後！` : `{${g.win[0]}} 是最大的老大！`) : null } });
}

/** 丟出去的東西落地 */
function fall(R, g, it, t) {
  const f = it.fl, [x, y] = itemAt(g, it, it.at), me = g.P[f.by]; it.fl = null; Object.assign(it, { x: +x.toFixed(2), y: +y.toFixed(2), t, by: null }); delete it.at; delete it.hit;
  if (it.k === 'melon') { delete g.it[it.id]; R.event({ k: 'smash', w: 'melon', x, y }); } else if (it.k === 'crate') { delete g.it[it.id]; R.event({ k: 'smash', w: 'crate', x, y }); for (let i = 0, n = 1 + R.int(2); i < n; i++) { let k = roll(R); if (k === 'crate') k = 'boba'; item(R, g, k, x + (i ? 0.8 : -0.3), y + (i ? 0.4 : 0), t + 120); } }
  else if (it.k === 'bang') { delete g.it[it.id]; g.boom.push({ id: 'b' + ++g.nid, x: it.x, y: it.y, t: t + 850, r: 1.9, by: f.by, dmg: 20, k: 'bang' }); }
  else if (it.k === 'slip' && f.by !== 'boss') { if (--it.u <= 0) { delete g.it[it.id]; R.event({ k: 'smash', w: 'slip', x, y }); } else if (me && !me.off && me.st === 'ok' && !me.hold && !me.car && !me.up && t > me.ice && t > me.dz) { it.by = f.by; me.hold = it.id; } }
}
/** 追人的招：每隔一下轉向最近的對手 */
function turn(R, g, o, t) {
  const S = SHOT[o.k], [x, y, z] = shotAt(o, t); o.nt = t + 200 < o.b + S.ms ? t + 200 : 0; let to = null, bd = 99; const see = (q, w = 0) => { const u = hypot(q[0] - x, (q[1] - y) * 1.3) + w; if (u < bd) { bd = u; to = q; } }; for (const p of live(g)) { const q = g.P[p]; if (foe(g, o.by, p) && q.st === 'ok' && !q.up) see(where(R, g, p), t < q.inv ? 6 : 0); } if (g.boss && g.boss.hp > 0) see(bossAt(g.boss, t));
  let a = Math.atan2(o.vy, o.vx ?? o.d * S.v); if (to) { let d = Math.atan2(to[1] - y, to[0] - x) - a; d = Math.atan2(sin(d), cos(d)); a += clamp(d, -0.75, 0.75); } const r = (v) => +v.toFixed(2); Object.assign(o, { x: r(x), y: r(y), z: max(0.5, r(z)), t, vx: r(cos(a) * S.v), vy: r(sin(a) * S.v) }); o.d = sign(o.vx) || 1;
}
/** 放絕招：射出去的、一整排炸開的、補血。近身的招由出手的手機自己判定 */
function cast(R, g, pid, m, d, now) {
  const p = g.P[pid], me = where(R, g, pid), x = clamp(num(m.x, me[0]), me[0] - 2, me[0] + 2), y = clamp(num(m.y, me[1]), 0, DEEP), r = (v) => +v.toFixed(2), W = Object.hasOwn(ROW, m.m) && ROW[m.m];
  for (const o of spawn(m.m, { x, y, z: num(m.z, 0.6), d, vy: clamp(num(m.vy), -5, 5), at: clamp(num(m.at, now), now - 250, now) }, pid)) g.sp.push({ id: ++g.nid, ...o, ...(SHOT[o.k].turn ? { nt: now + 220 } : {}) }); while (g.sp.length > 60) g.sp.shift();
  if (W) for (let i = 0; i < W.n; i++) { const X = x + d * (1.25 + i * W.gap); if (X < 0 || X > g.w) break; g.boom.push({ id: 'k' + ++g.nid, x: r(X), y: r(clamp(y + (W.sky ? (i % 2 ? 0.45 : -0.45) : sin(i * 1.7) * 0.14), 0, DEEP)), t: now + W.at + i * W.step, r: W.r, by: pid, dmg: W.dmg, k: m.m, hk: W.k, f: W.f, d, s: 1 }); }
  if (m.m === 'heal') for (const q of live(g)) { const Q = g.P[q], o = where(R, g, q); if (Q.st !== 'ok' || (q !== pid && (g.seg === 2 ? 0 : g.side[q] !== g.side[pid])) || hypot(o[0] - me[0], o[1] - me[1]) > 4.5) continue; Q.en = energy(Q, now); Q.et = now; const up = min(HP - Q.hp, g.free ? 8 : 26); Q.hp += up; R.event({ k: 'heal', pid: q, n: up }); }
  R.event({ k: 'cast', pid, m: m.m, d, x: r(x), y: r(y) });
}
/** 下一件要發生的事：[時間, 做什麼] */
function due(R, g) {
  let b = [g.until, (t) => next(R, g, t)]; const see = (t, f) => { if (t && t < b[0]) b = [t, f]; }; if (g.phase !== 'play') { return b; }
  for (const it of Object.values(g.it)) if (it.fl) see(it.at, (t) => fall(R, g, it, t)); for (const id of g.ps) { const p = g.P[id]; if (p.off) continue; if (p.st === 'ko') see(p.rt, (t) => revive(R, g, id, t)); if (p.up) see(p.ut, (t) => { const a = p.up; let_go(g, id); p.dz = 0; p.inv = t + 900; if (g.P[a]) react(g.P[a], { k: 'stag', d: -1, t, by: id }); R.event({ k: 'free', pid: id, by: a }); }); }
  for (const o of g.boom) see(o.t + 600, () => { g.boom = g.boom.filter((x) => x !== o); }); for (const o of g.sp) { see(o.b + SHOT[o.k].ms + 200, () => { g.sp = g.sp.filter((x) => x !== o); }); if (o.nt) see(o.nt, (t) => turn(R, g, o, t)); } if (g.run[0]) see(g.run[0].t + 14000, () => { g.run.shift(); });
  const n = live(g).length; see(g.ni, (t) => { g.ni = t + (g.seg === 3 ? 2600 : 3300) - min(8, n) * 130; const idle = Object.values(g.it).filter((i) => !i.by).length; if (idle < 3 + n * 0.6) { const [lo, hi] = bounds(g, t); item(R, g, roll(R), lo + 0.5 + R.rand() * (hi - lo - 1), 0.2 + R.rand() * (DEEP - 0.4), t); } });
  if (g.nm) see(g.nm, (t) => { g.nm = t + 4300 - min(8, n) * 260; const x = 1 + R.rand() * (g.w - 2), y = R.rand() < 0.5 ? 0.3 : 2 + R.rand() * 1.8; if (g.run.length < 14) g.run.push({ id: ++g.nid, x: +x.toFixed(2), y: +y.toFixed(2), fx: x < g.w / 2 ? -1 : g.w + 1, fy: +y.toFixed(2), t }); });
  if (g.tt[0]) see(g.tt[0], (t) => { g.tt.shift(); g.truck = { t, lane: R.int(2), d: R.int(2) ? 1 : -1 }; R.event({ k: 'truck', lane: g.truck.lane }); }); if (g.truck) see(g.truck.t + TRUCKMS(g.w) + 300, () => { g.truck = null; });
  const k = Object.values(g.it).find((i) => i.k === 'bucket'), h = k?.by; if (g.seg === 1) { if (!h) g.nb = 0; else { g.nb ||= R.now() + 1300; see(g.nb, (t) => { g.nb = t + 1700; g.P[h].n++; g.P[h].fed = (g.P[h].fed || 0) + 1; R.event({ k: 'came', pid: h }); }); } }
  if (g.boss) see(g.boss.t1, (t) => bossDo(R, g, t)); if (g.nf) see(g.nf, (t) => { g.nf = t + 5200; const [lo, hi] = bounds(g, t), m = n > 6 ? 3 : 2; for (let i = 0; i < m; i++) g.boom.push({ id: 'r' + ++g.nid, x: +(lo + R.rand() * (hi - lo)).toFixed(2), y: +(R.rand() * DEEP).toFixed(2), t: t + 1700 + i * 250, r: 1.55, by: null, dmg: 15, k: 'sky' }); R.event({ k: 'sky' }); });
  return b;
}

export default {
  min: 1, fill: SEATS, opts: { rule: [1, 2, 3], mode: [1, 2] },
  start(R, g) {
    while (g.ps.length < SEATS) g.ps.push(R.addBot({ fill: 1 })); const t = R.now(); g.w = wide(g.ps.length); g.nid = 0; g.out = []; g.grudge = {}; g.pick = {}; g.win = []; g.P = {}; const at = spots(g, g.ps.length); g.co = g.opt.rule === 3 ? 1 : 0; g.free = g.co || g.opt.rule === 2 ? 0 : 1; g.bi = 0; g.life = g.co ? 6 + g.ps.length * 3 : 0; g.won = 0; g.map = g.co ? BOSSES[0].at : R.int(4); g.ps.forEach((id, i) => { g.P[id] = fresh(at[i], t); g.P[id].role = choice(R, g); if (g.free) g.P[id].n = LIVES - 1; if (g.co) g.P[id].n = 0; });
    g.team = g.opt.mode === 2 && !g.co ? 1 : 0; g.home = Object.fromEntries(R.shuffle(g.ps).map((p, i) => [p, g.team ? 'AB'[i % 2] : p])); g.side = { ...g.home }; stage(R, g, t, g.free ? 3 : g.co ? 2 : 0); g.phase = 'pick'; g.until = t + PICK;
  },
  late(R, g, pid) {
    const t = R.now(), old = g.P[pid]; if (old) { if (old.off) { old.off = 0; old.st = 'ko'; old.rt = t + 1200; old.stay = 0; if (g.seg === 3 && g.phase === 'play' && !g.out.includes(pid)) this.tail(g, pid); } return; }
    g.ps.push(pid); const p = (g.P[pid] = fresh([g.w / 2, 2], t)); g.home[pid] = g.team ? (gang(g, 'A').length <= gang(g, 'B').length ? 'A' : 'B') : pid; g.side[pid] = g.home[pid]; p.role = choice(R, g); if (g.co) p.n = 0; if (g.free) p.n = g.phase === 'play' ? 0 : LIVES - 1; if (g.phase === 'play') { Object.assign(p, { st: 'ko', rt: t + 1200 }); if (g.seg === 3) this.tail(g, pid); }
  },
  /** 最後一關才來的人：先跟人最少的那一幫 */
  tail(g, pid) { const s = sides(g).filter((x) => x !== pid && !(g.team && x === pid)).sort((a, b) => crew(g, a) - crew(g, b))[0]; if (s && !g.team) { g.side[pid] = s; g.out.unshift(pid); } },
  gone(R, g, pid) {
    const p = g.P[pid], t = R.now(); if (!p || p.off) return; drop(R, g, pid, t); let_go(g, pid); p.off = 1; p.st = 'ko'; if (g.phase === 'play' && g.seg < 3 && p.n) { const [x, y] = where(R, g, pid), n = min(6, ceil(p.n / 2)); p.n -= n; strew(R, g, x, y, n, t); }
    if (g.seg === 3 && !g.team && g.side[pid] === pid) { const rest = g.ps.filter((q) => q !== pid && g.side[q] === pid && !g.P[q].off); if (!g.out.includes(pid)) g.out.push(pid); const to = sides(g).filter((s) => s !== pid).sort((a, b) => crew(g, a) - crew(g, b))[0]; for (const q of rest) if (to) g.side[q] = to; if (to) g.side[pid] = to; } check(R, g, t); wiped(R, g, t); this.full(R, g);
  },
  full(R, g) { if (g.phase === 'pick' && g.ps.every((p) => g.pick[p] || !R.on(p))) g.until = min(g.until, R.now() + 900); },
  act(R, g, pid, m) {
    const now = R.now(); this.tick(R, g, now); if (R.s.phase !== 'play' || !g.P[pid]) return; const p = g.P[pid];
    if (g.phase === 'pick') { if (m.k === 'pick' && Object.hasOwn(ROLE, m.p)) p.role = m.p; else if (m.k === 'ok') { g.pick[pid] = 1; this.full(R, g); } return; }
    if (g.phase !== 'play' || p.off) return; const d = m.d < 0 ? -1 : 1, me = where(R, g, pid), ok = p.st === 'ok' && !p.up && now >= p.ice;
    if (m.k === 'wig') { if (p.up) { p.ut -= 230; } else if (p.dz > now) p.dz = max(now + 50, p.dz - 130); else if (p.ice > now) p.ice = max(now + 50, p.ice - 150); return; }
    if (m.k === 'ouch') return ouch(R, g, pid, m, now);
    if (!ok) return;
    if (m.k === 'hit') {
      const H = Object.hasOwn(HIT, m.w) ? HIT[m.w] : null, arm = m.w === 'chair' || m.w === 'broom', it = p.hold && g.it[p.hold]; if (arm && it?.k !== m.w && p.sw !== m.s) return; const S = H?.of || m.w; if (typeof S === 'string' && Object.hasOwn(SKILL, S) && !(p.cast?.m === S && now - p.cast.t < 2600)) return;
      const use = () => { if (arm && p.sw !== m.s) { p.sw = m.s; if (--it.u <= 0) { delete g.it[it.id]; p.hold = null; R.event({ k: 'smash', w: m.w, x: me[0] + d, y: me[1], pid }); } } };
      if (m.to === 'boss') { const b = g.boss; if (!b || b.hp <= 0) return; let dmg = H?.dmg || 0; if (m.w === 'item') { const o = g.it[m.i]; if (!o?.fl || o.fl.by !== pid || o.fl.boss) return; o.fl.boss = 1; dmg = ITEM[o.k].dmg; if (o.k === 'melon' || o.k === 'crate') o.at = now; } else if (m.w === 'shot' || m.w === 'boom') { const A = m.w === 'shot' ? g.sp : g.boom, o = A.find((o) => o.id === m.i && o.by === pid); if (!o || o.bs || (m.w === 'boom' && !o.s)) return; o.bs = 1; dmg = o.dmg ?? SHOT[o.k].dmg; if (m.w === 'shot' && !SHOT[o.k].all) g.sp.splice(g.sp.indexOf(o), 1); } else { if (!H || now - (p.bz || 0) < 90) return; p.bz = now; if (abs(me[0] - bossAt(b, now)[0]) > 6) return; use(); } return bash(R, g, pid, dmg, now); }
      const q = typeof m.to === 'string' && Object.hasOwn(g.P, m.to) ? g.P[m.to] : null; if (!H || !q || !foe(g, pid, m.to)) return; const o = where(R, g, m.to); if (abs(o[0] - me[0]) > H.r + (m.w === 'blink' ? 12 : 3) || abs(o[1] - me[1]) > (m.w === 'blink' ? 5 : 3)) return; (p.hs ??= {}); if (now - (p.hs[m.to] || 0) < (H.every || H.of ? 70 : 180)) return;
      if (hurt(R, g, m.to, { by: pid, dmg: H.dmg, k: H.k, d, f: H.f }, now)) { p.hs[m.to] = now; use(); } return;
    }
    if (m.k === 'grab') { const q = typeof m.to === 'string' && Object.hasOwn(g.P, m.to) ? g.P[m.to] : null; if (!q || p.hold || p.car || !foe(g, pid, m.to) || q.st !== 'ok' || q.up || q.off || !(q.dz > now - 250 || q.ice > now - 250)) return; let_go(g, m.to); drop(R, g, m.to, now); p.car = m.to; Object.assign(q, { up: pid, ut: now + 2600, dz: 0, cub: q.ice > now ? 1 : 0, ice: 0, burn: 0 }); R.event({ k: 'grab', pid, of: m.to }); return; }
    if (m.k === 'toss') { const id = p.car, q = g.P[id]; if (!q) return; const vy = clamp(num(m.vy), -5, 5), cub = q.cub; let_go(g, id); q.cub = 0; q.inv = 0; p.tossed++; hurt(R, g, id, { by: pid, dmg: cub ? 20 : 15, k: 'toss', d, f: 10, vy }, now); q.inv = now + 1700; q.fl = { by: pid, t: now }; R.event({ k: 'toss', pid, of: id }); return; }
    if (m.k === 'take') { const it = typeof m.i === 'string' && Object.hasOwn(g.it, m.i) ? g.it[m.i] : null; if (!it || it.by || it.fl || p.car || hypot(it.x - me[0], it.y - me[1]) > 2.6) return; if (ITEM[it.k].use === 'drink') { delete g.it[it.id]; if (it.k === 'boba') { p.en = energy(p, now); p.et = now; p.hp = min(HP, p.hp + (g.free ? 30 : 45)); } else { p.en = EN; p.et = now; } R.event({ k: 'drink', pid, w: it.k }); return; } if (p.hold) return; it.by = pid; p.hold = it.id; if (it.k === 'bucket') R.event({ k: 'bucket', pid }); return; }
    if (m.k === 'throw') { const it = p.hold && g.it[p.hold]; if (!it || ITEM[it.k].use !== 'throw') return; const t = clamp(num(m.at, now), now - 250, now), x = clamp(num(m.x, me[0]), me[0] - 2, me[0] + 2), y = clamp(num(m.y, me[1]), 0, DEEP); p.hold = null; it.by = null; it.fl = { by: pid, x, y, z: clamp(num(m.z, 1.1), 0.6, 3), d, vy: clamp(num(m.vy), -5, 5), t }; it.at = t + airtime(it.k, it.fl.z); return; }
    if (m.k === 'catch') { const it = typeof m.i === 'string' && Object.hasOwn(g.it, m.i) ? g.it[m.i] : null; if (!it?.fl || p.hold || p.car || it.fl.by === pid) return; it.fl = null; delete it.at; delete it.hit; it.by = pid; it.t = now; p.hold = it.id; R.event({ k: 'catch', pid, w: it.k }); return; }
    if (m.k === 'mini') { const i = g.run.findIndex((r) => r.id === m.i); if (i < 0 || hypot(g.run[i].x - me[0], g.run[i].y - me[1]) > 2.8) return; g.run.splice(i, 1); p.n++; return; }
    if (m.k === 'back') { const i = g.sp.findIndex((o) => o.id === m.s), o = g.sp[i]; if (!o || firm(o) || !foe(g, o.by, pid)) return; const q = shotAt(o, now); if (hypot(q[0] - me[0], q[1] - me[1]) > 4) return; const { hit, vx, nt, bs, ...v } = o; g.sp[i] = { ...v, id: ++g.nid, by: pid, d, x: clamp(num(m.x, me[0]), me[0] - 2.5, me[0] + 2.5), y: clamp(num(m.y, me[1]), 0, DEEP), z: 0.6, vy: 0, t: now, b: now, ...(SHOT[o.k].turn ? { nt: now + 220 } : {}) }; R.event({ k: 'back', pid, of: o.by }); return; }
    if (m.k === 'cast') { const S = typeof m.m === 'string' && Object.hasOwn(SKILL, m.m) ? SKILL[m.m] : null, e = energy(p, now); if (!S || !can(p, m.m) || e < S.cost - 2 || p.car) return; p.en = max(0, e - S.cost); p.et = now; p.cast = { m: m.m, t: now }; cast(R, g, pid, m, d, now); }
  },
  wake(R, g) { return due(R, g)[0]; },
  tick(R, g, now) { for (let n = 0; n < 400 && R.s.phase === 'play'; n++) { const [t, f] = due(R, g); if (t > now) return; f(t); } },
  view(R, g) { const { ps, phase, seg, until, t0, w, team, home, side, pick, P, it, run, sp, boom, truck, boss, out, win, top, ace, mvp, free, map, co, bi, life, won } = g, Q = {}; for (const id of ps) { const { hs, cast, sw, bz, ct, bt, tk, bn, ut, dealt, lost, tossed, ...v } = P[id]; for (const k of ['up', 'car', 'hold', 'dz', 'ice', 'burn', 'bd', 'cb', 'by', 'fl', 'inv', 'kill', 'last', 'bash', 'rt', 'stay', 'cub', 'ko', 'off', 'h', 'fed']) if (!v[k]) delete v[k]; Q[id] = v; } return { free, map, co, bi, life, won, ps, phase, seg, until, t0, w, team, home, side, pick, P: Q, it, run, sp, boom, truck, boss, out, win: phase === 'show' ? win : null, top: phase === 'show' ? top : null, ace: phase === 'show' ? ace : null, mvp }; },
};
/** 被打的人自己說被什麼打到 */
function ouch(R, g, id, m, t) {
  const p = g.P[id], at = where(R, g, id), d = m.d < 0 ? -1 : 1; if (p.st !== 'ok' || t < p.inv || p.up) return;
  if (m.i != null) { const it = typeof m.i === 'string' && Object.hasOwn(g.it, m.i) ? g.it[m.i] : null, f = it?.fl; if (!f || f.by === id || (f.by !== 'boss' && !foe(g, f.by, id)) || it.hit?.[id]) return; const I = ITEM[it.k], dd = it.k === 'slip' && t - f.t > 600 ? -f.d : f.d; if (hurt(R, g, id, { by: f.by === 'boss' ? null : f.by, dmg: I.dmg, k: 'fly', d: dd, f: I.f }, t)) { (it.hit ??= {})[id] = 1; if (it.k === 'melon' || it.k === 'crate') it.at = t; } return; }
  if (m.s != null) { const o = g.sp.find((x) => x.id === m.s), S = o && SHOT[o.k]; if (!o || o.by === id || !foe(g, o.by, id) || o.hit?.[id]) return; const w = S.grow ? 1 + clamp((t - o.b) / S.ms, 0, 1) : 1; if (hurt(R, g, id, { by: o.by, dmg: S.dmg * w, k: S.k, d: S.loop ? d : sign(o.vx ?? o.d) || 1, f: S.f }, t)) { if (S.all) (o.hit ??= {})[id] = 1; else g.sp = g.sp.filter((x) => x !== o); R.event({ k: 'splat', pid: id, w: o.k }); } return; }
  if (m.m != null) { const o = g.boom.find((x) => x.id === m.m); if (!o || t < o.t - 60 || o.hit?.[id] || (o.s ? !foe(g, o.by, id) : o.by && o.by !== id && !foe(g, o.by, id))) return; if (hurt(R, g, id, { by: o.by === id ? null : o.by, dmg: o.dmg, k: o.hk || 'fly', d: o.s ? o.d : d, f: o.f ?? 7.5 }, t)) (o.hit ??= {})[id] = 1; return; }
  if (m.b != null) { const q = typeof m.b === 'string' && Object.hasOwn(g.P, m.b) ? g.P[m.b] : null; if (!q?.fl || t > q.fl.t + 1500 || q.fl.by === id || !foe(g, q.fl.by, id) || q.fl[id]) return; if (hurt(R, g, id, { by: q.fl.by, dmg: 12, k: 'fly', d: q.h?.d || d, f: 6 }, t)) { q.fl[id] = 1; R.event({ k: 'bowl', pid: q.fl.by, of: m.b }); } return; }
  if (m.f != null) { const q = typeof m.f === 'string' && Object.hasOwn(g.P, m.f) ? g.P[m.f] : null; if (!q || q.burn < t - 300 || q.bd >= 2 || p.burn > t) return; hurt(R, g, id, { by: q.by && g.P[q.by] && foe(g, q.by, id) ? q.by : null, dmg: 6, k: 'burn', d, bd: q.bd + 1 }, t); return; }
  if (m.t) { if (!g.truck || p.tk === g.truck.t) return; if (hurt(R, g, id, { by: null, dmg: 20, k: 'fly', d: g.truck.d, f: 10 }, t)) p.tk = g.truck.t; return; }
  if (m.o) { const b = g.boss; if (!b || b.hp <= 0 || p.bn === b.n) return; if (hurt(R, g, id, { by: null, dmg: m.o === 'rush' ? 18 : 12, k: 'fly', d, f: m.o === 'rush' ? 9 : 7 }, t)) p.bn = b.n; }
}
