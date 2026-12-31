import { h, slimeSVG, sound, buzz, loop, confetti } from '../ui.js';
import { size } from '../stage.js';
import { secs } from './common.js';
import { Ghosts, img, slimeImg, draw, stick, dpr, sharp } from '../live.js';
import { figure as person } from '../body.js';
import { W, H, PEG, SOCK, SPEED, start, walk, keep, shape, lit, length, rope as pull, enc, dec, pack, unpack } from '../rope-geo.js';
import { build, judge, splits, sway, swayV, blinkOn, has, title, rule, SHOP, BURN } from '../rope-map.js';
import { RIDE, HOP, LAST, order } from '../engine/games/rope.js';

const TC = ['#ff4fa3', '#35d6ff', '#ffe14d', '#7dff6b', '#ff8a3d', '#b98bff', '#5cf2c8', '#ff7a7a', '#9db4ff', '#ffffff'], FONT = '"Chiron GoRound TC","PingFang TC","Noto Sans TC",sans-serif';
const cut = (s) => s.split(/(?<=[，。＋　])/).map((x) => h('i', x)); // 只在標點和空格後面換行
const NOTE = [523, 587, 659, 784, 880, 1047, 1175, 1319];

export default function ropeGame(root, c0) {
  let c = c0, dead = false, prev = performance.now(), phase = '', ui = null, L = null, wall = null, me = null, parts = [], sentAt = 0, sentKey = '', still = 0, past = null, shakeT = 0, count = -1, zoomT = 0;
  const gh = new Ghosts(100), vis = new Map(), cv = document.createElement('canvas'), g = cv.getContext('2d'), body = h('div.rp'); cv.className = 'live'; root.append(body);
  const myT = () => c.g.T.findIndex((t) => t.m.includes(c.you)), focus = () => { const i = c.tv ? -1 : myT(); return i >= 0 ? i : order(c.g.T)[0]; };
  const names = (t) => t.m.map((p) => c.pl(p).name).join('、'), floorOf = (t) => Math.min(t.f, c.g.fl.length - 1);

  // ---------- 版面：左邊圖樣卡，中間招牌，右邊別隊 ----------
  function layout() {
    const w = size.w, hh = size.h, s = getComputedStyle(document.getElementById('app')), l = parseFloat(s.paddingLeft) || 14, r = parseFloat(s.paddingRight) || 14, d = dpr();
    if (L && L.w === w && L.h === hh && L.l === l && L.d === d) return; const rw = Math.max(84, Math.min(122, w * 0.125)), lw = Math.max(126, Math.min(200, w * 0.2)), x0 = l + lw + 8, aw = w - r - rw - 8 - x0, T = Math.min(aw / W, (hh - 14) / H);
    L = { w, h: hh, l, r, rw, lw, T, x: x0 + (aw - T * W) / 2, y: (hh - T * H) / 2, d }; cv.width = Math.round(w * d); cv.height = Math.round(hh * d); wall = null;
    if (ui?.side) { ui.side.style.left = l + 'px'; ui.side.style.width = lw + 'px'; ui.side.style.top = Math.round(8 + lw * (H / W) + 26) + 'px'; }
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
    if (!me || me.ti !== i || me.ep !== t.ep) { const o = me && me.ti === i ? me : null, cut = o && o.f === t.f; if (o && !cut && o.v) past = { F: o.F, f: c.g.fl[o.f], e: [0, 1].map((e) => ({ ...(o.all?.[e] || o.e[e]) })), v: o.v, at: now }; if (cut) { for (const e of [0, 1]) { const q = o.all?.[e]; if (q) o.off[e] = [q.x - F.spawn[e][0], q.y - F.spawn[e][1]]; } debris(o); } me = { ti: i, ep: t.ep, f: t.f, F, e: [null, null], off: cut ? o.off : [[0, 0], [0, 0]], v: null, k: me?.k || {}, n: 0, lit: 0, mv: [0, 0], face: [1, 1], cutAt: cut ? now : 0 }; for (const e of own) me.e[e] = start(F.M, F.spawn[e]); }
    for (const e of [0, 1]) { if (own.includes(e)) { if (!me.e[e]) { const s = ends(i, now)[e]; me.e[e] = { ...s, w: [...s.w] }; } } else me.e[e] = null; me.off[e] = me.off[e].map((v) => v * Math.exp(-dt * 11)); }
    ui.dual(own.length === 2, own[0] ?? 0); if (t.fin || c.g.phase !== 'play' || !own.length) return;
    const free = now >= t.t0 && now > me.cutAt + 260, both = ends(i, now), ox = sway(F, now), v = pull(F, ...both), len = length(F, ...both, v), ex = Math.max(0, Math.min(1, (len - F.max) / 3)); me.ex = ex;
    for (const e of own) {
      const s = me.e[e], k = ui.input(e); let m = Math.hypot(k.x, k.y), vx = 0, vy = 0; if (free && m > 0.14) { const q = (SPEED * Math.min(1, m * 1.2)) / m; vx = k.x * q; vy = k.y * q; if (Math.abs(vx) > 0.4) me.face[e] = Math.sign(vx); } me.mv[e] = Math.hypot(vx, vy);
      if (ex > 0) { const q = v.length ? F.M.P[(e ? v.at(-1) : v[0]).i] : [both[1 - e].x, both[1 - e].y], dx = s.x - q[0], dy = s.y - q[1], d = Math.hypot(dx, dy) || 1, out = Math.max(0, (vx * dx + vy * dy) / d); vx -= (dx / d) * (out * ex + 3.2 * ex); vy -= (dy / d) * (out * ex + 3.2 * ex); } // 拉太長會被扯回來，隊友那邊也會被扯
      const on = F.sock.some((q) => Math.hypot(s.x - q[0], s.y - q[1]) < SOCK); if (has(F, 'quake') && now >= t.t0 && !(on && m < 0.14)) vx -= swayV(F, now);
      if (vx || vy || has(F, 'quake')) { const [x, y] = keep(F, s.x + vx * dt, s.y + vy * dt, ox); walk(F.M, s, x, y); }
    }
    const all = ends(i, now), nv = judge(F, c.g.fl[t.f], t, all[0], all[1], now, me.k, c.act); feel(F, all, nv, now); me.v = nv; me.all = all;
    const key = own.map((e) => me.e[e].x.toFixed(2) + me.e[e].y.toFixed(2) + me.ep).join(), T = performance.now(); still = key !== sentKey ? 0 : still; if (T - sentAt > (still < 3 ? 62 : 450)) { still++; sentAt = T; sentKey = key; // 停下來後多送兩筆，別人才不會看到我滑過頭
      c.fast(enc(now, me.ep, own.map((e) => [e, me.e[e]]))); }
  }
  /** 勾到、鬆開釘子的聲音和震動；對的位置會越來越高音 */
  function feel(F, e, v, now) {
    const k = v.map((x) => x.i).join(), n = lit(F, e[0], e[1], v).filter(Boolean).length; if (me.key === undefined) { me.key = k; me.lit = n; return; } if (k !== me.key || n !== me.lit) { if (n > me.lit) { sound.tone(NOTE[Math.min(7, n)], 0.22, 'triangle', 0.2); buzz(18); } else if (k !== me.key) sound.tone(v.length > me.n ? 196 : 262, 0.1, 'sine', 0.16, 0, v.length > me.n ? 150 : 330); me.wob = now; }
    me.key = k; me.n = v.length; me.lit = n; if (me.ex > 0.35 && now - (me.creak || 0) > 420) { me.creak = now; sound.tone(90 + me.ex * 60, 0.14, 'sawtooth', 0.05); }
    if (me.k.hot && now - (me.siz || 0) > 260) { me.siz = now; sound.noise(0.12, 0.12); buzz(12); }
  }
  function debris(o) { if (!o.v || !o.all) return; const S = shape(o.F, [o.all[0].x, o.all[0].y], [o.all[1].x, o.all[1].y], o.v); for (const { a, b } of S.seg) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.55); for (let k = 0; k < n; k++) spark(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, TC[o.ti % 10], 0.9, 3); } sound.noise(0.18, 0.3); sound.tone(700, 0.18, 'square', 0.1, 0, 120); buzz(50); }
  const spark = (x, y, col, l = 0.7, v = 5) => { if (parts.length < 260) parts.push({ x, y, vx: (Math.random() - 0.5) * v, vy: -Math.random() * v * 0.8, l: l * (0.6 + Math.random() * 0.6), s: 0.05 + Math.random() * 0.08, c: col }); };

  // ---------- 畫 ----------
  const line = (P) => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
  const glow = (col, w, a = 1) => { g.strokeStyle = col; g.lineCap = g.lineJoin = 'round'; g.globalAlpha = 0.16 * a; g.lineWidth = w * 4.2; g.stroke(); g.globalAlpha = 0.4 * a; g.lineWidth = w * 2.2; g.stroke(); g.globalAlpha = a; g.lineWidth = w; g.stroke(); g.globalAlpha = 1; };
  const text = (s, x, y, px, col = '#fff', al = 'center', edge = '#140c30') => { g.font = `900 ${px}px ${FONT}`; g.textAlign = al; g.textBaseline = 'middle'; if (edge) { g.lineWidth = px * 0.26; g.lineJoin = 'round'; g.strokeStyle = edge; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); };
  const rr = (x, y, w, hh, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, hh, r) : g.rect(x, y, w, hh); };
  function backs() { // 磚牆和頂樓夜景，各畫一次
    wall = {}; const d = L.d, S = [L.T * W * d, L.T * H * d].map(Math.round); for (const k of ['brick', 'roof']) { const o = document.createElement('canvas'); [o.width, o.height] = S; const q = o.getContext('2d'); q.scale(S[0] / W, S[1] / H); const gr = q.createLinearGradient(0, 0, 0, H);
      if (k === 'brick') { gr.addColorStop(0, '#2b2058'); gr.addColorStop(1, '#1c1440'); q.fillStyle = gr; q.fillRect(0, 0, W, H); q.strokeStyle = '#150e33'; q.lineWidth = 0.05; for (let y = 0; y < 18; y++) { q.beginPath(); q.moveTo(0, y * 0.5); q.lineTo(W, y * 0.5); for (let x = y % 2 ? 0.55 : 0; x < W; x += 1.1) { q.moveTo(x, y * 0.5); q.lineTo(x, y * 0.5 + 0.5); } q.stroke(); } q.fillStyle = '#ffffff08'; for (let n = 0; n < 40; n++) q.fillRect(((n * 37) % 25) * 0.55, ((n * 23) % 18) * 0.5, 1.1, 0.5); } else { gr.addColorStop(0, '#0c0a33'); gr.addColorStop(0.7, '#4a1f73'); gr.addColorStop(1, '#a53d86'); q.fillStyle = gr; q.fillRect(0, 0, W, H); q.fillStyle = '#fff'; for (let n = 0; n < 60; n++) { q.globalAlpha = 0.3 + ((n * 7) % 10) / 14; q.beginPath(); q.arc(((n * 53) % 140) / 10, ((n * 31) % 60) / 10, 0.03 + (n % 3) * 0.015, 0, 7); q.fill(); } q.globalAlpha = 1; for (let n = 0; n < 15; n++) { const x = n * 0.96 - 0.1, y = 6 + ((n * 47) % 17) / 10; q.fillStyle = '#1a1040'; q.fillRect(x, y, 0.9, 4); q.fillStyle = '#ffd98a'; for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) if ((n * 5 + a * 3 + b * 7) % 4 === 0) q.fillRect(x + 0.16 + a * 0.22, y + 0.25 + b * 0.5, 0.11, 0.18); } }
      wall[k] = o; }
  }
  /** 圖樣的折線。part：null 全部，0 前半，1 後半 */
  const figure = (F, part = null) => { const P = [F.sock[0], ...F.path.map((i) => F.pegs[i]), F.sock[1]], k = splits(F).k; if (part === null) return P; const mid = [(P[k][0] + P[k + 1][0]) / 2, (P[k][1] + P[k + 1][1]) / 2]; return part === 0 ? [...P.slice(0, k + 1), mid] : [mid, ...P.slice(k + 1)]; };
  const plug = (x, y, col, on) => { g.fillStyle = '#0f0a28'; g.beginPath(); g.arc(x, y, 0.6, 0, 7); g.fill(); g.beginPath(); g.arc(x, y, 0.6, 0, 7); glow(col, 0.1, on ? 1 : 0.65); g.fillStyle = on ? '#fff' : col; for (const q of [-0.2, 0.2]) { rr(x + q - 0.06, y - 0.2, 0.12, 0.4, 0.05); g.fill(); } };

  /** 一面招牌。o：{ mini 小畫面, full 全亮, tv } */
  function sign(i, X, Y, T, now, o = {}) {
    const G = c.g, t = G.T[i], snap = o.past, F = snap ? snap.F : build(G.fl[floorOf(t)]), f = snap ? snap.f : G.fl[floorOf(t)], col = TC[i % 10], e = snap ? snap.e : ends(i, now), v = snap ? snap.v : pull(F, e[0], e[1]), mine = !o.mini && me?.ti === i, ox = snap ? 0 : sway(F, now), t1 = now - t.t0;
    g.save(); g.translate(X, Y); g.scale(T, T); rr(0, 0, W, H, 0.5); g.save(); g.clip(); if (!wall) backs(); g.drawImage(f.m === 'roof' ? wall.roof : wall.brick, 0, 0, W, H); g.translate(ox, 0);
    const L1 = snap ? null : lit(F, e[0], e[1], v), P = figure(F), near = (q, s) => Math.hypot(q.x - s[0], q.y - s[1]) < SOCK;
      if ((f.m === 'guide' || f.m === 'roof') && !snap) { g.setLineDash([0.34, 0.3]); line(P); g.strokeStyle = '#ffffff70'; g.lineWidth = 0.13; g.stroke(); g.setLineDash([]); }
      if (snap || o.full) { const k = Math.min(1, (now - (snap?.at ?? now)) / 120); line(P); glow(F.c, 0.2, Math.sin(now / 28) > -0.6 || k === 1 ? 1 : 0.3); }
      else L1.forEach((ok, k) => { if (ok) { line([P[k], P[k + 1]]); glow(F.c, 0.13, 0.55); } });
      const ready = !snap && L1.slice(1, -1).every(Boolean) && v.length === F.path.length;
      F.sock.forEach((q) => { const on = e.some((z) => near(z, q)), beat = ready && !on ? 1 + Math.sin(now / 110) * 0.14 : 1; g.save(); g.translate(...q); g.scale(beat, beat); g.translate(-q[0], -q[1]); plug(q[0], q[1], on ? '#7dff9b' : F.c, on); g.restore(); });
    F.pegs.forEach(([x, y], k) => { const hot = F.hot.includes(k), hit = v.some((q) => q.i === k); g.fillStyle = '#0006'; g.beginPath(); g.arc(x + 0.06, y + 0.1, PEG * 1.15, 0, 7); g.fill(); if (hot) { g.globalAlpha = 0.3 + 0.15 * Math.sin(now / 130 + k); g.fillStyle = '#ff4326'; g.beginPath(); g.arc(x, y, PEG * 2.5, 0, 7); g.fill(); g.globalAlpha = 1; } g.fillStyle = hot ? '#ff4326' : hit ? '#fff3c4' : '#c9b37a'; g.beginPath(); g.arc(x, y, PEG, 0, 7); g.fill(); g.fillStyle = hot ? '#ffd0a0' : '#fff8'; g.beginPath(); g.arc(x - 0.08, y - 0.09, PEG * 0.36, 0, 7); g.fill(); if (hot && hit && mine && me.k.hot) { g.strokeStyle = '#fff'; g.lineWidth = 0.13; g.beginPath(); g.arc(x, y, PEG * 2.1, -1.57, -1.57 + 6.28 * Math.min(1, (now - me.k.hot) / BURN)); g.stroke(); } });
    const cutA = mine && now - me.cutAt < 330 && !snap; if (!cutA) cable(F, e, v, col, now, mine && !snap ? me : null, o.mini);
    if (!o.mini) { g.restore(); g.save(); g.translate(ox, 0); } // 史萊姆可以探出招牌外
    [0, 1].map((k) => [k, e[k]]).sort((a, b) => a[1].y - b[1].y).forEach(([k, s]) => {
      const pid = t.o[k], p = c.pl(pid), my = mine && pid === c.you, off = mine && !snap ? me.off[k] : [0, 0], x = s.x + off[0], y = s.y + off[1], q = vis.get(i + '/' + k) || { x, y, mv: 0, f: 1 }, sp = Math.hypot(x - q.x, y - q.y); if (!o.mini) { q.mv += ((sp > 0.012 ? 1 : 0) - q.mv) * 0.25; if (Math.abs(x - q.x) > 0.02) q.f = Math.sign(x - q.x); q.x = x; q.y = y; vis.set(i + '/' + k, q); }
      const tug = mine && !snap ? me.ex || 0 : 0, on = F.sock.some((z) => near(s, z)), face = snap ? 'joy' : tug > 0.5 ? 'panic' : on ? 'joy' : 'happy', z = 1.36;
      g.fillStyle = '#0005'; g.beginPath(); g.ellipse(x, y + 0.42, 0.46, 0.15, 0, 0, 7); g.fill(); if (my) { g.strokeStyle = '#fff'; g.lineWidth = 0.08; g.beginPath(); g.ellipse(x, y + 0.42, 0.6, 0.22, 0, 0, 7); g.stroke(); }
      if (o.mini) { g.save(); g.translate(x, y + 0.48); g.scale(q.f < 0 ? -1 : 1, 1); draw(g, slimeImg(p, face), -z / 2, -z * 1.06, z, z * 1.12); g.restore(); return; }
      const nx = v.length ? F.M.P[(k ? v.at(-1) : v[0]).i] : [e[1 - k].x, e[1 - k].y], dx = nx[0] - x, dy = nx[1] - y, dl = Math.hypot(dx, dy) || 1, dir = Math.abs(dx) > 0.35 ? Math.sign(dx) : q.dir || q.f, hot = mine && !snap && me.k.hot ? '#ffb02e' : tug > 0.3 ? '#ff6b5c' : col; q.dir = dir; // 面向繩子去的方向，兩手抓著繩子
      person(g, p, { x, y: y + 0.48, s: z * 1.16, t: performance.now() + k * 170, act: snap ? 'joy' : 'pull', dir: snap ? 'd' : dir < 0 ? 'l' : 'r', at: [dx, dy - 0.48], k: Math.max(tug, 0.12), walk: q.mv > 0.5, st: (q.st ||= {}), face, bare: 1, mid: snap || cutA ? null : (a, b) => { const far = Math.min(dl * 0.5, 1); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(x + (dx / dl) * far, y + (dy / dl) * far); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#140c30'; g.lineWidth = 0.2; g.stroke(); g.strokeStyle = hot; g.lineWidth = 0.12; g.stroke(); } });
      if (!o.mini && !snap) { const solo = t.o[0] === t.o[1]; if (solo && my) text('左右'[k], x, y - 1.4, 0.46, k ? '#ffe14d' : '#7fe3ff'); else if (!my) text(p.name, x, y - 1.4, 0.42); }
    });
    if (o.mini) { g.restore(); g.restore(); rr(X, Y, T * W, T * H, 6); g.strokeStyle = col; g.lineWidth = 2; g.stroke(); return; }
    for (const p of parts) { g.globalAlpha = Math.min(1, p.l * 2.5); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.s, 0, 7); g.fill(); } g.globalAlpha = 1;
    g.restore(); rr(0, 0, W, H, 0.5); glow(col, 0.07, 0.9); g.restore();
  }
  /** 繩子：電線加燈泡，拉太緊會變紅、會抖 */
  function cable(F, e, v, col, now, m, mini) {
    const S = shape(F, [e[0].x, e[0].y], [e[1].x, e[1].y], v), ex = m?.ex || 0, wob = m?.wob ? Math.exp(-(now - m.wob) / 170) : 0, jit = ex * 0.06; let run = 0; const dots = [];
    g.beginPath(); S.seg.forEach((s, k) => { const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], d = Math.hypot(dx, dy) || 1e-6, a = (Math.sin(now / 17 + k) * wob * Math.min(0.32, d * 0.07) + Math.sin(now / 13 + k * 2) * jit) * 2, mx = (s.a[0] + s.b[0]) / 2 - (dy / d) * a, my = (s.a[1] + s.b[1]) / 2 + (dx / d) * a; if (!k) g.moveTo(...s.a); else g.lineTo(...s.a); g.quadraticCurveTo(mx, my, ...s.b); for (let q = 0.5 - (run % 0.62); q < d; q += 0.62) if (q > 0) { const u = q / d, w = 1 - u; dots.push([w * w * s.a[0] + 2 * w * u * mx + u * u * s.b[0], w * w * s.a[1] + 2 * w * u * my + u * u * s.b[1]]); } run += d; const A = S.arc[k]; if (A) g.arc(A.c[0], A.c[1], A.r, A.a0, A.a1, A.s < 0); });
    const hot = m?.k.hot ? (Math.sin(now / 40) > 0 ? '#ff4326' : '#ffb02e') : ex > 0.3 ? '#ff6b5c' : col; if (mini) { g.strokeStyle = hot; g.lineWidth = 0.3; g.lineJoin = 'round'; g.stroke(); return; }
    glow(hot, 0.11, 0.85); dots.forEach(([x, y], k) => { const on = (k + Math.floor(now / 260)) % 3; g.fillStyle = on ? '#fff' : hot; g.globalAlpha = on === 1 ? 1 : 0.85; g.beginPath(); g.arc(x, y, on === 1 ? 0.12 : 0.09, 0, 7); g.fill(); }); g.globalAlpha = 1;
  }

  /** 左上的圖樣卡 */
  function card(t, now, x = L.l, y = 8, w = L.lw) {
    const f = c.g.fl[floorOf(t)], F = build(f), T = w / W, hh = T * H; g.save(); g.translate(x, y); rr(0, 0, w, hh + 22, 12); g.fillStyle = '#0d0824'; g.fill(); g.strokeStyle = F.c; g.lineWidth = 2.5; g.stroke(); text(`${F.shop.n}　${F.shop.t}`, w / 2, hh + 11, 13.5, F.c, 'center', null); g.save(); rr(0, 0, w, hh, 12); g.clip(); g.scale(T, T);
    if (has(F, 'mirror')) { g.translate(W, 0); g.scale(-1, 1); }
    const on = !has(F, 'blink') || blinkOn(now - t.t0), solo = t.o[0] === t.o[1], mate = t.o.find((p) => p !== c.you), withBot = !solo && c.s.players.find((p) => p.id === mate)?.bot, my = t.o.indexOf(c.you);
    for (const [i, [px, py]] of F.pegs.entries()) { g.fillStyle = F.hot.includes(i) ? '#ff4326' : '#8d7fb8'; g.beginPath(); g.arc(px, py, 0.36, 0, 7); g.fill(); }
    if (on) { if (withBot && my >= 0) { const fl = splits(F).flip, a = my ^ fl; line(figure(F, 1 - a)); glow('#8d86bb', 0.36, 0.7); line(figure(F, a)); glow(F.c, 0.5); } else { line(figure(F)); glow(F.c, 0.46); } } else { g.fillStyle = '#ffffff18'; for (let n = 0; n < 22; n++) g.fillRect(((n * 53 + (now >> 6) * 17) % 140) / 10, ((n * 37 + (now >> 6) * 11) % 90) / 10, 1.6, 0.18); }
    F.sock.forEach(([px, py]) => { g.fillStyle = '#0d0824'; g.strokeStyle = '#fff'; g.lineWidth = 0.24; g.beginPath(); g.arc(px, py, 0.55, 0, 7); g.fill(); g.stroke(); });
    g.restore(); g.restore();
  }

  /** 樓層示意：搭電梯和結尾時用。k：0 到 1 的進場 */
  function building(cx, base, w, hh, now, max = 30) {
    const G = c.g, n = G.fl.length, roof = G.fl.findIndex((f) => f.m === 'roof'), rows = roof + 1, fh = hh / (rows + 0.6), y = (i) => base - fh * (Math.min(i, roof) + 1); g.fillStyle = '#160f38'; rr(cx - w / 2, y(roof), w, base - y(roof), 6); g.fill(); g.strokeStyle = '#4b3f86'; g.lineWidth = 2; g.stroke();
    const best = Math.max(...G.T.map((t) => t.f)); for (let i = 0; i < rows; i++) { const top = y(i), on = best > i, F = SHOP[G.fl[i].s]; g.fillStyle = on ? F.c + '30' : '#ffffff08'; g.fillRect(cx - w / 2 + 3, top + 2, w - 6, fh - 3); if (i < roof) text(G.fl[i].no.replace(' 樓', ''), cx - w / 2 + 14, top + fh / 2, Math.min(13, fh * 0.62), on ? F.c : '#8d86bb', 'center', null); }
    const dg = G.fl.slice(roof).map((f) => f.s[1]); dg.forEach((s, k) => { const on = best > roof + k; g.globalAlpha = on ? 1 : 0.3; text(s, cx + (k - 1.5) * w * 0.2, y(roof) + fh * 0.5, Math.min(fh * 0.95, w * 0.3), on ? '#ff5cf0' : '#8d86bb', 'center', on ? '#5a0f55' : null); g.globalAlpha = 1; });
    const at = {}; order(G.T).forEach((ti) => { const t = G.T[ti], r = Math.min(t.f, roof), z = Math.min(fh * 1.15, max), k = (at[r] = (at[r] || 0) + 1) - 1, right = k % 2 === 0, x = cx + (right ? 1 : -1) * (w / 2 + 6 + Math.floor(k / 2) * z * 1.7); g.fillStyle = TC[ti % 10]; rr(right ? x : x - z * 1.65, y(r) + (fh - z) / 2, z * 1.65, z, z / 3); g.fill(); t.m.slice(0, 2).forEach((p, j) => draw(g, slimeImg(c.pl(p), t.fin ? 'joy' : 'happy'), (right ? x : x - z * 1.65) + 1 + j * z * 0.76, y(r) + (fh - z) / 2 - 2, z * 0.86, z * 0.96)); });
  }

  function paint(now, dt) {
    const G = c.g, i = focus(), t = G.T[i]; g.setTransform(L.d, 0, 0, L.d, 0, 0); g.clearRect(0, 0, L.w, L.h); for (const p of parts) { p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 9 * dt; } parts = parts.filter((p) => p.l > 0);
    if (G.phase === 'end') { g.fillStyle = '#0c0a33'; g.fillRect(0, 0, L.w, L.h); if (!wall) backs(); g.globalAlpha = 0.8; g.drawImage(wall.roof, 0, 0, L.w, L.h); g.globalAlpha = 1; building(L.w * 0.22, L.h + 4, Math.min(170, L.w * 0.2), L.h * 0.92, now); fire(now, dt); return; } if (G.phase !== 'play' || !t) return;
    if (c.tv || myT() < 0) { ui.lift(t, now, 1, 0, 0); return grid(now); }
    // 換樓層：先看亮起來的招牌，再往上捲
    const gap = t.f > 0 && G.fl[t.f - 1]?.m === 'roof' ? HOP : RIDE, go = t.t0 - now, first = t.f === 0, p = !first && go > 0 ? 1 - go / gap : 1, a = gap === HOP ? 0.45 : 0.36, b = a + (gap === HOP ? 0.3 : 0.13), showPast = past && !first && past.f === G.fl[t.f - 1] && p < b && now - past.at < 4200; let sy = 0; if (showPast && p > a) { const k = (p - a) / (b - a), z = k * k * (3 - 2 * k); sy = z * (L.h + 10); }
    if (t.fin) { building(L.x + (L.T * W) / 2, L.h - 6, Math.min(150, L.w * 0.18), L.h * 0.86, now); } else { if (showPast) sign(i, L.x, L.y + sy, L.T, now, { past }); if (!showPast || sy) sign(i, L.x, L.y + (showPast ? sy - L.h - 10 : 0), L.T, now); if (!showPast) card(t, now); }
    ui.lift(t, now, p, b, showPast && !sy);
    const oth = order(G.T).filter((k) => k !== i), hh = (L.rw * H) / W, top = 56 + oth.length * (hh + 21); if (!t.fin && L.h - top > 90) building(L.w - L.r - L.rw / 2, L.h - 8, L.rw * 0.3, L.h - top - 16, now, (L.rw * 0.35 - 7) / 1.65); oth.forEach((k, j) => { const y = 56 + j * (hh + 21), x = L.w - L.r - L.rw, q = G.T[k]; sign(k, x, y, L.rw / W, now, { mini: 1 }); if (q.fin || now < q.t0) { rr(x, y, L.rw, hh, 6); g.fillStyle = '#0d0824c0'; g.fill(); text(q.fin ? '登頂！' : '上樓中', x + L.rw / 2, y + hh / 2, 15); } text(`${q.fin ? '頂樓' : G.fl[floorOf(q)].no} ${q.m.map((z) => [...c.pl(z).name].slice(0, 2).join('')).join('＋')}`, x + L.rw / 2, y + hh + 10, 11.5, TC[k % 10], 'center', '#140c30'); });
  }
  /** 大螢幕和還沒上場的人：兩隊並排 */
function grid(now) {
    const cw = (c.tv ? L.w : L.w - 58) / 2, T = Math.min((cw - 16) / W, (L.h - 44) / H), y = 34, rest = L.h - y - T * H - 16, tall = rest > 170;
    c.g.T.forEach((t, i) => { const f = c.g.fl[floorOf(t)], x = i * cw + (cw - T * W) / 2, w = Math.min(cw * (tall ? 0.6 : 0.5), ((rest - 24) * W) / H); sign(i, x, y, T, now); text(`${t.fin ? '登頂！' : f.m === 'roof' ? f.no : `${f.no}　${title(f)}`}　${names(t)}`, x + (T * W) / 2, y - 16, Math.max(14, T * 0.5), TC[i % 10]); if (rest > 70 && !t.fin) card(t, now, i * cw + (cw - w) / 2, y + T * H + 10, w); });
    if (tall) building(cw, L.h - 8, 60, rest - 6, now);
  }
  const boom = []; function fire(now, dt) { if (Math.random() < dt * 2.6 && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const x = Math.random() * L.w, y = L.h * (0.1 + Math.random() * 0.4), col = TC[Math.floor(Math.random() * 7)]; for (let k = 0; k < 26; k++) { const a = (k / 26) * 6.283, v = 70 + Math.random() * 50; boom.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1.3, c: col }); } sound.noise(0.3, 0.08); } for (const p of boom) { p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 45 * dt; p.vx *= 0.985; g.globalAlpha = Math.max(0, Math.min(1, p.l)); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, 2.4, 0, 7); g.fill(); } g.globalAlpha = 1; while (boom.length && boom[0].l <= 0) boom.shift(); }

  // ---------- 畫面上的按鈕和字 ----------
  const keys = new Set(), KEY = { KeyA: [-1, 0, 0], KeyD: [1, 0, 0], KeyW: [0, -1, 0], KeyS: [0, 1, 0], ArrowLeft: [-1, 0, 1], ArrowRight: [1, 0, 1], ArrowUp: [0, -1, 1], ArrowDown: [0, 1, 1] };
  const kd = (e) => { if (KEY[e.code]) { keys.add(e.code); e.preventDefault(); } }, ku = (e) => keys.delete(e.code); addEventListener('keydown', kd); addEventListener('keyup', ku); // 用電腦測試時：WASD 和方向鍵
  function play() {
    const knobs = [0, 1].map(() => { const k = h('div.knob', h('i')); k.style.display = 'none'; return k; }), pads = [h('div.rp-pad'), h('div.rp-pad.r')], side = h('div.rp-side'), ttl = h('b'), dsc = h('span'), re = h('button.rp-re', { id: 'recut', onclick: () => { const t = c.g.T[myT()]; if (t && c.now() > t.t0) c.act({ k: 'cut', f: t.f, ep: t.ep, w: 'me' }); } }, '重綁'), big = h('div.rp-big'), msg = h('div.rp-msg'), clk = h('b.rp-clk.num');
    side.append(ttl, dsc, re); body.replaceChildren(cv, ...pads, ...knobs, side, big, msg, clk); const st = pads.map((p, k) => stick(p, knobs[k]));
    let two = null, one = 0, sig = '', bsig = '', mt = null;
    ui = { side, st, dual(d, e) { one = e; if (d === two) return; if (d) this.say('隊友離線，左右拇指各管一隻', 'bad', 3500); two = d; body.classList.toggle('two', d); }, input(e) { const s = two ? st[e] : st[0], v = { x: s.x, y: s.y }; for (const k of keys) { const q = KEY[k]; if (!two || q[2] === e) { v.x += q[0]; v.y += q[1]; } } return v; },
      say(s, cls = '', ms = 2200) { msg.replaceChildren(h('span' + (cls ? '.' + cls : ''), s)); clearTimeout(mt); mt = setTimeout(() => msg.replaceChildren(), ms); },
      lift(t, now, p, b, lit) {
        const f = c.g.fl[floorOf(t)], F = build(f), k = [t.f, t.fin].join(), wait = now < t.t0; if (k !== sig) { sig = k; ttl.replaceChildren(...cut(t.fin ? '登頂了！' : f.m === 'roof' ? '頂樓　' + c.g.fl.filter((x) => x.m === 'roof').map((x) => x.s[1]).join('') : `${f.no}　${title(f)}`)); dsc.replaceChildren(...cut(t.fin ? '等其他隊伍' : f.m === 'guide' ? '兩隻各站上一個插座' : rule(f))); re.style.display = t.fin || myT() < 0 ? 'none' : ''; }
        side.style.visibility = lit || c.tv || myT() < 0 ? 'hidden' : ''; const q = t.fin ? '' : lit ? 'lit' + t.f : wait && (p >= b || t.f === 0) && !(f.m === 'roof' && c.g.fl[t.f - 1]?.m === 'roof') ? 'in' + t.f : ''; if (q !== bsig) { bsig = q; big.className = 'rp-big' + (q ? ' on' : '') + (lit ? ' lit' : ''); big.replaceChildren(...(!q ? [] : lit ? [h('h2', '點亮！')] : [h('p', `${f.no}　${F.shop.n}`), h('h2', title(f)), h('p', cut(rule(f)))])); if (q.startsWith('in')) sound.go(); }
        const left = c.g.end - now, warn = c.g.rush && left < LAST + 500; clk.textContent = warn ? secs(left) : ''; clk.classList.toggle('hot', left < 10500); if (warn && secs(left) !== count) { count = secs(left); if (count <= 10 && count > 0) sound.tick(); }
      } };
    L = null; two = null; window.__live = { get me() { return me; }, st, ui, get F() { return me?.F; }, now: () => c.now(), ends, get L() { return L; }, past: () => past };
  }
  const pair = (t, i) => h('div.rp-pair', { style: { '--c': TC[i % 10] } }, h('div.rp-two', t.m.map((p) => h('span.av.hop', { svg: slimeSVG(c.pl(p).c, { hat: c.pl(p).hat, face: 'joy' }) }))), h('b', names(t)));
  function teams() {
    const i = myT(), t = c.g.T[i], mate = t?.m.find((p) => p !== c.you), ok = h('button.btn.key', { id: 'ok', onclick: () => { ok.disabled = true; ok.textContent = '等其他人…'; c.act({ k: 'ok' }); } }, '知道了'), clk = h('b.num'); teams.clk = clk;
    body.replaceChildren(h('div.rp-teams', h('div.rp-mine', t ? pair(t, i) : '', h('h2', t ? `你和${c.pl(mate).name}一隊` : c.tv ? '分隊' : '這場你先看'), h('p', !t ? (c.tv ? '兩人一隊，搶先點亮頂樓。' : '一場四個人，下一場你優先上場。') : c.s.players.find((p) => p.id === mate)?.bot ? '你站上插座不動，電腦隊友會把剩下的繞完。' : '一條繩子兩個人拉，記得坐近一點，用講的。'), t ? h('div.row', ok, clk) : clk), h('div.rp-foes', h('b', t ? '對手' : '上場的兩隊'), c.g.T.map((q, k) => (k === i ? null : pair(q, k))))));
  }
  function over() { const o = order(c.g.T), w = c.g.T[o[0]]; body.replaceChildren(cv, h('div.rp-end', h('h1', w.fin ? '點亮跨年燈！' : '時間到！'), o.slice(0, 5).map((k, n) => { const t = c.g.T[k]; return h('div.rp-rank' + (k === myT() ? '.me' : ''), { style: { '--c': TC[k % 10] } }, h('b.num', n + 1), h('span.rp-two', t.m.map((p) => h('span.av', { svg: slimeSVG(c.pl(p).c, { hat: c.pl(p).hat, face: n ? 'happy' : 'joy' }) }))), h('span.grow', names(t)), h('b', t.fin ? `${Math.floor((t.fin - c.g.go) / 60000)}:${String(Math.floor(((t.fin - c.g.go) % 60000) / 1000)).padStart(2, '0')}` : c.g.fl[floorOf(t)].no)); }))); L = null; if (o[0] === myT()) confetti(); sound.win(); }

  const unsharp = sharp(() => {}), stop = loop(() => { const t = performance.now(), dt = Math.min(0.05, (t - prev) / 1000); prev = t; if (dead || !c.g || !c.g.T) return; const now = c.now(); if (c.g.phase === 'team') { if (teams.clk) teams.clk.textContent = secs(c.g.until - now) || ''; return; } if (!ui && c.g.phase === 'play') return; layout(); if (!L.w) return; if (c.g.phase === 'play') control(now, dt); paint(now, dt); });
  const show = () => { const p = c.g?.phase; if (!p) return; if (p !== phase) { phase = p; if (p === 'team') teams(); else if (p === 'play') { ui = null; me = null; past = null; play(); } else over(); } else if (p === 'team' && teams.n !== c.g.T.map((t) => t.m.join()).join('/')) teams(); teams.n = c.g.T.map((t) => t.m.join()).join('/'); };
  return {
    update(x) { c = x; show(); },
    fast(f) { for (const [pid, d] of Object.entries(f)) { if (pid === c.you && !c.tv) continue; for (const e of [0, 1]) { const s = dec(d, e); if (s) gh.push({ [pid + '/' + e]: [d[0], s.x, s.y, s.t, pack(s.w), d[1], s.x, s.y] }); } } },
    event(m) {
      if (!c.g?.T || c.g.phase !== 'play' || !ui) return; const i = myT(), my = m.i === i, nm = (k) => names(c.g.T[k] || { m: [] });
      if (m.k === 'up') { if (my) { sound.ok(); sound.tone(1319, 0.4, 'triangle', 0.16, 0.2); buzz([30, 40, 60]); const F = me?.F; if (F?.path) for (const [x, y] of figure(F)) for (let k = 0; k < 7; k++) spark(x, y, F.c, 1, 7); } else if (i >= 0) sound.tone(988, 0.12, 'sine', 0.08); }
      if (m.k === 'fin') { ui.say(my ? '你們第一個登頂！' : `${nm(m.i)}登頂了，剩 45 秒！`, my ? 'good' : 'bad', 3200); sound.alarm(); if (my) confetti(); }
      if (m.k === 'cut' && my && m.w !== 'me') ui.say(m.w === 'hot' ? '燒斷了！' : `${c.pl(m.pid).name}來了，繩子重綁`, m.w === 'hot' ? 'bad' : 'good'); if (m.k === 'cut' && my && m.w === 'me' && m.pid !== c.you) ui.say(`${c.pl(m.pid).name}重綁了繩子`);
    },
    destroy() { dead = true; stop(); unsharp(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); if (window.__live?.ui === ui) delete window.__live; },
  };
}
