import { h, slimeSVG, sound, buzz, loop, confetti, toast, COLORS } from '../ui.js';
import { timerBar, bar, secs } from './common.js';
import { layer } from '../stage.js';
import { GL3, voxels, card, trs, hex } from '../gl3.js';
import { mul, inv, norm, rot, apply, slerp, gap, toward, advice, tol, seam, choices, first, pack, unpack, KINDS } from '../fit-sim.js';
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

// ---------- 貼圖：上排四種圖案，下排機甲的表情 ----------
const TILE = [['#ff5563', '紅心'], ['#ffc21f', '黃星'], ['#3b86ff', '藍月'], ['#27b980', '綠閃電']];
function atlas() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024; const g = cv.getContext('2d'), P = (d) => new Path2D(d);
  const SH = ['M50 86C8 56 10 22 32 18c10-1 16 6 18 12 2-6 8-13 18-12 22 4 24 38-18 68z', 'M50 10l12 27 29 3-22 20 7 29-26-15-26 15 7-29L9 40l29-3z', 'M62 12a40 40 0 1 0 26 56A34 34 0 0 1 62 12z', 'M58 6L20 56h24l-8 38 42-54H52z'];
  TILE.forEach(([c], i) => { g.save(); g.translate(i * 256, 0); g.fillStyle = c; g.fillRect(0, 0, 256, 256); g.translate(20, 20); g.scale(2.16, 2.16); g.fillStyle = '#fff'; g.fill(P(SH[i])); g.restore(); });
  const eye = (x, y, r) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#1c1430'; g.beginPath(); g.arc(x + 4, y + 4, r * 0.55, 0, 7); g.fill(); }, st = (d, w = 16, c = '#1c1430') => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(P(d)); };
  const F = [() => { eye(78, 110, 40); eye(178, 110, 40); st('M92 190q36 26 72 0'); }, () => { eye(78, 118, 40); eye(178, 118, 40); st('M34 58l66 34M222 58l-66 34', 20); g.fillStyle = '#fff'; g.fillRect(82, 178, 92, 36); st('M82 178h92v36H82zM112 178v36M144 178v36', 9); }, () => { st('M48 80l60 60M108 80l-60 60M148 80l60 60M208 80l-60 60', 20); st('M92 206q36-30 72 0'); }, () => { st('M40 122q38-62 76 0M140 122q38-62 76 0', 20); g.fillStyle = '#1c1430'; g.fill(P('M78 164h100q-6 62-50 62t-50-62z')); g.fillStyle = '#ff5563'; g.fill(P('M98 208q30-22 60 0-10 16-30 16t-30-16z')); }];
  F.forEach((f, i) => { g.save(); g.translate(i * 256, 256); f(); g.restore(); });
  g.fillStyle = '#fff'; g.fill(P('M128 536l84 92h-48v112h-72V628H44z')); return cv; // 外側的大箭頭：指著紅心那一面
}
const UV = (t, u, v, row = 0) => [(t + 0.004 + u * 0.992) / 4, 1 - (row + 1) / 4 + 0.002 + v * 0.246];
const SIDE = { '1,1': (p) => UV(0, (p[0] + 1) / 2, (1 - p[2]) / 2), '2,1': (p) => UV(1, (p[0] + 1) / 2, (p[1] + 1) / 2), '1,-1': (p) => UV(2, (p[0] + 1) / 2, (p[2] + 1) / 2), '2,-1': (p) => UV(3, (p[0] + 1) / 2, (1 - p[1]) / 2) };
const XS = [-1, -0.34, 0, 0.34, 1];
/** 半塊磚的頂點。side 0 左半、1 右半；plain：機甲用，整塊同一個顏色。
 *  外圍四面是圖案；外側是玩家的顏色加大箭頭；接縫是奶油色，凸的亮、凹的暗，一眼分得出正反面 */
function half({ n, h: H }, side, color, plain) {
  const E = Array.from({ length: n + 1 }, (_, i) => -1 + (2 * i) / n), c0 = hex(color, 0.14), wall = [0.72, 0.6, 0.46];
  return voxels((i, j, k) => (side ? i > H[j * n + k] + 1 : i <= H[j * n + k] + 1), XS, E, E, (a, s, c) => {
    if (plain) return { col: c0 }; if (a === 0) { if (s === (side ? 1 : -1)) return { col: c0, uv: (p) => UV(0, (side ? 1 - p[2] : p[2] + 1) / 2, (p[1] + 1) / 2, 2) }; const up = (side ? 3 - c[0] : c[0]) / 2; return { col: [0.74 + 0.26 * up, 0.62 + 0.33 * up, 0.48 + 0.36 * up] }; }
    return c[a] === (s > 0 ? n - 1 : 0) ? { col: [1, 1, 1], uv: SIDE[a + ',' + s] } : { col: wall }; // 凹凸的側壁不貼圖案，免得看錯
  });
}
const box = (color) => voxels(() => true, [-1, 1], [-1, 1], [-1, 1], () => ({ col: hex(color, 0.1) }));

const ARROW = { up: 'M50 90V22M22 48l28-28 28 28', down: 'M50 10v68M22 52l28 28 28-28', left: 'M90 50H22M48 22L20 50l28 28', right: 'M10 50h68M52 22l28 28-28 28', ccw: 'M80 72A36 36 0 1 0 22 62M4 44l18 20 20-18', cw: 'M20 72A36 36 0 1 1 78 62M96 44L78 64 58 46', ok: 'M18 54l22 22 42-50' };
const arrow = (k) => `<svg viewBox="0 0 100 100"><path d="${ARROW[k]}" fill="none" stroke="currentColor" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const BAND = '<path d="M2 34h96v17H2z" fill="#2c2145"/><path d="M96 38l16-9M96 45l15 8" stroke="#2c2145" stroke-width="7" stroke-linecap="round"/>';
const MOVE_ICON = { jab: '<path d="M22 40q0-12 12-12h34q14 0 14 14v18q0 16-16 16H34q-12 0-12-12z" fill="#ffc21f"/><path d="M22 44H8v18h14M40 28v16M54 28v16M68 30v14" stroke="#2c2145" stroke-width="6" fill="none" stroke-linecap="round"/>', heavy: '<path d="M50 4l10 22 24-8-8 24 20 10-20 10 8 24-24-8-10 20-10-20-24 8 8-24L4 52l20-10-8-24 24 8z" fill="#ff5563"/><path d="M34 46q0-8 8-8h18q8 0 8 8v10q0 10-10 10H42q-8 0-8-8z" fill="#fff"/>', fix: '<path d="M70 12a22 22 0 0 0-26 30L14 72a10 10 0 0 0 14 14l30-30a22 22 0 0 0 28-28L72 42 58 28z" fill="#35c98a"/>' };

export default function fit(root, c0) {
  let c = c0, phase = '', key = '', me = null, W = 0, H = 0, prev = performance.now(), sentAt = 0, sentQ = '', hold = 0, claim = null, snapAt = 0, snapQ = null, his = null, hisQ = null, choice = 0, clashAt = 0, beepAt = 0, grabs = 0, turnedDeg = 0, shake = 0, fitShown = '', warnId = 0, nearK = 0, goodAt = 0, tele = 0, near = false, big = null, wrongAt = 0;
  const cv = h('canvas.fitcv'), fl = h('div.fown'), fr = h('div.ffoe'), title = h('b.ftt'), tip = h('span.ftp'), tb = timerBar(), clock = h('b.num'), mid = h('div.fm'), whoL = h('div.fwho'), whoR = h('div.fwho.r'), ctl = h('div.fctl'), warn = h('div.mfwarn'), hint = h('div.fhint'), over = h('div.mfover'), dark = h('div.fdark'), aim = h('div.faim', h('b', '轉成這樣')), meter = h('div.fmtr', h('i')), swipe = h('div.fswp', h('i'), h('b', '用手指滑'));
  const rollBtn = (d, k, n) => h('button.frb', { 'aria-label': n, onpointerdown: (e) => { e.preventDefault(); rollGo(d); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 合成事件 */ } }, onpointerup: () => rollGo(0), onpointercancel: () => rollGo(0), oncontextmenu: (e) => e.preventDefault(), svg: arrow(k) }), rolls = h('div.frolls', rollBtn(1, 'ccw', '逆時針打轉'), rollBtn(-1, 'cw', '順時針打轉'));
  const el = h('div.fit', aim, cv, dark, fl, h('div.fc', h('div.ft', h('div.ftl', title, tip), h('div.fclk', tb, clock)), mid, h('div.fb', whoL, ctl, whoR)), fr, rolls, swipe, hint, warn, over); root.append(el);
  let gl = null; try { gl = new GL3(cv, atlas()); if (!gl.g) gl = null; } catch (e) { console.error(e); gl = null; } if (!gl) over.replaceChildren(h('p.panel', h('b', '這支手機的瀏覽器不支援 3D 畫面，換 Chrome 或 Safari 試試')));
  const size = () => { const b = el.getBoundingClientRect(); if (!b.width || !gl) return; W = b.width; H = b.height; gl.size(W, H); }; const ro = new ResizeObserver(size); ro.observe(el); size();
  const col = (p) => COLORS[c.pl(p).c], now = () => c.now();
  const mesh = {}; const M = (k, f) => { const m = mesh[k]; if (m && m.g === gl.gen) return m; const x = gl.mesh(f()); x.g = gl.gen; return (mesh[k] = x); };

  // ---------- 現在的狀態 ----------
  const mine = () => c.g.T.find((T) => T.m.includes(c.you)), watchT = () => { const own = c.g.T.filter((T) => !T.boss); return own[tele % own.length]; }, my = () => mine() || watchT();
  /** 我在這塊磚的哪一邊：0 左、1 右、-1 沒上場 */
  const sideOf = (b) => (!b ? -1 : b.a === c.you ? 0 : b.b === c.you ? 1 : -1);
  const pidOf = (b, s) => (s ? b.b : b.a);
  const locked = (b, s) => b.kind === 'blind' && b.who !== s, chooser = (b, s) => b.kind === 'pick' && b.who === s;
  const TRY = { n: 0, seed: 7, lv: 1, kind: 'plain', get a() { return c.you; }, b: null, who: 0, fit: 0, t: 0, goal: 0 }, cur = () => (phase === 'team' ? TRY : my()?.blk); // 分組時先給大家試轉的磚塊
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
      const hq = target(b, s), e = gap(me.t, hq), busy = (grab && mode === 'drag' && t - Math.max(...[...pts.values()].map((p) => p.at)) < 90 && Math.hypot(...vel) > 1.6) || roll; if (magnet && e > 0.5 && e < tol(b) + (b.kind === 'blind' ? 8 : 16) && !busy) { me.t = toward(me.t, hq, (grab ? 90 : 230) * dt); glide = [0, 0]; }
      if (magnet && phase === 'team' && e < 24 && t - goodAt > 900) { goodAt = t; sound.ok(); buzz(30); pop('對了！', 'k'); do TRY.goal++; while (gap(me.t, target(b, s)) < 60 && TRY.goal % 12); }
    }
    me.q = slerp(me.q, me.t, 1 - Math.exp(-dt * 30));
  }

  // ---------- 換一塊磚 ----------
  function fresh(b, T) {
    key = T.i + '/' + b.n; const s = sideOf(b); me = s >= 0 ? { q: first(b.seed, s, b.lv), t: first(b.seed, s, b.lv) } : null; glide = [0, 0]; vel = [0, 0]; nearK = 0; el.dataset.side = s; his = null; hisQ = null; hold = 0; claim = null; snapAt = 0; snapQ = null; choice = 0; near = false; turnedDeg = 0; wrongAt = 0; spin = [0, 0, 0, 1];
    const K = KINDS[b.kind], boss = s >= 0 && locked(b, s), mate = s >= 0 ? pidOf(b, 1 - s) : null, nm = mate ? c.pl(mate).name : '';
    title.textContent = b.mv ? (b.mv === 'up' ? '搶修復活' : MOVES[b.mv].n) + (b.kind === 'plain' ? '' : '，' + K.n) : `${b.part === 5 ? '加裝' : '拼出'}${PARTS[b.part]}${b.kind === 'plain' ? '' : '，' + K.n}`;
    tip.textContent = s < 0 ? (mine() ? '這塊你當軍師，把箭頭喊出來' : '觀戰中') : b.kind === 'blind' ? (boss ? `你的鎖住了。${nm}看不到，用喊的！` : `你被蒙住了，聽${nm}喊`) : b.kind === 'pick' ? (chooser(b, s) ? '你有三塊，只有一塊合得起來' : `${nm}有三塊可以換，幫忙看`) : !mate ? '另一半固定不動，轉過去配合' : K.tip;
    const who = (s2) => { const p = pidOf(b, s2); return p ? [h('span.av', { svg: slimeSVG(c.pl(p).c, { hat: c.pl(p).hat }) }), h('b', p === c.you ? '你' : c.pl(p).name), locked(b, s2) ? h('i', '鎖住') : b.kind === 'blind' ? h('i', '蒙眼') : ''] : [h('b', '固定')]; };
    whoL.replaceChildren(...who(0)); whoR.replaceChildren(...who(1)); whoL.classList.toggle('me', s === 0); whoR.classList.toggle('me', s === 1);
    ctl.replaceChildren(meter); if (s >= 0 && chooser(b, s)) { const n = h('b.num', '1 / 3'), go = (d) => { choice = (choice + d + 3) % 3; n.textContent = `${choice + 1} / 3`; sound.pop(); hold = 0; sentAt = 0; wrongAt = 0; }; ctl.append(h('button.btn.sm.alt', { id: 'prev', 'aria-label': '上一塊', onclick: () => go(-1) }, '◀'), n, h('button.btn.sm.alt', { id: 'nextp', 'aria-label': '下一塊', onclick: () => go(1) }, '▶')); }
    const blind = s >= 0 && b.kind === 'blind' && !boss; el.classList.toggle('blind', blind); dark.replaceChildren(...(blind ? [h('span.av', { svg: slimeSVG(c.me.c, { hat: c.me.hat, face: 'worry' }).replace('</svg>', BAND + '</svg>') }), h('div', h('h2', '你被蒙住眼睛了'), h('p', `聽${nm}喊，用手指滑`))] : []));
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
    if (blind) { if (s === mover) return bot(pidOf(b, 1 - s)) || !pidOf(b, 1 - s) ? [adv[0], `${c.pl(pidOf(b, 1 - s)).name}喊：${adv[1]}`] : null; return c.g.phase === 'build' ? [adv[0], `跟${name}喊：${adv[1]}`] : null; }
    if (wrongAt && performance.now() - wrongAt < 1600) return ['', '卡住了，這塊合不起來，換一塊']; const wait = c.g.phase === 'build' && T.parts < 2 ? 2200 : b.kind === 'gray' || b.kind === 'pick' ? 18000 : 8000;
    if (age < wait) return null; return s === mover ? [adv[0], adv[0] === 'cw' || adv[0] === 'ccw' ? '按左下角，' + adv[1] : adv[1]] : ['', `你先停住，等${name}轉過來`];
  }

  // ---------- 畫機甲 ----------
  const seamOf = (T, k) => seam(T.i * 91 + k * 7 + 3, 2);
  function robot(T, r, t, dt, wide) {
    if (r.w < 20 || r.h < 20) return; const g = c.g, n = now(), boss = T.boss, cA = boss ? '#7a2be0' : col(T.m[0]), cB = boss ? '#2c2145' : col(T.m[1] ?? T.m[0]), key = 'r' + T.i + cA + cB, left = T === my();
    gl.lens(r, 4.6, 5, 0.12); const cube = M(key, () => [...half(seamOf(T, 1), 0, cA, 1), ...half(seamOf(T, 1), 1, cB, 1)]), A = M('b' + cA, () => box(cA)), B = M('b' + cB, () => box(cB));
    const flying = T === my() && snapAt && c.g.phase === 'build' && t - snapAt < 1450 && T.blk?.fit ? 1 : 0, P = T.parts - (flying && T.blk.part < 5 ? 1 : 0), arm = T.armor - (flying && T.blk.part === 5 ? 1 : 0), R = (bots[T.i] ??= { hit: 0, pop: P, popAt: 0, fall: 0 }); if (P > R.pop) { R.pop = P; R.popAt = t; } const ps = Math.max(0, 1 - (t - R.popAt) / 350);
    const win = phase === 'end' && g.win.includes(T.i), down = T.down || (phase === 'end' && !win && g.win.length); R.fall += ((down ? 1 : 0) - R.fall) * Math.min(1, dt * 5);
    const inh = g.hits.find((q) => q.to === T.i && q.st && n - q.t < 700), hitK = inh ? 1 - (n - inh.t) / 700 : 0, out = g.hits.find((q) => q.from === T.i && !q.st && n < q.t), late = out ? out.t - n : 0, ch = out ? Math.min(1, (n - out.t0 - 900) / 600) : 0, away = out && late < 480;
    const bob = Math.sin(t / 420 + T.i * 2) * 0.05, jump = win ? Math.abs(Math.sin(t / 190)) * 0.5 : 0, yaw = (left ? 0.42 : -0.42) + (win ? Math.sin(t / 380) * 0.5 : 0), q0 = mul(rot(0, 1, 0, yaw), rot(0, 0, 1, (inh?.st === 'hit' ? Math.sin(t / 28) * 0.16 * hitK : 0) + R.fall * (left ? 0.25 : -0.25))), y0 = jump - 0.05 - R.fall * 0.45, x0 = inh?.st === 'hit' ? (left ? -1 : 1) * 0.35 * hitK : 0;
    const glow = inh?.st === 'hit' ? [1, 0.2, 0.2, 0.6 * hitK] : down ? [0.35, 0.33, 0.42, 0.55 * R.fall] : win ? [1, 1, 0.8, 0.12 + 0.1 * Math.sin(t / 90)] : null;
    const put = (m, p, s, q = null, extra = {}) => { const v = apply(q0, p), sc = Array.isArray(s) ? s : [s, s, s]; gl.draw(m, trs([v[0] + x0, v[1] + y0, v[2]], q ? mul(q0, q) : q0, sc), { k: 1 / Math.min(1, (sc[0] + sc[1]) / 1.6) * 0.9, glow, ...extra }); }, grow = (i) => (P - 1 === i ? 1 + ps * 0.5 : 1), f = R.fall;
    if (P > 0) { put(cube, [-0.55, -1.85 + f * 0.1, 0.1], [0.44, 0.34, 0.58].map((v) => v * grow(0)), rot(0, 1, 0, f)); put(cube, [0.55, -1.85 + f * 0.1, 0.1], [0.44, 0.34, 0.58].map((v) => v * grow(0)), rot(0, 1, 0, -f)); } else put(A, [0, -2.05, 0], [1.1, 0.06, 0.7], null, { a: 0.35 });
    if (P > 1) put(cube, [0, -0.55 + bob - f * 0.35, 0], [0.98, 0.86, 0.7].map((v) => v * grow(1)));
    if (P > 2) put(cube, [-1.5 - f * 0.1, -0.5 - bob * 2 - f * 0.95 + (win ? 1.3 : 0), 0.35], 0.42 * grow(2), rot(0, 0, 1, f * 1.2));
    if (P > 3 && !away) put(cube, [1.5 + f * 0.1 + (ch > 0 ? Math.sin(t / 22) * 0.05 * ch : 0), -0.5 + bob * 2 - f * 0.95 + (win ? 1.3 : 0) + ch * 0.35, 0.35 - ch * 0.8], (0.42 + ch * 0.16) * grow(3), rot(0, 0, 1, -f * 1.2), ch > 0 ? { glow: [1, 0.75, 0.1, 0.35 * ch] } : {});
    const hy = 0.92 + bob * 1.4 - f * 0.7; if (P > 4) { put(cube, [f * 0.5, hy, 0.05], [0.72, 0.56, 0.6].map((v) => v * grow(4)), rot(0, 0, 1, -f * 0.5)); put(A, [f * 0.5 + 0.02, hy + 0.72, 0.05], [0.05, 0.2, 0.05]); put(B, [f * 0.5 + 0.02, hy + 0.98, 0.05], 0.13); if (boss) { put(A, [-0.62, hy + 0.62, 0.05], [0.13, 0.3, 0.13], rot(0, 0, 1, 0.4)); put(A, [0.62, hy + 0.62, 0.05], [0.13, 0.3, 0.13], rot(0, 0, 1, -0.4)); } }
    if (arm > 0) put(A, [-1.12, 0.36 + bob, 0], [0.32, 0.24, 0.42]); if (arm > 1) put(B, [1.12, 0.36 + bob, 0], [0.32, 0.24, 0.42]); if (arm > 2) put(B, [0, -0.5 + bob, 0.78], [0.3, 0.3, 0.1]);
    const fc = down ? 2 : win ? 3 : g.phase === 'duel' || g.phase === 'face' ? 1 : 0; if (P > 1) { const on = P > 4, m = M('f' + fc, () => card(fc / 4, 0.501, (fc + 1) / 4, 0.749)); put(m, on ? [f * 0.5, hy - 0.02, 0.05 + 0.64] : [0, -0.5 + bob, 0.74], on ? 0.46 : 0.6, on ? rot(0, 0, 1, -f * 0.5) : null, { flat: 1, glow: null }); }
    if (inh?.st === 'block') { const s = M('sh', () => box('#8fe9ff')); put(s, [left ? 1.2 : -1.2, -0.2, 1.1], [0.09, 1.5 * (1.1 - hitK * 0.2), 1.1], null, { a: 0.65 * hitK, glow: [0.6, 0.95, 1, 0.7] }); } if (T.kick) void wide;
  }
  const bots = {}, parts = [], resolved = new Set();

  // ---------- 畫兩半磚塊 ----------
  function block(b, T, t, dt, r) {
    const s = sideOf(b), kind = b.kind, ck = kind === 'pick' ? (s >= 0 && chooser(b, s) ? choice : live(b, b.who)?.c ?? 0) : 0, set = kind === 'pick' ? choices(b.seed, b.lv, b.ans) : null, S = (i) => (set && b.who === i ? set[ck] : seam(b.seed, b.lv));
    let qa = qOf(b, 0), qb = qOf(b, 1); const err = gap(qa, qb), th = tol(b), T0 = snapAt ? (t - snapAt) / 1000 : -1, sx = (shake > 0 ? (Math.random() - 0.5) * shake * 0.03 : 0);
    let k = Math.max(0, Math.min(1, 1 - (err - th) / 75)) ** 1.5 * 0.72, scale = 1, pos = [0, 0, 0], extra = [0, 0, 0, 1], glow = null; let avg = slerp(qa, qb, 0.5); if (apply(avg, [1, 0, 0])[0] < 0) k = Math.min(k, 0.3);
    nearK += ((near && !snapAt && s >= 0 ? 1 : 0) - nearK) * (1 - Math.exp(-dt * 12)); if (nearK > 0.01 && !snapAt) { qa = slerp(qa, avg, 0.55 * nearK); qb = slerp(qb, avg, 0.55 * nearK); } if (near && !snapAt && s >= 0) { glow = [1, 1, 1, 0.12 + 0.1 * Math.sin(t / 45)]; }
    if (T0 >= 0) { avg = slerp(snapQ[0], snapQ[1], 0.5); const e = Math.min(1, T0 / 0.2), z = e * e * (2.4 * e - 1.4); qa = slerp(snapQ[0], avg, Math.min(1, e * 1.3)); qb = slerp(snapQ[1], avg, Math.min(1, e * 1.3)); k = 0.72 + 0.28 * z; const fl = Math.max(0, 1 - Math.abs(T0 - 0.24) / 0.22); glow = [1, 1, 1, fl * 0.85]; scale = 1 + 0.16 * Math.max(0, Math.sin(Math.min(1, Math.max(0, T0 - 0.2) / 0.3) * Math.PI)); extra = rot(0.15, 1, 0, Math.max(0, T0 - 0.3) * 4.5);
      if (T0 > 0.85) { const u = Math.min(1, (T0 - 0.85) / 0.55), v = u * u; const d = goal(r); pos = [d[0] * v, d[1] * v + Math.sin(u * Math.PI) * 0.6, 0]; scale *= 1 - 0.78 * v; } if (T0 > 1.42) return; }
    const ax = Math.min(0.5 + 0.5 * (1 - k / 0.72 * 0.62), 1), D = 1.62, sep = (q, sgn) => { const v = apply(q, [sgn * 0.5, 0, 0]), z = T0 >= 0 ? 1 : 1 + 0.5 * (1 - k); return [sgn * D * (1 - k) + v[0] * z * k, v[1] * z * k, v[2] * z * k]; }; void ax;
    const only = phase === 'team', sym = kind === 'gray' && T0 < 0.2 ? 0 : 1, hidden = el.classList.contains('blind');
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
      gl.lens({ x: x - 60, y: y - 60, w: 120, h: 120 }, 4, 4, 0); const cA = A.boss ? '#7a2be0' : col(A.m[0]), cB = A.boss ? '#2c2145' : col(A.m[1] ?? A.m[0]); gl.draw(M('r' + A.i + cA + cB, () => [...half(seamOf(A, 1), 0, cA, 1), ...half(seamOf(A, 1), 1, cB, 1)]), trs([0, 0, 0], mul(rot(0, 0, 1, t / 90), rot(0, 1, 0, t / 120)), 0.95 + q.dmg * 0.2), { glow: [1, 0.7, 0.1, 0.25] }); }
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
    if (!gl.clear()) return; if (phase !== 'team') for (const [i, e] of Object.entries(cards)) robot(g.T[i], rect(e.firstChild), t, dt); const r = rect(mid); if (phase === 'team') { r.y += H * 0.13; r.h *= 0.92; } if (b && (phase === 'team' || phase === 'build' || phase === 'duel')) { gl.depth(); unit = gl.lens(r, 6.4, 3.4, 0.16, 0.34); block(b, T, t, dt, r); bits(dt); if (showAim) goalPic(b, s, rect(aim)); } if (g.phase === 'duel') { gl.depth(); fists(t); }
  });
  function bits(dt) { for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; if ((p.l -= dt) < 0) { parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 7 * dt; gl.draw(M('b' + TILE[p.k][0], () => box(TILE[p.k][0])), trs([p.x, p.y, 1.4], rot(1, p.k, 1, p.l * 9), p.s), { k: 3 }); } }

  // ---------- 文字介面 ----------
  let cards = {}, sig = '', hs = '', ws = '', cs = -1, vig = '';
  function hud(g, T, b, t) {
    const n = now(), len = { build: g.quick ? QUICK : BUILD, duel: DUEL }[phase], left = g.until - n; if (len) { bar(tb, left / (g.first != null && phase === 'build' ? 25000 : len)); const q = secs(left); if (q !== cs) { cs = q; clock.textContent = q; if (q <= 5 && q > 0) sound.tick(); } }
    const hp = b && phase !== 'team' ? help(b, T) : null, j = hp ? hp.join() : ''; if (j !== hs) { hs = j; el.dataset.adv = hp?.[0] && free() ? hp[0] : ''; hint.replaceChildren(...(hp ? [hp[0] ? h('i', { svg: arrow(hp[0]) }) : '', h('b', hp[1])] : [])); }
    const inc = g.phase === 'duel' ? g.hits.find((q) => q.to === T.i && !q.st && n < q.t) : null; el.classList.toggle('danger', !!inc); if (inc) { if (warnId !== inc.id) { warnId = inc.id; warn.replaceChildren(h('b', `${g.T[inc.from].name}出拳！`), h('span', '現在拼好就能擋下'), h('i')); sound.alarm(); buzz([60, 40, 60]); } warn.lastChild.style.transform = `scaleX(${Math.max(0, (inc.t - n) / (inc.t - inc.t0))})`; }
    const wt = phase === 'build' && g.first != null ? `${g.T[g.first].name}完成了，剩 ${secs(left)} 秒` : phase === 'duel' && n > g.t0 + HEAT2 ? '最後衝刺，每拳多 2 傷害' : phase === 'duel' && n > g.t0 + HEAT ? '過熱中，每拳多 1 傷害' : ''; if (wt !== ws) { ws = wt; clock.parentElement.dataset.note = wt; }
    if (over.bar) bar(over.bar, (T?.menu?.until - n) / 7000); if (over.cd) { const q = secs(g.until - n); if (over.cd.q !== q) { over.cd.q = q; over.cd.textContent = q; } }
    for (const q of g.hits) if (q.st && !resolved.has(q.id)) { resolved.add(q.id); if (n - q.t < 1500) { const e = cards[q.to]; if (q.st === 'block') { sound.tone(1300, 0.3, 'triangle', 0.25, 0, 700); sound.noise(0.1, 0.3); } else { sound.boom(); } if (e) { const f = h('span.fdmg' + (q.st === 'block' ? '.bk' : ''), q.st === 'block' ? '擋下！' : '-' + q.n); e.append(f); setTimeout(() => f.remove(), 1100); } if (q.to === T.i) { shake = q.st === 'block' ? 6 : 16; if (q.st === 'hit') { buzz([120, 50, 120]); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); } } } }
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
      const has = mine(), mates = has ? T.m.filter((p) => p !== c.you) : []; over.classList.add('tm'); over.cd = h('b.num.mfcd'); const how = c.tv ? '兩個人各轉半塊，轉到同一個方向就合體' : '用手指滑，轉成左上角的樣子';
      over.replaceChildren(h('div.ftm', h('div.row', T.m.map((p) => av(p))), h('h2', has ? (mates.length ? `你和${mates.map((p) => c.pl(p).name).join('、')}一隊` : '你一個人一隊') : T.name), h('p', `你們是${T.name}`)), h('p.fhow', h('b', how)), over.cd);
    } else if (phase === 'face') {
      const lack = g.T.filter((q) => q.parts < 5).map((q) => `${q.name}少了${PARTS.slice(q.parts, 5).join('、')}`), arm = g.T.filter((q) => q.armor).map((q) => `${q.name}多了 ${q.armor} 片裝甲`); over.classList.add('vs'); over.replaceChildren(h('h1', '機甲對決！'), h('p', [...lack, ...arm].join('，') || '全部組裝完成')); sound.go();
    } else if (M2 && mine()) {
      over.classList.add('menu'); over.bar = timerBar(); const kd = { jab: '形狀簡單', heavy: my().m.filter((q) => c.pl(q).on).length > 1 ? KINDS[M2.k].n + '合體' : '形狀比較難', fix: MORE ? '滑溜溜' : '形狀比較難' };
      over.replaceChildren(h('h2', '下一招要出什麼？'), h('div.moves', ['jab', 'heavy', 'fix'].map((v) => h('button.mfmv', { 'data-mv': v, disabled: v === 'fix' && !M2.fix, onclick: () => { sound.ok(); c.act({ k: 'mv', v }); } }, h('i', { svg: `<svg viewBox="0 0 100 100">${MOVE_ICON[v]}</svg>` }), h('b', MOVES[v].n), h('span', MOVES[v].d), h('small', v === 'fix' && !M2.fix ? '血量是滿的' : kd[v])))), over.bar); sound.tone(520, 0.1, 'triangle', 0.16);
    } else if (phase === 'end') {
      const w = g.win.map((i) => g.T[i]), ok = w.some((q) => q.m.includes(c.you)); over.classList.add('vs'); over.replaceChildren(h('h1', !w.length ? '時間到！' : w.length > 1 ? '平手！' : g.quick ? `${w[0].name}最先完成！` : `${w[0].name}獲勝！`), h('p', mine() ? (ok ? '你們的默契贏了' : '差一點，下一場再來') : '')); if (ok) { confetti(80); sound.win(); } else sound.bad();
    } else over.replaceChildren();
  }

  const spinTV = setInterval(() => { if (!c.g || mine()) return; tele++; key = ''; api.update(c); }, 9000);
  const api = {
    fast(f) { for (const [p, d] of Object.entries(f)) if (Array.isArray(d) && d.length >= 8 && p !== c.you) { if (spots[p] && spots[p].at > d[0]) continue; spots[p] = { at: d[0], q: unpack(d.slice(1, 5)), n: d[5], grab: d[6], c: d[7] }; } },
    event(m, x) { c = x; const T = c.g?.T?.[m.T]; if (m.k === 'fit' && T && T !== my()) { sound.tone(600, 0.1, 'triangle', 0.12, 0, 900); const e = cards[m.T]; if (e) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); } } if (m.k === 'first' && T) { toast(T === my() ? '你們最先完成！多拼幾塊加裝甲' : `${T.name}完成了，剩 25 秒！`); sound.alarm(); } if (m.k === 'down' && T) { sound.boom(); toast(T === my() ? now() > c.g.t0 + HEAT2 ? '你們倒下了！' : '你們倒下了！快搶修' : `${T.name}倒下了`); } if (m.k === 'up' && T) { sound.ok(); toast(`${T.name}修好了，回到場上！`); } },
    update(x) {
      c = x; const g = c.g; if (!g?.T) return; const ph = g.phase; if (ph !== phase) { phase = ph; el.dataset.ph = ph; el.classList.toggle('wide', ph === 'face' || ph === 'end'); if (ph === 'team') { me = { q: first(7, 0), t: first(7, 0) }; el.dataset.side = 't'; } if (ph === 'build') { sound.go(); } hint.replaceChildren(); hs = ''; if (ph === 'end' || ph === 'face') { me = null; key = ''; el.classList.remove('blind', 'danger'); } }
      const T = my(), b = T?.blk; teamCards(); if (ph === 'build' || ph === 'duel') { if (b && T.i + '/' + b.n !== key) { for (const k of Object.keys(mesh)) if (k[0] === 'h') { gl?.free(mesh[k]); delete mesh[k]; } fresh(b, T); } if (b?.fit && !snapAt && now() - b.fit < 1500) snap(b); if (!b) { me = null; key = ''; title.textContent = T?.down ? '你們倒下了' : ''; tip.textContent = T?.down ? '準備搶修，或看別隊決勝負' : ''; whoL.replaceChildren(); whoR.replaceChildren(); ctl.replaceChildren(); el.classList.remove('blind'); } } overlay();
    },
    destroy() { stop(); clearInterval(spinTV); ro.disconnect(); gl?.close(); delete window.__fit; },
  };
  window.__fit = { get me() { return me; }, set q(v) { if (me) me.q = me.t = v; }, set magnet(v) { magnet = v; }, still() { glide = [0, 0]; rollV = 0; }, get target() { const b = cur(); return b && target(b, sideOf(b)); }, get g() { return c.g; }, get you() { return c.you; }, get choice() { return choice; }, get hold() { return hold; }, qOf, center, get motion() { return motion; } };
  return api;
}
fit.prepareLabel = '準備好了';
fit.prepare = async () => {
  const D = window.DeviceOrientationEvent; try { if (!D) throw 0; if (D.requestPermission && (await D.requestPermission()) !== 'granted') throw 0; removeEventListener('deviceorientation', onTilt); lastQ = null; addEventListener('deviceorientation', onTilt); await new Promise((r) => setTimeout(r, 500)); if (motion !== 'ok') throw 0; return ''; } catch { if (motion !== 'ok') motion = 'no'; return ''; }
};
