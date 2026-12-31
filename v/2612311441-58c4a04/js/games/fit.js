import { h, slimeSVG, sound, buzz, loop, confetti, toast, COLORS } from '../ui.js';
import { timerBar, bar, secs } from './common.js';
import { layer } from '../stage.js';
import { GL3, card, trs, hex } from '../gl3.js';
import { atlas, half, box, limb, scene, crowd, TILE, FXT } from '../fit-art.js';
import { dpr, sharp } from '../live.js';
import { mul, inv, norm, rot, apply, slerp, gap, toward, advice, tol, reach, tug, seam, choices, first, pack, unpack, KINDS } from '../fit-sim.js';
import { MORE, PARTS, MOVES, BUILD, DUEL, HEAT, HEAT2, QUICK, WIND, END } from '../engine/games/fit.js';

// ---------- 動作感應：按住時，手機轉多少，磚塊就跟著轉（放大一點） ----------
const GAIN = 2.2; let motion = 'none', lastQ = null, spin = [0, 0, 0, 1], seenAt = 0;
const D2R = Math.PI / 180, turned = () => { const t = layer.style.transform || ''; return ((screen.orientation?.angle ?? window.orientation ?? 0) + (t.includes('(90deg)') ? 90 : t.includes('(-90deg)') ? -90 : 0)) * D2R; };
const onTilt = (e) => {
  if (e.alpha == null || e.beta == null) return; motion = 'ok'; seenAt = performance.now();
  const q = mul(mul(rot(0, 0, 1, e.alpha * D2R), rot(1, 0, 0, e.beta * D2R)), rot(0, 1, 0, (e.gamma || 0) * D2R)), p = lastQ; lastQ = q; if (!p) return;
  let d = mul(inv(p), q); if (d[3] < 0) d = d.map((v) => -v); const s = Math.hypot(d[0], d[1], d[2]), a = 2 * Math.atan2(s, d[3]); if (s < 1e-5 || a > 0.8) return; // 跳太大是感應器重設，不是真的轉
  const t = turned(), c = Math.cos(t), n = Math.sin(t); spin = mul(rot(d[0] * c - d[1] * n, d[0] * n + d[1] * c, d[2], a * GAIN), spin);
};

const ARROW = { up: 'M50 90V22M22 48l28-28 28 28', down: 'M50 10v68M22 52l28 28 28-28', left: 'M90 50H22M48 22L20 50l28 28', right: 'M10 50h68M52 22l28 28-28 28', ccw: 'M80 72A36 36 0 1 0 22 62M4 44l18 20 20-18', cw: 'M20 72A36 36 0 1 1 78 62M96 44L78 64 58 46', ok: 'M18 54l22 22 42-50' };
const arrow = (k) => `<svg viewBox="0 0 100 100"><path d="${ARROW[k]}" fill="none" stroke="currentColor" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const BAND = '<path d="M2 34h96v17H2z" fill="#2c2145"/><path d="M96 38l16-9M96 45l15 8" stroke="#2c2145" stroke-width="7" stroke-linecap="round"/>';
const MOVE_ICON = { jab: '<path d="M22 40q0-12 12-12h34q14 0 14 14v18q0 16-16 16H34q-12 0-12-12z" fill="#ffc21f"/><path d="M22 44H8v18h14M40 28v16M54 28v16M68 30v14" stroke="#2c2145" stroke-width="6" fill="none" stroke-linecap="round"/>', heavy: '<path d="M50 4l10 22 24-8-8 24 20 10-20 10 8 24-24-8-10 20-10-20-24 8 8-24L4 52l20-10-8-24 24 8z" fill="#ff5563"/><path d="M34 46q0-8 8-8h18q8 0 8 8v10q0 10-10 10H42q-8 0-8-8z" fill="#fff"/>', fix: '<path d="M70 12a22 22 0 0 0-26 30L14 72a10 10 0 0 0 14 14l30-30a22 22 0 0 0 28-28L72 42 58 28z" fill="#35c98a"/>' };

export default function fit(root, c0) {
  let c = c0, phase = '', key = '', me = null, W = 0, H = 0, prev = performance.now(), sentAt = 0, sentQ = '', hold = 0, claim = null, snapAt = 0, snapQ = null, his = null, hisQ = null, choice = 0, clashAt = 0, beepAt = 0, grabs = 0, turnedDeg = 0, shake = 0, fitShown = '', warnId = 0, nearK = 0, phaseAt = 0, goodAt = 0, tele = 0, near = false, big = null, wrongAt = 0;
  const cv = h('canvas.fitcv'), fl = h('div.fown'), fr = h('div.ffoe'), title = h('b.ftt'), tip = h('span.ftp'), tb = timerBar(), clock = h('b.num'), mid = h('div.fm'), whoL = h('div.fwho'), whoR = h('div.fwho.r'), ctl = h('div.fctl'), warn = h('div.mfwarn'), hint = h('div.fhint'), over = h('div.mfover'), dark = h('div.fdark'), aim = h('div.faim', h('b', '轉成這樣')), meter = h('div.fmtr', h('i')), swipe = h('div.fswp', h('i'), h('b', '用手指滑'));
  const rollBtn = (d, k, n) => h('button.frb', { 'aria-label': n, onpointerdown: (e) => { e.preventDefault(); rollGo(d); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 合成事件 */ } }, onpointerup: () => rollGo(0), onpointercancel: () => rollGo(0), oncontextmenu: (e) => e.preventDefault(), svg: arrow(k) }), rolls = h('div.frolls', rollBtn(1, 'ccw', '逆時針轉圈'), rollBtn(-1, 'cw', '順時針轉圈'));
  const bg = h('canvas.fbg'), fans = h('canvas.ffan'), beams = h('div.fbeam', h('i'), h('i')), el = h('div.fit', bg, beams, fans, aim, cv, dark, fl, h('div.fc', h('div.ft', h('div.ftl', title, tip), h('div.fclk', tb, clock)), mid, h('div.fb', whoL, ctl, whoR)), fr, rolls, swipe, hint, warn, over); root.append(el);
  let gl = null; try { gl = new GL3(cv, atlas()); if (!gl.g) gl = null; } catch (e) { console.error(e); gl = null; } if (!gl) over.replaceChildren(h('p.panel', h('b', '這支手機的瀏覽器不支援 3D 畫面，換 Chrome 或 Safari 試試')));
  let drawn = ''; const size = () => { const b = el.getBoundingClientRect(); if (!b.width || !gl) return; W = b.width; H = b.height; gl.size(W, H, dpr()); drawn = ''; paint(); }; const ro = new ResizeObserver(size); ro.observe(el); const unsharp = sharp(size);
  function paint() { if (!W) return; const k = ['face', 'duel', 'end'].includes(phase) && !c.g?.quick ? 'arena' : 'factory', d = Math.min(1.5, dpr()), id = k + W + H + d; if (id === drawn) return; drawn = id; scene(bg, k, W, H, d); el.dataset.scene = k; if (k === 'arena') crowd(fans, W, H * 0.13, d); }
  const col = (p) => COLORS[c.pl(p).c], now = () => c.now();
  const mesh = {}; const M = (k, f) => { const m = mesh[k]; if (m && m.g === gl.gen) return m; const x = gl.mesh(f()); x.g = gl.gen; return (mesh[k] = x); };

  // ---------- 現在的狀態 ----------
  const mine = () => c.g.T.find((T) => T.m.includes(c.you)), watchT = () => { const own = c.g.T.filter((T) => !T.boss); return own[tele % own.length]; }, my = () => mine() || watchT();
  /** 我在這塊磚的哪一邊：0 左、1 右、-1 沒上場 */
  const sideOf = (b) => (!b ? -1 : b.a === c.you ? 0 : b.b === c.you ? 1 : -1);
  const pidOf = (b, s) => (s ? b.b : b.a);
  const locked = (b, s) => b.kind === 'blind' && b.who !== s, chooser = (b, s) => b.kind === 'pick' && b.who === s;
  const TRY = { n: 0, seed: 7, lv: 1, kind: 'plain', get a() { return c.you; }, b: null, who: 0, fit: 0, t: 0, goal: 0, get d() { return c.g?.d; } }, cur = () => (phase === 'team' ? TRY : my()?.blk); // 分組時先給大家試轉的磚塊
  const spots = {}; // pid → { q, n, grab, c, at }
  const live = (b, s) => { const o = spots[pidOf(b, s)]; return o && o.n === b.n ? o : null; };

  // ---------- 手指 ----------
  // 滑哪邊就往哪邊轉，從畫面哪裡開始滑都一樣。原地打轉用左下角的按鈕、滾輪，或兩指一起扭。
  // 按住不動一下下才換成「跟著手機轉」；一開始滑就不理手機的晃動，兩種才不會搶。
  const pts = new Map(); let grab = false, mode = '', downAt = 0, vel = [0, 0], glide = [0, 0], roll = 0, rollV = 0, unit = 60, magnet = true;
  const center = () => { const r = mid.getBoundingClientRect(), s = sideOf(cur()), one = phase === 'team' || s < 0; return [r.left + r.width * (one ? 0.5 : s ? 0.74 : 0.26), r.top + r.height / 2 + (phase === 'team' ? H * 0.1 : 0), unit * 1.45]; };
  const free = () => { const b = cur(); return !!(me && b && !b.fit && !snapAt && !claim && !(phase !== 'team' && locked(b, sideOf(b)))); };
  const push = (q) => { if (free()) me.t = norm(mul(q, me.t)); };
  /** 手指滑了 (x, y) 像素；明顯偏橫或偏直時，幫忙穩住另一個方向 */
  const swipeBy = (x, y) => { const ax = Math.abs(x), ay = Math.abs(y), dx = ax < ay * 0.4 ? x * 0.35 : x, dy = ay < ax * 0.4 ? y * 0.35 : y, d = Math.hypot(dx, dy); if (d) push(rot(dy, dx, 0, d / (unit * 1.25))); return [dy / (unit * 1.25), dx / (unit * 1.25)]; };
  const rollGo = (d) => { if (d && free()) { el.classList.add('touched'); push(rot(0, 0, 1, d * 0.3)); sound.tone(300, 0.05, 'sine', 0.1); glide = [0, 0]; } roll = d ? { d, at: performance.now() } : 0; };
  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return; e.preventDefault(); const t = performance.now(); pts.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t, at: t, far: 0 }); if (pts.size === 1) { grab = true; mode = ''; downAt = t; vel = [0, 0]; glide = [0, 0]; spin = [0, 0, 0, 1]; grabs++; el.classList.add('touched', 'grab'); }
    try { el.setPointerCapture(e.pointerId); } catch { /* 合成事件 */ }
  });
  el.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId); if (!p) return; const x = e.clientX, y = e.clientY, t = performance.now(); p.far = Math.max(p.far, Math.hypot(x - p.x0, y - p.y0));
    if (mode !== 'drag') { if (p.far < (mode === 'tilt' && t - p.t > 200 ? 30 : 5)) return; mode = 'drag'; p.x = x; p.y = y; p.at = t; return; } // 從超過門檻的地方開始算，才不會跳一下
    const o = pts.size === 2 ? [...pts.values()].find((q) => q !== p) : null, dx = x - p.x, dy = y - p.y;
    if (o && Math.abs(o.t - p.t) < 400 && o.far > 8 && p.far > 8) { let d = Math.atan2(y - o.y, x - o.x) - Math.atan2(p.y - o.y, p.x - o.x); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; if (Math.abs(d) < 0.6) push(rot(0, 0, 1, -d)); }
    else { const w = swipeBy(dx, dy), k = Math.max(0.004, (t - p.at) / 1000), m = 1 - Math.exp(-k * 30); vel = vel.map((v, i) => v + (w[i] / k - v) * m); }
    p.x = x; p.y = y; p.at = t;
  });
  const lift = (e) => { const p = pts.get(e.pointerId); if (!pts.delete(e.pointerId) || pts.size) return; grab = false; el.classList.remove('grab'); const v = Math.hypot(...vel); glide = mode === 'drag' && performance.now() - p.at < 70 && v > 1 ? vel.map((q) => q * Math.min(1, 7 / v)) : [0, 0]; }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, lift);
  el.addEventListener('wheel', (e) => { e.preventDefault(); el.classList.add('touched'); push(rot(0, 0, 1, -Math.sign(e.deltaY) * Math.min(0.25, Math.abs(e.deltaY) * 0.0025))); }, { passive: false });
  /** 另一半現在的方向，也就是我要轉成的樣子 */
  const target = (b, s) => { if (phase === 'team') return first(TRY.seed + TRY.goal * 17, 1); const o = live(b, 1 - s); return o ? o.q : first(b.seed, 1 - s, b.lv); };
  /** 每一格：慣性、打轉按鈕、快對上時吸過去，最後讓畫面平滑地跟上 */
  function steer(b, s, t, dt) {
    if (!me) return; if (grab && !mode && motion === 'ok' && t - downAt > 200) { mode = 'tilt'; spin = [0, 0, 0, 1]; buzz(8); }
    if (spin[3] < 0.99999999) { if (grab && mode === 'tilt' && free()) { turnedDeg += (2 * Math.acos(Math.min(1, spin[3])) * 180) / Math.PI; push(spin); if (turnedDeg > 30) { turnedDeg = 0; buzz(4); } } spin = [0, 0, 0, 1]; }
    if (free()) {
      const want = roll && t - roll.at > 180 ? roll.d * 2.4 : 0; rollV += (want - rollV) * (1 - Math.exp(-dt * 16)); if (Math.abs(rollV) > 0.02) push(rot(0, 0, 1, rollV * dt));
      const g = Math.hypot(...glide); if (!grab && g > 0.05) { push(rot(glide[0], glide[1], 0, g * dt)); const k = Math.exp(-dt * 6.5); glide = glide.map((v) => v * k); }
      const hq = target(b, s), e = gap(me.t, hq), busy = (grab && mode === 'drag' && t - Math.max(...[...pts.values()].map((p) => p.at)) < 90 && Math.hypot(...vel) > 1.6) || roll; if (magnet && e > 0.5 && e < reach(b) && !busy) { me.t = toward(me.t, hq, (grab ? 90 : 230) * tug(b) * dt); glide = [0, 0]; }
      if (magnet && phase === 'team' && e < 24 && t - goodAt > 900) { goodAt = t; sound.ok(); buzz(30); pop('對了！', 'k'); do TRY.goal++; while (gap(me.t, target(b, s)) < 80 && TRY.goal % 12); }
    }
    me.q = slerp(me.q, me.t, 1 - Math.exp(-dt * 30));
  }

  // ---------- 換一塊磚 ----------
  function fresh(b, T) {
    key = T.i + '/' + b.n; const s = sideOf(b); me = s >= 0 ? { q: first(b.seed, s, b.lv), t: first(b.seed, s, b.lv) } : null; glide = [0, 0]; vel = [0, 0]; nearK = 0; el.dataset.side = s; his = null; hisQ = null; hold = 0; claim = null; snapAt = 0; snapQ = null; choice = 0; near = false; turnedDeg = 0; wrongAt = 0; spin = [0, 0, 0, 1];
    const K = KINDS[b.kind], boss = s >= 0 && locked(b, s), mate = s >= 0 ? pidOf(b, 1 - s) : null, nm = mate ? c.pl(mate).name : '';
    title.textContent = b.mv ? (b.mv === 'up' ? '拼好就能站起來' : MOVES[b.mv].n) + (b.kind === 'plain' ? '' : `（${K.n}）`) : `${b.part === 5 ? '拼裝甲，多 1 滴血' : '拼出' + PARTS[b.part]}${b.kind === 'plain' ? '' : `（${K.n}）`}`;
    tip.textContent = s < 0 ? (mine() ? '這塊換隊友拼，你看箭頭教他們轉' : c.tv ? `${T.name}正在拼，輪流看每一隊` : '正在看別人玩') : b.kind === 'blind' ? (boss ? `${nm}看不到，你告訴${nm}怎麼轉` : `你看不到，聽${nm}說要怎麼轉`) : b.kind === 'pick' ? (chooser(b, s) ? '你有三塊，只有一塊合得起來' : `${nm}有三塊可以換，幫忙看`) : !mate ? '另一半不會動，把你的轉過去就好' : K.tip;
    const who = (s2) => { const p = pidOf(b, s2); return p ? [h('span.av', { svg: slimeSVG(c.pl(p).c, { hat: c.pl(p).hat }) }), h('b', p === c.you ? '你' : c.pl(p).name), locked(b, s2) ? h('i', '不能動') : b.kind === 'blind' ? h('i', '蒙眼') : ''] : [h('b', '不會動')]; };
    whoL.replaceChildren(...who(0)); whoR.replaceChildren(...who(1)); whoL.classList.toggle('me', s === 0); whoR.classList.toggle('me', s === 1);
    ctl.replaceChildren(meter); if (s >= 0 && chooser(b, s)) { const n = h('b.num', '1 / 3'), go = (d) => { choice = (choice + d + 3) % 3; n.textContent = `${choice + 1} / 3`; sound.pop(); hold = 0; sentAt = 0; wrongAt = 0; }; ctl.append(h('button.btn.sm.alt', { id: 'prev', 'aria-label': '上一塊', onclick: () => go(-1) }, '◀'), n, h('button.btn.sm.alt', { id: 'nextp', 'aria-label': '下一塊', onclick: () => go(1) }, '▶')); }
    // 直播畫面蒙眼的人也看得到，所以跟著遮住
    const veil = c.tv && b.kind === 'blind', blind = veil || (s >= 0 && b.kind === 'blind' && !boss); el.classList.toggle('blind', blind); dark.replaceChildren(...(veil ? [h('span.av', { svg: slimeSVG(c.pl(pidOf(b, b.who)).c, { hat: c.pl(pidOf(b, b.who)).hat, face: 'worry' }).replace('</svg>', BAND + '</svg>') }), h('div', h('h2', `${c.pl(pidOf(b, b.who)).name}被蒙住眼睛了`), h('p', '要靠隊友用講的，教怎麼轉'))] : blind ? [h('span.av', { svg: slimeSVG(c.me.c, { hat: c.me.hat, face: 'worry' }).replace('</svg>', BAND + '</svg>') }), h('div', h('h2', '你被蒙住眼睛了'), h('p', `聽${nm}說要怎麼轉，用手指滑`))] : []));
    if (s >= 0 && (b.kind !== 'plain' || b.mv)) pop(b.kind === 'plain' ? MOVES[b.mv].n + '！' : K.n + '！', 'k'); sound.tone(330, 0.12, 'triangle', 0.16, 0, 520);
  }
  function pop(text, cls = '') { big?.remove(); big = h('div.fpop' + (cls ? '.' + cls : ''), text); el.append(big); const b = big; setTimeout(() => b.remove(), 1100); }
  const click = () => { sound.noise(0.09, 0.6); sound.tone(170, 0.14, 'square', 0.2, 0, 90); [523, 784, 1046].forEach((f, i) => sound.tone(f, 0.22, 'triangle', 0.2, 0.08 + i * 0.07)); buzz([30, 40, 60]); shake = 7; };
  function snap(b) { if (snapAt) return; snapAt = performance.now(); snapQ = [qOf(b, 0), qOf(b, 1)]; click(); pop('合體！'); hint.replaceChildren(); el.classList.remove('blind'); parts.push(...Array.from({ length: 26 }, () => { const a = Math.random() * 6.28, v = 3 + Math.random() * 5; return { x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0.5 + Math.random() * 0.4, s: 0.05 + Math.random() * 0.09, k: Math.floor(Math.random() * 4) }; })); }

  /** 某一邊現在的方向（畫面用） */
  const qOf = (b, s) => (s === sideOf(b) && me ? me.q : (s === 0 ? spots['q' + b.a] : spots['q' + b.b])?.n === b.n ? spots['q' + pidOf(b, s)].q : first(b.seed, s, b.lv));

  // ---------- 判定 ----------
  function judge(b, t, dt) {
    const s = sideOf(b); if (s < 0 || !me || b.fit || claim) return; const o = live(b, 1 - s), hq = target(b, s), err = gap(me.q, hq), T = tol(b), pick = b.kind === 'pick' ? (chooser(b, s) ? choice : o?.c ?? 0) : 0, good = b.kind !== 'pick' || pick === b.ans;
    if (err < T && now() > b.t + 600) {
      if (!near) { near = true; buzz(20); sound.tone(500, 0.1, 'sine', 0.18, 0, 900); }
      if (good) { hold += dt; if (hold > 0.3) { claim = { at: t, n: b.n }; c.act({ k: 'fit', n: b.n, c: pick }); snap(b); } } else if (t - clashAt > 1100) { clashAt = t; wrongAt = t; sound.tone(150, 0.12, 'square', 0.2, 0, 90); buzz([20, 30, 20]); shake = 5; }
    } else { hold = 0; near = err < T + 6 && near; }
    if (b.kind === 'blind' && !locked(b, s) && t > beepAt) { beepAt = t + 90 + Math.max(0, err - T) * 7; sound.tone(err < T + 8 ? 1250 : 880, 0.05, 'square', 0.1); if (err < 70) buzz(10); } // 倒車雷達
  }
  /** 提示：誰該轉、往哪轉 */
  function help(b, T) {
    if (b.fit || snapAt) return null; const s = sideOf(b), age = now() - b.t, bot = (p) => c.s.players.find((q) => q.id === p)?.bot, blind = b.kind === 'blind', mover = blind ? b.who : !b.b ? 0 : bot(b.a) && !bot(b.b) ? 1 : bot(b.b) && !bot(b.a) ? 0 : 1;
    const adv = advice(qOf(b, mover), qOf(b, 1 - mover)), P = pidOf(b, mover), name = P ? c.pl(P).name : '';
    if (s < 0) return mine() ? [adv[0], `跟${name}說：${adv[1]}`] : null;
    if (blind) { if (s === mover) return bot(pidOf(b, 1 - s)) || !pidOf(b, 1 - s) ? [adv[0], `${c.pl(pidOf(b, 1 - s)).name}說：${adv[1]}`] : null; return c.g.phase === 'build' ? [adv[0], `跟${name}說：${adv[1]}`] : null; }
    if (wrongAt && performance.now() - wrongAt < 1600) return ['', '這塊拼不起來，換一塊']; const wait = c.g.phase === 'build' && T.parts < 2 ? 2200 : b.kind === 'gray' || b.kind === 'pick' ? 18000 : 8000;
    if (age < wait) return null; return s === mover ? [adv[0], adv[0] === 'cw' || adv[0] === 'ccw' ? '按左下角的按鈕，' + adv[1] : adv[1]] : ['', `你先不要動，等${name}轉過來`];
  }

  // ---------- 特效：火花、煙、光圈（畫面像素座標）和掉落的零件 ----------
  const fx = [], chunks = []; let slow = 0;
  const add = (t, x, y, o) => { if (fx.length < (slow > 26 ? 60 : 140)) fx.push({ t: FXT[t], x, y, vx: 0, vy: 0, l: 0.5, L: o.l || 0.5, s: 8, gs: 0, g: 0, r: 0, vr: 0, c: [1, 1, 1], a: 1, add: 1, drag: 0, ...o }); };
  const many = (n, f) => { for (let i = 0; i < n; i++) f(i, Math.random(), Math.random()); }, WARM = [[1, 0.95, 0.7], [1, 0.78, 0.25], [1, 0.5, 0.15]];
  /** 噴火花：n 根，速度 v，往 dir 方向散開 spread */
  const sparks = (x, y, n, v, dir = 0, spread = 6.3, cs = WARM) => many(n, (i, p, q) => { const a = dir + (p - 0.5) * spread, w = v * (0.35 + q * 0.9); add('spark', x, y, { vx: Math.cos(a) * w, vy: Math.sin(a) * w, g: 520, l: 0.25 + p * 0.4, s: 13 + q * 13, aim: 1, c: cs[i % cs.length], drag: 1.6 }); });
  const ringAt = (x, y, s, c = [1, 0.95, 0.75], a = 0.9) => add('ring', x, y, { s: s * 0.2, gs: s * 2.6, l: 0.42, c, a }), glowAt = (x, y, s, c = [1, 0.95, 0.8], l = 0.3, a = 0.9) => add('glow', x, y, { s, l, c, a });
  const puff = (x, y, n, dark, s = 12) => many(n, (i, p, q) => add('smoke', x + (p - 0.5) * s, y + (q - 0.5) * 6, { vx: (p - 0.5) * 26, vy: -26 - q * 26, s: s * (0.5 + p * 0.5), gs: s * 1.5, l: 0.9 + q * 0.7, c: dark ? [0.2, 0.17, 0.28] : [0.95, 0.94, 1], a: dark ? 0.62 : 0.5, add: 0, r: p * 6, vr: (q - 0.5) * 2 }));
  /** 零件飛出去：小方塊往外噴，落到地上彈一下再消失 */
  const shed = (x, y, n, cs, away, big = 1) => many(n, (i, p, q) => chunks.push({ x, y, vx: away * (40 + p * 150) + (q - 0.5) * 120, vy: -120 - q * 190, fl: y + H * (0.16 + p * 0.06), s: (3 + q * 5) * big * (i ? 1 : 1.9), c: cs[i % cs.length], ax: [p, q, 1 - p], w: (p - 0.5) * 16, k: p * 6, l: 1.1 + q * 0.7 }));
  function effects(dt, real) {
    slow += (real * 1000 - slow) * 0.03; gl.depth(); gl.pix();
    for (let i = chunks.length - 1; i >= 0; i--) { const p = chunks[i]; if ((p.l -= dt) < 0) { chunks.splice(i, 1); continue; } p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > p.fl && p.vy > 0) { p.y = p.fl; p.vy *= -0.38; p.vx *= 0.6; p.w *= 0.5; } p.k += p.w * dt; const z = p.s * Math.min(1, p.l * 4); gl.draw(M('b' + p.c, () => box(p.c)), trs([p.x, p.y, 0], rot(p.ax[0], p.ax[1], p.ax[2], p.k), [z, -z, z]), { k: 3 }); }
    for (let i = fx.length - 1; i >= 0; i--) { const p = fx[i]; if ((p.l -= dt) < 0) { fx.splice(i, 1); continue; } const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy = p.vy * k + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.s += p.gs * dt; p.r = p.aim ? Math.atan2(p.vy, p.vx) : p.r + p.vr * dt; }
    gl.sprites(fx.map((p) => ({ ...p, a: p.a * Math.min(1, (p.l / p.L) * 1.6) })));
  }

  // ---------- 畫機甲 ----------
  const seamOf = (T, k) => seam(T.i * 91 + k * 7 + 3, 2);
  const HOME = [[-1.5, -0.5, 0.35], [1.5, -0.5, 0.35]];
  /** 招牌姿勢：[左手, 右手, 身體轉幾度, 往前傾]。每一隊照隊名固定一種 */
  const POSES = [[[-1.5, 1.05, 0.1], [1.5, 1.05, 0.1], 0, 0], [[-1.2, -0.75, 0.6], [0.95, 1.95, 0.2], 0.3, 0], [[-1.25, 0.1, -0.35], [0.55, -0.1, 1.7], -0.4, 0.12], [[0.62, -0.25, 1.05], [-0.62, 0.05, 1.05], 0, -0.06], [[-1.7, 0.55, 0.9], [1.7, 0.55, 0.9], 0, 0.2]];
  const poseOf = (T) => (T.boss ? 4 : [...T.name].reduce((a, q) => a + q.codePointAt(0), 0) % 4), back = (k) => { k = Math.max(0, Math.min(1, k)) - 1; return 1 + 2.7 * k ** 3 + 1.7 * k * k; }, mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  function robot(T, r, t, dt) {
    if (r.w < 20 || r.h < 20) return; const g = c.g, n = now(), boss = T.boss, cA = boss ? '#7a2be0' : col(T.m[0]), cB = boss ? '#2c2145' : col(T.m[1] ?? T.m[0]), left = T === my();
    const flying = T === my() && snapAt && g.phase === 'build' && t - snapAt < 1450 && T.blk?.fit ? 1 : 0, P = T.parts - (flying && T.blk.part < 5 ? 1 : 0), arm = T.armor - (flying && T.blk.part === 5 ? 1 : 0), R = (bots[T.i] ??= { pop: P, popAt: 0, arm, fall: 0, smoke: 0, seen: 0 });
    const win = phase === 'end' && g.win.includes(T.i), down = T.down || (phase === 'end' && !win && g.win.length), duel = ['face', 'duel', 'end'].includes(phase) && !g.quick, life = duel && T.max ? T.hp / T.max : 1, hurt = down || life < 0.36 ? 2 : life < 0.7 ? 1 : 0; R.fall += ((down ? 1 : 0) - R.fall) * Math.min(1, dt * 5);
    const inh = g.hits.find((q) => q.to === T.i && q.st && n - q.t < 700), hitK = inh ? 1 - (n - inh.t) / 700 : 0, out = g.hits.find((q) => q.from === T.i && !q.st && n < q.t), late = out ? out.t - n : 0, ch = out ? Math.min(1, (n - out.t0 - 900) / 600) : 0, away = out && late < 480;
    // 出場：照順序一隊一隊擺姿勢，鏡頭推近
    const turnAt = 500 + g.T.indexOf(T) * Math.min(1100, 3400 / g.T.length), pt = phase === 'face' ? t - phaseAt - turnAt : -1, show = pt > 0 ? back(pt / 320) : 0, pk = win ? 0.5 + 0.5 * Math.min(1, back((t - phaseAt - 500) / 400)) * (t - phaseAt > 500 ? 1 : 0) : show, zoom = pt > 0 && pt < 900 ? Math.sin(Math.min(1, pt / 900) * Math.PI) * 0.16 : 0;
    const ko = phase === 'end' && T.down && !win ? Math.min(1, (t - phaseAt) / 1300) : 1, close = zoom + (ko < 1 ? Math.sin(ko * Math.PI) * 0.22 : 0), sh = Math.min(r.w / 4.6, r.h / 5); if (P > 0) { gl.pix(); gl.sprites([{ x: r.x + r.w / 2 + sh * 0.1, y: r.y + r.h / 2 + sh * 2.02, s: sh * 1.75, sx: 1, sy: 0.26, t: FXT.glow, c: [0.06, 0.04, 0.16], a: 0.75 }]); }
    const u = gl.lens(r, 4.6 * (1 - close), 5 * (1 - close), 0.12, 0.3), X = (x) => r.x + r.w / 2 + x * u, Y = (y) => r.y + r.h / 2 - y * u, SA = seamOf(T, 1);
    if (pt > 0 && !R.posed) { R.posed = 1; ringAt(X(0), Y(-0.2), r.h * 0.5); sparks(X(0), Y(-1.9), 16, 230, -1.57, 2.6); puff(X(-0.9), Y(-2), 2, 0, 16); puff(X(0.9), Y(-2), 2, 0, 16); shake = 5; sound.tone(boss ? 90 : 150, 0.3, 'square', 0.22, 0, boss ? 55 : 300); sound.noise(0.12, 0.35); cards[T.i]?.classList.add('mfpose'); } if (phase !== 'face') R.posed = 0;
    if (P > R.pop) { R.pop = P; R.popAt = t; const y = [-1.9, -0.5, -0.5, -0.5, 1][P - 1], x = [0, 0, -1.5, 1.5, 0][P - 1]; sparks(X(x), Y(y), 14, 170); glowAt(X(x), Y(y), u * 1.3); puff(X(x), Y(y), 3, 0, 11); } if (arm > R.arm) { sparks(X(0), Y(0.2), 14, 170); ringAt(X(0), Y(0), u * 1.6, [0.55, 0.9, 1]); } R.arm = arm;
    if (inh && inh.id !== R.seen) { R.seen = inh.id; const d = left ? -1 : 1; if (inh.st === 'hit') { glowAt(X(0), Y(0), u * 2.1, [1, 0.75, 0.35], 0.22, 1); ringAt(X(0), Y(0), r.h * 0.45, [1, 0.7, 0.35]); sparks(X(-d * 0.6), Y(0.1), 20, 300, left ? Math.PI : 0, 2.4); shed(X(0), Y(0.4), 4 + (inh.n || 1) * 3, [cA, cB, '#4a4466', '#ffd23f'], d, u / 22); puff(X(0), Y(0.4), 4, 1, 14); } else { ringAt(X(-d * 1.1), Y(-0.1), r.h * 0.42, [0.55, 0.92, 1]); sparks(X(-d * 1.2), Y(-0.1), 16, 260, left ? 0 : Math.PI, 2.6, [[0.6, 0.95, 1], [1, 1, 1]]); } }
    const rate = down ? 7 : hurt === 2 ? 5 : hurt ? 1.6 : 0; if (rate && slow < 30 && Math.random() < rate * dt) puff(X(hurt > 1 ? -0.4 : 0.6), Y(down ? -0.4 : 0.9), 1, 1, 11); if (hurt === 2 && Math.random() < dt * 1.3) sparks(X((Math.random() - 0.5) * 1.6), Y(0.2), 5, 120);
    const ps = Math.max(0, 1 - (t - R.popAt) / 350), bob = Math.sin(t / 420 + T.i * 2) * 0.05, jump = win ? Math.abs(Math.sin(t / 190)) * 0.4 : pt > 0 && pt < 300 ? Math.sin((pt / 300) * Math.PI) * 0.45 : 0, po = POSES[poseOf(T)], f = R.fall, yaw = (left ? 0.42 : -0.42) * (1 - pk * 0.6) + po[2] * pk + (win ? Math.sin(t / 380) * 0.25 : 0), droop = hurt === 2 && !down ? 0.12 : 0;
    const q0 = mul(rot(0, 1, 0, yaw), mul(rot(1, 0, 0, po[3] * pk + droop), rot(0, 0, 1, (inh?.st === 'hit' ? Math.sin(t / 28) * 0.16 * hitK : 0) + f * (left ? 0.25 : -0.25)))), y0 = jump - 0.05 - f * 0.45, x0 = inh?.st === 'hit' ? (left ? -1 : 1) * 0.35 * hitK : 0;
    const glow = inh?.st === 'hit' ? [1, 0.25, 0.2, 0.55 * hitK] : down ? [0.3, 0.28, 0.36, 0.5 * f] : pt > 0 && pt < 260 ? [1, 1, 0.9, 0.5 * (1 - pt / 260)] : win ? [1, 1, 0.8, 0.08 + 0.07 * Math.sin(t / 90)] : null;
    const put = (m, p, z, q = null, extra = {}) => { const v = apply(q0, p), sc = Array.isArray(z) ? z : [z, z, z]; gl.draw(m, trs([v[0] + x0, v[1] + y0, v[2]], q ? mul(q0, q) : q0, sc), { k: 1 / Math.min(1, (sc[0] + sc[1]) / 1.6) * 0.8, glow, ...extra }); }, grow = (i) => (P - 1 === i ? 1 + ps * 0.5 : 1);
    const L = (k, w = 0) => M('r' + T.i + k + w + cA + cB, () => limb(k, SA, cA, cB, T.name, w)), dark = M('b#4a4466', () => box('#4a4466')), foot = [0.44, 0.34, 0.58].map((v) => v * grow(0));
    if (P > 0) { put(L('foot'), [-0.55, -1.85 + f * 0.1, 0.1], foot, rot(0, 1, 0, f - pk * 0.25)); put(L('foot'), [0.55, -1.85 + f * 0.1, 0.1], foot, rot(0, 1, 0, -f + pk * 0.25)); } else put(dark, [0, -2.05, 0], [1.1, 0.06, 0.7], null, { a: 0.45 });
    if (P > 1) put(L('body', hurt), [0, -0.55 + bob - f * 0.35, 0], [0.98, 0.86, 0.7].map((v) => v * grow(1)));
    const hand = (i) => { const w = Math.sin(t / 420 + T.i * 2 + i) * 0.05, a = mix3(HOME[i], po[i], pk), z = i ? ch : 0; return [a[0] + (i ? 1 : -1) * f * 0.1 + (z > 0 ? Math.sin(t / 22) * 0.05 * z : 0), a[1] + w * 2 - f * 0.95 - droop + z * 0.35, a[2] - z * 0.8]; };
    for (const i of [0, 1]) if (P > 2 + i && !(i && away)) { const p = hand(i), sh = [i ? 1.12 : -1.12, 0 - f * 0.35, 0.05]; if (P > 1) for (const k of [0.34, 0.66]) put(dark, mix3(sh, p, k), 0.15, null, { k: 3 }); put(L('hand'), p, (0.42 + (i ? ch * 0.16 : 0)) * grow(2 + i), rot(0, 0, 1, (i ? -1 : 1) * f * 1.2 + (p[1] > 0.4 ? (i ? -1 : 1) * Math.PI * 0.94 : 0)), i && ch > 0 ? { glow: [1, 0.75, 0.1, 0.35 * ch] } : {}); if (i && ch > 0.6 && Math.random() < dt * 16) sparks(X(p[0] + x0), Y(p[1]), 1, 90); }
    const hy = 0.92 + bob * 1.4 - f * 0.7 - droop; if (P > 4) { put(L('head'), [f * 0.5, hy, 0.05], [0.72, 0.56, 0.6].map((v) => v * grow(4)), rot(0, 0, 1, -f * 0.5)); if (P > 1) { const e = down ? 0.12 : 0.6 + 0.4 * Math.sin(t / (hurt === 2 ? 70 : 260)); put(M('b#8fe9ff', () => box('#8fe9ff')), [0, -0.51 + bob - f * 0.35, 0.8], [0.27, 0.2, 0.03], null, { flat: 1, glow: down ? [0.2, 0.18, 0.28, 0.9] : hurt === 2 ? [1, 0.25, 0.25, 0.5 + 0.5 * e] : [1, 1, 1, e * 0.45], k: 0.1 }); } }
    if (arm > 0) put(M('b' + cA, () => box(cA)), [-1.12, 0.62 + bob, 0], [0.36, 0.16, 0.5]); if (arm > 1) put(M('b' + cB, () => box(cB)), [1.12, 0.62 + bob, 0], [0.36, 0.16, 0.5]); if (arm > 2) put(M('b#ffd23f', () => box('#ffd23f')), [0, 0.02 + bob, 0.86], [0.5, 0.1, 0.1]);
    const fc = down || (inh?.st === 'hit' && hitK > 0.25) ? 2 : win ? 3 : duel ? 1 : 0; if (P > 1) { const on = P > 4, m = M('f' + fc, () => card(fc / 4, 0.501, (fc + 1) / 4, 0.749)); put(m, on ? [f * 0.5, hy - 0.02, 0.05 + 0.64] : [0, -0.5 + bob, 0.86], on ? 0.46 : 0.6, on ? rot(0, 0, 1, -f * 0.5) : null, { flat: 1, glow: null }); }
    if (inh?.st === 'block') { const m = M('b#8fe9ff', () => box('#8fe9ff')); put(m, [left ? 1.2 : -1.2, -0.2, 1.1], [0.09, 1.5 * (1.1 - hitK * 0.2), 1.1], null, { a: 0.65 * hitK, glow: [0.6, 0.95, 1, 0.7] }); }
  }
  const bots = {}, parts = [], resolved = new Set(); let burst = 0; const halo = [];

  // ---------- 畫兩半磚塊 ----------
  function block(b, T, t, dt, r) {
    const s = sideOf(b), kind = b.kind, ck = kind === 'pick' ? (s >= 0 && chooser(b, s) ? choice : live(b, b.who)?.c ?? 0) : 0, set = kind === 'pick' ? choices(b.seed, b.lv, b.ans) : null, S = (i) => (set && b.who === i ? set[ck] : seam(b.seed, b.lv));
    let qa = qOf(b, 0), qb = qOf(b, 1); const err = gap(qa, qb), th = tol(b), T0 = snapAt ? (t - snapAt) / 1000 : -1, sx = (shake > 0 ? (Math.random() - 0.5) * shake * 0.03 : 0);
    let k = Math.max(0, Math.min(1, 1 - (err - th) / 75)) ** 1.5 * 0.72, scale = 1, pos = [0, 0, 0], extra = [0, 0, 0, 1], glow = null; let avg = slerp(qa, qb, 0.5); if (apply(avg, [1, 0, 0])[0] < 0) k = Math.min(k, 0.3);
    nearK += ((near && !snapAt && s >= 0 ? 1 : 0) - nearK) * (1 - Math.exp(-dt * 12)); if (nearK > 0.01 && !snapAt) { qa = slerp(qa, avg, 0.55 * nearK); qb = slerp(qb, avg, 0.55 * nearK); } if (near && !snapAt && s >= 0) { glow = [1, 1, 1, 0.12 + 0.1 * Math.sin(t / 45)]; }
    if (T0 >= 0) { avg = slerp(snapQ[0], snapQ[1], 0.5); const e = Math.min(1, T0 / 0.2), z = e * e * (2.4 * e - 1.4); qa = slerp(snapQ[0], avg, Math.min(1, e * 1.3)); qb = slerp(snapQ[1], avg, Math.min(1, e * 1.3)); k = 0.72 + 0.28 * z; const fl = Math.max(0, 1 - Math.abs(T0 - 0.24) / 0.22); glow = [1, 1, 1, fl * 0.85]; scale = 1 + 0.16 * Math.max(0, Math.sin(Math.min(1, Math.max(0, T0 - 0.2) / 0.3) * Math.PI)); extra = rot(0.15, 1, 0, Math.max(0, T0 - 0.3) * 4.5);
      if (T0 > 0.85) { const u = Math.min(1, (T0 - 0.85) / 0.55), v = u * u; const d = goal(r); pos = [d[0] * v, d[1] * v + Math.sin(u * Math.PI) * 0.6, 0]; scale *= 1 - 0.78 * v; } if (T0 > 1.42) return; }
    if (T0 >= 0.17 && !burst) { burst = 1; const x = r.x + r.w / 2, y = r.y + r.h / 2, q = apply(avg, [0, 1, 0]), a = Math.atan2(-q[1], q[0]); glowAt(x, y, unit * 2.6, [1, 0.96, 0.82], 0.32, 1); ringAt(x, y, unit * 2.4); ringAt(x, y, unit * 1.5, [1, 0.8, 0.35]); sparks(x, y, 24, unit * 6.5, a, 1); sparks(x, y, 24, unit * 6.5, a + Math.PI, 1); many(5, (i, u, v) => add('star', x + (u - 0.5) * unit * 3, y + (v - 0.5) * unit * 2.6, { s: 9 + u * 12, l: 0.35 + v * 0.35, vr: 2, c: [1, 0.97, 0.8] })); } if (T0 < 0) burst = 0;
    if (T0 > 0.95 && T0 < 1.4 && Math.random() < dt * 40) { const d = goal(r), u = Math.min(1, (T0 - 0.85) / 0.55) ** 2; add('star', r.x + r.w / 2 + d[0] * u * unit, r.y + r.h / 2 - d[1] * u * unit, { s: 8, l: 0.35, c: [1, 0.9, 0.5] }); }
    const ax = Math.min(0.5 + 0.5 * (1 - k / 0.72 * 0.62), 1), D = 1.62, sep = (q, sgn) => { const v = apply(q, [sgn * 0.5, 0, 0]), z = T0 >= 0 ? 1 : 1 + 0.5 * (1 - k); return [sgn * D * (1 - k) + v[0] * z * k, v[1] * z * k, v[2] * z * k]; }; void ax;
    const only = phase === 'team', sym = kind === 'gray' && T0 < 0.2 ? 0 : 1, hidden = el.classList.contains('blind');
    if (T0 < 0 && !hidden) for (const i of [0, 1]) { if (only && i !== s) continue; const v = only ? [0, 0] : [(i ? 1 : -1) * D * (1 - k), 0]; halo.push({ x: r.x + r.w / 2 + v[0] * unit, y: r.y + r.h / 2 + unit * 0.1, s: unit * 1.9, t: FXT.glow, c: near ? [1, 0.95, 0.7] : [0.75, 0.72, 1], a: near ? 0.5 : 0.2, add: 1 }); } gl.sprites(halo); halo.length = 0; unit = gl.lens(r, 6.4, 3.4, 0.16, 0.34);
    for (const i of [0, 1]) {
      const p = pidOf(b, i), q = i ? qb : qa, C = p ? col(p) : '#6d7890', m = M(`h${b.seed}/${b.lv}/${i}/${set && b.who === i ? ck : ''}/${C}`, () => half(S(i), i, C)); if (only && i !== s) continue; if (hidden && T0 < 0) continue;
      let v = only ? [0, 0, 0] : sep(q, i ? 1 : -1); const pull = i === s && grab && T0 < 0 ? 1.05 : 1; if (wrongAt && t - clashAt < 260) v = [v[0] + (i ? 1 : -1) * Math.sin((t - clashAt) / 260 * Math.PI) * 0.35, v[1], v[2]];
      const c0 = apply(mul(extra, q), [i ? -0.5 : 0.5, 0, 0]), w = T0 >= 0.3 ? apply(extra, v) : v; gl.draw(m, trs([(w[0] + c0[0] * scale) * (T0 > 0.85 ? scale : 1) + pos[0] + sx, (w[1] + c0[1] * scale) * (T0 > 0.85 ? scale : 1) + pos[1], w[2] + c0[2] * scale], mul(extra, q), scale * pull), { glow: glow || (i === s && grab ? [1, 1, 1, 0.07] : locked(b, i) ? [0.45, 0.42, 0.6, 0.35] : null), sym });
    }
  }
  /** 小圖：我的半塊要轉成什麼樣子（隊友一動，它就跟著動，所以要喊「你不要動」） */
  function goalPic(b, s, r) {
    gl.depth(); gl.lens(r, 2.95, 2.95, 0.16, 0.26); const q = target(b, s), p = pidOf(b, s), C = p ? col(p) : '#6d7890', o = apply(q, [s ? -0.5 : 0.5, 0, 0]), set = b.kind === 'pick' && b.who === s; if (set) return;
    gl.draw(M(`h${b.seed}/${b.lv}/${s}//${C}`, () => half(seam(b.seed, b.lv), s, C)), trs(o, q, 1), { k: 1.7, sym: b.kind === 'gray' ? 0 : 1 });
  }
  /** 我們的機甲在鏡頭座標的哪裡，合好的磚塊往那邊飛 */
  const goal = (r) => { const b = fl.querySelector('.tcb')?.getBoundingClientRect(); return b ? [(b.left + b.width / 2 - r.x - r.w / 2) / unit, -(b.top + b.height / 2 - r.y - r.h / 2) / unit] : [0, 0]; };
  const rect = (e) => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };

  function fists(t) { // 飛過畫面的拳頭
    const n = now(); for (const q of c.g.hits) { const late = q.t - n; if (q.st || late > 480 || late < -400) continue; const A = c.g.T[q.from], a = cards[q.from] && rect(cards[q.from].firstChild), b = cards[q.to] && rect(cards[q.to].firstChild); if (!a || !b) continue; const k = Math.min(1, 1 - late / 480), e = k * k, x = a.x + a.w / 2 + (b.x + b.w / 2 - a.x - a.w / 2) * e, y = a.y + a.h * 0.55 + (b.y - a.y + (b.h - a.h) * 0.55) * e - Math.sin(e * Math.PI) * H * 0.16;
      if (late > 0) { add('smoke', x, y, { s: 9, gs: 26, l: 0.4, c: [1, 0.6, 0.25], a: 0.5, add: 1, r: t }); add('spark', x, y, { vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160, g: 300, l: 0.3, s: 14, aim: 1, c: WARM[1] }); }
      gl.lens({ x: x - 60, y: y - 60, w: 120, h: 120 }, 4, 4, 0); const cA = A.boss ? '#7a2be0' : col(A.m[0]), cB = A.boss ? '#2c2145' : col(A.m[1] ?? A.m[0]); gl.draw(M('r' + A.i + 'hand0' + cA + cB, () => limb('hand', seamOf(A, 1), cA, cB, A.name)), trs([0, 0, 0], mul(rot(0, 0, 1, t / 90), rot(0, 1, 0, t / 120)), 0.95 + q.dmg * 0.2), { glow: [1, 0.7, 0.1, 0.25] }); }
  }

  // ---------- 每一格 ----------
  const stop = loop(() => {
    const t = performance.now(), dt = Math.min(0.05, (t - prev) / 1000); prev = t; const g = c.g; if (!g || !gl || !W) return; const T = my(), b = cur(), s = sideOf(b);
    steer(b, s, t, dt);
    if (b && me && b.kind === 'slip' && !grab && !b.fit && !snapAt && hold === 0 && phase !== 'team') { const a = first(b.seed + 3, s); push(rot(a[0], a[1], a[2], dt * 0.5)); }
    if (b && phase !== 'team') for (const i of [0, 1]) { const p = pidOf(b, i); if (!p || p === c.you) continue; const o = live(b, i), d = (spots['q' + p] ??= { n: 0, q: null }); if (d.n !== b.n) { d.n = b.n; d.q = first(b.seed, i, b.lv); } if (o) d.q = slerp(d.q, o.q, 1 - Math.exp(-dt * 15)); }
    if (b && me && phase !== 'team') { if (!locked(b, s) || !b.fit) { const q = pack(me.q).join() + choice; if (t - sentAt > (q !== sentQ ? 66 : 500)) { sentAt = t; sentQ = q; c.fast([Math.round(now()), ...pack(me.q), b.n, grab ? 1 : 0, choice]); } } judge(b, t, dt); if (claim && !b.fit && t - claim.at > 1500) { claim.at = t; c.act({ k: 'fit', n: b.n, c: choice }); } }
    shake = Math.max(0, shake - dt * 30); hud(g, T, b, t);
    const can = free(), hid = el.classList.contains('blind'), showAim = can && !hid && s >= 0; el.classList.toggle('can', can); el.classList.toggle('aimed', showAim); if (b && phase !== 'team' && !hid) { const e = gap(qOf(b, 0), qOf(b, 1)), v = b.fit ? 1 : Math.max(0, Math.min(1, 1 - (e - tol(b)) / 110)); meter.firstChild.style.transform = `scaleX(${v.toFixed(3)})`; meter.dataset.on = v > 0.97 ? 2 : v > 0.72 ? 1 : 0; }
    const vt = phase === 'end' && t - phaseAt < 1100 && g.T.some((q) => q.down) ? dt * 0.3 : dt; if (!gl.clear()) return; if (phase !== 'team') for (const [i, e] of Object.entries(cards)) robot(g.T[i], rect(e.firstChild), t, vt); const r = rect(mid); if (phase === 'team') { r.y += H * 0.13; r.h *= 0.92; } if (b && (phase === 'team' || phase === 'build' || phase === 'duel')) { gl.depth(); unit = gl.lens(r, 6.4, 3.4, 0.16, 0.34); block(b, T, t, dt, r); bits(dt); if (showAim) goalPic(b, s, rect(aim)); } if (g.phase === 'duel') { gl.depth(); fists(t); } effects(vt, dt);
  });
  function bits(dt) { for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; if ((p.l -= dt) < 0) { parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 7 * dt; gl.draw(M('b' + TILE[p.k][0], () => box(TILE[p.k][0])), trs([p.x, p.y, 1.4], rot(1, p.k, 1, p.l * 9), p.s), { k: 3 }); } }

  // ---------- 文字介面 ----------
  let cards = {}, sig = '', hs = '', ws = '', cs = -1, vig = '';
  function hud(g, T, b, t) {
    const n = now(), len = { build: g.quick ? QUICK : BUILD, duel: DUEL }[phase], left = g.until - n; if (len) { bar(tb, left / (g.first != null && phase === 'build' ? 25000 : len)); const q = secs(left); if (q !== cs) { cs = q; clock.textContent = q; if (q <= 5 && q > 0) sound.tick(); } }
    const hp = b && phase !== 'team' ? help(b, T) : null, j = hp ? hp.join() : ''; if (j !== hs) { hs = j; el.dataset.adv = hp?.[0] && free() ? hp[0] : ''; hint.replaceChildren(...(hp ? [hp[0] ? h('i', { svg: arrow(hp[0]) }) : '', h('b', hp[1])] : [])); }
    const inc = g.phase === 'duel' ? g.hits.find((q) => q.to === T.i && !q.st && n < q.t) : null; el.classList.toggle('danger', !!inc); if (inc) { if (warnId !== inc.id) { warnId = inc.id; warn.replaceChildren(h('b', `${g.T[inc.from].name}出拳！`), h('span', '趕快拼好就能擋住'), h('i')); sound.alarm(); buzz([60, 40, 60]); } warn.lastChild.style.transform = `scaleX(${Math.max(0, (inc.t - n) / (inc.t - inc.t0))})`; }
    const wt = phase === 'build' && g.first != null ? `${g.T[g.first].name}拼完了` : phase === 'duel' && n > g.t0 + HEAT2 ? '每拳多扣 2 滴血' : phase === 'duel' && n > g.t0 + HEAT ? '每拳多扣 1 滴血' : ''; if (wt !== ws) { ws = wt; clock.parentElement.dataset.note = wt; }
    if (over.bar) bar(over.bar, (T?.menu?.until - n) / 7000); if (over.cd) { const q = secs(g.until - n); if (over.cd.q !== q) { over.cd.q = q; over.cd.textContent = q; } }
    for (const q of g.hits) if (q.st && !resolved.has(q.id)) { resolved.add(q.id); if (n - q.t < 1500) { const e = cards[q.to]; if (q.st === 'block') { sound.tone(1300, 0.3, 'triangle', 0.25, 0, 700); sound.noise(0.1, 0.3); } else { sound.boom(); } if (e) { const f = h('span.fdmg' + (q.st === 'block' ? '.bk' : ''), q.st === 'block' ? '擋住了！' : '-' + q.n); e.append(f); setTimeout(() => f.remove(), 1100); } if (q.to === T.i) { shake = q.st === 'block' ? 6 : 16; if (q.st === 'hit') { buzz([120, 50, 120]); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); } } } }
  }
  function teamCards() {
    const g = c.g, T0 = my(), k = JSON.stringify([g.T.map((T) => [T.hp, T.max, T.parts, T.armor, T.down, T.m, T.menu ? 1 : 0]), phase, T0?.i, c.s.players.map((p) => p.c + p.name + p.on)]); if (k === sig) return; sig = k;
    const make = (T) => { let e = cards[T.i]; if (!e) { e = h('div.tc', h('div.tcb'), h('div.tcn')); cards[T.i] = e; } const duel = ['face', 'duel', 'end'].includes(phase) && !g.quick; e.classList.toggle('down', T.down); e.children[1].replaceChildren(h('b', T.name), h('div.tcm', T.m.map((p) => h('span.av', { svg: slimeSVG(c.pl(p).c, { hat: c.pl(p).hat, face: T.down ? 'dead' : 'happy' }) })), T.boss ? h('small', '電腦') : ''), duel ? h('div.pips', Array.from({ length: T.max }, (_, i) => h('i' + (i < T.hp ? '.on' : '')))) : h('div.pips.p', Array.from({ length: g.need }, (_, i) => h('i' + (i < T.parts ? '.on' : ''))), Array.from({ length: T.armor }, () => h('i.ar')))); return e; };
    cards = Object.fromEntries(Object.entries(cards).filter(([i]) => g.T[i])); const mineC = make(T0), rest = g.T.filter((T) => T !== T0).map(make); if (fl.firstChild !== mineC || fl.children.length !== 1) fl.replaceChildren(mineC); if (rest.length !== fr.children.length || rest.some((e, i) => fr.children[i] !== e)) fr.replaceChildren(...rest); fr.dataset.n = rest.length;
  }
  function overlay() {
    const g = c.g, T = my(), M2 = T?.menu, k = phase + (M2 ? 'm' + M2.until : ''); if (over.k === k) return; over.k = k; over.bar = null; over.cd = null; over.className = 'mfover';
    const av = (p, o = {}) => h('span.av.hop', { svg: slimeSVG(c.pl(p).c, { hat: c.pl(p).hat, face: 'joy', ...o }) });
    if (phase === 'team') {
      const has = mine(), mates = has ? T.m.filter((p) => p !== c.you) : []; over.classList.add('tm'); over.cd = h('b.num.mfcd'); const how = c.tv ? '一個人轉半塊，兩邊圖案對齊就會拼起來' : '用手指滑，轉成左上角的樣子';
      over.replaceChildren(h('div.ftm', h('div.row', T.m.map((p) => av(p))), h('h2', has ? (mates.length ? `你和${mates.map((p) => c.pl(p).name).join('、')}一隊` : '你一個人一隊') : T.name), h('p', `你們的機器人叫「${T.name}」`)), h('p.fhow', h('b', how)), over.cd);
    } else if (phase === 'face') {
      const own = mine(), more = !own ? '' : own.parts < 5 ? '。你們沒拼完，血比較少' : own.armor ? `。你們有裝甲，多 ${own.armor} 滴血` : ''; over.classList.add('vs'); over.replaceChildren(h('h1', '機器人開打！'), h('p', '把對方的血打光就贏' + more)); sound.go();
    } else if (M2 && mine()) {
      over.classList.add('menu'); over.bar = timerBar(); const kd = { jab: '方塊好拼', heavy: my().m.filter((q) => c.pl(q).on).length > 1 ? { blind: '要一人蒙眼拼' }[M2.k] || '要拼' + KINDS[M2.k].n : '方塊比較難拼', fix: MORE ? '滑溜溜' : '方塊比較難拼' };
      over.replaceChildren(h('h2', '接下來要做什麼？'), h('div.moves', ['jab', 'heavy', 'fix'].map((v) => h('button.mfmv', { 'data-mv': v, disabled: v === 'fix' && !M2.fix, onclick: () => { sound.ok(); c.act({ k: 'mv', v }); } }, h('i', { svg: `<svg viewBox="0 0 100 100">${MOVE_ICON[v]}</svg>` }), h('b', MOVES[v].n), h('span', MOVES[v].d), h('small', v === 'fix' && !M2.fix ? '血是滿的，不用修' : kd[v])))), over.bar); sound.tone(520, 0.1, 'triangle', 0.16);
    } else if (phase === 'end') {
      const w = g.win.map((i) => g.T[i]), ok = w.some((q) => q.m.includes(c.you)); over.classList.add('vs'); over.replaceChildren(h('h1', !w.length ? '時間到！' : w.length > 1 ? '平手！' : g.quick ? `${w[0].name}最先拼完！` : `${w[0].name}打贏了！`), h('p', mine() ? (ok ? '恭喜，你們贏了' : '你們輸了，再玩一場吧') : '')); if (ok) { confetti(80); sound.win(); } else sound.bad();
    } else over.replaceChildren();
  }

  const spinTV = setInterval(() => { if (!c.g || mine()) return; for (let i = 0; i < 4; i++) { tele++; if (watchT()?.blk?.kind !== 'blind') break; } key = ''; api.update(c); }, 9000);
  const api = {
    fast(f) { for (const [p, d] of Object.entries(f)) if (Array.isArray(d) && d.length >= 8 && p !== c.you) { if (spots[p] && spots[p].at > d[0]) continue; spots[p] = { at: d[0], q: unpack(d.slice(1, 5)), n: d[5], grab: d[6], c: d[7] }; } },
    event(m, x) { c = x; const T = c.g?.T?.[m.T]; if (m.k === 'fit' && T && T !== my()) { sound.tone(600, 0.1, 'triangle', 0.12, 0, 900); const e = cards[m.T]; if (e) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } } if (m.k === 'first' && T) { toast(T === my() ? '你們最先拼完！繼續拼裝甲可以多加血' : `${T.name}拼完了，剩 25 秒！`); sound.alarm(); } if (m.k === 'down' && T) { sound.boom(); toast(T === my() ? now() > c.g.t0 + HEAT2 ? '你們被打倒了！' : '你們被打倒了！快拼好站起來' : `${T.name}被打倒了`); } if (m.k === 'up' && T) { sound.ok(); toast(`${T.name}又站起來了！`); } },
    update(x) {
      c = x; const g = c.g; if (!g?.T) return; const ph = g.phase; if (ph !== phase) { phase = ph; phaseAt = performance.now(); paint(); el.dataset.ph = ph; el.classList.toggle('wide', ph === 'face' || ph === 'end'); if (ph === 'team') { me = { q: first(7, 0), t: first(7, 0) }; el.dataset.side = 't'; } if (ph === 'build') { sound.go(); } hint.replaceChildren(); hs = ''; if (ph === 'end' || ph === 'face') { me = null; key = ''; el.classList.remove('blind', 'danger'); } }
      const T = my(), b = T?.blk; teamCards(); if (ph === 'build' || ph === 'duel') { if (b && T.i + '/' + b.n !== key) { for (const k of Object.keys(mesh)) if (k[0] === 'h') { gl?.free(mesh[k]); delete mesh[k]; } fresh(b, T); } if (b?.fit && !snapAt && now() - b.fit < 1500) snap(b); if (!b) { me = null; key = ''; title.textContent = T?.down ? '你們被打倒了' : ''; tip.textContent = T?.down ? now() > g.t0 + HEAT2 ? '站不起來了，看別隊打完' : '等一下拼好一塊就能站起來' : ''; whoL.replaceChildren(); whoR.replaceChildren(); ctl.replaceChildren(); el.classList.remove('blind'); } } overlay();
    },
    destroy() { stop(); clearInterval(spinTV); ro.disconnect(); unsharp(); gl?.close(); delete window.__fit; },
  };
  window.__fit = { get me() { return me; }, set q(v) { if (me) me.q = me.t = v; }, set magnet(v) { magnet = v; }, still() { glide = [0, 0]; rollV = 0; }, get target() { const b = cur(); return b && target(b, sideOf(b)); }, get g() { return c.g; }, get you() { return c.you; }, get choice() { return choice; }, get hold() { return hold; }, qOf, center, get motion() { return motion; } };
  return api;
}
fit.prepareLabel = '準備好了';
fit.prepare = async () => {
  const D = window.DeviceOrientationEvent; try { if (!D) throw 0; if (D.requestPermission && (await D.requestPermission()) !== 'granted') throw 0; removeEventListener('deviceorientation', onTilt); lastQ = null; addEventListener('deviceorientation', onTilt); await new Promise((r) => setTimeout(r, 500)); if (motion !== 'ok') throw 0; return ''; } catch { if (motion !== 'ok') motion = 'no'; return ''; }
};
