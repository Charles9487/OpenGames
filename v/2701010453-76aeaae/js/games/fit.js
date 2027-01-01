import { h, slimeSVG, sound, buzz, loop, confetti, toast, COLORS } from '../ui.js';
import { timerBar, bar, secs } from './common.js';
import { layer } from '../stage.js';
import { GL3, trs } from '../gl3.js';
import { atlas, half, box, cube, glue, hat, base, hook, rail, rockMesh, scene, climb, BIRD, TILE, FXT } from '../fit-art.js';
import { dpr, sharp } from '../live.js';
import { mul, inv, norm, rot, apply, slerp, gap, toward, advice, tol, reach, tug, seam, first, pack, unpack, crane, lean, KINDS } from '../fit-sim.js';
import { EV, ZONE, PLAN } from '../engine/games/fit.js';

// ---------- 動作感應：按住時，手機轉多少，方塊就跟著轉（放大一點） ----------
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
const HAND = '<svg viewBox="0 0 100 100"><path d="M34 92V58L20 44q-6-8 2-12 5-2 10 4l8 9V14q0-7 7-7t7 7v26l2-4q7-3 11 3l2 3q7-3 10 4l1 3q7-1 7 8v17q0 12-9 20v5z" fill="#fff" stroke="#2c2145" stroke-width="6" stroke-linejoin="round"/></svg>';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k) => 1 - (1 - clamp(k)) ** 3, QUARTER = (seed) => rot(1, 0, 0, (seed % 4) * Math.PI / 2);

export default function fit(root, c0) {
  let c = c0, phase = '', key = '', me = null, W = 0, H = 0, prev = performance.now(), sentAt = 0, sentQ = '', hold = 0, claim = null, snapAt = 0, snapQ = null, beepAt = 0, turnedDeg = 0, shake = 0, nearK = 0, phaseAt = 0, goodAt = 0, near = false, big = null;
  const cv = h('canvas.fitcv'), fl = h('div.fown'), fr = h('div.ffoe'), title = h('b.ftt'), tip = h('span.ftp'), tb = timerBar(), clock = h('b.num'), mid = h('div.fm'), whoL = h('div.fwho'), whoR = h('div.fwho.r'), ctl = h('div.fctl'), hint = h('div.fhint'), over = h('div.mfover'), dark = h('div.fdark'), aim = h('div.faim', h('b', '轉成這樣')), meter = h('div.fmtr', h('i')), swipe = h('div.fswp', h('i'), h('b', '用手指滑'));
  const rollBtn = (d, k, n) => h('button.frb', { 'aria-label': n, onpointerdown: (e) => { e.preventDefault(); rollGo(d); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 合成事件 */ } }, onpointerup: () => rollGo(0), onpointercancel: () => rollGo(0), oncontextmenu: (e) => e.preventDefault(), svg: arrow(k) }), rolls = h('div.frolls', rollBtn(1, 'ccw', '逆時針轉圈'), rollBtn(-1, 'cw', '順時針轉圈'));
  const joinB = h('button.fjoin', { onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); press(e); } }, h('b', '合體！'), h('span')), cnt = h('div.fcnt');
  const side = (v) => h('div.fprop' + (v > 0 ? '.r' : ''), h('i', { svg: HAND }), h('b'), h('span')), props = { '-1': side(-1), 1: side(1) }, sky = h('canvas.fsky'), drop = h('button.fdrop', { onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); let_go(); } }, '放！'), hp = h('div.fhp', h('i')), flock = h('div.fbirds');
  const el = h('div.fit', h('div.fbg', sky), h('div.fvig'), aim, cv, dark, flock, props[-1], props[1], fl, h('div.fc', h('div.ft', h('div.ftl', title, tip), h('div.fclk', tb, clock)), mid, h('div.fb', whoL, ctl, whoR)), fr, hp, rolls, swipe, hint, cnt, over); root.append(el);
  let gl = null; try { gl = new GL3(cv, atlas()); if (!gl.g) gl = null; } catch (e) { console.error(e); gl = null; } if (!gl) over.replaceChildren(h('p.panel', h('b', '這支手機的瀏覽器不支援 3D 畫面，換 Chrome 或 Safari 試試')));
  let drawn = ''; const size = () => { const b = el.getBoundingClientRect(); if (!b.width || !gl) return; W = b.width; H = b.height; gl.size(W, H, dpr()); const d = Math.min(1.25, dpr()), id = [W, H, d].join(); if (id !== drawn) { drawn = id; scene(sky, W, H, d); } }; const ro = new ResizeObserver(size); ro.observe(el); const unsharp = sharp(size);
  const col = (p) => COLORS[c.pl(p).c], now = () => c.now();
  const mesh = {}; const M = (k, f) => { const m = mesh[k]; if (m && m.g === gl.gen) return m; const x = gl.mesh(f()); x.g = gl.gen; return (mesh[k] = x); };

  // ---------- 現在的狀態 ----------
  const mine = () => c.g.T.find((T) => T.m.includes(c.you)), my = () => mine() || c.g.T[0], watch = () => !mine(); // 沒下場的人（直播員、觀眾）同時看每一隊的塔
  /** 我在這塊方塊的哪一邊：0 左、1 右、-1 沒上場 */
  const sideOf = (b) => (!b ? -1 : b.a === c.you ? 0 : b.b === c.you ? 1 : -1);
  const pidOf = (b, s) => (s ? b.b : b.a), locked = (b, s) => b.kind === 'blind' && b.who !== s;
  const TRY = { n: 0, seed: 7, lv: 1, kind: 'plain', get a() { return c.you; }, b: null, who: 0, fit: 0, t: 0, goal: 0, get d() { return c.g?.d; } }, cur = () => (phase === 'team' ? (watch() ? null : TRY) : phase === 'build' && !watch() ? my()?.blk : null); // 分組時先給大家試轉的方塊
  const myHang = () => { const q = phase === 'build' ? mine()?.hang : null; return q && q.pid === c.you ? q : null; };
  const spots = {}; // pid → { q, n, grab, at }
  const live = (b, s) => { const o = spots[pidOf(b, s)]; return o && o.n === b.n ? o : null; };

  // ---------- 手指 ----------
  // 滑哪邊就往哪邊轉，從畫面哪裡開始滑都一樣。原地打轉用左右下角的按鈕、滾輪，或兩指一起扭。
  // 按住不動一下下才換成「跟著手機轉」；一開始滑就不理手機的晃動，兩種才不會搶。
  // 方塊吊起來以後，點哪裡都是「放」；突發狀況時，點哪裡都算。
  const pts = new Map(); let grab = false, mode = '', downAt = 0, vel = [0, 0], glide = [0, 0], roll = 0, rollV = 0, magnet = true;
  const center = () => { const r = mid.getBoundingClientRect(), s = sideOf(cur()), one = phase === 'team' || s < 0; return [r.left + r.width * (one ? 0.5 : s ? 0.74 : 0.26), r.top + r.height / 2 + (phase === 'team' ? H * 0.1 : 0), unit * 1.45]; };
  const free = () => { const b = cur(); return !!(me && b && !b.fit && !b.on && !snapAt && !claim && !(phase !== 'team' && locked(b, sideOf(b)))); };
  const push = (q) => { if (free()) me.t = norm(mul(q, me.t)); };
  /** 手指滑了 (x, y) 像素；明顯偏橫或偏直時，幫忙穩住另一個方向 */
  const swipeBy = (x, y) => { const ax = Math.abs(x), ay = Math.abs(y), dx = ax < ay * 0.4 ? x * 0.35 : x, dy = ay < ax * 0.4 ? y * 0.35 : y, d = Math.hypot(dx, dy); if (d) push(rot(dy, dx, 0, d / (unit * 1.25))); return [dy / (unit * 1.25), dx / (unit * 1.25)]; };
  const rollGo = (d) => { if (d && free()) { el.classList.add('touched'); push(rot(0, 0, 1, d * 0.3)); sound.tone(300, 0.05, 'sine', 0.1); glide = [0, 0]; } roll = d ? { d, at: performance.now() } : 0; };
  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return; e.preventDefault(); if (phase === 'ev') return touchEv(e); if (myHang() || T0hang()) return let_go(); if (joining()) return press(e); const t = performance.now(); pts.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t, at: t, far: 0 }); if (pts.size === 1) { grab = true; mode = ''; downAt = t; vel = [0, 0]; glide = [0, 0]; spin = [0, 0, 0, 1]; el.classList.add('touched', 'grab'); }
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
  const lift = (e) => { if (e.pointerId === propId) { propId = null; prop(0); } const p = pts.get(e.pointerId); if (!pts.delete(e.pointerId) || pts.size) return; grab = false; el.classList.remove('grab'); const v = Math.hypot(...vel); glide = mode === 'drag' && performance.now() - p.at < 70 && v > 1 ? vel.map((q) => q * Math.min(1, 7 / v)) : [0, 0]; }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, lift);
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


  // ---------- 一起合體：對準以後，兩個人同時按 ----------
  // 送出去的是手指按下去的時間（手機跟房主對過時間），不是訊息送到的時間，所以網路慢的人不吃虧。
  let met = null, mine1 = null, boing = -1e9; const sqz = [0, 0];
  /** 正在等兩個人一起按的那一塊 */
  const joining = () => { const b = phase === 'build' && !watch() ? my()?.blk : null; return b && !b.fit && (b.on || (claim && claim.n === b.n && b.b)) ? b : null; };
  const pressed = (b, p) => !!b && p != null && (b.tap?.[p] != null || (p === c.you && mine1?.k === b.n + '/' + b.i));
  function press(e) {
    const b = joining(), t = performance.now(), ago = e?.isTrusted && e.timeStamp > 0 ? clamp(t - e.timeStamp, 0, 200) : 0, at = Math.round(now() - ago); if (!b?.on || sideOf(b) < 0 || pressed(b, c.you) || at < b.on || t - (met?.at ?? t) < 550) return;
    mine1 = { k: b.n + '/' + b.i, t: at, at: t }; c.act({ k: 'press', n: b.n, i: b.i, t: at }); sound.noise(0.06, 0.4); sound.tone(240, 0.12, 'square', 0.2, 0, 420); buzz(35); joinUI(b);
  }
  /** 對準了：兩半停在面前，等大家一起按 */
  function meet(b) { if (met?.n === b.n) return; met = { n: b.n, at: performance.now() }; snapQ = [qOf(b, 0), qOf(b, 1)]; mine1 = null; sound.ok(); buzz([20, 30, 20]); hint.replaceChildren(); hs = ''; el.classList.remove('blind'); el.classList.add('join'); dark.replaceChildren(); joinUI(b); }
  function joinUI(b) {
    const s = sideOf(b), o = s < 0 ? null : pidOf(b, 1 - s), nm = o ? c.pl(o).name : '', bot = o && c.s.players.find((q) => q.id === o)?.bot, hit = s >= 0 && pressed(b, c.you);
    title.textContent = '對準了，一起合體！'; if (performance.now() - boing > 2200) tip.textContent = s < 0 ? `幫${c.pl(b.a).name}和${c.pl(b.b).name}數「三、二、一」` : bot ? `${nm}會數三二一，跟著一起按` : `跟${nm}喊「三、二、一」，同時按`;
    joinB.classList.toggle('hit', hit); joinB.lastChild.textContent = hit ? `等${nm}按` : ''; if (s >= 0) { if (ctl.firstChild !== joinB) ctl.replaceChildren(joinB); } else ctl.replaceChildren(); for (const [w, i] of [[whoL, 0], [whoR, 1]]) w.classList.toggle('hit', pressed(b, pidOf(b, i)));
  }
  const unjoin = () => { met = null; mine1 = null; el.classList.remove('join'); cnt.replaceChildren(); cnt.q = ''; for (const w of [whoL, whoR]) w.classList.remove('hit'); };
  /** 彈開了：說清楚是誰先按、差多少 */
  function bounced(m) { boing = performance.now(); mine1 = null; shake = 9; pop(m.d < 0 ? '彈開！要一起按' : `彈開！差 ${sec(m.d)} 秒`, 'r'); sound.tone(520, 0.3, 'triangle', 0.25, 0, 130); sound.tone(300, 0.25, 'sine', 0.2, 0.12, 90); buzz([40, 40, 40]); const b = my()?.blk; if (b) { joinUI(b); if (m.pid) tip.textContent = `${m.pid === c.you ? '你' : c.pl(m.pid).name}${m.d < 0 ? '按了，另一個人沒按到' : '按太快了'}，再試一次`; } }
  const sec = (d) => (d / 1000).toFixed(2);

  // ---------- 放下去、突發狀況的操作 ----------
  let seen = 0, propId = null, holdV = 0, taps = 0, tapAt = 0;
  /** 已經拼好、正要吊起來的時候亂點不算 */
  const T0hang = () => phase === 'build' && snapAt && !my()?.blk?.fit;
  function let_go() { const q = myHang(), T = my(), S = st(T); if (!q || seen < q.t0 + 300 || S.D) return; c.act({ k: 'drop', n: q.n, t: Math.round(seen) }); S.D = { n: q.n, t: performance.now(), x: crane(q, seen), q: null }; sound.tone(700, 0.22, 'sine', 0.2, 0, 180); buzz(15); }
  const prop = (v) => { if (holdV === v) return; holdV = v; c.act({ k: 'hold', v }); if (v) { sound.tone(260, 0.08, 'sine', 0.16); buzz(10); } };
  function touchEv(e) {
    const T = mine(), g = c.g, k = g.ev?.k, x = e.clientX, y = e.clientY; if (!T || !k || now() < g.ev.go - 400) return;
    if (k === 'bird') { if (T.ev.out) return; taps++; const S = st(T); S.peck = performance.now(); S.hurt = (S.hurt || 0) + 1; sound.tone(900 + Math.random() * 300, 0.05, 'square', 0.1, 0, 500); buzz(8); many(2, (i, p, q) => add('smoke', S.bx + (p - 0.5) * 50, S.by + (q - 0.5) * 30, { vx: (p - 0.5) * 120, vy: -40 - q * 60, g: 160, s: 7, l: 0.6, c: [0.93, 0.95, 1], a: 0.9, add: 0, r: p * 6 })); return; }
    if (k === 'rock') { let b = null, d = Math.max(64, H * 0.17); for (const r of st(T).rocks || []) { const q = Math.hypot(r.x - x, r.y - y); if (q < d && !T.ev.hit[r.i] && !shot[r.i + '/' + g.ev.t0]) { d = q; b = r; } } if (b) { shot[b.i + '/' + g.ev.t0] = 1; c.act({ k: 'rock', i: b.i }); blast(b.x, b.y); } else { ringAt(x, y, 26, [1, 1, 1], 0.5); sound.tone(200, 0.05, 'sine', 0.1); } return; }
    propId = e.pointerId; try { el.setPointerCapture(e.pointerId); } catch { /* 合成事件 */ } prop(x > W / 2 ? 1 : -1);
  }
  const shot = {}; function blast(x, y) { sparks(x, y, 22, 300); glowAt(x, y, 70, [1, 0.7, 0.35], 0.25); puff(x, y, 4, 1, 14); ringAt(x, y, 46, [1, 0.8, 0.5]); sound.noise(0.2, 0.4); sound.tone(220, 0.2, 'square', 0.18, 0, 70); buzz(30); }

  // ---------- 換一塊方塊 ----------
  const av = (p, o = {}, cls = '') => h('span.av' + cls, { svg: slimeSVG(c.pl(p).c, { hat: c.pl(p).hat, ...o }) });
  function fresh(b, T) {
    key = T.i + '/' + b.n; const s = sideOf(b); me = s >= 0 ? { q: first(b.seed, s, b.lv), t: first(b.seed, s, b.lv) } : null; glide = [0, 0]; vel = [0, 0]; nearK = 0; el.dataset.side = s; hold = 0; claim = null; snapAt = 0; snapQ = null; unjoin(); near = false; turnedDeg = 0; spin = [0, 0, 0, 1];
    const K = KINDS[b.kind], boss = s >= 0 && locked(b, s), mate = s >= 0 ? pidOf(b, 1 - s) : null, nm = mate ? c.pl(mate).name : '';
    title.textContent = `第 ${T.tw.length + 1} 層${b.kind === 'plain' ? '' : `（${K.n}）`}`;
    tip.textContent = s < 0 ? '這塊換隊友拼，你看箭頭教他們轉' : b.kind === 'blind' ? (boss ? `${nm}看不到，你告訴${nm}怎麼轉` : `你看不到，聽${nm}說要怎麼轉`) : !mate ? '另一半不會動，把你的轉過去就好' : K.tip;
    const who = (s2) => { const p = pidOf(b, s2); return p ? [av(p), h('b', p === c.you ? '你' : c.pl(p).name), locked(b, s2) ? h('i', '不能動') : b.kind === 'blind' ? h('i', '蒙眼') : ''] : [h('b', '不會動')]; };
    whoL.replaceChildren(...who(0)); whoR.replaceChildren(...who(1)); whoL.classList.toggle('me', s === 0); whoR.classList.toggle('me', s === 1); ctl.replaceChildren(meter);
    const blind = s >= 0 && b.kind === 'blind' && !boss; el.classList.toggle('blind', blind); dark.replaceChildren(...(blind ? [h('span.av', { svg: slimeSVG(c.me.c, { hat: c.me.hat, face: 'worry' }).replace('</svg>', BAND + '</svg>') }), h('div', h('h2', '你被蒙住眼睛了'), h('p', `聽${nm}說要怎麼轉，用手指滑`))] : []));
    if (s >= 0 && b.kind !== 'plain') pop(K.n + '！', 'k'); sound.tone(330, 0.12, 'triangle', 0.16, 0, 520);
  }
  /** 拼好了，輪到誰放 */
  function hung(T) {
    const q = T.hang, k = 'h' + T.i + '/' + q.n + q.pid; if (key === k) return; key = k; const you = q.pid === c.you, L = lean(T.tw.map((w) => w[0]), 0, T.tw.map((w) => w[5])), away = L.r > 0.6 ? `塔往${L.s > 0 ? '右' : '左'}歪了，放${L.s > 0 ? '左' : '右'}邊一點比較穩` : '';
    title.textContent = you ? '點一下，放下去！' : `換${c.pl(q.pid).name}放`; tip.textContent = away || (you ? '對準下面那塊再點，越準塔越直' : '幫忙看，對準了就喊「放」'); whoL.replaceChildren(); whoR.replaceChildren(); ctl.replaceChildren(...(you ? [drop] : [av(q.pid), h('b', `${c.pl(q.pid).name}準備放`)])); el.classList.remove('blind');
  }
  function pop(text, cls = '') { big?.remove(); big = h('div.fpop' + (cls ? '.' + cls : ''), text); el.append(big); const b = big; setTimeout(() => b.remove(), 1100); }
  const click = () => { sound.noise(0.09, 0.6); sound.tone(170, 0.14, 'square', 0.2, 0, 90); [523, 784, 1046].forEach((f, i) => sound.tone(f, 0.22, 'triangle', 0.2, 0.08 + i * 0.07)); buzz([30, 40, 60]); shake = 7; };
  function snap(b) { if (snapAt) return; snapAt = performance.now(); snapQ = met?.n === b.n ? snapQ : [qOf(b, 0), qOf(b, 1)]; const two = b.gap || b.glue; unjoin(); click(); pop(b.glue ? `超同步！差 ${sec(b.gap)} 秒` : two ? `合體！差 ${sec(b.gap)} 秒` : '合體！', b.glue ? 'k' : two ? 'm' : ''); if (b.glue) [784, 988, 1319].forEach((f, i) => sound.tone(f, 0.25, 'triangle', 0.2, 0.3 + i * 0.07)); hint.replaceChildren(); el.classList.remove('blind'); parts.push(...Array.from({ length: 26 }, () => { const a = Math.random() * 6.28, v = 3 + Math.random() * 5; return { x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0.5 + Math.random() * 0.4, s: 0.05 + Math.random() * 0.09, k: Math.floor(Math.random() * 4) }; })); }

  /** 某一邊現在的方向（畫面用） */
  const qOf = (b, s) => (s === sideOf(b) && me ? me.q : (s === 0 ? spots['q' + b.a] : spots['q' + b.b])?.n === b.n ? spots['q' + pidOf(b, s)].q : first(b.seed, s, b.lv));

  // ---------- 判定 ----------
  function judge(b, t, dt) {
    const s = sideOf(b); if (s < 0 || !me || b.fit || b.on || claim) return; const err = gap(me.q, target(b, s)), T = tol(b);
    if (err < T && now() > b.t + 600) { if (!near) { near = true; buzz(20); sound.tone(500, 0.1, 'sine', 0.18, 0, 900); } hold += dt; if (hold > 0.3) { claim = { at: t, n: b.n }; c.act({ k: 'fit', n: b.n }); if (b.b) meet(b); else snap(b); } } else { hold = 0; near = err < T + 6 && near; }
    if (b.kind === 'blind' && !locked(b, s) && t > beepAt) { beepAt = t + 90 + Math.max(0, err - T) * 7; sound.tone(err < T + 8 ? 1250 : 880, 0.05, 'square', 0.1); if (err < 70) buzz(10); } // 倒車雷達
  }
  /** 提示：誰該轉、往哪轉 */
  function help(b, T) {
    if (b.fit || b.on || snapAt || met) return null; const s = sideOf(b), age = now() - b.t, bot = (p) => c.s.players.find((q) => q.id === p)?.bot, blind = b.kind === 'blind', mover = blind ? b.who : !b.b ? 0 : bot(b.a) && !bot(b.b) ? 1 : bot(b.b) && !bot(b.a) ? 0 : 1;
    const adv = advice(qOf(b, mover), qOf(b, 1 - mover)), P = pidOf(b, mover), name = P ? c.pl(P).name : '';
    if (s < 0) return mine() ? [adv[0], `跟${name}說：${adv[1]}`] : null;
    if (blind) { if (s === mover) return bot(pidOf(b, 1 - s)) || !pidOf(b, 1 - s) ? [adv[0], `${c.pl(pidOf(b, 1 - s)).name}說：${adv[1]}`] : null; return [adv[0], `跟${name}說：${adv[1]}`]; }
    const wait = T.tw.length < 2 ? 2200 : 8000;
    if (age < wait) return null; return s === mover ? [adv[0], adv[0] === 'cw' || adv[0] === 'ccw' ? `按${adv[0] === 'ccw' ? '左' : '右'}邊的按鈕，${adv[1]}` : adv[1]] : ['', `你先不要動，等${name}轉過來`];
  }

  // ---------- 特效：火花、煙、光圈（畫面像素座標）和碎片 ----------
  const fx = [], chunks = []; let slow = 0;
  const add = (t, x, y, o) => { if (fx.length < (slow > 26 ? 60 : 140)) fx.push({ t: FXT[t], x, y, vx: 0, vy: 0, l: 0.5, L: o.l || 0.5, s: 8, gs: 0, g: 0, r: 0, vr: 0, c: [1, 1, 1], a: 1, add: 1, drag: 0, ...o }); };
  const many = (n, f) => { for (let i = 0; i < n; i++) f(i, Math.random(), Math.random()); }, WARM = [[1, 0.95, 0.7], [1, 0.78, 0.25], [1, 0.5, 0.15]];
  /** 噴火花：n 根，速度 v，往 dir 方向散開 spread */
  const sparks = (x, y, n, v, dir = 0, spread = 6.3, cs = WARM) => many(n, (i, p, q) => { const a = dir + (p - 0.5) * spread, w = v * (0.35 + q * 0.9); add('spark', x, y, { vx: Math.cos(a) * w, vy: Math.sin(a) * w, g: 520, l: 0.25 + p * 0.4, s: 13 + q * 13, aim: 1, c: cs[i % cs.length], drag: 1.6 }); });
  const ringAt = (x, y, s, c = [1, 0.95, 0.75], a = 0.9) => add('ring', x, y, { s: s * 0.2, gs: s * 2.6, l: 0.42, c, a }), glowAt = (x, y, s, c = [1, 0.95, 0.8], l = 0.3, a = 0.9) => add('glow', x, y, { s, l, c, a });
  const puff = (x, y, n, dark, s = 12) => many(n, (i, p, q) => add('smoke', x + (p - 0.5) * s, y + (q - 0.5) * 6, { vx: (p - 0.5) * 26, vy: -26 - q * 26, s: s * (0.5 + p * 0.5), gs: s * 1.5, l: 0.9 + q * 0.7, c: dark ? [0.2, 0.17, 0.28] : [0.95, 0.94, 1], a: dark ? 0.62 : 0.5, add: 0, r: p * 6, vr: (q - 0.5) * 2 }));
  /** 碎片：小方塊往外噴，落到地上彈一下再消失 */
  const shed = (x, y, n, cs, away, big = 1) => many(n, (i, p, q) => chunks.push({ x, y, vx: away * (40 + p * 150) + (q - 0.5) * 120, vy: -120 - q * 190, fl: y + H * (0.16 + p * 0.06), s: (3 + q * 5) * big * (i ? 1 : 1.9), c: cs[i % cs.length], ax: [p, q, 1 - p], w: (p - 0.5) * 16, k: p * 6, l: 1.1 + q * 0.7 }));
  function effects(dt, real) {
    slow += (real * 1000 - slow) * 0.03; gl.depth(); gl.pix();
    for (let i = chunks.length - 1; i >= 0; i--) { const p = chunks[i]; if ((p.l -= dt) < 0) { chunks.splice(i, 1); continue; } p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > p.fl && p.vy > 0) { p.y = p.fl; p.vy *= -0.38; p.vx *= 0.6; p.w *= 0.5; } p.k += p.w * dt; const z = p.s * Math.min(1, p.l * 4); gl.draw(M('b' + p.c, () => box(p.c)), trs([p.x, p.y, 0], rot(p.ax[0], p.ax[1], p.ax[2], p.k), [z, -z, z]), { k: 3 }); }
    for (let i = fx.length - 1; i >= 0; i--) { const p = fx[i]; if ((p.l -= dt) < 0) { fx.splice(i, 1); continue; } const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy = p.vy * k + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.s += p.gs * dt; p.r = p.aim ? Math.atan2(p.vy, p.vx) : p.r + p.vr * dt; }
    gl.sprites(fx.map((p) => ({ ...p, a: p.a * Math.min(1, (p.l / p.L) * 1.6) })));
  }


  // ---------- 塔：畫面上自己記一份，等掉落、倒塌的動畫演完才跟規則那邊對齊 ----------
  const TS = {}, VH = 7.8, HY = 1.45, TOP = -1.35, parts = [], halo = []; let burst = 0, unit = 60, sk = 0, camY = 0, evY = 0, skyB = 0, skyAt = -1, uS = 0, mate = 0;
  const st = (T) => (TS[T.i] ??= { L: T.tw.map((q) => ({ x: q[0], b: q })), tilt: 0, tv: 0, deb: [], falls: [], D: null, sq: -1e9, wait: 0, mis: 0, r: 0, s: 0, top: { x: 0, y: 0, a: 0 }, run: 0 }), cubeOf = (b) => { const A = c.pl(b[3]) ? col(b[3]) : '#8a93a8', B = b[4] ? col(b[4]) : '#8a93a8'; return M('c' + A + B, () => cube(A, B)); };
  /** 畫面上的一格鏡頭：r 矩形、u 一單位幾像素（方塊寬 2）、cy 矩形中間對到塔的哪個高度 */
  const look = (r, u, cy) => { const k = gl.lens(r, r.w / u, r.h / u, 0.1, 0.2); return { r, u: k, cy, k: clamp(30 / k, 1, 3), X: (x) => r.x + r.w / 2 + x * k, Y: (y) => r.y + r.h / 2 - (y - cy) * k }; };
  const note = (T, text, cls = '') => { const e = cards[T.i]; if (!e) return; const f = h('span.fdmg' + cls, text); e.append(f); setTimeout(() => f.remove(), 1200); };
  const big1 = (T) => T === mine(); // 中間的大畫面是不是這一隊
  /** 這陣風有多少人扶對邊：0 到 1 */
  const propK = (T, w) => { const L = T.m.filter((p) => c.pl(p).on !== false); return L.length ? L.filter((p) => (p === c.you ? holdV : T.ev?.hold?.[p]?.[0]) === w.s).length / L.length : 0; };
  const spill = (S, x, y, vx, vy, b) => S.deb.push({ x, y, z: Math.random() * 0.8, vx, vy, a: 0, w: -vx * 0.5 - Math.sign(vx) * Math.random() * 2, l: 2.4, b });
  function land(T, S, D, t) {
    const n = S.L.length, F = S.F, me1 = big1(T), x = F?.X(2 * D.x) ?? 0, y = F?.Y(2 * n) ?? 0, u = F?.u ?? 20; S.wait = t + 480;
    if (D.q === 'miss') { const s = Math.sign(D.x - (S.L[n - 1]?.x ?? 0)) || 1; spill(S, 2 * D.x, 2 * n + 1, s * 2.4, -2, D.b); S.run = 0; if (me1) { pop('沒疊到！', 'r'); sound.bad(); buzz([30, 30, 60]); } else note(T, '沒疊到'); return; }
    S.L.push({ x: D.lx, b: D.b }); S.sq = t; S.tv += (D.lx - (S.L[n - 1]?.x ?? 0)) * 1.1; puff(x - u, y, 2, 0, u * 0.6); puff(x + u, y, 2, 0, u * 0.6); if (me1) { sound.noise(0.1, 0.5); sound.tone(120, 0.16, 'square', 0.22, 0, 60); shake = 5; buzz(30); }
    if (D.q === 'perfect') { S.run++; if (me1) { pop(S.run > 1 ? `完美！連 ${S.run} 次` : '完美！', 'k'); [659, 880, 1175].forEach((f, i) => sound.tone(f * (1 + Math.min(5, S.run) * 0.06), 0.2, 'triangle', 0.18, 0.05 + i * 0.06)); } for (const s of [-1, 1]) sparks(x + s * u, y, me1 ? 14 : 5, u * 7, s > 0 ? -0.35 : Math.PI + 0.35, 0.9); ringAt(x, y, u * 2, [1, 0.95, 0.6]); glowAt(x, y, u * 2.4, [1, 0.95, 0.7], 0.25); if (!me1) note(T, '完美', '.ok'); }
    else { S.run = 0; const d = D.lx - (S.L[n - 1]?.x ?? 0); if (me1 && Math.abs(d) > 0.3) pop('好險！', 'w'); }
  }
  function tumble(T, S, f, t) {
    const B = S.L.splice(f.at), me1 = big1(T); if (!B.length) return; B.forEach((q, i) => spill(S, 2 * q.x + S.tilt * (f.at + i) * 0.6, 2 * (f.at + i) + 1, f.s * (1.2 + i * 1.1 + Math.random()), 1 + i * 0.5, q.b)); S.run = 0; S.sq = -1e9; S.tv = -f.s * 1.2; void t;
    if (me1) { sound.boom(); shake = 16; buzz([120, 50, 120]); pop(`倒了 ${B.length} 塊！`, 'r'); } else { sound.noise(0.3, 0.16); note(T, `倒了 ${B.length} 塊`, '.r'); } if (S.F) { puff(S.F.X(0), S.F.Y(2 * f.at), 6, 0, S.F.u); }
  }
  /** 每一格算一次：放下去的方塊落地、倒塌、搖晃、碎片 */
  function step(T, t, dt) {
    const S = st(T), g = c.g, D = S.D, tw = T.tw; if (D && t - D.t > 300) { if (D.q) { S.D = null; land(T, S, D, t); } else if (t - D.t > 2500) S.D = null; }
    if (!S.D && S.falls.length && t > S.wait) tumble(T, S, S.falls.shift(), t);
    if (!S.D && !S.falls.length) { if (S.L.length !== tw.length) { S.mis += dt; if (S.mis > 0.4) S.L = tw.map((q) => ({ x: q[0], b: q })); } else { S.mis = 0; const k = 1 - Math.exp(-dt * 6); S.L.forEach((q, i) => { q.x += (tw[i][0] - q.x) * k; }); } }
    const L = lean(S.L.map((q) => q.x), 0, S.L.map((q) => q.b[5])); S.r = L.r; S.s = L.s; let to = L.s * 0.05 * Math.min(1.4, L.r); if (S.falls.length && !S.D) to += S.falls[0].s * 0.5;
    const e = g.phase === 'ev' && T.ev?.hold ? g.ev.list[g.ev.i] : null; if (e) { const n = now(); if (n > e.w) to += e.s * (n < e.t ? 0.06 : 0.07 + 0.3 * (1 - propK(T, e))); }
    S.tv += ((to - S.tilt) * 62 - S.tv * 5.5) * dt; S.tilt = clamp(S.tilt + S.tv * dt, -0.6, 0.6); for (let i = S.deb.length - 1; i >= 0; i--) { const q = S.deb[i]; if ((q.l -= dt) < 0) { S.deb.splice(i, 1); continue; } q.vy -= 20 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.w * dt; }
  }
  /** 畫一座塔。o.hat 塔頂放招牌小吃、o.y0 放下去的方塊從哪個高度掉 */
  function tower(T, F, t, o = {}) {
    const S = st(T), n = S.L.length, hv = F.r.h / F.u / 2 + 2.4, K = { k: F.k }, show = (y) => Math.abs(y - F.cy) < (o.hv || hv) && !(o.lo && y - F.cy < o.lo); if (show(0)) gl.draw(M('base', base), trs([0, -F.cy, 0], [0, 0, 0, 1], 1), K);
    const wob = S.tilt + Math.sin(t / (540 - 190 * Math.min(1, S.r)) + T.i * 2) * (0.007 + 0.05 * Math.max(0, S.r - 0.4)), m = Math.max(6, n); let px = 0, py = 0, top = { x: 0, y: -1, a: 0 };
    for (let i = 0; i < n; i++) { const q = S.L[i], a = (wob * (i + 1)) / m, s = Math.sin(a), e = Math.cos(a), x = px + s + 2 * q.x * e, y = py + e - 2 * q.x * s, z = i === n - 1 && t - S.sq < 260 ? 1 - 0.24 * Math.sin(((t - S.sq) / 260) * Math.PI) : 1, w = 1 + (1 - z) * 0.5, odd = q.b[1] % 2; px += s * 2; py += e * 2; top = { x, y, a }; if (show(y)) gl.draw(cubeOf(q.b), trs([x, y - F.cy - (1 - z), 0], mul(rot(0, 0, 1, -a), QUARTER(q.b[1])), [w, odd ? w : z, odd ? z : w]), t - S.sq < 140 && i === n - 1 ? { ...K, glow: [1, 1, 1, 0.4] } : K); if (show(y) && q.b[5]) gl.draw(M('glue', glue), trs([x, y - F.cy - (1 - z), 0], rot(0, 0, 1, -a), [w, z, w]), K); }
    S.top = top; if (o.hat && show(top.y)) gl.draw(M('hat' + T.name, () => hat(T.name)), trs([top.x, top.y - F.cy, 0], rot(0, 0, 1, -top.a), 1), K);
    for (const q of S.deb) if (show(q.y)) gl.draw(cubeOf(q.b), trs([q.x, q.y - F.cy, q.z + 1], mul(rot(0, 0, 1, q.a), QUARTER(q.b[1])), Math.min(1, q.l * 3)), K);
    const D = S.D; if (D?.b) { const k = clamp((t - D.t) / 300), y1 = 2 * n + 1, y0 = o.y0 ?? y1 + 4.5; gl.draw(cubeOf(D.b), trs([2 * D.x, y0 + (y1 - y0) * k * k - F.cy, 0], QUARTER(D.b[1]), 1), K); }
  }
  /** 吊車：滑車在軌道上跑，方塊跟在下面晃。y 方塊中心的高度（塔的座標） */
  function craneAt(T, F, y, n, o = {}) {
    const q = T.hang, b = T.blk, x = q ? 2 * crane(q, n) : 0, a = q ? Math.atan(x * 0.11) : 0, K = { k: F.k }, yv = y - F.cy, tx = x * 0.82, hy = yv + (o.rail ?? 3.4); if (o.long) gl.draw(M('b#2c2145', () => box('#2c2145')), trs([tx, hy, 0], [0, 0, 0, 1], [0.5, 0.25, 0.4]), K);
    const top = [x - Math.sin(-a) * -1.8, yv + 1.75], dx = tx - top[0], dy = hy - top[1], len = Math.hypot(dx, dy); gl.draw(M('b#2c2145', () => box('#2c2145')), trs([top[0] + dx / 2, top[1] + dy / 2, 0], rot(0, 0, 1, -Math.atan2(dx, dy)), [0.07, len / 2, 0.07]), { ...K, flat: 0 });
    const R = rot(0, 0, 1, a); gl.draw(M('hook', hook), trs([x, yv, 0], R, 1), K); if (q && b && !o.empty) { gl.draw(cubeOf([0, b.seed, b.lv, b.a, b.b]), trs([x, yv, 0], mul(R, QUARTER(b.seed)), 1), K); if (b.glue) gl.draw(M('glue', glue), trs([x, yv, 0], R, 1), K); } return x;
  }

  // ---------- 畫兩半方塊 ----------
  /** 兩半的網格 */
  const halfOf = (b, i) => { const p = pidOf(b, i), C = p ? col(p) : '#6d7890'; return M(`h${b.seed}/${b.lv}/${i}/${C}`, () => half(seam(b.seed, b.lv), i, C)); };
  function block(b, t, dt, r, one) {
    const s = sideOf(b), J = met && !snapAt && phase === 'build' ? met : null; let qa = qOf(b, 0), qb = qOf(b, 1), wob = 0; const err = gap(qa, qb), th = tol(b), T0 = snapAt ? (t - snapAt) / 1000 : -1, sx = shake > 0 ? (Math.random() - 0.5) * shake * 0.03 : 0;
    let k = Math.max(0, Math.min(1, 1 - (err - th) / 75)) ** 1.5 * 0.72, scale = 1, extra = [0, 0, 0, 1], glow = null, avg = slerp(qa, qb, 0.5); if (apply(avg, [1, 0, 0])[0] < 0) k = Math.min(k, 0.3);
    nearK += ((near && !snapAt && s >= 0 ? 1 : 0) - nearK) * (1 - Math.exp(-dt * 12)); if (nearK > 0.01 && !snapAt) { qa = slerp(qa, avg, 0.55 * nearK); qb = slerp(qb, avg, 0.55 * nearK); } if (near && !snapAt && s >= 0) glow = [1, 1, 1, 0.12 + 0.1 * Math.sin(t / 45)];
    if (J) { // 對準了，兩半面對面等著：按下去的那一半會往中間擠，彈開時往外彈再晃回來
      avg = slerp(snapQ[0], snapQ[1], 0.5); const e = ease((t - J.at) / 260), B = (t - boing) / 1000; qa = slerp(snapQ[0], avg, e); qb = slerp(snapQ[1], avg, e); wob = B < 0.9 ? Math.exp(-B * 4.5) * Math.cos(B * 15) : 0; k = 0.6 + 0.022 * Math.sin(t / 120); for (const i of [0, 1]) sqz[i] += ((pressed(b, pidOf(b, i)) ? 1 : 0) - sqz[i]) * (1 - Math.exp(-dt * 22)); glow = [1, 0.9, 0.5, 0.1 + 0.08 * Math.sin(t / 120)]; scale = 1 - 0.16 * e;
    } else sqz[0] = sqz[1] = 0;
    if (T0 >= 0) { avg = slerp(snapQ[0], snapQ[1], 0.5); const e = Math.min(1, T0 / 0.2), z = e * e * (2.4 * e - 1.4); qa = slerp(snapQ[0], avg, Math.min(1, e * 1.3)); qb = slerp(snapQ[1], avg, Math.min(1, e * 1.3)); k = 0.72 + 0.28 * z; glow = [1, 1, 1, Math.max(0, 1 - Math.abs(T0 - 0.24) / 0.22) * 0.85]; scale = 1 + 0.16 * Math.max(0, Math.sin(Math.min(1, Math.max(0, T0 - 0.2) / 0.3) * Math.PI)); extra = rot(0.15, 1, 0, Math.max(0, T0 - 0.3) * 4.5); }
    if (T0 >= 0.17 && !burst) { burst = 1; const x = r.x + r.w / 2, y = r.y + r.h / 2, q = apply(avg, [0, 1, 0]), a = Math.atan2(-q[1], q[0]); glowAt(x, y, unit * 2.6, [1, 0.96, 0.82], 0.32, 1); ringAt(x, y, unit * 2.4); ringAt(x, y, unit * 1.5, [1, 0.8, 0.35]); sparks(x, y, 24, unit * 6.5, a, 1); sparks(x, y, 24, unit * 6.5, a + Math.PI, 1); many(5, (i, u, v) => add('star', x + (u - 0.5) * unit * 3, y + (v - 0.5) * unit * 2.6, { s: 9 + u * 12, l: 0.35 + v * 0.35, vr: 2, c: [1, 0.97, 0.8] })); } if (T0 < 0) burst = 0;
    const D = 1.62, sep = (q, sgn) => { const v = apply(q, [sgn * 0.5, 0, 0]), z = T0 >= 0 ? 1 : 1 + 0.5 * (1 - k) + (J ? 0.72 - 0.62 * sqz[sgn > 0 ? 1 : 0] + Math.abs(wob) * 1.2 : 0); return [sgn * D * (1 - k) * (J ? 0.35 : 1) + v[0] * z * k, v[1] * z * k, v[2] * z * k]; }, hidden = el.classList.contains('blind');
    if (T0 < 0 && !hidden) for (const i of [0, 1]) { if (one && i !== s) continue; const v = one ? 0 : (i ? 1 : -1) * D * (1 - k); halo.push({ x: r.x + r.w / 2 + v * unit, y: r.y + r.h / 2 + unit * 0.1, s: unit * 1.9, t: FXT.glow, c: near ? [1, 0.95, 0.7] : [0.75, 0.72, 1], a: near ? 0.5 : 0.2, add: 1 }); } gl.sprites(halo); halo.length = 0; unit = gl.lens(r, 6.4, 3.4, 0.16, 0.34);
    for (const i of [0, 1]) {
      if ((one && i !== s) || (hidden && T0 < 0)) continue; const q = i ? qb : qa, v = one ? [0, 0, 0] : sep(q, i ? 1 : -1), pull = i === s && grab && T0 < 0 ? 1.05 : 1, c0 = apply(mul(extra, q), [i ? -0.5 : 0.5, 0, 0]), w = T0 >= 0.3 ? apply(extra, v) : v;
      gl.draw(halfOf(b, i), trs([w[0] + c0[0] * scale + sx, w[1] + c0[1] * scale, w[2] + c0[2] * scale], mul(extra, q), scale * pull), { glow: glow || (i === s && grab ? [1, 1, 1, 0.07] : locked(b, i) ? [0.45, 0.42, 0.6, 0.35] : null) });
    }
  }
  /** 小圖：我的半塊要轉成什麼樣子（隊友一動，它就跟著動，所以要喊「你不要動」） */
  function goalPic(b, s, r) { gl.depth(); gl.lens(r, 2.95, 2.95, 0.16, 0.26); const q = target(b, s); gl.draw(halfOf(b, s), trs(apply(q, [s ? -0.5 : 0.5, 0, 0]), q, 1), { k: 1.7 }); }
  const rect = (e) => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
  /** 中間的吊車畫面：拼好的方塊飛上鉤子、左右晃、放下去 */
  function site(T, b, r, t, dt) {
    const S = st(T), n = S.L.length, T0 = snapAt && b?.fit ? (t - snapAt) / 1000 : -1, on = !b || (b.fit && T0 > 0.7) || S.D || S.falls.length; sk += ((on ? 1 : 0) - sk) * (1 - Math.exp(-dt * (on ? 8 : 12))); if (!on && sk < 0.02) { sk = 0; return; }
    const to = 2 * n - TOP; camY = Math.abs(camY - to) > 9 ? to : camY + (to - camY) * (1 - Math.exp(-dt * 6)); gl.depth(); const sx = shake > 0 ? (Math.random() - 0.5) * shake : 0, F = (S.F = look({ ...r, x: r.x + sx }, r.h / VH, camY + (1 - sk) * 7)), y = camY + HY + (1 - sk) * 12, q = T.hang; seen = now();
    tower(T, F, t, { y0: camY + HY }); gl.draw(M('rail', rail), trs([0, y + 2.25 - F.cy, -0.6], [0, 0, 0, 1], 1), { k: F.k });
    const fly = T0 >= 0 && b?.fit && q ? clamp(Math.min(T0 - 0.85, (t - (S.hk === q.n ? S.ht : ((S.hk = q.n), (S.ht = t)))) / 1000) / 0.6) : 1, x = craneAt(T, F, y, seen, { rail: 2.1, long: 1, empty: fly < 1 });
    if (q && fly >= 1 && !S.D) { gl.pix(); const sh = S.L[n - 1]?.x ?? 0, hit = Math.abs(x / 2 - sh) < 0.95; halo.push({ x: F.X(x), y: F.Y(2 * n) + 2, s: F.u * 1.25, sx: 1, sy: 0.2, t: FXT.glow, c: [0.06, 0.03, 0.16], a: hit ? 0.8 : 0.25, add: 0 }); gl.sprites(halo); halo.length = 0; gl.lens(F.r, F.r.w / F.u, F.r.h / F.u, 0.1, 0.2); }
    if (q && b?.fit && fly < 1 && T0 >= 0.85) { const k = ease(fly), a0 = slerp(snapQ[0], snapQ[1], 0.5), sp = rot(0.15, 1, 0, (T0 - 0.3) * 4.5 * (1 - k)), R = slerp(mul(sp, a0), QUARTER(b.seed), k), z = (unit / F.u) * (1 - k) + k, p = [x * k, (y - F.cy) * k + Math.sin(k * Math.PI) * 0.5, 1.2 * (1 - k)]; for (const i of [0, 1]) { const o = apply(R, [(i ? 0.5 : -0.5), 0, 0]).map((v) => v * 1), c0 = apply(R, [i ? -0.5 : 0.5, 0, 0]); gl.draw(halfOf(b, i), trs(p.map((v, j) => v + (o[j] + c0[j]) * z), R, z), { k: F.k }); } if (Math.random() < dt * 40) add('star', F.X(p[0]), F.Y(p[1] + F.cy), { s: 8, l: 0.35, c: [1, 0.9, 0.5] }); }
  }

  // ---------- 突發狀況的畫面 ----------
  const birds = {}; let gustI = -1;
  function happen(T, F, t, dt) {
    const S = st(T), g = c.g, e = g.ev, n = now(), me1 = big1(T), v = T.ev; if (!e || !v) return;
    if (e.k === 'rock') {
      S.rocks = []; e.list.forEach((w, i) => { if (n < w.t || n > w.e || v.hit[i] || shot[i + '/' + e.t0] && me1) return; const k = (n - w.t) / (w.e - w.t), x1 = S.top.x, y1 = S.top.y - Math.floor(w.y * 2) * 2 + 0.6, x = x1 + w.s * (3.5 + w.a * 5.5) * (1 - k), y = y1 + 9.5 * (1 - k); gl.draw(M('rock', rockMesh), trs([x, y - F.cy, 1.5], rot(1, 0.4, w.s, t / 260 + i), 0.72), { k: F.k, glow: [1, 0.45, 0.1, 0.22 + 0.1 * Math.sin(t / 40)] });
        const X = F.X(x), Y = F.Y(y); S.rocks.push({ i, x: X, y: Y }); if (Math.random() < dt * (me1 ? 45 : 14)) add('smoke', X + (Math.random() - 0.5) * F.u, Y - F.u * 0.4, { vx: w.s * 40, vy: -50, s: F.u * 0.5, gs: F.u * 0.7, l: 0.4, c: Math.random() < 0.5 ? [1, 0.55, 0.15] : [1, 0.8, 0.3], a: 0.7, add: 1, r: t }); });
      if (me1 && S.rocks.length) halo.push(...S.rocks.map((q) => ({ x: q.x, y: q.y, s: F.u * 2.1 * (1 + 0.08 * Math.sin(t / 80)), t: FXT.ring, c: [1, 0.85, 0.3], a: 0.85, add: 1 })));
    }
    if (e.k === 'bird') {
      const B = (birds[T.i] ??= flock.appendChild(h('div.fbird', { svg: BIRD }))), z = clamp(F.u * 4.6, 34, 130), X = F.X(S.top.x), Y = F.Y(S.top.y + 1), out = v.out, fly = (k) => 1 - (1 - k) ** 2, j = S.peck ? Math.max(0, 1 - (t - S.peck) / 140) : 0; let x = X, y = Y, a = 0;
      if (n < e.go) { const k = fly(clamp((n - e.t0 - 300) / (e.go - e.t0 - 700))); x = X + (1 - k) * (W * 0.5 + 60); y = Y - (1 - k) * H * 0.5 - Math.sin(k * 9) * 8 * (1 - k); } else if (out && !S.fled) { S.fled = t; } if (S.fled) { const k = (t - S.fled) / 1000; x = X - k * k * W * 0.3; y = Y - k * (out < 0 ? 0.35 : 0.6) * H - k * 20; a = out > 0 ? -k * 500 : -12; } else if (n >= e.go) { const p = clamp((n - e.go) / (e.end - e.go || 7500)); y = Y - Math.abs(Math.sin(t / 110)) * z * 0.06 - p * z * 0.14; x = X + Math.sin(t / 60) * 1.5; }
      B.style.width = z + 'px'; B.style.transform = `translate(${(x - z / 2 + (Math.random() - 0.5) * 12 * j).toFixed(1)}px,${(y - z * 0.74).toFixed(1)}px) rotate(${a.toFixed(0)}deg) scale(${(1 + j * 0.12).toFixed(2)},${(1 - j * 0.14).toFixed(2)})`; B.classList.toggle('fast', !!S.fled || n < e.go); S.bx = x; S.by = y - z * 0.35;
      if (S.loot) { gl.draw(cubeOf(S.loot), trs([(x - F.X(0)) / F.u, -(y - F.r.y - F.r.h / 2) / F.u - 1, 1], mul(rot(0, 0, 1, Math.sin(t / 120) * 0.2), QUARTER(S.loot[1])), 1), { k: F.k }); }
    }
  }
  const evTidy = () => { for (const k of Object.keys(birds)) { birds[k].remove(); delete birds[k]; } for (const S of Object.values(TS)) { S.fled = 0; S.loot = null; S.rocks = []; S.peck = 0; } holdV = 0; propId = null; gustI = -1; };

  // ---------- 每一格 ----------
  const stop = loop(() => {
    const t = performance.now(), dt = Math.min(0.05, (t - prev) / 1000); prev = t; const g = c.g; if (!g || !gl || !W) return; const T = my(), b = cur(), s = sideOf(b), n = now(), wt = watch();
    if (b) steer(b, s, t, dt); if (b && phase !== 'team') for (const i of [0, 1]) { const p = pidOf(b, i); if (!p || p === c.you) continue; const o = live(b, i), d = (spots['q' + p] ??= { n: 0, q: null }); if (d.n !== b.n) { d.n = b.n; d.q = first(b.seed, i, b.lv); } if (o) d.q = slerp(d.q, o.q, 1 - Math.exp(-dt * 15)); }
    if (b && me && phase === 'build') { if (!locked(b, s) || !b.fit) { const q = pack(me.q).join(); if (t - sentAt > (q !== sentQ ? 66 : 500)) { sentAt = t; sentQ = q; c.fast([Math.round(n), ...pack(me.q), b.n, grab ? 1 : 0]); } } judge(b, t, dt); if (claim && !b.fit && !b.on && t - claim.at > 1500) { claim.at = t; c.act({ k: 'fit', n: b.n }); } if (mine1 && b.on && !b.fit && b.tap?.[c.you] == null && mine1.k === b.n + '/' + b.i && t - mine1.at > 500) { mine1.at = t; c.act({ k: 'press', n: b.n, i: b.i, t: mine1.t }); } }
    if (taps && t - tapAt > 180) { tapAt = t; c.act({ k: 'tap', v: Math.min(8, taps) }); taps = 0; }
    shake = Math.max(0, shake - dt * 30); hud(g, T, b, t); const can = free(), hid = el.classList.contains('blind'), showAim = can && !hid && s >= 0; el.classList.toggle('can', can); el.classList.toggle('aimed', showAim);
    if (b && phase !== 'team' && !hid && !b.fit) { const v = clamp(1 - (gap(qOf(b, 0), qOf(b, 1)) - tol(b)) / 110); meter.firstChild.style.transform = `scaleX(${v.toFixed(3)})`; meter.dataset.on = v > 0.97 ? 2 : v > 0.72 ? 1 : 0; }
    if (!gl.clear()) return; for (const q of g.T) step(q, t, dt); /* 塔晃得多厲害（0 到 1），配樂會讀 */ window.__wob = phase === 'build' || phase === 'ev' ? Math.max(...(wt ? g.T : [T]).map((q) => clamp(Math.max((st(q).r - 0.35) / 0.65, Math.abs(st(q).tilt) * 2.4)))) : 0; let sky1 = 0, vig = 0; const most = Math.max(5, ...g.T.map((q) => st(q).L.length));
    if (phase === 'end') sky1 = finale(g, t, dt);
    else if (phase !== 'team') { // 每一隊的塔都用同樣的比例，底下對齊，一眼就知道誰高
      const R = Object.entries(cards).map(([i, e]) => [g.T[i], rect(e.firstChild)]), u1 = Math.min(...R.map(([, r]) => Math.min(r.w / (wt ? 6.4 : 4.7), Math.max(wt ? 5 : 4.2, r.h / (2 * most + (wt ? 7.5 : 3.6)))))); uS = uS ? uS + (u1 - uS) * (1 - Math.exp(-dt * 4)) : u1; gl.depth();
      for (const [q, r] of R) { if (r.w < 10) continue; const S = st(q), hv = r.h / 2 / uS, up = 2 * S.L.length + (wt ? 6.8 : 2.9) - hv, F = look(r, uS, Math.max(hv - 0.7, up)), lo = up > hv - 0.7 ? 1 - hv : 0; // 太高了就只看塔的上半截，不然細到看不清楚
        if (wt || q !== mine()) S.F = F; tower(q, F, t, { lo, hat: !wt || !q.hang }); if (wt && phase === 'build') { const y = 2 * S.L.length + 5; if (q.hang) craneAt(q, F, y, n, { rail: 40 }); else if (q.blk && q.blk.kind !== 'blind') pair(q, F, y, t); } if (wt && phase === 'ev') happen(q, F, t, dt); }
      sky1 = climb(wt ? most - 1 : st(T).L.length);
      if (!wt) { const r = rect(mid); if (phase === 'build') { const T0 = snapAt && b?.fit ? (t - snapAt) / 1000 : -1; if (b && T0 < 0.85) { gl.depth(); unit = gl.lens(r, 6.4, 3.4, 0.16, 0.34); block(b, t, dt, r); bits(dt); } site(T, b, r, t, dt); if (showAim) goalPic(b, s, rect(aim)); vig = 1 - sk; }
        else { const S = st(T), u = r.h / 12.5, hv = 6.25, to = Math.max(hv - 0.8, 2 * S.L.length - 1.2); evY = evY ? evY + (to - evY) * (1 - Math.exp(-dt * 5)) : to; gl.depth(); const sx = shake > 0 ? (Math.random() - 0.5) * shake : 0, F = (S.F = look({ ...r, x: r.x + sx }, u, evY)); tower(T, F, t, { hat: g.ev?.k !== 'bird' }); happen(T, F, t, dt); gl.sprites(halo); halo.length = 0; } }
      if (phase === 'ev') { const w = g.ev.list[g.ev.i]; if (w && (g.ev.k === 'wind' || g.ev.k === 'storm') && n > w.w && Math.random() < dt * (n > w.t ? 46 : 12)) add('spark', w.s > 0 ? -20 : W + 20, Math.random() * H, { vx: w.s * (W * (1.5 + Math.random())), l: 0.75, s: 46 + Math.random() * 50, aim: 1, c: [0.85, 0.93, 1], a: 0.5 }); if (w && g.ev.i !== gustI && n > w.t && w.str) { gustI = g.ev.i; sound.noise(1.5, 0.28); } }
    } else if (b) { const r = rect(mid); r.y += H * 0.13; r.h *= 0.92; gl.depth(); unit = gl.lens(r, 6.4, 3.4, 0.16, 0.34); block(b, t, dt, r, 1); bits(dt); if (showAim) goalPic(b, s, rect(aim)); vig = 1; }
    skyB += (sky1 * H - skyB) * (phase === 'end' ? 1 : 1 - Math.exp(-dt * 2.2)); const y = Math.round(skyB * 2) / 2; if (y !== skyAt) { skyAt = y; sky.style.transform = `translate3d(0,${y}px,0)`; } const vg = vig.toFixed(1); if (vg !== el.vg) { el.vg = vg; el.style.setProperty('--vig', vg); }
    effects(dt, dt);
  });
  function bits(dt) { for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; if ((p.l -= dt) < 0) { parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 7 * dt; gl.draw(M('b' + TILE[p.k][0], () => box(TILE[p.k][0])), trs([p.x, p.y, 1.4], rot(1, p.k, 1, p.l * 9), p.s), { k: 3 }); } }
  /** 觀眾看的：塔上面畫正在拼的兩半 */
  function pair(T, F, y, t) { const b = T.blk; if (b.fit) return; const J = b.on ? [0, 1].map((i) => live(b, i)?.q || first(b.seed, i, b.lv)) : null; for (const i of [0, 1]) { const o = live(b, i), q = J ? slerp(J[0], J[1], 0.5) : o ? o.q : first(b.seed, i, b.lv), c0 = apply(q, [i ? -0.5 : 0.5, 0, 0]); gl.draw(halfOf(b, i), trs([(i ? 1 : -1) * (J ? 0.5 + (b.tap[pidOf(b, i)] != null ? -0.3 : 0.06 * Math.sin(t / 120)) : 1.5) + c0[0] * 0.8, y - F.cy + Math.sin(t / 500 + i) * 0.1 + c0[1] * 0.8, c0[2]], q, 0.8), { k: F.k }); } }

  // ---------- 最後量高度：鏡頭從地面一路往上，一層一層數，誰的塔先到頂就停 ----------
  let told = 0, tick = 0; const feet = {};
  function finale(g, t, dt) {
    const te = (now() - g.end) / 1000, N = g.T.map((T) => T.tw.length), top = Math.max(...N), dur = Math.min(6, top * 0.34 + 0.3), k = clamp((te - 1.1) / dur), f = top * (k < 0.75 ? k * 1.08 : 0.81 + 0.19 * ease((k - 0.75) / 0.25)), R = Object.entries(cards).map(([i, e]) => [g.T[i], e, rect(e.firstChild)]), rw = Math.min(...R.map((q) => q[2].w)), u = Math.min(H * 0.078, rw / 5.4); gl.depth(); void dt;
    for (const [T, e, r] of R) { const hv = r.h / u / 2, F = look(r, u, Math.max(hv - 0.7, 2 * f + hv * 0.12)), S = st(T), n = N[T.i], m = Math.min(n, Math.floor(f + 0.02)); S.F = F; tower(T, F, t, { hv: H / u / 2 + 3 }); if (e.cnt !== m) { e.cnt = m; e.querySelector('.tcf').textContent = `${m} 層`; } const done = f >= n - 0.02 && te > 1.1; if (done && !e.done) { e.done = 1; e.classList.add('fin'); if (n < top) { sound.tone(300, 0.25, 'triangle', 0.2, 0, 150); note(T, `${n} 層`, '.ok'); } }
      const A = (feet[T.i] ??= flock.appendChild(h('div.ffeet', T.m.map((p) => av(p, { face: 'joy' }, '.hop'))))), y = F.Y(S.top.y + 1); A.style.transform = `translate(${F.X(S.top.x).toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-92%)`; A.style.visibility = y > H + 40 || y < -40 ? 'hidden' : ''; }
    const q = Math.floor(f); if (q !== tick) { tick = q; if (q) sound.tone(330 * 1.05 ** q, 0.08, 'square', 0.1); } if (!told && te > 1.1 + dur + 0.15) { told = 1; verdict(g); } return climb(f);
  }
  function verdict(g) {
    const w = g.win.map((i) => g.T[i]), f = Math.max(...g.T.map((T) => T.tw.length)), own = mine(), solo = g.T.length === 1, ok = own ? g.win.includes(own.i) : g.win.length; for (const [i, A] of Object.entries(feet)) { const win = g.win.includes(+i); A.classList.toggle('won', win); if (!win && !solo) A.replaceChildren(...g.T[i].m.map((p) => av(p, { face: 'worry' }))); cards[i]?.classList.toggle('won', win); }
    over.replaceChildren(h('h1', solo ? (ok ? '目標達成！' : `疊了 ${f} 層`) : !w.length ? '沒有人疊起來' : w.length > 1 ? '平手！' : g.quick ? `${w[0].name}最先疊好！` : `${w[0].name}最高，${f} 層！`), h('p', solo ? (ok ? `疊到 ${f} 層` : `目標是 ${g.goal} 層，再試一次`) : g.tie ? '一樣高，比誰的塔比較直' : own ? (ok ? '恭喜，你們贏了' : '你們輸了，再玩一場吧') : '')); if (ok) { confetti(90); sound.win(); } else sound.bad();
    for (const i of g.win) { const S = st(g.T[i]), F = S.F; if (F) { ringAt(F.X(0), F.Y(S.top.y), 90); sparks(F.X(0), F.Y(S.top.y + 1), 30, 320, -1.57, 2.8); } }
  }

  // ---------- 文字介面 ----------
  let cards = {}, sig = '', hs = '', ws = null, cs = '', ps1 = '', soon = 0; const NEXT = { wind: '好像要起風了', bird: '有鳥飛過來了', rock: '天上有東西掉下來了', storm: '最後一點時間！' };
  function hud(g, T, b, t) {
    const n = now(), left = (phase === 'end' || phase === 'team' ? g.until : g.fin) - n; if (phase === 'build' || phase === 'ev') { bar(tb, left / (g.fin - g.t0)); const q = secs(left), x = g.quick ? String(q) : `${Math.floor(q / 60)}:${String(q % 60).padStart(2, '0')}`; if (x !== cs) { cs = x; clock.textContent = x; } }
    const jb = joining(), cq = jb?.cnt && n > jb.cnt - 1950 && n < jb.cnt + 450 ? (n >= jb.cnt ? '按！' : String(Math.min(3, 1 + Math.floor((jb.cnt - n) / 650)))) : ''; if (cq !== (cnt.q || '')) { cnt.q = cq; cnt.replaceChildren(...(cq ? [av([jb.a, jb.b].find((p) => p !== c.you) ?? jb.a, { face: 'joy' }), h('b' + (cq === '按！' ? '.go' : ''), cq)] : [])); if (cq) sound.tone(cq === '按！' ? 880 : 440, 0.12, 'square', 0.16); }
    const hp1 = b && phase !== 'team' ? help(b, T) : null, j = hp1 ? hp1.join() : ''; if (j !== hs) { hs = j; el.dataset.adv = hp1?.[0] && free() ? hp1[0] : ''; hint.replaceChildren(...(hp1 ? [hp1[0] ? h('i', { svg: arrow(hp1[0]) }) : '', h('b', hp1[1])] : [])); }
    const up = phase === 'build' && !g.quick && g.until - n < 6000 ? NEXT[PLAN[g.st + 1]?.[0]] : '', f = T.tw.length, O = g.T.filter((q) => q !== T).sort((a, q) => q.tw.length - a.tw.length)[0], d = O ? f - O.tw.length : 0, wt = up || (phase !== 'build' && phase !== 'ev' ? '' : watch() ? '' : !O ? `目標 ${g.goal} 層` : g.quick ? '先疊三層就贏' : d > 0 ? `領先 ${d} 層` : d < 0 ? `輸${O.name} ${-d} 層` : '目前一樣高'); if (wt !== ws) { ws = wt; clock.parentElement.dataset.note = wt; clock.parentElement.classList.toggle('hot', !!up); }
    if (up) { const q = secs(g.until - n); if (q !== soon) { soon = q; sound.tick(); } } if (over.cd) { const q = secs((phase === 'ev' ? g.ev?.go : g.until) - n); if (over.cd.q !== q) { over.cd.q = q; over.cd.textContent = q; } } if (phase === 'ev' && over.k?.startsWith('ev') && g.ev && n >= g.ev.go) overlay();
    const e = phase === 'ev' && mine() && T.ev?.hold && n > g.ev.go - 500 ? g.ev.list[g.ev.i] : null, who = (v) => (e ? T.m.filter((p) => (p === c.you ? holdV : T.ev.hold[p]?.[0]) === v) : []), k = e ? [e.s, holdV, who(1), who(-1), n > e.w].join('|') : ''; if (k !== ps1) { ps1 = k; el.classList.toggle('prop', !!e); if (e) for (const v of [-1, 1]) { const q = props[v], on = n > e.w && e.s === v, L = who(v); q.classList.toggle('on', on); q.classList.toggle('ok', on && holdV === v); q.classList.toggle('no', holdV === v && e.s !== v && n > e.w); q.children[1].textContent = on ? (holdV === v ? '扶住了！' : '按住這邊') : holdV === v && n > e.w ? '換另一邊！' : ''; q.lastChild.replaceChildren(...L.map((p) => av(p))); } }
    const hb = phase === 'ev' && g.ev?.k === 'bird' && mine() && T.ev && n > g.ev.go && !T.ev.out; el.classList.toggle('peck', !!hb); if (hb) { hp.firstChild.style.transform = `scaleX(${Math.max(0, (T.ev.hp - taps) / T.ev.max).toFixed(3)})`; }
  }
  function teamCards() {
    const g = c.g, T0 = my(), k = JSON.stringify([g.T.map((T) => [T.tw.length, T.m, T.hang?.pid]), phase, T0?.i, watch(), c.s.players.map((p) => p.c + p.name + p.on)]); if (k === sig) return; sig = k;
    const make = (T) => { let e = cards[T.i]; if (!e) { e = h('div.tc', h('div.tcb'), h('div.tcn', h('b'), h('b.tcf.num'), h('div.tcm'))); cards[T.i] = e; } const [nm, f, m] = e.children[1].children; nm.textContent = T.name; if (phase !== 'end') f.textContent = `${T.tw.length} 層`; else if (e.cnt == null) f.textContent = '0 層'; m.replaceChildren(...T.m.map((p) => h('span.av' + (c.pl(p).on === false ? '.off' : ''), { svg: slimeSVG(c.pl(p).c, { hat: c.pl(p).hat }) }))); return e; };
    cards = Object.fromEntries(Object.entries(cards).filter(([i]) => g.T[i])); const A = make(T0), rest = g.T.filter((T) => T !== T0).map(make); if (fl.firstChild !== A || fl.children.length !== 1) fl.replaceChildren(A); if (rest.length !== fr.children.length || rest.some((e, i) => fr.children[i] !== e)) fr.replaceChildren(...rest); fr.dataset.n = rest.length; el.style.setProperty('--n', g.T.length);
  }
  function overlay() {
    const g = c.g, n = now(), intro = phase === 'ev' && g.ev && n < g.ev.go, k = intro ? 'ev' + g.ev.t0 : phase; if (over.k === k) return; over.k = k; over.cd = null; over.className = 'mfover';
    if (phase === 'team') {
      const T = mine(), mates = T ? T.m.filter((p) => p !== c.you) : []; over.classList.add('tm'); over.cd = h('b.num.mfcd'); const one = (T) => h('div.ftm', h('div.row', T.m.map((p) => av(p, { face: 'joy' }, '.hop'))), h('h2', T.name));
      over.replaceChildren(...(T ? [h('div.ftm', h('div.row', T.m.map((p) => av(p, { face: 'joy' }, '.hop'))), h('h2', mates.length ? `你和${mates.map((p) => c.pl(p).name).join('、')}一隊` : '你一個人一隊'), h('p', `你們是「${T.name}」，${g.T.length > 1 ? (g.quick ? '最先疊到三層就贏' : '塔疊得最高就贏') : `目標 ${g.goal} 層`}`)), h('p.fhow', h('b', '用手指滑，轉成左上角的樣子'))] : [h('div.fall', g.T.map(one)), h('p.fhow', h('b', '兩個人一隊，把方塊拼好往上疊，塔最高的贏'))]), over.cd);
    } else if (intro) { const E = EV[g.ev.k]; over.classList.add('vs', 'ev'); over.cd = h('b.num.mfcd'); over.replaceChildren(h('h1', E.n), h('p', E.how), over.cd); sound.alarm(); buzz([60, 40, 60]); }
    else if (phase === 'end') { over.classList.add('vs'); over.replaceChildren(h('h1', g.quick ? '時間到！' : '量量看誰最高！')); if (g.quick && g.win.length) over.firstChild.textContent = '疊好了！'; if (g.T.length === 1) over.firstChild.textContent = '量量看疊了幾層！'; sound.go(); }
    else over.replaceChildren();
  }
  const evTitle = () => { const E = EV[c.g.ev?.k]; if (!E) return; key = ''; title.textContent = E.n; tip.textContent = E.how; whoL.replaceChildren(); whoR.replaceChildren(); ctl.replaceChildren(); };

  const api = {
    fast(f) { for (const [p, d] of Object.entries(f)) if (Array.isArray(d) && d.length >= 7 && p !== c.you) { if (spots[p] && spots[p].at > d[0]) continue; spots[p] = { at: d[0], q: unpack(d.slice(1, 5)), n: d[5], grab: d[6] }; } },
    event(m, x) {
      c = x; const T = c.g?.T?.[m.T], t = performance.now(), own = T && T === mine(); if (!T) return; const S = st(T);
      if (m.k === 'bounce') { if (own) bounced(m); else if (watch()) note(T, '彈開了', '.r'); } if (m.k === 'fit' && m.glue && watch()) note(T, '超同步', '.ok');
      if (m.k === 'land') { if (S.D?.n !== m.n) S.D = { n: m.n, t, x: m.x }; Object.assign(S.D, { q: m.q, lx: m.b[0], b: m.b, x: S.D.x ?? m.x }); }
      if (m.k === 'fall') { S.falls.push(m); if (!S.D && t > S.wait) S.wait = t + (m.why === 'drop' ? 400 : 250); }
      if (m.k === 'bump') { S.tv -= (c.g.ev?.list[m.i]?.s || 1) * 2.2; if (S.F) { const X = S.F.X(S.top.x), Y = S.F.Y(S.top.y); blast(X, Y); shed(X, Y, 6, ['#8a6a78', '#6a4d62', '#ff9f43'], 0.4); } if (own) { shake = 12; sound.boom(); buzz([90, 40, 60]); pop('被撞到了！', 'r'); } }
      if (m.k === 'pow' && m.pid !== c.you) { const q = S.rocks?.find((r) => r.i === m.i); if (q) blast(q.x, q.y); }
      if (m.k === 'shoo') { if (own) { pop('趕走了！', 'k'); sound.ok(); } else note(T, '趕走了', '.ok'); }
      if (m.k === 'steal') { S.loot = m.b; S.L.pop(); S.sq = -1e9; if (own) { pop('被搬走一塊！', 'r'); sound.bad(); } else note(T, '被搬走一塊', '.r'); }
      if (m.k === 'zone' && m.first) { toast(own ? `你們${ZONE[m.z][1]}！` : `${T.name}${ZONE[m.z][1]}！`); sound.ok(); }
    },
    update(x) {
      c = x; const g = c.g; if (!g?.T) return; const ph = g.phase, own = mine(); if (ph !== phase) { if (phase === 'ev') evTidy(); phase = ph; phaseAt = performance.now(); el.dataset.ph = ph; el.classList.toggle('wide', ph === 'end' || watch()); el.classList.toggle('watch', watch()); hint.replaceChildren(); hs = ''; if (ph === 'team') { me = { q: first(7, 0), t: first(7, 0) }; el.dataset.side = 't'; } if (ph === 'build') { sound.go(); if (!snapAt) { key = ''; } } if (ph === 'end') { unjoin(); me = null; key = ''; el.classList.remove('blind'); } if (ph === 'ev') { unjoin(); big?.remove(); el.classList.remove('blind'); grab = false; pts.clear(); evY = 0; evTitle(); } }
      const T = my(), b = T?.blk; teamCards(); if (ph === 'build' && own) {
        if (b && !b.fit && T.i + '/' + b.n !== key) { if (me && mate === T.i + '/' + b.n) { const k = me; fresh(b, T); if (me) me = k; } else { for (const k of Object.keys(mesh)) if (k[0] === 'h' && k[1] !== 'o' && k[1] !== 'a') { gl?.free(mesh[k]); delete mesh[k]; } fresh(b, T); } mate = key; }
        if (b?.on && !b.fit) { if (met?.n !== b.n) meet(b); else joinUI(b); } if (b?.fit && !snapAt) { if (now() - b.fit < 1500) snap(b); else { snapAt = performance.now() - 2000; snapQ = [first(b.seed, 0, b.lv), first(b.seed, 1, b.lv)]; } } if (T.hang) hung(T); if (!b) { me = null; snapAt = 0; unjoin(); if (key) { key = ''; title.textContent = ''; tip.textContent = ''; } whoL.replaceChildren(); whoR.replaceChildren(); ctl.replaceChildren(); el.classList.remove('blind'); } } else if (ph === 'build' && !own) { title.textContent = ''; tip.textContent = ''; } overlay();
    },
    destroy() { stop(); ro.disconnect(); unsharp(); gl?.close(); delete window.__fit; delete window.__wob; },
  };
  window.__fit = { get me() { return me; }, set q(v) { if (me) me.q = me.t = v; }, set magnet(v) { magnet = v; }, still() { glide = [0, 0]; rollV = 0; }, get target() { const b = cur(); return b && target(b, sideOf(b)); }, get g() { return c.g; }, get you() { return c.you; }, get hold() { return hold; }, get rocks() { return st(my()).rocks; }, get prop() { return holdV; }, get seen() { return seen; }, get seen1() { return now(); }, qOf, center, TS, get motion() { return motion; } };
  return api;
}
fit.prepareLabel = '準備好了';
fit.prepare = async () => {
  const D = window.DeviceOrientationEvent; try { if (!D) throw 0; if (D.requestPermission && (await D.requestPermission()) !== 'granted') throw 0; removeEventListener('deviceorientation', onTilt); lastQ = null; addEventListener('deviceorientation', onTilt); await new Promise((r) => setTimeout(r, 500)); if (motion !== 'ok') throw 0; return ''; } catch { if (motion !== 'ok') motion = 'no'; return ''; }
};
