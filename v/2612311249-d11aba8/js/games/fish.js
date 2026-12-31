// 史萊姆拉大網的手機畫面。左半邊滑動移網角，右半邊按下去就是拉。
import { h, slimeSVG, sound, buzz, loop, confetti, COLORS } from '../ui.js';
import { bar, secs } from './common.js';
import { Ghosts, img, draw, canvas, stick, lite } from '../live.js';
import { figure, ACT } from '../body.js';
import { effects, camera, mood } from '../fx.js';
import { music } from '../music.js';
import { H, FISH, LEGS, ROUTE, shoal, at, layout, clampTip, ring, inside, sway, kingAt, kingPts, cues } from '../engine/games/fish-sea.js';
import { LV, mult, INTRO, LOCK, LUNGE } from '../engine/games/fish.js';
import { FIN, JAW, PROP, SCENE, BITS } from './fish-art.js';
import { Scene, SIZE } from './fish-scene.js';

const INK = '#2c2145', FONT = '"Chiron GoRound TC",sans-serif', TOP = 1.9, TALL = 11.8;
const ease = (k) => 1 - (1 - k) ** 3, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const LOOT = { gold: ['10 秒內賺的錢加倍！', '#ffd93b'], glue: ['拿到膠帶，下次網子不會破', '#8dfff0'], bait: ['拿到魚餌，很多魚要來了！', '#ffb9c9'] }, BADN = { pf: '河豚刺破網子！', lg: '漂流木勾破網子！' };
const isle = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V6M5 12l7-7 7 7"/></svg>';

export default function fish(root, c0) {
  let c = c0, prev = performance.now(), me = null, my = null, S = 30, ox = 0, oy = 0, hold = null, sentAt = 0, sent = '', atAt = 0, atWas = '', sew = 0, sewAt = 0, sewN = 0, fly = [], msgs = [], tags = {}, lift = [], net = null, ink = null, legKey = '', cur = null, fade = 0, warm = 0, slip = {}, dripAt = 0, fell = false, mine = {}, beatFx = 0, thrash = 0, kpos = null, chomp = null, fogc = null, moved = false, quake = 0, shown = 0, boom = 0, lastCue = -1, tub = 0;
  const gh = new Ghosts(110), money = h('b.num'), stars = h('div.fstars', h('i'), h('em', '★'), h('em', '★'), h('em', '★')), combo = h('span.fcombo'), chips = h('div.fchips'), prog = h('div.fprog', ROUTE.map(() => h('i', h('b')))), hud = h('div.fhud', money, stars, prog, combo, chips);
  const box = h('div.fbox'), knob = h('div.knob', h('i')), padL = h('div.fpad.l', knob), btn = h('div.fpull', h('i', { svg: isle }), h('b', '拉！')), padR = h('div.fpad.r', { id: 'pull' }, btn), over = h('div.fover'), ban = h('div.fban'); knob.style.display = 'none';
  const wrap = h('div.fw', box, hud, padL, padR, ban, over); root.append(wrap); const cv = canvas(box), v = stick(padL, knob), sc = new Scene(cv), eff = effects(140), cam = camera(); if (c.tv) { padL.remove(); padR.remove(); }

  // ---------- 座標和共用 ----------
  const X = (x) => ox + x * S, Y = (y) => oy + y * S, slots = () => layout(c.g.ps.length), idx = () => c.g.ps.indexOf(c.you), out = (p) => c.g.out[p] > c.now();
  const tipOf = (i, now) => { const p = c.g.ps[i], s = slots()[i]; if (p === c.you && me) return [me.x, me.y]; const o = p && gh.at(p, now); return o ? clampTip(s, o[0], o[1]) : [s.x, s.y]; };
  const tips = (now) => slots().map((_, i) => tipOf(i, now)), poly = (t) => ring(slots(), t, (i) => c.g.ps[i] && out(c.g.ps[i]));
  const say = (text, color = '#fff', o = {}) => { msgs = msgs.filter((m) => m.slot !== (o.slot || 0)); msgs.push({ text, color, t: performance.now(), ms: 1300, size: 1.25, slot: 0, ...o }); };
  const tag = (p, text, color, ms = 1500, big = false) => { tags[p] = { text, color, t: performance.now(), ms, big }; };
  const burst = (x, y, c, n = 10, sp = 5) => eff.drip(X(x), Y(y), { s: S * (0.55 + sp * 0.09), n, c, wide: 4.4 });
  /** 水花：往上噴的水滴加一圈水波。沿著網子邊緣濺起；k 是大小 */
  const WET = ['#8fdcff', '#d6f5ff', '#ffffff', '#5cc3f5'], wet = (x, y, s, n) => { eff.drip(X(x), Y(y), { s: S * s * 2.5, n, c: WET, wide: 1.5 }); eff.ring(X(x), Y(y), { s: S * s, c: '#e9fbff', flat: 0.4, l: 0.55 }); };
  const spray = (ring0, k) => ring0.forEach((q, i) => { const r = ring0[(i + 1) % ring0.length]; wet(q[1], q[2], 0.8 * k, 6); wet((q[1] + r[1]) / 2, (q[2] + r[2]) / 2, k, 9); });
  const trip = (p, big) => { if (!out(p)) slip[p] = { t: performance.now(), ms: big ? 1500 : 620, big }; };
  const K = () => c.g.king, fight = () => c.g.phase === 'king' && K()?.st === 'fight', beats = () => cues(K().seed, K().rage);

  // ---------- 拉 ----------
  function press() {
    const g = c.g, now = c.now(); hold = now; if (!c.in || !g || !me) return; btn.classList.add('on');
    if (fight()) return hit(now);
    if (g.torn) { sew++; sewN++; sound.tone(500 + (sewN % 5) * 60, 0.05, 'triangle', 0.14); buzz(12); btn.animate([{ transform: 'scale(.9)' }, { transform: 'none' }], 90); return; }
    if (!['run', 'king'].includes(g.phase)) return; if (out(c.you)) return void sound.noise(0.1, 0.12); if (now < g.netAt) { sound.tone(170, 0.07, 'square', 0.06); return; } if (my?.n === g.n) return;
    my = { n: g.n, t: now }; c.act({ k: 'pull', n: g.n, t: Math.round(now), x: +me.x.toFixed(2), y: +me.y.toFixed(2) }); sound.tone(230, 0.16, 'sawtooth', 0.12, 0, 420); sound.noise(0.12, 0.12); buzz(30);
  }
  const release = () => { hold = null; btn.classList.remove('on'); };
  padR.addEventListener('pointerdown', (e) => { e.preventDefault(); try { padR.setPointerCapture(e.pointerId); } catch { /* 合成事件 */ } press(); }); for (const t of ['pointerup', 'pointercancel']) padR.addEventListener(t, release);
  const key = (i) => K().rage + '/' + i;
  function hit(now) { // 魚王節拍：離哪一拍最近就算哪一拍，太早太晚都算沒中
    const L = beats(), e = LV[c.g.lv].beat; let j = -1, d = 620; L.forEach((q, i) => { const x = Math.abs(now - K().t - q[0]); if (q[1] === 'p' && !mine[key(i)] && x < d) { d = x; j = i; } }); if (j < 0) return; const dt = now - K().t - L[j][0], ok = Math.abs(dt) <= e; mine[key(j)] = ok ? 1 : 2; c.act({ k: 'cue', i: j, ok: ok ? 1 : 0 });
    beatFx = performance.now(); if (ok) { say('準！', '#8dff9a', { ms: 500, slot: 2 }); sound.tone(300, 0.2, 'triangle', 0.3, 0, 620); buzz(35); quake = 6; } else { say(dt < 0 ? '太早' : '太晚', '#ffb3bd', { ms: 600, slot: 2 }); sound.tone(180, 0.12, 'square', 0.1); }
  }
  function holds(now) { // 掙扎時要一直按著
    beats().forEach((q, i) => { if (q[1] !== 'h' || mine[key(i)]) return; const a = K().t + q[0], b = a + q[2]; if (now < b - 90) { if (hold == null && now > a + 380 && !mine['x' + key(i)]) { mine['x' + key(i)] = 1; say('按住不要放！', '#ff8d9b', { ms: 600, slot: 2 }); } return; } mine[key(i)] = 1; const ok = hold != null && hold < a + 420 && !mine['x' + key(i)]; if (now < b + 600) c.act({ k: 'cue', i, ok: ok ? 1 : 0 }); if (ok) { say('撐住了！', '#8dff9a', { ms: 600, slot: 2 }); sound.ok(); } });
  }

  // ---------- 每格更新 ----------
  function step(dt, now) {
    const g = c.g, i = idx(); if (i < 0) { me = null; return; } const s = slots()[i]; if (!me || me.n !== g.ps.length) me = { n: g.ps.length, x: s.x, y: s.y };
    if (v.on && (v.x || v.y)) { const q = Math.hypot(v.x, v.y), k = q > 1 ? 1 / q : 1; me.x += v.x * k * 5.4 * dt; me.y += v.y * k * 5.4 * dt; if (q > 0.5) moved = true; }
    if (g.phase === 'run' && LEGS[g.leg].sway) { const w = sway((now - g.t0) / 1000, i); me.x += w[0] * dt; me.y += w[1] * dt; } [me.x, me.y] = clampTip(s, me.x, me.y);
    const t = performance.now(), z = me.x.toFixed(2) + ',' + me.y.toFixed(2); if (t - sentAt > (z !== sent ? 80 : 700)) { sentAt = t; sent = z; c.fast([Math.round(now), +me.x.toFixed(2), +me.y.toFixed(2)]); }
    if (t - atAt > 700 && z !== atWas && g.phase === 'run') { atAt = t; atWas = z; c.act({ k: 'at', x: +me.x.toFixed(2), y: +me.y.toFixed(2) }); }
    if (sew && t - sewAt > 150) { c.act({ k: 'sew', n: sew }); sew = 0; sewAt = t; } if (my && (now - my.t > 2200 || my.n < g.n)) my = null; if (fight()) holds(now);
    const k = g.shark; if (k) { if (k.pid === c.you) { if (now > k.t0 + LOCK && !k.lk && mine.sk !== k.id) { mine.sk = k.id; mine.lk = [me.x, me.y]; } if (now > k.t0 + LUNGE && mine.sk === k.id && mine.done !== k.id) { mine.done = k.id; c.act({ k: 'bit', id: k.id, ok: Math.hypot(me.x - mine.lk[0], me.y - mine.lk[1]) > 1.5 ? 1 : 0 }); } } }
  }

  // ---------- 畫 ----------
  const rr = (g, x, y, w, hh, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, hh, r) : g.rect(x, y, w, hh); };
  const word = (g, t, x, y, px, col = '#fff', w = px * 0.24, line = INK) => { g.font = `900 ${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = line; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
  function scenery(g, w, hh, now, T) { // 底圖先存好再換段；下一段在換段前就先畫起來放
    const G = c.g, leg = G.leg, t = now / 1000, ok = sc.ready(leg), nx = G.next ? [G.next] : ROUTE[G.z + 1] || []; cur ||= leg; let k = 1;
    if (cur !== leg && ok) { fade ||= T; k = cl((T - fade) / 1400); if (k >= 1) { cur = leg; fade = 0; sc.only([leg, ...nx]); } }
    sc.back(g, w, hh, t, cur); if (cur !== leg && ok) sc.back(g, w, hh, t, leg, k); sc.drift(g, w, t, ok ? leg : cur);
    if (cur === leg && ok && T > warm && (G.phase !== 'run' || now > G.until - 5000)) { warm = T + 120; sc.n = 0; nx.every((l) => sc.ready(l)); }
    if (LEGS[leg].sway) sc.surge(g, w, t);
  }
  function drawNet(g, V, now, G) { // V：[編號, x, y, 高度]
    if (V.length < 3) return; const P = V.map((q) => [X(q[1]), Y(q[2] - q[3] * 1.15)]), N = P.length, up = Math.max(...V.map((q) => q[3])), air = lite() ? 0 : cl((up - 0.62) / 0.4), ready = now >= G.netAt || up > 0.15, mx = P.reduce((s, z) => s + z[0], 0) / N, my2 = P.reduce((s, z) => s + z[1], 0) / N, mid = P.map((p, i) => { const q = P[(i + 1) % N], cx = (p[0] + q[0]) / 2, cy = (p[1] + q[1]) / 2; return [cx + (mx - cx) * 0.07, cy + (my2 - cy) * 0.07]; }), path = () => { g.beginPath(); g.moveTo(P[0][0], P[0][1]); P.forEach((p, i) => { const q = P[(i + 1) % N]; g.quadraticCurveTo(mid[i][0], mid[i][1], q[0], q[1]); }); g.closePath(); };
    if (up > 0.15) { g.fillStyle = 'rgba(8,16,48,.26)'; g.beginPath(); V.forEach((q, i) => (i ? g.lineTo(X(q[1] + 0.2), Y(q[2] + 0.3)) : g.moveTo(X(q[1] + 0.2), Y(q[2] + 0.3)))); g.fill(); }
    const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    if (air < 1) { path(); g.globalAlpha = (1 - air) * (ready ? 1 : 0.4); g.fillStyle = sc.mesh(g, x0, y0); g.fill(); } if (air > 0) { path(); g.globalAlpha = air * 0.19; g.fillStyle = '#fff'; g.fill(); } g.globalAlpha = 1; g.lineCap = 'round';
    if (air > 0) { // 離開水面：網子往下垂成一個袋子
      const bx = mx, by = my2 + S * 0.55 * air, at2 = (i, k) => { const p = P[i], q = P[(i + 1) % N], m = mid[i], a = 1 - k; return [a * a * p[0] + 2 * a * k * m[0] + k * k * q[0], a * a * p[1] + 2 * a * k * m[1] + k * k * q[1]]; }, pts = []; for (let i = 0; i < N; i++) for (let k = 0; k < 5; k++) pts.push(at2(i, k / 5)); const n = pts.length, knot = (i, j) => { const [x, y] = pts[((i % n) + n) % n], k = (j / 7) ** 0.85 * 0.94; return [x + (bx - x) * k, y + (by - y) * k + S * 0.7 * k * (1 - k)]; }; g.globalAlpha = air; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = Math.max(1.2, S * 0.05); g.beginPath();
      for (let i = 0; i < n; i++) for (const d2 of [1, -1]) for (let j = 0; j <= 6; j++) { const q = knot(i + j * d2, j); j ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.stroke(); g.globalAlpha = 1;
    }
    if (G.torn) { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, k = 1 - cl((G.torn.got + sew) / G.torn.need), r = S * (0.6 + 1.5 * k); g.fillStyle = 'rgba(10,20,50,.6)'; g.strokeStyle = '#ff5b6e'; g.lineWidth = S * 0.1; g.beginPath(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * 6.283, q = r * (i % 2 ? 0.75 : 1.1); g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.75); } g.closePath(); g.fill(); g.stroke(); }
    g.globalAlpha = ready ? 1 : 0.45; g.lineJoin = 'round'; path(); g.strokeStyle = INK; g.lineWidth = S * 0.21; g.stroke(); g.strokeStyle = G.gold > now ? '#ffd93b' : '#fff3d6'; g.lineWidth = S * 0.13; g.stroke(); if (!lite()) { g.strokeStyle = G.gold > now ? '#e08c00' : '#c79a62'; g.lineWidth = S * 0.12; g.setLineDash([S * 0.05, S * 0.13]); g.stroke(); g.setLineDash([]); }
    P.forEach((p, i) => { const q = P[(i + 1) % N], m = mid[i]; for (const k of [0.33, 0.67]) { const a = 1 - k, x = a * a * p[0] + 2 * a * k * m[0] + k * k * q[0], y = a * a * p[1] + 2 * a * k * m[1] + k * k * q[1]; sc.put(g, sc.pic('cork', BITS.cork, '0 0 100 100', 0.42), x, y); } }); g.globalAlpha = 1; // 浮球
  }
  /** 畫一條魚。wag 是尾巴擺多大，水裡的魚下面有影子 */
  const one = (g, k, x, y, sz, rot = 0, a = 1, wag = 0, wet = 1) => sc.fish(g, k, X(x), Y(y), sz, rot, a, wag, wet), SWIM = new Set(['sp', 'mk', 'gl', 'sq', 'tn', 'gd']);
  function paint(now, dt) {
    const g = cv.g, w = cv.w, hh = cv.h, G = c.g; if (!w) return; const T = cam.clock(performance.now()), leg = G.leg; S = Math.min(w / 20.5, hh / TALL); ox = w / 2 - 9.2 * S; oy = (hh - TALL * S) / 2 + TOP * S; sc.size(S, ox, oy);
    g.save(); cam.begin(g, w, hh, T); if (quake > 0) { g.translate((Math.random() - 0.5) * quake, (Math.random() - 0.5) * quake); quake = Math.max(0, quake - dt * 26); } scenery(g, w, hh, now, T);
    const u = (now - G.t0) / 1000, fog = LEGS[leg].fog && G.phase === 'run', tp = tips(now), ring0 = poly(tp), gone = new Set(G.got); for (const f of fly) gone.add(f.id);
    // 有人拉了、還沒收網：網裡的魚開始掙扎
    const pulled = new Set(G.pull?.w || []); if (my && my.n === G.n) pulled.add(c.you); const auto = pulled.size > 0, mad = auto && !fight() && ring0.length > 2;
    // 魚
    const list = G.phase === 'run' ? shoal(G.seed, leg, G.bait) : [], glow = []; for (const f of list) {
      if (f.t > u) break; if (gone.has(f.id)) continue; const a = at(f, u); if (!a || a[0] < -5) continue; let z = SIZE[f.k], [x, y] = a, wag = SWIM.has(f.k) ? Math.sin(now / 95 + f.id * 1.7) * 0.32 : 0, rot = f.k === 'ch' || f.k === 'lg' ? Math.round(Math.sin(now / 260 + f.id) * 2) * 0.03 : 0; if (f.k === 'jl' || f.k === 'pf') z *= 1 + Math.sin(now / 230 + f.id) * 0.06; if (f.k === 'gl' && fog) glow.push([f, a]);
      if (mad && a[2] <= 0 && f.k !== 'ch' && f.k !== 'lg' && inside(ring0, x, y)) { x += Math.sin(T / 21 + f.id * 2) * 0.13; y += Math.cos(T / 17 + f.id * 3) * 0.12; rot += Math.sin(T / 26 + f.id) * 0.45; wag *= 2.4; if (Math.random() < dt * 5) eff.drip(X(x), Y(y - 0.2), { s: S * 0.8, n: 2 }); }
      if (a[2] > 0) { g.fillStyle = 'rgba(10,20,50,.25)'; g.beginPath(); g.ellipse(X(x), Y(y), S * 0.5, S * 0.16, 0, 0, 7); g.fill(); one(g, f.k, x, y - a[2] * 1.5, z * 1.12, Math.cos(f.p + u) * 0.3 - 0.1, 1, wag * 1.6, 0); continue; }
      one(g, f.k, x, y, z, rot, 1, wag); if (FISH[f.k].bad) { sc.warn(g, f.k, X(x), Y(y)); }
    }
    // 魚王
    const up = fight() || G.phase === 'land'; if (G.king && G.phase !== 'run' && !up) king(g, now, T, ring0);
    // 網子：每一角的高度
    tp.forEach((_, i) => { const p = G.ps[i], hold2 = fight() && !out(p); let to = p ? (pulled.has(p) ? 0.55 : 0) : auto ? 0.55 : 0; if (hold2) to = 0.35 + Math.sin(T / 90 + i) * 0.06 + (T - beatFx < 220 ? 0.3 : 0); if (net) { const q = (T - net.t) / 1000, m = net.miss.includes(p) ? 0.12 : 1; to = q < 0.44 ? 1.5 * m : 0; if (q >= 0.44 && !fell) { fell = true; spray(ring0, 0.6); } } if (G.phase === 'land' && G.won) to = 1; lift[i] = (lift[i] || 0) + (to - (lift[i] || 0)) * Math.min(1, dt * (to > (lift[i] || 0) ? 17 : 11)); }); if (net && T - net.t > 900) net = null;
    if (G.phase !== 'land' || G.won) drawNet(g, ring0.map((q) => [...q, lift[q[0]] || 0]), now, G); if (up && G.king) king(g, now, T, ring0); // 被網住的魚王畫在網子上面，看得清楚牠在掙扎
    if (Math.max(...lift) > 0.5 && T > dripAt && ring0.length > 2) { dripAt = T + 55; const q = ring0[(Math.random() * ring0.length) | 0], r = ring0[(Math.random() * ring0.length) | 0], k = Math.random(); eff.drip(X(q[1] + (r[1] - q[1]) * k), Y(q[2] + (r[2] - q[2]) * k - (lift[q[0]] || 0) * 0.8), { s: S * 0.75, n: 2, dir: Math.PI / 2 }); }
    // 撈到的魚：先在離水的網子裡亂跳，再飛進木盆
    const TX = Math.max(-1.1, 1.55 - ox / S), TY = 4.1, HOP = 430, high = lift.length ? lift.reduce((s, q) => s + q, 0) / lift.length : 0; fly = fly.filter((f) => T - f.t < f.d + 380); for (const f of fly) {
      const e = T - f.t; if (f.lost) { const k = cl(e / f.d); if (e >= 0) one(g, f.k, f.x + f.vx * k, f.y + f.vy * k - 4 * k * (1 - k) * 1.3, SIZE[f.k] * (1 - k * 0.3), k * 5, 1 - k * 0.8, Math.sin(T / 40) * 0.5, 0); continue; }
      const b = cl((e - HOP) / (f.d - HOP)); if (b >= 1) { if (!f.in) { f.in = 1; tub = T; eff.drip(X(TX), Y(TY - 0.2), { s: S * 1.3, n: 4, c: WET, wide: 1.6 }); if (f.i < 14) sound.tone(520 + f.i * 45, 0.07, 'triangle', 0.13); } continue; }
      const q = ease(cl(e / 200)), hx = f.x + (f.cx - f.x) * 0.34 * q, hy = f.y + (f.cy - f.y) * 0.34 * q - (b > 0 ? f.up : (f.up = high * 1.1)) - Math.abs(Math.sin(e / 62 + f.i * 1.3)) * 0.55 * q * (1 - b), x = hx + (TX - hx) * b, y = hy + (TY - 0.6 - hy) * b - 4 * b * (1 - b) * 2.4;
      one(g, f.k, x, y, SIZE[f.k] * (1 - b * 0.35), Math.sin(T / 34 + f.i * 2) * 0.75 * (1 - b) - b * 4, 1, Math.sin(T / 28 + f.i) * 0.6, 0); if (b > 0 && Math.random() < dt * 14) eff.drip(X(x), Y(y), { s: S * 0.55, n: 1 });
    }
    // 裝魚的木盆
    const full = Math.sqrt(cl(G.money / G.stars[2])), jump = T - tub < 260 ? Math.sin(((T - tub) / 260) * Math.PI) : 0, ty = Y(TY) + Math.sin(T / 600) * S * 0.06 - jump * S * 0.12; sc.tub(g, 'back', X(TX), ty); for (let i = 0; i < Math.round(full * 9); i++) one(g, ['mk', 'sp', 'gd', 'sq', 'mk', 'gl', 'tn', 'gd', 'mk'][i], TX - 0.68 + (i % 4) * 0.45, (ty - oy) / S - 0.1 - Math.floor(i / 4) * 0.35 + Math.sin(T / 300 + i) * 0.03 - jump * (i % 3) * 0.08, 1.05, -0.9 + ((i * 7) % 5) * 0.25, 1, Math.sin(T / 210 + i * 2) * 0.3, 0); sc.tub(g, 'front', X(TX), ty);
    if (fog) mist(g, w, hh, T, cl(u / 1.5) * cl((G.until - now) / 1200)); g.globalAlpha = 0.9; for (const [f, a] of glow) { g.fillStyle = 'rgba(255,250,160,.35)'; g.beginPath(); g.arc(X(a[0]), Y(a[1]), S * (0.75 + Math.sin(now / 160 + f.id) * 0.1), 0, 7); g.fill(); one(g, 'gl', a[0], a[1], SIZE.gl, 0, 0.8, Math.sin(now / 95 + f.id) * 0.32, 0); } g.globalAlpha = 1;
    shark(g, now, T, tp); for (const y of [-0.42, H - 0.36]) sc.raft(g, X(2.9), Y(y), T / 1000); faces(G); people(g, now, T, tp, pulled, full);
    // 水花、天氣、大字
    eff.draw(g, dt); sc.air(g, w, hh, now / 1000, leg); mood(g, w, hh, { dark: 0.26, a: 0.12 }); cam.end(g);
    if (G.phase === 'king' && G.king) kingHud(g, now); if (fight()) lane(g, w, now, T); g.restore(); msgs = msgs.filter((m) => T - m.t < m.ms); for (const m of msgs) { const e = T - m.t, k = cl(e / 140), z = m.size * S * (0.6 + 0.4 * k + 0.25 * Math.sin(k * 3.14)); const my1 = m.y ? Y(m.y) : m.slot === 2 ? Y(7.4) : Y(G.phase === 'king' ? 3.9 : 3.4); g.globalAlpha = cl((m.ms - e) / 220); word(g, m.text, w / 2, my1, z, m.color); if (m.sub) word(g, m.sub, w / 2, my1 + z * 0.95, z * 0.58, '#fff'); g.globalAlpha = 1; }
    if (ink) { const e = T - ink.t; if (e > 4200) ink = null; else { g.globalAlpha = cl((4200 - e) / 900) * 0.96; g.fillStyle = '#171029'; for (const b of ink.b) { const r = b[2] * hh * cl(e / 130), y = b[1] * hh + (e / 4200) * hh * 0.14; g.beginPath(); g.ellipse(b[0] * w, y, r, r * 0.86, 0, 0, 7); g.fill(); g.fillRect(b[0] * w - r * 0.2, y, r * 0.34, r * (1 + e / 1700)); g.beginPath(); g.arc(b[0] * w - r * 0.03, y + r * (1 + e / 1700), r * 0.17, 0, 7); g.fill(); } g.globalAlpha = 1; } }
  }
  function mist(g, w, hh, T, k) { // 起霧：整片蓋住，只在自己的網角挖一個洞。直播畫面只露出每個人的網角，看不清楚魚在哪，免得玩家看螢幕就好、不用喊
    const q = 0.5, W = Math.round(w * q), Hh = Math.round(hh * q); fogc ??= document.createElement('canvas'); if (fogc.width !== W || fogc.height !== Hh) { fogc.width = W; fogc.height = Hh; } const f = fogc.getContext('2d'); f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, W, Hh); f.fillStyle = 'rgba(176,196,204,.97)'; f.fillRect(0, Y(-0.1) * q, W, (Y(H + 0.1) - Y(-0.1)) * q); for (let i = 0; i < 9; i++) { f.fillStyle = `rgba(214,228,233,${0.18 + (i % 3) * 0.07})`; f.beginPath(); f.ellipse((((i * 173 - T * 0.012 * (1 + (i % 3) * 0.4)) % (W + 160)) + W + 160) % (W + 160) - 80, Y(((i * 2.3) % 9)) * q, 70 + (i % 4) * 22, 16 + (i % 3) * 7, 0, 0, 7); f.fill(); }
    f.globalCompositeOperation = 'destination-out'; for (const p of c.tv ? tips(c.now()).map(([a, b]) => ({ x: a, y: b, r: 1.7 })) : me ? [me] : []) { const x = X(p.x) * q, y = Y(p.y) * q, r = S * (p.r || 3.7) * q, a = f.createRadialGradient(x, y, r * 0.55, x, y, r); a.addColorStop(0, '#000'); a.addColorStop(1, 'transparent'); f.fillStyle = a; f.beginPath(); f.arc(x, y, r, 0, 7); f.fill(); } g.globalAlpha = k; g.drawImage(fogc, 0, 0, w, hh); g.globalAlpha = 1;
  }
  const dirs = {}, body = {}, tiny = document.createElement('canvas').getContext('2d'), known = {}, soon = [];
  /** 換表情的圖第一次用才載入，會空一格沒有頭。每個人的表情先排隊載好，一格一張 */
  const faces = (G) => { for (const p of G.ps) { const P = c.pl(p), k = P && P.c + '/' + P.hat; if (!P || known[p] === k) continue; known[p] = k; for (const [f, d] of [['happy', 'r'], ['joy', 'r'], ['dead', 'r'], ['panic', 'r'], ['joy', 'd'], ['worry', 'd'], ['dead', 'd'], ['happy', 'd'], ['sleep', 'r']]) soon.push([p, f, d]); } const q = soon.shift(); if (q) figure(tiny, c.pl(q[0]), { x: 0, y: 0, s: 1, t: 0, act: 'idle', st: {}, face: q[1], dir: q[2], bare: 1 }); };
  function people(g, now, T, tp, pulled, full) {
    const G = c.g, L = slots(); L.forEach((s, i) => {
      const p = G.ps[i], [x, y] = tp[i], P = p && c.pl(p), on = p && P.on !== false, dead = p && out(p), col = p ? COLORS[P.c] : '#a87144', fx = s.cx + (x - s.cx) * 0.45, fy = s.up ? 0.2 : H + 0.38, bob = Math.sin(T / 420 + i) * 0.05, hx = fx, hy = fy - 0.75, l = lift[i] || 0, ty = y - l * 1.15, mine2 = p === c.you && !c.tv;
      // 繩子和網角
      g.strokeStyle = INK; g.lineWidth = S * 0.2; g.lineCap = 'round'; const rope = () => { g.beginPath(); g.moveTo(X(hx), Y(hy)); g.quadraticCurveTo(X((hx + x) / 2), Y((hy + ty) / 2 + 0.35 * (1 - l)), X(x), Y(ty)); g.stroke(); }; if (!dead && !p) { rope(); g.strokeStyle = '#e6bd8b'; g.lineWidth = S * 0.11; rope(); }
      const corner = () => { if (G.phase === 'land' && !G.won) return; if (mine2 && !dead) { const r = S * (0.62 + Math.sin(T / 200) * 0.06); g.strokeStyle = '#fff'; g.lineWidth = S * 0.09; g.beginPath(); g.arc(X(x), Y(ty), r, 0, 7); g.stroke(); if (!moved && G.z === 0) { g.fillStyle = '#fff'; for (let a = 0; a < 4; a++) { g.save(); g.translate(X(x), Y(ty)); g.rotate((a * Math.PI) / 2); const q = S * (0.95 + 0.12 * Math.sin(T / 160)); g.beginPath(); g.moveTo(q + S * 0.32, 0); g.lineTo(q, -S * 0.24); g.lineTo(q, S * 0.24); g.fill(); g.restore(); } } }
      if (!dead) { g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = S * 0.09; g.beginPath(); g.arc(X(x), Y(ty), S * 0.33, 0, 7); g.fill(); g.stroke(); g.strokeStyle = INK; g.lineWidth = S * 0.05; g.beginPath(); g.arc(X(x), Y(ty), S * 0.39, 0, 7); g.stroke(); } }; corner();
      if (!p) { g.fillStyle = '#8a5a33'; g.strokeStyle = INK; g.lineWidth = S * 0.08; rr(g, X(fx - 0.28), Y(fy - 1.1), S * 0.56, S * 1.2, S * 0.2); g.fill(); g.stroke(); return; }
      // 沒跟上：被繩子拖著滑倒，趴著冒星星，再彈起來
      let sl = slip[p]; if (sl && (T - sl.t > sl.ms || dead || G.phase === 'land')) { delete slip[p]; sl = null; } let rot = 0, dx = 0, down = 0; const side = x >= fx ? 1 : -1; if (sl) { const e = (T - sl.t) / sl.ms; if (sl.big) { const a = ease(cl(e / 0.2)), b = cl((e - 0.7) / 0.3), back2 = b ? 1 - (1 + 2.7 * (b - 1) ** 3 + 1.7 * (b - 1) ** 2) : 1; rot = side * 1.42 * a * back2; dx = side * 1.15 * a * (1 - ease(b)); down = b ? 0 : a; if (e > 0.12 && !sl.hit) { sl.hit = 1; eff.dust(X(fx + side * 1.4), Y(fy), { s: S * 1.1, n: 6 }); wet(fx + side * 1.7, fy + (s.up ? 0.75 : -0.5), 0.9, 9); if (p === c.you) { sound.noise(0.18, 0.25); buzz(60); } } } else { const a = Math.sin(Math.min(1, e) * Math.PI); rot = side * 0.5 * a; dx = side * 0.35 * a; } }
      const win = G.phase === 'land' && G.won, lose = G.phase === 'land' && !G.won, face = !on ? 'sleep' : dead || down ? 'dead' : sl ? 'panic' : win ? 'joy' : G.phase === 'land' ? 'worry' : pulled.has(p) || l > 0.8 ? 'joy' : fight() ? 'panic' : 'happy', hop = win ? Math.abs(Math.sin(T / 170 + i)) * 0.7 : l * 0.16, jig = dead ? Math.sin(T / 22) * 0.06 : 0, sz = 1.75;
      if (Math.abs(x - fx) > 0.35) dirs[i] = x > fx ? 'r' : 'l'; const px = X(fx + jig + dx), py = Y(fy + 0.1 - (win || sl ? 0 : hop) + bob * 0.4), hard = pulled.has(p) || l > 0.5 ? 1 : fight() ? 0.8 : 0.12;
      if (sl) { const hx2 = px + side * S * (0.5 + Math.abs(rot) * 0.75), hy2 = py - S * (0.95 - Math.abs(rot) * 0.42), str = () => { g.beginPath(); g.moveTo(hx2, hy2); g.quadraticCurveTo((hx2 + X(x)) / 2, (hy2 + Y(ty)) / 2 + S * 0.3 * (1 - down), X(x), Y(ty)); g.stroke(); }; g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = S * 0.2; str(); g.strokeStyle = '#e6bd8b'; g.lineWidth = S * 0.11; str(); corner(); }
      figure(g, P, { x: px, y: py, s: S * sz * 1.13, t: T + i * 130, act: win ? (ACT.win ? 'win' : 'joy') : lose && ACT.lose ? 'lose' : dead || sl ? 'stuck' : 'pull', k: dead || sl ? 1 : hard, rot, dir: win || lose || dead ? 'd' : sl ? (side > 0 ? 'r' : 'l') : (dirs[i] ||= 'r'), at: [X(x) - px, Y(ty) - py], st: (body[i] ||= {}), face, wear: 'vest', bare: 1, mid: dead || win || sl || (lose && ACT.lose) ? null : (a, b) => { // 繩子：從後手、前手拉到網角
        const string = () => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.quadraticCurveTo((b[0] + X(x)) / 2, (b[1] + Y(ty)) / 2 + S * 0.35 * (1 - l), X(x), Y(ty)); g.stroke(); }; g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = S * 0.2; string(); g.strokeStyle = '#e6bd8b'; g.lineWidth = S * 0.11; string(); corner(); } }); if (down) for (let q = 0; q < 3; q++) { const a = T / 190 + q * 2.1; sc.put(g, sc.pic('dizzy', BITS.dizzy, '0 0 100 100', 0.42), px + side * S * 1.35 + Math.cos(a) * S * 0.62, py - S * 0.95 + Math.sin(a) * S * 0.2); } if (dead) word(g, '⚡', X(fx + 0.8), Y(fy - 1.3), S * 0.6, '#ffe94a');
      const nm = [...P.name].slice(0, 6).join(''); word(g, mine2 ? '你' : nm, X(fx), s.up ? Y(fy + 0.36) : Y(H + 0.66), Math.max(11, S * 0.44), mine2 ? '#ffe94a' : '#fff', Math.max(3, S * 0.14));
      const q = tags[p]; if (q) { const e = T - q.t; if (e > q.ms) delete tags[p]; else { const z = Math.max(12, S * (q.big ? 0.62 : 0.5)), pop = cl(e / 120); g.font = `900 ${z}px ${FONT}`; const tw = g.measureText(q.text).width + z * 0.9, bx = cl(X(fx), tw / 2 + 4, cv.w - tw / 2 - 4), by = s.up ? Y(fy + 1.18) : Y(fy - 2.35); g.globalAlpha = cl((q.ms - e) / 200) * pop; g.fillStyle = q.color; g.strokeStyle = INK; g.lineWidth = 2.5; rr(g, bx - tw / 2, by - z * 0.75, tw, z * 1.5, z * 0.6); g.fill(); g.stroke(); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q.text, bx, by + z * 0.05); g.globalAlpha = 1; } }
    });
  }
  function shark(g, now, T, tp) {
    const k = c.g.shark; if (k) { const i = c.g.ps.indexOf(k.pid), e = now - k.t0; if (i >= 0) { if (e > LOCK) k.lk ??= k.pid === c.you && mine.sk === k.id ? mine.lk : [...tp[i]]; const [x, y] = k.lk || tp[i], a = e / 420, r = Math.max(0.2, 3.6 - (e / LOCK) * 1.6), fx = e < LOCK ? x + Math.cos(a) * r + Math.max(0, 1 - e / 700) * 12 : x + 2.2 * (1 - cl((e - LOCK) / 700)), fy = e < LOCK ? y + Math.sin(a) * r * 0.6 : y; g.fillStyle = 'rgba(255,40,70,.22)'; g.strokeStyle = '#ff4d63'; g.lineWidth = S * 0.12; if (e > LOCK) { g.beginPath(); g.arc(X(x), Y(y), S * 1.5, 0, 7); g.fill(); g.stroke(); } g.save(); g.translate(X(fx), Y(fy)); if (e < LOCK && Math.sin(a) < 0) g.scale(-1, 1); draw(g, img(FIN, '-3 0 106 64', 160), -S * 0.95, -S * 0.75, S * 1.9, S * 1.15); g.restore(); if (Math.floor(T / 160) % 2) word(g, '!', X(x), Y(y - 1), S * 1.1, '#ff4d63', S * 0.22, '#fff'); } }
    if (chomp) { const e = T - chomp.t; if (e > 700) chomp = null; else { const z = S * 3.2 * Math.min(1, e / 120) * (e > 500 ? 1 - (e - 500) / 200 : 1); draw(g, img(JAW, '-3 -3 106 106', 200), X(chomp.x) - z / 2, Y(chomp.y) - z / 2 + S * 0.2, z, z); } }
  }
  function king(g, now, T, ring0) {
    const k = K(), G = c.g, land = G.phase === 'land'; let p; if (land && G.won) p = [8.4, 4.4 - Math.abs(Math.sin(T / 260)) * 1.1, Math.PI]; else if (land) p = [8.4 - ((T - boom) / 1000) * 9, 5, Math.PI]; else if (k.st === 'fight') { const z = thrash > T ? 0.5 : 0.12; const j = cl(1 - (T - beatFx) / 260); p = [8.4 + Math.sin(T / 47) * z, 5.6 - (100 - k.hp) * 0.008 - j * 0.7 + Math.cos(T / 39) * z * 0.7, Math.PI + Math.sin(T / 60) * z * 0.5 + Math.sin(T / 210) * 0.07]; if (Math.random() < (thrash > T ? 0.5 : 0.08)) wet(p[0] + (Math.random() - 0.5) * 5, p[1] + 0.9, 0.9, 6); } else p = kingAt(k.seed, (now - k.t) / 1000, k.rage);
    if (!kpos || Math.hypot(kpos[0] - p[0], kpos[1] - p[1]) > 9) kpos = [...p]; const q = k.st === 'fight' ? 0.4 : 0.22; kpos = [kpos[0] + (p[0] - kpos[0]) * q, kpos[1] + (p[1] - kpos[1]) * q, p[2]]; const [x, y, r] = k.st === 'swim' && !land && Math.hypot(kpos[0] - p[0], kpos[1] - p[1]) < 0.3 ? p : kpos, flip = Math.cos(r) > 0;
    const on = k.st === 'swim' && !land && ring0.length > 2 ? kingPts(p).filter(([a, b]) => inside(ring0, a, b)).length : 0; king.on = on; g.save(); g.translate(X(x), Y(y)); if (flip) { g.rotate(r); g.scale(-1, 1); } else g.rotate(r - Math.PI); g.globalAlpha = k.st === 'swim' && !land ? 0.9 : 1; if (on >= 7) { g.strokeStyle = '#8dff9a'; g.lineWidth = S * 0.22; g.beginPath(); g.ellipse(0, 0, S * 2.95, S * 1.6, 0, 0, 7); g.stroke(); } sc.king(g, Math.sin(T / (thrash > T ? 34 : k.st === 'fight' ? 70 : 170)) * (thrash > T ? 0.5 : 0.26)); g.restore();
  }
  function kingHud(g, now) { // 體力條和「包住了沒」，畫在所有人上面
    const k = K(), on = king.on || 0, w = Math.min(cv.w * 0.4, S * 9), x0 = cv.w / 2 - w / 2 + S * 0.5, y0 = Y(2.45); g.fillStyle = INK; rr(g, x0 - 3, y0 - 3, w + 6, S * 0.4 + 6, S * 0.3); g.fill(); g.fillStyle = '#ff5b6e'; rr(g, x0, y0, Math.max(S * 0.4, (w * k.hp) / 100), S * 0.4, S * 0.2); g.fill(); word(g, '魚王', x0 - S * 0.95, y0 + S * 0.2, S * 0.6);
    if (k.st === 'swim' && now > k.t + 1800) word(g, on >= 7 ? '圍住了，一起拉！' : `把網子拉開，圍住魚王（${Math.round((on / 9) * 100)}%）`, cv.w / 2, Y(1.62), S * 0.85, on >= 7 ? '#8dff9a' : '#fff');
  }
  function lane(g, w, now, T) { // 魚王的節拍軌道：圓的是拉，長條是按住
    const L = beats(), lw = Math.min(w * 0.56, S * 13.5), x0 = w / 2 - lw / 2, y = Y(1.62), hh = S * 1.3, hx = x0 + S * 0.95, v2 = (lw - S * 1.4) / 2300, k = K(); g.fillStyle = 'rgba(28,18,48,.82)'; rr(g, x0, y - hh / 2, lw, hh, hh / 2); g.fill(); g.save(); rr(g, x0, y - hh / 2, lw, hh, hh / 2); g.clip();
    L.forEach((q, i) => { const e = k.t + q[0] - now, x = hx + e * v2, m = mine[key(i)]; if (q[1] === 'h') { const w2 = q[2] * v2; if (x + w2 < x0 || x > x0 + lw) return; g.fillStyle = m ? '#7fd18a' : '#ff5b6e'; rr(g, x - S * 0.3, y - S * 0.42, w2 + S * 0.6, S * 0.84, S * 0.42); g.fill(); word(g, '按住', x + Math.min(w2 / 2, S * 1.2), y, S * 0.55); } else { if (x < x0 - S || x > x0 + lw + S || (m === 1 && e < 0)) return; g.fillStyle = m === 2 ? '#777' : '#ffd93b'; g.strokeStyle = '#fff'; g.lineWidth = S * 0.08; g.beginPath(); g.arc(x, y, S * 0.46, 0, 7); g.fill(); g.stroke(); word(g, '拉', x, y + S * 0.02, S * 0.5, INK, 0.01, '#ffd93b'); } }); g.restore();
    const pop = T - beatFx < 160 ? 1.18 : 1; g.strokeStyle = '#fff'; g.lineWidth = S * 0.12; g.beginPath(); g.arc(hx, y, S * 0.6 * pop, 0, 7); g.stroke();
    const j = L.findIndex((q) => k.t + q[0] > now - 30); if (j >= 0 && j !== lastCue && k.t + L[j][0] - now < 30) { lastCue = j; const hold2 = L[j][1] === 'h'; sound.tone(hold2 ? 90 : 130, 0.16, 'sine', 0.4, 0, 50); if (hold2) { thrash = T + L[j][2]; quake = 10; sound.noise(0.4, 0.2); } }
  }

  // ---------- 進新的一段、岔路、收尾 ----------
  function scene() {
    const g = c.g, k = g.z + g.phase; if (k === legKey) return; const was = legKey; legKey = k; if (g.phase === 'run' || g.phase === 'king') { my = null; fly = []; tags = {}; slip = {}; net = null; chomp = null; over.replaceChildren(); wrap.dataset.leg = g.leg; const L = LEGS[g.leg]; if (c.now() - g.t0 < 4000) { ban.replaceChildren(h('b', L.n), h('span', L.tip)); ban.classList.remove('go'); void ban.offsetWidth; ban.classList.add('go'); sound.tone(392, 0.12); sound.tone(523, 0.12, 'triangle', 0.18, 0.12); sound.tone(659, 0.26, 'triangle', 0.18, 0.24); } if (c.isHost || c.tv) music.speed(g.leg === 'king' || g.leg === 'sea' ? 1.16 : 1); if (g.phase === 'king') { sound.tone(70, 1.4, 'sawtooth', 0.22, 0, 40); quake = 14; kpos = null; } }
    if (g.phase === 'fork') { sound.go(); over.replaceChildren(h('div.ffork', h('h2', '前面有岔路，走哪邊？'), h('div.fways', g.ways.map((q, i) => h('button.fway', { id: 'way' + i, disabled: !c.in, style: { background: SCENE[q].w2, color: '#fff' }, onclick: () => { sound.tap(); c.act({ k: 'v', v: i }); } }, h('i', { svg: `<svg viewBox="-4 -4 108 108">${PROP[SCENE[q].prop[0]]}</svg>` }), h('b', LEGS[q].n), h('small', LEGS[q].card), h('span.fv')))), h('p.num.fcd'))); }
    if (g.phase === 'land') { boom = performance.now(); over.replaceChildren(); if (g.won) { cam.hit(X(8.4), Y(4.2), { zoom: 1.2, ms: 1700, slow: 0.3 }); for (const x of [6.4, 8.4, 10.4]) wet(x, 5.4, 1.8, 16); say('抓到大魚王了！', '#ffd93b', { ms: 5200, size: 1.8, y: 6.2, sub: `多拿獎金 $${g.bonus}` }); sound.win(); confetti(90); buzz([60, 40, 60, 40, 160]); } else { say('魚王跑掉了…', '#fff', { ms: 3800, size: 1.6, sub: '下次再來抓牠' }); sound.bad(); } }
  }
  function hudUp(now) {
    const g = c.g; shown += (g.money - shown) * 0.16; if (g.money - shown < 0.6) shown = g.money; const s = '$' + Math.round(shown); if (money.textContent !== s) money.textContent = s; const S3 = g.stars, n = S3.filter((q) => g.money >= q).length, base = n ? S3[n - 1] : 0, pos = [0, 1, 2, 3].map((q) => q / 3); stars.firstChild.style.transform = `scaleX(${n > 2 ? 1 : pos[n] + ((g.money - base) / (S3[n] - base)) / 3})`; [...stars.querySelectorAll('em')].forEach((e, i) => e.classList.toggle('on', i < n));
    const dur = g.until - g.t0, k = g.phase === 'run' || g.phase === 'king' ? cl((now - g.t0) / dur) : 1; [...prog.children].forEach((e, i) => { e.firstChild.style.transform = `scaleX(${i < g.z ? 1 : i > g.z ? 0 : k})`; });
    const m = mult(g.combo), t = m > 1 ? `賺錢 ×${m}` : g.combo ? '連續成功' : ''; if (combo.textContent !== t) { combo.textContent = t; combo.dataset.m = m; if (t) combo.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], 220); }
    const ch = [g.gold > now && `錢加倍 ${secs(g.gold - now)}`, g.glue && '有膠帶'].filter(Boolean).join('|'); if (chips.s !== ch) { chips.s = ch; chips.replaceChildren(...ch.split('|').filter(Boolean).map((q) => h('span', q))); }
    const dead = c.in && out(c.you), busy = now < g.netAt && g.netAt < 8e15, lab = g.torn ? '補網！' : dead ? '被電到' : fight() ? '拉！' : '拉！', L = btn.lastChild; if (L.textContent !== lab) L.textContent = lab; btn.classList.toggle('sew', !!g.torn); btn.classList.toggle('no', dead || (!g.torn && busy) || !['run', 'king'].includes(g.phase)); btn.classList.toggle('hot', g.phase === 'king' && king.on >= 7);
    if (g.torn && !fight()) { over.t ??= h('div.ftorn', h('b', '網子破了！一直點右邊'), h('div.timer', h('i'))); if (!over.t.isConnected) over.append(over.t); bar(over.t.lastChild, (g.torn.got + sew) / g.torn.need); } else over.t?.remove();
    if (g.phase === 'fork' || g.phase === 'turn') { const sig = JSON.stringify(g.vote) + g.next; if (over.v !== sig) { over.v = sig; over.querySelectorAll('.fway').forEach((e, i) => { e.classList.toggle('on', g.vote[c.you] === i); e.classList.toggle('win', g.next === g.ways[i]); e.classList.toggle('lose', !!g.next && g.next !== g.ways[i]); e.lastChild.replaceChildren(...g.ps.filter((p) => g.vote[p] === i).map((p) => h('span.av', { svg: slimeSVG(c.pl(p).c, { hat: c.pl(p).hat, face: 'joy' }) }))); }); if (g.next) sound.ok(); } const cd = over.querySelector('.fcd'); if (cd) cd.textContent = g.next ? `去${LEGS[g.next].n}` : secs(g.until - now); }
    const k2 = g.shark, warn = k2?.pid === c.you ? '鯊魚盯上你了！看到紅圈就快移開' : k2 ? `鯊魚盯上${c.pl(k2.pid).name}了！` : ''; if (over.w !== warn) { over.w = warn; over.querySelector('.fwarn')?.remove(); if (warn) { over.append(h('div.fwarn' + (k2.pid === c.you ? '.me' : ''), warn)); sound.alarm(); if (k2.pid === c.you) buzz([90, 60, 90]); } }
  }

  // ---------- 一網的結果 ----------
  function haul(m) {
    const g = c.g, now = c.now(), T = performance.now(), u = (now - g.t0) / 1000; my = null; net = { t: T, miss: m.miss }; fell = false; const R0 = poly(tips(now)), CX = R0.reduce((s, q) => s + q[1], 0) / (R0.length || 1), CY = R0.reduce((s, q) => s + q[2], 0) / (R0.length || 1); spray(R0, 1); wet(CX, CY, 1.5, 18); for (const p of m.miss) trip(p, 1); for (const [p, d] of Object.entries(m.w)) if (d > LV[g.lv].good) trip(p, 0); const F = new Map((g.phase === 'king' ? [] : shoal(g.seed, g.leg, m.tags.loot === 'bait' ? g.bait : g.bait)).map((f) => [f.id, f]));
    for (const [p, d] of Object.entries(m.w)) if (Object.keys(m.w).length > 1 || m.miss.length) tag(p, d < 1 ? '第一個拉' : `慢 ${(d / 1000).toFixed(2)} 秒`, d <= LV[g.lv].perf ? '#a8ffb0' : d <= LV[g.lv].good ? '#ffe98a' : '#ffb08a'); for (const p of m.miss) tag(p, '沒拉到！', '#ff8d9b', 1800, true);
    sound.noise(0.25, 0.3); quake = 4; let i = 0; for (const id of m.got) { const f = F.get(id), a = f && at(f, u); if (!a) continue; if (f.k === 'jl') { burst(a[0], a[1], '#c79bff', 14); continue; } if (FISH[f.k].bad) { burst(a[0], a[1], '#ff8d9b', 22, 7); fly.push({ id, k: f.k, x: a[0], y: a[1], t: T, d: 900, lost: 1, vx: 3, vy: -5, i: 0 }); continue; } fly.push({ id, k: f.k, x: a[0], y: a[1], cx: CX, cy: CY, up: 0, t: T + i * 12, d: 930 + (i % 6) * 45, i: i++ }); }
    for (const [id] of m.lost) { const f = F.get(id), a = f && at(f, u); if (a) fly.push({ id, k: f.k, x: a[0], y: a[1], t: T, d: 700, lost: 1, vx: -2 - Math.random() * 2, vy: Math.random() < 0.5 ? 1.6 : -1.6, i: 0 }); }
    if (m.king != null) { if (m.king) { say('抓到了！照上面的提示按！', '#8dff9a', { ms: 1900, size: 1.35 }); sound.go(); buzz([50, 30, 90]); quake = 16; } else { say(m.q === 'miss' ? '要全部的人一起拉！' : '沒圍好，被牠溜走了', '#ffb3bd', { ms: 1200 }); sound.bad(); } return; }
    const x = m.x > 1 ? `　×${+m.x.toFixed(2)}` : '', pay = m.gain ? `+$${m.gain}${x}` : ''; if (m.q === 'perfect') { say(Object.keys(m.w).length > 1 ? '超整齊，完美！' : '漂亮！', '#8dff9a', { sub: pay }); if (m.gain) sound.ok(); buzz(40); } else if (m.q === 'good') say('漂亮！', '#ffe98a', { sub: pay }); else if (m.q === 'late') say('有人慢了', '#ffc08a', { sub: m.lost.length ? `跑掉 ${m.lost.length} 條　${pay}` : pay }); else if (m.q === 'miss') { say(m.miss.length === 1 ? `${m.miss[0] === c.you ? '你' : c.pl(m.miss[0]).name}沒拉到！` : `${m.miss.length} 個人沒拉到！`, '#ff8d9b', { sub: m.lost.length ? `跑掉 ${m.lost.length} 條　${pay}` : pay }); if (m.lost.length) sound.tone(420, 0.35, 'sine', 0.2, 0, 160); } else { say('沒撈到魚', '#fff', { size: 1 }); }
    if (m.tags.torn) { say(BADN[m.tags.torn], '#ff8d9b', { ms: 1500, sub: pay }); sound.bad(); sound.noise(0.4, 0.35); buzz([120, 50, 120]); quake = 14; sewN = 0; } if (m.tags.saved) say('有膠帶，網子沒破！', '#8dfff0', { sub: pay }); if (m.tags.loot) { const [t, col] = LOOT[m.tags.loot]; say(t, col, { ms: 1700, sub: pay }); sound.win(); }
    if (m.tags.shock) { tag(m.tags.shock, '被電麻了', '#e2c8ff', 2600, true); sound.tone(900, 0.4, 'sawtooth', 0.16, 0, 90); if (m.tags.shock === c.you) { buzz([40, 30, 40, 30, 40, 30, 200]); quake = 16; } } if (m.tags.ink) { tag(m.tags.ink, '被噴墨了', '#c9b8ff', 1900); if (m.tags.ink === c.you) { ink = { t: T, b: Array.from({ length: 7 }, (_, q) => [0.2 + ((q * 0.37) % 0.66), 0.1 + ((q * 0.29) % 0.6), 0.1 + Math.random() * 0.1]) }; sound.noise(0.3, 0.3); buzz(90); } }
  }

  const stop = loop(() => { const t = performance.now(), dt = Math.min(0.05, (t - prev) / 1000); prev = t; if (!c.g?.leg) return; const now = c.now(); step(dt, now); paint(now, dt); hudUp(now); });
  window.__live = { press, release, v, get me() { return me; }, get g() { return c.g; }, now: () => c.now(), slots, tips, poly };
  return {
    fast(f) { gh.push(f, c.you); },
    event(m, x) {
      c = x; if (m.k === 'haul') haul(m); if (m.k === 'sewn') { say('補好了！', '#8dff9a', { size: 1 }); sound.ok(); } if (m.k === 'say') { tag(m.pid, m.text, '#fff', 2600, true); sound.tone(620, 0.08, 'triangle', 0.12); }
      if (m.k === 'bit') { const i = c.g.ps.indexOf(m.pid), t = i >= 0 ? tips(c.now())[i] : [8, 4]; chomp = { x: (m.pid === c.you ? mine.lk : null)?.[0] ?? t[0], y: (m.pid === c.you ? mine.lk : null)?.[1] ?? t[1], t: performance.now() }; sound.noise(0.3, 0.4); sound.tone(140, 0.3, 'sawtooth', 0.2, 0, 50); quake = 10; tag(m.pid, m.ok ? '閃開了！' : '被鯊魚咬了！', m.ok ? '#a8ffb0' : '#ff8d9b', 2200, true); if (m.pid === c.you) { say(m.ok ? '閃開了！' : '你這一角被鯊魚咬了', m.ok ? '#8dff9a' : '#ff8d9b'); if (!m.ok) buzz(260); else sound.ok(); } }
      if (m.k === 'beat') { for (const p of m.miss) { tag(p, '沒按到', '#ffb08a', 800); trip(p, 0); } if (!m.miss.length) { quake = Math.max(quake, 7); if (m.c === 'p') { sound.tone(220, 0.25, 'triangle', 0.25, 0, 520); say('大家都按到了！', '#ffd93b', { ms: 600, size: 0.95 }); } } } if (m.k === 'dive') { say(m.broke ? '魚王掙脫了！' : '魚王鑽回水裡！', '#ffb3bd', { ms: 1700, sub: '再用網子圍住牠一次' }); sound.tone(300, 0.6, 'sawtooth', 0.18, 0, 60); quake = 18; lastCue = -1; }
    },
    update(x) { c = x; if (!c.g?.leg) return; scene(); },
    destroy() { stop(); cv.stop(); music.speed(1); delete window.__live; },
  };
}
