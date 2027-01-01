// 史萊姆趕下班的畫面：大樓剖面往上捲，加班怪從天花板壓下來。自己的史萊姆由這支手機算（stair-map.js 的 step），別人的用收到的位置補間。
import { h, slimeSVG, sound, buzz, loop, confetti, COLORS } from '../ui.js';
import { Ghosts, canvas, stick, lite, dpr } from '../live.js';
import { figure } from '../body.js';
import { effects, shadow, camera, mood, glow, alpha, INK } from '../fx.js';
import { ZONE, mapOf, LIVES, FULL } from '../engine/games/stair.js';
import { W, VH, TEETH, LIFE, WARN, R, FLOOR, DASH, camAt, speedAt, floorAt, segAt, step, bump, spawn, pack, platX, holeAt, rowFrom, coinAt, paperY, windAt, shove, size } from '../engine/games/stair-map.js';
import { platform, floorSlab, item, umbrella, monster, room, outside, pillar, prepare, street, desk, boss } from './stair-art.js';

const DASHI = '<svg viewBox="0 0 100 100"><path d="M6 34h30M2 52h28M8 70h26" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".75"/><path d="M44 22l36 28-36 28V60H34V40h10z" fill="#ffd23f" stroke="#4a3000" stroke-width="5" stroke-linejoin="round"/></svg>', DROPI = '<svg viewBox="0 0 100 100"><rect x="24" y="10" width="52" height="58" rx="5" fill="#fff" stroke="#3a4468" stroke-width="5" transform="rotate(-6 50 40)"/><path d="M35 26h28M34 38h30M35 50h20" stroke="#9aa6c8" stroke-width="5" stroke-linecap="round"/><path d="M50 72v20M38 82l12 12 12-12" stroke="#ff5a6e" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>', HEART = '<svg viewBox="0 0 100 90"><path d="M50 84C18 62 8 46 8 30 8 8 38 4 50 24 62 4 92 8 92 30c0 16-10 32-42 54z" fill="#ff5a7a" stroke="#fff" stroke-width="7"/></svg>';
const F = (n) => `900 ${n}px "Chiron GoRound TC",sans-serif`, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export default function stair(root, c0) {
  let c = c0, B = null, me = null, sp = 0, hb = 0, sb = 0, mapK = '', M = null, prev = performance.now(), sentAt = 0, aim = W / 2, lbrk = {}, got = new Set(), mine = new Set(), lastZ = -1, phase = '', bite = 0, dashQ = false, lifeK = '', listK = '', botK = '', ringK = '', stepAt = 0, mad = 0, look = [W / 2, 6], coins = {}, warnT = 0, warned = new Set();
  const gh = new Ghosts(110), fx = effects(140), cam = camera(), pops = [], sts = {}, sink = {}, lastAt = {}, keys = new Set(), brk = () => ({ ...lbrk, ...c.g.brk });
  const box = h('div.dw-box'), knob = h('div.knob', h('i')), fl = h('b.dw-fl'), zn = h('span.dw-zn'), hp = h('div.dw-hp', Array.from({ length: LIFE }, () => h('i'))), cash = h('b.dw-cash'), lives = h('span.dw-lf'), list = h('div.dw-list'), btn = h('button.dw-btn', { id: 'dash', 'aria-label': '衝' }), ban = h('div.dw-ban'), msg = h('div.dw-msg', { role: 'status' }), wait = h('div.dw-wait'), side = h('div.dw-side', fl, zn, hp, h('div.dw-row', cash, lives)), el = h('div.full.dw', box, side, list, ban, wait, msg, btn, knob); knob.style.display = 'none'; root.append(el);
  const cv = canvas(box), v = stick(el, knob), P = (id) => c.g.P?.[id], my = () => P(c.you), nm = (id) => (id === c.you ? '你' : c.pl(id).name), head = (id, face = 'happy') => h('span.av', { svg: slimeSVG(c.pl(id).c, { hat: c.pl(id).hat, face }) }), T0 = () => c.now() - c.g.T0;
  const press = () => { const p = my(); if (!p) return; if (p.st === 'out' && c.g.phase === 'last') { if (c.now() < (p.cd || 0)) return void sound.tone(180, 0.08, 'square', 0.08); c.act({ k: 'drop', x: +aim.toFixed(2) }); p.cd = c.now() + 2600; sound.tone(420, 0.12, 'square', 0.1, 0, 200); buzz(20); } else dashQ = true; };
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); press(); });
  const kd = (e) => { if (e.repeat) return; keys.add(e.key); if (e.key === ' ') press(); }, ku = (e) => keys.delete(e.key); addEventListener('keydown', kd); addEventListener('keyup', ku);
  const say = (kids, cls = '', ms = 2300) => { msg.className = 'dw-msg on ' + cls; msg.replaceChildren(...[kids].flat()); clearTimeout(say.t); say.t = setTimeout(() => { msg.className = 'dw-msg'; }, ms); };
  const pop = (x, y, text, col = '#fff', n = 1) => { if (pops.length > 14) pops.shift(); pops.push({ x, y, text, col, n, t: performance.now() }); };
  const spend = (x, y, n) => { for (let i = 0; i < Math.min(7, n + 1); i++) drops.push({ x, y: y - 0.5, vx: (Math.random() - 0.5) * 7, vy: -5 - Math.random() * 5, t: 0 }); }, drops = [];

  // ---------- 自己 ----------
  function sim(t, now, dt) {
    const p = my(), g = c.g; if (!p || g.phase === 'end') { me = null; return; } const kx = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0), ix = kx || v.x;
    if (p.st === 'out') { me = null; aim = clamp(aim + (Math.abs(ix) > 0.16 ? ix : 0) * 9 * dt, 0.7, W - 0.7); if (g.phase === 'last' && now - sentAt > 80) { sentAt = now; c.fast([Math.round(now), +aim.toFixed(2), +(camAt(M.P, t) + 1).toFixed(2), 1, 9, 0, 0]); } return; }
    if (p.st !== 'ok') { me = null; return; }
    if (sp !== p.sp || !me) { const again = sp === p.sp; sp = p.sp; hb = p.hb?.[0] || 0; sb = p.sb?.[0] || 0; me = p.sp === 1 && t < 800 && !again ? spawn(p.x, FLOOR, t) : spawn(p.x, camAt(M.P, t) + TEETH + 1, t, { umb: t + 2400 }); if (p.sp > 1) { sound.tone(500, 0.3, 'sine', 0.15, 0, 900); } }
    if (p.hb && p.hb[0] !== hb) { hb = p.hb[0]; if (shove(me, p.hb[2], t, p.hb[3] ? 1.2 : 1)) { me.by = { id: p.hb[1], t }; buzz(60); } } if (p.sb && p.sb[0] !== sb) { sb = p.sb[0]; me.sq = t + 450; me.by = { id: p.sb[1], t }; buzz(40); }
    const others = []; for (const id of g.ps) if (id !== c.you && P(id).st === 'ok' && gh.last(id) > now - 900) { const o = gh.at(id, now); if (o) others.push({ id, x: o[0], y: o[1], dash: o[3] === 3, z: o[5] & 2 ? 1.65 : 1 }); }
    const E = { M, brk: brk(), drops: g.drops }, n = Math.max(1, Math.ceil(dt / 0.0168)), d = dt / n; me.ev.length = 0;
    for (let i = 0; i < n; i++) { const q = t - (n - 1 - i) * d * 1000, vy = me.vy; step(me, { x: ix, dash: dashQ && !i }, E, q, d); for (const o of bump(me, others, q, d)) { if (o[0] === 'hit') { c.act({ k: 'hit', pid: o[1], d: o[2], big: o[3] }); sound.tone(160, 0.14, 'square', 0.2, 0, 70); buzz(25); } else { c.act({ k: 'stomp', pid: o[1] }); sound.tone(300, 0.14, 'sine', 0.25, 0, 800); } } me.was = vy; }
    dashQ = false; const X = me.x * B.T, Y = me.y * B.T, S = B.T * 0.5;
    for (const e of me.ev) ({
      land: () => { if (e[2] > 5) { fx.dust(X, Y, { s: S * 0.9, n: 3, c: '#e9e4f5' }); sound.tone(190, 0.05, 'sine', 0.1, 0, 120); } me.land = now; }, heal: () => { pop(me.x, me.y - 1.1, '+1', '#8dffb0'); sound.tone(700 + me.life * 30, 0.06, 'sine', 0.06); },
      spring: () => { sink[e[1]] = now; sound.tone(260, 0.2, 'sine', 0.22, 0, 900); fx.ring(X, Y, { s: S, c: '#ffc1d8', flat: 0.4 }); }, spike: () => { pop(me.x, me.y - 1.1, '-4', '#ff7a8a', 1.3); fx.star(X, Y - S, { s: S, n: 5, c: ['#ff5a6e', '#fff'] }); sound.bad(); buzz([50, 30, 50]); cam.shake(5); }, crush: () => { sound.tone(120, 0.1, 'square', 0.16); fx.spark(X, Y, { s: S * 1.3, n: 6 }); },
      bite: () => { bite = now; pop(me.x, me.y - 0.6, '-4', '#ff7a8a', 1.3); fx.star(X, Y - S * 1.6, { s: S, n: 5, c: ['#ff5a6e', '#fff'] }); sound.tone(110, 0.25, 'sawtooth', 0.22, 0, 60); buzz([70, 30, 70]); cam.shake(8); }, dash: () => { fx.dust(X, Y - S * 0.4, { s: S, n: 5, c: '#ffffff', dir: me.dd > 0 ? Math.PI : 0, wide: 0.9 }); sound.tone(240, 0.16, 'triangle', 0.2, 0, 620); }, wall: () => { cam.shake(5); sound.tone(90, 0.1, 'square', 0.18); fx.spark(X, Y - S, { s: S, n: 6 }); },
      box: () => { lbrk[e[1]] = E.brk[e[1]]; c.act({ k: 'box', i: e[1], t: Math.round(t) }); sound.tone(320, 0.08, 'square', 0.06, 0, 200); }, paper: () => { if (e[1].id) c.act({ k: 'paper', id: e[1].id }); pop(me.x, me.y - 1.1, '-2', '#ff7a8a', 1.2); fx.bits(X, Y - S, { s: S * 1.2, n: 9, c: ['#ffffff', '#cfd7ea'] }); sound.noise(0.18, 0.3); buzz(70); cam.shake(6); },
      dead: () => die('life', t), fell: () => die('fall', t),
    })[e[0]]?.();
    if (!me) return; const z = size(me, t); for (const k of near(me.y - 0.9, me.y + 1.7)) if (!got.has(k.i)) { const [x, y] = coinAt(M, k, t); if (Math.abs(x - me.x) < 0.42 + R * z && Math.abs(y - (me.y - 0.4 * z)) < 0.45 + 0.4 * z) take(k, x, y, t); }
    if (now - sentAt > 66) { sentAt = now; c.fast([Math.round(now), ...pack(me, t)]); }
  }
  const die = (why, t) => { if (!me) return; const by = me.by && t - me.by.t < 2600 ? me.by.id : null; c.act({ k: 'out', sp, why, by }); lastAt[c.you] = [me.x, me.y]; me.ev.length = 0; me = null; const p = my(); if (p?.st === 'ok') p.st = 'down'; sound.tone(400, 0.6, 'sawtooth', 0.14, 0, 60); buzz([90, 40, 120]); };
  const near = function* (a, b) { for (let i = rowFrom(M, a); i < M.rows.length && M.rows[i].y < b; i++) for (const p of M.rows[i].p) yield* coins[p.i] || []; if (c.g.rain) { const t = T0(); if (t > M.rain[0]) for (const k of coins.rain) if (t > k.t0 && t < k.t0 + 3400) yield k; } };
  const SAY = { bento: ['補血 +5', '#8dffb0'], umb: ['慢慢飄', '#9fdcff'], boba: ['變大！', '#ffd98a'] };
  function take(k, x, y, t) { got.add(k.i); mine.add(k.i); c.act({ k: 'take', i: k.i }); fx.star(x * B.T, y * B.T, { s: B.T * 0.35, n: k.v > 1 ? 7 : 3 }); if (k.v) { pop(x, y - 0.3, `+${k.v} 萬`, '#ffe27a', k.v > 1 ? 1.25 : 1); sound.tone(900, 0.07, 'square', 0.06); sound.tone(1350, 0.12, 'square', 0.06, 0.06); } else { const [s, col] = SAY[k.k]; pop(x, y - 0.5, s, col, 1.4); sound.ok(); if (k.k === 'bento') me.life = Math.min(LIFE, me.life + 5); if (k.k === 'umb') me.umb = t + 7000; if (k.k === 'boba') me.big = t + 7000; } }

  // ---------- 畫 ----------
  function paint(t, now, dt) {
    const g = cv.g, G = c.g, w = cv.w, hh = cv.h, T = B.T, camY = camAt(M.P, t), sg = M.P[segAt(M.P, t)], z = sg.z, ct = cam.clock(now), FW = W * T, FH = B.h, ox = B.ox; g.setTransform(dpr(), 0, 0, dpr(), 0, 0);
    // 大樓外面：左右兩條夜景，地下變成土
    const prog = z === 4 ? 1 : clamp((camY + (sg.y1 - sg.y0) * 0) / (M.P.find((s) => s.last)?.y0 || 1), 0, 1), pw = Math.max(5, T * 0.34); outside(g, 0, ox - pw, hh, prog, z === 4, camY * T * 0.8, 2); outside(g, ox + FW + pw, w, hh, prog, z === 4, camY * T * 0.8, 9);
    pillar(g, ox - pw, pw, hh, camY, T, z); pillar(g, ox + FW, pw, hh, camY, T, z);
    g.save(); g.beginPath(); g.rect(ox, 0, FW, hh); g.clip(); cam.begin(g, w, hh, now); g.translate(ox, B.oy);
    room(g, z, camY * 0.5, T, FH + 2); g.save(); g.translate(0, -camY * T); const br = brk(), r0 = rowFrom(M, camY - 0.8); let slab = -99;
    for (let i = r0; i < M.rows.length && M.rows[i].y < camY + FH / T + 1.2; i++) for (const p of M.rows[i].p) { // 樓梯
      if (p.k === 'L') { slab = p.y; const s = M.P[segAt(M.P, t)], nx = p.open != null ? M.P.find((q) => q.t0 === p.open) : null; floorSlab(g, p, p.y, T, holeAt(p, t), nx ? `${p.open ? '下一站 ' : ''}${ZONE[nx.z].n}` : ZONE[s.z].n); continue; }
      const x = platX(p, t), b = br[p.i]; if (b != null && t >= b) { if (t < b + 400 && !p.gone) { p.gone = 1; fx.bits((x + p.w / 2) * T, (p.y + 0.4) * T, { s: T * 0.9, n: 12, c: ['#cf9458', '#eebd83', '#a66c38'] }); if (me && Math.abs(me.x - x - p.w / 2) < 4) sound.noise(0.12, 0.16); } continue; }
      const sk = sink[p.i] ? Math.max(0, 1 - (now - sink[p.i]) / 260) : 0; platform(g, p, x, p.y, T, now, { sink: sk, left: b != null ? clamp((b - t) / 480, 0, 1) : null, up: Math.min(3.4, p.y - slab - 0.9) });
    }
    for (const k of near(camY + 0.4, camY + FH / T + 1.5)) if (!got.has(k.i)) { const [x, y] = coinAt(M, k, t); if (y > camY - 0.5) item(g, k.k, x, y, T, now, k.t0 != null ? { rot: Math.sin(now / 300 + k.i) * 0.5, bob: 0 } : {}); }
    for (let i = drops.length; i--;) { const d = drops[i]; d.t += dt; d.vy += 20 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.t > 1.1) { drops.splice(i, 1); continue; } g.globalAlpha = Math.min(1, (1.1 - d.t) * 3); item(g, 'c', d.x, d.y, T, now + i * 90, { bob: 0 }); } g.globalAlpha = 1;
    // 大家
    let close = null; const names = []; for (const id of [...G.ps].sort((a, b) => (a === c.you) - (b === c.you))) {
      const p = P(id), pl = c.pl(id); if (p.st !== 'ok') continue; const mineQ = id === c.you; let o; if (mineQ) { if (!me) continue; o = [me.x, me.y, ...pack(me, t).slice(2)]; } else { if (gh.last(id) < now - 2500) { if (G.phase === 'ready') o = [p.x, FLOOR, 1, 0, LIFE, 0]; else continue; } else o = gh.at(id, now); } if (!o) continue;
      const [x, y, face, act, life, fl2] = o, big = fl2 & 2 ? 1.65 : 1, S = T * 1.36 * big, st = (sts[id] ??= { st: {}, x, y, vy: 0, big: 1 }), vy = dt ? (y - st.y) / dt : 0; st.vy += (clamp(vy, -12, 12) - st.vy) * 0.35; const vx = dt ? (x - st.x) / dt : 0; st.vx = (st.vx || 0) + (clamp(vx, -15, 15) - (st.vx || 0)) * 0.3; st.x = x; st.y = y; lastAt[id] = [x, y]; if (act !== 2 && st.air) { st.air = 0; st.hit = now; } if (act === 2) st.air = 1; st.big += (big - st.big) * 0.2;
      const gap = y - 0.9 * big - camY - TEETH; if (!close || gap < close[0]) close = [gap, x, y]; let sx = 1, sy = 1, rot = 0; const land = Math.max(0, 1 - (now - (st.hit || 0)) / 170); if (act === 2) { const k = clamp(Math.abs(st.vy) / 11, 0, 1); sy = 1 + k * 0.17; sx = 1 - k * 0.12; rot = clamp(st.vx * 0.02, -0.25, 0.25); } else if (land) { sy = 1 - land * 0.25; sx = 1 + land * 0.22; } if (act === 3) { sx = 1.22; sy = 0.84; } if (act === 4) rot = now / 90 * (face || 1) % 6.28; if (act === 5) { sy = 0.42; sx = 1.42; }
      const X = x * T, Y = y * T; g.save(); g.globalAlpha = fl2 & 4 && Math.floor(now / 90) % 2 ? 0.5 : 1; if (act !== 2) shadow(g, X, Y, T * 0.46 * big, T * 0.1 * big); if (mineQ) { g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, T * 0.07); g.beginPath(); g.ellipse(X, Y - T * 0.02, T * 0.58 * big, T * 0.15 * big, 0, 0, 7); g.stroke(); }
      g.translate(X, Y); if (rot) { g.translate(0, -S * 0.34); g.rotate(rot); g.translate(0, S * 0.34); } g.scale(sx * (st.big / big), sy * (st.big / big)); figure(g, pl, { x: 0, y: 0, s: S, t: ct + pl.c * 90, act: act === 1 ? 'walk' : act === 5 || act === 4 ? 'stuck' : 'idle', k: 0.4, dir: act === 1 || act === 3 || Math.abs(st.vx) > 2 ? (face < 0 ? 'l' : 'r') : 'd', st: st.st, bare: 1, face: act === 5 ? 'dead' : act === 4 || gap < 0.7 ? 'panic' : life <= 4 ? 'worry' : big > 1 ? 'sly' : act === 2 && st.vy > 6 ? 'panic' : 'happy' }); g.restore();
      if (fl2 & 1) umbrella(g, x, y - 0.72 * big, T * big, COLORS[pl.c] === '#2f8bff' ? '#ffd23f' : '#2f8bff', now); if (act === 3 && Math.random() < 0.5) fx.dust(X - face * T * 0.4, Y - T * 0.3, { s: T * 0.4, n: 1, c: '#fff' });
      if (act !== 3 && life <= 4 && Math.random() < dt * 3) fx.drip(X, Y - T * 0.9 * big, { s: T * 0.5, n: 1 }); names.push([id, x, y - (fl2 & 1 ? 1.95 : 1.22) * big, life, mineQ, p, pl]);
    }
    fx.draw(g, dt); g.restore();
    // 風、公文的提示線
    const wd = windAt(M, t), soon = M.winds.find((q) => t > q.t - 1100 && t < q.t); if (wd || soon) { const d = wd || soon.d, k = soon && !wd ? 0.25 : Math.abs(wd); g.strokeStyle = '#e8fbff'; g.lineCap = 'round'; for (let i = 0; i < (lite() ? 9 : 18); i++) { const q = ((now / (700 + (i % 5) * 130) + i * 0.377) % 1), x = (d > 0 ? q : 1 - q) * (W + 4) - 2, y = ((i * 0.618) % 1) * (VH - 1.6) + 1.5; g.globalAlpha = 0.5 * k * Math.sin(q * Math.PI); g.lineWidth = T * (0.05 + (i % 3) * 0.025); g.beginPath(); g.moveTo((x - d * 1.5) * T, y * T); g.quadraticCurveTo((x - d * 0.6) * T, (y - 0.14) * T, x * T, y * T); g.stroke(); } g.globalAlpha = 1; }
    for (const l of [M.papers, G.drops]) for (const d of l) { if (t < d.t || t > d.t + WARN + 1200) continue; const y = paperY(M, d, t); if (y == null) { const k = (t - d.t) / WARN; g.fillStyle = alpha('#ff3b5c', 0.16 + 0.14 * Math.sin(now / 45)); g.fillRect((d.x - 0.55) * T, TEETH * T, 1.1 * T, (VH - TEETH) * T); g.globalAlpha = 1; item(g, 'paper', d.x, TEETH - 0.2 + k * 0.5, T, now, { rot: Math.sin(now / 50) * 0.16, bob: 0 }); cap(g, '!', d.x * T, (TEETH + 1.9) * T, T * 0.9, '#fff', '#d8203c'); if (!warned.has(d)) { warned.add(d); if (now - warnT > 400) { warnT = now; sound.tone(1100, 0.07, 'square', 0.05); } } } else item(g, 'paper', d.x, y - camY, T, now, { rot: now / 130, bob: 0 }); }
    // 停電：只看得到史萊姆身邊
    if (G.dark && now > G.dark[0] && now < G.dark[1]) night(g, t, now, camY, names, Math.min(1, (now - G.dark[0]) / 500, (G.dark[1] - now) / 500), FW, FH);
    const dk = G.dark && now > G.dark[0] && now < G.dark[1]; const want = close ? clamp(1 - close[0] / 2.6, 0, 1) : 0; mad += (want - mad) * 0.12; const lx = close ? close[1] : W / 2, ly = close ? close[2] - camY : 7; look[0] += (lx - look[0]) * 0.12; look[1] += (ly - look[1]) * 0.12; monster(g, TEETH, T, now, { look, mad, bite: Math.max(0, 1 - (now - bite) / 260), dark: dk });
    if (G.phase === 'last' || G.phase === 'end') for (const id of G.ps) if (P(id).st === 'out') { const pl = c.pl(id), o = id === c.you ? [aim] : gh.at(id, now), x = o && (id === c.you || gh.last(id) > now - 3000) ? clamp(o[0], 0.6, W - 0.6) : 1.5 + (G.ps.indexOf(id) * 2.3) % 13, ready = now > (P(id).cd || 0), S = T * 0.95; figure(g, pl, { x: x * T, y: (TEETH - 0.42) * T, s: S, t: now + pl.c * 90, act: 'idle', dir: 'd', bare: 1, face: 'sly', st: (sts['o' + id] ??= {}) }); if (ready) item(g, 'paper', x, TEETH - 0.05, T * 0.62, now, { bob: 0 }); if (id === c.you && G.phase === 'last') { g.strokeStyle = alpha('#ffffff', 0.55); g.lineWidth = 2; g.setLineDash([T * 0.2, T * 0.2]); g.beginPath(); g.moveTo(x * T, (TEETH + 0.3) * T); g.lineTo(x * T, VH * T); g.stroke(); g.setLineDash([]); } }
    g.translate(0, -camY * T); for (const [id, x, y, life, mineQ, p, pl] of names) tag(g, T, x, Math.max(y, camY + 1.75), life, mineQ, p, pl, id, now);
    for (let i = pops.length; i--;) { const p = pops[i], k = (performance.now() - p.t) / 900; if (k >= 1) { pops.splice(i, 1); continue; } g.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1; cap(g, p.text, p.x * T, (p.y - k * 0.9) * T, Math.max(13, T * 0.44) * p.n * (k < 0.12 ? 0.6 + k * 3.3 : 1), p.col, INK); } g.globalAlpha = 1;
    cam.end(g); mood(g, w, hh, { a: 0.1, dark: 0.22 }); g.restore();
    if (me && me.life <= 4 && !lite()) { g.globalAlpha = 0.25 + 0.2 * Math.sin(now / 140); const q = g.createLinearGradient(0, hh, 0, hh * 0.8); q.addColorStop(0, '#ff2f52'); q.addColorStop(1, 'rgba(255,47,82,0)'); g.fillStyle = q; g.fillRect(ox, hh * 0.8, FW, hh * 0.2); g.globalAlpha = 1; }
  }
  /** 結束：贏的人走出大門，其他人還在樓上加班 */
  function finale(now, dt) {
    const g = cv.g, w = cv.w, hh = cv.h, G = c.g, q = clamp((now - G.t1 - 700) / 500, 0, 1); g.setTransform(dpr(), 0, 0, dpr(), 0, 0); if (q < 0.5) { g.fillStyle = alpha(INK, q * 2); g.fillRect(0, 0, w, hh); return; } const o = street(g, w, hh, now), T = now - G.t1 - 950, win = G.win.slice(0, 4), lose = G.ps.filter((id) => !G.win.includes(id)).slice(0, 10), S = (id) => (sts['e' + id] ??= {});
    g.save(); g.beginPath(); g.rect(o.wx, o.wy, o.ww, o.wh); g.clip(); boss(g, o.wx + o.ww * (0.5 + 0.34 * Math.sin(now / 1900 - 1.57)), o.wy + o.wh * 0.36, o.wh * 0.62, now); const rows = lose.length > 5 ? 2 : 1, per = Math.ceil(lose.length / rows) || 1, s = Math.min(o.wh * (rows > 1 ? 0.44 : 0.62), (o.ww / per) * 0.74); for (let r = 0; r < rows; r++) { const a = lose.slice(r * per, (r + 1) * per); a.forEach((id, i) => { const x = o.wx + (o.ww * (i + 0.5)) / a.length, y = o.wy + o.wh * (rows > 1 ? 0.58 + r * 0.42 : 0.98); figure(g, c.pl(id), { x, y: y - s * 0.16, s, t: now + i * 300, act: 'idle', dir: 'd', bare: 1, face: (i + Math.floor(now / 1500)) % 3 ? 'worry' : 'sad', st: S(id) }); desk(g, x, y, s * 0.92); }); } g.restore();
    win.forEach((id, i) => { const k = clamp(T / 1300 - i * 0.15, 0, 1), e = 1 - (1 - k) ** 2, S0 = hh * (win.length > 2 ? 0.27 : 0.36), x = o.bw * 0.74 + (w * (0.66 + (i - (win.length - 1) / 2) * 0.13) - o.bw * 0.74) * e, y = o.G - hh * 0.05 * (1 - e); shadow(g, x, y, S0 * 0.4, S0 * 0.08); figure(g, c.pl(id), { x, y, s: S0 * (0.7 + 0.3 * e), t: now + i * 170, act: k < 1 ? 'walk' : 'win', dir: k < 1 ? 'r' : 'd', face: 'joy', st: S(id) }); }); fx.draw(g, dt); mood(g, w, hh, { a: 0.1, dark: 0.2 }); if (q < 1) { g.fillStyle = alpha(INK, 2 - q * 2); g.fillRect(0, 0, w, hh); }
  }
  const cap = (g, s, x, y, n, col, ln) => { g.font = F(n); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = Math.max(3, n * 0.26); g.strokeStyle = ln; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); };
  /** 頭上的名字和體力條 */
  function tag(g, T, x, y, life, mineQ, p, pl) {
    const w = T * 1.1, X = clamp(x * T, w / 2, W * T - w / 2), Y = y * T, n = Math.max(10.5, T * 0.32), hgt = Math.max(4, T * 0.13); g.fillStyle = INK; g.fillRect(X - w / 2 - 1.5, Y - 1.5, w + 3, hgt + 3); g.fillStyle = life > 7 ? '#5be584' : life > 4 ? '#ffd23f' : '#ff4a66'; g.fillRect(X - w / 2, Y, (w * life) / LIFE, hgt); cap(g, mineQ ? '你' : pl.name, X, Y - 4, n, mineQ ? '#ffe27a' : '#fff', INK);
    if (c.g.phase === 'last') for (let i = 0; i < (p.lf || 0); i++) { g.fillStyle = '#ff5a7a'; g.beginPath(); g.arc(X + w / 2 + T * (0.2 + i * 0.26), Y + hgt / 2, T * 0.1, 0, 7); g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#fff'; g.stroke(); }
  }
  let shade = null; // 停電的黑幕用小張畫布畫，再放大
  function night(g, t, now, camY, who, k, FW, FH) {
    shade ??= document.createElement('canvas'); const q = 10, w = W * q, hh = Math.ceil((FH / B.T) * q); if (shade.width !== w || shade.height !== hh) { shade.width = w; shade.height = hh; } const s = shade.getContext('2d'); s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, w, hh); s.fillStyle = `rgba(7,4,24,${0.955 * k * (Math.floor(now / 70) % 41 === 0 ? 0.55 : 1)})`; s.fillRect(0, 0, w, hh); s.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a = 1) => { const m = s.createRadialGradient(x * q, y * q, 0, x * q, y * q, r * q); m.addColorStop(0, `rgba(0,0,0,${a})`); m.addColorStop(0.55, `rgba(0,0,0,${a * 0.85})`); m.addColorStop(1, 'rgba(0,0,0,0)'); s.fillStyle = m; s.fillRect((x - r) * q, (y - r) * q, r * 2 * q, r * 2 * q); }; const all = !c.in || my()?.st !== 'ok'; for (const o of who) hole(o[1], o[2] - camY + 0.9, all ? 2.5 : o[4] ? 3.5 : 1.3, 1); g.imageSmoothingEnabled = true; g.drawImage(shade, 0, 0, FW, FH);
  }

  // ---------- 字和按鈕 ----------
  function panel(t, now) {
    const g = c.g, p = my(), f = floorAt(M.P, t); if (fl.textContent !== f) fl.textContent = f; const z = ZONE[g.z].n; if (zn.textContent !== z) zn.textContent = z;
    const life = me?.life ?? 0, lk = life + '/' + p?.m + '/' + p?.lf + g.phase; if (p && lk !== lifeK) { lifeK = lk; hp.dataset.c = life > 7 ? 'g' : life > 4 ? 'y' : 'r'; [...hp.children].forEach((e, i) => e.classList.toggle('on', i < life)); cash.textContent = `${p.m} 萬`; lives.innerHTML = g.phase === 'last' ? HEART.repeat(p.lf || 0) : ''; }
    const fits = c.tv ? 12 : Math.max(4, Math.floor((cv.h - 72 - Math.min(104, cv.h * 0.27)) / (clamp(cv.h * 0.063, 19, 25) + 2))), k = g.ps.map((id) => `${id}${P(id).m}${P(id).st}${P(id).lf}`).join() + g.phase + (g.phase !== 'end' ? Math.ceil(now / 250) * +g.ps.some((id) => P(id).st === 'down') : 0); if (k !== listK) { listK = k; const all = g.ps.filter((id) => c.s.players.some((q) => q.id === id)).sort((a, b) => P(b).m - P(a).m), show = all.slice(0, fits); if (all.includes(c.you) && !show.includes(c.you)) show[fits - 1] = c.you; list.replaceChildren(...show.map((id) => { const q = P(id), sec = Math.max(1, Math.ceil((q.rt - now) / 1000)); return h('div.dw-p' + (id === c.you ? '.me' : '') + (q.st !== 'ok' ? '.no' : ''), head(id, q.st === 'ok' ? 'happy' : 'dead'), c.tv && h('b', c.pl(id).name), h('span.num', q.st === 'down' && q.rt - now < 9000 ? `${sec} 秒` : q.st === 'out' && g.phase === 'last' ? '出局' : `${q.m} 萬`)); })); }
    const out = p?.st === 'out', show = p && g.phase !== 'end' && g.phase !== 'ready' && (p.st === 'ok' || (out && g.phase === 'last')), bk = `${out}${show}${!p}`; if (bk !== botK) { botK = bk; btn.style.display = show ? '' : 'none'; btn.innerHTML = (out ? DROPI : DASHI) + `<b>${out ? '丟' : '衝'}</b>`; btn.classList.toggle('paper', !!out); el.classList.toggle('watch', !p); el.classList.toggle('nojoy', !(p && g.phase !== 'end' && (p.st !== 'out' || g.phase === 'last'))); }
    const left = out ? (p.cd || 0) - now : me ? me.cd - t : 0, len = out ? 2600 + 500 * g.rank.length : DASH; const kk = left > 0 ? Math.min(0.99, clamp(1 - left / len, 0, 1)).toFixed(2) : '1'; if (kk !== ringK) { ringK = kk; btn.style.setProperty('--k', kk); btn.classList.toggle('no', left > 0); }
    const w = p?.st === 'down' && g.phase !== 'end' ? `被抓回去加班\n${Math.max(1, Math.ceil((p.rt - now) / 1000))} 秒後回來` : ''; if (wait.dataset.t !== w) { wait.dataset.t = w; const [a, b] = w.split('\n'); wait.replaceChildren(...(w ? [head(c.you, 'dead'), h('b', a), h('span', b)] : [])); }
  }
  const card = (cls, ...kids) => { ban.className = 'dw-ban on ' + cls; ban.replaceChildren(...kids.filter(Boolean)); }, hide = () => { ban.className = 'dw-ban'; };
  function scenes() {
    const g = c.g, k = g.phase + g.i; if (k === phase) return; const old = phase; phase = k; el.classList.remove('fin'); clearTimeout(scenes.t);
    if (g.phase === 'ready') card('', h('small', '跨年夜，電梯壞了'), h('h2', `${ZONE[0].fl[0]} 樓 ${ZONE[0].n}`), h('p', ZONE[0].d));
    else if (g.phase === 'run') { if (old) sound.go(); scenes.t = setTimeout(hide, old.startsWith('ready') ? 300 : 900); }
    else if (g.phase === 'rest') { const nx = ZONE[M.P[g.i + 1].z], full = (g.full || []).filter((id) => c.s.players.some((q) => q.id === id)); sound.ok(); if (full.includes(c.you)) { sound.win(); if (me) pop(me.x, me.y - 1.3, `全勤獎 +${FULL} 萬`, '#ffe27a', 1.3); } if (me) { me.life = Math.min(LIFE, me.life + 4); } card('', h('small', full.length ? h('span.dw-full', `都沒掉下去，全勤獎 +${FULL} 萬`, full.map((id) => head(id, 'joy'))) : '喘口氣，體力補 4 格'), h('h2', nx.last ? '最後決戰：' + nx.n : '下一站：' + nx.n), h('p', nx.last ? `每個人只有 ${LIVES} 條命，用完就出局` : nx.d)); prepare(M.P[g.i + 1].z, B.T); }
    else if (g.phase === 'last') { sound.alarm(); card('red', h('h2', '最後決戰！'), h('p', '撐到最後的人準時下班')); scenes.t = setTimeout(hide, 1800); }
    else if (g.phase === 'end') {
      sound.win(); hide(); msg.className = 'dw-msg'; const seen = g.ps.filter((id) => c.s.players.some((q) => q.id === id)), best = Math.max(...seen.map((id) => P(id).m)), top = seen.filter((id) => P(id).m === best).slice(0, 2);
      scenes.t = setTimeout(() => { fx.clear?.(); el.classList.add('fin'); if (g.win.includes(c.you) || c.tv) confetti(90); card('end', h('h2', seen.length > 1 ? `${g.win.slice(0, 3).map(nm).join('、')}準時下班！` : `你撐到 ${floorAt(M.P, g.t1 - g.T0)}！`), h('div.dw-bon', seen.filter((id) => g.bon[id]).sort((a, b) => g.bon[b] - g.bon[a]).slice(0, 3).map((id) => h('span', head(id, g.win.includes(id) ? 'joy' : 'worry'), `+${g.bon[id]} 萬`))), seen.length > 1 && h('p.dw-top', '年終最多 ', top.map((id) => head(id, 'joy')), `${top.map(nm).join('、')} ${best} 萬`)); }, Math.max(0, g.t1 + 950 - c.now()));
    }
  }
  function fit() { const w = cv.w, hh = cv.h, T = Math.max(8, Math.min(hh / VH, (w - (c.tv ? 232 : 172)) / W)); B = { T, ox: Math.round((w - W * T) / 2), oy: Math.max(0, Math.round((hh - VH * T) * 0.4)), h: hh }; el.style.setProperty('--fx', B.ox + 'px'); if (M) prepare(M.P[segAt(M.P, T0())].z, T); }
  fit(); let fw = cv.w, fh = cv.h;
  function load() { const k = [c.g.seed, c.g.n0, c.g.opt.len, c.g.opt.lv].join(); if (k === mapK) return; mapK = k; M = mapOf(c.g); coins = { rain: [] }; for (const q of M.coins) (q.p != null ? (coins[q.p] ??= []) : coins.rain).push(q); prepare(M.P[segAt(M.P, T0())].z, B.T); }
  load();
  const stop = loop(() => {
    const n = performance.now(), dt = Math.min(0.2, (n - prev) / 1000); prev = n; if (!c.g?.P) return; if (cv.w !== fw || cv.h !== fh) { fw = cv.w; fh = cv.h; fit(); } if (!cv.w) return; const now = c.now(), t = now - c.g.T0; if (c.in) sim(t, now, dt); if (c.g.phase !== 'end' || now < c.g.t1 + 700) paint(t, now, dt); if (c.g.phase === 'end' && now > c.g.t1 + 700) finale(now, dt); panel(t, now);
  });
  window.__live = { cam: () => camAt(M.P, T0()), get me() { return me; }, get g() { return c.g; }, v, press, get B() { return B; }, get M() { return M; }, get aim() { return aim; }, now: () => c.now(), got, brk, spots: () => Object.fromEntries(c.g.ps.map((id) => [id, gh.at(id, c.now())])) };
  return {
    update(x) {
      c = x; if (!c.g?.P) return; load(); const g = c.g; if (g.i !== lastZ) { lastZ = g.i; lbrk = {}; got.clear(); mine.clear(); warned.clear(); } for (const i of g.got) got.add(i); scenes();
    },
    event(m) {
      const at = lastAt[m.pid], T = B.T, S = T * 0.5, big = (s, cls) => say(s, cls, 2600);
      if (m.k === 'got' && m.pid !== c.you) { const k = M.coins[m.i]; got.add(m.i); if (k) { const [x, y] = coinAt(M, k, T0()); fx.star(x * T, y * T, { s: S * 0.6, n: 2 }); } }
      if (m.k === 'hit' && at) { fx.star(at[0] * T, at[1] * T - S, { s: S * 1.1, n: 6 }); fx.ring(at[0] * T, at[1] * T - S, { s: S * 1.2, c: '#fff' }); if (m.pid === c.you) { sound.tone(140, 0.2, 'square', 0.22, 0, 60); cam.shake(7); } else if (m.by !== c.you) sound.tone(150, 0.08, 'square', 0.06, 0, 80); }
      if (m.k === 'stomp' && at) { fx.ring(at[0] * T, at[1] * T - S, { s: S, c: '#ffe27a', flat: 0.5 }); if (m.by === c.you && m.m) pop(at[0], at[1] - 1.2, `踩頭 +${m.m} 萬`, '#ffe27a', 1.1); if (m.pid === c.you) pop(at[0], at[1] - 1, m.m ? `-${m.m} 萬` : '好痛', '#ff9aa8'); }
      if (m.k === 'paper' && m.by === c.you) { say(['打中', head(m.pid, 'dead'), nm(m.pid), '，+1 萬'], 'good'); sound.ok(); }
      if (m.k === 'out') {
        if (at) { spend(at[0], Math.min(at[1], camAt(M.P, T0()) + VH - 1), m.m); if (m.why === 'life') bite = c.now(); } const last = m.left != null; if (m.by === c.you) { sound.ok(); buzz(40); }
        if (last && m.lf === 0) { if (m.left < 2) return; cam.shake(8); sound.boom(); big([head(m.pid, 'dead'), `${nm(m.pid)}出局！剩 ${m.left} 個人`], 'red mid'); } else if (m.by) { big([head(m.by, 'sly'), `${nm(m.by)}把`, head(m.pid, 'dead'), `${nm(m.pid)}推下去`], m.by === c.you ? 'good' : ''); if (m.by === c.you && me && m.m) pop(me.x, me.y - 1.3, `搶到 ${m.m} 萬`, '#ffe27a', 1.3); } else if (m.pid !== c.you) say([head(m.pid, 'dead'), `${nm(m.pid)}被抓回去加班`]);
        if (last && m.lf === 0 && m.pid === c.you) setTimeout(() => say('左右瞄準，按「丟」用公文砸還在跑的人', 'good mid', 5000), 1500);
      }
      if (m.k === 'rain') { big('週年慶！紅包從天上掉下來了', 'good mid'); sound.win(); } if (m.k === 'dark') { big('停電了！小心腳下', 'red mid'); sound.tone(300, 0.7, 'sawtooth', 0.14, 0, 40); }
    },
    fast(f) { gh.push(f, c.you); },
    destroy() { stop(); cv.stop(); clearTimeout(say.t); clearTimeout(scenes.t); removeEventListener('keydown', kd); removeEventListener('keyup', ku); delete window.__live; },
  };
}
