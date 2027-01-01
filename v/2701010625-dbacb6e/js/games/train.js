// 史萊姆末班車的手機畫面。自己走路、數數字都在自己的手機上算；乘客的位置由種子算出來（engine/games/train-sim.js），規則在 engine/games/train.js，畫法在 train-art.js。
import { h, slime, slimeSVG, sound, buzz, loop, confetti, COLORS } from '../ui.js';
import { secs, scoreboard, crowd } from './common.js';
import { Ghosts, canvas, stick } from '../live.js';
import { figure } from '../body.js';
import { effects, camera, shadow } from '../fx.js';
import { S, Y, paint, gloom, slide, face, bagSVG, hatSVG, maskSVG, teaSVG, guestArt, bagArt } from './train-art.js';
import { trip, words, fits, where, dark, doors, CL, TOSS } from '../engine/games/train-sim.js';
import { beat, WAIT, BIG, ROLL, asked } from '../engine/games/train.js';

const { abs, max, min, hypot, sin, PI, floor, round } = Math, clamp = (v, a, b) => max(a, min(b, v)), ease = (k) => 1 - (1 - clamp(k, 0, 1)) ** 3;
const FONT = '"Chiron GoRound TC",sans-serif', HUGE = 2.9;
const who = (q) => words(q).replace(/的$/, '') + '的';
/** 隨便哪一種帽子：三頂疊在一起；沒戴就再劃一條紅線 */
const HATS = (x) => `<svg viewBox="0 -30 136 60" aria-hidden="true">${[[5, -12, 2], [2, 48, 2], [4, 22, 8]].map(([k, dx, dy]) => `<g transform="translate(${dx} ${dy}) scale(.9)">${hatSVG(k).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`).join('')}${x}</svg>`;
/** 題目的小圖示：一個條件一張 */
const icons = (q) => [q.c != null && slimeSVG(q.c, {}), q.hat != null && hatSVG(q.hat), q.any === 1 && HATS(''), q.any === 0 && HATS('<path d="M14-20L122 24" stroke="#1c1430" stroke-width="16" stroke-linecap="round"/><path d="M14-20L122 24" stroke="#ff3850" stroke-width="10" stroke-linecap="round"/>'), q.mask && maskSVG, q.tea && teaSVG].filter(Boolean);
const icon = (q) => h('span.tn-ic', icons(q).map((v) => h('i', { svg: v })));
/** 題目卡的例子：三隻算、一隻不算 */
function samples(q) {
  const C = [0, 1, 2, 3, 4, 5, 9], mk = (i) => ({ c: q.c ?? C[(i * 3 + 1) % 7], hat: q.hat ?? (q.any === 0 ? 0 : q.any ? 1 + ((i * 3 + 1) % 7) : [2, 0, 5, 3][i % 4]), mask: q.mask ?? (q.tea || q.hat != null || q.c != null ? +(i === 1) : 0), tea: q.tea ?? +(i === 2 && !q.mask) }), bad = mk(3);
  if (q.mask) bad.mask = 0; else if (q.tea) bad.tea = 0; else if (q.hat != null) bad.hat = (q.hat % 7) + 1; else bad.c = C[(C.indexOf(q.c) + 2) % 7]; return [mk(0), mk(1), mk(2), bad];
}

export default function train(root, c0) {
  let c = c0, L = null, T = null, leg = -1, phase = '', me = null, n = [0, 0, 0], last = 0, hist = [], sent = '', sentAt = 0, nAt = 0, nSent = '', prev = performance.now(), cam = 0, was = 0, count = -1, shown = -1, step = 0, bumpAt = 0, puffed = 0, rows = '', done = false, tl = -1;
  const gh = new Ghosts(120), E = effects(90), K = camera(), keys = {}, st = {}, play = c.in && !c.tv;
  const sea = h('div.tn-cv'), clock = h('b.num'), map = h('div.tn-map'), task = h('div.tn-task'), ban = h('div.tn-ban'), over = h('div.tn-over'), line = h('div.tn-line'), knob = h('div.knob', h('i')); knob.style.display = 'none';
  const puff = h('button.tn-puff', { id: 'puff' }, h('b', '搗亂'), h('small', '變大擋路')), less = h('button.tn-less', { id: 'less', 'aria-label': '少一隻' }, '−1'), plus = h('div.tn-plus'), pad = h('div.tn-pad', puff, less, plus);
  const box = h('div.tn', sea, h('div.tn-top', clock, map), task, ban, line, pad, over, knob); root.append(box); const cv = canvas(sea), v = play ? stick(box, knob) : { x: 0, y: 0 }; if (!play) pad.style.display = 'none';
  const nm = (id) => (id === c.you ? '你' : c.pl(id).name), now = () => c.now(), rt = () => (phase === 'ride' ? clamp(now() - c.g.t0, 0, L.ms) : L.ms);

  // ---------- 數數字 ----------
  const pickOf = () => asked(c.g), paintN = () => { plus.querySelectorAll('b').forEach((e, i) => { e.textContent = n[L.many ? i : pickOf()]; }); less.disabled = !n.some(Boolean); over.querySelector('.tn-big') && (over.querySelector('.tn-big').textContent = n[pickOf()]); };
  const open = () => play && (phase === 'ride' || (phase === 'lock' && !c.g.ok.includes(c.you)));
  function add(i, d) {
    if (!open()) return; const a = clamp(n[i] + d, 0, 99); if (a === n[i]) return; n[i] = a; last = i; if (d > 0) hist.push(i); paintN(); buzz(d > 0 ? 14 : [8, 30, 8]);
    sound.tone(d > 0 ? 1250 : 620, 0.025, 'square', 0.07); sound.tone(d > 0 ? 760 : 430, 0.05, 'triangle', 0.14, 0.02); const b = plus.children[L.many ? i : 0]; if (d > 0 && phase === 'ride') b?.animate?.([{ transform: 'scale(.9)' }, { transform: 'none' }], { duration: 130 });
  }
  const undo = () => { if (phase === 'lock') return add(pickOf(), -1); const i = hist.pop() ?? last; add(i, -1); };
  /** 送出自己的數字，重新整理才不會不見 */
  function tell(force) { const k = n.join(); if (k === nSent || (!force && performance.now() - nAt < 700)) return; nSent = k; nAt = performance.now(); c.act({ k: 'n', v: [...n] }); }
  const press = (b, f) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); f(); }); return b; };
  press(less, undo); press(puff, naughty);
  function naughty() {
    const t = now(); if (!open() || phase !== 'ride' || t - max(c.g.puff[c.you] ?? -1e9, puffed) < WAIT) return; puffed = t; const g0 = max(...n), a = max(4 + floor(Math.random() * 4), g0 + floor(Math.random() * 9) - 4); c.act({ k: 'puff', n: a }); buzz([40, 30, 90]);
  }
  const key = (on) => (e) => { const k = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd' }[e.key]; if (k) keys[k] = on; else if (on && !e.repeat) { if (e.key === ' ') { e.preventDefault(); add(L.many ? 0 : pickOf(), 1); } else if ('123'.includes(e.key) && L.many) add(+e.key - 1, 1); else if (e.key === 'Backspace' || e.key === 'z') undo(); else if (e.key === 'e' || e.key === 'Shift') naughty(); } }, kd = key(1), ku = key(0); addEventListener('keydown', kd); addEventListener('keyup', ku);

  // ---------- 走路 ----------
  const big = (id, t) => { const a = c.g.puff[id]; if (a == null || phase !== 'ride') return 1; const k = t - a; return k < 0 || k > BIG ? 1 : 1 + (HUGE - 1) * min(ease(k / 260) * (1 + 0.14 * sin(min(1, k / 420) * PI)), ease((BIG - k) / 260)); };
  const home = (id) => { const i = c.g.ps.indexOf(id), m = c.g.ps.length; return [((i + leg) % m + 0.5) / m * L.len, 0.35 + ((i * 0.37) % 0.5), 1]; };
  const at = (id, t) => (id === c.you && me ? [me.x, me.z, me.d] : gh.at(id, t, -1, 9) || home(id));
  function walk(dt, t) {
    let x = v.x, z = v.y; if (keys.l || keys.r || keys.u || keys.d) { x = (keys.r ? 1 : 0) - (keys.l ? 1 : 0); z = (keys.d ? 1 : 0) - (keys.u ? 1 : 0); } if (abs(x) < 0.12) x = 0; if (abs(z) < 0.2) z = 0; if (phase !== 'ride') x = z = 0;
    const mine = big(c.you, t), sp = mine > 1.3 ? 2.6 : 7.4, k = min(1, dt * (x || z ? 9 : 7)); me.vx += (x * sp - me.vx) * k; me.vz += (z * (sp / 4.4) - me.vz) * k; if (abs(x) > 0.15) me.d = x > 0 ? 1 : -1; me.go = hypot(me.vx, me.vz * 3) > 0.7;
    for (const id of c.g.ps) { if (id === c.you || !c.pl(id).on) continue; const o = at(id, t), b = big(id, t), dx = me.x - o[0] || 0.01, dz = (me.z - o[1]) * 2.3, d = hypot(dx, dz), R = 0.4 * (mine + b); if (d >= R) continue; const q = (R - d) * min(1, dt * (b > 1.3 ? 16 : 7)); me.x += (dx / (d || 1)) * q * 1.2; me.z += (dz / (d || 1)) * q * 0.4; if (b > 1.3 && mine < 1.3) { me.vx += Math.sign(dx) * dt * 46; if (t - bumpAt > 420) { bumpAt = t; sound.tone(150, 0.16, 'sine', 0.3, 0, 320); buzz(40); } } }
    me.x = clamp(me.x + me.vx * dt, 0.5, L.len - 0.5); me.z = clamp(me.z + me.vz * dt, 0.16, 0.98);
  }

  // ---------- 一段一段 ----------
  function banner(t, d = '', ms = 2200) { ban.replaceChildren(h('h2', t), d && h('p', d)); ban.classList.remove('on'); void ban.offsetWidth; ban.classList.add('on'); clearTimeout(ban.t); ban.t = setTimeout(() => ban.classList.remove('on'), ms); }
  function begin(g) { // 換下一段
    T = trip(g.seed, g.len, g.lv); L = T[g.i]; leg = g.i; n = [...(g.n || [0, 0, 0])]; hist = []; nSent = n.join(); was = 0; shown = -1; done = false; puffed = 0; E.clear();
    for (const p of L.pop) { p.im = p.im || guestArt(p); if (L.brake) guestArt(p, { hat: p.hat2 || 0, face: 'panic' }); } for (const b of L.bags) b.im ||= bagArt(b);
    me = play ? (([x, z, d]) => ({ x, z, d, vx: 0, vz: 0, go: false }))(home(c.you)) : null; cam = me ? me.x : L.len / 2;
    map.replaceChildren(...Array.from({ length: L.cars }, (_, i) => h('i', i + 1)), ...g.ps.map((id) => { const e = h('u' + (id === c.you ? '.me' : ''), { 'data-p': id }); e.style.background = COLORS[c.pl(id).c]; return e; }));
    task.replaceChildren(h('span', '數一數'), ...L.q.map((q, i) => h('div', { 'data-q': i }, icon(q), h('b', words(q)))), ...(L.x ? [h('em', '分數 ×2')] : [])); task.classList.toggle('many', !!L.many); task.classList.toggle('long', !L.many && !c.tv && words(L.q[0]).length > 7);
    plus.className = 'tn-plus' + (L.many ? ' many' : ''); plus.replaceChildren(...(L.many ? L.q.map((q, i) => press(h('button', { 'data-add': i, 'aria-label': '多一隻' }, icon(q), h('b.num', 0)), () => add(i, 1))) : [press(h('button', { id: 'add', 'aria-label': '多一隻' }, h('b.num', 0), h('small', '數到一隻按一下')), () => add(pickOf(), 1))])); paintN();
  }
  function card(g) {
    const s = L.q.length === 1 ? samples(L.q[0]) : null, bag = L.bags.length ? L.bags[0] : null, ok = play && !g.ok.includes(c.you);
    over.className = 'tn-over on k-card'; over.replaceChildren(h('div.tn-card', h('div.tn-led', h('span', `第 ${g.i + 1} 段，共 ${g.of} 段`), h('b', `下一站　${L.to}`)), h('h1', L.n), h('p.tip', L.tip),
      h('div.tn-q', h('span', L.many ? '這三種都要數' : '數一數，車上有幾隻'), ...L.q.map((q) => h('div.q', icon(q), h('b', words(q))))),
      s && h('div.tn-ex', s.map((p, i) => h('div' + (i === 3 ? '.no' : ''), h('i', { svg: face(p) }), h('b', i === 3 ? '✕' : '○'))), bag && h('div.no', h('i', { svg: bagSVG(bag) }), h('b', '✕ 行李箱'))),
      h('div.tn-go', ok ? press(h('button.btn.key', { id: 'tngo' }, '看懂了'), () => { c.act({ k: 'ok' }); sound.tap(); }) : h('b.wait', ''))));
  }
  function lock(g) {
    const q = L.q[g.pick]; over.className = 'tn-over on k-lock'; const t = play ? h('div.tn-ans', press(h('button', { id: 'dn', 'aria-label': '少一隻' }, '−'), () => add(g.pick, -1)), h('b.tn-big.num', n[g.pick]), press(h('button', { id: 'up', 'aria-label': '多一隻' }, '+'), () => add(g.pick, 1))) : null;
    over.replaceChildren(h('div.tn-lock', h('h1', '車停了！'), h('div.tn-roll', L.q.map((q, i) => h('div', { 'data-q': i }, icon(q), h('b', words(q))))), h('p', L.many ? '抽到哪一種，就考哪一種' : `${who(q)}有幾隻？`), t, play ? press(h('button.btn.key', { id: 'tnok' }, '確定'), () => { if (!open() || now() < g.t0) return; tell(1); c.act({ k: 'ok' }); sound.ok(); }) : h('div.tn-who'), h('div.timer', h('i'))));
  }
  function show(g) {
    over.className = 'tn-over on k-show'; const { ans, row } = g.res, hi = max(ans + 3, ...Object.values(row).map((r) => min(r.v, ans + 9)), 8), X = (k) => `${4 + (k / hi) * 92}%`, by = {};
    const pins = g.ps.filter((p) => c.s.players.some((q) => q.id === p)).map((p) => { const k = min(row[p]?.v || 0, hi), i = (by[k] = (by[k] ?? -1) + 1), e = h('div.tn-pin' + (p === c.you ? '.me' : ''), { 'data-p': p }, h('em'), slime(c.pl(p), { face: 'worry' }), h('b', row[p]?.v || '沒數')); e.style.left = X(k); e.style.setProperty('--i', i); e.k = k; return e; });
    line.replaceChildren(h('div.rail', Array.from({ length: hi + 1 }, (_, i) => { const e = h('s', i % 5 ? '' : i); e.style.left = X(i); return e; }), h('i.fill')), ...pins); for (const e of pins) e.classList.toggle('top', +e.style.getPropertyValue('--i') === by[e.k]); line.pins = pins; line.X = X; line.classList.add('on'); line.style.setProperty('--m', max(0, ...Object.values(by)));
    over.replaceChildren(h('div.tn-sum', h('span', words(L.q[g.pick])), h('b.num', 0), h('span', '隻')), h('div.tn-rank'));
  }
  const note = { 10: '完全猜中！', 7: '差 1 隻', 5: '差 2 隻', 3: '差 3 隻', 1: '差太多了', 0: '沒有數' };
  function finale(g) { // 數完了：公布誰拿幾分
    done = true; const { ans, row } = g.res, mine = row[c.you], won = Object.values(row).some((r) => r.v === ans); over.querySelector('.tn-sum').classList.add('end');
    for (const e of line.pins) { const r = row[e.dataset.p]; if (!r) continue; e.classList.toggle('hit', r.v === ans); e.querySelector('em').textContent = '+' + r.d; e.querySelector('.av').innerHTML = slimeSVG(c.pl(e.dataset.p).c, { hat: c.pl(e.dataset.p).hat, face: r.v === ans ? 'joy' : abs(r.v - ans) < 3 ? 'happy' : 'dead' }); }
    if (won) { sound.win(); confetti(mine?.v === ans ? 70 : 24); } else sound.bad(); if (mine) banner(mine.only ? '全場只有你猜中！' : note[(mine.d - mine.only * (L.x || 1)) / (L.x || 1)] || '', `+${mine.d} 分`, 2600); else if (!won) banner('沒有人猜中！', '', 2400);
    setTimeout(() => { if (phase !== 'show' || c.g !== g && c.g?.i !== g.i) return; over.querySelector('.tn-rank')?.replaceChildren(scoreboard(c, c.g.score, Object.fromEntries(Object.entries(row).map(([p, r]) => [p, r.d])), 6)); over.classList.add('ranked'); line.classList.add('ranked'); }, 2100);
  }

  // ---------- 畫 ----------
  function person(id, t, men) {
    const p = c.pl(id); if (!p.on && id !== c.you) return; const a = at(id, t), w = (st[id] ||= { st: {}, x: a[0], go: 0 }), b = big(id, t), mine = id === c.you, pt = performance.now(), sp = abs(a[0] - w.x) / max(0.001, (pt - (w.t || pt - 16)) / 1000); w.x = a[0]; w.t = pt; w.go = w.go * 0.8 + (sp > 0.6 ? 0.2 : 0); const go = mine && me ? me.go : w.go > 0.4, rt0 = rt();
    men.push({ id, x: a[0] + slide(L, rt0) * (mine ? 0.4 : 0.8), z: a[1], b, draw(x, y, s) {
      w.at = [x, y, s]; const g = cv.g, sz = s * 1.42 * b; if (mine) { g.strokeStyle = '#ffd23f'; g.lineWidth = 3.2; g.beginPath(); g.ellipse(x, y, s * 0.58 * b, s * 0.17 * b, 0, 0, 7); g.stroke(); }
      figure(g, p, { x, y, s: sz, t: pt + p.c * 97, act: go ? 'walk' : 'idle', dir: b > 1.2 ? 'd' : a[2] < 0 ? 'l' : 'r', face: b > 1.2 ? 'sly' : L.brake && rt0 > L.brake && rt0 < L.brake + 1700 ? 'panic' : 'happy', st: w.st, px: b > 1.2 ? 320 : 192, a: mine && b > 1.2 ? 0.55 : 1 });
      w.tag = b > 1.3 ? [x, y + 15] : [x, y - sz * (p.hat ? 1.02 : 0.76) - 4]; w.seen = pt;
    } });
  }
  /** 名字最後才畫，才不會被柱子和別人擋住 */
  function names(g, men) { g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#1c1430'; const pt = performance.now(); for (const m of men) { const w = st[m.id], mine = m.id === c.you; if (!w?.tag || pt - w.seen > 60) continue; g.font = `900 ${mine ? 14 : 13}px ${FONT}`; const q = mine ? '你' : c.pl(m.id).name; g.strokeText(q, ...w.tag); g.fillStyle = mine ? '#ffd23f' : '#fff'; g.fillText(q, ...w.tag); } }
  function shout(g, t, men) { for (const m of men) { const a = c.g.puff[m.id], w = st[m.id]?.at, k = t - a; if (a == null || !w || !(k > 120 && k < BIG) || phase !== 'ride' || performance.now() - st[m.id].seen > 60) continue; const s = `我數到 ${st[m.id].say ?? 7} 隻！`, x = clamp(w[0], 90, cv.w - 90), y = max(74, w[1] - w[2] * 1.42 * HUGE * 0.86), z = 1 + 0.06 * sin(k / 70); g.save(); g.translate(x, y); g.scale(z, z); g.font = `900 21px ${FONT}`; const W = g.measureText(s).width + 26; g.fillStyle = '#fff'; g.strokeStyle = '#1c1430'; g.lineWidth = 3; g.beginPath(); g.roundRect(-W / 2, -20, W, 38, 14); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-9, 17); g.lineTo(0, 30); g.lineTo(9, 17); g.fill(); g.stroke(); g.fillRect(-8, 13, 16, 5); g.fillStyle = '#1c1430'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore(); } }
  const lights = (men, V) => men.map((m) => { const s = S(V.h, m.z); return [V.w / 2 + (m.x - V.cam) * s, Y(V.h, m.z) - s * 0.75, s * (m.id === c.you ? 2.9 : 1.9) * (m.b > 1.2 ? 1.25 : 1)]; });

  function draw(t, dt) {
    const g = cv.g, w = cv.w, hh = cv.h; if (!w || !L) return; const pt = performance.now(), q = rt(), men = [];
    if (phase === 'ride' || phase === 'lock') for (const id of c.g.ps) person(id, t, men);
    if (c.tv && (phase === 'ride' || phase === 'lock')) return wallTV(g, w, hh, q, men);
    if (phase === 'show') return reveal(g, w, hh, t, dt);
    const V = { w, h: hh, cam }; K.begin(g, w, hh, pt); paint(g, V, L, q, { men, none: phase === 'card' }); if (phase === 'ride') gloom(g, w, hh, dark(L, q), lights(men, V)); names(g, men); E.draw(g, dt); shout(g, t, men); K.end(g);
  }
  /** 直播：每節車廂一台監視器，乘客都打成灰色，才不會有人看電視數 */
  function wallTV(g, w, hh, q, men) {
    const k = L.cars, cols = k > 4 ? 3 : 2, rws = 2, top = 46, pw = w / cols, ph = (hh - top) / rws, D = phase === 'ride' ? dark(L, q) : 0; g.fillStyle = '#0d0b1c'; g.fillRect(0, 0, w, hh);
    for (let i = 0; i < cols * rws; i++) {
      const x = (i % cols) * pw + 3, y = top + floor(i / cols) * ph + 3, W = pw - 6, H = ph - 6; if (i >= k) { g.fillStyle = '#1b1836'; g.beginPath(); g.roundRect(x, y, W, H, 8); g.fill(); g.textAlign = 'center'; g.fillStyle = '#ffffffb0'; g.font = `900 15px ${FONT}`; g.fillText('保護乘客隱私', x + W / 2, y + H / 2 - 8); g.fillText('畫面已經處理過', x + W / 2, y + H / 2 + 14); continue; }
      g.save(); g.beginPath(); g.roundRect(x, y, W, H, 8); g.clip(); g.translate(x, y); const V = { w: W, h: H, cam: (i + 0.5) * CL }, own = men.filter((m) => abs(m.x - V.cam) < CL * 0.62); paint(g, V, L, q, { men: own, hide: 1 }); gloom(g, W, H, D * 0.85, lights(own, V)); names(g, own); shout2(g, own, W);
      g.fillStyle = '#0d0b1cc0'; g.fillRect(0, 0, 62, 20); g.fillStyle = '#ff3850'; g.beginPath(); g.arc(11, 10, 4, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `900 13px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(`${i + 1} 車`, 21, 15); g.restore();
    }
  }
  const shout2 = (g, men, W) => { for (const m of men) { const a = c.g.puff[m.id], w = st[m.id]?.at, k = now() - a; if (a == null || !w || !(k > 120 && k < BIG)) continue; g.font = `900 15px ${FONT}`; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#1c1430'; g.fillStyle = '#ffd23f'; const s = `我數到 ${st[m.id].say ?? 7} 隻！`, x = clamp(w[0], 60, W - 60), y = max(38, w[1] - w[2] * 3.6); g.strokeText(s, x, y); g.fillText(s, x, y); } };
  /** 公布答案：鏡頭從車尾掃到車頭，符合的一隻一隻跳出來 */
  function reveal(g, w, hh, t, dt) {
    const ids = L.ids[c.g.pick], B = beat(ids.length), e = t - c.g.t0, k = clamp(floor((e - B.at) / B.e) + 1, 0, ids.length), on = new Set(ids.slice(0, k)), pos = (i) => { const p = L.pop.find((a) => a.id === ids[i]); return where(p, L.ms, {}).x; }, half = w / 2 / S(hh, 0.3);
    const to = e < B.at ? half - 1 : pos(clamp(k, 0, ids.length - 1)); cam += (clamp(to, min(half - 1, L.len / 2), max(L.len - half + 1, L.len / 2)) - cam) * min(1, dt * (e < B.at ? 7 : 5)); const V = { w, h: hh, cam }, age = (p) => (e - B.at - ids.indexOf(p.id) * B.e) / 420;
    paint(g, V, L, L.ms, { veil: { k: ease(e / 600), on, up: (p) => { const a = age(p); return on.has(p.id) ? (a < 1 ? sin(clamp(a, 0, 1) * PI) * 0.5 : done ? abs(sin(t / 190 + p.s * 9)) * 0.14 : 0) : 0; }, tag: (p, x, y, s) => { const r = s * 0.27 * (1 + 0.5 * max(0, 1 - age(p))); g.fillStyle = '#ffd23f'; g.strokeStyle = '#1c1430'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#1c1430'; g.font = `900 ${r * 1.25}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ids.indexOf(p.id) + 1, x, y + 1); } } }); E.draw(g, dt);
    if (k !== shown) { if (shown >= 0 && k > 0 || k === 1) { sound.tone(300 * 2 ** (min(24, [0, 2, 4, 7, 9][(k - 1) % 5] + 12 * floor((k - 1) / 5)) / 12), 0.16, 'triangle', 0.24); buzz(12); } shown = k; const sum = over.querySelector('.tn-sum b'); if (sum) { sum.textContent = k; sum.animate?.([{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 180 }); } const f = line.querySelector('.fill'); if (f) { f.style.left = line.X(0); f.style.width = `calc(${line.X(k)} - ${line.X(0)})`; } for (const p of line.pins || []) p.classList.toggle('past', p.k < k); }
    if (!done && e > B.done) finale(c.g);
  }

  function hud(t) {
    const g = c.g, left = g.until - t, s = secs(left); if (s !== count) { count = s; clock.textContent = s; if (phase === 'ride' && s <= 5 && s > 0) sound.tick(); clock.classList.toggle('hot', phase === 'ride' && s <= 5); }
    for (const e of map.querySelectorAll('u')) { const p = c.pl(e.dataset.p), a = at(e.dataset.p, t); e.style.left = clamp(a[0] / L.len, 0.01, 0.99) * 100 + '%'; e.style.display = p.on || e.dataset.p === c.you ? '' : 'none'; }
    if (play && phase === 'ride') { const w = WAIT - (t - max(g.puff[c.you] ?? -1e9, puffed)), k = w > 0 ? secs(w) : 0; if (puff.k !== k) { puff.k = k; puff.disabled = !!k; puff.lastChild.textContent = k ? `${k} 秒` : '變大擋路'; } }
    if (phase === 'lock') { const b = over.querySelector('.timer i'); if (b) b.style.transform = `scaleX(${clamp((g.until - t) / (g.until - g.t0), 0, 1)})`; if (L.many) { const k = ROLL - (g.t0 - t), i = t >= g.t0 ? g.pick : (floor(18 * ease(k / (ROLL * 0.92))) + g.pick) % 3, lit = k > ROLL * 0.86 ? g.pick : i; if (lit !== tl) { tl = lit; over.querySelectorAll('.tn-roll>div').forEach((e, j) => e.classList.toggle('on', j === lit)); if (t < g.t0) sound.tick(); } const z = t >= g.t0; if (z !== over.z) { over.z = z; over.classList.toggle('wait', !z); if (z) { sound.ok(); over.querySelector('p').textContent = `考這個：${who(L.q[g.pick])}有幾隻？`; paintN(); } } } }
    if (phase === 'card') { const w = over.querySelector('.tn-go .wait'); if (w) w.textContent = play ? '等其他人看完…' : `${secs(left)} 秒後開車`; }
  }
  /** 這一段裡發生的事：熄燈、進站、開門、緊急煞車 */
  function happen(q) {
    const hit = (x) => x != null && was < x && q >= x && q - x < 900; if (phase !== 'ride') return; const [s0, s1] = L.stop || [];
    if (hit(s0 - 3000)) { banner(`快到了：${L.via}站`, '等一下有人下車、有人上車'); sound.tone(660, 0.3, 'sine', 0.16); sound.tone(520, 0.4, 'sine', 0.16, 0.28); } if (hit(s0 + 250)) { sound.tone(880, 0.22, 'triangle', 0.16); sound.tone(698, 0.3, 'triangle', 0.16, 0.2); } if (hit(s1 - 1500)) { for (let i = 0; i < 4; i++) sound.tone(1180, 0.1, 'square', 0.05, i * 0.22); banner('車門要關了', '', 1300); } if (hit(s1)) sound.tone(200, 0.16, 'sine', 0.25, 0, 110);
    if (hit(L.dark?.[0])) { banner(leg === T.length - 1 && L.brake ? '又停電了！' : '燈壞了！', '只看得到自己旁邊', 2000); sound.tone(420, 0.5, 'sawtooth', 0.1, 0, 60); buzz([60, 40, 60]); } if (L.dark && hit(L.dark[1])) { sound.tone(300, 0.2, 'triangle', 0.15, 0, 900); }
    if (hit(L.brake)) { banner('緊急煞車！', '帽子飛起來了', 2000); K.shake(13); sound.noise(0.9, 0.35); sound.tone(1500, 0.9, 'sawtooth', 0.07, 0, 260); buzz([80, 40, 220]); if (me) me.vx += 11; } if (L.brake && hit(L.brake + 150 + TOSS)) for (let i = 0; i < 4; i++) sound.tone(300 + i * 90, 0.07, 'sine', 0.2, i * 0.05, 700);
    was = q;
  }
  const stop = loop(() => {
    const pt = performance.now(), dt = min(0.05, (pt - prev) / 1000); prev = pt; const g = c.g; if (!g?.seed || !L || !phase) return; const t = now(); if (me && ['ride', 'lock', 'card'].includes(phase)) { walk(dt, t); cam += (clamp(me.x + me.vx * 0.12, 3.2, L.len - 3.2) - cam) * min(1, dt * 9); } else if (!me && phase !== 'show') cam = L.len / 2 + sin(t / 5200) * (L.len / 2 - 5);
    happen(rt()); draw(t, dt); hud(t); if (!play) return; if (phase === 'ride') { tell(); const s = me.x.toFixed(2) + me.z.toFixed(2); if (pt - sentAt > (s !== sent ? 80 : 700)) { sentAt = pt; sent = s; c.fast([round(t), +me.x.toFixed(2), +me.z.toFixed(2), me.d]); } } else if (phase === 'lock') tell();
  });
  window.__tn = { get me() { return me; }, get L() { return L; }, get n() { return n; }, get g() { return c.g; }, get v() { return v; }, get cam() { return cam; }, rt, fits, big, now };
  if (!window.__live) window.__live = { get me() { return me; }, get g() { return c.g; }, tn: 1 };

  return {
    fast(f) { gh.push(f, c.you); },
    event(m, x) { c = x; if (m.k === 'puff') { (st[m.pid] ||= { st: {}, x: 0, go: 0 }).say = m.n; const mine = m.pid === c.you; if (L) { sound.tone(170, 0.34, 'sine', mine ? 0.3 : 0.16, 0, 620); const a = st[m.pid].at; if (a && !c.tv) E.dust(a[0], a[1], { s: a[2] * 0.9, n: 7 }); } } },
    update(x) {
      c = x; const g = c.g; if (!g?.seed) return; const turn = g.i !== leg || !L; if (turn) begin(g); box.classList.toggle('nojoy', phase !== 'ride');
      if (turn || g.phase !== phase) {
        phase = g.phase; box.dataset.p = phase; box.classList.toggle('nojoy', phase !== 'ride'); line.classList.toggle('on', phase === 'show'); line.classList.remove('ranked'); tl = -1; over.z = undefined; rows = ''; ban.classList.remove('on');
        if (phase === 'card') { card(g); sound.tone(784, 0.16, 'triangle', 0.16); sound.tone(1046, 0.3, 'triangle', 0.16, 0.16); } if (phase === 'ride') { over.className = 'tn-over'; over.replaceChildren(); gh.m.clear(); was = now() - g.t0 > 1500 ? rt() : 0; if (now() - g.t0 < 1500) { banner('開始數！', words(L.q[0]) + (L.many ? '，還有另外兩種' : ''), 1300); sound.go(); } } if (phase === 'lock') { lock(g); K.shake(6); sound.tone(392, 0.2, 'triangle', 0.2); sound.tone(523, 0.3, 'triangle', 0.2, 0.18); buzz(80); } if (phase === 'show') { cam = 4; show(g); }
      } else if (phase === 'card' && g.ok.includes(c.you) && over.querySelector('#tngo')) card(g);
      if (phase === 'lock') { const ok = g.ok.includes(c.you), b = over.querySelector('#tnok'); if (b && ok && !b.disabled) { b.disabled = true; b.textContent = '等其他人…'; over.classList.add('sure'); } const w = over.querySelector('.tn-who'), k = g.ok.join(); if (w && rows !== k + '!') { rows = k + '!'; w.replaceChildren(crowd(c, g.ps, (id) => [g.ok.includes(id), g.ok.includes(id) ? '填好了' : '還在想'])); } }
    },
    destroy() { stop(); cv.stop(); clearTimeout(ban.t); removeEventListener('keydown', kd); removeEventListener('keyup', ku); delete window.__tn; if (window.__live?.tn) delete window.__live; },
  };
}
