// 果凍爆破戰：放果凍彈炸開箱子、撿道具、把別人黏住。
// 走路由每支手機自己算，被炸到也由自己的手機判定，所以網路慢也不會「明明躲開還中彈」。
// 引擎管大家要一致的事：果凍彈什麼時候爆、炸到哪裡、道具、誰被黏住、誰出局。
export const FUSE = 2300, FLAME = 480, STUCK = 4500, GHOST = 6000, ROUND = 95000, PICK = 12000, READY = 4200, SHOW = 6500;
export const PERK = {
  bomb: { n: '多一顆彈', d: '一次可以多放一顆' }, fire: { n: '火力加一', d: '果凍噴得更遠' }, shoe: { n: '跑鞋', d: '走路更快' }, kick: { n: '踢彈腿', d: '走過去就能踢走果凍彈' },
  shield: { n: '護身泡泡', d: '擋掉一次爆炸' }, pin: { n: '小剪刀', d: '被黏住時可以自己剪開' }, mix: { n: '迷糊菇', d: '別人方向相反 6 秒' },
};
const DROPS = ['bomb', 'bomb', 'bomb', 'fire', 'fire', 'fire', 'shoe', 'shoe', 'kick', 'shield', 'pin', 'mix'], LIMIT = { bomb: 6, fire: 7, shoe: 4, kick: 1, shield: 1, pin: 1 };
// # 牆　. 空地　? 可能有箱子　o 傳送口　, 草叢（躲進去別人看不到）　>v<^ 輸送帶
export const STAGE = [
  { name: '果凍工廠', tip: '最基本的場地，先炸箱子撿道具。' }, { name: '傳送樂園', tip: '踩進圓洞會從另一個洞出來。' }, { name: '捉迷藏草原', tip: '躲進草叢，別人就看不到你。' },
  { name: '輸送帶倉庫', tip: '黃色箭頭會推著你走。' }, { name: '火力全開', tip: '大家一開始就有三顆彈和超強火力。' },
];
/** 場地是橫的，手機橫拿剛好放滿 */
export const size = (n) => (n <= 5 ? [11, 9] : n <= 8 ? [13, 11] : [15, 13]);
export const spawns = (W, H, n) => { const a = [[0, 0], [W - 1, H - 1], [W - 1, 0], [0, H - 1], [(W - 1) / 2, 0], [(W - 1) / 2, H - 1], [0, (H - 1) / 2], [W - 1, (H - 1) / 2]].map(([x, y]) => [Math.round(x / 2) * 2, Math.round(y / 2) * 2]); const mid = []; for (let y = 2; y < H - 1; y += 4) for (let x = 2; x < W - 1; x += 4) mid.push([x, y]); return [...a, ...mid, ...a].slice(0, n); };

function build(R, g) {
  const [W, H] = g.size, k = g.stage, m = []; const cx = (W - 1) / 2, cy = (H - 1) / 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let c = x % 2 && y % 2 ? '#' : '?'; const mx = Math.min(x, W - 1 - x), my = Math.min(y, H - 1 - y);
    if (k === 1 && ((mx === 2 && my === 2) || (x === cx && y === cy))) c = mx === 2 && my === 2 ? 'o' : '.';
    if (k === 2 && c === '?' && ((mx + my) % 5 >= 3 || (mx === 2 && my % 4 === 2))) c = ',';
    if (k === 3 && mx === 2 && my >= 2) c = x < cx ? '^' : 'v'; if (k === 3 && my === 2 && mx >= 2) c = y < cy ? '>' : '<'; if (k === 3 && x === W - 3 && y === 2) c = 'v'; if (k === 3 && x === 2 && y === H - 3) c = '^'; if (k === 3 && x === W - 3 && y === H - 3) c = '<';
    if (k === 4 && x % 2 && y % 2 && (x + y) % 4 === 0) c = '.';
    m.push(c);
  }
  const sp = spawns(W, H, g.ps.length), safe = new Set(sp.flatMap(([x, y]) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => x + a < 0 || x + a >= W || y + b < 0 || y + b >= H ? -1 : (y + b) * W + x + a)));
  for (const [x, y] of sp) if ('#o'.includes(m[y * W + x])) m[y * W + x] = '.';
  const dens = [0.78, 0.7, 0.72, 0.68, 0.45][k]; g.map = m.map((c) => (c === '?' ? '.' : c)).join(''); g.box = {}; g.item = {};
  m.forEach((c, i) => { if (c === '?' && !safe.has(i) && R.rand() < dens) g.box[i] = R.rand() < 0.42 ? R.pick(DROPS) : 1; });
  return sp;
}
function spiral(W, H) { const out = []; let a = 0, b = 0, c = W - 1, d = H - 1; while (a <= c && b <= d) { for (let x = a; x <= c; x++) out.push(b * W + x); b++; for (let y = b; y <= d; y++) out.push(y * W + c); c--; if (b <= d) { for (let x = c; x >= a; x--) out.push(d * W + x); d--; } if (a <= c) { for (let y = d; y >= b; y--) out.push(y * W + a); a++; } } return out; }

const fresh = (g, id) => { const u = { bomb: 1, fire: 2, shoe: 0, kick: 0, shield: 0, pin: 0 }; if (g.stage === 4) Object.assign(u, { bomb: 3, fire: 5, shoe: 1 }); return u; };
function add(u, p) { if (p === 'mix') return; u[p] = Math.min(LIMIT[p], u[p] + 1); }

function open(R, g, t) { // 新的一局：先挑強化
  g.round++; g.stage = g.order[(g.round - 1) % g.order.length]; g.phase = 'pick'; g.until = t + PICK; g.pick = {}; g.offer = R.shuffle(['bomb', 'fire', 'shoe', 'kick', 'shield', 'pin']).slice(0, 3); g.low = null;
  if (g.round > 1) { const s = g.ps.filter((p) => R.on(p)).map((p) => g.score[p]), m = Math.min(...s); if (m < Math.max(...s)) g.low = g.ps.filter((p) => g.score[p] === m); }
}
function deal(R, g, t) {
  const sp = R.shuffle(build(R, g)); g.P = {}; g.bombs = []; g.fl = []; g.bid ??= 0; g.wall = 0; g.out = []; g.kills = {}; g.mix = null; g.phase = 'ready'; g.until = t + READY; g.t0 = t + READY; g.spiral = spiral(...g.size);
  g.ps.forEach((id, i) => { const u = fresh(g, id), k = g.pick[id]; if (k) add(u, k); if (g.low?.includes(id)) add(u, R.pick(['bomb', 'fire', 'shoe'])); g.P[id] = { u, at: sp[i % sp.length], st: R.on(id) ? 'ok' : 'out', t: 0, by: null }; if (!R.on(id)) g.out.push(id); });
}

const cell = (g, x, y) => y * g.size[0] + x;
export const solid = (g, i) => g.map[i] === '#' || g.box[i] != null || (g.gone ? g.gone.has(i) : false);
export const bombAt = (g, b, t) => { if (!b.k) return b.c; const n = Math.min(b.k.n, Math.floor(Math.max(0, t - b.k.t) / 110)); return b.c + b.k.d * n; };
export const filled = (g, t) => Math.max(0, Math.min(g.spiral?.length ?? g.size[0] * g.size[1], Math.floor((t - g.t0 - ROUND * 0.66) / 260)));

function explode(R, g, first, t) {
  const [W, H] = g.size, q = [first], done = new Set(), cells = {}; g.gone = new Set(g.spiral.slice(0, filled(g, t)));
  while (q.length) {
    const b = q.shift(); if (done.has(b.id)) continue; done.add(b.id); const c0 = bombAt(g, b, t); cells[c0] = b.by; const x0 = c0 % W, y0 = Math.floor(c0 / W);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let n = 1; n <= b.r; n++) { const x = x0 + dx * n, y = y0 + dy * n, i = cell(g, x, y); if (x < 0 || x >= W || y < 0 || y >= H || g.map[i] === '#' || g.gone.has(i)) break; cells[i] ??= b.by; if (g.box[i] != null) break; }
    for (const o of g.bombs) if (!done.has(o.id) && cells[bombAt(g, o, t)] !== undefined) q.push(o);
  }
  g.bombs = g.bombs.filter((b) => !done.has(b.id)); const born = [];
  for (const i of Object.keys(cells)) { if (g.box[i] != null) { const d = g.box[i]; delete g.box[i]; if (d !== 1) born.push([i, d]); } else delete g.item[i]; }
  for (const [i, d] of born) g.item[i] = d; g.gone = null;
  g.fl = [...g.fl.filter((f) => t - f.t < 1500), { id: ++g.bid, t, c: cells }];
}

const alive = (g) => g.ps.filter((p) => g.P[p] && g.P[p].st !== 'out');
function kill(R, g, id, by, t) {
  const p = g.P[id]; if (!p || p.st === 'out') return; p.st = 'out'; p.t = t; g.out.push(id); if (by && by !== id && !(g.team && g.team[by] === g.team[id])) { g.kills[by] = (g.kills[by] || 0) + 1; g.score[by] += 1; R.stat(by, 'boom'); }
  R.event({ k: 'out', pid: id, by }); check(R, g, t);
}
function check(R, g, t) {
  if (g.phase !== 'play') return; const a = alive(g), sides = g.team ? new Set(a.map((p) => g.team[p])).size : a.length; if (sides > 1 || (g.ps.length === 1 && a.length)) return;
  g.phase = 'show'; g.until = t + SHOW; g.win = a; const gain = {};
  if (g.team) { if (a.length) for (const p of g.ps) if (g.team[p] === g.team[a[0]]) gain[p] = 3; } else { for (const p of a) gain[p] = 3; const second = g.out.at(-1); if (second && g.ps.length > 2) gain[second] = 1; }
  for (const [p, n] of Object.entries(gain)) g.score[p] += n; g.gain = gain;
}
function finish(R, g) {
  const top = Math.max(...Object.values(g.score)), ks = Object.entries(g.total).sort((a, b) => b[1] - a[1])[0], notes = [`打了 ${g.round} 局`];
  if (ks && ks[1]) notes.push(`炸翻最多人：{${ks[0]}}（${ks[1]} 次）`);
  R.finish(g.score, { extra: { notes, ...(g.team ? { title: g.ps.filter((p) => g.score[p] === top).length ? `${g.wins[0] === g.wins[1] ? '兩隊打平！' : g.wins[0] > g.wins[1] ? '紅隊獲勝！' : '藍隊獲勝！'}` : null } : {}) } });
}

function next(R, g) {
  let b = [g.until, (t) => phase(R, g, t)]; const see = (t, f) => { if (t < b[0]) b = [t, f]; };
  if (g.phase === 'play') {
    for (const x of g.bombs) see(x.t, (t) => explode(R, g, x, t));
    for (const [id, p] of Object.entries(g.P)) if (p.st === 'stuck') see(p.t + STUCK, (t) => kill(R, g, id, p.by, t));
  }
  return b;
}
function phase(R, g, t) {
  if (g.phase === 'pick') deal(R, g, t);
  else if (g.phase === 'ready') { g.phase = 'play'; g.t0 = t; g.until = t + ROUND + 8000; check(R, g, t); } else if (g.phase === 'play') { for (const p of alive(g)) if (alive(g).length > 1 && g.phase === 'play') kill(R, g, p, null, t); if (g.phase === 'play') check(R, g, t); } else if (g.phase === 'show') {
    for (const [p, n] of Object.entries(g.kills)) g.total[p] = (g.total[p] || 0) + n; if (g.team && g.win.length) g.wins[g.team[g.win[0]]]++;
    if (g.round >= g.rounds) finish(R, g); else open(R, g, t);
  }
}

export default {
  min: 2, opts: { len: [3, 5, 7], mode: [1, 2] },
  start(R, g) {
    g.rounds = g.opt.len || 5; g.round = 0; g.score = {}; g.total = {}; g.wins = [0, 0]; for (const p of g.ps) g.score[p] = 0; g.size = size(g.ps.length); g.order = [0, ...R.shuffle([1, 2, 3, 4])];
    g.team = g.opt.mode === 2 && g.ps.length >= 3 ? Object.fromEntries(R.shuffle(g.ps).map((p, i) => [p, i % 2])) : null; open(R, g, R.now());
  },
  late(R, g, pid) { if (g.ps.includes(pid)) return; g.ps.push(pid); g.score[pid] = 0; if (g.team) g.team[pid] = g.ps.length % 2; if (g.P) { g.P[pid] = { u: fresh(g, pid), at: [0, 0], st: 'out', t: R.now(), by: null }; } },
  gone(R, g, pid) { if (g.phase === 'play') kill(R, g, pid, null, R.now()); if (g.phase === 'pick' && g.ps.every((p) => g.pick[p] || !R.on(p))) deal(R, g, R.now()); },
  act(R, g, pid, m) {
    const now = R.now(); this.tick(R, g, now); if (R.s.phase !== 'play' || !g.ps.includes(pid)) return; const p = g.P?.[pid], n = g.size[0] * g.size[1], at = Math.max(now - 400, Math.min(now, Number(m.at) || now));
    if (g.phase === 'pick') { if (m.k === 'pick' && g.offer.includes(m.p)) { g.pick[pid] = m.p; if (g.ps.every((q) => g.pick[q] || !R.on(q))) deal(R, g, now); } return; }
    if (g.phase !== 'play' || !p) return; const c = Number.isInteger(m.c) && m.c >= 0 && m.c < n ? m.c : null;
    if (m.k === 'b' && p.st === 'ok' && c != null && !solid(g, c) && g.map[c] !== 'o' && !g.bombs.some((b) => bombAt(g, b, now) === c) && g.bombs.filter((b) => b.by === pid && !b.gh).length < p.u.bomb) g.bombs.push({ id: ++g.bid, c, by: pid, r: p.u.fire, t: at + FUSE, n: m.n });
    if (m.k === 'gb' && p.st === 'out' && c != null && !solid(g, c) && now >= (p.gt || p.t + 1500) && !g.bombs.some((b) => bombAt(g, b, now) === c)) { p.gt = now + GHOST; g.bombs.push({ id: ++g.bid, c, by: pid, r: 1, t: now + FUSE + 300, gh: 1 }); }
    if (m.k === 'take' && c != null && p.st === 'ok' && g.item[c]) { const it = g.item[c]; delete g.item[c]; add(p.u, it); if (it === 'mix') g.mix = { by: pid, t: now + 6000 }; R.event({ k: 'got', pid, it }); }
    if (m.k === 'hit' && p.st === 'ok') { if (p.u.shield && !(m.f === p.sf)) { p.u.shield = 0; p.sf = m.f; R.event({ k: 'shield', pid }); } else if (m.f !== p.sf) { p.st = 'stuck'; p.t = now; p.by = g.P[m.by] ? m.by : null; R.event({ k: 'stuck', pid }); } }
    if (m.k === 'pin' && p.st === 'stuck' && p.u.pin) { p.u.pin = 0; p.st = 'ok'; p.t = now; R.event({ k: 'free', pid }); }
    if (m.k === 'touch' && p.st === 'ok') { const q = g.P[m.pid]; if (q?.st === 'stuck' && now - q.t > 450) { if (g.team && g.team[pid] === g.team[m.pid]) { q.st = 'ok'; q.t = now; R.event({ k: 'free', pid: m.pid, by: pid }); } else kill(R, g, m.pid, pid, now); } }
    if (m.k === 'crush' && p.st !== 'out') kill(R, g, pid, null, now);
    if (m.k === 'boot' && p.st === 'ok' && p.u.kick && [1, -1, g.size[0], -g.size[0]].includes(m.d)) {
      const b = g.bombs.find((x) => x.id === m.id); if (b && !b.k) { const W = g.size[0]; let k = 0, i = b.c; for (;;) { const j = i + m.d, wrap = Math.abs(m.d) === 1 && Math.floor(j / W) !== Math.floor(i / W); if (j < 0 || j >= n || wrap || solid(g, j) || g.map[j] === 'o' || g.bombs.some((x) => x !== b && bombAt(g, x, now) === j)) break; i = j; k++; } if (k) b.k = { d: m.d, n: k, t: at }; }
    }
  },
  wake(R, g) { return next(R, g)[0]; },
  tick(R, g, now) { for (let n = 0; n < 300 && R.s.phase === 'play'; n++) { const [t, f] = next(R, g); if (t > now) return; f(t); } },
  view(R, g) { const { ps, phase, round, rounds, until, t0, stage, size, score, team, pick, offer, low, P, map, box, item, bombs, fl, out, gain, win, kills, mix, wins } = g; return { ps, phase, round, rounds, until, t0, stage, size, score, team, wins, pick: phase === 'pick' ? pick : null, offer, low, P: phase === 'pick' ? null : P, map: phase === 'pick' ? null : map, box: phase === 'pick' ? null : Object.keys(box).map(Number), item: phase === 'pick' ? null : item, bombs: bombs || [], fl: fl || [], out: out || [], gain: phase === 'show' ? gain : null, win: phase === 'show' ? win : null, kills: kills || {}, mix: mix || null }; },
};
export { spiral };
