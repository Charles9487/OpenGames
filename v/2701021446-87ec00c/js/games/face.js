// 史萊姆吊臂拼臉的手機畫面。左手搖桿推自己管的方向，右手「放」，要轉正的關卡多一顆轉的按鈕。
// 自己那個方向在這支手機上算（face-sim.js 的 Axis），所以不會延遲；隊友的方向用收到的補間。圖看 face-art.js，照片看 face-photo.js。
import { h, slimeSVG, sound, buzz, loop, confetti } from '../ui.js';
import { secs } from './common.js';
import { Ghosts, canvas, stick, lite } from '../live.js';
import { figure } from '../body.js';
import { effects, glow, shadow, INK } from '../fx.js';
import { STAGE, KIND, LEVEL, BUILT, SCENES, Axis, SPAN, BELT, REACH, TURN, home, beltAt, angle } from '../face-sim.js';
import { ranking, PRIZE } from '../engine/games/face.js';
import { Album, T, order, factory, belt, crane, claw, lamps } from './face-art.js';
import { studio, Inbox } from './face-photo.js';

const { sin, cos, max, min, round, abs, PI, exp, hypot, floor } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (k) => 1 - (1 - k) ** 3, FONT = '"Chiron GoRound TC",sans-serif', HANG = 0.42, FALL = 240;
const TEAM = ['#ff6b6b', '#3fb8ff', '#ffc93a', '#5ad17a', '#c58bff', '#ff9a3d', '#3fd9c8', '#ff8ac4', '#a8c64a', '#8fa2ff'], C = (i) => TEAM[i % TEAM.length], ACOL = ['#ffb13b', '#4fc8e8']; // 管左右是橘色，管前後是藍色
const ARROW = ['<svg viewBox="0 0 48 24"><path d="M2 12L14 2v6h20V2l12 10-12 10v-6H14v6z" fill="currentColor" stroke="#1c1430" stroke-width="2.500" stroke-linejoin="round"/></svg>', '<svg viewBox="0 0 24 48"><path d="M12 2L2 14h6v20H2l10 12 10-12h-6V14h6z" fill="currentColor" stroke="#1c1430" stroke-width="2.500" stroke-linejoin="round"/></svg>'], SPIN = '<svg viewBox="0 0 40 40"><path d="M31 27a13 13 0 11-1-15" fill="none" stroke="#2c2145" stroke-width="6" stroke-linecap="round"/><path d="M33 4v12H21z" fill="#2c2145"/></svg>';
/** 閃電：停電的時候偶爾亮一下。每支手機同時亮 */
const flash = (ms) => { const k = floor(ms / 6400), t = ms - k * 6400 - 2600 - ((k * 977) % 1500); return t < 0 || t > 620 ? 0 : t < 90 ? 1 : t < 170 ? 0.25 : cl(1 - (t - 170) / 450); };

export default function face(root, c0) {
  let c = c0, phase = '', prev = performance.now(), dead = false, me = null, sentAt = 0, sentKey = '', still = 0, tickAt = -1, shake = 0, edit = null, stepAt = 0, grabAt = 0, lastN = -1, hintAt = 0;
  const al = new Album(), box0 = new Inbox(al), gh = new Ghosts(90), fx = effects(120), S = new Map(), dusk = document.createElement('canvas'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, myT = () => (c.tv ? -1 : c.g.T.findIndex((t) => t.m.includes(c.you))), nm = (p) => c.pl(p)?.name || '？', names = (t) => t.m.map(nm).join('、'), stg = () => STAGE[c.g.job.st];
  const box = h('div.fc-box'), knob = h('div.knob', h('i')), pad = h('div.fc-pad', knob), go = h('button.fc-go', { id: 'drop' }, h('b', '放'), h('small', '')), tl = h('button.fc-turn.l', { id: 'turnl', 'aria-label': '往左轉', svg: SPIN }), tr = h('button.fc-turn.r', { id: 'turnr', 'aria-label': '往右轉', svg: SPIN }), top = h('div.fc-top', h('b'), h('span'), h('em.num')), ref = h('div.fc-ref', h('canvas'), h('span', '')), foes = h('div.fc-foes'), msg = h('div.fc-msg'), over = h('div.fc-over'); knob.style.display = 'none';
  const wrap = h('div.fcw', box, pad, top, ref, foes, tl, tr, go, msg, over); root.append(wrap); const cv = canvas(box), g = cv.g, st = stick(pad, knob), base = pad.querySelector('.joyb b');

  // ---------- 操作 ----------
  const keys = new Set(), KEY = { KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, spin = { l: 0, r: 0 };
  const kd = (e) => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; if (KEY[e.code]) { keys.add(e.code); e.preventDefault(); } else if (e.code === 'Space' && !e.repeat) { e.preventDefault(); press(); } else if (e.code === 'KeyQ') spin.l = 1; else if (e.code === 'KeyE') spin.r = 1; }, ku = (e) => { keys.delete(e.code); if (e.code === 'KeyQ') spin.l = 0; if (e.code === 'KeyE') spin.r = 0; }; addEventListener('keydown', kd); addEventListener('keyup', ku); // 用電腦測試時：方向鍵、空白鍵、Q 和 E
  for (const [el, k] of [[tl, 'l'], [tr, 'r']]) { el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); try { el.setPointerCapture(e.pointerId); } catch { /* 合成事件 */ } spin[k] = 1; buzz(10); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, () => { spin[k] = 0; }); }
  go.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); press(); });
  const input = () => { const v = [st.x, st.y]; for (const k of keys) { v[0] += KEY[k][0]; v[1] += KEY[k][1]; } return v; };
  /** 按「放」：自己這個方向停住。再按一次可以反悔 */
  function press(auto) {
    const t = c.g?.T?.[me?.i], now = c.now(); if (!t?.hold || c.g.phase !== 'play' || now <= t.at || me.n !== t.n) return; if (me.lock) { if (auto) return; me.lock = false; for (const a of me.ax) a.lock = null; c.act({ k: 'free', n: t.n }); sound.tap(); return hud(now); }
    me.lock = true; const v = me.ax.map((a, i) => (me.own[i] ? (a.lock = a.p) : 0)); c.act({ k: 'lock', n: t.n, v, r: round(me.rot * 10) / 10 }); buzz(18); sound.tone(330, 0.09, 'triangle', 0.16, 0, 520); go.animate([{ transform: 'scale(.9)' }, { transform: 'none' }], 130); hud(now);
  }
  function control(now, dt) {
    const Q = c.g, i = myT(), t = Q.T[i]; if (!t) { me = null; return; } const own = [t.o[0] === c.you, t.o[1] === c.you], line = stg().mode === 'line', k = own.join() + i + Q.z; if (!own[0] && !own[1]) { me = null; return; }
    if (!me || me.k !== k) { const old = me; me = { k, i, own, z: Q.z, n: -1, ax: old?.z === Q.z ? old.ax : [new Axis(0), new Axis(1, -1.1)], rot: 0, lock: false }; if (old?.lock) c.act({ k: 'free', n: t.n }); base.textContent = own[0] && own[1] ? '移動' : own[0] ? '左右' : '前後'; wrap.dataset.a = own[0] && own[1] ? 'xy' : own[0] ? 'x' : 'y'; }
    if (me.n !== t.n || me.h !== !!t.hold) { if (me.n !== t.n) me.rot = 0; me.n = t.n; me.h = !!t.hold; me.lock = false; me.auto = false; for (const a of me.ax) a.lock = null; }
    const homing = line && now < t.at, v = input(), H = home(t.n, Q.z), end = line ? t.end : Q.until;
    me.ax.forEach((a, n) => { if (!own[n]) return; if (homing) { a.c += (H[n] - a.c) * (1 - exp(-dt * 7)); a.v = a.w = a.o = 0; } else a.step(t.done ? 0 : v[n], dt, Q.lv); });
    if (t.hold && !homing && stg().tilt && !me.lock) { const r = (own[1] ? spin.r : 0) - (own[0] ? spin.l : 0); if (r) { me.rot += r * TURN * dt; if (now - (me.rat || 0) > 90) { me.rat = now; sound.tone(r > 0 ? 620 : 560, 0.03, 'square', 0.025); } } }
    if (t.hold && !me.auto && now >= end && now > t.at) { me.auto = true; if (!me.lock) press(1); }
    if (!line && !t.hold && now > t.at && now < Q.until && performance.now() - grabAt > 260) { // 輸送帶：碰到哪個就吸哪個
      const p = pos(i, now), ms = now - Q.t0, b = Q.job.belt; if (abs(p.y - BELT) < REACH) for (let q = 0; q < b.length; q++) if (abs(beltAt(q, b.length, ms, Q.lv) - p.x) < REACH) { grabAt = performance.now(); c.act({ k: 'grab', n: t.n, i: q }); break; }
    }
    const R = performance.now(), d = [me.ax[0].p, me.ax[1].p, me.ax[0].c, me.ax[1].c, me.rot].map((x) => round(x * 1000) / 1000), key = d.join(); still = key !== sentKey ? 0 : still; if (R - sentAt > (still < 3 ? 62 : 450)) { still++; sentAt = R; sentKey = key; c.fast([round(now), ...d]); }
  }

  // ---------- 每一隊的吊臂現在在哪裡 ----------
  const show = new Map();
  function pos(i, now) {
    const t = c.g.T[i], mine = me?.i === i ? me : null, d = [0, 1].map((a) => (mine?.own[a] ? null : gh.at(t.o[a], now, -1, 9))), v = [0, 1].map((a) => (mine?.own[a] ? [mine.ax[a].p, mine.ax[a].c] : d[a] ? [d[a][a], d[a][2 + a]] : a ? [-1.1, -1.1] : [0, 0])), rr = (a) => (mine?.own[a] ? mine.rot : d[a]?.[4] || 0), rot = t.o[0] === t.o[1] ? rr(0) : rr(0) + rr(1); return { x: v[0][0], y: v[1][0], cx: v[0][1], cy: v[1][1], rot };
  }
  /** 平滑過的（畫面用）。別人的台車位置和角度是一格一格收到的 */
  function look(i, now, dt) { const p = pos(i, now), q = show.get(i), f = 1 - exp(-dt * 16); if (!q || me?.i === i && me.own[0] && me.own[1]) { show.set(i, { ...p }); return show.get(i); } const t = c.g.T[i]; if (q.n !== t.n) { q.n = t.n; q.rot = p.rot; } for (const k of ['cx', 'cy', 'rot']) q[k] += (p[k] - q[k]) * (me?.i === i && ((k === 'cx' && me.own[0]) || (k === 'cy' && me.own[1])) ? 1 : f); q.x = p.x; q.y = p.y; return q; }
  const A = (i) => { let a = S.get(i); if (!a) S.set(i, (a = { cv: null, key: '', fall: [], st: [{}, {}], bye: [] })); return a; };
  /** 這一隊目前拼成的臉（存成一張圖，有變才重畫） */
  function made(i) { const a = A(i), t = c.g.T[i], J = c.g.job, skip = a.fall.map((f) => f.k), put = order(Object.entries(t.put).filter(([k, q]) => !skip.includes(k) || a.fall.every((f) => f.k !== k || f.f !== q.f)).filter(([k]) => !skip.includes(k)).map(([k, q]) => [k, q.f, q.x, q.y, q.r])), key = J.f + al.has(J.f) + put.map((p) => p.join() + al.has(p[1])).join(); if (a.key !== key) { a.key = key; a.cv = al.board(J.f, put, 's', a.cv); a.at = performance.now(); } return a.cv; }

  // ---------- 畫 ----------
  const word = (s, x, y, px, col = '#fff') => { g.font = `900 ${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = px * 0.26; g.strokeStyle = INK; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); };
  const frame = (x, y, w, hh) => { const s = min((hh - 16) / 3.14, w / 3.9); return { x, y, w, h: hh, S: s, K: 0.8, H: 0.62, X0: x + w / 2, Y0: y + hh - 1.42 * s - max(0, hh - 16 - 3.14 * s) * 0.3 }; };
  /** 在板子的平面上貼圖。z 是離板子多高 */
  function flat(v, im, x, y, z, r, k = 1, a = 1) { if (!im) return; const s = (v.S / T) * k; g.save(); g.globalAlpha *= a; g.translate(v.X0 + x * v.S, v.Y0 + y * v.S * v.K - z * v.S * v.H); g.scale(s, s * v.K); if (r) g.rotate((r * PI) / 180); g.drawImage(im, -im.width / 2, -im.height / 2); g.restore(); }
  function scene(i, v, now, dt, big) {
    const Q = c.g, t = Q.T[i], J = Q.job, D = stg(), R = performance.now(), a = A(i), ms = Q.phase === 'play' ? now - Q.t0 : 0, p = look(i, now, dt), deg = Q.phase === 'play' ? angle(J, ms, Q.lv) : 0, cols = [0, 1].map((n) => ACOL[n]), line = D.mode === 'line', homing = line && now < t.at, lift = homing ? cl(1 - (t.at - now) / 360) : t.hold?.b !== undefined ? cl((now - (t.at - 250)) / 250) : 1, hang = HANG * ease(lift), G = (x) => v.X0 + x * v.S, Y = (y) => v.Y0 + y * v.S * v.K;
    g.save(); g.beginPath(); g.rect(v.x, v.y, v.w, v.h); g.clip(); factory(g, v, D.dark); lamps(g, v, R); belt(g, v, line ? (homing ? now : Q.t0) : ms, LEVEL[Q.lv].belt); // 一個一個送來的關卡，等零件時輸送帶才動
    // 輸送帶上的零件
    const on = (k, f, x, r) => { const im = al.part(k, f), s = min(0.9, (0.62 * T) / im.width, (0.56 * T) / im.height); flat(v, al.part(k, f, 'd'), x + 0.02, BELT + 0.05, 0, r, s, 0.3); flat(v, im, x, BELT, 0.02, r, s); };
    if (Q.phase === 'play') { if (line) { for (const n of [0, 1, 2]) { const q = J.parts[t.i + n]; if (q && !(n === 0 && lift > 0)) on(q.k, q.f, home(t.n + n, Q.z)[0] + (n === 2 ? (home(t.n + n, Q.z)[0] > 0 ? 0.62 : -0.62) : 0), q.r); } } else J.belt.forEach((q, n) => { const x = beltAt(n, J.belt.length, ms, Q.lv); if (t.hold?.b !== n && abs(x) * v.S < v.w / 2 + v.S) on(q.k, q.f, x, q.r); }); }
    // 板子（轉盤會轉）
    if (D.spin) { g.save(); g.translate(v.X0, v.Y0); g.scale(1, v.K); g.fillStyle = '#3a4a63'; g.strokeStyle = INK; g.lineWidth = v.S * 0.025; g.beginPath(); g.arc(0, 0, v.S * 1.2, 0, 7); g.fill(); g.stroke(); g.rotate((deg * PI) / 180); g.strokeStyle = '#ffc93a'; g.lineWidth = v.S * 0.05; g.setLineDash([v.S * 0.16, v.S * 0.155]); g.beginPath(); g.arc(0, 0, v.S * 1.12, 0, 7); g.stroke(); g.restore(); }
    { const im = made(i), s = v.S / T, bump = cl(1 - (R - (a.thud || -999)) / 180); g.save(); g.translate(v.X0, v.Y0 + bump * 2); g.scale(s, s * v.K); g.rotate((deg * PI) / 180); g.fillStyle = INK; g.beginPath(); g.roundRect(-T - 7, -T - 5, T * 2 + 14, T * 2 + 20, 12); g.fill(); g.fillStyle = '#fffdf6'; g.beginPath(); g.roundRect(-T - 4, -T - 3, T * 2 + 8, T * 2 + 7, 10); g.fill(); g.beginPath(); g.roundRect(-T, -T, T * 2, T * 2, 8); g.clip(); g.drawImage(im, -T, -T); g.restore(); }
    // 正在掉下去的零件
    a.fall = a.fall.filter((f) => { const k = (R - f.t) / FALL; if (k >= 1) { a.thud = R; fx.dust(G(f.x), Y(f.y), { s: v.S * 0.24, n: big ? 6 : 3, c: f.out ? '#9fb0c8' : '#fff3d8' }); if (big) { sound.tone(f.out ? 130 : 190, 0.14, 'sine', 0.3, 0, 60); sound.noise(0.06, 0.12); } return false; } flat(v, al.part(f.k, f.f, 'd'), f.x, f.y, 0, f.r, 1, 0.4); flat(v, al.part(f.k, f.f), f.x, f.y, HANG * (1 - k * k), f.r); return true; });
    a.bye = a.bye.filter((f) => { const k = (R - f.t) / 1100; if (k >= 1) return false; flat(v, al.part(f.k, f.f), f.x, f.y, 0, f.r, 1 - k * 0.3, 1 - k); return true; });
    const H = t.hold && (!homing || lift > 0) && !t.done ? t.hold : null, rot = H ? H.r + p.rot : 0; if (H) { flat(v, al.part(H.k, H.f, 'd'), p.x, p.y, 0, rot, 1, 0.42); if (big && !D.dark) { g.strokeStyle = '#ffffffb0'; g.lineWidth = 2; g.beginPath(); g.moveTo(G(p.x) - 5, Y(p.y)); g.lineTo(G(p.x) + 5, Y(p.y)); g.moveTo(G(p.x), Y(p.y) - 5); g.lineTo(G(p.x), Y(p.y) + 5); g.stroke(); } } else shadow(g, G(p.x), Y(p.y), v.S * 0.1, v.S * 0.05);
    if (D.dark && Q.phase === 'play' && !t.done) dark(v, p, ms, R);
    const hk = crane(g, v, p.cx, p.cy, p.x, p.y, H ? hang : homing ? hang : 0.5, cols[1], cols[0]); if (H) flat(v, al.part(H.k, H.f), p.x, p.y, hang, rot); claw(g, hk[0], hk[1] - (H ? min(0.13, al.part(H.k, H.f).height / T / 2) * v.S * v.K : 0), v.S * 0.14, !H);
    // 兩隻史萊姆：一隻跟著橫樑走，一隻跟著台車走
    [0, 1].forEach((n) => { const pid = n ? t.m.find((q) => q === t.o[1]) : t.o[0], who = t.o[0] === t.o[1] ? t.o[0] : pid, P = c.pl(who); if (!P || (n && t.o[0] === t.o[1])) return; const x = n ? G(-1.78) : G(cl(p.cx, -1.42, 1.42)), y = n ? Y(p.cy) + v.S * 0.1 : Y(1.3) + v.S * 0.16, z = v.S * 0.44, mv = abs(n ? p.cy - (a.py ?? p.cy) : p.cx - (a.px ?? p.cx)) > 0.003, lk = me?.i === i && me.own[n] ? me.lock : !!t.lk[n]; figure(g, P, { x, y, s: z, t: R + n * 300 + i * 120, act: t.done ? 'win' : mv ? 'walk' : 'idle', dir: 'd', face: P.on === false ? 'sleep' : t.done || lk ? 'joy' : mv ? 'panic' : 'happy', st: a.st[n] }); if (big) { const mineP = who === c.you && !c.tv; word(mineP ? '你' : [...P.name].slice(0, 4).join(''), x, y + 7, max(11, v.S * 0.115), mineP ? '#ffe94a' : '#fff'); if (H && lk && !t.done) { const b = sin(R / 160) * 2; word('好了！', x + (n ? 6 : 0), y - z * 1.12 + b, max(12, v.S * 0.135), '#9dffb0'); } } }); a.px = p.cx; a.py = p.cy;
    if (big) { fx.draw(g, dt); } if (t.done && Q.phase === 'play' && !Q.wrap) word('拼好了！', v.X0, v.Y0, v.S * 0.3, '#ffe45e'); g.restore();
  }
  /** 停電：只有吊臂正下方看得到，閃電的時候全部亮一下 */
  function dark(v, p, ms, R) {
    const q = 0.25, w = Math.ceil(v.w * q), hh = Math.ceil(v.h * q), b = flash(ms), x = (v.X0 - v.x + p.x * v.S) * q, y = (v.Y0 - v.y + p.y * v.S * v.K) * q, r = v.S * ([0, 0.62, 0.5, 0.42][c.g.lv] + sin(R / 260) * 0.01) * q, d = dusk.getContext('2d'); if (dusk.width !== w || dusk.height !== hh) { dusk.width = w; dusk.height = hh; } d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, w, hh); d.fillStyle = `rgba(8,8,26,${0.955 * (1 - b * 0.9)})`; d.fillRect(0, 0, w, hh); d.globalCompositeOperation = 'destination-out'; d.save(); d.translate(x, y); d.scale(1, v.K); const f = d.createRadialGradient(0, 0, r * 0.55, 0, 0, r); f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = f; d.beginPath(); d.arc(0, 0, r, 0, 7); d.fill(); d.restore(); g.drawImage(dusk, v.x, v.y, v.w, v.h); glow(g, v.X0 + p.x * v.S, v.Y0 + p.y * v.S * v.K, v.S * 0.55, '#ffdf9a', 0.2); if (b > 0.9 && R - (dark.at || 0) > 900) { dark.at = R; if (!c.tv || v.x < 10) { sound.noise(0.5, 0.18); } }
  }

  // ---------- 一直看得到的字 ----------
  const say = (s, cls = '', ms = 2200) => { msg.replaceChildren(h('span' + (cls ? '.' + cls : ''), s)); clearTimeout(say.t); say.t = setTimeout(() => msg.replaceChildren(), ms); };
  const paste = (el, im) => { const q = el.getContext('2d'); if (el.width !== T * 2) el.width = el.height = T * 2; q.drawImage(im, 0, 0); };
  const whose = (f) => (f[0] === 'b' ? BUILT[+f.slice(1)].n : f[0] === 's' ? SCENES[+f.slice(1)].n : nm(c.g.F[f]?.o)), caption = (J) => (STAGE[J.st].dbl ? (J.q ? '混在一起的照片' : '大家拼起來的臉') : 'bs'.includes(J.f[0]) ? whose(J.f) : `${whose(J.f)}的照片`);
  function refs() { const J = c.g.job, hide = !!STAGE[J.st].dark && c.g.phase === 'play', k = c.g.z + (hide ? 'h' : '') + J.parts.map((p) => al.has(p.f)).join() + al.has(J.f); if (refs.k === k) return; refs.k = k; ref.classList.toggle('hid', hide); ref.children[1].textContent = hide ? '憑記憶拼！' : '照著這張拼'; if (!hide) paste(ref.children[0], al.goal(J)); }
  function rivals() { const i = myT(), L = c.g.T.map((_, k) => k).filter((k) => k !== i).slice(0, 4); if (rivals.k !== L.join() + c.g.z) { rivals.k = L.join() + c.g.z; foes.replaceChildren(...L.map((k) => h('div', { style: { '--c': C(k) } }, h('canvas'), h('span', names(c.g.T[k]))))); rivals.m = {}; } L.forEach((k, n) => { const im = made(k), key = A(k).key; if (rivals.m[k] !== key) { rivals.m[k] = key; const el = foes.children[n].firstChild, q = el.getContext('2d'); el.width = el.height = 150; q.drawImage(im, 0, 0, 150, 150); } foes.children[n].classList.toggle('ok', !!c.g.T[k].done || !!c.g.T[k].full); }); }
  function hud(now) {
    const Q = c.g, t = Q.T[myT()] || Q.T[0], D = stg(), line = D.mode === 'line', end = line ? t.end : Q.until, left = Q.wrap || (line && (t.done || now < t.at)) ? null : secs(end - now), hot = left !== null && left <= (line ? 4 : 10), s = left === null ? '' : String(left); const e = top.children;
    const ttl = `${Q.z + 1}／${Q.of}　${D.n}`; if (e[0].textContent !== ttl) e[0].textContent = ttl; const what = t.hold && !t.done ? KIND[t.hold.k] : t.done ? '拼好了' : line ? '' : t.full ? '還有時間，可以重挑' : '去輸送帶挑零件'; if (e[1].textContent !== what) e[1].textContent = what; if (e[2].textContent !== s) { e[2].textContent = s; if (hot && left > 0 && myT() >= 0) sound.tick(); } e[2].classList.toggle('hot', hot);
    if (myT() < 0) return; const ready = t.hold && now > t.at && !t.done, other = [0, 1].find((a) => !me?.own[a]), him = other === undefined ? 0 : t.lk[other] ? 1 : 0, mode = !ready ? 'no' : me?.lock ? 'me' : him ? 'him' : ''; const sub = mode === 'me' ? (other === undefined ? '' : `等${nm(t.o[other])}`) : mode === 'him' ? `${nm(t.o[other])}好了` : '', k = mode + sub; if (hud.k !== k) { hud.k = k; go.className = 'fc-go' + (mode ? ' ' + mode : ''); go.children[0].textContent = mode === 'me' ? '取消' : '放'; go.children[1].textContent = sub; if (mode === 'him') buzz(12); }
    const tilt = !!D.tilt && !!ready; tl.hidden = !(tilt && me?.own[0]); tr.hidden = !(tilt && me?.own[1]);
  }

  // ---------- 說明、分隊、公布、投票 ----------
  const head = (p, f = 'joy', cls = '') => h('span.av' + cls, { svg: slimeSVG(c.pl(p).c, { hat: c.pl(p).hat, face: f }) }), pair = (t, i) => h('div.fc-pair', { style: { '--c': C(i) } }, h('div', head(t.m[0], 'joy', '.hop'), head(t.m[1], 'joy', '.hop')), h('b', names(t)));
  const okBtn = (s) => { const b = h('button.btn.key', { id: 'ok', onclick: () => { b.disabled = true; b.textContent = '等其他人…'; c.act({ k: 'ok' }); sound.tap(); full2(); } }, s); return b; }, full2 = () => {};
  function teams() { const i = myT(), t = c.g.T[i], mate = t?.m.find((p) => p !== c.you), clk = h('b.num.fc-sec'); teams.clk = clk; over.replaceChildren(h('div.fc-teams', h('div.fc-mine', t ? pair(t, i) : '', h('h2', t ? `你和${nm(mate)}一隊` : c.tv ? '分隊' : '這場你先觀戰'), h('p', !t ? '兩人一隊開一台吊臂，比誰拼得最像。' : c.s.players.find((p) => p.id === mate)?.bot ? '隊友是電腦，會自己對準。' : '一人管左右，一人管前後。每拼一張就交換。'), t ? h('div.row', okBtn('知道了'), clk) : clk), h('div.fc-oth', h('b', t ? '對手' : '每一隊'), c.g.T.map((q, k) => (k === i ? null : pair(q, k)))))); }
  function card() {
    const Q = c.g, D = stg(), t = Q.T[myT()], clk = h('b.num.fc-sec'), pic = h('canvas'); card.clk = clk; paste(pic, al.goal(Q.job)); card.pic = pic; card.k = pick2();
    const role = (a) => { const p = t.o[a], mine = p === c.you; return h('div.fc-who' + (mine ? '.me' : ''), { style: { '--c': ACOL[a] } }, head(p), h('div', h('b', mine ? '你' : nm(p)), h('span', a ? '管前後' : '管左右')), h('i', { svg: ARROW[a] })); };
    over.replaceChildren(h('div.fc-card', h('div.fc-pic', pic, h('span', caption(Q.job))), h('div.fc-say', h('small', `第 ${Q.z + 1} 張，共 ${Q.of} 張`), h('h2', D.n), h('p', Q.job.q ? D.alt : D.tip), t && t.o[0] !== t.o[1] ? h('div.fc-roles', role(t.o[0] === c.you ? 0 : 1), role(t.o[0] === c.you ? 1 : 0)) : '', D.peek ? h('div.fc-peek', '記住它！', clk) : t ? h('div.row', okBtn('開始'), clk) : clk)));
  }
  const pick2 = () => c.g.z + JSON.stringify(c.g.T[myT()]?.o) + al.has(c.g.job.f) + c.g.job.parts.map((p) => al.has(p.f)).join();
  /** 公布：零件一個一個貼上去，再數分數 */
  function reveal() {
    const Q = c.g, J = Q.job, i = myT(), L = Q.art.length ? Q.T.map((_, k) => Q.art.find((a) => a.t === k)).filter(Boolean) : [], cv0 = h('canvas'), dbl = STAGE[J.st].dbl; paste(cv0, al.goal(J)); const best = max(...L.map((a) => a.p));
    const rows = L.map((a) => ({ a, cv: h('canvas'), p: h('b.num', ''), n: -1 })); reveal.r = { rows, best, done: 0, parts: J.parts.map((p) => p.k), J }; rows.sort((x, y) => (y.a.t === i) - (x.a.t === i));
    over.replaceChildren(h('div.fc-show' + (L.length > 3 ? '.many' : ''), h('div.fc-h', h('h2', '公布成品'), dbl ? h('span', '這一張分數兩倍') : '', i >= 0 ? okBtn('下一步') : ''), h('div.fc-grid', { style: { '--n': L.length > 3 ? Math.ceil((L.length + 1) / 2) : L.length + 1 } }, h('div.fc-one.ref', h('div', cv0), h('span', caption(J))), rows.map((q) => (q.el = h('div.fc-one' + (q.a.t === i ? '.me' : ''), { style: { '--c': C(q.a.t) } }, h('div', q.cv, q.p), h('span', names(Q.T[q.a.t]))))))));
  }
  function revealing(now) {
    const r = reveal.r, ms = now - c.g.t0; if (!r) return; const n = cl(floor((ms - 600) / 430), 0, r.parts.length), t1 = 600 + r.parts.length * 430 + 250, k = cl((ms - t1) / 1100); for (const q of r.rows) { if (q.n !== n) { q.n = n; const on = r.parts.slice(0, n); al.board(r.J.f, order(q.a.put.filter((p) => on.includes(p[0]))), 'n', q.cv); } if (k > 0) { const s = String(round(q.a.p * ease(k))); if (q.p.textContent !== s) q.p.textContent = s; } }
    if (r.s !== n && n) { r.s = n; sound.pop(); } if (k > 0 && k < 1 && performance.now() - stepAt > 60) { stepAt = performance.now(); sound.tone(500 + k * 700, 0.04, 'square', 0.03); }
    if (k >= 1 && !r.done) { r.done = 1; const i = myT(); for (const q of r.rows) if (q.a.p === r.best && r.best > 0) { q.el.classList.add('best'); if (q.a.t === i && now - c.g.t0 < t1 + 2500) { confetti(40); sound.win(); } } if (!r.rows.some((q) => q.a.t === i && q.a.p === r.best)) sound.ok(); }
  }
  const cardOf = (n, kids, extra) => { const a = c.g.art[n], J = c.g.jobs[a.z], el = h('canvas'); al.board(J.f, order(a.put), 'n', el); return h((extra?.tag || 'div') + '.fc-one' + (extra?.cls || ''), { style: { '--c': C(a.t) }, ...(extra?.on || {}) }, h('div', el), kids); };
  function ballot() {
    const Q = c.g, i = myT(), L = Q.pool; if (L.length < 2) return over.replaceChildren(); const clk = h('b.num.fc-sec'); ballot.clk = clk; const btns = L.map((n) => { const own = Q.art[n].t === i; return cardOf(n, h('span', own ? '你們拼的' : ''), { tag: i < 0 ? 'div' : 'button', cls: own ? '.own' : '', on: own || i < 0 ? {} : { id: 'v' + n, onclick: () => { c.act({ k: 'vote', i: n }); sound.tap(); for (const b of btns) b.classList.remove('on'); btns[L.indexOf(n)].classList.add('on'); } } }); });
    over.replaceChildren(h('div.fc-show.fc-vt' + (L.length > 4 ? '.many' : ''), h('div.fc-h', h('h2', '哪一張最好笑？'), h('span', i < 0 ? `票數最多的那一隊加 ${PRIZE} 分` : `點一張。票數最多的那一隊加 ${PRIZE} 分`), clk), h('div.fc-grid', { style: { '--n': L.length > 4 ? Math.ceil(L.length / 2) : L.length } }, btns)));
  }
  function finale() {
    const Q = c.g, o = ranking(Q.T), i = myT(), n = {}; for (const v of Object.values(Q.v)) n[v] = (n[v] || 0) + 1;
    over.replaceChildren(h('div.fc-end', h('div.fc-fun', Q.fun.length ? [h('h2', '最好笑的一張'), h('div.row', Q.fun.slice(0, 2).map((f) => cardOf(f, h('span', `${names(Q.T[Q.art[f].t])}　${n[f]} 票`), { cls: '.best' }))), h('b', `加 ${PRIZE} 分`)] : h('h2', '沒有人投票')), h('div.fc-rank', h('h2', '總分'), o.slice(0, 5).map((k, r) => h('div' + (k === i ? '.me' : ''), { style: { '--c': C(k) } }, h('b.num', r + 1), head(Q.T[k].m[0], r ? 'happy' : 'joy'), head(Q.T[k].m[1], r ? 'happy' : 'joy'), h('span', names(Q.T[k])), h('b.num', Q.T[k].s)))))); if (o[0] === i) confetti(); sound.win();
  }
  function crew() { const Q = c.g, L = Q.ps.filter((p) => !c.pl(p)?.bot); crew.el.replaceChildren(...L.map((p) => h('div' + (Q.ok[p] ? '.ok' : ''), head(p, Q.ok[p] ? 'joy' : 'happy'), h('span', p === c.you && !c.tv ? '你' : nm(p)), h('small', Q.ok[p] ? '好了' : Q.busy?.[p] ? '選照片中' : '還沒選')))); }
  function picking() {
    const clk = h('b.num.fc-sec'); picking.clk = clk; crew.el = h('div.fc-crew'); if (c.tv || myT() < 0) { over.replaceChildren(h('div.fc-pick.tv', h('h2', '每個人選一張照片'), h('p', '等一下大家要把這些照片拼回去。人臉會拆成五官，其他照片會切成拼圖。'), crew.el, clk)); return crew(); }
    edit = studio(() => c, (f, cv1, p, q) => { al.F = { ...al.F, [f]: { p, q } }; al.add(f, cv1); const d = cv1.toDataURL('image/jpeg', 0.74).split(',')[1]; box0.raw.set(f, d); }); over.replaceChildren(h('div.fc-pick', edit.el, h('div.fc-bar', crew.el, clk))); crew();
  }

  // ---------- 接上房間 ----------
  function paint(now, dt) {
    if (!cv.w) return; const Q = c.g, i = myT(); g.setTransform(cv.d, 0, 0, cv.d, 0, 0); if (!Q.job) { const v = frame(0, 0, cv.w, cv.h); factory(g, v); g.fillStyle = '#12202cb0'; g.fillRect(0, 0, cv.w, cv.h); return; }
    if (c.tv || i < 0) { const n = min(c.tv ? (cv.w > 900 ? 4 : 3) : 1, Q.T.length), L = [...Q.T.keys()].slice(0, n), rows = c.tv && n > 3 ? 2 : 1, cols = Math.ceil(n / rows), w = cv.w / cols, hh = cv.h / rows; L.forEach((k, q) => { const v = frame((q % cols) * w, floor(q / cols) * hh, w, hh); scene(k, v, now, dt, n < 3); if (c.tv) { g.fillStyle = C(k); g.fillRect(v.x + (q % cols ? 2 : 0), v.y, w - 2, 5); word(names(Q.T[k]), n === 3 && q === 2 ? v.x + w * 0.25 : v.X0, /* 右上角有照片，名字讓開 */ max(v.y + 20, v.Y0 - v.S * 2.15), 18); if (q % cols) { g.fillStyle = INK; g.fillRect(v.x - 2, v.y, 4, hh); } } }); return; }
    if (shake > 0.2 && !calm) { g.translate(sin(now * 0.09) * shake, cos(now * 0.11) * shake); shake *= exp(-dt * 9); } scene(i, frame(0, 0, cv.w, cv.h), now, dt, true);
  }
  const stop = loop(() => {
    const t = performance.now(), dt = min(0.05, (t - prev) / 1000); prev = t; if (dead || !c.g?.T || !cv.w) return; const now = c.now(), Q = c.g, left = () => secs(Q.until - now) || '';
    if (Q.phase === 'play') { control(now, dt); if (t - hintAt > 80) { hintAt = t; hud(now); rivals(); } } else if (Q.phase === 'pick') { edit?.draw(); if (picking.clk) picking.clk.textContent = Q.until - now < 30500 ? left() : ''; if (Q.until - now < 2500) edit?.rush(); } else if (Q.phase === 'team') { if (teams.clk) teams.clk.textContent = left(); } else if (Q.phase === 'card') { if (card.clk) card.clk.textContent = left(); } else if (Q.phase === 'show') revealing(now); else if (Q.phase === 'vote') { if (ballot.clk) ballot.clk.textContent = left(); }
    if (['play', 'card', 'pick', 'team'].includes(Q.phase)) paint(now, dt);
  });
  const sync = setInterval(() => { if (c.g?.F) box0.check(c, give); }, 700), give = async (f, raw) => { const d = await c.seal(raw).catch(() => null); if (!d) return; const n = Math.ceil(d.length / 12000); for (let i = 0; i < n; i++) setTimeout(() => !dead && c.act({ k: 'ph', f, i, n, d: d.slice(i * 12000, (i + 1) * 12000) }), i * 130); };
  function render() {
    const Q = c.g; if (!Q?.T) return; al.F = { ...(phase === 'pick' ? al.F : {}), ...Q.F }; const p = Q.phase, k = p + Q.z; wrap.classList.toggle('see', myT() < 0);
    if (render.k !== k) { const was = phase; render.k = k; phase = p; wrap.dataset.p = p; over.className = 'fc-over o-' + p; if (was === 'pick' && p !== 'pick') { edit?.stop(); } if (p === 'pick') picking(); else if (p === 'team') teams(); else if (p === 'card') { for (const a of S.values()) { a.fall = []; a.bye = []; a.key = ''; } refs.k = ''; rivals.k = ''; card(); refs(); } else if (p === 'play') { over.replaceChildren(); refs.k = ''; refs(); hud.k = ''; lastN = -1; sound.go(); } else if (p === 'show') { reveal(); } else if (p === 'vote') ballot(); else if (p === 'end') finale(); }
    else if (p === 'pick') crew(); else if (p === 'team' && render.t !== Q.T.map((t) => t.m.join()).join()) teams(); else if (p === 'card' && card.k !== pick2()) { const b = over.querySelector('#ok')?.disabled; card(); if (b) { const q = over.querySelector('#ok'); if (q) { q.disabled = true; q.textContent = '等其他人…'; } } } if (p === 'play') refs(); render.t = Q.T.map((t) => t.m.join()).join();
  }
  window.__live = { kind: 'face', get me() { return me; }, al, st, now: () => c.now(), pos: (i) => pos(i, c.now()), press, get edit() { return edit; }, inbox: box0, spin };
  return {
    update(x) { c = x; render(); },
    fast(f) { gh.push(f, c.tv ? null : c.you); },
    event(m) {
      if (m.k === 'ph') return void box0.take(m, c); const Q = c.g; if (!Q?.T || Q.phase !== 'play' && Q.phase !== 'show') return; const my = m.i === myT(), R = performance.now();
      if (m.k === 'grab') { if (my) { sound.tone(520, 0.08, 'triangle', 0.2, 0, 880); buzz(20); } }
      if (m.k === 'put') { const a = A(m.i), f = { k: m.h, f: m.f, x: m.x, y: m.y, r: m.r, out: m.out, t: R }; a.fall.push(f); if (m.out) a.bye.push({ ...f, t: R + FALL }); if (my) { buzz(35); shake = 3; sound.tone(700, 0.16, 'sine', 0.12, 0, 240); if (m.out) say(stg().mode === 'belt' ? '丟掉了，再去挑一個' : '掉到外面去了！', m.out && stg().mode !== 'belt' ? 'bad' : ''); } }
      if (m.k === 'soon') say('大家都拼完了，再 10 秒就結束', 'good', 3000);
    },
    destroy() { dead = true; stop(); clearInterval(sync); clearTimeout(say.t); cv.stop(); edit?.stop(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); if (window.__live?.kind === 'face') delete window.__live; },
  };
}
