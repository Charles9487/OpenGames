import { figure, facing, shot } from '../body.js';
import { dpr, sharp, stick } from '../live.js';
import { h, slimeSVG, sound, buzz, loop, toast, confetti } from '../ui.js';
import { timerBar, bar, secs } from './common.js';
import { food, svg, station, belt, shutter, plates, flame, tile, awning, tag, STEP } from '../art.js';
import { think } from '../bot/night.js';
import { guests, pan, bulbs, spark } from './night-fx.js';
import { NIGHTS, W, H, ING, DISH, JOB, KIND, CRATE, UPS, EV, MIS, SAB, mapOf, hides, posAt, route, useful, can, sides, dish, floor, ready as made, siteOf, join, cooked } from '../engine/games/night.js';

const TEAM = ['紅攤', '藍攤'];
const GEN = '<rect x="14" y="34" width="72" height="46" rx="9" fill="#ffb52e" stroke="#7a4b00" stroke-width="5"/><path d="M54 20L36 56h13l-5 24 22-34H52z" fill="#fff" stroke="#7a4b00" stroke-width="4" stroke-linejoin="round"/>';
const PIC = {
  shoe: '<path d="M14 62c0-20 12-34 24-34 10 0 8 12 22 18 14 5 28 6 28 18 0 10-10 12-36 12S14 74 14 62z" fill="#fff" stroke="#3b7dd8" stroke-width="6"/><path d="M34 34l18 26 14-14" fill="none" stroke="#3b7dd8" stroke-width="9"/>', knife: STEP.cut, gas: flame, coat: station('p'), wash: station('k'), plate: plates(4),
  sign: '<rect x="10" y="26" width="80" height="44" rx="10" fill="#2c1140" stroke="#ff5fa2" stroke-width="6"/><path d="M26 58V38l12 20V38M50 38v20M50 38h12M50 48h9M50 58h12M72 38v20" stroke="#ffe04a" stroke-width="5" fill="none" stroke-linecap="round"/>', chair: '<path d="M30 14h40l-4 38H34z" fill="#ff5a6c"/><rect x="24" y="50" width="52" height="12" rx="5" fill="#e0243c"/><path d="M30 62l-6 28M70 62l6 28M42 62v24M58 62v24" stroke="#e0243c" stroke-width="7" stroke-linecap="round"/>', spray: '<path d="M38 10h24v16H38z" fill="#8a93a8"/><path d="M30 26h40l-8 12H38z" fill="#c8d0e0"/><path d="M36 48l-10 34M50 48v40M64 48l10 34" stroke="#5fd4ff" stroke-width="8" stroke-linecap="round" stroke-dasharray="10 9"/>',
};
const key = (x, now) => (!x ? '' : x.fire ? 'F' : x.p ? 'P' + x.c.join() : x.b ? x.i + (now >= x.b ? 'B' : now >= x.d ? 2 : 'r') : x.i + x.s);
const look = (x, now) => (!x ? null : x.b ? (now >= x.b ? { burnt: 1 } : { i: x.i, s: now >= x.d ? 2 : 1 }) : x);
/** 一種食材加上要做的動作：訂單、開店說明、教學都用同一種圖 */
const chip = (i) => { const J = JOB[siteOf(i)]; return h('span.nc', { 'data-i': i }, h('i', { svg: svg(food({ i, s: 0 })) }), h('b', { style: { background: J ? J[1] : '#6a6386' } }, J ? J[0] : '拿')); };
const recipe = (r) => DISH[r].c.flatMap((i, k) => (k ? [h('u', '＋'), chip(i)] : [chip(i)]));
/** 檯子上寫的字 */
const SIGN = { k: ['洗碗', '#2f7a9e'], d: ['盤子', '#6a5a4a'], $: ['出餐', '#b3182c'], x: ['丟掉', '#3a4058'] };

export default function night(root, c0) {
  let c = c0, built = -1, T = 0, pred = null, sig = {}, msgN = c0.g.msg?.[0] || 0, payN = c0.g.pay?.[0] || 0, lostN = c0.g.lost?.[0] || 0, beepAt = 0, phase = '', S = {}, seen = 0, ordSig = '', count = 0;
  let crowd = null, rows = [], lostK = c0.g.lost?.[0] || 0, fxN = 0, newsN = c0.g.news?.[0] || 0, evK = '', fullK = '';
  const left = h('div.nleft'), mid = h('div.kwrap'), side = h('div.nside'), full = h('div.nfull'), knob = h('div.knob', h('i')), box = h('div.nbox', left, mid, side, full, knob); root.append(box); root.classList.add('nk'); knob.style.display = 'none';
  // 左手搖桿、右手按鈕，也可以直接點要去的地方。在廚房上面按住滑動也算搖桿
  const v = stick(root, knob, (e) => { if (!cooking()) return 0; const b = S.stage.getBoundingClientRect(), x = Math.floor(((e.clientX - b.left) / b.width) * W), y = Math.floor(((e.clientY - b.top) / b.height) * H); return x >= 0 && x < W && y >= 0 && y < H ? () => tapCell(y * W + x) : e.clientX < b.left ? 1 : 0; });
  const btn = h('button.nact', { 'aria-label': '動作' }, h('b')); btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); press(); });
  const name1 = (p) => (p === c.you ? '你' : c.pl(p)?.name ?? ''), face = (p, f) => h('span.av', { svg: slimeSVG(c.pl(p).c, { hat: c.pl(p).hat, face: f }) }), nth = () => (c.g.at === c.g.of - 1 ? '最後一晚' : `第${'一二三四'[c.g.at]}晚`);
  const N = () => NIGHTS[c.g.night], me = () => c.g['p_' + c.you];

  // ---------- 廚房 ----------
  function kitchen() {
    const map = mapOf(c.g.night, c.g.flip), clock = h('b.num.clk'), cash = h('b.num.cash'), meter = h('div.meter', h('i'), ...[0, 1, 2].map((i) => h('u', { style: { left: (c.g.goal[i] / (c.g.goal[2] * 1.08)) * 100 + '%' } }, '★')));
    const orders = S.orders || h('div.ords'), stage = h('div.kit'), tip = h('p.hand'), pic = h('i.nhp'), to = h('i.nhp'), nxt = h('div.nnx', pic, h('u', '▸'), to), ticket = h('div.tick'), mis = h('p.mymis'), evb = h('div.evb'), evp = h('div.evp'), wrap = mid; if (!orders.isConnected) { left.replaceChildren(orders); crowd = guests(left, () => rows); } mid.replaceChildren(stage, evb); side.replaceChildren(clock, h('small.ntag', c.g.two ? TEAM[c.g.team] : nth()), h('div.cashx', cash), meter, evp, ticket, mis, h('div.handx', nxt, tip), btn);
    const ups = c.g.ups, last = c.g.night === 3, wall = (i) => i >= 0 && !floor(map[i]) && map[i] !== '^' && map[i] !== 'v' && map[i] !== '<' && map[i] !== '>'; let bg = '';
    for (let i = 0; i < W * H; i++) { const x = (i % W) * 100, y = Math.floor(i / W) * 100, ch = map[i], fl = floor(ch), art = '><v^'.includes(ch) ? belt({ '>': 0, v: 90, '<': 180, '^': 270 }[ch]) : station(ch, CRATE[ch], ups) + (CRATE[ch] ? tag(ING[CRATE[ch]].n, '#38190a') : JOB[ch] ? tag(...JOB[ch], 1) : SIGN[ch] ? tag(...SIGN[ch]) : ''), shade = fl ? (wall(i - W) ? '<rect width="100" height="24" fill="url(#nsh)"/>' : '') + (i % W && wall(i - 1) ? '<rect width="15" height="100" fill="url(#nsv)"/>' : '') : ''; bg += `<g transform="translate(${x} ${y})">${tile(i, last)}${shade}${art}</g>`; }
    const art = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 -40 ${W * 100 + 80} ${H * 100 + 40}" width="${W * 100 + 80}" height="${H * 100 + 40}"><defs><linearGradient id="nsh" x2="0" y2="1"><stop stop-color="#0c0820" stop-opacity=".55"/><stop offset="1" stop-color="#0c0820" stop-opacity="0"/></linearGradient><linearGradient id="nsv"><stop stop-color="#0c0820" stop-opacity=".4"/><stop offset="1" stop-color="#0c0820" stop-opacity="0"/></linearGradient><radialGradient id="nlt" cx=".5" cy=".1" r=".95"><stop stop-color="#ffd98a" stop-opacity=".16"/><stop offset=".6" stop-color="#ffd98a" stop-opacity="0"/><stop offset="1" stop-color="#0c0820" stop-opacity=".3"/></radialGradient></defs>${bg}<rect width="${W * 100}" height="${H * 100}" fill="url(#nlt)"/>${awning(W * 100, Math.min(2, ups.length), ups.includes('sign'))}</svg>`, ground = h('canvas.kbg'); stage.replaceChildren(ground);
    // 地板和檯子不會動，先存成一張點陣圖。直接放 SVG 的話，每次有人走過都要重算整張向量
    const pic0 = new Image(), lay = () => { if (!pic0.naturalWidth || !S.cw) return; const w = Math.round((W + 0.8) * S.cw * Math.min(2, dpr())); if (ground.width === w) return; ground.width = w; ground.height = Math.round((w * (H + 0.4)) / (W + 0.8)); ground.getContext('2d').drawImage(pic0, 0, 0, w, ground.height); }; pic0.onload = lay; pic0.src = 'data:image/svg+xml,' + encodeURIComponent(art);
    const cell = (i, cls, inner = '') => { const d = h('div.cell' + cls, { style: { left: ((i % W) / W) * 100 + '%', top: (Math.floor(i / W) / H) * 100 + '%' } }); d.innerHTML = inner; stage.append(d); return d; };
    S = { map, clock, cash, meter, orders, stage, tip, pic, to, nxt, ticket, mis, evb, evp, items: {}, doors: {}, glow: {}, who: {}, target: cell(0, '.tgt'), aim: cell(0, '.naim'), next: cell(0, '.nnext', '<div><b></b><i></i></div>'), fx: h('canvas.nfx') }; stage.append(S.fx, S.next); S.pots = [...map].map((ch, i) => (KIND[ch] ? i : -1)).filter((i) => i >= 0); const neu = { knife: 'b', gas: 'pof', coat: 'pof', wash: 'k', plate: 'd', spray: 'pof' }; S.neu = c.g.neu.flatMap((u) => (neu[u] ? [...map].map((ch, i) => (neu[u].includes(ch) ? i : -1)).filter((i) => i >= 0) : [])); S.lamps = Array.from({ length: 10 }, (_, i) => [0.45 + i * 0.9, 0.12, ups.length ? ['#ffd23f', '#ff7ab8', '#7fd4ff'][i % 3] : '#ffc46b']);
    [...map].forEach((ch, i) => { if (!floor(ch)) { S.glow[i] = cell(i, '.gl'); S.items[i] = cell(i, '.it'); } else if (ch !== '.') S.doors[i] = cell(i, '.door', svg(shutter)); });
    S.target.style.display = 'none'; S.hide = hides(c.g.night, c.g.flip).map((i) => cell(i, '.alley', '<b>躲這裡</b>')); S.gen = cell(hides(c.g.night, c.g.flip)[0], '.gen', svg(GEN)); S.dark = h('div.dark'); stage.append(S.dark);
    const fit = () => { const b = wrap.getBoundingClientRect(), t = Math.min(b.width / W, b.height / H); if (t > 0) { stage.style.width = t * W + 'px'; stage.style.height = t * H + 'px'; stage.style.setProperty('--t', t + 'px'); S.cw = t; lay(); measure(); } };
    S.ro = new ResizeObserver(fit); S.ro.observe(wrap); fit(); sig = {}; pred = null; ordSig = ''; evK = '';
  }
  const cooking = () => !!(S.stage && me() && c.g.phase === 'cook' && !(c.g.over && !c.g.ot));
  /** 走去第 i 格；自己畫面上先動，不等房主回應 */
  function go(i, now, r = route(S.map, c.g.door, mine(now), i)) { if (!r) return false; pred = { pts: r.pts, t0: now, sp: me().sp, at: performance.now() }; c.act({ k: 't', c: i, at: Math.round(now) }); return true; }

  // ---------- 搖桿：推哪邊就一路走到底，放開就停。只在目的地改變時送出，不會一直傳 ----------
  const open = (x, y) => x >= 0 && x < W && y >= 0 && y < H && can(S.map, c.g.door, y * W + x);
  /** 從 [x, y] 往 [dx, dy] 走得到的最後一格；一步都走不了是 null。人在兩格中間時，兩邊都試，近的先 */
  function lane(x, y, dx, dy) {
    const near2 = (n) => [...new Set([Math.round(n), Math.floor(n), Math.ceil(n)])], from = dx ? near2(y).map((r) => [dx > 0 ? Math.floor(x + 1e-3) : Math.ceil(x - 1e-3), r]) : near2(x).map((q) => [q, dy > 0 ? Math.floor(y + 1e-3) : Math.ceil(y - 1e-3)]);
    for (let [a, b] of from) { if (!open(a, b) || !open(a + dx, b + dy)) continue; while (open(a + dx, b + dy)) { a += dx; b += dy; } return b * W + a; } return null;
  }
  function drive(now) {
    if (!cooking()) { S.mv = null; return; }
    const m = Math.hypot(v.x, v.y); if (!v.on || m < 0.32) { if (S.mv != null) { const [x, y] = mine(now), [dx, dy] = S.md, to = (n, d) => (d > 0 ? Math.floor(n + 0.75) : d < 0 ? Math.ceil(n - 0.75) : Math.round(n)); S.mv = null; go(to(y, dy) * W + to(x, dx), now); } return; }
    const [x, y] = mine(now), X = [Math.sign(v.x), 0], Y = [0, Math.sign(v.y)], ax = Math.abs(v.x), ay = Math.abs(v.y), first = S.md && S.mv != null ? (S.md[0] ? ax * 1.3 > ay : ax > ay * 1.3) : ax > ay, dirs = first ? [X, Y] : [Y, X]; if ((first ? ay : ax) < 0.4) dirs.pop();
    const cx = Math.round(x), cy = Math.round(y), D = dirs[0]; let to = null, d = null; for (d of dirs) if ((to = lane(x, y, ...d)) != null) break;
    if (to == null || d !== D) { const a = cx + D[0], b = cy + D[1]; if (a >= 0 && a < W && b >= 0 && b < H && !floor(S.map[b * W + a])) { S.push = b * W + a; if (to == null && S.who[c.you]) S.who[c.you].to = S.push; } } else S.push = null;
    if (to == null) { if (S.mv != null && Math.abs(x - cx) + Math.abs(y - cy) < 0.02) S.mv = null; return; }
    if (to !== S.mv && go(to, now)) { S.mv = to; S.md = d; if (S.who[c.you]) S.who[c.you].to = null; }
  }

  // ---------- 動作按鈕：看旁邊有什麼、手上拿什麼，決定按下去做什麼 ----------
  /** 對第 i 格按下去會怎樣：[按鈕上的字, 有多該做]；按了沒用是 null */
  function verb(i, t) {
    const g = c.g, ch = S.map[i], x = g['c' + i], q = me().hold, kind = KIND[ch], menu = N().menu, u = useful(menu, ch, x, q, t, g.clean), it = CRATE[ch] && ING[CRATE[ch]].n, ck = kind && cooked(x, t), mix = u && q && join(menu, ck || x || { i: CRATE[ch], s: 0 }, q);
    if (x?.fire) return ['滅火', 9]; if (mix) return ['裝在一起', 7]; if (it) return !q ? ['拿' + it, 3] : q.i === CRATE[ch] && !q.s ? ['放回去', 0.6] : null;
    if (ch === 'd') return u ? ['裝盤', 6] : null;
    if (ch === 'k') return g.dirty && !q ? ['洗碗', 4] : null; if (ch === '$') { const r = q && dish(menu, q.p ? q.c : made(q) && g.clean ? [q.i] : []); return r && g.ord.some((o) => o.r === r) ? ['出餐', 9] : null; }
    if (ch === 'x') return q ? ['丟掉', 0.4] : null; if (ch === 'b') return !x ? (u ? ['切' + ING[q.i].n, 6] : null) : (x.by && x.by !== c.you) || q ? null : ['繼續切', 5];
    if (kind) return u ? [JOB[ch][0] + ING[q.i].n, 6] : !x || q ? null : t >= x.b ? ['清鍋子', 5] : ck ? [g.clean ? '裝盤' : '拿起來', 5] : g.off == null ? ['等煮好', 0.8] : null;
    return !x ? (q ? ['放下', 1] : null) : !q ? ['拿起來', 3.5] : ['交換', 0.9];
  }
  /** 站在這裡按按鈕會碰到哪一格。正推著的那格優先，不然挑最該做的 */
  function aim(now) {
    const p = me(), t = c.g.off ?? now, [x, y] = mine(now), cx = Math.round(x), cy = Math.round(y), at = cy * W + cx, D = { r: 1, l: -1, u: -W, d: W }[S.who[c.you]?.dir]; if (p.busy && p.busy.k !== 'wait' && !pred) return [p.busy.c, { chop: '切菜中', wash: '洗碗中', out: '滅火中', clean: '清理中' }[p.busy.k] || '', 1];
    let best = null; for (let b = Math.max(0, cy - 1); b <= Math.min(H - 1, cy + 1); b++) for (let a = Math.max(0, cx - 1); a <= Math.min(W - 1, cx + 1); a++) { const i = b * W + a; if (floor(S.map[i]) || !sides(S.map, i).includes(at)) continue; const w = verb(i, t); if (!w) continue; const s = w[1] + (i === S.push ? (w[1] === 0.6 ? 4 : 20) : i === at + D ? 1.5 : 0) + (i === S.at0 ? 0.3 : 0) + (i === S.nx ? 6 : 0); if (!best || s > best[2]) best = [i, w[0], s]; }
    S.at0 = best?.[0]; return best;
  }
  function paintAim(now) {
    const a = cooking() ? aim(now) : null, i = a?.[0] ?? -1, k = a?.[1] ?? ''; if (S.aimI !== i) { S.aimI = i; S.aim.classList.toggle('on', i >= 0); if (i >= 0) { S.aim.style.left = ((i % W) / W) * 100 + '%'; S.aim.style.top = (Math.floor(i / W) / H) * 100 + '%'; } }
    const walk = S.nx != null && floor(S.map[S.nx]), say = k || (cooking() && !walk && S.nw) || (walk && '走過去') || '動作', off = !k, go = i >= 0 && i === S.nx && k === S.nw; if (S.actK !== say + off + go + (S.nx != null)) { S.actK = say + off + go + (S.nx != null); btn.classList.toggle('go', go); btn.classList.toggle('soft', !go && S.nx != null && ['放下', '丟掉', '交換', '放回去'].includes(k)); S.next.classList.toggle('near', go); btn.lastChild.textContent = say; btn.classList.toggle('no', off); btn.classList.toggle('far', off && !walk && say !== '動作'); btn.classList.toggle('busy', k.endsWith('中')); }
  }

  // ---------- 下一步：箭頭指著現在最該去的地方，旁邊寫要做什麼 ----------
  /** 跟電腦玩家用同一套判斷。已經有人要去的不再叫你去；第一晚都會提示，之後空手時站著想超過一秒半才提示 */
  function guide(now, t) {
    if (!cooking()) { if (S.nx != null) paintNext(null, ''); return; } const hk = key(me()?.hold, 0) + !!me()?.busy; if (pred || (t < (S.gt || 0) && hk === S.hk0)) return; S.hk0 = hk; S.gt = t + 350; // 手上的東西一變就馬上重算，不能還指著剛放下的東西
    const g = c.g, p = me(), moving = p.to != null && posAt(p, now).join() !== p.pts.slice(-2).join(); if (p.busy) { if (S.nx != null) paintNext(null, p.busy.k === 'wait' ? '等煮好' : ''); return; }
    if (p.hold) S.idle = 0; else S.idle ||= t; const calm = !p.hold && (S.fogged || (g.at > 0 && !(t - S.idle > 1500 && !v.on)));
    let see = moving ? { ...g, ['p_' + c.you]: { ...p, to: null } } : g;
    // 排在前面的隊友先分到事情，每個人才不會被叫去拿同一樣東西。每支手機算的順序都一樣；站著很久沒動的人排後面，免得事情卡在沒在玩的人身上
    const still = (id) => Math.min(9, Math.floor((now - (g['p_' + id]?.t0 || 0)) / 8000));
    if (!calm) for (const id of [...g.crew].sort((a, b) => still(a) - still(b))) { if (id === c.you) break; const q = see['p_' + id]; if (!q || q.busy || (q.to != null && !floor(S.map[q.to]))) continue; const n = think({ ...see, ['p_' + id]: { ...q, to: null } }, id, now); if (n != null) see = { ...see, ['p_' + id]: { ...q, to: n } }; }
    const n0 = calm ? null : think(see, c.you, now), n = n0 != null && S.aimI >= 0 && !floor(S.map[n0]) && verb(n0, now)?.[0] === '放下' && verb(S.aimI, now)?.[0] === '放下' ? S.aimI : n0, w = n == null ? '' : floor(S.map[n]) ? (g.ev?.k === 'cop' ? '躲這裡' : '站這裡') : verb(n, g.off ?? now)?.[0] || (KIND[S.map[n]] ? '等煮好' : ''); paintNext(w ? n : null, w);
  }
  function paintNext(i, w) {
    const k = i + w + key(me()?.hold, c.now()); if (S.nk === k) return; S.nk = k; S.nx = i; S.nw = w; const e = S.next; e.classList.toggle('on', i != null); S.nxt.classList.toggle('on', i != null || !!me()?.hold); S.to.innerHTML = '';
    if (i == null) return; const ch = S.map[i], x = c.g['c' + i], y = Math.floor(i / W); e.classList.toggle('dn', y < 1); e.style.left = ((i % W) / W) * 100 + '%'; e.style.top = (y / H) * 100 + '%'; e.firstChild.firstChild.textContent = w;
    if (floor(ch)) return; S.to.innerHTML = svg(CRATE[ch] ? food({ i: CRATE[ch], s: 0 }) : x && !x.fire && !(KIND[ch] && !cooked(x, c.now())) && ch !== 'b' ? food(look(x, c.g.off ?? c.now())) : x?.fire ? food(x) : (station(ch) || station('=')) + (ch === 'd' ? plates(3) : ''));
  }
  function press() {
    if (!cooking()) return; const now = c.now(); drive(now); const a = aim(now); if (!a) { hint(S.nx != null ? '再走近一點，走到箭頭那裡' : me().hold ? '旁邊沒有可以放的地方' : '走到食材或檯子旁邊再按'); sound.bad(); return; }
    if (a[1].endsWith('中')) return; sound.tap(); buzz(12); if (S.who[c.you]) S.who[c.you].to = a[0]; S.mv = null; go(a[0], now);
  }
  function tapCell(i) {
    const p = me(); if (!p || !cooking()) return; const now = c.now(), r = route(S.map, c.g.door, mine(now), i);
    sound.tap(); if (!r) { hint('走不過去，請那邊的人幫忙'); sound.bad(); return; }
    if (S.who[c.you]) S.who[c.you].to = i; S.mv = S.push = null; go(i, now, r);
    S.target.style.display = ''; S.target.style.left = ((i % W) / W) * 100 + '%'; S.target.style.top = (Math.floor(i / W) / H) * 100 + '%'; S.target.classList.remove('go'); void S.target.offsetWidth; S.target.classList.add('go');
  }
  const mine = (now) => { const p = me(); if (pred && (p.t0 >= pred.t0 - 20 || performance.now() - pred.at > 900)) pred = null; return posAt(pred || p, now); };
  let hintAt = 0; const hint = (t) => { S.tip.textContent = t; S.tip.classList.add('no'); hintAt = performance.now() + 2200; };

  function advice(x) {
    const g = c.g, w = S.nw; if (me().busy) return ''; if (floor(S.map[S.nx])) return w === '躲這裡' ? '警察來了，快躲' : '快去發電機旁邊'; if (!x) return w ? `去${w}` : g.ord.length ? (g.at ? '看左邊的訂單，缺什麼就去拿' : [...S.map].some((_, i) => g['c' + i]?.b) ? '先等鍋子煮好' : '隊友都在做了') : '等客人點餐';
    if (x.p) { const r = dish(N().menu, x.c); return r && g.ord.some((o) => o.r === r) ? `${DISH[r].n}做好了，拿去出餐` : r && !N().menu.some((q) => DISH[q].c.length > x.c.length && x.c.every((i) => DISH[q].c.includes(i))) ? `現在沒人點${DISH[r].n}，先放著` : `還少一樣，${w === '放下' ? '先放著' : '去裝在一起'}`; }
    const I = ING[x.i], J = JOB[siteOf(x.i)]; return made(x) ? (w === '放下' ? `${I.n}好了，先放著` : `${I.n}好了，去裝盤`) : `${I.n}拿去「${J[0]}」`;
  }

  function paintOrders() {
    const g = c.g, fog = g.fog > c.now(), s = g.ord.map((o) => o.id).join() + (fog ? '?' : ''); if (s === ordSig) return; if (ordSig && g.ord.some((o) => o.id > seen)) { sound.tone(990, 0.08, 'triangle', 0.12); sound.tone(1320, 0.12, 'triangle', 0.12, 0.08); } ordSig = s; seen = Math.max(seen, 0, ...g.ord.map((o) => o.id));
    if (g.phase === 'cook') for (const { o } of S.ords || []) if (!g.ord.some((q) => q.id === o.id)) crowd?.out(o.id, g.lost && g.lost[0] !== lostK && o.end <= c.now() + 900 ? 'mad' : 'yum'); lostK = g.lost?.[0] || 0;
    S.ords = g.ord.map((o) => { const D = DISH[o.r], t = timerBar(), tag = o.vip ? 'VIP ' : o.rude ? '奧客 ' : ''; const el = h('div.ord' + (o.vip ? '.vip' : '') + (o.rude ? '.rude' : '') + (o.bus ? '.bus' : ''), h('i.gsp'), h('div.oi', h('b.onm', fog ? '？看不懂' : tag + D.n), fog ? '' : h('div.ncs', recipe(o.r))), t); return { o, el, t }; });
    S.orders.replaceChildren(...S.ords.map((x) => x.el)); S.fogged = fog; S.pk = ''; measure();
  }
  /** 訂單上哪些食材已經做好（打勾）、有人在做（淡掉），剩下亮著的就是還沒人做的 */
  function paintDone() {
    const g = c.g, pn = g.off ?? c.now(), full = [], one = []; const put = (x) => { if (!x || x.fire) return; if (x.p) { if (x.c.length) full.push(x.c); } else if (x.b) { if (pn < x.b) one.push([x.i, pn >= x.d ? 2 : 1]); } else one.push([x.i, made(x) ? 2 : 1]); };
    [...S.map].forEach((ch, i) => put(g['c' + i])); for (const id of g.crew) put(g['p_' + id]?.hold); full.sort((a, b) => b.length - a.length); one.sort((a, b) => b[1] - a[1]);
    const st = (S.ords || []).map(({ o }) => { const D = DISH[o.r].c, k = full.findIndex((l) => l.every((i) => D.includes(i))), got = k < 0 ? [] : full.splice(k, 1)[0]; return D.map((i) => { if (got.includes(i)) return 2; const n = one.findIndex((q) => q[0] === i); return n < 0 ? 0 : one.splice(n, 1)[0][1]; }); }), k = JSON.stringify(st);
    if (S.pk === k) return; S.pk = k; (S.ords || []).forEach(({ el }, n) => el.querySelectorAll('.nc').forEach((q, m) => { q.classList.toggle('ok', st[n][m] === 2); q.classList.toggle('ing', st[n][m] === 1); }));
  }
  /** 每張單的位置，客人照這個站。只在單子變動或畫面大小改變時量一次 */
  function measure() { rows = (S.ords || []).map(({ o, el }) => ({ o, y: el.offsetTop, h: el.offsetHeight, fog: S.fogged })); const z = left.clientWidth; left.style.setProperty('--gz', Math.min(62, (rows[0]?.h || 50) * 1.12, z * 0.35) * 0.86 + 'px'); }

  // ---------- 突發事件、搗蛋、任務 ----------
  function paintEvent() {
    const g = c.g, e = g.ev, now = c.now(), k = !e ? (g.over ? 'over' + g.otn : '') : e.k + e.on + (g.star?.n ?? '') + (g.star?.ok ?? ''); S.hide.forEach((x) => x.classList.toggle('on', e?.k === 'cop' && !e.on)); S.gen.classList.toggle('on', e?.k === 'dark'); S.dark.classList.toggle('on', e?.k === 'dark' && !!e.on && g.off != null);
    if (k !== evK) {
      const old = evK; evK = k; S.evs = null; S.evb.className = 'evb'; S.evp.className = 'evp'; if (!k) { /* 沒事 */ } else if (!e) { S.evp.className = 'evp on over'; S.evp.replaceChildren(h('b', g.ot ? '延長營業' : '隔壁攤延長營業中'), h('span', g.ot ? `每道賺兩倍，已出 ${g.otn}/${g.need} 盤` : '看他們拚')); } else {
        const E = EV[e.k], fill = (t) => t.replace('{p}', name1(e.who)); S.evs = h('b.num.evs'); const at = e.on ? S.evp : S.evb; at.className = e.on ? 'evp on' : 'evb on'; at.replaceChildren(h('b', E.n), h('span', e.k === 'bus' && !e.on ? `整車人都要點${DISH[e.r].n}，先準備` : g.star ? (g.star.ok ? '拍片成功！' : `${name1(g.star.pid)}送餐 ${g.star.n}/${g.star.need}`) : fill(e.on ? E.d : E.w)), S.evs);
        if (!old.startsWith(e.k + e.on)) { if (!e.on) { for (const n of [0, 1, 2, 3]) sound.tone(n % 2 ? 660 : 880, 0.22, 'square', 0.12, n * 0.24); buzz([90, 60, 90]); } else if (e.k === 'dark') sound.tone(400, 0.7, 'sawtooth', 0.16, 0, 60); else if (e.k === 'bus') { sound.tone(330, 0.3, 'square', 0.15); sound.tone(330, 0.5, 'square', 0.15, 0.38); } else if (e.k === 'star') sound.go(); }
      }
    }
    const t = g.tk && g.tk.by === c.you ? g.tk.until : g.tk ? 1 : 0; if (S.tkk !== t) { S.tkk = t; S.ticket.classList.toggle('on', !!t); side.classList.toggle('tk', t > 1); S.ticket.replaceChildren(...(t > 1 ? [h('b', '選一招整隔壁攤'), ...Object.entries(SAB).map(([x, B]) => h('button.sabb', { 'data-x': x, title: B.d, onclick: () => { sound.ok(); c.act({ k: 'tk', x }); } }, B.n))] : t ? [h('small', `${name1(g.tk.by)}可以整隔壁攤`)] : [])); if (t > 1) { sound.win(); buzz([40, 40, 40]); } }
    const m = g.mis?.v != null && g.ns ? MIS[g.mis.a[g.mis.v]] : null, mt = m ? `${m.n}${m.to > 1 ? ` ${Math.min(m.to, g.ns[m.k])}/${m.to}` : m.to ? (g.ns[m.k] ? ' 完成' : '') : g.ns.wash ? ' 失敗' : ''}` : ''; if (S.mis.textContent !== mt) S.mis.textContent = mt;
    if (g.news && g.news[0] !== newsN) { newsN = g.news[0]; const [, q, d] = g.news, T = { cop: () => (d.got.includes(c.you) ? '被警察抓到，罰 $40！' : d.got.length ? `${d.got.map(name1).slice(0, 2).join('、')}被抓到，罰 $${40 * d.got.length}` : '全部躲過了！'), star: () => '拍片成功，多賺 $100！', flop: () => '沒拍成，網紅走了', did: () => `${SAB[d.kind].n}成功！`, hit: () => ({ plate: '隔壁攤借走一個盤子', rat: '隔壁攤放老鼠，吃掉一份食材！', menu: '隔壁攤亂改菜單！', guest: '隔壁攤叫了一組奧客來' })[d.kind] }[q]?.(); if (T) { toast(T); if (q === 'hit' || q === 'flop' || (q === 'cop' && d.got.includes(c.you))) { sound.bad(); buzz(120); } else sound.ok(); } }
  }

  function paint() {
    const g = c.g, now = c.now(), pn = g.off ?? now, p = me();
    [...S.map].forEach((ch, i) => {
      if (floor(ch)) { if (ch !== '.') { const open = g.door.includes(ch); S.doors[i].classList.toggle('open', open); S.doors[i].classList.toggle('soon', g.doorAt && g.doorAt - now < 2500); } return; }
      const x = g['c' + i], k = ch === 'd' ? 'd' + g.clean : ch === 'k' ? 'k' + g.dirty : key(x, pn), el = S.items[i];
      if (sig[i] !== k) { sig[i] = k; el.innerHTML = ch === 'd' ? svg(plates(g.clean)) + `<em class="num">${g.clean}</em>` : ch === 'k' ? (g.dirty ? svg('<g opacity=".95">' + plates(g.dirty) + '<circle cx="42" cy="50" r="6" fill="#8a5a34"/><circle cx="58" cy="58" r="5" fill="#8a5a34"/></g>') + `<em class="num bad">${g.dirty}</em>` : '') : x ? svg(food(look(x, pn)), x.fire ? 'fire' : '') : ''; if (x?.b && pn >= x.d && pn < x.b) el.insertAdjacentHTML('beforeend', '<em class="ok">✓</em>'); }
      const on = g.phase === 'cook' && p && useful(N().menu, ch, x, p.hold, pn, g.clean); S.glow[i].classList.toggle('on', !!on);
    });
    const ids = new Set(g.crew); for (const id of Object.keys(S.who)) if (!ids.has(id)) { S.who[id].el.remove(); delete S.who[id]; }
    for (const id of g.crew) { const q = g['p_' + id], P = c.pl(id); if (!q) continue; let w = S.who[id]; if (!w) { const el = h('div.sl' + (id === c.you ? '.me' : ''), h('canvas.nfig'), h('b', P.name), h('div.pie')); S.stage.append(el); w = S.who[id] = { el, pos: posAt(q, now), h: null, dir: 'd', st: {}, sh: [0, 0], n: g.crew.indexOf(id) }; } w.el.classList.toggle('off', !P.on); const k = key(q.hold, now); if (w.h !== k) { if (id === c.you && w.h !== null) { sound.tone(k ? 620 : 420, 0.07, 'triangle', 0.13); buzz(12); } if (w.h !== null) w.rt = performance.now(); w.h = k; } }
    paintOrders(); paintDone(); paintEvent(); const hk = key(p?.hold, now); if (S.hk !== hk) { S.hk = hk; S.pic.innerHTML = p?.hold ? svg(food(p.hold)) : ''; }
    S.cash.textContent = '$' + g.money; S.meter.firstChild.style.width = Math.min(100, (g.money / (g.goal[2] * 1.08)) * 100) + '%'; [...S.meter.querySelectorAll('u')].forEach((u, i) => u.classList.toggle('on', g.money >= g.goal[i]));
    if (g.pay && g.pay[0] !== payN) { payN = g.pay[0]; if (g.pay[0]) { sound.tone(880, 0.09, 'square', 0.09); sound.tone(1318, 0.22, 'square', 0.09, 0.08); float(`+$${g.pay[1]}`, g.pay[3]); if (S.who[g.pay[3]]) S.who[g.pay[3]].joy = performance.now() + 1100; if (g.combo > 2) float(`連續 ${g.combo} 單！`, null); } }
    if (g.lost && g.lost[0] !== lostN) { lostN = g.lost[0]; if (g.lost[0]) { sound.bad(); toast(`${DISH[g.lost[1]].n}等太久，客人走了`); } }
    S.stage.classList.toggle('off', !!g.over && !g.ot);
    if (g.msg && g.msg[0] !== msgN) { msgN = g.msg[0]; hint(g.msg[1]); sound.tone(200, 0.12, 'square', 0.07); }
  }
  function float(t, id) { const w = id && S.who[id], el = h('div.fl', t); el.style.left = w ? w.el.style.left : '50%'; el.style.top = w ? w.el.style.top : '40%'; S.stage.append(el); setTimeout(() => el.remove(), 1300); }

  // ---------- 人物：身體和動作在 body.js，這裡只決定現在該做哪個動作 ----------
  const COOKS = { p: 'fry_pan', o: 'fry_pot', f: 'fry_fry' }, TINT = { scal: '#4caf50', cab: '#a9dc78', chick: '#ffcfae' }, D4 = { r: [1, 0], l: [-1, 0], u: [0, -1], d: [0, 1] };
  function person(id, w, q, now, pn, t, dt) {
    const g = c.g, P = c.pl(id), [x, y] = w.pos, vx = x - (w.px ?? x), vy = y - (w.py ?? y), z = S.cw || 40, my = id === c.you && pred, b = my ? null : q.busy; w.px = x; w.py = y; if (!P) return;
    const run = Math.hypot(vx, vy) > dt * 0.5; if (q.to != null && !my) w.to = q.to; if (b) w.to = b.c;
    const tx = w.to == null ? 9 : (w.to % W) - x, ty = w.to == null ? 9 : Math.floor(w.to / W) - y, near = Math.abs(tx) + Math.abs(ty) < 1.35 && !floor(S.map[w.to]);
    if (run) w.dir = facing(vx, vy, w.dir); else if (near) w.dir = facing(tx, ty, w.dir); if (run || b || w.act !== 'idle') w.st0 = t; else if (t - w.st0 > 1300) w.dir = 'd';
    const pot = near && g['c' + w.to], cook = COOKS[S.map[w.to]]; let act = run ? 'walk' : 'idle', item = null, hold = q.hold, aside = null;
    if (!run && near) { if (b && b.k !== 'wait') { act = b.k; hold = null; } else if (cook && pot?.b && pn < pot.d && (!hold || hold.p) && g.off == null) { aside = hold; hold = null; act = cook; S.ck.add(w.to); item = { i: pot.i, s: 2 }; } else if (t - (w.rt || -1e9) < 230 && !hold) act = 'reach'; else if (t < (w.joy || 0)) act = 'joy'; }
    const nm = w.dir === 'd' && act !== 'walk' && act !== 'idle'; if (w.nm !== nm) { w.nm = nm; w.el.classList.toggle('nup', nm); }
    w.act = act; const D = D4[w.dir], on = act !== 'walk' && act !== 'idle' && act !== 'joy', k = 1 - Math.exp(-dt * 14), so = on ? { r: 0.12, l: 0.12, u: 0, d: 0.07 }[w.dir] : 0; w.sh = [w.sh[0] + (D[0] * so - w.sh[0]) * k, w.sh[1] + (D[1] * so - w.sh[1]) * k];
    const cv = w.el.firstChild, d = dpr(), cw = Math.round(z * 3.2 * d), ch = Math.round(z * 3.4 * d); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } const G = cv.getContext('2d'); G.setTransform(1, 0, 0, 1, 0, 0); G.clearRect(0, 0, cw, ch); G.setTransform(d, 0, 0, d, 0, 0);
    const fx = z * (1.6 + w.sh[0]), fy = z * (2.4 + w.sh[1]);
    figure(G, P, { x: fx, y: fy, s: z * 1.2, t: t + w.n * 173, act, dir: w.dir, st: w.st, wear: 'apron', hands: 1, face: act === 'joy' ? 'joy' : act === 'out' ? 'panic' : act === 'clean' ? 'worry' : 'happy', at: near ? [(1.6 + tx) * z - fx, (1.93 + ty) * z - fy] : null, item: item && pic(item), hold: hold && pic(hold), aside: aside && pic(aside), tint: TINT[g['c' + w.to]?.i] });
  }
  /** 鍋子的煙和油花、屋簷燈泡。煙是糊的，用一倍解析度就夠 */
  function fume(g, pn, t) {
    const cv = S.fx, z = S.cw || 40, d = Math.min(1.25, dpr()), cw = Math.round(W * z * d), ch = Math.round((H + 1) * z * d); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } const G = cv.getContext('2d'), T = t / 1000; G.setTransform(1, 0, 0, 1, 0, 0); G.clearRect(0, 0, cw, ch); G.setTransform(d, 0, 0, d, 0, z * d);
    bulbs(G, S.lamps, z, T, g.ups.length); if (S.neu.length && g.phase === 'cook' && t - S.born < 6000) for (const i of S.neu) spark(G, ((i % W) + 0.5) * z, (Math.floor(i / W) + 0.45) * z, z, T + i, Math.min(1, (6000 - t + S.born) / 1500));
    for (const i of S.pots) { const x = g['c' + i]; if (x && (x.b || x.fire) && !S.ck.has(i)) pan(G, S.map[i], x, pn, ((i % W) + 0.5) * z, (Math.floor(i / W) + 0.42) * z, z, g.off == null ? T : 0); } G.globalAlpha = 1;
  }
  const pic = (x) => shot('nf' + JSON.stringify([x.i, x.s, x.p, x.c]), () => food(x));

  const plain = sharp(() => {}); // 畫不順的手機會自動降解析度，人物畫布每格都照 dpr() 調整
  const stop = loop(() => {
    const g = c.g; if (!g || !S.stage || !['ready', 'cook'].includes(g.phase)) return; const now = c.now(), pn = g.off ?? now, left = g.phase === 'ready' ? g.dur : g.until - now;
    if (S.evs && g.ev) { const n = String(secs((g.ev.on ? g.ev.end : g.ev.at) - now)); if (S.evs.textContent !== n) { S.evs.textContent = n; if (!g.ev.on && +n <= 3 && +n) sound.tick(); } } if (S.fogOn !== g.fog > now) { S.fogOn = g.fog > now; paintOrders(); } const lamp = S.who[c.tv ? g.crew[0] : c.you]; if (g.ev?.k === 'dark' && lamp) { S.dark.style.setProperty('--x', ((lamp.pos[0] + 0.5) / W) * 100 + '%'); S.dark.style.setProperty('--y', ((lamp.pos[1] + 0.5) / H) * 100 + '%'); }
    if (g.phase === 'cook') { S.clock.textContent = `${Math.floor(secs(left) / 60)}:${String(secs(left) % 60).padStart(2, '0')}`; S.clock.classList.toggle('hot', left < 20000); }
    const t = performance.now(); drive(now); guide(now, t); paintAim(now); const dt = Math.min(100, t - (S.t || t)) / 1000; S.t = t; S.ck = new Set();
    for (const [id, w] of Object.entries(S.who)) {
      const q = g['p_' + id]; if (!q) continue; const want = id === c.you ? mine(now) : posAt(q, now), k = 1 - Math.exp(-dt * (id === c.you ? 26 : 13)); const mv = Math.abs(want[0] - w.pos[0]) + Math.abs(want[1] - w.pos[1]);
      w.pos = mv > 3 ? want : [w.pos[0] + (want[0] - w.pos[0]) * k, w.pos[1] + (want[1] - w.pos[1]) * k];
      w.el.style.left = (w.pos[0] / W) * 100 + '%'; w.el.style.top = (w.pos[1] / H) * 100 + '%'; w.el.style.zIndex = 20 + Math.round(w.pos[1] * 4); w.el.classList.toggle('vip', g.star?.pid === id || (g.ev?.k === 'star' && g.ev.who === id));
      const b = q.busy, pie = w.el.children[2]; person(id, w, q, now, pn, t, dt); if (b && b.k !== 'wait' && !(id === c.you && pred)) { const f = (b.w || 0) + ((now - b.t0) / (b.end - b.t0)) * (1 - (b.w || 0)); pie.style.display = ''; pie.style.setProperty('--f', Math.max(0, Math.min(1, f)) * 360 + 'deg'); if (id === c.you && b.k === 'chop' && t > beepAt) { beepAt = t + 190; sound.tone(300 + Math.random() * 80, 0.04, 'square', 0.07); } } else pie.style.display = 'none';
    }
    crowd?.draw(now, t, dt, { still: g.phase !== 'cook' || (g.over && !g.ot), chair: g.ups.includes('chair') }); if (++fxN % 2) fume(g, pn, t);
    for (const [i, el] of Object.entries(S.items)) { const x = g['c' + i], ck = S.ck.has(+i); if (el.ck !== ck) { el.ck = ck; el.classList.toggle('nck', ck); } if (!x?.b) { if (el.pie) { el.pie.remove(); el.pie = null; } if (x?.w && !x.by) el.style.opacity = 0.9; continue; } if (!el.pie) { el.pie = h('div.pie'); S.stage.append(el.pie); el.pie.style.left = el.style.left; el.pie.style.top = el.style.top; } const f = pn < x.d ? (pn - x.t0) / (x.d - x.t0) : pn < x.b ? 1 - (pn - x.d) / (x.b - x.d) : 0; el.pie.style.setProperty('--f', Math.max(0, Math.min(1, f)) * 360 + 'deg'); el.pie.className = 'pie st ' + (pn < x.d ? '' : x.b - pn < 4000 ? 'hot' : 'done'); if (sig[i] !== key(x, pn)) { if (pn >= x.d && pn < x.b) { sound.tone(1200, 0.12, 'sine', 0.13); } paint(); } }
    for (const { o, el, t: b } of S.ords || []) { const k = (o.end - now) / (o.end - o.t0); bar(b, g.phase === 'cook' && !g.over ? k : 1); el.classList.toggle('late', k < 0.25 && !g.over); }
    if (t > hintAt) { const p = me(); S.tip.classList.remove('no'); const s = p ? advice(p.hold) : '觀戰中'; if (S.tip.textContent !== s) S.tip.textContent = s; }
    if (Object.keys(S.items).some((i) => g['c' + i]?.fire) && t > (S.al || 0)) { S.al = t + 1400; sound.alarm(); buzz(60); }
    const fin = g.at === g.of - 1 && g.phase === 'cook' && !g.over && left <= 10000 && left > 0; if (fin) { const n = secs(left); if (n !== count) { count = n; S.big?.remove(); S.big = h('div.cd.num', n); S.stage.append(S.big); sound.tone(660, 0.12, 'square', 0.12); } }
  });

  // ---------- 開店前、加碼、收攤、抓鬼、升級 ----------
  const show = (cls, ...x) => { full.className = 'nfull on ' + cls; full.replaceChildren(...x); }, cd = () => (S.cd = h('b.num.ncd'));
  function ready() {
    const n = N(), g = c.g, k = JSON.stringify([g.mis, g.crew]); if (fullK === 'r' + k) return; fullK = 'r' + k; const sel = g.mis?.v;
    show('rdy', h('div.sheetk' + (g.mis || g.neu.length ? '' : '.one'), h('div.sk-l', h('small.ntag', nth()), h('h2', n.name), h('p', n.tip), h('div.nmenu', n.menu.map((r) => h('div', h('b', DISH[r].n), h('div.ncs', recipe(r)), h('i', { svg: svg(food({ p: 1, c: DISH[r].c })) })))), g.two ? h('p', h('b', `你在${TEAM[g.team]}`), '，隊友：' + g.crew.filter((i) => i !== c.you).map(name1).join('、')) : ''),
      g.mis || g.neu.length ? h('div.sk-r', g.neu.length ? h('p.neu', '新升級：', h('b', g.neu.map((u) => UPS[u].n).join('、'))) : '', g.mis ? h('b', '選一個秘密任務，別給別人看') : '', g.mis ? g.mis.a.map((m, i) => h('button.misb' + (MIS[m].p > 1 ? '.bad' : '') + (sel === i ? '.on' : ''), { 'data-i': i, onclick: () => { sound.tap(); c.act({ k: 'mis', i }); } }, h('span', h('b', MIS[m].n), h('small', MIS[m].p > 1 ? '搗亂的任務，被抓到就沒分' : '幫忙的任務')), h('b.num', `+${MIS[m].p}`))) : '', g.mis ? h('small.dim', '完成就加個人分數，跟大家的星星分開算') : '') : '', h('p.skc', '開店倒數 ', cd())));
  }
  function bet() {
    const g = c.g, on = g.crew.filter((p) => c.pl(p).on), yes = on.filter((p) => g.bet[p] === 1), no = on.filter((p) => g.bet[p] === 0), can = c.in && g.s > 1, mine = g.bet[c.you], who = (a) => h('span.vs', a.map((p) => h('i', { svg: slimeSVG(c.pl(p).c, { hat: c.pl(p).hat }) })));
    if (g.s < 2) return show('nbet', h('div.betm', h('h2', '隔壁攤在考慮要不要延長'), h('p', '拿到兩顆星以上才能延長'), cd()));
    show('nbet', h('button.betb.no' + (mine === 0 ? '.on' : ''), { disabled: !can, onclick: () => { sound.tap(); c.act({ k: 'bet', v: 0 }); } }, h('b', '收攤'), h('small', `維持 ${g.s} 顆星`), who(no)), h('div.betm', h('h2', '要不要延長營業？'), h('p', `多開 40 秒，每道菜賺兩倍。出滿 ${on.length} 盤多一顆星，沒做到少一顆星`), cd(), h('small', '超過一半的人同意才延長')), h('button.betb.yes' + (mine === 1 ? '.on' : ''), { disabled: !can, onclick: () => { sound.ok(); c.act({ k: 'bet', v: 1 }); } }, h('b', '延長'), h('small', '接著做，不用重來'), who(yes)));
  }
  function close() {
    const g = c.g, s = g.stars.at(-1), l = g.log.at(-1), f = g.foe?.log.at(-1), last = g.at === g.of - 1, au = g.gold[g.at], n = Math.min(3, s - (au > 0 ? 1 : 0)); if (last) confetti(90);
    show('cls', h('div.center', h(last ? 'h1' : 'h2', last ? '新年快樂！' : '收攤！'), h('div.stars', [0, 1, 2].map((i) => h('span' + (i < n ? '.on' : ''), { style: { animationDelay: 0.3 + i * 0.35 + 's' } }, '★')), au > 0 ? h('span.on.au', { style: { animationDelay: '1.5s' } }, '★') : ''), au ? h('p.panel', h('b', au > 0 ? '延長成功，多一顆星！' : '延長失敗，少一顆星')) : ''), h('div.center', h('p.big.num', '$' + l[0]), h('p', `出了 ${l[1]} 道菜，氣走 ${l[2]} 組客人`), f ? h('p.panel', h('b', f[0] === l[0] ? '兩攤打平！' : f[0] > l[0] ? `${TEAM[1 - g.team]}賺了 $${f[0]}，比你們多` : `贏過${TEAM[1 - g.team]}的 $${f[0]}！`)) : h('p.dim', s >= 3 ? '客人讚不絕口' : `下一顆星要 $${g.goal[Math.max(0, n)]}`), !last && !s ? h('p.panel', '今晚沒拿到星星，等一下可以多選一個升級') : ''));
    [0, 1, 2].forEach((i) => i < n && sound.tone(660 + i * 220, 0.3, 'triangle', 0.2, 0.3 + i * 0.35)); if (au > 0) sound.win(); if (!s) sound.bad();
  }
  function ghost() {
    const g = c.g; show('gst', h('div.betm', h('h2', '今晚誰在搗亂？'), h('p', g.hasMis ? '投給你覺得在搗亂的人。猜中加 1 分，他的 3 分沒收' : '隔壁攤在抓搗亂的人'), h('small', g.hasMis ? `${g.gv.n} / ${g.crew.filter((p) => c.pl(p).on).length} 人投了` : ''), cd()), g.hasMis ? h('div.vts', g.crew.filter((p) => p !== c.you && c.s.players.some((q) => q.id === p)).map((p) => h('button.vt.gho' + (g.gv.me === p ? '.on' : ''), { 'data-p': p, disabled: !c.in, onclick: () => { sound.tap(); c.act({ k: 'ghost', to: p }); } }, face(p, 'sly'), h('b', c.pl(p).name)))) : '');
  }
  function truth() {
    const g = c.g, bad = (g.truth || []).filter((x) => MIS[x.k].p > 1), got = bad.filter((x) => x.got); if (got.length) sound.win(); else if (bad.length) sound.bad(); else sound.ok();
    show('tru', h('h2', !g.truth ? '隔壁攤在看結果' : got.length ? `抓到了！${got.map((x) => name1(x.p)).join('、')}在搗亂` : bad.length ? `沒抓到！搗亂的是${bad.map((x) => name1(x.p)).join('、')}` : '今晚大家都很乖'), h('div.trl', (g.truth || []).filter((x) => c.pl(x.p)).map((x) => h('div.trr' + (MIS[x.k].p > 1 ? '.bad' : '') + (x.got ? '.got' : ''), face(x.p, x.got ? 'dead' : MIS[x.k].p > 1 ? 'sly' : x.ok ? 'joy' : 'happy'), h('span', h('b', name1(x.p)), h('small', MIS[x.k].n + (x.ok ? '，完成' : '，沒完成'))), h('b.num', `${x.hit ? '猜中 ' : ''}+${x.pt}`)))));
  }
  function shop() {
    const g = c.g, S2 = g.shop, my = S2.v[c.you] || []; show('shp', h('div.shh', h('h2', S2.n > 1 ? '可以選兩個升級' : '選一個升級，免費'), h('p', S2.n > 1 ? '上一晚沒拿到星星，這次多選一個。最多人選的兩個會裝上' : '有好處也有壞處，會用到最後一晚。最多人選的會裝上'), cd()), h('div.upgs', S2.a.map((u) => { const U = UPS[u], v = Object.keys(S2.v).filter((p) => S2.v[p].includes(u) && c.pl(p)); return h('button.upg' + (my.includes(u) ? '.on' : ''), { 'data-u': u, disabled: !c.in, onclick: () => { sound.tap(); c.act({ k: 'up', u }); } }, h('i.upi', { svg: svg(PIC[u]) }), h('b', U.n), h('span.gd', U.d), h('span.bd', U.bad), h('span.vs', v.map((p) => h('i', { svg: slimeSVG(c.pl(p).c, { hat: c.pl(p).hat }) })))); })), g.ups.length ? h('p.small.dim', '已經有：' + g.ups.map((u) => UPS[u].n).join('、')) : '');
  }
  const tick = setInterval(() => { const g = c.g; if (!g) return; const s = String(secs(g.until - c.now())); if (S.cd?.isConnected && S.cd.textContent !== s) { if (+s <= 3 && +s) sound.tick(); S.cd.textContent = s; } if (g.phase === 'ready' && S.clock) S.clock.textContent = '準備'; }, 120);

  return {
    update(x) {
      c = x; const g = c.g, id = g.night * 100 + g.team * 10 + g.flip, was = phase;
      if (['ready', 'cook', 'bet'].includes(g.phase) && (built !== id || !S.stage?.isConnected || (g.phase === 'ready' && phase !== 'ready'))) { const flip = built !== -1 && Math.floor(built / 10) === Math.floor(id / 10) && g.phase === 'cook'; S.ro?.disconnect(); built = id; if (phase === '') payN = g.pay?.[0] || 0; else if (g.phase === 'ready') payN = lostN = newsN = 0; if (!flip) seen = 0; kitchen(); if (flip) S.stage.classList.add('swap'); }
      phase = g.phase; if (phase !== was) fullK = ''; if (phase === 'cook' && was !== 'cook' && S.stage) S.born = performance.now(); if (phase === 'cook' && was !== 'cook') { full.className = 'nfull'; full.replaceChildren(); sound.go(); if (g.over) { sound.alarm(); } }
      if (phase === 'ready') ready(); if (phase === 'bet') { bet(); if (was !== phase) { sound.alarm(); buzz([60, 40, 60]); } } if (phase === 'close' && was !== phase) close(); if (phase === 'ghost') ghost(); if (phase === 'truth' && was !== phase) truth(); if (phase === 'shop') shop();
      if (['ready', 'cook', 'bet'].includes(phase) && S.stage) paint();
    },
    destroy() { stop(); plain(); crowd?.stop(); clearInterval(tick); S.ro?.disconnect(); root.classList.remove('nk'); },
  };
}
