// 史萊姆躲貓貓的畫面：找地方黏上去、吸顏色塗自己、當鬼丟水球、公布答案。3D 在 hide-gl.js，塗色在 hide-paint.js。
import { h, slimeSVG, sound, buzz, loop, toast, confetti, COLORS } from '../ui.js';
import { Ghosts, stick, slimeImg, dpr, sharp } from '../live.js';
import { size } from '../stage.js';
import { STAGE, HINT, SHOW, LEAD, AMMO, ammo, rate, hidden } from '../engine/games/hide.js';
import { MAPS, EYE, NEED, SHAPES, dims, look, ray, slide, seenFrom, struck, gaze, clear, backed, core, frame, grid, tidy, add, sub, dot, len, norm } from '../engine/games/hide-map.js';
import { Stage, view, unproject, project, pick, place, light, mesh } from './hide-gl.js';
import { Skin, BRUSH, auto, alike, around, real, unpack } from './hide-paint.js';

const { sin, cos, min, max, abs, PI, atan2, floor, round, hypot, random } = Math, FOV = 0.98, WAIT = 7000;
const svg = (s) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`;
const SH = ['<circle cx="12" cy="12" r="8" fill="currentColor"/>', '<rect x="4.500" y="4.500" width="15" height="15" rx="2.500" fill="currentColor"/>', '<rect x="8" y="2.500" width="8" height="19" rx="3.500" fill="currentColor"/>', '<path d="M3 9l18-3v12L3 15z" fill="currentColor"/>'].map(svg);
const IC = { pipe: svg('<path d="M13.500 6.500l4 4M11 9l4 4-8 8H3v-4z"/><path d="M14 5.500l2-2a2.800 2.800 0 0 1 4 4l-2 2z" fill="currentColor"/>'), undo: svg('<path d="M9 6L4 11l5 5M4 11h10a5 5 0 0 1 0 10h-3"/>'), fill: svg('<path d="M5 12l7-7 8 8-7 7zM5 12h14" fill="currentColor"/><path d="M20.500 17v3"/>'), up: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'), down: svg('<path d="M19 14A8 8 0 1 1 10 5a6.500 6.500 0 0 0 9 9z" fill="currentColor"/>'), drop: '<svg viewBox="0 0 24 24"><path d="M12 2.500c4 5 7 8 7 12a7 7 0 0 1-14 0c0-4 3-7 7-12z" fill="#5fc8ff" stroke="#1c1430" stroke-width="2"/></svg>', note: svg('<path d="M9 18V5l11-2v13"/><circle cx="6.500" cy="18" r="2.500" fill="currentColor"/><circle cx="17.500" cy="16" r="2.500" fill="currentColor"/>') };
const rgb = (c) => `rgb(${c.map((v) => round(max(0, min(255, v))))})`, hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const cv = (w, hh, f) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; f(c.getContext('2d'), w, hh); return c; };
const ART = {
  blob: () => cv(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.6, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }),
  ring: () => cv(128, 128, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.stroke(); }),
  ball: () => cv(64, 64, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fill(); g.fillStyle = 'rgba(20,10,60,.2)'; g.beginPath(); g.arc(32, 32, 28, 0.2, 2.4); g.fill(); }),
  splat: () => cv(128, 128, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 34, 0, 7); g.fill(); for (let i = 0; i < 11; i++) { const a = i * 0.5712 + 0.2, r = 40 + ((i * 37) % 17), s = 6 + ((i * 53) % 9); g.lineWidth = s * 1.3; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + cos(a) * r * 0.9, 64 + sin(a) * r * 0.9); g.stroke(); g.beginPath(); g.arc(64 + cos(a) * r, 64 + sin(a) * r, s, 0, 7); g.fill(); } }),
  note: () => cv(64, 64, (g) => { g.fillStyle = '#fff'; g.strokeStyle = '#1c1430'; g.lineWidth = 6; g.font = '900 54px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText('♪', 32, 34); g.fillText('♪', 32, 34); }),
};

export default function hide(root, c0) {
  let c = c0, V = null, mode = '', prev = performance.now(), M = null, st = -1, ph = '', stop = null, dead = false;
  const canvasEl = h('canvas.hd-cv'), ui = h('div.hd-ui'), knob = h('div.knob', h('i')), body = h('div.full.hd', canvasEl, ui, knob), gh = new Ghosts(110); knob.style.display = 'none'; root.append(h('div.hud', { style: { display: 'none' } }), body);
  let G3 = null; try { G3 = new Stage(canvasEl); } catch (e) { console.error(e); } if (!G3?.g) ui.append(h('div.hd-big', '這支手機的瀏覽器不能顯示 3D，換 Chrome 或 Safari 再試一次'));
  const me = { x: 0, z: 0, yaw: PI, pitch: 0, bob: 0 }, orb = { az: 0, el: 0, far: 0, d: 1.7 }; let sh = 3, rot = 0, aim = null, aimOk = false, aimAt = 0, mine = null, moving = false, fixing = false, skin = null, sentVer = 0, sentAt = 0, dirtyAt = 0;
  let cur = [255, 255, 255], recent = [], near_ = [], brush = 1, drop = null, picking = false, learn = { pick: 0, paint: 0, turn: 0 }; try { learn = JSON.parse(localStorage.getItem('sp-hide2') || 'null') || learn; } catch { /* 沒存過 */ }
  const skins = new Map(), reals = new Map(), lights = new Map(), popped = new Map(), flights = [], splats = [], bits = [], notes = []; let feed = [], pend = { v: 0, ms: 0, at: 0, k: 0, buzz: 0 }, thrown = 0, whisAt = 0, hintAt = {}, stepAt = {}, msgT = 0, E = {}, okd = 0, showI = -9, spec = null, pv = null;
  const nm = (id) => (id === c.you ? '你' : c.pl(id).name), my = () => c.g.P?.[c.you], mb = () => c.g.B?.[c.you], ghost = () => c.g.S.includes(c.you), col = (id) => COLORS[c.pl(id).c % COLORS.length], tint = (id) => hex(col(id)), who = (id, face = 'happy') => h('span.av', { svg: slimeSVG(c.pl(id).c, { hat: c.pl(id).hat, face }) });
  const v = stick(body, knob, (e) => (!joy(e) ? 0 : (mode === 'seek' || mode === 'tour') && !onBase(e) ? () => throwAt(...nd(xy(e))) : 1)); // 當鬼時，左半邊點一下是丟水球，推了才是走路

  /* ---------- 現在該看什麼畫面 ---------- */
  function modeOf() {
    const g = c.g, b = mb(); if (g.phase === 'card' || g.phase === 'show') return g.phase; if (!c.in || !g.ps.includes(c.you)) return 'watch';
    if (ghost()) return g.phase === 'hunt' ? 'seek' : 'tour'; if (!b) return 'watch'; if (g.phase === 'hunt' && b.run) return 'run'; if (g.phase === 'hide' && (!mine || moving)) return 'walk'; return !mine ? 'watch' : g.phase === 'hunt' && !fixing ? 'peek' : 'paint';
  }
  const peek = { yaw: 0, pitch: 0, at: 0 }, STICK = ['walk', 'run', 'tour', 'seek', 'paint', 'peek'], fp = () => ['walk', 'run', 'tour', 'seek'].includes(mode);
  const onBase = (e) => { const b = v.base.getBoundingClientRect(); return hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) < b.width * 0.72; };
  function joy(e) { if (e.target.closest?.('button')) return false; if (!STICK.includes(mode)) return false; if (mode === 'paint' || mode === 'peek') return onBase(e); return e.clientX < size.w * 0.42; }

  /* ---------- 介面 ---------- */
  const btn = (cls, label, f, icon) => { const b = h('button.' + cls, icon ? h('i', { svg: icon }) : null, label ? h('span', label) : null); b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); f(b); }); return b; };
  function enter(m) {
    const was = mode; mode = m; E = {}; ui.replaceChildren(); knob.style.display = 'none'; body.dataset.m = m; body.classList.toggle('nojoy', !STICK.includes(m)); aimAtColor(false); if (v.base) v.base.lastChild.textContent = { paint: '轉角度', peek: '轉頭' }[m] || '移動';
    const top = h('div.hd-top', (E.lab = h('span')), (E.clock = h('b.num'))); E.msg = h('div.hd-msg'); E.feed = h('div.hd-feed'); ui.append(top, E.msg, E.feed); if (c.g.phase === 'card') top.style.display = 'none'; draw();
    if (m === 'card') return card(); if (m === 'show') { showI = -9; E.cap = h('div.hd-cap'); E.like = btn('hd-go', '厲害！', like); E.like.style.display = 'none'; ui.append(E.cap, E.like); return; }
    if (m === 'watch') { E.list = h('div.hd-list'); ui.append(E.list); return; }
    if (fp() && !['walk', 'run', 'tour', 'seek'].includes(was)) start(m);
    if (m === 'walk' || m === 'run') {
      E.shapes = h('div.hd-shapes', SHAPES.map((s, i) => { const b = btn('hd-sh', s.n, () => { sh = i; sound.tap(); mark(); }, SH[i]); b.dataset.i = i; return b; }), btn('hd-sh', '轉一下', () => { rot = (rot + 1) % 8; sound.tap(); }, svg('<path d="M20 12a8 8 0 1 1-3-6.200M20 3v5h-5"/>'))); ui.append(h('i.hd-x'), E.shapes, (E.go = btn('hd-go', '躲這裡', stickIt))); mark();
      if (m === 'walk' && mine) ui.append(h('div.hd-chips', btn('hd-chip', '不換了', () => { moving = false; })));
    }
    if (m === 'seek' || m === 'tour') { E.ammo = h('div.hd-ammo', Array.from({ length: AMMO }, () => h('i', { svg: IC.drop }))); ui.append(h('i.hd-x'), E.ammo, btn('hd-go.throw', '丟水球', () => throwAt(0, 0))); if (m === 'seek') { E.left = h('div.hd-list'); ui.append(E.left); } }
    const run = () => { c.act({ k: 'run' }); flush(); };
    if (m === 'peek') { E.eye = h('div.hd-eye'); peek.yaw = faceYaw(mine); peek.pitch = 0; peek.at = 0; E.go = btn('hd-go.whistle', '吹口哨', whistle, IC.note); ui.prepend(E.eye); ui.append(E.go, h('div.hd-chips', btn('hd-chip', '換地方', run), btn('hd-chip', '補顏色', () => { fixing = true; }))); }
    if (m === 'paint') {
      const hunt = c.g.phase === 'hunt'; E.eye = h('div.hd-eye'); E.pal = h('div.hd-pal'); E.sizes = h('div.hd-sizes', BRUSH.map((r, i) => { const b = btn('hd-size', '', () => { brush = i; sound.tap(); mark(); }); b.append(h('i', { style: { width: 9 + i * 8 + 'px', height: 9 + i * 8 + 'px' } })); b.setAttribute('aria-label', ['細的筆', '中的筆', '粗的筆'][i]); b.dataset.i = i; return b; }));
      E.go = hunt ? btn('hd-go.whistle', '吹口哨', whistle, IC.note) : btn('hd-go', '塗好了', done); E.zoom = h('canvas', { width: 118, height: 118 }); E.loupe = h('div.hd-loupe', E.zoom); E.loupe.style.display = 'none'; E.line = h('div.hd-line'); E.pick = btn('hd-pick', '吸顏色', () => { aimAtColor(!picking); sound.tap(); }, IC.pipe);
      ui.prepend(E.eye, E.line); ui.append((E.bar = h('div.hd-bar', E.pick, E.pal)), (E.tools = h('div.hd-tools', E.sizes, h('div.hd-two', btn('hd-t', '變亮', () => shade(1.09), IC.up), btn('hd-t', '變暗', () => shade(0.91), IC.down)), h('div.hd-two', btn('hd-t', '塗滿', () => { skin.keep(); skin.fill(cur); touched(); sound.pop(); }, IC.fill), btn('hd-t', '上一步', () => { if (skin.undo()) { touched(); sound.tap(); } }, IC.undo)), E.go)), h('div.hd-chips', hunt ? btn('hd-chip', '看外面', () => { fixing = false; }) : btn('hd-chip', '換地方', () => { moving = true; if (mb()?.ok) c.act({ k: 'done', on: false }); }), !hunt && btn('hd-chip', '換形狀', () => { sh = ((mine?.sh ?? sh) + 1) % 4; restick(); }), !hunt && btn('hd-chip', '轉一下', () => { rot++; restick(PI / 4); }), btn('hd-chip', '退後看', (b) => { orb.far = orb.far ? 0 : 1; b.lastChild.textContent = orb.far ? '靠近看' : '退後看'; })), E.loupe); mark(); palette();
    }
  }
  const mark = () => { for (const b of E.shapes?.children || []) b.classList.toggle('on', +b.dataset.i === sh); for (const b of E.sizes?.children || []) b.classList.toggle('on', +b.dataset.i === brush); };
  /** 開始或結束吸顏色。吸的時候身體先變透明，才看得到、也吸得到身體後面的顏色 */
  function aimAtColor(on) { picking = on; drop = null; body.classList.toggle('picking', on); if (!E.pick) return; put(E.pick.lastChild, on ? '取消' : '吸顏色'); E.loupe.style.display = 'none'; if (!on) E.line.replaceChildren(); say(on ? '按住背景，用放大鏡對準，放開就選好' : '', on ? 6000 : 0); }
  /** 調色盤：正在用的、剛剛吸過的，再來是身體旁邊有的顏色 */
  function palette() {
    if (!E.pal) return; const L = mine ? lit('me', mine).L : [1, 1, 1], see = (q) => rgb(q.map((x, i) => x * L[i])), most = max(3, min(8, floor((E.tools.offsetLeft - E.bar.offsetLeft - 140) / 41))), old = recent.slice(0, 4), L2 = [...old, ...near_.filter((q) => old.every((r) => apart(q, r) > 16))].slice(0, most);
    E.pal.replaceChildren(h('i.now', { style: { background: see(cur) } }), ...L2.map((q) => { const b = btn('hd-c' + (apart(q, cur) < 2 ? '.on' : ''), '', () => { cur = q; sound.tap(); palette(); }); b.style.background = see(q); b.setAttribute('aria-label', old.includes(q) ? '吸過的顏色' : '旁邊的顏色'); return b; }));
  }
  const apart = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const shade = (k) => { cur = cur.map((x) => max(0, min(255, x * k + (k > 1 ? 3 : 0)))); palette(); sound.tap(); };
  function card() {
    const g = c.g, S = STAGE[g.st], role = !c.in ? '' : ghost() ? '你先當鬼' : '你要躲起來'; ui.append(h('div.hd-card', h('div.small', `第 ${g.st + 1} 關`), h('h1', S.n), h('p', S.tip), g.S.length ? h('div.hd-gh', h('span', '這一關先當鬼的是'), ...g.S.map((p) => h('div', who(p, 'sly'), h('b', nm(p))))) : null, role && h('h2', role), role && h('p.small', ghost() ? '大家在躲的時候，你先逛一圈，記住東西的位置。' : `${round((S.hide * (g.tm === 2 ? 1.5 : 1)) / 1000)} 秒內找地方黏上去，把自己塗成背景的樣子。`)));
  }
  const say = (t, ms = 2600) => { if (!E.msg) return; if (t) E.msg.textContent = t; E.msg.classList.toggle('on', !!t); msgT = performance.now() + ms; };
  const draw = () => E.feed?.replaceChildren(...feed.slice(-3).map((f) => h('div', f.t)));
  const tell = (t) => { feed.push({ t, at: performance.now() }); draw(); };

  /* ---------- 走路和找地方 ---------- */
  function start(m) {
    const b = mb(); let x = M.spawn[0], z = M.spawn[1]; me.yaw = PI; me.pitch = -0.08; const s = mine || b?.s;
    if (s && (m === 'seek' || m === 'run' || m === 'walk')) { const G = grid(M), t = [s.p[0] + s.n[0] * 1.3, s.p[2] + s.n[2] * 1.3], i = G.free.reduce((a, j) => { const [p, q] = G.at(j), [r, w] = G.at(a); return hypot(p - t[0], q - t[1]) < hypot(r - t[0], w - t[1]) ? j : a; }, G.free[0]); [x, z] = G.at(i); me.yaw = m === 'seek' ? atan2(M.W / 2 - x, M.D / 2 - z) : atan2(s.p[0] - x, s.p[2] - z); }
    else { x += (c.g.ps.indexOf(c.you) % 5 - 2) * 0.55; } [me.x, me.z] = slide(M, x, z);
  }
  function walk(dt) {
    const f = [sin(me.yaw), cos(me.yaw)], r = [-f[1], f[0]], l = min(1, hypot(v.x, v.y)); if (l > 0.12) { const q = 2.25 * dt; [me.x, me.z] = slide(M, me.x + (f[0] * -v.y + r[0] * v.x) * q, me.z + (f[1] * -v.y + r[1] * v.x) * q); me.bob += dt * 9 * l; }
    const e = [me.x, EYE + sin(me.bob) * 0.018, me.z]; return view(e, look(me.yaw, me.pitch), [0, 1, 0], FOV, size.w / size.h);
  }
  /** 瞄準的地方 → 身體的位置 */
  function target() {
    const o = V.eye, d = V.f, q = ray(M, o, d, 3.6); if (!q) return null; const s = { p: [...q.p], n: q.n, r: 0, sh }, D = dims(s), flat = abs(q.n[1]) > 0.7;
    if (!flat) { s.p[1] = max(D.b * 0.92, min(M.H - D.b * 0.92, s.p[1])); if (!q.q) { const k = abs(q.n[0]) > 0.5 ? 2 : 0, W = k ? M.D : M.W; s.p[k] = max(D.a * 0.92, min(W - D.a * 0.92, s.p[k])); } } else s.r = q.n[1] > 0 ? atan2(-d[0], -d[2]) : -atan2(-d[0], -d[2]);
    s.r += (rot * PI) / 4; return tidy(s);
  }
  function stickIt() {
    if (!aim || !aimOk) { sound.bad(); return say(!aim ? '太遠了，再走近一點' : '這裡沒有人看得到，換一個明顯一點的地方'); }
    mine = aim; moving = false; near_ = around(M, mine); if (!skin) { skin = new Skin(mine); cur = near_[0] || cur; } else skin.set(mine); c.act({ k: 'stick', ...mine }); sound.pop(); buzz(30); settle(); lights.delete('me'); keep();
  }
  function restick(turn = 0) { if (!mine) return; const s = tidy({ ...mine, sh: turn ? mine.sh : sh, r: mine.r + turn }); if (seenFrom(M, s, NEED) < NEED) return void sound.bad(); mine = s; skin.set(s); lights.delete('me'); near_ = around(M, s); palette(); c.act({ k: 'stick', ...s }); sound.tap(); say(SHAPES[s.sh].n, 900); dirtyAt = performance.now(); }
  /** 黏好之後，挑一個前面沒有東西擋住的角度看自己 */
  function settle() { const s = mine; orb.el = s.n[1] > 0.7 ? 0.62 : s.n[1] < -0.7 ? -0.55 : 0.08; orb.far = 0; let best = -1; for (const a of [0, 0.35, -0.35, 0.8, -0.8, 1.2, -1.2, ...(abs(s.n[1]) > 0.7 ? [2, -2, 3] : [])]) { const q = room(s, a, orb.el, 1.9) - abs(a) * 0.12; if (q > best) { best = q; orb.az = a; } } }
  const faceYaw = (s) => { if (abs(s.n[1]) > 0.7) { const u = frame(s).U; return atan2(-u[0], -u[2]); } return atan2(s.n[0], s.n[2]); };
  function room(s, az, el, d) { const o = core(s, 0.7), q = ray(M, o, look(faceYaw(s) + az, el), d + 0.2); return q ? max(0.45, q.t - 0.14) : d; }
  function orbit(s, az, el, d, sx = 0, fov = 0.82) { const o = core(s, 0.45), dir = look(faceYaw(s) + az, el), r = min(d, room(s, az, el, d)), e = add(o, dir, r); return view(e, norm(sub(o, e)), [0, 1, 0], fov, size.w / size.h, sx); }

  /* ---------- 塗色 ---------- */
  const xy = (e) => { const b = canvasEl.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, nd = ([x, y]) => [(x / size.w) * 2 - 1, 1 - (y / size.h) * 2];
  const touched = () => { dirtyAt = performance.now(); };
  const keep = () => { try { sessionStorage.setItem('sp-hide', JSON.stringify({ k: key(), s: mine, d: skin.pack(), at: Date.now() })); } catch { /* 無痕模式 */ } }, key = () => `${c.g.st}|${c.g.S0}|${c.you}`;
  function flush(force) { if (!skin || !mine || skin.ver === sentVer || (!force && !skin.px)) return; const d = skin.pack(); if (!d) return; sentVer = skin.ver; sentAt = performance.now(); c.act({ k: 'paint', d, q: +alike(M, mine, skin.px).toFixed(2) }); keep(); }
  function done() { const on = !mb()?.ok; if (on) flush(1); c.act({ k: 'done', on }); sound[on ? 'ok' : 'tap'](); if (on) say('塗好了！還可以繼續改，等大家好了就開始', 3000); }
  function whistle() { const p = my(), now = c.now(); if (now < max(p.w, whisAt)) return void sound.bad(); whisAt = now + WAIT; c.act({ k: 'whistle' }); }
  const ptr = new Map();
  /** 手指現在碰到身體的哪裡。沒碰準邊緣（差 26 以內）也算碰到 */
  function touch(p) { const hit = (x, y) => pick(mine, V.eye, unproject(V, ...nd([x, y]))), a = hit(...p); if (a) return a.p; const q = project(V, core(mine, 0.5)), c = [((q[0] + 1) / 2) * size.w, ((1 - q[1]) / 2) * size.h], l = hypot(c[0] - p[0], c[1] - p[1]) || 1; for (const d of [7, 14, 20, 26]) { const b = d < l && hit(p[0] + ((c[0] - p[0]) * d) / l, p[1] + ((c[1] - p[1]) * d) / l); if (b) return b.p; } return null; }
  function draw_(q, p) { const t = touch(p); if (!t) { q.p = null; return; } if (!q.hit) { q.hit = 1; skin.keep(); } q.p ? skin.stroke(q.p, t, BRUSH[brush], cur) : skin.dab(t, BRUSH[brush], cur); q.p = t; touched(); if (q.far > 30) learned('paint'); }
  body.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || joy(e)) return; e.preventDefault(); const p = xy(e), q = { m: mode, x: p[0], y: p[1], x0: p[0], y0: p[1], t: performance.now(), far: 0 }; try { body.setPointerCapture(e.pointerId); } catch { /* 合成事件 */ }
    if (mode === 'paint' && mine && V) { // 平常只會塗色；按了「吸顏色」才是選顏色
      if (picking) { q.kind = 'drop'; drop = { x: p[0], y: p[1], live: 1, id: e.pointerId, log: [] }; } else { q.kind = 'paint'; q.p = null; draw_(q, p); }
    } ptr.set(e.pointerId, q);
  });
  body.addEventListener('pointermove', (e) => {
    const q = ptr.get(e.pointerId); if (!q) return; const p = xy(e), dx = p[0] - q.x, dy = p[1] - q.y; q.x = p[0]; q.y = p[1]; q.far = max(q.far, hypot(p[0] - q.x0, p[1] - q.y0));
    if (q.kind === 'paint') { if (mode === 'paint' && !picking) draw_(q, p); }
    else if (q.kind === 'drop') { if (drop?.id === e.pointerId) { drop.log.push([performance.now(), drop.x, drop.y]); drop.x = p[0]; drop.y = p[1]; } } else if (mode === 'peek') { const k = 2.1 / size.h; peek.yaw -= dx * k; peek.pitch = max(-1.2, min(1.2, peek.pitch - dy * k)); peek.at = performance.now(); } else if (fp()) { const k = 2.1 / size.h; me.yaw -= dx * k; me.pitch = max(-1.35, min(1.35, me.pitch - dy * k)); }
  });
  const up = (e) => { const q = ptr.get(e.pointerId); if (!q) return; ptr.delete(e.pointerId); if (q.kind === 'drop' && drop?.id === e.pointerId) { if (e.type === 'pointercancel') { drop = null; E.loupe.style.display = 'none'; } else { const t = performance.now(), o = drop.log.findLast?.((a) => t - a[0] > 70); if (o && hypot(o[1] - drop.x, o[2] - drop.y) < 9) [, drop.x, drop.y] = o; drop.live = 0; } } if (q.kind === 'paint' && !q.hit && mode === 'paint' && !picking) { say('要換顏色，先按「吸顏色」'); E.pick?.classList.remove('hey'); void E.pick?.offsetWidth; E.pick?.classList.add('hey'); } if (e.type === 'pointerup' && (mode === 'seek' || mode === 'tour') && q.far < 11 && performance.now() - q.t < 420) throwAt(...nd([q.x, q.y])); }; for (const t of ['pointerup', 'pointercancel']) body.addEventListener(t, up);
  function learned(k) { if (learn[k]) return; learn[k] = 1; try { localStorage.setItem('sp-hide2', JSON.stringify(learn)); } catch { /* 不能存就算了 */ } if (k === 'paint') say('推左邊的搖桿換角度看，側面也要塗', 5000); }
  /** 對準的地方是什麼顏色：取中間那一小塊裡最多的顏色，不會吸到雜點或線條的邊。回傳看起來的顏色，還有要塗什麼才會看起來一樣 */
  function tone(x, y, R) {
    const m = (R.n - 1) / 2, k = max(1, round(1.6 * G3.d)), P = []; for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) { const o = ((m + j) * R.n + m + i) * 4; P.push([R.px[o], R.px[o + 1], R.px[o + 2]]); }
    let best = P[0], n = -1; for (const a of P) { let c = 0; for (const b of P) if (apart(a, b) < 22) c++; if (c > n) { n = c; best = a; } } const G = P.filter((a) => apart(a, best) < 22), see = [0, 1, 2].map((i) => G.reduce((q, a) => q + a[i], 0) / G.length), h_ = ray(M, V.eye, unproject(V, ...nd([x, y])), 30), L = shade_(lit('me', mine), mine, h_?.p || mine.p), c = see.map((q, i) => q / L[i]), top = max(255, ...c); return { see, L, c: c.map((q) => (q * 255) / top) }; // 比白色還亮就整個一起變暗，才不會變成別的顏色
  }
  /** 畫完一格之後才讀得到畫面上的顏色 */
  function sip() {
    if (!picking) return; const N_ = mesh(dims(mine)).P, f = frame(mine), H = []; for (let i = 0; i < N_.length; i += 3) { const q = N_[i], a = project(V, add(add(add(mine.p, f.T, q[0]), f.U, q[1]), f.N, q[2])); if (a[2] > 0) H.push([((a[0] + 1) / 2) * size.w, ((1 - a[1]) / 2) * size.h]); } const d = hull(H).map((q) => q.map(round).join()).join('L'); if (d !== E.lk) { E.lk = d; E.line.innerHTML = `<svg width="100%" height="100%"><path d="M${d}Z" fill="none" stroke="#1c1430" stroke-opacity=".5" stroke-width="5"/><path d="M${d}Z" fill="none" stroke="#fff" stroke-width="2.500" stroke-dasharray="9 7"/></svg>`; }
    if (!drop) return; const pf = performance.now(); if (drop.live && pf - (drop.at || 0) < 48) return; drop.at = pf; // 讀畫面要等顯示卡畫完，所以不必每格都讀
    E.msg.classList.remove('on'); const { x, y } = drop, R = G3.read(x, y, 8), t = tone(x, y, R), side = y < 168, W = 59; E.loupe.style.display = ''; E.loupe.style.left = max(W + 6, min(size.w - W - 6, side ? x + (x > size.w / 2 ? -112 : 112) : x)) + 'px'; E.loupe.style.top = max(W + 6, side ? y : y - 104) + 'px'; E.loupe.style.borderColor = rgb(t.see);
    const g = E.zoom.getContext('2d'), b = (sip.b ??= document.createElement('canvas')); b.width = b.height = R.n; b.getContext('2d').putImageData(new ImageData(R.px, R.n, R.n), 0, 0); g.imageSmoothingEnabled = false; g.drawImage(b, 0, 0, 118, 118); const k = (118 / R.n) * (2 * max(1, round(1.6 * G3.d)) + 1), o = (118 - k) / 2; g.lineWidth = 5; g.strokeStyle = '#1c1430'; g.strokeRect(o, o, k, k); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.strokeRect(o, o, k, k);
    if (!drop.live) { cur = t.c; recent = [cur, ...recent.filter((r) => apart(r, cur) > 9)].slice(0, 6); aimAtColor(false); palette(); sound.tone(500, 0.09, 'sine', 0.2, 0, 900); buzz(12); learned('pick'); }
  }
  /** 一堆點的外圍 */
  function hull(P) { P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = (Q) => { const o = []; for (const p of Q) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) <= (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0])) o.pop(); o.push(p); } o.pop(); return o; }; return [...half(P), ...half([...P].reverse())]; }

  /* ---------- 丟水球 ---------- */
  function throwAt(x, y) {
    const g = c.g, now = c.now(), p = my(), real_ = g.phase === 'hunt', t = performance.now(); if (!V || t - thrown < 380) return; if (real_ && ammo(p, now) < 1) { sound.bad(); return say('水球丟完了，等幾秒會補'); } thrown = t;
    const d = unproject(V, x, y), w = ray(M, V.eye, d, 30); let best = w ? w.t + 0.14 : 30, hit = ''; if (real_) for (const [id, b] of Object.entries(g.B)) { if (id === c.you || b.by) continue; let q = Infinity; if (b.run) { const f = gh.at(id, now, 3); if (f) q = near(V.eye, d, [f[0], 0.42, f[1]], 0.46); } else if (b.s) q = struck(b.s, V.eye, d, 0.05); if (q < best) { best = q; hit = id; } }
    if (!w && !hit) return; const to = add(V.eye, d, hit ? best : w.t), n = hit ? d.map((q) => -q) : w.n; fly(c.you, [...add(add(V.eye, V.r, 0.28), V.u, -0.3)], to, n, hit); sound.tone(240, 0.16, 'sine', 0.2, 0, 620); buzz(18); if (real_) c.act({ k: 'throw', to: to.map((q) => +q.toFixed(2)), n: n.map((q) => +q.toFixed(2)), hit });
  }
  const near = (o, d, p, r) => { const w = sub(p, o), t = dot(w, d); return t > 0 && len(sub(w, d.map((q) => q * t))) < r ? t - r * 0.5 : Infinity; };
  const fly = (pid, from, to, n, hit) => flights.push({ pid, from, to, n, hit, t: performance.now(), d: 90 + len(sub(to, from)) * 55 });
  function land(f) {
    splats.push({ p: add(f.to, f.n, 0.012), n: f.n, c: tint(f.pid), t: performance.now(), r: random() * 6, hit: f.hit }); if (splats.length > 24) splats.shift(); for (let i = 0; i < 9; i++) bits.push({ p: [...f.to], v: [f.n[0] * 1.4 + (random() - 0.5) * 2.4, f.n[1] * 1.4 + random() * 2.2, f.n[2] * 1.4 + (random() - 0.5) * 2.4], c: tint(f.pid), t: performance.now(), s: 0.03 + random() * 0.05 }); noise3(f.to, 0.16, 0.3);
  }

  /* ---------- 有方向的聲音 ---------- */
  function ear(p, vol, f) { const a = sound.ctx; if (sound.muted || !a || a.state !== 'running' || !V) return; const d = sub(p, V.eye), l = len(d), g = a.createGain(), s = a.createStereoPanner?.(); g.gain.value = vol / (1 + l * 0.28); if (s) { s.pan.value = max(-1, min(1, dot(d, V.r) / (l || 1))); g.connect(s).connect(a.destination); } else g.connect(a.destination); f(a, g); }
  const tone3 = (p, f0, f1, d, type, vol, when = 0) => ear(p, vol, (a, g) => { const o = a.createOscillator(), e = a.createGain(), t = a.currentTime + when; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); e.gain.setValueAtTime(0.0008, t); e.gain.exponentialRampToValueAtTime(1, t + 0.02); e.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(e).connect(g); o.start(t); o.stop(t + d + 0.02); });
  const noise3 = (p, d, vol) => ear(p, vol, (a, g) => { const n = floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (random() * 2 - 1) * (1 - i / n) ** 2; const s = a.createBufferSource(); s.buffer = b; s.connect(g); s.start(); });

  /* ---------- 每個人的身體 ---------- */
  const lit = (id, s) => { let l = lights.get(id); if (!l || l.k !== s) { const f = frame(s), D = dims(s), o = [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]].map(([x, y]) => { const p = add(add(s.p, f.T, x * D.a), f.U, y * D.b); return (G3.lightAt(p, s.n) || light(M, p, s.n)).map((q) => max(0.08, min(2, q))); }); l = { k: s, C: o.flat(), L: [0, 1, 2].map((i) => o.reduce((a, q) => a + q[i], 0) / 4), flat: backed(M, s, 1.12) }; if (!G3.job) lights.set(id, l); } return l; };
  function coat(id) { // 別人塗成什麼樣子
    const b = c.g.B[id], x = c.g['x_' + id]; let k = skins.get(id); if (k && k.x === x && same(k.b, b.s)) return k.skin; if (!k) skins.set(id, (k = {}));
    if (!x && b.auto) { if (performance.now() - (coat.t || 0) < 45) return k.skin; coat.t = performance.now(); k.skin = new Skin(b.s, auto(M, b.s, b.auto, b.q)); k.x = x; k.b = b.s; return k.skin; }
    if (!k.skin) k.skin = new Skin(b.s); if (!same(k.b, b.s)) { k.skin.set(b.s); k.b = b.s; } if (k.x !== x) { k.x = x; if (x) unpack(x, (px) => { if (dead) return; k.skin.px = px; k.skin.ver++; }); } return k.skin;
  }
  /** 身體上離 p 最近的地方有多亮：四個角的光照位置混合 */
  const shade_ = ({ C }, s, p) => { const f = frame(s), D = dims(s), d = sub(p, s.p), u = max(0, min(1, dot(d, f.T) / D.a / 2 + 0.5)), v_ = max(0, min(1, dot(d, f.U) / D.b / 2 + 0.5)); return [0, 1, 2].map((i) => (C[i] * (1 - u) + C[i + 3] * u) * (1 - v_) + (C[i + 6] * (1 - u) + C[i + 9] * u) * v_); };
  const truth = (id, s, face) => { const k = id + face + s.sh + (abs(s.n[1]) > 0.7), o = reals.get(k); if (o) return o; const px = real(s, c.pl(id).c, face); reals.set(k, px); return px; };
  const wob = (s, t) => { const m = place(s), k = t < 0.5 ? 1 + sin(t * 22) * 0.22 * (1 - t * 2) : 1 + sin(t * 7) * 0.025, w = 2 - k; for (let i = 0; i < 3; i++) { m[i] *= w; m[4 + i] *= w; m[8 + i] *= k; } return m; };
  function bodies(now, S) {
    const g = c.g, pf = performance.now(), own = mine && !moving && !(mode === 'paint' && picking) && ['paint', 'watch', 'walk'].includes(mode) && !(mode === 'watch' && spec) && !mb()?.by;
    if (own) { const L = lit('me', mine); G3.slime('me', mine, skin.seen(), skin.ver + '|' + skin.G.D.b, L.C); }
    if (moving && mine && mode === 'walk') G3.slime('me', mine, skin.seen(), skin.ver + 'm', lit('me', mine).C, 0.35); if ((mode === 'walk' || mode === 'run') && aim) { const px = skin?.px, k = [aim.sh, abs(aim.n[1]) > 0.7, px ? skin.ver : ''].join(); if (pv?.k !== k) pv = { k, skin: new Skin(aim, px) }; G3.slime('?', aim, pv.skin.seen(), k, light(M, add(aim.p, aim.n, 0.05), aim.n, 5), aimOk ? 0.88 : 0.35); }
    if (!['hunt', 'show'].includes(g.phase)) return;
    for (const [id, b] of Object.entries(g.B)) {
      if (!b.s || b.run || (id === c.you && own)) continue; const { L, C, flat } = lit(id, b.s);
      if (g.phase === 'show') { const i = g.ord.indexOf(id), t = (now - g.t0 - LEAD) / SHOW - i; if (t > 0.42) { G3.slime(id + '!', b.s, truth(id, b.s, 'joy'), 'j' + b.s.sh, L.map((q) => max(q, 0.75)), 1, wob(b.s, (t - 0.42) * SHOW / 1000)); continue; } } else if (b.by) { const t = (pf - (popped.get(id) ?? -1e9)) / 1000; if (t < 2.6) G3.slime(id + '!', b.s, truth(id, b.s, 'wow'), 'w' + b.s.sh, L.map((q) => max(q, 0.75)), 1, wob(b.s, t)); continue; }
      const k = coat(id); if (k) { if (flat) S.push({ t: 'blob', p: add(b.s.p, b.s.n, 0.006), w: dims(b.s).a * 2.5, h: dims(b.s).b * 2.5, r: frame(b.s).T, u: frame(b.s).U, c: [0.08, 0.05, 0.16], a: 0.28 }); G3.slime(id, b.s, k.seen(), k.ver + '|' + b.s.sh, C); }
    }
  }
  /** 走來走去的人：鬼，還有換地方的人 */
  function people(now, S) {
    const g = c.g; for (const id of g.ps) {
      const s = g.S.includes(id), r = g.B[id]?.run; if (id === c.you || id === spec || (!s && !r) || !['hide', 'go', 'hunt'].includes(g.phase) || (g.phase === 'hide' && !ghost()) || now - gh.last(id) > 4000) continue; const f = gh.at(id, now, 3); if (!f) continue; const [x, z, yaw] = f, p = c.pl(id), k = stepAt[id] ??= { x, z, b: 0, t: 0 }, d = hypot(x - k.x, z - k.z); k.x = x; k.z = z; if (d < 0.3) k.b += d * 5; const hop = abs(sin(k.b)) * 0.09, back = dot(look(yaw), norm(sub(V.eye, [x, V.eye[1], z]))) < -0.15, face = back ? 'back' : s ? 'sly' : 'panic', name = `s${p.c}/${p.hat}/${face}`, im = slimeImg(p, face, 256);
      if (!G3.has(name) && im.complete && im.naturalWidth) G3.art(name, cv(256, 256, (q) => q.drawImage(im, 14, 0, 228, 255))); if (!G3.has('n' + id)) G3.art('n' + id, cv(256, 64, (q) => { q.font = '900 34px "Chiron GoRound TC",sans-serif'; const t = (s ? '鬼 ' : '') + p.name, w = min(250, q.measureText(t).width + 30); q.fillStyle = s ? '#d8294a' : '#1c1430'; q.beginPath(); q.roundRect?.(128 - w / 2, 8, w, 48, 24); q.fill(); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(t, 128, 33, 236); }));
      const far = max(0.5, len(sub([x, 0.6, z], V.eye))), n = (far - min(0.3, far * 0.4)) / far, to = (y) => add(V.eye, sub([x, y, z], V.eye), n), tag = n * min(1, far / 2.2); // 往鏡頭拉近一點點，身體才不會被旁邊的櫃子切掉；大小在畫面上不變
      S.push({ t: 'blob', p: [x, 0.012, z], w: 0.95, h: 0.75, r: [1, 0, 0], u: [0, 0, 1], c: [0.08, 0.05, 0.16], a: 0.42 }, { t: name, p: to(0.5 + hop), w: n * 1.05 * (1 + hop * 0.5), h: n * 1.08 * (1 - hop * 0.6), u: [0, 1, 0], r: V.r }, { t: 'n' + id, p: to(1.24 + hop), w: 0.92 * tag, h: 0.23 * tag });
      if (s && !ghost() && d > 0.004 && performance.now() - k.t > 400) { k.t = performance.now(); if (hypot(x - V.eye[0], z - V.eye[2]) < 5) tone3([x, 0, z], 130, 62, 0.09, 'sine', 0.5); }
    }
  }
  function effects(now, dt, S) {
    const pf = performance.now(); for (let i = splats.length; i--; ) { const q = splats[i], t = (pf - q.t) / 1000; if (t > 5) { splats.splice(i, 1); continue; } const f = frame({ n: q.n, r: q.r }); S.push({ t: 'splat', p: q.p, w: 0.5 * min(1, 0.4 + t * 6), h: 0.5 * min(1, 0.4 + t * 6), r: f.T, u: f.U, c: q.c, a: min(1, (5 - t) / 1.5) * 0.9 }); }
    for (let i = bits.length; i--; ) { const q = bits[i], t = (pf - q.t) / 1000; if (t > 0.6) { bits.splice(i, 1); continue; } q.v[1] -= 7 * dt; q.p = add(q.p, q.v, dt); S.push({ t: 'ball', p: q.p, w: q.s, h: q.s, c: q.c, a: 1 - t / 0.6 }); }
    for (let i = flights.length; i--; ) { const q = flights[i], t = (pf - q.t) / q.d; if (t >= 1) { flights.splice(i, 1); land(q); continue; } const p = add(q.from, sub(q.to, q.from), t); p[1] += sin(t * PI) * 0.12; S.push({ t: 'ball', p, w: 0.17, h: 0.17 * (1 + sin(t * 20) * 0.12), c: tint(q.pid) }); }
    for (let i = notes.length; i--; ) { const q = notes[i], t = (pf - q.t) / 1000; if (t > q.l) { notes.splice(i, 1); continue; } if (t < 0) continue; if (q.ring) S.push({ t: 'ring', p: q.p, w: 0.3 + t * 1.5, h: 0.3 + t * 1.5, a: (1 - t / q.l) * 0.9, c: [1, 0.95, 0.5] }); else S.push({ t: 'note', p: add(q.p, [sin(t * 5 + q.o) * 0.12, t * 0.45, 0]), w: 0.24, h: 0.24, a: 1 - t / q.l }); }
    S.sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0)); const far = (q) => len(sub(q.p, V.eye)); // 同一張圖一起畫；半透明的人由遠到近
    const flat = S.filter((q) => q.t === 'blob' || q.t === 'splat'), rest = S.filter((q) => q.t !== 'blob' && q.t !== 'splat').sort((a, b) => far(b) - far(a)); G3.sprites(flat); G3.sprites(rest);
  }
  /** 有沒有鬼正在看我 */
  function watched(now, dt) {
    const g = c.g, b = mb(); if (g.phase !== 'hunt' || !mine || !b || b.by || b.run) { pend.k = 0; return; } let k = 0, w = null; for (const id of g.S) { if (id === c.you || now - gh.last(id) > 1500) continue; const f = gh.at(id, now, 3); if (!f) continue; const q = gaze(M, mine, f); if (q > k) { k = q; w = id; } } pend.v += rate(k) * dt; if (k) pend.ms += dt * 1000; pend.k = k; pend.who = w; const pf = performance.now();
    if (pend.v > 0.5 && pf - pend.at > 1200) { pend.at = pf; c.act({ k: 'seen', v: +pend.v.toFixed(1), ms: round(pend.ms) }); pend.v = pend.ms = 0; } if (k && pf - pend.buzz > 1000 - k * 500) { pend.buzz = pf; buzz(k > 0.6 ? [35, 90, 35] : 30); tone3(V.eye, 90, 55, 0.12, 'sine', 0.7); }
  }
  function hints(now) { const g = c.g; if (g.phase !== 'hunt' || g.until - now > HINT) return; hidden(g).forEach((id, i) => { const b = g.B[id], k = floor((now - i * 700) / 4000); if (!b.s || b.run || hintAt[id] === k) return; hintAt[id] = k; const p = id === c.you ? null : core(b.s, 1); if (p) { notes.push({ p, t: performance.now(), l: 1.1, ring: 1 }, { p, t: performance.now() + 220, l: 1.1, ring: 1 }); tone3(p, 300, 620, 0.12, 'triangle', 0.55); tone3(p, 360, 760, 0.14, 'triangle', 0.55, 0.16); } }); }

  /* ---------- 每一格 ---------- */
  const spin = (now, y = 2.05) => { const a = now / 9000, x = M.W / 2 + cos(a) * M.W * 0.3, z = M.D / 2 + sin(a) * M.D * 0.3, e = [x, y, z]; return view(e, norm(sub([M.W / 2 - cos(a) * M.W * 0.3, 0.75, M.D / 2 - sin(a) * M.D * 0.3], e)), [0, 1, 0], 1.05, size.w / size.h); };
  function cam(now, dt) {
    const g = c.g; if (mode === 'card') return spin(now); if (fp()) return walk(dt);
    if (mode === 'peek') { // 從牆上看出去：沒有自己轉頭的時候，慢慢跟著最近的鬼
      const s = mine, o = add(core(s, 1), s.n, 0.05), pf = performance.now(); if (hypot(v.x, v.y) > 0.15) { peek.yaw -= v.x * dt * 2.2; peek.pitch = max(-1.2, min(1.2, peek.pitch - v.y * dt * 1.6)); peek.at = pf; }
      if (pf - peek.at > 2500) { let b = 99, t = null; for (const id of g.S) { const f = now - gh.last(id) < 1500 && gh.at(id, now, 3); if (!f) continue; const q = [f[0], 0.75, f[1]], l = len(sub(q, o)); if (l < b && clear(M, o, q)) { b = l; t = q; } } let y = faceYaw(s), p = s.n[1] < -0.7 ? -0.7 : 0; if (t) { const d = norm(sub(t, o)); y = atan2(d[0], d[2]); p = Math.asin(d[1]); } let q = (y - peek.yaw) % (2 * PI); if (q > PI) q -= 2 * PI; if (q < -PI) q += 2 * PI; peek.yaw += q * min(1, dt * 2.6); peek.pitch += (p - peek.pitch) * min(1, dt * 2.6); }
      if (abs(s.n[1]) < 0.7) { const a = atan2(s.n[0], s.n[2]); let q = (peek.yaw - a) % (2 * PI); if (q > PI) q -= 2 * PI; if (q < -PI) q += 2 * PI; peek.yaw = a + max(-1.25, min(1.25, q)); } return view(o, look(peek.yaw, peek.pitch), [0, 1, 0], FOV, size.w / size.h);
    }
    if (mode === 'paint') { orb.az = abs(mine.n[1]) > 0.7 ? orb.az + v.x * dt * 1.7 : max(-1.35, min(1.35, orb.az + v.x * dt * 1.5)); orb.el = max(mine.n[1] > 0.7 ? 0.08 : mine.n[1] < -0.7 ? -1.35 : -0.9, min(mine.n[1] < -0.7 ? -0.08 : 1.3, orb.el - v.y * dt * 1.2)); if (hypot(v.x, v.y) > 0.4) learned('turn'); const D = dims(mine), w = orb.far ? 3.6 : max(1.15, (D.b * 2 > 1 ? D.b * 2.6 : 1.62)); orb.d += (w - orb.d) * min(1, dt * 6); return orbit(mine, orb.az, orb.el, orb.d); }
    if (mode === 'show') { const t = (now - g.t0 - LEAD) / SHOW, i = floor(t), id = g.ord[i], b = g.B[id]; if (!b?.s) return spin(now); const k = t - i, z = min(1, k * 1.6), [a, el] = az(id, b.s); return orbit(b.s, a - 0.32 + k * 0.5, el, 3 - z * 1.35, 0, 0.86); }
    spec = null; if (g.phase === 'hunt' && g.S.length) { const live = g.S.filter((id) => now - gh.last(id) < 3000), id = live[floor((now - g.t0) / 7000) % (live.length || 1)], f = id && gh.at(id, now, 3); if (f) { spec = id; return view([f[0], EYE, f[1]], look(f[2], f[3]), [0, 1, 0], FOV, size.w / size.h); } } return spin(now);
  }
  /** 公布答案時從哪裡看：試幾個方向和高度，挑前面最空、最正面的 */
  const azs = new Map(), az = (id, s) => { if (!azs.has(id)) { const y = abs(s.n[1]) > 0.7 ? Math.sign(s.n[1]) : 0; let b = -9, best = [0, 0.1]; for (const el of y ? [0.55 * y, 0.95 * y, 1.3 * y] : [0.1, 0.5, -0.3]) for (const a of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, ...(y ? [1.9, -1.9, 2.6, -2.6] : [])]) { const q = min(...[-0.32, 0, 0.18].map((k) => room(s, a + k, el, 2.4))) - abs(a) * (y ? 0.12 : 0.35) - abs(el - (y ? 0.55 * y : 0.1)) * 0.4; if (q > b) { b = q; best = [a, el]; } } azs.set(id, best); } return azs.get(id); };
  function tick() {
    const pf = performance.now(), dt = min(0.05, (pf - prev) / 1000), now = c.now(), g = c.g; prev = pf; if (!M || !G3) return; const m = modeOf(); if (m !== mode) enter(m); G3.size(size.w, size.h, dpr()); G3.bake(m === 'card' ? 9 : 4);
    V = cam(now, dt); for (const k in ART) if (!G3.has(k)) G3.art(k, ART[k]());
    if ((m === 'walk' || m === 'run') && pf - aimAt > 90) { aimAt = pf; aim = target(); aimOk = !!aim && seenFrom(M, aim, NEED) >= NEED; E.go?.classList.toggle('no', !aimOk); }
    if (['seek', 'tour', 'run'].includes(m) && ['hide', 'go', 'hunt'].includes(g.phase) && (m !== 'tour' || c.g.S.length) && pf - (tick.f || 0) > 75) { tick.f = pf; c.fast([round(now), +me.x.toFixed(2), +me.z.toFixed(2), +me.yaw.toFixed(2), +me.pitch.toFixed(2), 0]); }
    if (skin && mine && skin.ver !== sentVer) { if (g.phase === 'hide' ? pf - sentAt > 9000 && pf - dirtyAt > 700 : pf - dirtyAt > 1100) flush(); }
    watched(now, dt); hints(now); const S = []; if (G3.begin(V)) { bodies(now, S); people(now, S); effects(now, dt, S); if (m === 'paint') sip(); } hud(now, pf);
  }

  /* ---------- 每一格要更新的字 ---------- */
  const LAB = { hide: '躲好', go: '準備', hunt: '找人', show: '公布答案' }, put = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
  function hud(now, pf) {
    const g = c.g, b = mb(), left = max(0, Math.ceil((g.until - now) / 1000)); if (E.lab) { put(E.lab, LAB[g.phase] || ''); put(E.clock, g.phase === 'show' ? '' : String(left)); E.clock.classList.toggle('hot', left <= 10 && g.phase !== 'show'); }
    if (left !== hud.l) { hud.l = left; if (left <= 5 && left > 0 && ['hide', 'hunt'].includes(g.phase)) sound.tick(); } if (feed.length && pf - feed[0].at > 6000) { feed.shift(); draw(); } if (E.msg && msgT && pf > msgT) { msgT = 0; say('', 0); msgT = 0; }
    if (g.phase === 'go') { const t = ghost() ? '鬼要出發了' : '鬼來了，不要動！'; if (!E.big) ui.append((E.big = h('div.hd-big'))); put(E.big, t); } else if (E.big) { E.big.remove(); E.big = null; }
    if (E.msg && !msgT) { let t = ''; if (mode === 'walk' && !learn.paint) t = '對著想躲的地方，按「躲這裡」'; else if (mode === 'tour' && g.phase === 'hide') t = '先逛一圈，記住東西的位置'; else if (mode === 'paint' && g.phase === 'hide' && !learn.paint) t = '下面選顏色，用手指塗在身上'; else if (mode === 'paint' && g.phase === 'hide' && !learn.pick) t = '想要別的顏色，按「吸顏色」'; else if (['paint', 'peek'].includes(mode) && g.phase === 'hunt' && left <= 20) t = '最後 20 秒，你會自己發出聲音'; else if (mode === 'peek' && g.st === 0 && left > 62) t = '不要動，被看到沒認出來會加分'; else if (mode === 'run') t = '快找地方躲，大家看得到你'; if (t) put(E.msg, t); E.msg.classList.toggle('on', !!t); }
    if (E.ammo) { const n = g.phase === 'hunt' ? ammo(my(), now) : AMMO; if (E.an !== n) { E.an = n; [...E.ammo.children].forEach((e, i) => e.classList.toggle('off', i >= n)); } }
    const list = E.left || E.list; if (list && pf - (E.lt || 0) > 400) { E.lt = pf; const H = hidden(g), k = g.phase + H + g.S + Object.values(g.B).map((q) => q.ok || q.has || 0) + spec; if (k !== E.lk) { E.lk = k; if (g.phase === 'hunt') list.replaceChildren(h('b', `還有 ${H.length} 個人`), ...H.map((id) => who(id, 'sleep')), ...(mode === 'watch' && spec ? [h('span', `${nm(spec)}正在找`)] : [])); else if (mode === 'watch') list.replaceChildren(h('b', '大家正在躲'), ...Object.keys(g.B).map((id) => h('div' + (g.B[id].ok ? '.ok' : ''), who(id, g.B[id].ok ? 'joy' : 'happy'), h('span', nm(id))))); } }
    if (E.eye) { E.eye.style.opacity = pend.k ? 0.45 + pend.k * 0.55 : 0; const pts = round((b?.v || 0) + pend.v), t = pend.k ? `鬼在看你！ +${pts}` : ''; if (pend.k && msgT < pf) { put(E.msg, t); E.msg.classList.add('on', 'red'); } else E.msg.classList.remove('red'); if (g.phase === 'hunt') { const w = max(my().w, whisAt) - now; put(E.go.lastChild, w > 0 ? `${Math.ceil(w / 1000)}` : '吹口哨'); E.go.classList.toggle('no', w > 0); } else { put(E.go.lastChild, b?.ok ? '再改一下' : '塗好了'); E.go.classList.toggle('done', !!b?.ok); } }
    if (mode === 'show') { const t = (now - g.t0 - LEAD) / SHOW, i = floor(t), id = g.ord[i], open = t - i > 0.42, k = i * 2 + open; if (k !== showI) { showI = k; if (i < 0) E.cap.replaceChildren(h('h2', '大家躲在哪裡？')); else if (id) caption(id, open); else { E.cap.replaceChildren(); E.like.style.display = 'none'; } } }
  }
  function caption(id, open) {
    const g = c.g, b = g.B[id], S = b.s; if (!open) { E.cap.replaceChildren(h('h2', '看得出來在哪裡嗎？')); E.like.style.display = 'none'; return void sound.tone(300, 0.3, 'sine', 0.12, 0, 520); }
    const q = g['x_' + id] || b.auto ? b.q : 0, bits_ = [q > 0.03 ? `跟背景有 ${round(q * 100)}% 像` : '完全沒塗', b.by ? `被${nm(b.by)}找到` : '沒有人找到', b.v >= 1 ? `被看著沒認出來 +${round(b.v * STAGE[g.st].x)}` : '']; E.cap.replaceChildren(h('div.row', who(id, b.by ? 'worry' : 'joy'), h('h2', nm(id)), h('b.num.hd-n', (E.ln = h('span')))), h('p', bits_.filter(Boolean).map((t) => h('span', t)))); likes(); const can = c.in && id !== c.you && g.ps.includes(c.you); E.like.style.display = can ? '' : 'none'; E.like.classList.toggle('done', !!g.lk[id]?.includes(c.you)); put(E.like.lastChild, '厲害！'); E.id = id; b.by ? sound.pop() : (sound.ok(), id === c.you && confetti(30));
  }
  const likes = () => { const n = c.g.lk[E.id ?? '']?.length || 0; put(E.ln, n ? `厲害 ×${n}` : ''); };
  function like() { const id = E.id; if (!id || c.g.lk[id]?.includes(c.you)) return; c.act({ k: 'like', pid: id }); E.like.classList.add('done'); sound.ok(); buzz(20); }

  /* ---------- 換關 ---------- */
  function change() {
    const g = c.g; if (g.st !== st) { st = g.st; M = MAPS[STAGE[st].map]; G3?.load(M); mine = null; moving = false; skin = null; sentVer = 0; recent = []; near_ = []; cur = [255, 255, 255]; for (const q of [skins, reals, lights, popped, azs]) q.clear(); flights.length = splats.length = bits.length = notes.length = 0; gh.m.clear(); mode = ''; }
    if (g.phase !== ph) { const was = ph; ph = g.phase; if (ph === 'hunt') { hintAt = {}; fixing = false; pend = { v: 0, ms: 0, at: 0, k: 0, buzz: 0 }; popped.clear(); sound.alarm(); buzz([60, 60, 120]); if (mode === 'paint') mode = ''; } if (ph === 'go') { flush(1); if (ghost() && fp()) start('tour'); } if (ph === 'hide') sound.go(); if (ph === 'show') { splats.length = notes.length = 0; feed = []; showI = -9; } if (ph === 'card') mode = ''; if (was === 'hide' && moving) moving = false; }
    const b = mb(); if (b?.s && !b.run && (!mine || (b.by && !same(mine, b.s)))) { mine = b.s; restore(); } if (b?.s && mine && ph === 'go' && !same(mine, b.s)) { mine = b.s; skin?.set(mine); lights.delete('me'); }
    if (!mine && b && ph === 'hide') { try { const q = JSON.parse(sessionStorage.getItem('sp-hide') || 'null'); if (q?.k === key() && Date.now() - q.at > 3e5) sessionStorage.removeItem('sp-hide'); } catch { /* 壞掉的紀錄 */ } }
  }
  /** 重新整理後，把塗到一半的樣子拿回來 */
  function restore() { skin = new Skin(mine); near_ = around(M, mine); cur = near_[0] || cur; settle(); sentVer = skin.ver; const put_ = (px) => { if (!skin) return; skin.px = px; skin.ver++; sentVer = skin.ver; }; try { const q = JSON.parse(sessionStorage.getItem('sp-hide') || 'null'); if (q?.k === key() && q.d) return unpack(q.d, put_); } catch { /* 沒有就算了 */ } const x = c.g['x_' + c.you]; if (x) unpack(x, put_); }
  const off = sharp(() => {}); c0.g && change(); stop = loop(tick);
  window.__live = { me, gh, orb, get mode() { return mode; }, get mine() { return mine; }, get skin() { return skin; }, get V() { return V; }, get cur() { return cur; }, get picking() { return picking; }, get near() { return near_; }, tone: (x, y) => tone(x, y, G3.read(x, y, 8)), bright: (s, p) => shade_(lit('t' + random(), s), s, p), G3, stickIt, throwAt, project: (p) => { const q = project(V, p); return [((q[0] + 1) / 2) * size.w, ((1 - q[1]) / 2) * size.h, q[2]]; }, set(s) { aim = s; aimOk = true; stickIt(); }, get g() { return c.g; } };

  return {
    update(n) { const old = c.g; c = n; change(); if (n.g.phase === 'hunt' && old?.phase === 'hunt' && old.st === n.g.st) for (const [id, b] of Object.entries(n.g.B)) if (b.by && !old.B[id]?.by) { popped.set(id, performance.now() + 120); if (id === c.you) { setTimeout(() => say(`被${nm(b.by)}找到了！現在你也是鬼，一起找`, 3600), 60); sound.bad(); buzz([90, 50, 160]); } } if (mode === 'show') likes(); },
    event(m) {
      if (m.k === 'nospot') { toast('這裡沒有人看得到，換一個明顯一點的地方'); mine = mb()?.s || null; if (mine) skin?.set(mine); return; }
      if (m.k === 'splat') { if (m.pid !== c.you) { const f = gh.at(m.pid, c.now(), 3); fly(m.pid, f ? [f[0], 1, f[1]] : add(m.to, m.n, 1.5), m.to, m.n, m.hit); } if (m.hit) { tell(`${nm(m.pid)} 找到 ${nm(m.hit)}`); if (m.pid === c.you) { sound.ok(); buzz([30, 40, 60]); say(`找到${c.pl(m.hit).name}了！`); } else sound.pop(); } return; }
      const b = c.g.B?.[m.pid]; if (m.k === 'whistle') { if (b?.s) { const p = core(b.s, 1.1); for (let i = 0; i < 3; i++) notes.push({ p, t: performance.now() + i * 260, l: 1.6, o: i * 2 }); tone3(p, 1150, 1750, 0.2, 'sine', 0.6); tone3(p, 1750, 1050, 0.3, 'sine', 0.6, 0.22); } tell(`${nm(m.pid)} 在吹口哨`); if (m.pid === c.you) say(m.near ? `鬼聽到了，+${10 * STAGE[c.g.st].x}` : '附近沒有鬼，沒有加分'); return; }
      if (m.k === 'run') { tell(`${nm(m.pid)} 換地方了！`); sound.tone(420, 0.2, 'triangle', 0.18, 0, 800); } if (m.k === 'ghost') toast(`鬼斷線了，換${nm(m.pid)}當鬼`); if (m.k === 'like' && mode === 'show' && m.to === c.you) { sound.ok(); buzz(25); }
    },
    fast(f) { gh.push(f, c.you); },
    destroy() { dead = true; stop?.(); off(); G3?.close(); delete window.__live; },
  };
}
