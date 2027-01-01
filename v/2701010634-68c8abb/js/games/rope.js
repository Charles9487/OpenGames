import { h, slimeSVG, sound, buzz, loop, confetti } from '../ui.js';
import { size } from '../stage.js';
import { secs } from './common.js';
import { Ghosts, slimeImg, draw, stick, dpr, sharp, lite } from '../live.js';
import { figure as person, ACT } from '../body.js';
import { effects, glow as halo, shadow, baked } from '../fx.js';
import * as A from './rope-art.js';
import { W, H, PEG, SOCK, SPEED, start, walk, keep, shape, lit, rope as pull, half, arm, tight, cross, enc, dec, pack, unpack } from '../rope-geo.js';
import { build, judge, burn, burnMs, splits, sway, swayV, blinkOn, spinAt, has, title, rule, SHOP, TWO } from '../rope-map.js';
import { RIDE, HOP, LAST, order } from '../engine/games/rope.js';

const TC = ['#ff4fa3', '#35d6ff', '#ffe14d', '#7dff6b', '#ff8a3d', '#b98bff', '#5cf2c8', '#ff7a7a', '#9db4ff', '#ffffff'], FONT = '"Chiron GoRound TC","PingFang TC","Noto Sans TC",sans-serif';
const cut = (s) => s.split(/(?<=[，。＋　])/).map((x) => h('i', x)); // 只在標點和空格後面換行
const WIN = ACT.win ? 'win' : 'joy', NOTE = [523, 587, 659, 784, 880, 1047, 1175, 1319];

export default function ropeGame(root, c0) {
  let c = c0, dead = false, prev = performance.now(), phase = '', ui = null, L = null, me = null, sentAt = 0, sentKey = '', still = 0, past = null, count = -1, fdt = 0.016, seen = '', finAt = 0, warm = [];
  const gh = new Ghosts(100), vis = new Map(), cv = document.createElement('canvas'), g = cv.getContext('2d'), body = h('div.rp'), bg = document.createElement('canvas'), b = bg.getContext('2d'), fx = effects(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; cv.className = bg.className = 'live'; root.append(body);
  const myT = () => c.g.T.findIndex((t) => t.m.includes(c.you)), focus = () => { const i = c.tv ? -1 : myT(); return i >= 0 ? i : order(c.g.T)[0]; };
  const names = (t) => t.m.map((p) => c.pl(p).name).join('、'), floorOf = (t) => Math.min(t.f, c.g.fl.length - 1);

  // ---------- 版面：左邊圖樣卡，中間招牌，右邊別隊 ----------
  function layout() {
    const w = size.w, hh = size.h, s = getComputedStyle(document.getElementById('app')), l = parseFloat(s.paddingLeft) || 14, r = parseFloat(s.paddingRight) || 14, d = dpr();
    if (L && L.w === w && L.h === hh && L.l === l && L.d === d) return; const rw = Math.max(84, Math.min(122, w * 0.125)), lw = Math.max(126, Math.min(200, w * 0.2)), x0 = l + lw + 8, aw = w - r - rw - 8 - x0, T = Math.min(aw / W, (hh - 14) / H);
    L = { w, h: hh, l, r, rw, lw, T, x: x0 + (aw - T * W) / 2, y: (hh - T * H) / 2, d }; cv.width = Math.round(w * d); cv.height = Math.round(hh * d); bg.width = cv.width; bg.height = cv.height; seen = '';
    if (ui?.side) { ui.side.style.left = l + 'px'; ui.side.style.width = lw + 'px'; const top = Math.round(8 + lw * (H / W) + 26); ui.side.style.top = top + 'px'; ui.side.classList.toggle('low', (ui.st[0].base?.offsetTop || hh * 0.68) - top < 128); } // 螢幕矮的手機只留標題和按鈕，說明進樓時看過了
  }

  // ---------- 大家的位置 ----------
  /** 第 i 隊的兩端現在在哪。自己控制的用自己的，其他人的用收到的位置補間 */
  function ends(i, now) {
    const t = c.g.T[i], F = build(c.g.fl[floorOf(t)]);
    return [0, 1].map((e) => { if (me && me.ti === i && me.ep === t.ep && me.e[e]) return me.e[e]; const a = gh.at(t.o[e] + '/' + e, now); if (!a || a[4] !== t.ep || !F.M.T[a[2]]) return start(F.M, F.spawn[e]); const s = { x: a[5], y: a[6], t: a[2], w: unpack(a[3]) }, [x, y] = keep(F, a[0], a[1], sway(F, now)); return walk(F.M, s, x, y); });
  }

  // ---------- 自己走 ----------
  function control(now, dt) {
    const i = myT(); if (i < 0 || c.tv) { me = null; return; } const t = c.g.T[i], F = build(c.g.fl[floorOf(t)]), own = [0, 1].filter((e) => t.o[e] === c.you);
    if (!me || me.ti !== i || me.ep !== t.ep) { const o = me && me.ti === i ? me : null, cut = o && o.f === t.f; if (o && !cut && o.v) past = { F: o.F, f: c.g.fl[o.f], e: [0, 1].map((e) => ({ ...(o.all?.[e] || o.e[e]) })), v: o.v, at: now }; if (cut) { for (const e of [0, 1]) { const q = o.all?.[e]; if (q) o.off[e] = [q.x - F.spawn[e][0], q.y - F.spawn[e][1]]; } debris(o); } me = { ti: i, ep: t.ep, f: t.f, F, e: [null, null], off: cut ? o.off : [[0, 0], [0, 0]], v: null, k: me?.k || {}, n: 0, lit: 0, mv: [0, 0], face: [1, 1], ex: [0, 0], cutAt: cut ? [now, now] : [0, 0], jam: 0 }; for (const e of own) me.e[e] = start(F.M, F.spawn[e]); }
    for (const e of [0, 1]) { if (own.includes(e)) { if (!me.e[e]) { const s = ends(i, now)[e]; me.e[e] = { ...s, w: [...s.w] }; } } else me.e[e] = null; me.off[e] = me.off[e].map((v) => v * Math.exp(-dt * 11)); }
    ui.dual(own.length === 2, own[0] ?? 0); if (t.fin || c.g.phase !== 'play' || !own.length) return;
    const both = ends(i, now), ox = sway(F, now), v = pull(F, ...both); me.ex = tight(F, ...both, v);
    for (const e of own) {
      const s = me.e[e], k = ui.input(e), ex = me.ex[e], free = now >= t.t0 && now > me.cutAt[e] + 260; let m = Math.hypot(k.x, k.y), vx = 0, vy = 0; if (free && m > 0.14) { const q = (SPEED * Math.min(1, m * 1.2)) / m; vx = k.x * q; vy = k.y * q; if (Math.abs(vx) > 0.4) me.face[e] = Math.sign(vx); } me.mv[e] = Math.hypot(vx, vy);
      if (ex > 0) { const q = v.length ? F.M.P[(e ? v.at(-1) : v[0]).i] : [both[1 - e].x, both[1 - e].y], dx = s.x - q[0], dy = s.y - q[1], d = Math.hypot(dx, dy) || 1, out = Math.max(0, (vx * dx + vy * dy) / d); vx -= (dx / d) * (out * ex + 3.2 * ex); vy -= (dy / d) * (out * ex + 3.2 * ex); } // 拉太長會被扯回來，隊友那邊也會被扯
      const on = F.sock.some((q, z) => (F.k === 1 || z === e) && Math.hypot(s.x - q[0], s.y - q[1]) < SOCK); if (has(F, 'quake') && now >= t.t0 && !(on && m < 0.14)) vx -= swayV(F, now);
      if (vx || vy || has(F, 'quake')) { let [x, y] = keep(F, s.x + vx * dt, s.y + vy * dt, ox); if (F.top === 1 - e) [x, y] = fence(F, v, e, both, s, x, y, ox, now, m > 0.14); walk(F.M, s, x, y); }
    }
    const all = ends(i, now), nv = judge(F, c.g.fl[t.f], t, all[0], all[1], now, me.k, c.act); feel(F, all, nv, now); me.v = nv; me.all = all; yielding(F, t, all, nv, own, now);
    for (const e of F.k > 1 ? own : own.slice(0, 1)) if (burn(F, t, nv, e, now, me.k)) redo(t, 'hot', [e]);
    const key = own.map((e) => me.e[e].x.toFixed(2) + me.e[e].y.toFixed(2) + me.ep).join(), T = performance.now(); still = key !== sentKey ? 0 : still; if (T - sentAt > (still < 3 ? 62 : 450)) { still++; sentAt = T; sentKey = key; // 停下來後多送兩筆，別人才不會看到我滑過頭
      c.fast(enc(now, me.ep, own.map((e) => [e, me.e[e]]))); }
  }
  /** 線會交叉時，壓在下面的人過不去隊友的線：碰到就停下來，或沿著線滑 */
  function fence(F, v, e, both, s, x, y, ox, now, push) {
    const P = arm(F, v, 1 - e, both[1 - e]), a = [s.x, s.y], far = (b) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [b[0] + (dx / d) * 0.3, b[1] + (dy / d) * 0.3]; }, hit = cross(P, a, far([x, y])); if (!hit) return [x, y];
    if (push) { if (now - me.jam > 1500) { sound.tone(160, 0.16, 'square', 0.1, 0, 90); buzz(35); ui.say('隊友的線擋住了，請隊友先退開', 'bad', 1800); } me.jam = now; }
    const [p, q] = hit, dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1, k = ((x - s.x) * dx + (y - s.y) * dy) / (d * d), b = keep(F, s.x + dx * k, s.y + dy * k, ox); return cross(P, a, far(b)) ? a : b;
  }
  /** 我的線壓在上面、擋住隊友的路：提醒我退開 */
  function yielding(F, t, all, v, own, now) {
    const e = F.top; if (e == null || own.length !== 1 || own[0] !== e || now < t.t0) return; const q = all[1 - e], P = arm(F, v, e, all[e]), d = Math.min(...P.slice(1).map((b, i) => { const a = P[i], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((q.x - a[0]) * dx + (q.y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(q.x - a[0] - dx * u, q.y - a[1] - dy * u); })), mv = Math.hypot(q.x - (me.qx ?? 99), q.y - (me.qy ?? 99)) > 0.25;
    if (mv || d > 0.55 || Math.hypot(q.x - F.sock[1 - e][0], q.y - F.sock[1 - e][1]) < SOCK) { if (mv) { me.qx = q.x; me.qy = q.y; } me.qt = now; return; } if (now - me.qt > 900) { me.qt = now + 2600; ui.say('你的線擋住隊友了，先退開', 'bad', 2000); buzz(30); }
  }
  /** 重來：一條繩的樓層兩個人一起回起點；一人一色的樓層只有自己那一半 */
  function redo(t, w, es) {
    c.act({ k: 'cut', f: t.f, ep: t.ep, w }); if (me.F.k === 1) return; const now = c.now();
    for (const e of es) { const q = me.e[e], F = me.F; if (!q) continue; debris(me, e); me.off[e] = [q.x - F.spawn[e][0], q.y - F.spawn[e][1]]; me.e[e] = start(F.M, F.spawn[e]); me.cutAt[e] = now; me.k.hot[e] = 0; }
  }
  /** 勾到、鬆開釘子的聲音和震動；對的位置會越來越高音 */
  function feel(F, e, v, now) {
    const k = v.map((x) => x.i).join(), n = lit(F, e[0], e[1], v).filter(Boolean).length; if (me.key === undefined) { me.key = k; me.lit = n; return; } if (k !== me.key || n !== me.lit) { if (n > me.lit) { sound.tone(NOTE[Math.min(7, n)], 0.22, 'triangle', 0.2); buzz(18); } else if (k !== me.key) sound.tone(v.length > me.n ? 196 : 262, 0.1, 'sine', 0.16, 0, v.length > me.n ? 150 : 330); me.wob = now; }
    me.key = k; me.n = v.length; me.lit = n; const ex = Math.max(...me.ex.filter((_, k) => me.e[k])); if (ex > 0.35 && now - (me.creak || 0) > 420) { me.creak = now; sound.tone(90 + ex * 60, 0.14, 'sawtooth', 0.05); }
    if (me.k.hot?.some((q, k) => q && me.e[k]) && now - (me.siz || 0) > 200) { me.siz = now; sound.noise(0.12, 0.12); buzz(12); }
  }
  const at = (x, y, F, now) => [L.x + (x + sway(F, now)) * L.T, L.y + y * L.T]; // 招牌座標換成畫面座標，特效用
  function debris(o, e) { if (!o.v || !o.all) return; const now = c.now(), S = e === undefined ? shape(o.F, [o.all[0].x, o.all[0].y], [o.all[1].x, o.all[1].y], o.v) : { seg: arm(o.F, o.v, e, o.all[e]).slice(1).map((b, i, A) => ({ a: i ? A[i - 1] : o.F.mid, b })) }; for (const { a, b } of S.seg) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.9); for (let k = 0; k < n; k++) fx.spark(...at(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, o.F, now), { s: L.T * 0.8, n: 3, c: [e === undefined ? TC[o.ti % 10] : TWO[e].c, '#ffffff', '#ffb02e'] }); } sound.noise(0.18, 0.3); sound.tone(700, 0.18, 'square', 0.1, 0, 120); buzz(50); }

  // ---------- 畫 ----------
  const line = (P) => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
  const glow = (col, w, a = 1) => { g.strokeStyle = col; g.lineCap = g.lineJoin = 'round'; g.globalAlpha = 0.16 * a; g.lineWidth = w * 4.2; g.stroke(); g.globalAlpha = 0.4 * a; g.lineWidth = w * 2.2; g.stroke(); g.globalAlpha = a; g.lineWidth = w; g.stroke(); g.globalAlpha = 1; };
  const text = (s, x, y, px, col = '#fff', al = 'center', edge = '#140c30') => { g.font = `900 ${px}px ${FONT}`; g.textAlign = al; g.textBaseline = 'middle'; if (edge) { g.lineWidth = px * 0.26; g.lineJoin = 'round'; g.strokeStyle = edge; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); };
  const rr = (x, y, w, hh, r, q = g) => { q.beginPath(); q.roundRect ? q.roundRect(x, y, w, hh, r) : q.rect(x, y, w, hh); };
  const cl = (v) => Math.max(0, Math.min(1, v)), ease = (v) => { v = cl(v); return v * v * (3 - 2 * v); }, lerp = (a, b, k) => a + (b - a) * k;
  /** 圖樣的折線。part：null 全部，0 前半，1 後半（一人一色時從固定點分開） */
  const figure = (F, part = null) => { const P = [F.sock[0], ...F.path.map((i) => F.M.P[i]), F.sock[1]], k = splits(F).k; if (part === null) return P; if (F.k > 1) return part ? P.slice(k + 1) : P.slice(0, k + 2); const mid = [(P[k][0] + P[k + 1][0]) / 2, (P[k][1] + P[k + 1][1]) / 2]; return part === 0 ? [...P.slice(0, k + 1), mid] : [mid, ...P.slice(k + 1)]; };
  /** 折線從頭算起 k（0 到 1）的那一段 */
  const upto = (P, k) => { const D = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1])); let r = D.reduce((a, b) => a + b, 0) * k; const O = [P[0]]; for (let i = 0; i < D.length && r > 0; i++) { const u = Math.min(1, r / (D[i] || 1)); O.push([lerp(P[i][0], P[i + 1][0], u), lerp(P[i][1], P[i + 1][1], u)]); r -= D[i]; } return O; };

  // ---------- 背景：大樓外牆和夜景。畫在底下那張畫布，鏡頭沒動就不重畫 ----------
  const roofAt = () => c.g.fl.findIndex((f) => f.m === 'roof'), home = (f) => ({ s: L.T, cx: L.x + (L.T * W) / 2, cy: L.y + (L.T * H) / 2, at: Math.min(f, roofAt()) }), far = (f) => ({ s: L.T * 0.23, cx: L.w * 0.5, cy: L.h * 0.5, at: f });
  const whole = () => { const n = roofAt(); return { s: (L.h * 0.85) / ((n + 1.6) * A.FH), cx: L.x + (L.T * W) / 2, cy: L.h * 0.55, at: n / 2 - 0.05 }; }, party = (cx, w) => { const s = Math.min((L.h * 0.6) / A.FH, w / (W + 1.6)); return { s, cx, cy: L.h * 0.76 - 4.7 * s, at: roofAt() }; };
  const between = (p, q, k) => { k = ease(k); return { s: Math.exp(lerp(Math.log(p.s), Math.log(q.s), k)), cx: lerp(p.cx, q.cx, k), cy: lerp(p.cy, q.cy, k), at: lerp(p.at, q.at, k) }; };
  const skyAt = (k) => A.sky(L.w * Math.min(L.d, 1.5), L.h * 1.28 * Math.min(L.d, 1.5), k);
  /** cam：鏡頭；o.win(i) 第 i 層窗戶亮多少；o.neon(i) 招牌亮多少；o.town 城裡的燈；o.dark 壓暗，讓前面的招牌跳出來；o.wall [樓層, 顏色] 停在招牌前時連牆一起畫；o.live 正在前面畫的樓層；o.still 停著，用清楚的畫法 */
  function backdrop(cam, o = {}) {
    const G = c.g, n = roofAt(), town = Math.round((o.town ?? 0) * 20) / 20, fl = []; if (cam) for (let i = 0; i < n; i++) { const y = cam.cy + (cam.at - i) * A.FH * cam.s; if (y > -A.FH * cam.s && y < L.h + A.FH * cam.s) fl.push([i, y, o.win?.(i) ?? 0.3, o.neon?.(i) ?? 0]); }
    const key = [town, o.dark || 0, cam && [cam.s.toFixed(2), Math.round(cam.cx), Math.round(cam.cy), cam.at.toFixed(3)], fl.map((q) => [q[2].toFixed(2), q[3].toFixed(2)]), o.wall && [o.wall[0].key, o.wall[0].sock[0][0], o.wall[1]]].join('|'); const D = o.soft ? Math.min(L.d, 1.2) : L.d, bw = Math.round(L.w * D); if (key === seen && bg.width === bw) return; seen = key; if (bg.width !== bw) { bg.width = bw; bg.height = Math.round(L.h * D); } // 鏡頭在動的時候解析度低一點，看不出來，舊手機才跟得上
    b.setTransform(D, 0, 0, D, 0, 0); const at = cam ? cam.at / n : 0.9, wide = cam && cam.s * A.FW > L.w * 2 - Math.abs(cam.cx * 2 - L.w) * 2 && cam.at < n - 0.55; if (!wide) { const y = -L.h * (0.28 - 0.17 * at); b.drawImage(skyAt(0.25), 0, y, L.w, L.h * 1.28); if (town > 0) { b.globalAlpha = town; b.drawImage(skyAt(1), 0, y, L.w, L.h * 1.28); b.globalAlpha = 1; } }
    if (cam) {
      const { s, cx } = cam, px = far(0).s * L.d, Y = (i) => cam.cy + (cam.at - i) * A.FH * s; if (Y(0) + 5.5 * s < L.h) { b.save(); b.translate(cx, Y(0)); b.scale(s, s); A.street(b); b.restore(); }
      for (const [i, y, win, neon] of fl) {
        if (o.still) { b.save(); b.translate(cx, y); b.scale(s, s); A.facade(b, i, 'wall'); if (win > 0) { b.globalAlpha = win; A.facade(b, i, 'win'); } b.restore(); }
        else { const w = A.FW * s, hh = A.FH * s, x = cx - w / 2, yy = y - hh / 2; b.drawImage(A.tile(i, 'wall', px), x, yy, w, hh + 0.6); if (win > 0) { b.globalAlpha = win; b.drawImage(A.tile(i, 'win', px), x, yy, w, hh); b.globalAlpha = 1; } }
        if (!o.live?.includes(i)) { const F = build(G.fl[i]), P = figure(F), q = A.PAD, X = cx - (W / 2 + q) * s, z = y - (H / 2 + q) * s, sw = (W + q * 2) * s, sh = (H + q * 2) * s; b.drawImage(A.shopTile(F, P, 0, px), X, z, sw, sh); if (neon > 0) { b.globalAlpha = neon; b.drawImage(A.shopTile(F, P, 1, px), X, z, sw, sh); b.globalAlpha = 1; } }
      }
      const ry = Y(n); if (ry + 6.5 * s > 0 && ry - 7 * s < L.h) { b.save(); b.translate(cx, ry); b.scale(s, s); A.rooftop(b); b.restore(); if (o.big) { const q = A.PAD, D = digits(), F = build(G.fl[n]); b.drawImage(A.bigSign(F, D, o.big, Math.max(s, px / L.d) * L.d), cx - (W / 2 + q) * s, ry - (H / 2 + q) * s, (W + q * 2) * s, (H + q * 2) * s); } }
    }
    if (o.dark) { b.globalAlpha = o.dark; b.fillStyle = '#0a0622'; b.fillRect(0, 0, L.w, L.h); b.globalAlpha = 1; }
    if (o.wall) b.drawImage(A.wall(...o.wall, L.T * L.d), L.x - A.PAD * L.T, L.y - A.PAD * L.T, (W + A.PAD * 2) * L.T, (H + A.PAD * 2) * L.T); // 鏡頭停著的時候，招牌的牆也畫在底下，不用每格重貼
  }
  const digits = () => c.g.fl.slice(roofAt()).map((f) => ({ k: f.s, p: ((P) => (f.s === 'd0' ? [...P, P[0]] : P))(figure(build(f))) }));

  /** 一面招牌。o：{ mini 小畫面, past 剛點亮的那面, px 點陣大小 } */
  function sign(i, X, Y, T, now, o = {}) {
    const G = c.g, t = G.T[i], snap = o.past, F = snap ? snap.F : build(G.fl[floorOf(t)]), f = snap ? snap.f : G.fl[floorOf(t)], col = TC[i % 10], e = snap ? snap.e : ends(i, now), v = snap ? snap.v : pull(F, e[0], e[1]), mine = !o.mini && me?.ti === i, ox = snap ? 0 : sway(F, now), px = o.px || T * L.d;
    g.save(); g.translate(X, Y); g.scale(T, T); if (o.mini) { rr(0, 0, W, H, 0.5); g.fillStyle = f.m === 'roof' ? '#2b1859' : '#241a4d'; g.fill(); } else if (!o.bare) g.drawImage(A.wall(F, col, px), -A.PAD, -A.PAD, W + A.PAD * 2, H + A.PAD * 2); g.save(); rr(0, 0, W, H, 0.5); g.clip(); g.translate(ox, 0);
    const L1 = snap ? null : lit(F, e[0], e[1], v), P = figure(F), near = (q, s) => Math.hypot(q.x - s[0], q.y - s[1]) < SOCK, age = snap ? now - snap.at : 0, run = cl(age / 380);
    const duo = F.k > 1, hue = (k) => (duo ? TWO[k].c : F.c), side = (k) => (k <= F.q ? 0 : 1), dark = has(F, 'dark') && !snap && !o.mini;
    if ((f.m === 'guide' || (f.m === 'roof' && F.l < 3)) && !snap) { g.setLineDash([0.34, 0.3]); for (const k of duo ? [0, 1] : [null]) { line(figure(F, k)); g.strokeStyle = duo ? TWO[k].c + 'a8' : '#ffffff80'; g.lineWidth = 0.13; g.stroke(); } g.setLineDash([]); }
    const peg = ([x, y], k) => { const hot = F.hot.includes(k), at = v.findIndex((q) => q.i === k), hit = at >= 0, h = !duo || !hit ? 0 : at > v.findIndex((q) => q.i === F.A) ? 1 : 0; if (o.mini) { g.fillStyle = hot ? '#ff4326' : hit ? '#fff3c4' : '#c9b37a'; g.beginPath(); g.arc(x, y, PEG * 1.3, 0, 7); g.fill(); return; } if (hot) halo(g, x, y, 0.95 + 0.12 * Math.sin(now / 130 + k), '#ff4326', 0.75); A.peg(g, hot ? 'hot' : hit ? 'on' : 'off', x, y, px, hue(h)); if (hot && hit && mine && me.k.hot?.[h] && me.e[h]) { g.strokeStyle = '#fff'; g.lineWidth = 0.13; g.beginPath(); g.arc(x, y, PEG * 2.1, -1.57, -1.57 + 6.28 * Math.min(1, (now - me.k.hot[h]) / burnMs(F, t))); g.stroke(); } };
    if (dark) { F.pegs.forEach((q, k) => { if (!F.hot.includes(k) && !v.some((z) => z.i === k)) peg(q, k); }); A.night(g, e.map((q) => [q.x + ox, q.y]), F.V.lamp, ox, mine ? 0.96 : 0.72); }
    if (snap) { // 電流從兩個插座跑到中間，整面亮起來
      const R = [...P].reverse(), a = run < 1 || Math.sin(age / 24) > -0.5 || age > 620 ? 1 : 0.45; for (const Q of run < 1 ? [upto(P, run / 2), upto(R, run / 2)] : [P]) { line(Q); A.tube(g, 0.21, F.c, a); if (run < 1) halo(g, ...Q.at(-1), 1.5, '#ffffff', 0.9); } if (run === 1) halo(g, W / 2, H / 2, 9.5, F.c, 0.3 + 0.55 * Math.exp(-(age - 380) / 190));
    } else L1.forEach((ok, k) => { if (ok) { line([P[k], P[k + 1]]); glow(hue(side(k)), 0.13, 0.55); } });
    const ready = (k) => !snap && (duo ? L1.every((ok, z) => ok || side(z) !== k || z === (k ? L1.length - 1 : 0)) && half(F, v, k).length === (k ? F.path.length - 1 - F.q : F.q) : L1.slice(1, -1).every(Boolean) && v.length === F.path.length);
    F.sock.forEach((q, k) => { const on = duo ? near(e[k], q) : e.some((z) => near(z, q)); if (o.mini) { g.strokeStyle = on ? '#7dff9b' : hue(k); g.lineWidth = 0.22; g.beginPath(); g.arc(...q, 0.55, 0, 7); g.stroke(); } else A.socket(g, ...q, px, duo ? TWO[k].c : on ? '#7dff9b' : F.c, on, ready(k) && !on ? 1 + Math.sin(now / 110) * 0.14 : 1); });
    F.pegs.forEach((q, k) => { if (!dark || F.hot.includes(k) || v.some((z) => z.i === k)) peg(q, k); }); if (duo && !o.mini && !snap) A.clamp(g, ...F.mid, px, TWO[0].c, TWO[1].c);
    const cutK = (k) => mine && !snap && now - me.cutAt[k] < 330, exs = snap || o.mini ? [0, 0] : mine ? me.ex : tight(F, e[0], e[1], v), wob = mine && !snap ? me.wob : 0, burnt = (k) => mine && !snap && me.k.hot?.[k] && me.e[k];
    if (!duo) { if (!cutK(0)) cable(F, [e[0].x, e[0].y], [e[1].x, e[1].y], v, col, now, { ex: exs[0], wob, hot: burnt(0) || burnt(1) }, o.mini, px); } else for (const k of F.top === 0 ? [1, 0] : [0, 1]) if (!cutK(k)) cable(F, k ? F.mid : [e[0].x, e[0].y], k ? [e[1].x, e[1].y] : F.mid, half(F, v, k), TWO[k].c, now, { ex: exs[k], wob, hot: burnt(k), over: F.top === k }, o.mini, px);
    if (!o.mini) { g.restore(); g.save(); g.translate(ox, 0); } // 史萊姆可以探出招牌外
    [0, 1].map((k) => [k, e[k]]).sort((a, b) => a[1].y - b[1].y).forEach(([k, s]) => {
      const pid = t.o[k], p = c.pl(pid), my = mine && pid === c.you, off = mine && !snap ? me.off[k] : [0, 0], x = s.x + off[0], y = s.y + off[1], z = 1.36, on = duo ? near(s, F.sock[k]) : F.sock.some((z) => near(s, z)), key = i + '/' + k, ex = exs[k], tint = duo ? TWO[k].c : col, cutA = cutK(k), q = vis.get(key) || { x, y, mv: 0, f: 1, vx: 0, vy: 0, dr: 0, pk: 0, st: {} };
      if (o.mini) { g.save(); g.translate(x, y + 0.48); g.scale(q.f < 0 ? -1 : 1, 1); draw(g, slimeImg(p, on ? 'joy' : 'happy'), -z / 2, -z * 1.06, z, z * 1.12); g.restore(); return; }
      const sp = Math.hypot(x - q.x, y - q.y); q.mv += ((sp > 0.012 ? 1 : 0) - q.mv) * 0.25; if (Math.abs(x - q.x) > 0.02) q.f = Math.sign(x - q.x); q.vx += ((x - q.x) / fdt - q.vx) * 0.3; q.vy += ((y - q.y) / fdt - q.vy) * 0.3; q.x = x; q.y = y; vis.set(key, q);
      const nx = v.length ? F.M.P[(k ? v.at(-1) : v[0]).i] : [e[1 - k].x, e[1 - k].y], dx = nx[0] - x, dy = nx[1] - y, dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, dir = Math.abs(dx) > 0.35 ? Math.sign(dx) : q.dir || q.f; q.dir = dir;
      // 繩子太緊：往回扯的時候整個人被拖著滑，撐住的時候往後仰，突然鬆手會踉蹌一下
      const along = q.vx * ux + q.vy * uy, want = !snap && ex > 0.12 && along > 0.7 ? Math.min(1, 0.45 + ex) : 0; q.dr += (want - q.dr) * (want > q.dr ? 0.3 : 0.12); q.pk = Math.max(ex, q.pk * 0.965); if (q.pk > 0.4 && ex < 0.08) { q.wob = now; q.pk = 0; } const brace = Math.max(0, ex - q.dr), w = q.wob ? (now - q.wob) / 1000 : 9, wob = w < 0.9 ? Math.sin(w * 17) * Math.exp(-w * 4.2) : 0, rot = snap ? 0 : (Math.abs(ux) > 0.15 ? ux : 0.15 * dir) * (q.dr * 0.72 - brace * 0.24) + wob * 0.42;
      const face = snap ? 'joy' : q.dr > 0.35 || wob > 0.25 || wob < -0.25 ? 'panic' : ex > 0.4 ? 'worry' : on ? 'joy' : 'happy', hot = burnt(k) ? '#ffb02e' : ex > 0.3 ? '#ff6b5c' : tint, C = Math.cos(rot), S = Math.sin(rot), ay = dy - 0.48, hop = q.dr > 0.35 ? Math.abs(Math.sin(now / 55)) * 0.07 : 0;
      if (mine && !snap && now > (q.fx || 0)) { q.fx = now + 90; if (q.dr > 0.35 || (ex > 0.55 && q.mv > 0.4)) fx.dust(...at(x + ux * 0.3, y + 0.46, F, now), { s: T * 0.75, n: 2, c: '#a79bd8', dir: Math.atan2(-0.6, -ux), wide: 0.9 }); if (ex > 0.35 && Math.random() < 0.45) fx.drip(...at(x - ux * 0.35, y - 1, F, now), { s: T * 0.75, n: 1, dir: -1.57 - ux * 0.8 }); }
      shadow(g, x, y + 0.44, 0.5, 0.17); if (my || (duo && !snap)) { g.strokeStyle = duo ? tint : '#fff'; g.lineWidth = my ? 0.11 : 0.06; g.beginPath(); g.ellipse(x, y + 0.42, 0.62, 0.23, 0, 0, 7); g.stroke(); }
      person(g, p, { x, y: y + 0.48 - hop, s: z * 1.16, t: performance.now() * (q.dr > 0.35 ? 1.7 : 1) + k * 170, act: snap ? WIN : 'pull', dir: snap ? 'd' : dir < 0 ? 'l' : 'r', at: [dx * C + ay * S, ay * C - dx * S], k: Math.max(ex, 0.12), walk: q.mv > 0.5 && q.dr < 0.35, st: q.st, face, rot, bare: 1, mid: snap || cutA ? null : (a, b) => { const far = Math.min(dl * 0.5, 1); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(x + ux * far, y + uy * far); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#140c30'; g.lineWidth = 0.21; g.stroke(); g.strokeStyle = hot; g.lineWidth = 0.13; g.stroke(); g.strokeStyle = '#ffffffb0'; g.lineWidth = 0.04; g.stroke(); } });
      if (!snap) { const solo = t.o[0] === t.o[1]; if (solo && my) text('左右'[k], x, y - 1.4, 0.46, duo ? tint : k ? '#ffe14d' : '#7fe3ff'); else if (my && now - me.jam < 500) text('過不去！', x, y - 1.45, 0.5, '#ff8a7a'); else if (!my) text(p.name, x, y - 1.4, 0.42, duo ? tint : '#fff'); }
    });
    g.restore(); g.restore(); if (o.mini) { rr(X, Y, T * W, T * H, 6); g.strokeStyle = col; g.lineWidth = 2; g.stroke(); }
  }
  /** 繩子：包著橡膠皮的電線加燈泡，拉太緊會變紅、會抖 */
  function cable(F, a0, b0, v, col, now, m, mini, px) {
    const S = shape(F, a0, b0, v), ex = m.ex || 0, wob = m.wob ? Math.exp(-(now - m.wob) / 170) : 0, jit = ex * 0.06; let run = 0; const dots = [];
    const trace = (q) => { run = 0; S.seg.forEach((s, k) => { const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], d = Math.hypot(dx, dy) || 1e-6, a = (Math.sin(now / 17 + k) * wob * Math.min(0.32, d * 0.07) + Math.sin(now / 13 + k * 2) * jit) * 2, mx = (s.a[0] + s.b[0]) / 2 - (dy / d) * a, my = (s.a[1] + s.b[1]) / 2 + (dx / d) * a; if (!k) q.moveTo(...s.a); else q.lineTo(...s.a); q.quadraticCurveTo(mx, my, ...s.b); for (let z = 0.5 - (run % 0.62); z < d; z += 0.62) if (z > 0) { const u = z / d, w = 1 - u; dots.push([w * w * s.a[0] + 2 * w * u * mx + u * u * s.b[0], w * w * s.a[1] + 2 * w * u * my + u * u * s.b[1]]); } run += d; const r = S.arc[k]; if (r) q.arc(r.c[0], r.c[1], r.r, r.a0, r.a1, r.s < 0); }); };
    const hot = m.hot ? (Math.sin(now / 40) > 0 ? '#ff4326' : '#ffb02e') : ex > 0.3 ? '#ff6b5c' : col; g.lineJoin = g.lineCap = 'round'; const P = new Path2D(); trace(P); if (mini) { g.strokeStyle = hot; g.lineWidth = 0.3; g.stroke(P); return; } if (m.over) { g.strokeStyle = '#0a0620'; g.lineWidth = 0.42; g.stroke(P); }
    g.save(); g.translate(0.09, 0.2); g.strokeStyle = '#00000059'; g.lineWidth = 0.2; g.stroke(P); g.restore(); g.strokeStyle = hot; g.globalAlpha = 0.2; g.lineWidth = 0.52; g.stroke(P); g.globalAlpha = 1; g.strokeStyle = '#140c30'; g.lineWidth = 0.21; g.stroke(P); g.strokeStyle = hot; g.lineWidth = 0.13; g.stroke(P); g.strokeStyle = '#ffffff99'; g.lineWidth = 0.035; g.stroke(P);
    const f = Math.floor(now / 260); dots.forEach(([x, y], k) => A.bulb(g, x, y, px, hot, (k + f) % 3 === 1));
  }

  /** 左上的圖樣卡：掛在牆上的藍圖 */
  function card(t, now, x = L.l, y = 8, w = L.lw) {
    const f = c.g.fl[floorOf(t)], F = build(f), T = w / W, hh = T * H; g.save(); g.translate(x, y);
    g.drawImage(baked(`rpcard${F.key}`, w + 12, hh + 34, (q) => { q.translate(6, 6); rr(1.5, 3, w, hh + 22, 12, q); q.fillStyle = '#05021a80'; q.fill(); rr(0, 0, w, hh + 22, 12, q); q.fillStyle = '#0d0824'; q.fill(); q.save(); q.clip(); const l = q.createLinearGradient(0, 0, 0, hh); l.addColorStop(0, '#1b1450'); l.addColorStop(1, '#0f0a30'); q.fillStyle = l; q.fillRect(0, 0, w, hh); q.strokeStyle = '#8fa0ff1c'; q.lineWidth = 1; q.beginPath(); for (let k = T; k < w; k += T) { q.moveTo(k, 0); q.lineTo(k, hh); } for (let k = T; k < hh; k += T) { q.moveTo(0, k); q.lineTo(w, k); } q.stroke(); q.fillStyle = F.c + '2b'; q.fillRect(0, hh, w, 22); q.restore(); rr(0, 0, w, hh + 22, 12, q); q.strokeStyle = F.c + '40'; q.lineWidth = 6; q.stroke(); q.strokeStyle = F.c; q.lineWidth = 2.2; q.stroke(); for (const k of [0.16, 0.84]) { q.fillStyle = '#0a0622'; q.beginPath(); q.arc(w * k, 1, 4.4, 0, 7); q.fill(); q.fillStyle = '#cfc6f5'; q.beginPath(); q.arc(w * k, 1, 3, 0, 7); q.fill(); } }), -6, -6, w + 12, hh + 34);
    const mk = F.k > 1 && t.o[0] !== t.o[1] ? t.o.indexOf(c.you) : -1; // 一人一色：店名的位置改寫自己是哪個顏色
    if (mk >= 0) { g.fillStyle = TWO[mk].c; g.beginPath(); g.roundRect ? g.roundRect(1.5, hh, w - 3, 20.5, [0, 0, 10, 10]) : g.rect(1.5, hh, w - 3, 20.5); g.fill(); text(`你繞${TWO[mk].n}${F.top !== null && (F.l === 1 || f.new) ? (F.top === mk ? '，後繞' : '，先繞') : ''}`, w / 2, hh + 11, 15, '#1c1430', 'center', null); } else text(`${F.shop.n}　${F.shop.t}`, w / 2, hh + 11, 13.5, F.c, 'center', null);
    g.save(); rr(0, 0, w, hh, 12); g.clip(); g.scale(T, T);
    const turn = spinAt(F, now - t.t0); if (has(F, 'spin')) { g.translate(W / 2, H / 2); g.rotate(turn); g.scale(0.72, 0.72); g.translate(-W / 2, -H / 2); g.strokeStyle = '#ffffff30'; g.lineWidth = 0.16; rr(0.1, 0.1, W - 0.2, H - 0.2, 0.9); g.stroke(); } if (has(F, 'mirror')) { g.translate(W, 0); g.scale(-1, 1); }
    const on = !has(F, 'blink') || blinkOn(F, now - t.t0), duo = F.k > 1, solo = t.o[0] === t.o[1], mate = t.o.find((p) => p !== c.you), withBot = !solo && c.s.players.find((p) => p.id === mate)?.bot, my = t.o.indexOf(c.you);
    for (const [i, [px, py]] of F.pegs.entries()) { g.fillStyle = F.hot.includes(i) ? '#ff4326' : '#9a8cc8'; g.beginPath(); g.arc(px, py, 0.36, 0, 7); g.fill(); }
    const mine = (k) => my < 0 || solo || my === k;
    if (on && duo) for (const k of F.top === 0 ? [1, 0] : [0, 1]) { line(figure(F, k)); if (F.top === k) { g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#0d0824'; g.lineWidth = 1.5; g.stroke(); } if (mine(k)) A.tube(g, 0.42, TWO[k].c); else { g.lineCap = g.lineJoin = 'round'; g.strokeStyle = TWO[k].c; g.globalAlpha = 0.8; g.lineWidth = 0.3; g.stroke(); g.globalAlpha = 1; } }
    else if (on) { if (withBot && my >= 0) { const fl = splits(F).flip, a = my ^ fl; line(figure(F, 1 - a)); glow('#8d86bb', 0.36, 0.7); line(figure(F, a)); A.tube(g, 0.42, F.c); } else { line(figure(F)); A.tube(g, 0.4, F.c); } } else { g.fillStyle = '#ffffff18'; for (let n = 0; n < 22; n++) g.fillRect(((n * 53 + (now >> 6) * 17) % 140) / 10, ((n * 37 + (now >> 6) * 11) % 90) / 10, 1.6, 0.18); }
    if (duo && on) { g.fillStyle = '#fff'; g.strokeStyle = '#0d0824'; g.lineWidth = 0.2; g.beginPath(); g.rect(F.mid[0] - 0.42, F.mid[1] - 0.42, 0.84, 0.84); g.fill(); g.stroke(); }
    F.sock.forEach(([px, py], k) => { g.fillStyle = '#0d0824'; g.strokeStyle = duo ? TWO[k].c : '#fff'; g.lineWidth = 0.24; g.beginPath(); g.arc(px, py, 0.55, 0, 7); g.fill(); g.stroke(); });
    g.restore(); g.restore();
  }

  /** 樓層示意：右邊的小大樓，看兩隊各爬到哪 */
  function building(cx, base, w, hh, now, max = 30) {
    const G = c.g, n = G.fl.length, roof = roofAt(), rows = roof + 1, fh = hh / (rows + 0.6), y = (i) => base - fh * (Math.min(i, roof) + 1), best = Math.max(...G.T.map((t) => t.f)), key = `rptow${G.fl.map((f) => f.s).join('')}${best}`;
    g.drawImage(baked(key, w + 12, hh + 14, (q) => { q.translate(6 + w / 2 - cx, 12 - (base - hh)); q.fillStyle = '#120b30'; rr(cx - w / 2, y(roof), w, base - y(roof) + 2, 5, q); q.fill(); q.strokeStyle = '#6a5fb4'; q.lineWidth = 1.6; q.stroke(); q.strokeStyle = '#6a5fb4'; q.beginPath(); q.moveTo(cx + w * 0.3, y(roof)); q.lineTo(cx + w * 0.3, y(roof) - 9); q.stroke(); q.fillStyle = '#ff4f5e'; q.beginPath(); q.arc(cx + w * 0.3, y(roof) - 9, 1.8, 0, 7); q.fill();
      for (let i = 0; i < rows; i++) { const top = y(i), on = best > i, col = SHOP[G.fl[i].s].c, l = q.createLinearGradient(0, top, 0, top + fh); l.addColorStop(0, on ? col + '70' : '#ffffff12'); l.addColorStop(1, on ? col + '28' : '#ffffff05'); q.fillStyle = l; q.fillRect(cx - w / 2 + 2, top + 1.5, w - 4, fh - 2.5); if (i < roof && w > 24) for (const k of [-1, 1]) { q.fillStyle = on ? '#ffe2a0' : '#0a0622'; q.fillRect(cx + k * w * 0.36 - w * 0.06, top + fh * 0.28, w * 0.12, fh * 0.45); } if (i < roof) { q.font = `900 ${Math.min(13, fh * 0.62)}px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = on ? col : '#a59ed0'; q.fillText(G.fl[i].no.replace(' 樓', ''), cx, top + fh / 2); } } }), cx - w / 2 - 6, base - hh - 12, w + 12, hh + 14);
    const dg = G.fl.slice(roof).map((f) => f.s[1]); dg.forEach((s, k) => { const on = best > roof + k; g.globalAlpha = on ? 1 : 0.4; text(s, cx + (k - 1.5) * w * 0.2, y(roof) + fh * 0.5, Math.min(fh * 0.95, w * 0.3), on ? '#ff5cf0' : '#a59ed0', 'center', on ? '#5a0f55' : null); g.globalAlpha = 1; });
    const at = {}; order(G.T).forEach((ti) => { const t = G.T[ti], r = Math.min(t.f, roof), z = Math.min(fh * 1.15, max), k = (at[r] = (at[r] || 0) + 1) - 1, right = k % 2 === 0, x = cx + (right ? 1 : -1) * (w / 2 + 6 + Math.floor(k / 2) * z * 1.7); g.fillStyle = TC[ti % 10]; rr(right ? x : x - z * 1.65, y(r) + (fh - z) / 2, z * 1.65, z, z / 3); g.fill(); t.m.slice(0, 2).forEach((p, j) => draw(g, slimeImg(c.pl(p), t.fin ? 'joy' : 'happy'), (right ? x : x - z * 1.65) + 1 + j * z * 0.76, y(r) + (fh - z) / 2 - 2, z * 0.86, z * 0.96)); });
  }

  /** 頂樓派對：贏的在招牌前慶祝，另一隊在旁邊 */
  function cheer(cam, a, z = null) {
    const y = L.h * 0.9, s = L.h * 0.29, T = performance.now(), put = (p, x, act, face, k, yy = y, ss = s) => { shadow(g, x, yy, ss * 0.3, ss * 0.09); person(g, c.pl(p), { x, y: yy, s: ss, t: T + k * 230, act, face, dir: 'd', bare: 1, st: (vis.get('c' + p) || vis.set('c' + p, {}).get('c' + p)) }); };
    if (z) z.m.slice(0, 2).forEach((p, k) => put(p, cam.cx + (k ? 1 : -1) * Math.min(L.h * 0.42, cam.cx - s * 0.36), ACT.lose ? 'lose' : 'idle', 'worry', k + 2, y - 4, s * 0.8)); a.m.slice(0, 2).forEach((p, k) => put(p, cam.cx + (k ? 1 : -1) * L.h * 0.17, WIN, 'joy', k));
  }

  function paint(now, dt) {
    const G = c.g, i = focus(), t = G.T[i], n = roofAt(); fdt = Math.max(0.004, dt); g.setTransform(L.d, 0, 0, L.d, 0, 0); g.clearRect(0, 0, L.w, L.h);
    if (G.phase === 'end') { const o = order(G.T), cam = party(L.w * 0.25, L.w * 0.44), w = G.T[o[0]], won = !!w.fin; backdrop(cam, { town: won ? 1 : 0.3, win: () => (won ? 1 : 0.3), big: won && TC[o[0] % 10] }); fire(dt, won ? 2.6 : 0); cheer(cam, w, G.T[o[1]]); return; } if (G.phase !== 'play' || !t) return;
    if (c.tv || myT() < 0) { ui.lift(t, now, 1, 0, 0); return grid(now, dt); }
    const lamp = (k) => (k < t.f ? 1 : 0), town = t.f > n ? 0.25 + ((t.f - n) / (G.fl.length - n)) * 0.75 : 0.25; if (t.fin && !finAt) { finAt = now; if (me?.F && me.all) past = { F: me.F, f: G.fl[G.fl.length - 1], e: me.all.map((q) => ({ ...q })), v: me.v || [], at: now }; } if (!t.fin) finAt = 0;
    // 換樓層：看亮起來的招牌，鏡頭拉遠看整棟樓亮，再推進到下一層
    const gap = t.f > 0 && G.fl[t.f - 1]?.m === 'roof' ? HOP : RIDE, go = t.t0 - now, first = t.f === 0, p = !first && go > 0 ? 1 - go / gap : 1, fresh = past && !first && past.f === G.fl[t.f - 1] && now - past.at < 4200, put = (cam, f, o) => { const T = cam.s, x = cam.cx - (W / 2) * T, y = cam.cy + (cam.at - Math.min(f, n)) * A.FH * T - (H / 2) * T; if (y < L.h && y + H * T > 0) sign(i, x, y, T, now, { px: L.T * L.d, ...o }); };
    let lit1 = false, moving = false, from = 1; const col = TC[i % 10], F0 = build(G.fl[floorOf(t)]);
    if (t.fin) { // 登頂：招牌亮、拉遠看整棟樓一路亮到街上，再回到頂樓慶祝
      const a = now - finAt, H0 = home(n), Z = party(L.x + (L.T * W) / 2, L.T * W), wave = (k) => cl((a - 900 - (n - k) * 90) / 160), pulse = (k) => 0.72 + 0.28 * Math.sin(a / 260 - k * 0.8), cam = a < 700 || !past ? (past ? H0 : Z) : a < 1300 ? between(H0, whole(), (a - 700) / 600) : a < 3300 ? whole() : between(whole(), Z, (a - 3300) / 800), big = a > 900 || !past, rest = a > 4200; lit1 = a < 700; moving = a < 4100;
      backdrop(cam, { town: 1, big: big && TC[i % 10], win: (k) => (rest ? 1 : wave(k) * pulse(k)), neon: () => 1, soft: moving && !lit1, still: a < 700, wall: a < 700 && past && [past.F, col] }); if (a > 900) fire(dt, 2.4); if (!big) put(cam, n, { past, bare: a < 700 }); if (a > 3850 || !past) { g.globalAlpha = past ? cl((a - 3850) / 300) : 1; cheer(cam, t); g.globalAlpha = 1; }
    } else if (gap === HOP && p < 1) { from = 0.45; lit1 = fresh && p < 0.45; const cam = home(t.f); backdrop(cam, { town, win: () => 1, still: 1, wall: [lit1 ? past.F : F0, col] }); fire(dt, 0); if (lit1) put(cam, t.f - 1, { past, bare: 1 }); else put(cam, t.f, { bare: 1 }); }
    else if (p < 1 && fresh && !calm) { from = 0.5; lit1 = p < 0.29; moving = p >= 0.29 && p < 0.64;
      const q = t.f - 1, m1 = far(q + 0.15), m2 = far(q + 0.6), cam = p < 0.29 ? home(q) : p < 0.4 ? between(home(q), m1, (p - 0.29) / 0.11) : p < 0.52 ? between(m1, m2, (p - 0.4) / 0.12) : between(m2, home(t.f), (p - 0.52) / 0.12), w = (p - 0.3) * gap, back = ease((p - 0.54) / 0.1), z = cl((p - 0.29) / 0.05) * (1 - back);
      backdrop(cam, { town: Math.max(town, z), dark: 0.42 * (1 - z), win: (k) => Math.max(0.3, cl((w - Math.abs(k - q) * 85) / 130) * (1 - back)), neon: lamp, live: p > 0.4 ? [q, t.f] : [q], still: !moving, soft: moving, wall: !moving && [lit1 ? past.F : F0, col] }); if (lit1 && p > 0.17) { A.wall(build(G.fl[t.f]), TC[i % 10], L.T * L.d); ready(); } if (z > 0) fire(dt, 0);
      if (moving || lit1) put(cam, q, { past, bare: lit1 }); if (p > 0.4) put(cam, t.f, { bare: !moving });
    } else { const cam = home(t.f); lit1 = p < 1 && fresh && p < 0.4; backdrop(cam, { wall: [lit1 ? past.F : F0, col], town, dark: t.f < n ? 0.42 : 0, win: (k) => (t.f < n ? 0.3 : 1), neon: lamp, live: [t.f], still: 1 }); if (t.f >= n) fire(dt, 0); from = lit1 ? 0.4 : 0; put(cam, lit1 ? t.f - 1 : t.f, lit1 ? { past, bare: 1 } : { bare: 1 }); }
    if (!t.fin && p >= from) card(t, now); fx.draw(g, dt); ui.lift(t, now, p, from, lit1, moving);
    const oth = order(G.T).filter((k) => k !== i), hh = (L.rw * H) / W, top = 56 + oth.length * (hh + 21); if (L.h - top > 90) building(L.w - L.r - L.rw / 2, L.h - 8, L.rw * 0.3, L.h - top - 16, now, (L.rw * 0.35 - 7) / 1.65); oth.forEach((k, j) => { const y = 56 + j * (hh + 21), x = L.w - L.r - L.rw, q = G.T[k]; sign(k, x, y, L.rw / W, now, { mini: 1 }); if (q.fin || now < q.t0) { rr(x, y, L.rw, hh, 6); g.fillStyle = '#0d0824c0'; g.fill(); text(q.fin ? '到頂樓了' : '上樓中', x + L.rw / 2, y + hh / 2, 15); } text(`${q.fin ? '頂樓' : G.fl[floorOf(q)].no} ${q.m.map((z) => [...c.pl(z).name].slice(0, 2).join('')).join('＋')}`, x + L.rw / 2, y + hh + 10, 11.5, TC[k % 10], 'center', '#140c30'); });
  }
  /** 大螢幕和還沒上場的人：兩隊並排 */
  function grid(now, dt) {
    const cw = (c.tv ? L.w : L.w - 58) / 2, T = Math.min((cw - 16) / W, (L.h - 44) / H), y = 34, rest = L.h - y - T * H - 16, tall = rest > 170; backdrop(null, { town: Math.min(1, Math.max(...c.g.T.map((t) => t.f)) / c.g.fl.length), dark: 0.3 }); fire(dt, 0);
    c.g.T.forEach((t, i) => { const f = c.g.fl[floorOf(t)], x = i * cw + (cw - T * W) / 2, w = Math.min(cw * (tall ? 0.6 : 0.5), ((rest - 24) * W) / H); sign(i, x, y, T, now); text(`${t.fin ? '到頂樓了' : f.m === 'roof' ? f.no : `${f.no}　${c.tv ? title(f).replace('左上角', '下面') : title(f)}`}　${names(t)}`, x + (T * W) / 2, y - 16, Math.max(14, T * 0.5), TC[i % 10]); if (rest > 70 && !t.fin) card(t, now, i * cw + (cw - w) / 2, y + T * H + 10, w); });
    if (tall) building(cw, L.h - 8, 60, rest - 6, now);
  }
  // 煙火：往上飛一段再炸開，有圓的、柳樹的、兩層的
  const boom = []; const burst = (x, y) => { const k = Math.floor(Math.random() * 3), n = lite() ? 14 : 28, col = TC[Math.floor(Math.random() * 7)], c2 = TC[Math.floor(Math.random() * 7)], R = L.h * (0.32 + Math.random() * 0.16); for (let j = 0; j < n; j++) { const a = (j / n) * 6.283 + Math.random() * 0.1, v = R * (k === 2 && j % 2 ? 0.55 : 1) * (0.92 + Math.random() * 0.16); boom.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: k === 1 ? 1.5 : 1.05, m: k === 1 ? 1.5 : 1.05, g: k === 1 ? 70 : 34, c: k === 2 && j % 2 ? c2 : col }); } boom.push({ x, y, vx: 0, vy: 0, l: 0.28, m: 0.28, g: 0, c: col, flash: R * 0.7 }); sound.noise(0.3, 0.07); };
  function fire(dt, rate) {
    if (!calm && rate && boom.length < (lite() ? 60 : 130) && Math.random() < dt * rate) boom.push({ up: 1, x: L.w * (0.06 + Math.random() * 0.88), y: L.h * 0.8, vx: (Math.random() - 0.5) * 30, vy: -L.h * (0.95 + Math.random() * 0.35), l: 0.55, m: 0.55, g: 60, c: '#ffe9b0' }); if (!boom.length) return;
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; let w = 0; const add = []; for (const p of boom) { p.l -= dt; if (p.l <= 0) { if (p.up) add.push([p.x, p.y]); continue; } boom[w++] = p; const k = Math.exp(-dt * (p.up ? 0.4 : 1.9)); p.vx *= k; p.vy = p.vy * k + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const a = p.up ? 1 : cl((p.l / p.m) * 1.8); if (p.flash) { halo(g, p.x, p.y, p.flash, p.c, a * 0.7); continue; } g.globalAlpha = a; g.strokeStyle = p.c; g.lineWidth = 2.4; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.075, p.y - p.vy * 0.075); g.stroke(); } boom.length = w; g.restore(); for (const q of add) burst(...q);
  }

  // ---------- 畫面上的按鈕和字 ----------
  const keys = new Set(), KEY = { KeyA: [-1, 0, 0], KeyD: [1, 0, 0], KeyW: [0, -1, 0], KeyS: [0, 1, 0], ArrowLeft: [-1, 0, 1], ArrowRight: [1, 0, 1], ArrowUp: [0, -1, 1], ArrowDown: [0, 1, 1] };
  const kd = (e) => { if (KEY[e.code]) { keys.add(e.code); e.preventDefault(); } }, ku = (e) => keys.delete(e.code); addEventListener('keydown', kd); addEventListener('keyup', ku); // 用電腦測試時：WASD 和方向鍵
  function play() {
    const knobs = [0, 1].map(() => { const k = h('div.knob', h('i')); k.style.display = 'none'; return k; }), pads = [h('div.rp-pad'), h('div.rp-pad.r')], side = h('div.rp-side'), ttl = h('b'), dsc = h('span'), re = h('button.rp-re', { id: 'recut', onclick: () => { const t = c.g.T[myT()]; if (t && c.now() > t.t0 && me?.ep === t.ep) redo(t, 'me', [0, 1]); } }, '重來'), big = h('div.rp-big'), msg = h('div.rp-msg'), clk = h('b.rp-clk.num');
    side.append(ttl, dsc, re); body.replaceChildren(bg, cv, ...pads, ...knobs, side, big, msg, clk); const st = pads.map((p, k) => stick(p, knobs[k])); st[1].base.classList.add('r');
    let two = null, one = 0, sig = '', bsig = '', mt = null;
    ui = { side, st, dual(d, e) { one = e; if (d === two) return; if (d) this.say('隊友斷線了，你用左右手各控制一個人', 'bad', 3500); two = d; body.classList.toggle('two', d); }, input(e) { const s = two ? st[e] : st[0], v = { x: s.x, y: s.y }; for (const k of keys) { const q = KEY[k]; if (!two || q[2] === e) { v.x += q[0]; v.y += q[1]; } } return v; },
      say(s, cls = '', ms = 2200) { msg.replaceChildren(h('span' + (cls ? '.' + cls : ''), s)); clearTimeout(mt); mt = setTimeout(() => msg.replaceChildren(), ms); },
      lift(t, now, p, b, lit, moving) {
        const f = c.g.fl[floorOf(t)], F = build(f), k = [t.f, t.fin].join(), wait = now < t.t0; if (k !== sig) { sig = k; ttl.replaceChildren(...cut(t.fin ? '到頂樓了！' : f.m === 'roof' ? '頂樓　' + c.g.fl.filter((x) => x.m === 'roof').map((x) => x.s[1]).join('') : `${f.no}　${title(f.k === 3 && f.m !== 'cross' ? { ...f, k: 1 } : f)}`)); dsc.replaceChildren(...cut(t.fin ? '等另一隊爬上來' : f.m === 'guide' ? '兩人各站一個插座' : f.k === 3 ? '圖上壓在下面的顏色先繞' : rule(f))); re.style.display = t.fin || myT() < 0 ? 'none' : ''; }
        body.classList.toggle('sit', myT() < 0); side.style.visibility = lit || moving || c.tv || myT() < 0 ? 'hidden' : ''; const q = t.fin ? '' : lit ? 'lit' + t.f : wait && (p >= b || t.f === 0) && !(f.m === 'roof' && c.g.fl[t.f - 1]?.m === 'roof') ? 'in' + t.f : ''; if (q !== bsig) { bsig = q; big.className = 'rp-big' + (q ? ' on' : '') + (lit ? ' lit' : ''); big.replaceChildren(...(!q ? [] : lit ? [h('h2', '燈亮了！')] : [h('p', f.m === 'roof' ? '最後一層' : `${f.no}　${F.shop.n}`), h('h2', title(f)), h('p', cut(rule(f)))])); if (q.startsWith('in')) { sound.go(); msg.replaceChildren(); } }
        const left = c.g.end - now, warn = c.g.rush && left < LAST + 500; clk.textContent = warn ? secs(left) : ''; clk.classList.toggle('hot', left < 10500); if (warn && secs(left) !== count) { count = secs(left); if (count <= 10 && count > 0) sound.tick(); }
      } };
    L = null; two = null; window.__live = { get me() { return me; }, st, ui, get F() { return me?.F; }, now: () => c.now(), ends, get L() { return L; }, past: () => past };
  }
  const pair = (t, i) => h('div.rp-pair', { style: { '--c': TC[i % 10] } }, h('div.rp-two', t.m.map((p) => h('span.av.hop', { svg: slimeSVG(c.pl(p).c, { hat: c.pl(p).hat, face: 'joy' }) }))), h('b', names(t)));
  function teams() {
    const i = myT(), t = c.g.T[i], mate = t?.m.find((p) => p !== c.you), ok = h('button.btn.key', { id: 'ok', onclick: () => { ok.disabled = true; ok.textContent = '等其他人…'; c.act({ k: 'ok' }); } }, '知道了'), clk = h('b.num'); teams.clk = clk;
    body.replaceChildren(bg, h('div.rp-teams', h('div.rp-mine', t ? pair(t, i) : '', h('h2', t ? `你和${c.pl(mate).name}一隊` : c.tv ? '分隊' : '這場你先觀戰'), h('p', !t ? (c.tv ? '兩人一隊，比哪一隊先到頂樓。' : '一場只能四個人玩，下一場會先輪到你。') : c.s.players.find((p) => p.id === mate)?.bot ? '隊友是電腦，會自動幫你繞另一半。' : '你們拉同一條繩子，記得開口討論怎麼走。'), t ? h('div.row', ok, clk) : clk), h('div.rp-foes', h('b', t ? '對手' : '比賽的兩隊'), c.g.T.map((q, k) => (k === i ? null : pair(q, k))))));
  }
  function over() { const o = order(c.g.T), w = c.g.T[o[0]]; body.replaceChildren(bg, cv, h('div.rp-end', h('h1', w.fin ? '成功點亮跨年燈！' : '時間到！'), o.slice(0, 5).map((k, n) => { const t = c.g.T[k]; return h('div.rp-rank' + (k === myT() ? '.me' : ''), { style: { '--c': TC[k % 10] } }, h('b.num', n + 1), h('span.rp-two', t.m.map((p) => h('span.av', { svg: slimeSVG(c.pl(p).c, { hat: c.pl(p).hat, face: n ? 'happy' : 'joy' }) }))), h('span.grow', names(t)), h('b', t.fin ? ((q) => `${Math.floor(q / 60)}:${String(q % 60).padStart(2, '0')}`)(Math.round((t.fin - c.g.go) / 1000)) : c.g.fl[floorOf(t)].no)); }))); L = null; if (o[0] === myT()) confetti(); sound.win(); }

  /** 分隊畫面時先把之後要用的圖存好，一格做一張，開始玩才不會頓 */
  function ready() { if (!warm.k || warm.k !== L) { warm = Object.assign([() => skyAt(0.25), () => skyAt(1), ...[0, 1, 2].flatMap((v) => ['wall', 'win'].map((q) => () => A.tile(v, q, far(0).s * L.d))), () => A.wall(build(c.g.fl[0]), TC[Math.max(0, myT()) % 10], L.T * L.d), ...c.g.fl.slice(0, roofAt()).flatMap((f) => [0, 1].map((on) => () => { const F = build(f); A.shopTile(F, figure(F), on, far(0).s * L.d); }))], { k: L }); } warm.shift()?.(); }
  const unsharp = sharp(() => {}), stop = loop(() => { const t = performance.now(), dt = Math.min(0.05, (t - prev) / 1000); prev = t; if (dead || !c.g || !c.g.T) return; const now = c.now(); if (c.g.phase === 'team') { if (teams.clk) teams.clk.textContent = secs(c.g.until - now) || ''; layout(); if (L.w) { backdrop(null, { town: 0.5, dark: 0.5 }); ready(); } return; } if (!ui && c.g.phase === 'play') return; layout(); if (!L.w) return; if (c.g.phase === 'play') control(now, dt); paint(now, dt); });
  const show = () => { const p = c.g?.phase; if (!p) return; if (p !== phase) { phase = p; if (p === 'team') teams(); else if (p === 'play') { ui = null; me = null; past = null; play(); } else over(); } else if (p === 'team' && teams.n !== c.g.T.map((t) => t.m.join()).join('/')) teams(); teams.n = c.g.T.map((t) => t.m.join()).join('/'); };
  return {
    update(x) { c = x; show(); },
    fast(f) { for (const [pid, d] of Object.entries(f)) { if (pid === c.you && !c.tv) continue; for (const e of [0, 1]) { const s = dec(d, e); if (s) gh.push({ [pid + '/' + e]: [d[0], s.x, s.y, s.t, pack(s.w), d[1], s.x, s.y] }); } } },
    event(m) {
      if (!c.g?.T || c.g.phase !== 'play' || !ui) return; const i = myT(), my = m.i === i, nm = (k) => names(c.g.T[k] || { m: [] });
      if (m.k === 'up') { if (my) { sound.ok(); sound.tone(1319, 0.4, 'triangle', 0.16, 0.2); buzz([30, 40, 60]); const F = me?.F, now = c.now(); if (F?.path && L) { for (const q of figure(F)) { const z = at(...q, F, now); fx.spark(...z, { s: L.T * 1.3, n: 8, c: [F.c, '#ffffff', F.c] }); fx.star(...z, { s: L.T * 0.9, n: 2 }); } if (m.f > roofAt()) for (const x of [0.12, 0.5, 0.88]) burst(L.w * x, L.h * (0.16 + Math.random() * 0.2)); } } else if (i >= 0) sound.tone(988, 0.12, 'sine', 0.08); }
      if (m.k === 'fin') { ui.say(my ? '你們先到頂樓！' : `${nm(m.i)}到頂樓了，剩 45 秒！`, my ? 'good' : 'bad', 3200); sound.alarm(); if (my) confetti(); }
      if (m.k === 'cut' && m.half) { if (my && m.w === 'hot') ui.say(m.pid === c.you ? '你的線燒斷了！' : `${c.pl(m.pid).name}的線燒斷了！`, 'bad'); return; }
      if (m.k === 'cut' && my && m.w !== 'me') ui.say(m.w === 'hot' ? '繩子燒斷了！' : `${c.pl(m.pid).name}加入了，這層重新開始`, m.w === 'hot' ? 'bad' : 'good'); if (m.k === 'cut' && my && m.w === 'me' && m.pid !== c.you) ui.say(`${c.pl(m.pid).name}按了重來`);
    },
    destroy() { dead = true; stop(); unsharp(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); if (window.__live?.ui === ui) delete window.__live; },
  };
}
