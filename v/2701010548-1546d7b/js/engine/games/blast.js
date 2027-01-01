// 果凍爆破戰：一場到底、分四段的工廠大亂鬥。前三段搶金果凍，最後一段金果凍換成命，淹水決戰。
// 走路由每支手機自己算，被炸到也由自己的手機判定，所以網路慢也不會「明明躲開還中彈」。
// 引擎管大家要一致的事：果凍彈什麼時候爆、炸到哪裡、道具、誰被黏住、誰少一條命、果凍大王往哪跳。
export const FUSE = 2300, FLAME = 480, STUCK = 6000, GHOST = 6000, PICK = 16000, READY = 4200, GAP = 4200, SHOW = 7000, DEAL = 1500, BET = 5000, ICE = 3000, GLUE = 2000, HELP = 3, BONE = 10, LIVES = 4;
export const SEG = [
  { n: '搶箱子', ms: 80000, d: '炸開箱子撿道具。被果凍困住時別人碰到你，你會掉一半東西，3 秒後再回來。' },
  { n: '機器啟動', ms: 90000, d: '輸送帶會送來新箱子，走進傳送門會從另一個出來。被困住時可以付 3 顆金果凍，請別人放你走。' },
  { n: '果凍大王', ms: 90000, d: '大王會追金果凍最多的人。炸到牠一次拿 2 顆金果凍，打倒牠的人再拿 5 顆。' },
  { n: '淹水決戰', ms: 85000, d: '水會從外圍淹進來，沒命了就出局，撐到最後的人贏。' },
];
export const PERK = {
  bomb: { n: '多一顆炸彈', d: '可以同時多放一顆' }, fire: { n: '炸更遠', d: '爆炸範圍多一格' }, shoe: { n: '跑鞋', d: '走路更快' }, kick: { n: '踢炸彈', d: '走過去就能把炸彈踢走' },
  shield: { n: '防護罩', d: '擋掉一次爆炸' }, pin: { n: '小剪刀', d: '被困住時可以自己逃出來' }, mix: { n: '頭暈菇', d: '其他人 6 秒內方向會相反' }, mega: { n: '超大炸彈', d: '上下左右一路炸到底' },
};
export const TASTE = {
  hot: { n: '辣味', d: '爆炸範圍多三格', x: '一次只能放一顆炸彈' }, mochi: { n: '麻糬', d: '按住再放開，炸彈會往前丟兩格', x: '走路會慢一點' }, pop: { n: '跳跳糖', d: '可以自己決定炸彈什麼時候爆', x: '爆炸範圍最多三格' },
  mint: { n: '薄荷', d: '炸過的地板會結冰 3 秒', x: '自己踩到也會滑' }, herb: { n: '仙草', d: '站著不動就隱形', x: '放炸彈後 3 秒會被看到' }, pud: { n: '布丁', d: '碰到你的人會被黏住 2 秒', x: '撿到跑鞋也不會變快' },
};
const DROPS = ['bomb', 'bomb', 'bomb', 'fire', 'fire', 'fire', 'shoe', 'shoe', 'kick', 'shield', 'pin', 'mix'], LIMIT = { bomb: 6, fire: 7, shoe: 4, kick: 1, shield: 1, pin: 1, mega: 1 }, BASE = { bomb: 1, fire: 2, shoe: 0, kick: 0, shield: 0, pin: 0, mega: 0 }, DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const has = (p, k) => !!p?.taste?.includes(k);
/** 口味算進去之後的能力 */
export const power = (p) => { const f = p.u.fire + (has(p, 'hot') ? 3 : 0); return { bomb: has(p, 'hot') ? 1 : p.u.bomb, fire: has(p, 'pop') ? Math.min(3, f) : Math.min(9, f), speed: (3.5 + 0.55 * (has(p, 'pud') ? 0 : p.u.shoe)) * (has(p, 'mochi') ? 0.9 : 1) }; };
/** 場地是橫的，手機橫拿剛好放滿；人少用小一號的，才不會追半天遇不到人 */
export const size = (n) => (n <= 3 ? [9, 7] : n === 4 ? [11, 7] : n === 5 ? [11, 9] : n === 6 ? [13, 9] : n <= 8 ? [13, 11] : [15, 13]);
export const spawns = (W, H, n) => { const a = [[0, 0], [W - 1, H - 1], [W - 1, 0], [0, H - 1], [(W - 1) / 2, 0], [(W - 1) / 2, H - 1], [0, (H - 1) / 2], [W - 1, (H - 1) / 2]].map(([x, y]) => [Math.round(x / 2) * 2, Math.round(y / 2) * 2]); const mid = []; for (let y = 2; y < H - 1; y += 4) for (let x = 2; x < W - 1; x += 4) mid.push([x, y]); return [...a, ...mid, ...a].slice(0, n); };
/** 五種設備配置：兩條輸送帶加一組傳送門。belts：[經過的格子, 出口] */
export function machine(W, H, k) {
  if (k === 2 && W < 11) k = 0; const cx = (W - 1) / 2, ey = 2 * Math.round((H - 1) / 4), at = (x, y) => y * W + x, col = (x, a, b) => { const s = Math.sign(b - a), p = []; for (let y = a; y !== b + s; y += s) p.push(at(x, y)); return { p, d: s * W, out: at(x, b + s) }; }, row = (y, a, b) => { const s = Math.sign(b - a), p = []; for (let x = a; x !== b + s; x += s) p.push(at(x, y)); return { p, d: s, out: at(b + s, y) }; };
  return [
    () => ({ belts: [col(2, H - 2, 1), col(W - 3, 1, H - 2)], hole: [at(4, 2), at(W - 5, H - 3)] }), () => ({ belts: [row(2, 1, W - 2), row(H - 3, W - 2, 1)], hole: [at(4, 0), at(W - 5, H - 1)] }),
    () => ({ belts: [col(4, 1, H - 2), col(W - 5, H - 2, 1)], hole: [at(2, 2), at(W - 3, H - 3)] }), () => ({ belts: [row(2, 1, W - 2), row(H - 3, 1, W - 2)], hole: [at(2, 0), at(W - 3, H - 1)] }),
    () => ({ belts: [row(ey, 1, Math.floor(cx) - 2), row(H - 1 - ey, W - 2, Math.ceil(cx) + 2)], hole: [at(4, 0), at(W - 5, H - 1)] }),
  ][k]();
}
export const CARGO = 600; // 箱子在輸送帶上走一格的時間
export const cargoAt = (g, c, t) => g.belts[c.b].p[Math.max(0, Math.min(g.belts[c.b].p.length - 1, Math.floor((t - c.t) / CARGO)))];
/** 機器只在第二、三段有電 */
export const powered = (g) => g.seg === 1 || g.seg === 2;

function build(R, g) {
  const [W, H] = g.size, cx = (W - 1) / 2, cy = (H - 1) / 2, m = machine(W, H, g.kind), sp = spawns(W, H, g.ps.length), at = (x, y) => y * W + x; Object.assign(g, m);
  const safe = new Set([...sp.flatMap(([x, y]) => [[0, 0], ...DIR].map(([a, b]) => (x + a < 0 || x + a >= W || y + b < 0 || y + b >= H ? -1 : at(x + a, y + b)))), ...m.belts.flatMap((b) => [...b.p, b.out]), ...m.hole]);
  const open = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!(x % 2 && y % 2) && !safe.has(at(x, y))) open.push(at(x, y)); const map = Array.from({ length: W * H }, (_, i) => ((i % W) % 2 && Math.floor(i / W) % 2 ? '#' : '.'));
  for (const i of R.shuffle(open).slice(0, 3)) for (const q of [i, at(W - 1 - (i % W), Math.floor(i / W)), at(i % W, H - 1 - Math.floor(i / W)), W * H - 1 - i]) if (map[q] === '.' && !safe.has(q)) map[q] = ',';
  g.map = map.join(''); g.box = {}; g.item = {}; for (const i of open) if (map[i] !== ',' && R.rand() < 0.76) g.box[i] = loot(R, 0.46, 0.22); g.mid = open.concat([...m.belts.flatMap((b) => b.p)]).filter((i) => Math.abs((i % W) - cx) <= 2 && Math.abs(Math.floor(i / W) - cy) <= 1.5); return sp;
}
const loot = (R, item, gold) => { const r = R.rand(); return r < item ? R.pick(DROPS) : r < item + gold ? 'g1' : 1; };
export function spiral(W, H) { const out = []; let a = 0, b = 0, c = W - 1, d = H - 1; while (a <= c && b <= d) { for (let x = a; x <= c; x++) out.push(b * W + x); b++; for (let y = b; y <= d; y++) out.push(y * W + c); c--; if (b <= d) { for (let x = c; x >= a; x--) out.push(d * W + x); d--; } if (a <= c) { for (let y = d; y >= b; y--) out.push(y * W + a); a++; } } return out; }

/** 麻糬把彈從 c 往 d 的方向丟：先試兩格外，再試三格、一格。回傳落點或 null */
export function toss(g, c, d, ok) { const W = g.size[0], n = W * g.size[1]; for (const k of [2, 3, 1]) { const j = c + d * k; if (j >= 0 && j < n && (Math.abs(d) > 1 || Math.floor(j / W) === Math.floor(c / W)) && ok(j)) return j; } return null; }
const cell = (g, x, y) => y * g.size[0] + x, xy = (g, i) => [i % g.size[0], Math.floor(i / g.size[0])];
export const solid = (g, i) => g.map[i] === '#' || g.box[i] != null || (g.gone ? g.gone.has(i) : false);
export const bombAt = (g, b, t) => { if (!b.k) return b.c; const n = Math.min(b.k.n, Math.floor(Math.max(0, t - b.k.t) / 110)); return b.c + b.k.d * n; };
const DRY = 12000; // 決戰開始後多久才淹
export const filled = (g, t) => { if (g.seg !== 3 || !['play', 'show'].includes(g.phase)) return 0; const n = g.size[0] * g.size[1]; return Math.max(0, Math.min(n, Math.floor(((t - g.t0 - DRY) / (SEG[3].ms - DRY)) * n))); };
const wet = (g, t) => new Set(g.spiral.slice(0, filled(g, t)));
/** 已經淹到只剩中間一小塊，不能再回場 */
export const tiny = (g, t) => filled(g, t) > g.size[0] * g.size[1] * 0.72;
const spot = (R, g, id) => { const d = R.env.spot?.(id), p = g.P[id]; return Array.isArray(d) && d[0] >= (p.inv || 0) - 2100 && d.length >= 4 ? [d[1], d[2]] : p.at; };

/** 把東西散落在 c 附近的空地 */
function scatter(R, g, c, list, t) {
  const [W, H] = g.size, sunk = wet(g, t + 1500), q = [c], seen = new Set(q), spots = []; for (let n = 0; n < q.length && spots.length < list.length; n++) { const i = q[n]; if (!solid(g, i) && !g.item[i] && !sunk.has(i)) spots.push(i); const [x, y] = xy(g, i); for (const [dx, dy] of R.shuffle(DIR)) { const a = x + dx, b = y + dy, j = cell(g, a, b); if (a >= 0 && b >= 0 && a < W && b < H && !seen.has(j) && g.map[j] !== '#') { seen.add(j); q.push(j); } } }
  spots.forEach((i, k) => { g.item[i] = list[k]; });
}
const coins = (n) => { const out = []; while (n > 0) { const k = n > 8 ? 3 : n > 4 ? 2 : 1; out.push('g' + k); n -= k; } return out; };
function add(p, it) { if (it[0] === 'g') { p.gold += +it.slice(1); return; } if (it !== 'mix') p.u[it] = Math.min(LIMIT[it], p.u[it] + 1); }

export function rays(g, c0, r, all) { const [W, H] = g.size, [x0, y0] = xy(g, c0), out = [c0]; for (const [dx, dy] of DIR) for (let n = 1; n <= r; n++) { const x = x0 + dx * n, y = y0 + dy * n, i = cell(g, x, y); if (x < 0 || x >= W || y < 0 || y >= H || g.map[i] === '#' || g.gone?.has(i)) break; out.push(i); if (g.box[i] != null && !all) break; } return out; }
export const body = (g, b) => [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, c]) => cell(g, b.x + a, b.y + c));
function explode(R, g, first, t, from) { // first：一顆彈；from：果凍大王噴的格子
  const q = first ? [first] : [], done = new Set(), cells = {}, ice = [], hits = []; g.gone = wet(g, t); if (from) for (const i of from) cells[i] = 'boss'; const boss = g.boss && !g.boss.dead && t > g.boss.t0 + 1200 ? new Set(body(g, g.boss)) : null;
  const chain = () => { for (const o of g.bombs) if (!done.has(o.id) && !q.includes(o) && cells[bombAt(g, o, t)] !== undefined) q.push(o); }; chain();
  while (q.length) { const b = q.shift(); if (done.has(b.id)) continue; done.add(b.id); const own = rays(g, bombAt(g, b, t), b.r, b.all); for (const i of own) cells[i] ??= b.by; if (b.ice) ice.push(...own); if (boss && own.some((i) => boss.has(i))) hits.push(b.by); chain(); }
  g.bombs = g.bombs.filter((b) => !done.has(b.id)); const born = [];
  for (const i of Object.keys(cells)) { if (g.box[i] != null) { const d = g.box[i]; delete g.box[i]; if (d !== 1) born.push([i, d]); } else if (g.item[i]?.[0] !== 'g') delete g.item[i]; }
  for (const k of [...g.cargo]) { const i = cargoAt(g, k, t); if (cells[i] !== undefined) { g.cargo.splice(g.cargo.indexOf(k), 1); if (k.x !== 1) born.push([i, k.x]); } }
  g.fl = [...g.fl.filter((f) => t - f.t < ICE + 1500), { id: ++g.bid, t, c: cells, ...(ice.length ? { i: [...new Set(ice)] } : {}) }];
  for (const [i, d] of born) g.item[i] ? scatter(R, g, +i, [d], t) : (g.item[i] = d); g.gone = null; for (const by of hits) hurt(R, g, by, t);
}

// ---------- 果凍大王 ----------
const HOP = 760, SPRAY = 10000, PUFF = 2000;
function spawnBoss(R, g, t) {
  const [W, H] = g.size, cx = (W - 1) / 2, cy = (H - 1) / 2; g.map = [...g.map].map((c, i) => { const [x, y] = xy(g, i); return c === '#' && Math.abs(x - cx) <= 2 && Math.abs(y - cy) <= 1 ? '.' : c; }).join(''); for (const i of g.mid) delete g.box[i];
  const n = g.ps.filter((p) => R.on(p)).length, x = Math.floor(cx), y = Math.floor(cy); g.boss = { x, y, fx: x, fy: y, h: t + 1800, t0: t + 1800, t: t + 3400, sp: t + 1800 + SPRAY, max: n <= 4 ? n * 4 : 8 + n * 2, hp: n <= 4 ? n * 4 : 8 + n * 2, n: 0 }; R.event({ k: 'king' });
}
function hop(R, g, t) {
  const b = g.boss, [W, H] = g.size, ok = g.ps.filter((p) => R.on(p) && ['ok', 'stuck'].includes(g.P[p].st)), top = Math.max(0, ...ok.map((p) => g.P[p].gold)), who = ok.filter((p) => g.P[p].gold === top).map((p) => [p, spot(R, g, p)]).sort((a, c) => Math.hypot(a[1][0] - b.x, a[1][1] - b.y) - Math.hypot(c[1][0] - b.x, c[1][1] - b.y))[0];
  if (t >= b.sp - PUFF) { b.t = b.sp + 500; return; } b.t = t + (b.hp <= b.max / 2 ? HOP * 0.75 : HOP); b.fx = b.x; b.fy = b.y; b.h = t; b.n++; b.to = who?.[0] ?? null; if (!who) return;
  const dx = who[1][0] - b.x - 0.5, dy = who[1][1] - b.y - 0.5; let sx = Math.abs(dx) > 0.7 ? Math.sign(dx) : 0, sy = Math.abs(dy) > 0.7 ? Math.sign(dy) : 0; if (sx && sy) { if (R.rand() < Math.abs(dx) / (Math.abs(dx) + Math.abs(dy))) sy = 0; else sx = 0; }
  b.x = Math.max(0, Math.min(W - 2, b.x + sx)); b.y = Math.max(0, Math.min(H - 2, b.y + sy)); for (const i of body(g, b)) if (g.box[i] != null) { const d = g.box[i]; delete g.box[i]; if (d !== 1) g.item[i] = d; }
}
function hurt(R, g, by, t) {
  const b = g.boss, p = g.P[by]; if (!b || b.dead || !p) return; b.hp--; b.hurt = t; p.gold += 2; p.hit = (p.hit || 0) + 1; if (b.hp > 0) return R.event({ k: 'bonk', pid: by });
  p.gold += 5; p.u.mega = 1; b.dead = t; b.by = by; R.stat(by, 'boss'); R.event({ k: 'kingdown', pid: by });
}
function burst(R, g, t) { const b = g.boss; b.dead = t; g.fl.push({ id: ++g.bid, t, c: Object.fromEntries(body(g, b).map((i) => [i, 'boss'])) }); scatter(R, g, cell(g, b.x, b.y), coins(Math.min(24, b.hp * 2 + 5)), t); R.event({ k: 'kingpop' }); }

// ---------- 黏住、戳破、回場 ----------
const mates = (g, a, b) => a === b || (g.team && g.team[a] === g.team[b]);
const alive = (g) => g.ps.filter((p) => g.P[p] && g.P[p].st !== 'out');
function free(R, g, id, by, t) { const p = g.P[id]; Object.assign(p, { st: 'ok', t, inv: t + 2000, help: 0, deal: null }); R.event({ k: 'free', pid: id, by }); }
function pop(R, g, id, t, crush) { // 戳破：前三段掉東西再回來，決戰少一條命
  const p = g.P[id]; if (!p || p.st === 'out' || p.st === 'down') return; const by = crush ? null : p.by, b = by && by !== 'boss' && !mates(g, by, id) ? g.P[by] : null, c = p.c ?? cell(g, ...p.at); Object.assign(p, { help: 0, deal: null, by: null, t }); p.lost = (p.lost || 0) + 1;
  if (b) { b.kill = (b.kill || 0) + 1; R.stat(by, 'boom'); (g.grudge[id] ??= {})[by] = (g.grudge[id][by] || 0) + 1; }
  if (g.seg < 3) {
    if (b) b.gold += 3; const extra = Object.keys(BASE).flatMap((k) => (k === 'mega' ? [] : Array(p.u[k] - BASE[k]).fill(k))), lose = R.shuffle(extra).slice(0, Math.floor(extra.length / 2 + R.rand())), gold = Math.floor(p.gold / 2); for (const k of lose) p.u[k]--; p.gold -= gold; scatter(R, g, c, [...coins(gold), ...lose], t);
    p.st = 'down'; p.rt = t + 3000; R.event({ k: 'out', pid: id, by, gold });
  } else {
    p.lives--; const dry = !tiny(g, t) || g.spiral.length - filled(g, t + 4000) > 3; if (p.lives > 0 && dry) { p.st = 'down'; p.rt = t + 2000; } else { p.lives = 0; p.st = 'out'; p.gt = t + 1500; p.betT = t + BET; g.out = g.out.filter((q) => q !== id); g.out.push(id); }
    R.event({ k: 'out', pid: id, by, left: p.lives });
    if (b && b.st === 'out' && !b.back && !tiny(g, t) && R.on(by)) { b.back = 1; b.lives = 1; b.st = 'down'; b.rt = t + 1200; R.event({ k: 'back', pid: by, of: id }); }
    check(R, g, t);
  }
}
function revive(R, g, id, t) {
  const p = g.P[id]; if (!R.on(id)) { p.rt = t + 2000; return; } const sunk = wet(g, t + 6000), ok = (i) => !solid(g, i) && !sunk.has(i) && !g.bombs.some((b) => b.c === i); let i = cell(g, ...p.home); if (!ok(i)) { const all = g.spiral.filter(ok); i = all.length ? R.pick(all.slice(-Math.ceil(all.length / 2))) : g.spiral.at(-1); }
  Object.assign(p, { st: 'ok', t, inv: t + 2000, at: xy(g, i), c: null, sp: (p.sp || 0) + 1 }); delete g.box[i];
}
function check(R, g, t) { // 決戰：剩一邊就結束
  if (g.phase !== 'play' || g.seg !== 3) return; const a = alive(g), sides = g.team ? new Set(a.map((p) => g.team[p])).size : a.length; if (sides > 1) return; crown(R, g, a.length ? a : g.out.slice(-1), t);
}
function crown(R, g, w, t) { g.phase = 'show'; g.until = t + SHOW; g.win = g.team && w.length ? g.ps.filter((p) => g.team[p] === g.team[w[0]]) : w; g.right = g.ps.filter((p) => !g.win.includes(p) && g.win.includes(g.P[p].bet)); }

// ---------- 流程 ----------
const fresh = (g, at, t) => ({ u: { ...BASE }, gold: 0, lives: 0, taste: [], home: at, at, st: 'ok', t: 0, inv: 0, sp: 1 });
function start(R, g, t, seg) { // 進入第 seg 段
  g.seg = seg; g.bombs = []; g.fl = []; g.cargo = []; g.mix = null; g.gone = null; g.boss = null; g.nextBox = 0;
  for (const id of g.ps) { const p = g.P[id]; if (p.st === 'stuck') free(R, g, id, null, t); if (p.st === 'down') p.rt = t; Object.assign(p, { glue: 0, help: 0, deal: null }); }
}
function go(R, g, t) { g.phase = 'play'; g.t0 = t; g.until = t + SEG[g.seg].ms; for (const id of g.ps) { const p = g.P[id]; if (p.st === 'ok') p.inv = t + 1000; } if (g.seg === 1) g.nextBox = t + 600; if (g.seg === 2) spawnBoss(R, g, t); check(R, g, t); }
function phase(R, g, t) {
  if (g.phase === 'pick') { for (const id of g.ps) g.P[id].taste = [g.pick[id] || R.pick(Object.keys(TASTE))]; g.pick = {}; g.phase = 'ready'; g.until = t + READY; } else if (g.phase === 'ready' || g.phase === 'gap') go(R, g, t);
  else if (g.phase === 'play') {
    if (g.seg === 3) { const a = alive(g), top = Math.max(...a.map((p) => g.P[p].lives)); return crown(R, g, a.filter((p) => g.P[p].lives === top), t); }
    if (g.seg === 2) { // 金果凍換命
      start(R, g, t, 3); g.phase = 'swap'; g.until = t + PICK; g.pick = {}; for (const id of g.ps) { const p = g.P[id]; p.lives = 1 + Math.min(LIVES - 1, Math.floor(p.gold / BONE)); if (p.st !== 'out') Object.assign(p, { st: R.on(id) ? 'ok' : 'out', at: p.home, sp: p.sp + 1, c: null }); if (p.st === 'out') { p.lives = 0; g.out.push(id); } } return;
    }
    start(R, g, t, g.seg + 1); g.phase = 'gap'; g.until = t + GAP;
  } else if (g.phase === 'swap') { for (const id of g.ps) { const p = g.P[id], o = g.pick[id]; if (p.st !== 'out') p.taste.push(TASTE[o] ? o : R.pick(Object.keys(TASTE).filter((k) => !p.taste.includes(k)))); } g.pick = {}; g.phase = 'ready'; g.until = t + READY; } else if (g.phase === 'show') finish(R, g);
}
function finish(R, g) {
  const s = {}, rest = g.ps.filter((p) => !g.win.includes(p) && !g.right.includes(p)).sort((a, b) => g.out.indexOf(b) - g.out.indexOf(a)), nm = (l) => l.map((p) => `{${p}}`).join('、'); g.win.forEach((p) => { s[p] = 10; }); g.right.forEach((p) => { s[p] = 8; }); rest.forEach((p, i) => { s[p] = Math.max(1, (g.right.length ? 6 : 7) - i); });
  const best = (k) => { const v = Math.max(...g.ps.map((p) => g.P[p][k] || 0)); return v ? [g.ps.filter((p) => (g.P[p][k] || 0) === v).slice(0, 2), v] : null; }, notes = [], kill = best('kill'), hit = best('hit'), kind = best('kind'); if (g.right.length) notes.push(`${nm(g.right)}猜中冠軍，拿第二名的分數`); if (kill) notes.push(`炸到最多人：${nm(kill[0])}（${kill[1]} 次）`); if (g.king) notes.push(`打倒果凍大王的人：{${g.king}}`); else if (hit) notes.push(`炸到大王最多次：${nm(hit[0])}（${hit[1]} 次）`); if (kind) notes.push(`最常收金果凍放人：${nm(kind[0])}（${kind[1]} 次）`);
  let feud = null; for (const [a, o] of Object.entries(g.grudge)) for (const [b, n] of Object.entries(o)) if (n > (feud?.[2] || 1)) feud = [a, b, n]; if (feud) notes.push(`最愛炸同一個人：{${feud[1]}}炸了{${feud[0]}} ${feud[2]} 次`);
  R.finish(s, { extra: { notes: notes.slice(0, 4), title: g.team ? (g.win.length ? (g.team[g.win[0]] ? '藍隊獲勝！' : '紅隊獲勝！') : null) : null } });
}

function next(R, g) {
  let b = [g.until, (t) => phase(R, g, t)]; const see = (t, f) => { if (t < b[0]) b = [t, f]; }; if (g.phase !== 'play') return b;
  for (const x of g.bombs) see(x.t, (t) => explode(R, g, x, t));
  for (const id of g.ps) { const p = g.P[id]; if (p.st === 'stuck') see(p.deal ? p.deal.t : p.t + STUCK, (t) => pop(R, g, id, t)); if (p.st === 'down') see(p.rt, (t) => revive(R, g, id, t)); if (p.st === 'out' && p.betT && !p.bet && !g.team) see(p.betT, () => { p.betT = 0; const a = alive(g); if (a.length > 1) p.bet = a.sort((x, y) => g.P[y].lives - g.P[x].lives)[0]; }); }
  if (g.nextBox) see(g.nextBox, (t) => { g.nextBox = t + (g.ps.length > 6 ? 3600 : 4800); if (t < g.until - 8000) g.belts.forEach((l, i) => g.cargo.push({ id: ++g.bid, b: i, t: t + i * 300, x: loot(R, 0.5, 0.38) === 1 ? 'g2' : loot(R, 0.55, 0.45) })); });
  for (const k of g.cargo) see(k.t + g.belts[k.b].p.length * CARGO, (t) => { g.cargo.splice(g.cargo.indexOf(k), 1); const o = g.belts[k.b].out, [x, y] = xy(g, o), at = [[0, 0], ...R.shuffle(DIR), [2, 0], [-2, 0], [0, 2], [0, -2]].map(([a, c]) => (x + a < 0 || x + a >= g.size[0] || y + c < 0 || y + c >= g.size[1] ? -1 : cell(g, x + a, y + c))).find((i) => i >= 0 && g.map[i] !== '#' && g.box[i] == null && !g.item[i] && !g.hole.includes(i) && !g.belts.some((l) => l.p.includes(i)) && !g.bombs.some((q) => bombAt(g, q, t) === i)); if (at != null) g.box[at] = k.x; });
  const k = g.boss; if (k && !k.dead) { see(k.t, (t) => hop(R, g, t)); see(k.sp, (t) => { k.sp = t + SPRAY; explode(R, g, null, t, body(g, k).flatMap((i) => rays(g, i, 4))); }); see(g.t0 + SEG[2].ms - 11000, (t) => burst(R, g, t)); }
  return b;
}

export default {
  min: 2, opts: { mode: [1, 2] },
  start(R, g) {
    const t = R.now(); g.size = size(g.ps.length); g.kind = globalThis.__kind ?? R.int(5); g.spiral = spiral(...g.size); g.bid = 0; g.out = []; g.grudge = {}; const sp = R.shuffle(build(R, g)); g.P = {}; g.ps.forEach((id, i) => { g.P[id] = fresh(g, sp[i % sp.length], t); });
    g.team = g.opt.mode === 2 && g.ps.length >= 3 ? Object.fromEntries(R.shuffle(g.ps).map((p, i) => [p, i % 2])) : null; g.pick = {}; start(R, g, t, 0); g.phase = 'pick'; g.until = t + PICK;
  },
  late(R, g, pid) { if (g.ps.includes(pid)) return; const sp = spawns(...g.size, g.ps.length + 1); g.ps.push(pid); if (g.team) g.team[pid] = g.ps.length % 2; const p = (g.P[pid] = fresh(g, sp.at(-1), R.now())); p.taste = g.phase === 'pick' ? [] : [R.pick(Object.keys(TASTE))]; if (g.seg === 3) { p.st = 'out'; p.betT = R.now() + BET; g.out.unshift(pid); } else Object.assign(p, { st: 'down', rt: R.now() + 1500 }); },
  gone(R, g, pid) { const p = g.P[pid], t = R.now(); if (g.phase === 'play' && g.seg === 3 && p.st !== 'out') { p.lives = 1; if (p.st === 'down') p.st = 'ok'; p.by = null; pop(R, g, pid, t); } else if (g.seg < 3 && p.st !== 'down') Object.assign(p, { st: 'down', rt: t + 2000, help: 0, deal: null }); this.full(R, g); },
  full(R, g) { if ((g.phase === 'pick' || g.phase === 'swap') && g.ps.every((p) => g.pick[p] || !R.on(p) || g.P[p].st === 'out')) { const t = R.now(); g.until = Math.min(g.until, t + 700); } },
  act(R, g, pid, m) {
    const now = R.now(); this.tick(R, g, now); if (R.s.phase !== 'play' || !g.ps.includes(pid)) return; const p = g.P[pid], W = g.size[0], n = W * g.size[1], at = Math.max(now - 400, Math.min(now, Number(m.at) || now));
    if (g.phase === 'pick' || g.phase === 'swap') { if (m.k === 'pick' && TASTE[m.p] && !p.taste.includes(m.p) && p.st !== 'out') { g.pick[pid] = m.p; this.full(R, g); } return; }
    if (g.phase !== 'play') return; const c = Number.isInteger(m.c) && m.c >= 0 && m.c < n ? m.c : null, busy = (i) => g.bombs.some((b) => bombAt(g, b, now) === i), okc = (i) => !solid(g, i) && !busy(i) && !(powered(g) && g.hole.includes(i)), P = power(p);
    if (m.k === 'b' && p.st === 'ok' && c != null && g.bombs.filter((b) => b.by === pid && !b.gh).length < P.bomb) {
      const mega = m.mega && p.u.mega && g.seg === 3; let to = c, th = null; if (has(p, 'mochi') && [1, -1, W, -W].includes(m.d)) { const j = toss(g, c, m.d, okc); if (j != null) { to = j; th = c; } }
      if (okc(to)) { if (mega) p.u.mega = 0; g.bombs.push({ id: ++g.bid, c: to, by: pid, r: mega ? 99 : P.fire, t: at + FUSE, n: m.n, ...(mega ? { all: 1 } : {}), ...(th != null ? { th, tt: at } : {}), ...(has(p, 'mint') ? { ice: 1 } : {}) }); }
    }
    if (m.k === 'det' && p.st === 'ok' && has(p, 'pop')) { const b = g.bombs.find((x) => x.by === pid && !x.gh); if (b && now - (b.t - FUSE) > 250) explode(R, g, b, now); }
    if (m.k === 'gb' && p.st === 'out' && c != null && okc(c) && now >= (p.gt || 0)) { p.gt = now + GHOST; g.bombs.push({ id: ++g.bid, c, by: pid, r: 1, t: now + FUSE + 300, gh: 1 }); }
    if (m.k === 'bet' && p.st === 'out' && p.betT && !p.bet && !g.team && g.P[m.pid] && g.P[m.pid].st !== 'out') { p.bet = m.pid; p.betT = 0; R.event({ k: 'bet', pid, on: m.pid }); }
    if (m.k === 'take' && c != null && p.st === 'ok' && g.item[c]) { const it = g.item[c]; delete g.item[c]; add(p, it); if (it === 'mix') g.mix = { by: pid, t: now + 6000 }; R.event({ k: 'got', pid, it }); }
    if (m.k === 'hit' && p.st === 'ok' && now >= (p.inv || 0)) { if (p.u.shield) { p.u.shield = 0; p.inv = now + 1300; R.event({ k: 'shield', pid }); } else { p.st = 'stuck'; p.t = now; p.c = c ?? cell(g, ...p.at); p.by = m.by === 'boss' ? 'boss' : g.P[m.by] ? m.by : null; R.event({ k: 'stuck', pid, by: p.by }); } }
    if (m.k === 'pin' && p.st === 'stuck' && !p.deal && p.u.pin) { p.u.pin = 0; free(R, g, pid, pid, now); }
    if (m.k === 'help' && p.st === 'stuck' && powered(g) && p.gold >= HELP && !p.help) { p.help = 1; R.event({ k: 'help', pid }); }
    if (m.k === 'touch' && p.st === 'ok' && now >= (p.glue || 0)) { const q = g.P[m.pid]; if (q?.st === 'stuck' && !q.deal && now - q.t > 450) { if (m.pid !== pid && mates(g, pid, m.pid)) free(R, g, m.pid, pid, now); else { if (has(q, 'pud')) { p.glue = now + GLUE; R.event({ k: 'glue', pid, by: m.pid }); } if (q.help && q.gold >= HELP) { q.deal = { by: pid, t: now + DEAL }; R.event({ k: 'deal', pid, of: m.pid }); } else pop(R, g, m.pid, now); } } }
    if (m.k === 'deal') { const q = g.P[m.pid]; if (q?.st === 'stuck' && q.deal?.by === pid) { if (m.v) { q.gold -= HELP; p.gold += HELP; p.kind = (p.kind || 0) + 1; free(R, g, m.pid, pid, now); } else pop(R, g, m.pid, now); } }
    if (m.k === 'crush' && p.st !== 'out' && p.st !== 'down' && c != null && wet(g, now + 150).has(c)) pop(R, g, pid, now, true);
    if (m.k === 'boot' && p.st === 'ok' && p.u.kick && [1, -1, W, -W].includes(m.d)) {
      const b = g.bombs.find((x) => x.id === m.id); if (b && !b.k) { let k = 0, i = b.c; for (;;) { const j = i + m.d, wrap = Math.abs(m.d) === 1 && Math.floor(j / W) !== Math.floor(i / W); if (j < 0 || j >= n || wrap || !okc(j)) break; i = j; k++; } if (k) b.k = { d: m.d, n: k, t: at }; }
    }
  },
  wake(R, g) { return next(R, g)[0]; },
  tick(R, g, now) { if (g.boss?.by) g.king = g.boss.by; for (let n = 0; n < 400 && R.s.phase === 'play'; n++) { const [t, f] = next(R, g); if (t > now) return; f(t); } },
  view(R, g) { const { ps, phase, seg, until, t0, size, kind, team, pick, P, map, belts, hole, box, item, bombs, fl, boss, cargo, out, win, right, mix } = g; return { ps, phase, seg, until, t0, size, kind, team, pick, P, map, belts, hole, box: Object.keys(box).map(Number), item, bombs, fl, boss, cargo: cargo.map(({ id, b, t }) => ({ id, b, t })), out, win: phase === 'show' ? win : null, right: phase === 'show' ? right : null, mix }; },
};
