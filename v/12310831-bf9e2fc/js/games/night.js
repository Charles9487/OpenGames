import { h, slimeSVG, sound, buzz, loop, toast, confetti } from '../ui.js';
import { timerBar, bar, secs } from './common.js';
import { food, svg, station, belt, shutter, plates, STEP } from '../art.js';
import { NIGHTS, W, H, ING, DISH, KIND, KNAME, CRATE, UPS, posAt, route, useful, floor, last } from '../engine/games/night.js';

const TEAM = ['紅攤', '藍攤'];
const key = (x, now) => (!x ? '' : x.fire ? 'F' : x.p ? 'P' + x.c.join() : x.b ? x.i + (now >= x.b ? 'B' : now >= x.d ? 2 : 'r') : x.i + x.s);
const look = (x, now) => (!x ? null : x.b ? (now >= x.b ? { burnt: 1 } : { i: x.i, s: now >= x.d ? 2 : ING[x.i].cut ? 1 : 0 }) : x);

export default function night(root, c0) {
  let c = c0, built = -1, T = 0, pred = null, sig = {}, msgN = c0.g.msg?.[0] || 0, payN = c0.g.pay?.[0] || 0, lostN = c0.g.lost?.[0] || 0, beepAt = 0, phase = '', S = {}, seen = 0, ordSig = '', count = 0;
  const hud = h('div.hud'), body = h('div.full'); root.append(hud, body); root.classList.add('nk');
  const N = () => NIGHTS[c.g.night], me = () => c.g['p_' + c.you];

  // ---------- 廚房 ----------
  function kitchen() {
    const map = N().map, tb = timerBar(), clock = h('b.num.clk'), cash = h('b.num.cash'), meter = h('div.meter', h('i'), ...[0, 1, 2].map((i) => h('u', { style: { left: (c.g.goal[i] / (c.g.goal[2] * 1.08)) * 100 + '%' } }, '★')));
    hud.replaceChildren(clock, meter, cash);
    const orders = h('div.ords'), stage = h('div.kit'), tip = h('p.hand'), wrap = h('div.kwrap', stage); body.replaceChildren(orders, wrap, tip);
    let bg = ''; for (let i = 0; i < W * H; i++) { const x = (i % W) * 100, y = Math.floor(i / W) * 100, ch = map[i], art = '><v^'.includes(ch) ? belt({ '>': 0, v: 90, '<': 180, '^': 270 }[ch]) : station(ch, CRATE[ch]); bg += `<g transform="translate(${x} ${y})"><rect width="100" height="100" fill="${(i + Math.floor(i / W) * (W % 2 ? 0 : 1)) % 2 ? '#3d3768' : '#453e74'}"/>${art}</g>`; }
    stage.innerHTML = `<svg viewBox="0 0 ${W * 100} ${H * 100}" class="kbg" aria-hidden="true">${bg}</svg>`;
    const cell = (i, cls, inner = '') => { const d = h('div.cell' + cls, { style: { left: ((i % W) / W) * 100 + '%', top: (Math.floor(i / W) / H) * 100 + '%' } }); d.innerHTML = inner; stage.append(d); return d; };
    S = { map, tb, clock, cash, meter, orders, stage, tip, items: {}, doors: {}, glow: {}, who: {}, target: cell(0, '.tgt') };
    [...map].forEach((ch, i) => { if (!floor(ch)) { S.glow[i] = cell(i, '.gl'); S.items[i] = cell(i, '.it'); } else if (ch !== '.') S.doors[i] = cell(i, '.door', svg(shutter)); });
    S.target.style.display = 'none';
    const fit = () => { const b = wrap.getBoundingClientRect(), t = Math.min(b.width / W, b.height / H); if (t > 0) { stage.style.width = t * W + 'px'; stage.style.height = t * H + 'px'; stage.style.setProperty('--t', t + 'px'); } };
    S.ro = new ResizeObserver(fit); S.ro.observe(wrap); fit(); sig = {}; pred = null; ordSig = '';
    stage.addEventListener('pointerdown', (e) => { e.preventDefault(); const b = stage.getBoundingClientRect(), x = Math.floor(((e.clientX - b.left) / b.width) * W), y = Math.floor(((e.clientY - b.top) / b.height) * H); if (x >= 0 && x < W && y >= 0 && y < H) tapCell(y * W + x); });
  }
  function tapCell(i) {
    const p = me(); if (!p || c.g.phase !== 'cook') return; const now = c.now(), r = route(S.map, c.g.door, mine(now), i);
    sound.tap(); if (!r) { hint('走不過去，請那邊的人幫忙'); sound.bad(); return; }
    pred = { pts: r.pts, t0: now, sp: p.sp, at: performance.now() }; c.act({ k: 't', c: i, at: Math.round(now) });
    S.target.style.display = ''; S.target.style.left = ((i % W) / W) * 100 + '%'; S.target.style.top = (Math.floor(i / W) / H) * 100 + '%'; S.target.classList.remove('go'); void S.target.offsetWidth; S.target.classList.add('go');
  }
  const mine = (now) => { const p = me(); if (pred && (p.t0 >= pred.t0 - 20 || performance.now() - pred.at > 900)) pred = null; return posAt(pred || p, now); };
  let hintAt = 0; const hint = (t) => { S.tip.textContent = t; S.tip.classList.add('no'); hintAt = performance.now() + 2200; };

  function name(x) { if (!x) return ''; if (x.p) { const d = N().menu.find((r) => DISH[r].c.length === x.c.length && x.c.every((i) => DISH[r].c.includes(i))); return x.c.length ? (d ? DISH[d].n : '盤子：' + x.c.map((i) => ING[i].n).join('、')) : '空盤子'; } return (x.s === 2 ? '煮好的' : x.s === 1 ? '切好的' : '') + ING[x.i].n; }
  function advice(x) {
    if (!x) return c.g.dirty > 1 && !c.g.clean ? '沒盤子了，有人去洗碗' : '點檯子就會走過去做事';
    if (x.p) return x.c.length && N().menu.some((r) => DISH[r].c.length === x.c.length && x.c.every((i) => DISH[r].c.includes(i))) && c.g.ord.some((o) => DISH[o.r].c.length === x.c.length && x.c.every((i) => DISH[o.r].c.includes(i))) ? `${name(x)}，拿去出餐` : `${name(x)}，去裝煮好的料`;
    const I = ING[x.i]; return x.s === last(x.i) ? `${name(x)}，裝到盤子上` : I.cut && !x.s ? `${name(x)}，拿去砧板切` : `${name(x)}，放進${KNAME[I.cook]}`;
  }

  function paintOrders() {
    const g = c.g, s = g.ord.map((o) => o.id).join(); if (s === ordSig) return; if (ordSig && g.ord.some((o) => o.id > seen)) { sound.tone(990, 0.08, 'triangle', 0.12); sound.tone(1320, 0.12, 'triangle', 0.12, 0.08); } ordSig = s; seen = Math.max(seen, 0, ...g.ord.map((o) => o.id));
    S.ords = g.ord.map((o) => { const D = DISH[o.r], t = timerBar(), el = h('div.ord' + (o.vip ? '.vip' : ''), h('span.pic', { svg: svg(food({ p: 1, c: D.c })) }), h('b', o.vip ? 'VIP ' + D.n : D.n), h('div.steps2', D.c.map((i) => h('span', h('i', { svg: svg(food({ i, s: 0 })) }), ING[i].cut && h('i.s', { svg: svg(STEP.cut) }), ING[i].cook && h('i.s', { svg: svg(STEP[ING[i].cook]) })))), t); return { o, el, t }; });
    S.orders.replaceChildren(...S.ords.map((x) => x.el)); S.orders.style.setProperty('--n', Math.max(4, g.ord.length));
  }

  function paint() {
    const g = c.g, now = c.now(), p = me();
    [...S.map].forEach((ch, i) => {
      if (floor(ch)) { if (ch !== '.') { const open = g.door.includes(ch); S.doors[i].classList.toggle('open', open); S.doors[i].classList.toggle('soon', g.doorAt && g.doorAt - now < 2500); } return; }
      const x = g['c' + i], k = ch === 'd' ? 'd' + g.clean : ch === 'k' ? 'k' + g.dirty : key(x, now), el = S.items[i];
      if (sig[i] !== k) { sig[i] = k; el.innerHTML = ch === 'd' ? svg(plates(g.clean)) + `<em class="num">${g.clean}</em>` : ch === 'k' ? (g.dirty ? svg('<g opacity=".95">' + plates(g.dirty) + '<circle cx="42" cy="50" r="6" fill="#8a5a34"/><circle cx="58" cy="58" r="5" fill="#8a5a34"/></g>') + `<em class="num bad">${g.dirty}</em>` : '') : x ? svg(food(look(x, now)), x.fire ? 'fire' : '') : ''; if (x?.b && now >= x.d && now < x.b) el.insertAdjacentHTML('beforeend', '<em class="ok">✓</em>'); }
      const on = g.phase === 'cook' && p && useful(N().menu, ch, x, p.hold, now); S.glow[i].classList.toggle('on', !!on);
    });
    const ids = new Set(g.crew); for (const id of Object.keys(S.who)) if (!ids.has(id)) { S.who[id].el.remove(); delete S.who[id]; }
    for (const id of g.crew) { const q = g['p_' + id], P = c.pl(id); if (!q) continue; let w = S.who[id]; if (!w) { const el = h('div.sl' + (id === c.you ? '.me' : ''), h('span.av', { svg: slimeSVG(P.c, { hat: P.hat }) }), h('span.held'), h('b', P.name), h('div.pie')); S.stage.append(el); w = S.who[id] = { el, pos: posAt(q, now), h: null }; } w.el.classList.toggle('off', !P.on); const k = key(q.hold, now); if (w.h !== k) { if (id === c.you && w.h !== null) { sound.tone(k ? 620 : 420, 0.07, 'triangle', 0.13); buzz(12); } w.h = k; w.el.children[1].innerHTML = q.hold ? svg(food(q.hold)) : ''; } }
    paintOrders();
    S.cash.textContent = '$' + g.money; S.meter.firstChild.style.width = Math.min(100, (g.money / (g.goal[2] * 1.08)) * 100) + '%'; [...S.meter.querySelectorAll('u')].forEach((u, i) => u.classList.toggle('on', g.money >= g.goal[i]));
    if (g.pay && g.pay[0] !== payN) { payN = g.pay[0]; if (g.pay[0]) { sound.tone(880, 0.09, 'square', 0.09); sound.tone(1318, 0.22, 'square', 0.09, 0.08); float(`+$${g.pay[1]}`, g.pay[3]); if (g.combo > 2) float(`連續 ${g.combo} 單！`, null); } }
    if (g.lost && g.lost[0] !== lostN) { lostN = g.lost[0]; if (g.lost[0]) { sound.bad(); toast(`${DISH[g.lost[1]].n}等太久，客人走了`); } }
    if (g.msg && g.msg[0] !== msgN) { msgN = g.msg[0]; hint(g.msg[1]); sound.tone(200, 0.12, 'square', 0.07); }
  }
  function float(t, id) { const w = id && S.who[id], el = h('div.fl', t); el.style.left = w ? w.el.style.left : '50%'; el.style.top = w ? w.el.style.top : '40%'; S.stage.append(el); setTimeout(() => el.remove(), 1300); }

  const stop = loop(() => {
    const g = c.g; if (!g || !S.stage || !['ready', 'cook'].includes(g.phase)) return; const now = c.now(), left = g.phase === 'ready' ? g.dur : g.until - now;
    if (g.phase === 'cook') { S.clock.textContent = `${Math.floor(secs(left) / 60)}:${String(secs(left) % 60).padStart(2, '0')}`; S.clock.classList.toggle('hot', left < 20000); }
    const t = performance.now(), dt = Math.min(100, t - (S.t || t)) / 1000; S.t = t;
    for (const [id, w] of Object.entries(S.who)) {
      const q = g['p_' + id]; if (!q) continue; const want = id === c.you ? mine(now) : posAt(q, now), k = 1 - Math.exp(-dt * (id === c.you ? 26 : 13)); const mv = Math.abs(want[0] - w.pos[0]) + Math.abs(want[1] - w.pos[1]);
      w.pos = mv > 3 ? want : [w.pos[0] + (want[0] - w.pos[0]) * k, w.pos[1] + (want[1] - w.pos[1]) * k];
      w.el.style.left = (w.pos[0] / W) * 100 + '%'; w.el.style.top = (w.pos[1] / H) * 100 + '%'; w.el.style.zIndex = 20 + Math.round(w.pos[1] * 4); w.el.classList.toggle('mv', mv > 0.05);
      const b = q.busy, pie = w.el.children[3]; if (b && b.k !== 'wait' && !(id === c.you && pred)) { const f = (b.w || 0) + ((now - b.t0) / (b.end - b.t0)) * (1 - (b.w || 0)); pie.style.display = ''; pie.style.setProperty('--f', Math.max(0, Math.min(1, f)) * 360 + 'deg'); if (id === c.you && b.k === 'chop' && t > beepAt) { beepAt = t + 190; sound.tone(300 + Math.random() * 80, 0.04, 'square', 0.07); } } else pie.style.display = 'none';
    }
    for (const [i, el] of Object.entries(S.items)) { const x = g['c' + i]; if (!x?.b) { if (el.pie) { el.pie.remove(); el.pie = null; } if (x?.w && !x.by) el.style.opacity = 0.9; continue; } if (!el.pie) { el.pie = h('div.pie'); S.stage.append(el.pie); el.pie.style.left = el.style.left; el.pie.style.top = el.style.top; } const f = now < x.d ? (now - x.t0) / (x.d - x.t0) : now < x.b ? 1 - (now - x.d) / (x.b - x.d) : 0; el.pie.style.setProperty('--f', Math.max(0, Math.min(1, f)) * 360 + 'deg'); el.pie.className = 'pie st ' + (now < x.d ? '' : x.b - now < 4000 ? 'hot' : 'done'); if (sig[i] !== key(x, now)) { if (now >= x.d && now < x.b) { sound.tone(1200, 0.12, 'sine', 0.13); } paint(); } }
    for (const { o, el, t: b } of S.ords || []) { const k = (o.end - now) / (o.end - o.t0); bar(b, k); el.classList.toggle('late', k < 0.25); }
    if (t > hintAt) { const p = me(); S.tip.classList.remove('no'); const s = p ? advice(p.hold) : '觀戰中'; if (S.tip.textContent !== s) S.tip.textContent = s; }
    if (Object.keys(S.items).some((i) => g['c' + i]?.fire) && t > (S.al || 0)) { S.al = t + 1400; sound.alarm(); buzz(60); }
    const fin = g.at === g.of - 1 && g.phase === 'cook' && left <= 10000 && left > 0; if (fin) { const n = secs(left); if (n !== count) { count = n; S.big?.remove(); S.big = h('div.cd.num', n); S.stage.append(S.big); sound.tone(660, 0.12, 'square', 0.12); } }
  });

  // ---------- 開店前、收攤、升級 ----------
  function ready() {
    const n = N(), g = c.g; S.card?.remove(); const m = h('span.num'); S.card = h('div.sheetk', h('div.lan'), h('h2', n.name), h('p', n.tip), h('div.menu', n.menu.map((r) => h('div', h('i', { svg: svg(food({ p: 1, c: DISH[r].c })) }), h('b', DISH[r].n), h('small', '$' + DISH[r].$)))), g.foe ? h('p', h('b', `你在${TEAM[g.team]}，隊友：`), g.crew.filter((i) => i !== c.you).map((i) => c.pl(i).name).join('、')) : null, h('p.mid', '開店倒數 ', m)); S.cdm = m; root.append(S.card);
  }
  function close() {
    const g = c.g, s = g.stars.at(-1), l = g.log.at(-1), f = g.foe?.log.at(-1); S.ro?.disconnect(); if (g.at === g.of - 1) { confetti(90); }
    hud.replaceChildren(h('b.grow', NIGHTS[g.night].name), h('b.num', `第 ${g.at + 1} / ${g.of} 晚`));
    body.replaceChildren(h('div.center', g.at === g.of - 1 && g.night === 3 ? h('h1', '新年快樂！') : h('h2', '收攤！'), h('div.stars', [0, 1, 2].map((i) => h('span' + (i < s ? '.on' : ''), { style: { animationDelay: 0.3 + i * 0.35 + 's' } }, '★'))), h('p.big.num', '$' + l[0]), h('p', `出了 ${l[1]} 道菜，氣走 ${l[2]} 組客人`), f ? h('p.panel', h('b', f[0] === l[0] ? '兩攤打平！' : f[0] > l[0] ? `${TEAM[1 - g.team]}賺了 $${f[0]}，比你們多` : `贏過${TEAM[1 - g.team]}的 $${f[0]}！`)) : h('p.dim', s === 3 ? '客人讚不絕口' : `下一顆星要 $${g.goal[s]}`)));
    [0, 1, 2].forEach((i) => i < s && sound.tone(660 + i * 220, 0.3, 'triangle', 0.2, 0.3 + i * 0.35)); if (!s) sound.bad();
  }
  function shop() {
    const g = c.g, need = Math.ceil(g.crew.filter((i) => c.pl(i).on).length / 2) || 1, ok = g.rdy.includes(c.you); S.sclk ??= h('b.num');
    hud.replaceChildren(h('b.grow', '花錢升級攤位'), S.sclk);
    body.replaceChildren(h('div.row', { style: { margin: '6px 0 10px' } }, h('p.grow', `大家商量，要 ${need} 票才買得成`), h('b.num.big', { style: { fontSize: '28px' } }, '$' + g.fund)), h('div.scroll.upgs', g.shop.map((s) => { const U = UPS[s.u], on = s.v.includes(c.you), poor = s.$ > g.fund; return h('button.upg' + (s.got ? '.got' : on ? '.on' : ''), { 'data-u': s.u, disabled: s.got || poor, onclick: () => { sound.tap(); c.act({ k: 'buy', u: s.u }); } }, h('div.grow', h('b', U.n), h('span', U.d)), h('div', h('b.num', s.got ? '買了' : '$' + s.$), h('span.vs', s.got ? '' : s.v.map((id) => h('i', { svg: slimeSVG(c.pl(id).c, { hat: c.pl(id).hat }) }))))); }), g.ups.length ? h('p.small.dim.mid', '已經有：' + g.ups.map((u) => UPS[u].n).join('、')) : ''), h('button.btn.key', { id: 'rdy', disabled: ok || !c.in, onclick: () => { sound.ok(); c.act({ k: 'rdy' }); } }, ok ? `等其他人（${g.rdy.length}/${g.crew.length}）` : '好了，開下一晚'));
  }
  const tick = setInterval(() => { const g = c.g; if (!g) return; const s = secs(g.until - c.now()); if (g.phase === 'shop' && S.sclk) S.sclk.textContent = s; if (g.phase === 'ready' && S.cdm) { if (S.cdm.textContent !== String(s) && s <= 3 && s) sound.tick(); S.cdm.textContent = s; S.clock.textContent = '準備'; } }, 120);

  return {
    update(x) {
      c = x; const g = c.g, id = g.night * 10 + g.team;
      if ((g.phase === 'ready' || g.phase === 'cook') && (built !== id || phase === 'shop' || !S.stage?.isConnected)) { S.ro?.disconnect(); built = id; payN = lostN = 0; if (g.pay && phase === '') payN = g.pay[0]; seen = 0; kitchen(); }
      if (g.phase !== phase) { const was = phase; phase = g.phase; if (phase === 'ready') ready(); else { S.card?.remove(); S.card = null; } if (phase === 'cook' && was === 'ready') sound.go(); if (phase === 'close') close(); }
      if (phase === 'shop') { const k = body.querySelector('.scroll')?.scrollTop || 0; shop(); const b = body.querySelector('.scroll'); if (b) b.scrollTop = k; } else if (phase !== 'close') paint();
    },
    destroy() { stop(); clearInterval(tick); S.ro?.disconnect(); root.classList.remove('nk'); },
  };
}
