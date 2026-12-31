// 史萊姆抖抖釣的手機畫面。開船、手感、拉魚的張力都在自己的手機上算，規則見 engine/games/rumble.js。
// 手感有兩種：能震動的手機用抖的；iPhone 不能震動，改成自己船邊的浮標用同樣的節奏往下點，幅度固定，旁人瞄一眼看不出大小。
import { h, slime, slimeSVG, sound, loop, confetti, COLORS } from '../ui.js';
import { secs } from './common.js';
import { Ghosts, img, draw, canvas, stick, dpr, lite } from '../live.js';
import { figure } from '../body.js';
import { effects, camera, shadow as soft, baked, alpha } from '../fx.js';
import { fishy, KINGFISH, SHOE, EEL, TUB, front, LAMP, shade, skyOf, paintLake, longFish } from './rumble-art.js';
import { W, H, NEAR, REACH, BAIT, SLOTS, ROB, DAY, LAST, FISH, kind, fishAt, rhythm, heart, pullSec, kingRun, dock, total, step } from '../engine/games/rumble.js';

// ---------- 插圖 ----------
const F = (s, w = 120, k = 240) => img(s, `0 0 ${w} ${w === 190 ? 110 : 60}`, k), svgOf = (s, box = '0 0 120 60') => `<svg viewBox="${box}" aria-hidden="true">${s}</svg>`;
const LANES = Array.from({ length: 18 }, (_, i) => i * 0.618 % 1); // 水光的錯開量
const lenOf = (cm) => 0.5 + (cm / 200) * 3.7; // 打雷和跳出水面時的真正長度（格）

// ---------- 手感 ----------
const touch = matchMedia('(pointer: coarse)').matches, ua = navigator.userAgent, can = typeof navigator.vibrate === 'function' && touch && !/iPhone|iPad|iPod|Firefox/.test(ua);
let mode = can && localStorage.getItem('sp-feel') !== 'eye' ? 'buzz' : 'eye';
/** 時段的提示：看浮標的手機不提震動 */
const tipOf = (i) => (mode === 'eye' ? DAY[i].tip.replace('手機震得', '浮標動得').replace('都震很久', '都沉很久').replace('震一震', '動一動').replace('震動會像', '浮標會像') : DAY[i].tip);
const vib = (p) => { if (mode === 'buzz' && navigator.userActivation?.hasBeenActive !== false) try { navigator.vibrate(p); } catch { /* 不支援 */ } };
const beat = { key: '', pat: null, t0: 0, sum: 1, timer: 0, hush: 0 };
function pump() { const p = typeof beat.pat === 'function' ? beat.pat() : beat.pat; if (!p) return; beat.now = p; beat.sum = p.reduce((a, b) => a + b, 0); const n = typeof beat.pat === 'function' ? 1 : Math.max(1, Math.round(1300 / beat.sum)), seq = []; for (let i = 0; i < n; i++) seq.push(...p); beat.t0 = performance.now(); vib(seq); beat.timer = setTimeout(pump, beat.sum * n); }
/** 換節奏。同一個 key 不重來，才不會一直打斷 */
function setBeat(key, pat) { if (key === beat.key || performance.now() < beat.hush) return; const had = beat.pat; beat.key = key; beat.pat = pat; beat.now = null; clearTimeout(beat.timer); if (pat) pump(); else if (had) vib(0); }
/** 一次性的震動（被電、線斷），播完才回到原本的節奏 */
function jolt(p) { clearTimeout(beat.timer); beat.key = '~'; beat.pat = null; beat.now = null; vib(p); beat.hush = performance.now() + p.reduce((a, b) => a + b, 0) + 60; }
/** 現在這一刻有沒有在抖，浮標用 */
function beating() { if (!beat.now) return false; let t = (performance.now() - beat.t0) % beat.sum; for (let i = 0; i < beat.now.length; i++) { t -= beat.now[i]; if (t < 0) return i % 2 === 0; } return false; }

let shook = 0; const onShake = (e) => { const a = e.acceleration, b = e.accelerationIncludingGravity, m = a?.x != null ? Math.hypot(a.x, a.y, a.z) : b?.x != null ? Math.abs(Math.hypot(b.x, b.y, b.z) - 9.8) : 0; if (m > 11) shook = performance.now(); };

export default function rumble(root, c0) {
  let c = c0, phase = '', st = -1, me = null, prev = performance.now(), hold = false, pend = 0, fight = null, sentAt = 0, sent = '', asked = {}, fx = [], ct0 = 0, bg = null, bgKey = '', old = null, oldAt = 0, seenFlash = new Set(), lastRank = 0, picks = {}, shown = -1, count = 0, sample = null, runWas = false, zapped = 0;
  const E = effects(130), cam = camera(), mood = {}, gh = new Ghosts(120), fishP = () => c.g.P[c.you], keys = {};
  const sea = h('div.rbsea'), when = h('b'), clock = h('b.num'), rank = h('div.rbrank'), how = h('button.rbmode', { id: 'feelmode', onclick: () => { swap(mode === 'buzz' ? 'eye' : 'buzz'); } }), top = h('div.rbtop', h('div.row', when, clock), rank, how), feed = h('div.rbfeed');
  const net = h('div.rbnet', Array.from({ length: SLOTS }, () => h('div', h('i'), h('b.num')))), bait = h('div.rbbait'), lab = h('b'), sub = h('small'), btn = h('button.rbbtn', { id: 'rod' }, lab, sub), side = h('div.rbside', net, bait, btn);
  const meter = h('div.rbmeter', h('b'), h('div.p', h('i')), h('div.t', h('i'))), ban = h('div.rbban'), over = h('div.rbover'), knob = h('div.knob', h('i')); knob.style.display = 'none';
  const box = h('div.rb', sea, top, feed, side, meter, ban, over, knob); root.append(box); const cv = canvas(sea), v = c.tv || !c.in ? { x: 0, y: 0 } : stick(box, knob); if (c.tv || !c.in) side.style.display = how.style.display = 'none';
  const G = { T: 30, ox: 0, oy: 0 }; // 一格多大、湖的左上角
  function swap(m) { vib(0); mode = m; try { localStorage.setItem('sp-feel', m); } catch { /* 無痕模式 */ } beat.key = ''; clearTimeout(beat.timer); how.textContent = m === 'buzz' ? '提示：震動' : '提示：看浮標'; } swap(mode); how.disabled = !can;

  // ---------- 操作 ----------
  const where = (id, now) => (id === c.you && me ? [me.x, me.y, me.face] : gh.at(id, now, -1, 6) || [...dock(c.g.ps.indexOf(id), c.g.ps.length), 1]);
  const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  /** 船底下的東西：k 是 fish（自己下竿）、rob（搶別人的）、king */
  function under(now) {
    if (!me) return null; const g = c.g, P = [me.x, me.y]; let b = null, bd = 9; const all = Object.values(g.fish);
    const K = g.fish.king; if (K && now >= K.b) { const d = d2(P, fishAt(K, now)); if (d < (K.at ? REACH + 0.7 : NEAR + 0.15)) return { f: K, k: 'king', d }; }
    for (const f of all) { if (f.k === 'king' || now < f.b) continue; const d = d2(P, fishAt(f, now)); if (f.at ? d < REACH && d - 0.4 < bd : d < NEAR && d < bd) { bd = f.at ? d - 0.4 : d; b = { f, k: f.at ? 'rob' : 'fish', d }; } } return b;
  }
  const dull = () => sound.tone(170, 0.08, 'square', 0.07);
  function press() {
    const g = c.g, now = c.now(); hold = true; if (!me || !c.in) return; if (g.phase === 'pull') return up(); const p = fishP(); if (!p || p.on) return;
    if (g.phase === 'last' ? now < g.t0 || g.pick[c.you] : g.phase !== 'lake' || now < p.stun) return; if (performance.now() - pend < 700) return; const u = under(now); if (!u) return dull();
    if (g.phase === 'lake' && u.k === 'fish' && p.bait < 1) { say('魚餌用完了，先去搶別人的魚', '#ff8a5c'); return dull(); }
    pend = performance.now(); c.act({ k: 'hook', f: u.f.id, x: +me.x.toFixed(2), y: +me.y.toFixed(2) }); splash(me.x + me.face * 0.7, me.y, 8); sound.tone(420, 0.16, 'sine', 0.22, 0, 160);
  }
  const letgo = () => { hold = false; };
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch { /* 合成事件 */ } press(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(t, letgo);
  const key = (on) => (e) => { const k = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd' }[e.key]; if (k) keys[k] = on; else if (e.key === ' ' && !e.repeat) { e.preventDefault(); if (on) press(); else letgo(); } }, kd = key(1), ku = key(0); addEventListener('keydown', kd); addEventListener('keyup', ku);
  let sy = null; box.addEventListener('pointerdown', (e) => { sy = e.clientY; }); box.addEventListener('pointermove', (e) => { if (c.g?.phase === 'pull' && sy != null && sy - e.clientY > 46) { sy = null; up(); } });
  function up() { const g = c.g; if (g.phase !== 'pull' || c.now() < g.t0 || !g.pick[c.you] || asked.up) return; asked.up = 1; c.act({ k: 'up' }); jolt([90, 40, 200]); sound.tone(200, 0.35, 'sawtooth', 0.14, 0, 900); splash(me.x, me.y, 26); cam.shake(8); }

  function drive(dt, now) {
    const g = c.g, p = fishP(); if (!me || !p) return; let vx = v.x, vy = v.y; if (keys.l || keys.r || keys.u || keys.d) { vx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0); vy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0); }
    const m = Math.hypot(vx, vy); if (m > 1) { vx /= m; vy /= m; } if (m < 0.16 || p.on || now < p.stun || g.pick[c.you] || !['lake', 'last'].includes(g.phase)) vx = vy = 0;
    const k = Math.min(1, dt * (vx || vy ? 5 : 3.4)); me.vx += (vx * 4.3 - me.vx) * k; me.vy += (vy * 4.3 - me.vy) * k; if (Math.abs(vx) > 0.25) me.face = Math.sign(vx);
    if (!p.on) for (const id of g.ps) { if (id === c.you) continue; const o = gh.at(id, now, -1, 6); if (!o) continue; const dx = me.x - o[0], dy = me.y - o[1], d = Math.hypot(dx, dy); if (d < 0.95 && d > 0.01) { me.x += (dx / d) * (0.95 - d) * Math.min(1, dt * 7); me.y += (dy / d) * (0.95 - d) * Math.min(1, dt * 7); if (Math.hypot(me.vx, me.vy) > 2 && !asked.bump) { asked.bump = 1; setTimeout(() => delete asked.bump, 700); sound.tone(150, 0.12, 'sine', 0.25, 0, 90); } } }
    me.x = Math.max(0.5, Math.min(W - 0.5, me.x + me.vx * dt)); me.y = Math.max(0.6, Math.min(H - 0.4, me.y + me.vy * dt));
  }

  /** 拉魚：按住收線，魚暴衝時要放開，不然線會斷 */
  function reel(dt, now) {
    const g = c.g, p = fishP(), f = p?.on ? g.fish[p.on] : null; if (!f) { if (fight) { fight = null; runWas = false; } return; } const kg = f.k === 'king', lv = Math.min(1, f.cm / 180);
    if (fight?.f !== f.id) fight = { f: f.id, run: false, sw: now + 900 + Math.random() * 500, ten: 0, un: 0, fly: 0, at: now, show: 0, srv: 0 }; const q = fight; if (q.dead) return;
    if (kg) q.run = kingRun(f, now); else if (now >= q.sw) { q.run = !q.run; q.sw = now + (q.run ? 420 + Math.random() * (260 + lv * 480) : (850 + Math.random() * 950) * (1.1 - lv * 0.35)); }
    if (q.run && !runWas) sound.tone(130, 0.22, 'sawtooth', 0.13, 0, 240); runWas = q.run;
    if (hold) { q.un += dt * (q.run ? 0.25 : 1); q.ten += dt * (!q.run ? -0.5 : 1.25 + lv * 0.5); if (!q.run && now - (q.tk || 0) > 170) { q.tk = now; sound.tone(620 + q.show * 500, 0.03, 'square', 0.035); } } else { q.ten -= dt * 1.3; if (q.run && !kg) q.un -= dt * 0.15; } q.ten = Math.max(0, q.ten);
    if (q.ten >= 1) { q.dead = 1; c.act({ k: 'snap' }); jolt([30, 60, 260]); sound.tone(900, 0.12, 'square', 0.2, 0, 120); cam.shake(7); return; }
    const s = g.pull[f.id]?.[c.you] ?? 0; if (s !== q.srv) { q.srv = s; q.fly = 0; } if (now - q.at > 300 && Math.abs(q.un) > 0.02) { q.at = now; c.act({ k: 'pull', f: f.id, d: +q.un.toFixed(2) }); q.fly += q.un; q.un = 0; }
    const want = kg ? g.king : Math.max(0, Math.min(1, s + ((q.un + q.fly) / pullSec(f.cm)) * (f.own === c.you ? 1 : ROB))); q.show += (want - q.show) * Math.min(1, dt * 10);
  }

  function touchBeat(now) {
    const g = c.g; if (g.phase === 'feel') return setBeat(sample ? 's' + sample.n : '', sample?.pat || null); if (g.phase === 'pull' || g.phase === 'show' || !me || !c.in || c.tv) return setBeat('', null); const p = fishP();
    if (p.on) return fight?.run && !fight.dead ? setBeat('run', [400, 20]) : setBeat('', null); if (now < p.stun || g.pick[c.you]) return setBeat('', null);
    const u = under(now), K = g.fish.king; if (u && u.k === 'fish') return setBeat(u.f.id, rhythm(u.f)); if (K && !K.at && now >= K.b) return setBeat('heart', () => (c.g.fish.king && me ? heart(d2([me.x, me.y], fishAt(c.g.fish.king, c.now()))) : null)); setBeat('', null);
  }

  // ---------- 畫湖 ----------
  const X = (x) => G.ox + x * G.T, Y = (y) => G.oy + y * G.T;
  /** 水花只看用途，不看魚的大小 */
  const splash = (x, y, n = 10) => (n < 5 ? E.drip(X(x), Y(y), { s: G.T * 0.8, n }) : E.splash(X(x), Y(y), { s: G.T * (0.5 + Math.min(26, n) * 0.024), n: Math.min(14, n) }));
  /** 角色的反應：show 高舉大魚、sad 垮臉、fall 線斷往後跌坐。wait 是等東西飛到船上 */
  const react = (id, k, ms, wait = 0, o = {}) => { mood[id] = { k, ms, t0: performance.now() + wait, ...o }; };
  const say = (t, col = '#fff', at = null, big = 0) => fx.push({ k: 'txt', t, col, at: at || (me ? [me.x, me.y - 1.3] : [W / 2, H / 2]), t0: performance.now(), big });
  function layout() { const w = cv.w, hh = cv.h; if (!w) return; const cs = getComputedStyle(box), l = parseFloat(cs.paddingLeft) || 0, r = c.tv || !c.in ? l : side.offsetWidth + (parseFloat(cs.paddingRight) || 0) + 8; const T = Math.min((w - l - r - 8) / (W + 0.9), (hh - 10) / (H + 0.7)); Object.assign(G, { T, ox: l + 4 + (w - l - r - 8 - T * W) / 2, oy: (hh - T * H) / 2 }); const o = side.offsetWidth ? X(W / 2) : w / 2; for (const e of [feed, meter, ban]) e.style.left = o + 'px'; }
  function ground() { // 岸和湖面：每個時段只畫一次
    const k = [st, cv.w, cv.h, G.T].join(); if (k === bgKey) return; const d = dpr(), o = document.createElement('canvas'); o.width = cv.w * d; o.height = cv.h * d; const g = o.getContext('2d'); g.scale(d, d); paintLake(g, cv.w, cv.h, G, st); if (bg) { old = bg; oldAt = performance.now(); } bg = o; bgKey = k;
  }
  /** 水面會動的光。用路徑畫，畫不動的手機減半 */
  function shimmer(g, t, night) {
    const T = G.T, n = lite() ? 7 : 18, a = T * 0.3, b = T * 0.12, m = T * 0.035; g.fillStyle = '#fff'; for (let i = 0; i < n; i++) { const v = t / 2300 + LANES[i], s = Math.floor(v), k = v - s, x = X((Math.sin(s * 12.9 + i * 78.2) * 0.5 + 0.5) * (W - 0.6) + 0.3), y = Y((Math.sin(s * 39.3 + i * 11.1) * 0.5 + 0.5) * (H - 0.6) + 0.3); g.globalAlpha = Math.sin(k * 3.1416) * (night ? 0.3 : 0.6); g.beginPath(); g.moveTo(x - a, y); g.lineTo(x - m, y - m); g.lineTo(x, y - b); g.lineTo(x + m, y - m); g.lineTo(x + a, y); g.lineTo(x + m, y + m); g.lineTo(x, y + b); g.lineTo(x - m, y + m); g.fill(); } g.globalAlpha = 1;
  }
  /** 存成點陣的小圖，對齊像素一比一貼上，這樣最快。(x, y) 是中心 */
  const stamp = (g, c, x, y) => { if (!c) return; const d = dpr(); g.drawImage(c, Math.round((x - c.width / d / 2) * d) / d, Math.round((y - c.height / d / 2) * d) / d, c.width / d, c.height / d); };
  /** 船身。後半含影子，前半塗玩家顏色 */
  const hull = (k, c) => { const s = G.T * 1.3, i = img(k ? front(c) : TUB, '0 0 100 58', 240); return i.complete && i.naturalWidth && baked('rbhull' + k + (c || ''), s * 1.5, s * 1, (q, w, h) => { if (!k) soft(q, w / 2, h / 2 + s * 0.13, s * 0.57, s * 0.2); q.drawImage(i, w / 2 - s * 0.55, h / 2 - s * 0.32, s * 1.1, s * 0.64); }); };
  /** 深夜的燈光圈：r 是半徑（格） */
  const pool = (r) => baked('rbpool' + r, G.T * r * 2, G.T * r * 2, (q, w) => { const z = q.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); z.addColorStop(0, '#5b90d2b0'); z.addColorStop(0.5, '#3a6cae78'); z.addColorStop(1, '#28508a00'); q.fillStyle = z; q.fillRect(0, 0, w, w); });
  const lamp = () => { const i = img(LAMP, '0 0 44 60', 120); return i.complete && i.naturalWidth && baked('rblamp', G.T * 2.4, G.T * 2.4, (q, w) => { const T = G.T, z = q.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); z.addColorStop(0, '#ffdf8fb0'); z.addColorStop(0.3, '#ffcf6b50'); z.addColorStop(1, '#ffcf6b00'); q.fillStyle = z; q.fillRect(0, 0, w, w); q.drawImage(i, w / 2 - T * 0.3, w / 2 - T * 0.17, T * 0.44, T * 0.6); }); };
  /** 深夜這個位置有多亮：離船越近越亮，暗處只剩一點點 */
  const lit = (x, y, now) => { let b = 0.2; for (const id of c.g.ps) { const p = where(id, now), r = id === c.you ? 2.9 : 1.5, k = 1 - Math.max(0, Math.hypot(p[0] - x, p[1] - y) / r - 0.45) / 0.55; if (k > b) b = Math.min(1, k); } return b; };
  /** 影子：不管多大都畫成一樣 */
  function shadow(g, f, now, a) {
    const [x, y] = fishAt(f, now), T = G.T; if (S3()) a *= lit(x, y, now); const q = f.m === 1 ? fishAt(f, now + 150) : null, dir = q ? Math.atan2(q[1] - y, q[0] - x) : f.o, w = Math.sin(now / 170 + f.o) * 0.26, k = ((now / 1000 + f.o) % 2.2) / 2.2; g.save(); g.translate(X(x), Y(y)); g.strokeStyle = '#fff';
    for (const [z, al, lw] of [[k, 0.75, 1.8], [k * 0.72, 0.4, 1.2]]) { g.lineWidth = lw; g.globalAlpha = a * (1 - k) * al; g.beginPath(); g.ellipse(0, 0, T * (0.35 + z * 0.75), T * (0.22 + z * 0.5), 0, 0, 7); g.stroke(); }
    g.globalAlpha = a * 0.45; g.rotate(dir); shade(g, T, w); g.restore();
  }
  /** 打雷時看到的真面目 */
  function truth(g, f, now, a) { const [x, y] = fishAt(f, now), T = G.T; g.save(); g.translate(X(x), Y(y)); g.rotate(Math.sin(f.o) * 0.5); g.globalAlpha = a; const L = f.k === 'fish' ? lenOf(f.cm) * T : f.k === 'eel' ? T * 2.6 : T * 1.1; g.fillStyle = g.strokeStyle = '#040b1c'; if (f.k === 'eel') { g.lineWidth = T * 0.24; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 12; i++) g.lineTo((i / 12 - 0.5) * L, Math.sin(i * 0.95) * T * 0.24); g.stroke(); } else if (f.k === 'shoe') { g.beginPath(); g.roundRect(-L / 2, -T * 0.24, L, T * 0.48, T * 0.24); g.fill(); g.strokeStyle = '#dff0ff'; g.lineWidth = 2; g.beginPath(); g.moveTo(-T * 0.1, -T * 0.24); g.lineTo(T * 0.22, 0); g.lineTo(-T * 0.1, T * 0.24); g.stroke(); } else { const k = L / (T * 1.52); g.scale(k, k); g.translate(T * 0.16, 0); shade(g, T, Math.sin(now / 90 + f.o) * 0.2, '#040b1c'); } g.restore(); }
  function rope(g, a, b, col, tight) { g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + (tight ? 0 : G.T * 0.5), b[0], b[1]); g.strokeStyle = '#1c143055'; g.lineWidth = tight ? 4.4 : 3.2; g.stroke(); g.strokeStyle = col; g.lineWidth = tight ? 2.4 : 1.6; g.stroke(); }

  const rods = {}, S3 = () => c.g.phase === 'lake' && st === 3;
  function boat(g, id, now, t) {
    const T = G.T, p = c.g.P[id], who = c.pl(id), mine = id === c.you, [x0, y0, face] = where(id, now), f = p?.on ? c.g.fish[p.on] : null, picked = c.g.pick[id], zap = p && now < p.stun, wob = f ? Math.sin(t / 45 + who.c) * T * 0.05 : 0, x = X(x0) + wob, y = Y(y0) + Math.sin(t / 480 + who.c * 2) * T * 0.05, s = T * 1.3, w = (rods[id] ||= { st: {} });
    if (!!picked !== w.pk) { w.pk = !!picked; if (picked) w.cast = t; } if (!!f !== w.on) { w.on = !!f; if (f) w.cast = t; } const run = f ? (mine ? fight?.run : f.k === 'king' ? kingRun(f, now) : Math.sin(now / 420 + who.c) > 0.3) : false, reel2 = f && !run && (!mine || hold), u = Math.min(1, (t - (w.cast ?? -1e9)) / 420), swing = u < 1 ? (u < 0.45 ? -u / 0.45 : -1 + ((u - 0.45) / 0.55) * 1.25) : 0; // 甩竿：先往後仰，再往前甩
    let M = mood[id], mt = M ? t - M.t0 : 0; if (M && (mt >= M.ms || (mt > 260 && (f || picked)))) { delete mood[id]; M = null; } if (M && (mt < 0 || zap || f || picked)) M = null; if (M && !M.on) { M.on = 1; if (M.k === 'show') E.star(x, y - T * 1.7, { s: T * (M.big ? 1.1 : 0.7), n: M.big ? 9 : 4 }); if (M.k === 'fall') E.splash(x - face * T * 0.6, y + T * 0.3, { s: T * 0.7, n: 8 }); }
    const fell = M?.k === 'fall', bend = run ? 0.3 : f ? 0.12 : 0, fk = fell ? 1 - (1 - Math.min(1, mt / 480)) ** 2 : 0, tip = fell ? [x + face * T * (0.95 - 1.95 * fk), y - T * (1.15 + 0.6 * Math.sin(fk * 3.1416) + 0.1 * fk)] : [x + face * T * (0.95 + swing * 1.25 + bend), y - T * (1.2 - Math.abs(swing) * 0.05 - bend * 1.5) + (run ? Math.sin(t / 28) * T * 0.05 : 0)];
    const sp = w.x == null ? 0 : Math.min(1, Math.hypot(x0 - w.x, y0 - w.y) / 0.05), ux = w.x == null ? 0 : x0 - w.x, uy = w.x == null ? 0 : y0 - w.y; w.x = x0; w.y = y0; w.sp = (w.sp || 0) * 0.9 + (sp > 0.95 ? 1 : sp) * 0.1; if (Math.abs(ux) + Math.abs(uy) > 1e-3) w.dir = Math.atan2(uy * 0.6, ux);
    if (w.sp > 0.12) { g.save(); g.translate(x, y + T * 0.26); g.rotate(w.dir || 0); g.strokeStyle = '#fff'; g.lineCap = 'round'; for (const [z, al] of [[1, 0.5], [1.7, 0.26]]) { g.globalAlpha = al * w.sp; g.lineWidth = T * 0.07; g.beginPath(); g.moveTo(-T * 0.3 * z, -T * 0.3 * z); g.quadraticCurveTo(-T * 0.9 * z, -T * 0.42 * z, -T * 1.15 * z, -T * 0.56 * z); g.moveTo(-T * 0.3 * z, T * 0.3 * z); g.quadraticCurveTo(-T * 0.9 * z, T * 0.42 * z, -T * 1.15 * z, T * 0.56 * z); g.stroke(); } g.restore(); }
    g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.globalAlpha = 0.34 + 0.14 * Math.sin(t / 420 + who.c); g.beginPath(); g.ellipse(x, y + T * 0.3, T * (0.79 + 0.03 * Math.sin(t / 420 + who.c)), T * 0.31, 0, 0.15, 3); g.stroke(); g.globalAlpha = 1;
    if (mine) { g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.globalAlpha = 0.9; g.beginPath(); g.ellipse(x, y + T * 0.24, T * 0.78, T * 0.34, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
    if (M?.k === 'show' && M.big) { const cy = y - T * 1.25, z = T * (1.5 + 0.12 * Math.sin(t / 90)); g.fillStyle = '#ffe27a'; g.globalAlpha = Math.max(0, 0.34 * Math.min(1, mt / 200, (M.ms - mt) / 250)); g.beginPath(); for (let i = 0; i < 9; i++) { const a = i * 0.698 + t / 1300; g.moveTo(x, cy); g.lineTo(x + Math.cos(a) * z, cy + Math.sin(a) * z); g.lineTo(x + Math.cos(a + 0.32) * z, cy + Math.sin(a + 0.32) * z); } g.fill(); g.globalAlpha = 1; } // 大魚背後的光芒
    stamp(g, hull(0), x, y - T * 0.18 + s * 0.32); if (S3()) stamp(g, lamp(), x - face * T * 0.62, y - T * 0.42);
    figure(g, who, { x, y: y + T * 0.24, s: T * 1.3, t: t + who.c * 97, act: zap ? 'stuck' : M ? M.k : 'rod', big: 1, p: M ? Math.min(1, mt / (fell ? 900 : M.ms)) : 0, k: zap ? 1 : reel2 ? 1 : f ? 0.35 : 0, dir: zap || M && !fell ? 'd' : face < 0 ? 'l' : 'r', st: w.st, face: zap ? 'dead' : M ? (M.k === 'show' ? 'joy' : fell && mt < 700 ? 'panic' : 'worry') : f ? (run ? 'panic' : 'worry') : 'happy', wear: 'vest', bare: 1, mid: zap || M?.k === 'sad' ? null : M?.k === 'show' ? (l, h) => { // 高舉剛釣到的魚
      const q = Math.min(1, mt / 180), z = M.w * T * (0.7 + 0.3 * q + 0.12 * Math.sin(q * 3.1416)); g.save(); g.translate((l[0] + h[0]) / 2, Math.min(l[1], h[1]) - z * 0.1); g.rotate(Math.sin(mt / 120) * 0.09); draw(g, M.im, -z / 2, -z / 4, z, z / 2); g.restore(); } : (l, h) => { // 竿子：握把在手裡，捲線器會跟著轉
      const dx = tip[0] - h[0], dy = tip[1] - h[1], q = Math.hypot(dx, dy) || 1, b0 = [h[0] - (dx / q) * T * 0.22, h[1] - (dy / q) * T * 0.22 + T * 0.04]; g.lineCap = 'round'; for (const [col, lw] of [['#1c1430', 0.17], ['#c8763a', 0.09], ['#ffd9a0', 0.028]]) { g.strokeStyle = col; g.lineWidth = Math.max(col === '#1c1430' ? 4 : col === '#ffd9a0' ? 0.8 : 2, T * lw); g.beginPath(); g.moveTo(...b0); g.quadraticCurveTo(h[0] + dx * 0.45, h[1] + dy * 0.75, ...tip); g.stroke(); }
      const cx = h[0] + face * T * 0.1, cy = h[1] + T * 0.09; g.fillStyle = '#1c1430'; g.beginPath(); g.arc(cx, cy, T * 0.13, 0, 7); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(cx, cy, T * 0.08, 0, 7); g.fill(); } });
    stamp(g, hull(1, COLORS[who.c]), x, y - T * 0.18 + s * 0.32);
    if (fell && mt < 520) { const k = mt / 520; g.globalAlpha = 1 - k; g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(...tip); for (let i = 1; i <= 12; i++) g.lineTo(tip[0] + face * T * (0.16 * i) * (1 - k * 0.7), tip[1] + Math.sin(i * 1.1 + k * 9) * T * 0.16 * (1 + k) + i * T * 0.03 - k * T * 0.5); g.stroke(); g.globalAlpha = 1; } // 斷掉的線甩回來
    if (f) { const [a, b] = f.k === 'king' && f.at ? [Math.max(3, Math.min(W - 3, f.at[0])) + (f.at[0] < W / 2 ? 1.9 : -1.9), Math.max(1.9, f.at[1] - 1.5) + 0.35] : f.at || fishAt(f, now); rope(g, tip, [X(a), Y(b)], run ? '#ff5563' : '#fff', 1); }
    else if (picked) { const q = picks[id] || [x0 + face * 0.9, y0 + 0.2]; rope(g, tip, [X(q[0]), Y(q[1])], '#fff', 0); }
    else if (mine && ['lake', 'last'].includes(c.g.phase)) { const dip = mode === 'eye' && beating() ? 1 : 0, bx = x + face * T * 1.02, by = y + T * 0.12 + dip * Math.max(4, T * 0.15); if (!M) rope(g, tip, [bx, by], '#ffffffcc', 0); if (dip) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.ellipse(bx, by, T * 0.3, T * 0.14, 0, 0, 7); g.stroke(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by, Math.max(4.5, T * 0.15), 0, 7); g.fill(); g.fillStyle = '#ff3b4e'; g.beginPath(); g.arc(bx, by, Math.max(4.5, T * 0.15), 3.14, 6.29); g.fill(); }
    if (!mine && p?.on !== 'king' && M?.k !== 'show') { g.font = `900 ${Math.max(11, T * 0.36)}px "Chiron GoRound TC",sans-serif`; g.textAlign = 'center'; g.lineWidth = 3.5; g.strokeStyle = '#1c1430'; g.fillStyle = '#fff'; g.strokeText(who.name, x, y - T * 1.14); g.fillText(who.name, x, y - T * 1.14); }
  }

  function paint(t, dt) {
    const g = cv.g, S = c.g, now = c.now(), T = G.T; if (!cv.w || !T) return; ground(); t = cam.clock(t); const et = Math.max(0, (t - (ct0 || t)) / 1000); ct0 = t; cam.begin(g, cv.w, cv.h, t); // t 是放慢過的時間，只給動作和特效用
    g.drawImage(bg, 0, 0, cv.w, cv.h); const fade = old ? (t - oldAt) / 1600 : 1; if (fade < 1 && old.width === bg.width) { g.globalAlpha = 1 - fade; g.drawImage(old, 0, 0, cv.w, cv.h); g.globalAlpha = 1; } else old = null;
    const all = Object.values(S.fish), storm = S.phase === 'lake' && st === 2, night = S.phase === 'lake' && st === 3, fl = storm ? S.flash.find((a) => now >= a && now < a + 1100) : null;
    if (night) { for (const id of S.ps) { const [x, y] = where(id, now); stamp(g, pool(id === c.you ? 3 : 1.9), X(x), Y(y)); } if (S.fish.king?.at) { const k = S.fish.king.at; stamp(g, pool(5), X(k[0]), Y(k[1] - 0.8)); } }
    if (!storm) shimmer(g, t, night);
    for (const f of all) { if (f.k === 'king') continue; const a = Math.min(1, (now - f.b) / 600); if (a <= 0) continue; if (f.at) { splashy(f, now); const L = T * 0.9; g.globalAlpha = 0.5; g.fillStyle = '#07203c'; g.beginPath(); g.ellipse(X(f.at[0]) + Math.sin(t / 60) * 4, Y(f.at[1]), L * 0.7, L * 0.32, Math.sin(t / 90) * 0.5, 0, 7); g.fill(); g.globalAlpha = 1; } else if (!storm) shadow(g, f, now, a); }
    if (fl) { const k = now - fl, a = k < 520 ? 0.85 : 0.85 * (1 - (k - 520) / 580); g.fillStyle = `rgba(220,240,255,${k < 520 ? 0.5 : 0.5 * (1 - (k - 520) / 580)})`; g.fillRect(0, 0, cv.w, cv.h); for (const f of all) if (now >= f.b && f.k !== 'king') truth(g, f, now, a); if (!seenFlash.has(fl)) { seenFlash.add(fl); sound.tone(1800, 0.06, 'square', 0.08); setTimeout(() => { sound.noise(1.1, 0.5); sound.tone(70, 0.9, 'sawtooth', 0.16, 0, 32); }, 260); } }
    const K = S.fish.king; if (K?.at) { const x = Math.max(3, Math.min(W - 3, K.at[0])), y = Math.max(1.9, K.at[1] - 1.5), run = kingRun(K, now), w = T * 6.4 * (1 + (run ? Math.sin(t / 40) * 0.03 : 0)); g.save(); g.translate(X(x), Y(y)); if (x < W / 2) g.scale(-1, 1); g.rotate(run ? Math.sin(t / 55) * 0.09 : Math.sin(t / 500) * 0.04); g.globalAlpha = 0.95; draw(g, img(KINGFISH, '-4 -14 198 122', 420), -w / 2, -w * 0.31, w, w * 0.62); g.restore(); if (run && Math.random() < 0.3) splash(x + (Math.random() - 0.5) * 3, y + 0.5, 3); } else if (K && now >= K.b) { const [x, y] = fishAt(K, now), k = (now / 900) % 1; g.globalAlpha = 0.16 * (1 - k); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.ellipse(X(x), Y(y), T * (0.6 + k * 2), T * (0.3 + k), 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
    if (night) for (let i = 0; i < (lite() ? 5 : 11); i++) { const z = t / 1900 + i * 2.4, x = X(i % 2 ? W - 0.2 : 0.2) + Math.sin(z * 0.7) * T * 0.9, y = Y((i * 1.37) % H) + Math.cos(z) * T * 0.5, a = 0.5 + 0.5 * Math.sin(z * 2.3); g.fillStyle = '#d8ff7a'; g.globalAlpha = a * 0.22; g.beginPath(); g.arc(x, y, T * 0.17, 0, 7); g.fill(); g.globalAlpha = a; g.beginPath(); g.arc(x, y, T * 0.055, 0, 7); g.fill(); g.globalAlpha = 1; } // 岸邊的螢火蟲
    if (storm) { g.strokeStyle = '#cfe4ff66'; g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i < 46; i++) { const x = ((i * 97.3 + t * 0.16) % (cv.w + 40)) - 20, y = ((i * 61.7 + t * 0.95) % (cv.h + 40)) - 20; g.moveTo(x, y); g.lineTo(x - 4, y + 15); } g.stroke(); for (let i = 0; i < 24; i++) { const s = Math.floor(t / 520 + i * 0.37), k = (t / 520 + i * 0.37) % 1, x = (Math.sin(s * 12.9 + i * 78.2) * 0.5 + 0.5) * W, y = (Math.sin(s * 39.3 + i * 11.1) * 0.5 + 0.5) * H; g.globalAlpha = (1 - k) * 0.5; g.strokeStyle = '#fff'; g.beginPath(); g.ellipse(X(x), Y(y), T * k * 0.5, T * k * 0.28, 0, 0, 7); g.stroke(); } g.globalAlpha = 1; }
    const list = S.ps.filter((id) => c.s.players.some((p) => p.id === id && p.on) || id === c.you).sort((a, b) => where(a, now)[1] - where(b, now)[1]); for (const id of list) boat(g, id, now, t);
    for (const f of all) { const q = S.pull[f.id]; if (!q || f.k === 'king') continue; const at = f.at; Object.entries(q).forEach(([id, k], i) => { if (id === c.you && Object.keys(q).length < 2) return; g.lineWidth = 5; g.strokeStyle = '#0005'; g.beginPath(); g.arc(X(at[0]), Y(at[1]), T * (0.75 + i * 0.24), 0, 7); g.stroke(); g.strokeStyle = COLORS[c.pl(id).c]; g.beginPath(); g.arc(X(at[0]), Y(at[1]), T * (0.75 + i * 0.24), -1.57, -1.57 + 6.283 * k); g.stroke(); }); }
    E.draw(g, et);
    fx = fx.filter((e) => t - e.t0 < (e.ms || 1500)); for (const e of fx) { const k = (t - e.t0) / (e.ms || 1500); if (k < 0) continue; if (e.k === 'leap') { const to = e.to || where(e.id, now), u = Math.min(1, k * 1.5); if (e.keep && u >= 1) { if (e.to && !e.hit) { e.hit = 1; splash(...e.to, 8); } continue; } const x = e.at[0] + (to[0] - e.at[0]) * u, y = e.at[1] + (to[1] - 0.6 - e.at[1]) * u - Math.sin(u * 3.14) * 2.3, w = e.w * T * (u < 1 ? 1 : Math.max(0, 1 - (k - 0.667) * 3)); g.save(); g.translate(X(x), Y(y)); g.rotate(Math.sin(k * 22) * 0.35); draw(g, e.im, -w / 2, -w / 4, w, w / 2); g.restore(); continue; } const s = e.big ? 1.15 : 0.62, z = k < 0.12 ? 0.6 + (k / 0.12) * 0.5 : 1.1 - Math.min(0.1, (k - 0.12) * 0.6); g.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1; g.font = `900 ${Math.max(e.big ? 24 : 15, T * s) * z}px "Chiron GoRound TC",sans-serif`; g.textAlign = 'center'; const m = T * (e.big ? 4.6 : 2.6), x = Math.max(G.ox + m, Math.min(X(W) - m, X(e.at[0]))), y = Math.max(e.big ? T * 2.9 : T * 1.5, Y(e.at[1]) - k * T * 1.1); // 不要被左上角和中間的訊息蓋住
      g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#1c1430'; g.strokeText(e.t, x, y); g.fillStyle = e.col; g.fillText(e.t, x, y); g.globalAlpha = 1; }
    if (zapped > t) { g.fillStyle = `rgba(255,240,90,${0.25 + 0.2 * Math.sin(t / 25)})`; g.fillRect(0, 0, cv.w, cv.h); } cam.end(g);
  }
  const splashy = (f) => { if (Math.random() < 0.16) splash(f.at[0] + (Math.random() - 0.5) * 0.6, f.at[1], 2); };

  // ---------- 文字和按鈕 ----------
  const set = (el, s) => { if (el.s !== s) { el.s = s; el.textContent = s; } };
  function hud(now) {
    const S = c.g, p = fishP(), D = S.phase === 'lake' ? DAY[S.st] : S.phase === 'feel' ? { n: '測試震動' } : LAST; set(when, D.n); set(clock, ['lake', 'last'].includes(S.phase) ? `${Math.floor(secs(S.until - Math.max(now, S.t0)) / 60)}:${String(secs(S.until - Math.max(now, S.t0)) % 60).padStart(2, '0')}` : ''); clock.classList.toggle('hot', S.phase !== 'feel' && S.until - now < 10000);
    if (p) { const o = S.ps.map((q) => total(S.P[q])).sort((a, b) => b - a), r = o.indexOf(total(p)) + 1; set(rank, S.phase === 'last' ? `${S.ps.filter((q) => S.pick[q]).length} / ${S.ps.length} 人選好了` : total(p) ? `第 ${r} 名　共 ${total(p)} 公分` : '還沒釣到魚'); if (lastRank && r < lastRank && r === 1) say('你現在是第一名！', '#ffd23f'); lastRank = r; }
    if (!p) { set(rank, ''); if (c.tv) board(S, now); return; }
    const nk = p.net.join(); if (net.s !== nk) { net.s = nk; [...net.children].forEach((e, i) => { const cm = p.net[i]; e.classList.toggle('on', !!cm); e.firstChild.innerHTML = cm ? svgOf(fishy(kind(cm)), '-2 -6 122 66') : ''; e.lastChild.textContent = cm || ''; if (cm && !e.was?.includes(cm)) e.animate([{ transform: 'scale(1.5)' }, { transform: 'none' }], 260); e.was = p.net.slice(); }); }
    const last = S.phase !== 'lake', bk = last ? 'x' : p.bait + ',' + (p.bait < 1 ? secs(p.bt - now) : ''); if (bait.s !== bk) { bait.s = bk; bait.replaceChildren(...(last ? [h('span', p.king ? `魚王：分到 ${p.king} 公分` : '')] : [h('span', '魚餌'), ...Array.from({ length: BAIT }, (_, i) => h('i' + (i < p.bait ? '.on' : ''))), p.bait < 1 ? h('b.num', secs(p.bt - now)) : ''])); }
    // 大圓鈕：現在能做什麼
    let a = '釣！', b = '', k = ''; const u = p.on ? null : under(now); if (S.phase === 'feel') a = '…'; else if (S.phase === 'pull') { a = S.pick[c.you] ? '甩！' : '…'; k = S.pick[c.you] && !asked.up ? 'go' : ''; } else if (S.phase === 'show') a = '…'; else if (S.phase === 'last') { if (S.pick[c.you]) { a = '選好了'; b = '等其他人選'; } else if (now < S.t0) { a = String(secs(S.t0 - now)); b = '還不能釣'; } else { k = u ? 'go' : ''; b = '只能選一條'; } }
    else if (now < p.stun) { a = '不能動'; b = '被電到了'; k = 'no'; } else if (p.on) { const r = fight?.run; a = r ? '放開！' : hold ? '拉！' : '按住拉'; k = r ? 'let' : 'pull'; } else if (u?.k === 'king') { a = u.f.at ? '一起拉' : '釣！'; k = 'go'; } else if (u?.k === 'rob') { a = '搶！'; k = 'rob'; b = c.pl(Object.keys(S.pull[u.f.id] || {})[0]).name; } else if (p.bait < 1) { a = '沒魚餌'; b = `${secs(p.bt - now)} 秒後補充`; k = 'no'; } else if (u) k = 'go'; set(lab, a); set(sub, b); if (btn.k !== k) { btn.k = k; btn.className = 'rbbtn ' + k; }
    btn.classList.toggle('held', hold);
    const q = fight && p.on ? fight : null, K = S.fish.king; const calm = !ban.classList.contains('on'); ban.classList.toggle('mini', !!q); meter.classList.toggle('on', !!q || (!!K?.at && calm)); meter.classList.toggle('hi', !!me && me.y > H * 0.58); if (q || K?.at) { const kg = !!K?.at && (!q || q.f === 'king'), run = q ? q.run : kingRun(K, now); set(meter.children[0], kg ? (q ? (run ? '大家一起放開！' : '大家一起按住拉！') : '有人釣到魚王，快去幫忙拉！') : run ? '魚在掙扎，快放開！' : '按住按鈕，把魚拉上來'); meter.classList.toggle('run', !!run); meter.children[1].firstChild.style.width = 100 * (kg ? S.king : q.show) + '%'; meter.children[2].style.visibility = q ? '' : 'hidden'; meter.children[2].firstChild.style.width = 100 * (q?.ten || 0) + '%'; }
  }
  /** 直播畫面：每個人目前共幾公分，還有拉魚王的進度 */
  function board(S, now) {
    const o = [...S.ps].filter((q) => S.P[q]).sort((a, b) => total(S.P[b]) - total(S.P[a])), k = S.phase === 'feel' || S.phase === 'show' ? '' : o.map((q) => q + total(S.P[q]) + (S.pick[q] ? 'v' : '')).join(); if (how.s !== k) { how.s = k; how.style.display = 'none'; top.querySelector('.lv-list')?.remove(); if (k) top.append(h('div.lv-list', o.slice(0, 8).map((q) => h('div', slime(c.pl(q)), h('b', c.pl(q).name), h('span.num', S.phase === 'last' && S.pick[q] ? '選好了' : total(S.P[q])))))); }
    const K = S.fish.king, on = !!K?.at && !ban.classList.contains('on'); meter.classList.toggle('on', on); if (on) { set(meter.children[0], kingRun(K, now) ? '魚王在掙扎，大家先放開！' : '大家一起把魚王拉上來！'); meter.classList.toggle('run', !!kingRun(K, now)); meter.children[1].firstChild.style.width = 100 * S.king + '%'; meter.children[2].style.visibility = 'hidden'; }
  }
  const note = (pid, ...x) => { const p = c.pl(pid), el = h('div.rbn', slime(p, { face: 'happy' }), h('span', h('b', pid === c.you ? '你' : p.name), ...x)); el.style.setProperty('--c', COLORS[p.c]); feed.prepend(el); while (feed.children.length > 2) feed.lastChild.remove(); setTimeout(() => el.remove(), 3000); };
  function banner(t, d, ms = 3200) { ban.replaceChildren(h('h1', t), h('p', d)); ban.classList.remove('on'); void ban.offsetWidth; ban.classList.add('on'); clearTimeout(ban.t); ban.t = setTimeout(() => ban.classList.remove('on'), ms); }

  // ---------- 試手感 ----------
  function feelIt() {
    const T = [['小魚', { k: 'fish', cm: 20 }], ['大魚', { k: 'fish', cm: 150 }], ['電鰻', { k: 'eel' }]]; let n = 0; const bob = h('span.rbbob', h('i')), row = h('div.row.rbtry'), text = h('p'), foot = h('div.row.rbyes');
    const play = (i) => { sample = { n: ++n, pat: rhythm(T[i][1]) }; [...row.children].forEach((e, k) => e.classList.toggle('on', k === i)); clearTimeout(feelIt.t); feelIt.t = setTimeout(() => { sample = null; [...row.children].forEach((e) => e.classList.remove('on')); }, 2900); };
    const ready = () => { sample = null; c.act({ k: 'ok' }); sound.ok(); foot.replaceChildren(h('b', '等其他人準備好…')); };
    const paint = () => { const eye = mode === 'eye'; bob.style.display = eye ? '' : 'none'; text.textContent = eye ? (can ? '那就看船邊的浮標：動得越快，魚越大。動一動會停一下的是電鰻，不要釣。' : '這支手機不能震動，請看船邊的浮標：動得越快，魚越大。動一動會停一下的是電鰻，不要釣。') : '把手機拿在手上，按下面三個按鈕試試看。震得越快，魚越大。震一震會停一下的是電鰻，不要釣。'; foot.replaceChildren(...(eye ? [h('button.btn.key', { id: 'feelok', onclick: ready }, '看懂了，開始')] : [h('button.btn.alt', { id: 'feelno', onclick: () => { swap('eye'); paint(); play(1); } }, '手機沒震動'), h('button.btn.key', { id: 'feelok', onclick: ready }, '有震動，開始')])); };
    row.append(...T.map(([t], i) => h('button.btn.alt', { 'data-try': i, onclick: () => play(i) }, t))); over.replaceChildren(h('div.panel.rbfeel', h('div.row', h('h2.grow', '先試試看'), bob), text, row, foot)); over.className = 'rbover on'; feelIt.bob = bob; paint(); play(1); if (!c.in || c.tv) over.replaceChildren(h('div.panel.rbfeel', h('h2', '大家正在測試手機震動'), h('p', '先感覺一下大魚和小魚有什麼不同。')));
  }
  // ---------- 一起甩、公布 ----------
  function pullUp() { const on = c.g.pick[c.you]; over.className = 'rbover on clear'; over.replaceChildren(h('div.rbyank', h('h1', on ? '一起把手機往上甩！' : '大家要把魚拉上來了'), h('p', on ? '不方便甩的話，手指往上滑，或按右邊的按鈕' : '你這次沒有選魚'))); jolt([60, 60, 60]); sound.alarm(); }
  function reveal() {
    const S = c.g, ps = S.ps.filter((q) => c.s.players.some((p) => p.id === q)); over.className = 'rbover on end'; shown = -1; const n = ps.length;
    over.replaceChildren(h('div.rbshow', { style: { '--n': n } }, h('h2', '最後一竿，誰的魚最長？'), ps.map((id) => h('div.rbr', { 'data-p': id }, slime(c.pl(id), { face: 'happy' }), h('span.nm', c.pl(id).name), h('div.ln', h('i', { svg: S.pick[id] ? longFish(kind(S.pick[id])) : '' })), h('b.num', '')))));
  }
  function revealing(now) {
    const S = c.g; if (!S.order || !over.querySelector('.rbshow')) return; const e = step(S.order.length), t = now - S.t0 - 1200, i = Math.min(S.order.length - 1, Math.floor(t / e)); S.order.forEach((id, k) => { const el = over.querySelector(`[data-p="${id}"]`); if (!el) return; const cm = S.pick[id] || 0, u = Math.max(0, Math.min(1, (t - k * e) / Math.min(1000, e * 0.7))), z = 1 - (1 - u) ** 3; el.classList.toggle('on', u > 0); el.querySelector('i').style.width = cm ? `${(cm / 200) * 100 * z}%` : u > 0 ? '0' : '0'; el.lastChild.textContent = u > 0 ? (cm ? Math.round(cm * z) + ' 公分' : '沒釣到') : '？'; if (u >= 1 && k === S.order.length - 1) el.classList.add('win'); });
    if (i > shown && t > 0) { shown = i; const id = S.order[i], top = i === S.order.length - 1; sound.tone(300 + i * 90, 0.5, 'triangle', 0.2, 0, 480 + i * 130); if (id === c.you) jolt([60, 40, 120]); if (top) setTimeout(() => { sound.win(); confetti(70); }, 900); }
  }

  const stop = loop(() => {
    const t = performance.now(), real = Math.min(0.25, (t - prev) / 1000), dt = Math.min(0.05, real); prev = t; // 收線用真正經過的時間，慢的手機才不吃虧
    const S = c.g; if (!S?.P || !phase) return; const now = c.now(); layout();
    if (S.phase === 'pull' && shook > t - 250 && now > S.t0 + 400) up(); drive(Math.min(0.1, real), now); reel(real, now); touchBeat(now); paint(t, dt); hud(now); if (phase === 'show') revealing(now); if (feelIt.bob && phase === 'feel') feelIt.bob.classList.toggle('dn', beating());
    if (S.phase === 'last' && now < S.t0) { const n = secs(S.t0 - now); if (n !== count) { count = n; if (n <= 3) sound.tick(); } } else if (count) { count = 0; sound.go(); }
    if (me && c.in && !c.tv) { const s = me.x.toFixed(2) + me.y.toFixed(2); if (t - sentAt > (s !== sent ? 80 : 700)) { sentAt = t; sent = s; c.fast([Math.round(now), +me.x.toFixed(2), +me.y.toFixed(2), me.face]); } }
  });
  const leap = (id, at, im, w, keep = 0) => { if (at) { fx.push({ k: 'leap', id, at, im, w, keep, t0: performance.now(), ms: 1300 }); splash(at[0], at[1], 18); } };
  const at = (id) => { const p = where(id, c.now()); return [p[0], p[1]]; };
  window.__rb = { get me() { return me; }, get v() { return v; }, press, letgo, beating, react, under: () => under(c.now()), beat, get fight() { return fight; }, get g() { return c.g; }, now: () => c.now(), get mode() { return mode; }, swap, G };

  return {
    fast(f) { gh.push(f, c.you); },
    event(m, x) {
      c = x; const mine = m.pid === c.you; if (!c.g?.P) return; const nm = (q) => c.pl(q).name;
      if (m.k === 'catch') { const f = FISH[kind(m.cm)][1], im = F(fishy(kind(m.cm))); const lw = Math.min(3.4, 0.6 + (m.cm / 200) * 3.2), big = m.cm >= 90, back = m.out === m.cm; leap(m.pid, m.at, im, lw, 1); if (back) { react(m.pid, 'sad', 1500, 860); const q = at(m.pid), z = q[0] > W - 2.5 ? -1.6 : 1.6; fx.push({ k: 'leap', at: [q[0], q[1] - 0.6], to: [q[0] + z, q[1] + 0.5], im, w: lw, keep: 1, t0: performance.now() + 900, ms: 900 }); } else react(m.pid, 'show', big ? 2400 : 1300, 860, { im, w: lw, big }); for (const id of m.lost || []) react(id, 'sad', 1500); if (mine && big) cam.hit(X(me.x), Y(me.y) - G.T, { zoom: 1.28, ms: 1200, slow: 0.4 }); note(m.pid, m.rob ? `搶走${m.rob === c.you ? '你' : nm(m.rob)}的 ` : '釣到 ', h('b', `${m.cm} 公分`), f); if (mine) { sound.ok(); say(`${m.cm} 公分！`, '#ffd23f', [me.x, me.y - 1.6], 1); if (m.out) setTimeout(() => say(m.out === m.cm ? '太小了，放回去' : `換掉原本 ${m.out} 公分的`, '#fff'), 700); if (m.cm >= 90) confetti(24); } if (m.lost?.includes(c.you)) { sound.bad(); jolt([120]); say(`被${nm(m.pid)}搶走了！`, '#ff8a5c', null, 1); } if (!mine) sound.pop(); }
      if (m.k === 'shoe') { note(m.pid, '釣到一隻藍白拖'); leap(m.pid, at(m.pid), F(SHOE), 1.5); react(m.pid, 'sad', 1900, 700); if (mine) { say('是藍白拖…', '#cfe0ff', null, 1); sound.bad(); } }
      if (m.k === 'zap') { note(m.pid, '釣到電鰻，被電到了'); leap(m.pid, at(m.pid), F(EEL), 2.2); if (mine) { say('是電鰻！', '#ffe94a', null, 1); jolt([60, 30, 60, 30, 60, 30, 60, 30, 260]); zapped = performance.now() + 900; for (let i = 0; i < 6; i++) sound.tone(90 + (i % 2) * 900, 0.06, 'square', 0.13, i * 0.07); cam.shake(12); } else sound.tone(700, 0.2, 'square', 0.06, 0, 90); }
      if (m.k === 'hook' && !mine) sound.tone(380, 0.1, 'sine', 0.1, 0, 200); if (m.k === 'rob') { if (c.g.pull[m.f]?.[c.you] !== undefined && !mine) { say(`${nm(m.pid)}來搶你的魚了！`, '#ff8a5c'); sound.alarm(); } }
      if (m.k === 'kinghook') { if (m.n === 1) { banner('有人釣到魚王了！', mine ? '是你！快叫大家開船過來一起拉' : `${nm(m.pid)}釣到的，快開船過去一起拉`, 2600); sound.alarm(); } else note(m.pid, '也來幫忙拉魚王'); }
      if (m.k === 'king!') { const a = m.cut[c.you]; for (const id in m.cut) react(id, 'show', 2600, 860, { im: F(fishy(6)), w: 1.5, big: 1 }); if (m.at) cam.hit(X(m.at[0]), Y(m.at[1]), { zoom: 1.25, ms: 1500, slow: 0.35 }); banner('魚王拉上來了！', a ? `你分到 ${a} 公分` : '你沒有幫忙拉，所以沒有分到', 4200); if (a) confetti(70); sound.win(); leap(Object.entries(m.cut).sort((p, q) => q[1] - p[1])[0]?.[0], m.at, img(KINGFISH, '-4 -14 198 122', 420), 6); cam.shake(14); jolt([200, 60, 200]); } if (m.k === 'kingoff') { banner('魚王跑掉了', m.cut[c.you] ? `你有幫忙拉，還是分到 ${m.cut[c.you]} 公分` : '時間到，沒有拉上來', 3200); sound.bad(); }
      if (m.k === 'snap') { react(m.pid, 'fall', 1800); if (mine) { say(m.king ? '沒拉住！' : '線斷了！', '#ff8a5c', null, 1); sound.bad(); fight = null; } else note(m.pid, m.king ? '沒拉住魚王' : '的線斷了'); }
      if (m.k === 'pick') { picks[m.pid] = m.at; note(m.pid, '選好魚了'); sound.tone(420, 0.2, 'sine', 0.2, 0, 160); if (mine) { jolt([140]); say('就選這條！', '#ffd23f', null, 1); } } if (m.k === 'late' && mine) { say('這條被別人先選走了，快換一條！', '#ff8a5c'); dull(); pend = 0; }
    },
    update(x) {
      c = x; const S = c.g; if (!S?.P) return; if (S.phase !== 'feel' && !me && c.in && !c.tv) { const [a, b] = dock(S.ps.indexOf(c.you), S.ps.length); me = { x: a, y: b, vx: 0, vy: 0, face: a > W / 2 ? -1 : 1 }; }
      if (S.st !== st) { const first = st < 0; st = S.st; if (S.phase === 'lake') { banner(DAY[st].n, tipOf(st), st ? 4200 : 3600); if (!first) sound.tone([330, 392, 262, 196][st], 0.5, 'triangle', 0.22); } }
      box.classList.toggle('nojoy', S.phase !== 'lake' && S.phase !== 'last'); // 不能開船的時候收起搖桿，才不會蓋到排名
      if (S.phase !== phase) {
        const was = phase; phase = S.phase; if (phase === 'feel') { feelIt(); addEventListener('devicemotion', onShake); } else { sample = null; feelIt.bob = null; if (was === 'feel' || !was) { over.className = 'rbover'; over.replaceChildren(); if (phase === 'lake' && was) { banner(DAY[st].n, tipOf(st), 3600); sound.go(); } if (!was) addEventListener('devicemotion', onShake); } }
        if (phase === 'last') { banner('最後一竿', LAST.tip, 4600); sound.alarm(); picks = {}; fight = null; hold = false; } if (phase === 'pull') { delete asked.up; setTimeout(() => phase === 'pull' && pullUp(), Math.max(0, S.t0 - c.now())); } if (phase === 'show') reveal();
      }
    },
    destroy() { stop(); cv.stop(); clearTimeout(beat.timer); clearTimeout(feelIt.t); clearTimeout(ban.t); beat.pat = null; beat.key = ''; vib(0); removeEventListener('devicemotion', onShake); removeEventListener('keydown', kd); removeEventListener('keyup', ku); delete window.__rb; },
  };
}
/** iPhone 要先同意才讀得到搖晃；不同意也能玩，最後一竿改用手指往上滑 */
rumble.prepare = async () => { try { await window.DeviceMotionEvent?.requestPermission?.(); } catch { /* 不同意就算了 */ } return ''; };
