// 史萊姆環島尋寶：同時規劃、輪流走、每輪一個小遊戲。所有結果由引擎算好，手機照時間播動畫。
import { MINI } from './trip-mini.js';
export const COST = 20, STEP = 270, LIM = 3;
export const GOODS = {
  two: { n: '雙骰', p: 5, d: '這輪擲兩顆骰子' }, pin: { n: '遙控骰', p: 8, d: '自己決定走 1 到 6 步' }, rail: { n: '高鐵票', p: 9, d: '馬上到任何一個車站' }, trap: { n: '臭豆腐', p: 4, d: '擺在腳下，下一個經過的人停下來付你 8 枚' },
  claw: { n: '夾娃娃機', p: 8, d: '從一個人身上夾走 5 到 12 枚' }, jam: { n: '塞車', p: 4, d: '讓一個人下一輪少走 3 步' }, charm: { n: '護身符', p: 5, d: '自動擋掉一次夾娃娃、臭豆腐或塞車' },
};
// 台灣外圍一圈（往南走西邊、往北走東邊），三條山路捷徑
const CITY = [[60, 14, '台北'], [46, 17, '桃園'], [35, 27, '新竹'], [28, 38, '苗栗'], [22, 50, '台中'], [16, 61, '彰化'], [12, 73, '雲林'], [12, 85, '嘉義'], [14, 97, '台南'], [21, 109, '高雄'], [32, 117, '屏東'], [43, 127, '墾丁'], [50, 116, '大武'], [58, 104, '台東'], [66, 92, '成功'], [74, 79, '花蓮'], [79, 66, '太魯閣'], [83, 52, '蘇澳'], [84, 39, '宜蘭'], [87, 26, '頭城'], [77, 14, '基隆']];
const LOOP = 30;
export const NODES = [], NAME = {};
{
  const n = CITY.length, seg = CITY.map((a, i) => Math.hypot(a[0] - CITY[(i + 1) % n][0], a[1] - CITY[(i + 1) % n][1])), len = seg.reduce((a, b) => a + b, 0);
  for (let k = 0; k < LOOP; k++) { let s = (k / LOOP) * len, i = 0; while (s > seg[i]) s -= seg[i++]; const a = CITY[i], b = CITY[(i + 1) % n], f = s / seg[i]; NODES.push({ x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, nx: [(k + 1) % LOOP], t: 'blue' }); }
  const near = (name) => { const c = CITY.find((q) => q[2] === name); let m = 1e9, r = 0; NODES.slice(0, LOOP).forEach((p, i) => { const d = Math.hypot(p.x - c[0], p.y - c[1]); if (d < m) { m = d; r = i; } }); return r; };
  for (const c of CITY) { const i = near(c[2]); NAME[i] ??= c[2]; }
  const road = (from, to, pts, types) => { const a = near(from), b = near(to); let prev = a; pts.forEach(([x, y], i) => { const id = NODES.length; NODES.push({ x, y, nx: [], t: types[i], up: 1 }); NODES[prev].nx.push(id); prev = id; }); NODES[prev].nx.push(b); return a; };
  const r1 = road('台中', '太魯閣', [[34, 52], [45, 56], [56, 58], [68, 62]], ['q', 'red', 'gift', 'q']), r2 = road('台南', '台東', [[26, 94], [37, 97], [48, 100]], ['gift', 'q', 'red']), r3 = road('宜蘭', '台北', [[73, 34], [65, 25]], ['q', 'blue']); for (const [i, n2] of [[r1, '中橫'], [r2, '南橫'], [r3, '北宜']]) NODES[i].road = n2;
  for (const c of ['台北', '台中', '高雄', '花蓮']) NODES[near(c)].t = 'rail'; const T = ['q', 'red', 'duel', 'blue', 'bank', 'q', 'blue', 'red', 'gift', 'blue', 'q', 'blue', 'duel', 'red', 'blue', 'q', 'blue', 'red', 'blue', 'q', 'gift', 'blue', 'duel', 'red', 'blue', 'q']; let k = 0; for (let i = 0; i < LOOP; i++) if (NODES[i].t === 'blue') NODES[i].t = T[k++ % T.length];
}
export const RAILS = NODES.map((n, i) => (n.t === 'rail' ? i : -1)).filter((i) => i >= 0);
export const TYPE = { blue: ['路邊撿錢', '+3 枚'], red: ['荷包失血', '-3 枚'], q: ['機會', '不知道會發生什麼'], rail: ['車站', '坐車到下一站，+2 枚'], gift: ['便利商店', '免費拿一個道具'], bank: ['郵局', '停在這裡，存款全部領走'], duel: ['下戰帖', '這輪小遊戲贏對方，拿走 8 枚'] };
/** 從某格走 n 步的所有走法 */
export function paths(from, n) { let out = [[from]]; for (let i = 0; i < n; i++) out = out.flatMap((p) => NODES[p.at(-1)].nx.map((x) => [...p, x])); return out.map((p) => p.slice(1)); }
export function steps(from, to) { const D = { [from]: 0 }, q = [from]; for (const a of q) for (const b of NODES[a].nx) if (!(b in D)) { D[b] = D[a] + 1; q.push(b); } return D[to] ?? 99; }

const PLAN = 32000, INTRO = 6500, RES = 7000, clamp = (x) => Math.max(0, Math.min(999, x));
const rank = (g) => [...g.ps].sort((a, b) => g.P[b].pine - g.P[a].pine || g.P[b].coin - g.P[a].coin);
const live = (R, g) => g.ps.filter((p) => R.on(p));
function place(R, g, from) { const taken = new Set(g.stand), far = NODES.map((_, i) => i).filter((i) => ['blue', 'red', 'q'].includes(NODES[i].t) && !taken.has(i) && steps(from, i) >= 9 && steps(from, i) <= 22 && !g.ps.some((p) => steps(g.P[p].at, i) < 3)); return R.pick(far.length ? far : NODES.map((_, i) => i).filter((i) => !taken.has(i) && NODES[i].t === 'blue')); }
function plan(R, g, t) {
  g.round++; g.phase = 'plan'; g.until = t + PLAN + (g.round === 1 ? 14000 : 0); g.dbl = g.rounds >= 5 && g.round > g.rounds - 2 ? 2 : 1; g.shop = R.shuffle(Object.keys(GOODS)).slice(0, 3); g.my = {}; g.duel = []; g.mv = null; g.gain = null;
  for (const p of g.ps) { g.my[p] = { slow: g.P[p].slow ? 3 : 0, dice: 'one', q: [] }; g.P[p].slow = 0; g.P[p].bought = 0; } if (g.round >= 3 && g.ps.length > 1) { const l = rank(g).at(-1); if (g.P[l].bag.length < LIM && R.on(l)) { const it = R.pick(['two', 'pin', 'rail', 'claw']); g.P[l].bag.push(it); g.help = { p: l, it }; } } else g.help = null;
}
function roll(R, g, p, d) { const m = g.my[p]; let n; const r = (a, b) => a + Math.floor(R.rand() * (b - a + 1)); if (m.dice === 'pin') { n = Math.max(1, Math.min(6, Math.round(d) || 1)); m.face = [n]; } else if (m.dice === 'two') { m.face = [r(1, 6), r(1, 6)]; n = m.face[0] + m.face[1]; } else if (d === 'small') { m.face = [r(1, 3)]; n = m.face[0]; } else { m.face = [r(1, 6)]; n = m.face[0]; } m.n = Math.max(1, n - m.slow); m.ways = paths(g.P[p].at, m.n); }
function go(R, g, t) { for (const p of g.ps) { const m = g.my[p]; if (!m.n) roll(R, g, p, 'one'); if (!m.path) m.path = m.ways[0]; } const o = live(R, g); g.order = o.slice((g.round - 1) % o.length).concat(o.slice(0, (g.round - 1) % o.length)); g.turn = -1; g.phase = 'move'; next(R, g, t); }
const EV = [
  (R, g, p, s) => { s.pay(p, 8); return '統一發票中獎！'; }, (R, g, p, s) => { s.pay(p, -5); return '闖紅燈被拍到，罰錢'; }, (R, g, p, s) => { for (const q of g.ps) s.pay(q, 3, 1); return '放颱風假，大家都有錢拿'; },
  (R, g, p, s) => { const it = s.gift(p); return it ? `套圈圈套中${GOODS[it].n}` : '套圈圈套中，但背包滿了'; }, (R, g, p, s) => { if (R.rand() < 0.55) { s.pay(p, 10); return '擲筊擲出聖筊，發財了'; } return '擲筊笑筊，神明沒回答'; },
  (R, g, p, s) => { let k = 0; for (const q of g.ps) if (q !== p) { s.pay(q, 2, 1); k++; } s.pay(p, -2 * k); return '手滑說要請客，每人兩枚'; }, (R, g, p, s) => { let k = 0; for (const q of g.ps) if (q !== p) k += Math.min(3, g.P[q].coin), s.pay(q, -3, 1); s.pay(p, k); return '今天生日！大家包紅包給你'; },
  (R, g, p, s) => { g.stand[0] = place(R, g, g.stand[0]); s.moved = true; return '金鳳梨攤位搬家了'; }, (R, g, p, s) => { const o = rank(g).find((q) => q !== p); if (!o) return '四下無人'; [g.P[p].at, g.P[o].at] = [g.P[o].at, g.P[p].at]; s.swap = o; return '坐錯車，跟{' + o + '}換了位置'; }, (R, g, p, s) => { const k = Math.min(g.P[p].coin, 10); if (R.rand() < 0.5) { s.pay(p, k); return '玩夾娃娃賭上十枚，翻倍了'; } s.pay(p, -k); return '玩夾娃娃花掉十枚，什麼都沒有'; },
];
function next(R, g, t) { // 走下一個人；全部的結果先算好，畫面照 key 的時間播
  g.turn++; if (g.turn >= g.order.length) return mini(R, g, t); const p = g.order[g.turn], P = g.P[p], m = g.my[p], key = [[0, P.at]], note = []; const pace = g.order.length > 8 ? 0.5 : 1; let at = 700 * pace; const before = Object.fromEntries(g.ps.map((q) => [q, [g.P[q].coin, g.P[q].pine, g.P[q].at]])), stand0 = [...g.stand];
  const s = { pay(q, d, quiet) { const o = g.P[q], v = Math.max(-o.coin, d); o.coin = clamp(o.coin + v); if (v < 0) o.lost += -v; if (!quiet || q === p) s.d += q === p ? v : 0; return -v; }, gift(q) { if (g.P[q].bag.length >= LIM) return null; const it = R.pick(Object.keys(GOODS)); g.P[q].bag.push(it); return it; }, d: 0 };
  const say = (txt, k, wait = 1500) => { note.push({ t: at, txt, k, d: s.d }); s.d = 0; at += wait * pace; }; const block = (q) => { if (!g.P[q].bag.includes('charm')) return false; g.P[q].bag.splice(g.P[q].bag.indexOf('charm'), 1); return true; };
  for (const [it, to] of m.q) {
    if (it === 'trap') { g.traps[P.at] = p; say('擺了一攤臭豆腐', 'trap', 900); } if (it === 'claw' && g.P[to]) { if (block(to)) say(`想夾{${to}}，被護身符擋掉`, 'charm'); else { const v = s.pay(to, -(5 + Math.floor(R.rand() * 8))); s.pay(p, v); say(`從{${to}}身上夾走 ${v} 枚`, 'claw'); } } if (it === 'jam' && g.P[to]) { if (block(to)) say(`想害{${to}}塞車，被擋掉`, 'charm'); else { g.P[to].slow = 1; say(`{${to}}下一輪會塞車`, 'jam', 1100); } }
  }
  key.push([at, P.at]); let end = P.at, stop = false;
  for (const n of m.path) {
    at += STEP * pace; key.push([at, n]); end = n; P.step++; if (NODES[n].t === 'bank' && n !== m.path.at(-1)) { const v = Math.min(3, P.coin); g.bank += v + 1; s.pay(p, -v); if (v) say(`存了 ${v} 枚到郵局`, 'bank', 700); key.push([at, n]); }
    const i = g.stand.indexOf(n); if (i >= 0 && P.coin >= COST) { P.coin -= COST; P.pine++; g.stand[i] = -1; g.stand[i] = place(R, g, n); s.d = -COST; say('買到金鳳梨！', 'pine', 2300); key.push([at, n]); } else if (i >= 0) { say(`錢不夠，還差 ${COST - P.coin} 枚`, 'poor', 1100); key.push([at, n]); }
    const own = g.traps[n]; if (own && own !== p) { delete g.traps[n]; if (block(p)) { say('護身符擋住臭豆腐', 'charm', 1100); key.push([at, n]); } else { const v = s.pay(p, -8); s.pay(own, v); say(`被臭味吸引，付{${own}} ${v} 枚`, 'trap', 1600); stop = true; break; } }
  }
  P.at = end; if (!stop) {
    const ty = NODES[end].t, x = g.dbl; if (ty === 'blue') { s.pay(p, 3 * x); say('路邊撿到錢', 'blue', 900); } if (ty === 'red') { s.pay(p, -3 * x); P.bad++; say('荷包失血', 'red', 900); } if (ty === 'gift') { const it = s.gift(p); if (!it) s.pay(p, 3); say(it ? `店員送了${GOODS[it].n}` : '背包滿了，換成 3 枚', 'gift', 1300); }
    if (ty === 'bank') { s.pay(p, g.bank); say(`領走郵局全部存款`, 'bank', 1500); g.bank = 4; } if (ty === 'rail') { s.pay(p, 2); const to = RAILS[(RAILS.indexOf(end) + 1) % RAILS.length]; say(`坐車到${NAME[to] || '下一站'}`, 'rail', 900); at += 700; key.push([at, to]); P.at = to; at += 300; }
    if (ty === 'duel') { const o = g.ps.filter((q) => q !== p && R.on(q)); if (o.length) { const to = [...o].sort((a, b) => g.P[b].coin - g.P[a].coin)[0]; g.duel.push([p, to]); say(`對{${to}}下戰帖`, 'duel'); } } if (ty === 'q') { let i; do i = Math.floor(R.rand() * EV.length); while (i === g.lastEv || (g.ps.length < 2 && [5, 6, 8].includes(i))); g.lastEv = i; const txt = EV[i](R, g, p, s); say(txt, 'q', 2000); if (s.swap) { at += 200; } }
  }
  key.push([at, end === P.at ? end : P.at]); g.mv = { p, t0: t, key, note, before, stand: stand0, n: m.n, face: m.face, id: g.round * 100 + g.turn, end: at }; g.until = t + at + 350;
}
function mini(R, g, t) {
  g.phase = 'intro'; g.until = t + INTRO; const n = live(R, g).length, ids = Object.keys(MINI).filter((k) => n >= (MINI[k].min || 1)); g.used = (g.used || []).filter((k) => ids.includes(k)); if (g.used.length >= ids.length) g.used = g.used.slice(-1); const id = globalThis.__mini?.[g.round - 1] ?? R.pick(ids.filter((k) => !g.used.includes(k))); g.used.push(id); g.mini = { id, ps: live(R, g), seed: Math.floor(R.rand() * 1e9) };
}
function award(R, g, t) {
  const m = g.mini, M = MINI[m.id], raw = M.end(R, g, m); g.gain = {}; g.won = []; const D = g.dbl; if (raw.pay) for (const p of m.ps) g.gain[p] = Math.round((raw.pay[p] || 0) * D); else { const s = raw.score, v = [...new Set(m.ps.map((p) => s[p] ?? -1e9))].sort((a, b) => b - a), T = [10, 7, 5, 3, 2, 1]; let before = 0; for (const x of v) { const same = m.ps.filter((p) => (s[p] ?? -1e9) === x); for (const p of same) g.gain[p] = (x <= (raw.zero ?? -1e8) ? 0 : T[Math.min(5, before)]) * D; before += same.length; } }
  const top = Math.max(...m.ps.map((p) => g.gain[p] || 0)); for (const p of m.ps) { g.P[p].coin = clamp(g.P[p].coin + (g.gain[p] || 0)); if (top > 0 && g.gain[p] === top) { g.P[p].win++; g.won.push(p); } }
  g.duels = g.duel.map(([a, b]) => { const x = g.gain[a] || 0, y = g.gain[b] || 0; if (x === y) return [a, b, 0]; const [w, l] = x > y ? [a, b] : [b, a], v = Math.min(8, g.P[l].coin); g.P[l].coin -= v; g.P[w].coin += v; return [w, l, v]; }); g.label = raw.label || null; g.phase = 'res'; g.until = t + RES;
}
function bonus(R, g, t) { // 最後頒三顆額外金鳳梨
  const by = (k) => { const m = Math.max(...g.ps.map((p) => g.P[p][k])); return m > 0 ? g.ps.filter((p) => g.P[p][k] === m) : []; }; g.bonus = [['小遊戲王', 'win', by('win')], ['走最遠', 'step', by('step')], ['散財童子', 'lost', by('lost')]]; for (const [, , a] of g.bonus) for (const p of a) g.P[p].pine++; g.phase = 'end'; g.t0 = t; g.until = t + 13500;
}
function phase(R, g, t) {
  if (g.phase === 'plan') go(R, g, t); else if (g.phase === 'move') next(R, g, t); else if (g.phase === 'intro') { g.phase = 'mini'; g.t0 = t; const m = g.mini; m.t0 = t; g.until = t + MINI[m.id].ms(g); MINI[m.id].start?.(R, g, m, t); } else if (g.phase === 'mini') award(R, g, t); else if (g.phase === 'res') (g.round >= g.rounds ? bonus : plan)(R, g, t);
  else { const sc = Object.fromEntries(g.ps.map((p) => [p, g.P[p].pine * 100 + Math.min(99, g.P[p].coin)])), w = rank(g)[0]; R.finish(sc, { extra: { title: `{${w}} 環島稱王！`, notes: ['一顆金鳳梨 100 分，一枚金幣 1 分', ...g.ps.length > 1 ? [`小遊戲贏最多：{${[...g.ps].sort((a, b) => g.P[b].win - g.P[a].win)[0]}}`] : []] } }); }
}
const fresh = () => ({ at: 0, coin: 10, pine: 0, bag: ['two'], win: 0, step: 0, bad: 0, lost: 0, slow: 0, bought: 0 });

export default {
  min: 1, opts: { len: [5, 8, 12] },
  start(R, g) { g.rounds = globalThis.__rounds || g.opt.len || 8; g.round = 0; g.P = Object.fromEntries(g.ps.map((p) => [p, fresh()])); g.traps = {}; g.bank = 4; g.stand = []; g.stand.push(place(R, g, 0)); if (g.ps.length >= 5) g.stand.push(place(R, g, g.stand[0])); g.order = [...g.ps]; plan(R, g, R.now()); },
  late(R, g, pid) { if (g.P[pid]) return; g.ps.push(pid); g.P[pid] = fresh(); g.P[pid].coin = Math.round(g.ps.reduce((a, p) => a + g.P[p].coin, 0) / g.ps.length); g.my[pid] = { slow: 0, dice: 'one', q: [] }; },
  gone(R, g) { this.check(R, g, R.now()); },
  check(R, g, now) { if (g.phase === 'plan' && live(R, g).length && live(R, g).every((p) => g.my[p].path)) { g.until = now; phase(R, g, now); } if (g.phase === 'mini') { const m = g.mini; if (MINI[m.id].done?.(R, g, m, m.ps.filter((p) => R.on(p)))) g.until = Math.min(g.until, now + 900); } },
  act(R, g, pid, m) {
    const now = R.now(); this.tick(R, g, now); if (R.s.phase !== 'play' || !g.P[pid]) return; const P = g.P[pid], my = g.my[pid];
    if (g.phase === 'plan' && !my.path) {
      if (m.k === 'buy' && g.shop.includes(m.it) && !P.bought && P.bag.length < LIM && P.coin >= GOODS[m.it].p && !my.n) { P.coin -= GOODS[m.it].p; P.bag.push(m.it); P.bought = 1; }
      if (m.k === 'use' && P.bag.includes(m.it) && !my.n && !my.used) { const it = m.it, need = ['claw', 'jam'].includes(it); if (it === 'charm' || (need && (!g.P[m.to] || m.to === pid)) || (it === 'rail' && (!RAILS.includes(m.to) || m.to === P.at))) return; P.bag.splice(P.bag.indexOf(it), 1); my.used = it; if (it === 'two' || it === 'pin') my.dice = it; else if (it === 'rail') { P.at = m.to; } else my.q.push([it, m.to]); }
      if (m.k === 'roll' && !my.n) roll(R, g, pid, m.d); if (m.k === 'walk' && my.ways?.[m.i]) { my.path = my.ways[m.i]; this.check(R, g, now); }
    }
    if (g.phase === 'mini' && m.k === 'm' && g.mini.ps.includes(pid)) { MINI[g.mini.id].act?.(R, g, g.mini, pid, m, now); this.check(R, g, now); }
    if (g.phase === 'intro' && m.k === 'ok') { g.mini.ok ??= {}; g.mini.ok[pid] = 1; if (g.mini.ps.every((p) => g.mini.ok[p] || !R.on(p)) && g.until > now + 700) g.until = now + 700; }
  },
  wake(R, g) { const w = g.phase === 'mini' ? MINI[g.mini.id].wake?.(g.mini) : null; return w ? Math.min(w, g.until) : g.until; },
  tick(R, g, now) { for (let n = 0; n < 60 && R.s.phase === 'play'; n++) { const w = this.wake(R, g); if (now < w) break; if (g.phase === 'mini' && w < g.until) MINI[g.mini.id].tick(R, g, g.mini, w); else phase(R, g, g.until); } },
  view(R, g, pid) {
    const { ps, phase, round, rounds, until, t0, dbl, shop, stand, traps, bank, mv, order, turn, help } = g, my = g.my?.[pid], m = g.mini, on = ['intro', 'mini', 'res'].includes(phase);
    return { ps, phase, round, rounds, until, t0: t0 || 0, dbl, shop, stand, traps, bank, mv: phase === 'move' ? mv : null, order, turn: turn ?? -1, help: help || null, P: Object.fromEntries(ps.map((p) => [p, { at: g.P[p].at, coin: g.P[p].coin, pine: g.P[p].pine, n: g.P[p].bag.length, slow: g.my?.[p]?.slow || 0 }])), bag: g.P[pid]?.bag || [], bought: g.P[pid]?.bought || 0,
      my: my && phase === 'plan' ? { dice: my.dice, used: my.used || null, n: my.n || 0, face: my.face || null, ways: my.ways || null, path: my.path || null, slow: my.slow } : null, ready: phase === 'plan' ? ps.filter((p) => g.my[p]?.path) : [], duel: g.duel || [], mini: on ? { id: m.id, ps: m.ps, seed: m.seed, t0: m.t0 || 0, ok: Object.keys(m.ok || {}).length } : null, m: phase === 'mini' || phase === 'res' ? MINI[m.id].view?.(m, pid, phase === 'res') ?? null : null,
      gain: phase === 'res' ? g.gain : null, won: phase === 'res' ? g.won : null, duels: phase === 'res' ? g.duels : null, label: phase === 'res' ? g.label : null, bonus: phase === 'end' ? g.bonus : null };
  },
};
