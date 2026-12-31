import { h, slimeSVG, sound, buzz, loop, confetti, COLORS } from '../ui.js';
import { timerBar, bar, secs, scoreboard } from './common.js';
import { Ghosts, img, slimeImg, draw, canvas, stick } from '../live.js';
import { PERK, STAGE, FUSE, FLAME, STUCK, ROUND, bombAt, filled, spiral } from '../engine/games/blast.js';

const ICON = {
  bomb: '<circle cx="50" cy="56" r="33" fill="#6b3fe0"/><circle cx="39" cy="45" r="9" fill="#c9b3ff"/><path d="M62 26q4-16 20-14" stroke="#ffd23f" stroke-width="8" fill="none" stroke-linecap="round"/>',
  fire: '<path d="M50 8c6 20 30 26 30 54a30 30 0 0 1-60 0c0-16 9-20 11-32 7 4 9 8 10 14 6-10 10-20 9-36z" fill="#ff5a3c"/><path d="M50 46c4 11 15 14 15 28a15 15 0 0 1-30 0c0-11 9-15 15-28z" fill="#ffd23f"/>',
  shoe: '<path d="M14 40c10 6 20 4 26-6l34 22c10 4 14 8 14 18H14z" fill="#2fb6ff"/><rect x="12" y="72" width="78" height="11" rx="5" fill="#fff"/><path d="M42 44l-8 10M54 51l-8 10" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
  kick: '<path d="M30 10h24l4 40 26 14c6 4 6 14 0 14H26z" fill="#ff8427"/><path d="M78 20l12-8M82 36h14M78 50l10 6" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/>',
  shield: '<circle cx="50" cy="50" r="38" fill="#7fe3ff" opacity=".55"/><circle cx="50" cy="50" r="38" fill="none" stroke="#fff" stroke-width="6"/><path d="M28 40q6-14 20-16" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>',
  pin: '<circle cx="30" cy="74" r="13" fill="none" stroke="#e2374a" stroke-width="9"/><circle cx="70" cy="74" r="13" fill="none" stroke="#e2374a" stroke-width="9"/><path d="M37 63L64 14M63 63L36 14" stroke="#dfe5f5" stroke-width="9" stroke-linecap="round"/>',
  mix: '<path d="M14 50a36 32 0 0 1 72 0z" fill="#b23ad6"/><circle cx="36" cy="36" r="7" fill="#fff"/><circle cx="60" cy="30" r="8" fill="#fff"/><path d="M38 50h24l4 34H34z" fill="#ffe9c9"/>',
};
const BOX = '<rect x="4" y="6" width="92" height="90" rx="16" fill="#8f4a1d"/><rect x="4" y="4" width="92" height="80" rx="16" fill="#e59a45"/><path d="M20 20h60v48H20z" fill="none" stroke="#b8702a" stroke-width="8"/><path d="M22 22l56 44" stroke="#b8702a" stroke-width="8"/>';
const WALL = '<rect x="2" y="2" width="96" height="96" rx="18" fill="#1d3b5e"/><rect x="2" y="2" width="96" height="78" rx="18" fill="#5b86b5"/><path d="M18 20h34" stroke="#a9cdef" stroke-width="8" stroke-linecap="round"/>';
const HOLE = '<circle cx="50" cy="50" r="42" fill="#311a6b"/><circle cx="50" cy="50" r="30" fill="none" stroke="#a56bff" stroke-width="7" stroke-dasharray="30 16"/><circle cx="50" cy="50" r="13" fill="#e6d4ff"/>';
const BUSH = '<path d="M6 92c-8-26 4-42 16-40-2-20 18-30 28-18 12-14 32 0 28 18 14 0 22 20 14 40z" fill="#2f8f4a"/><path d="M14 92c-4-16 4-28 14-26 0-12 16-20 24-10 10-8 24 0 20 14 10 0 14 12 10 22z" fill="#56c46a"/>';
const THEME = [['#ffe3ef', '#ffd2e4'], ['#e8e0ff', '#dacfff'], ['#dff6c8', '#cfeeb3'], ['#e3e8f2', '#d3dae8'], ['#ffe6c4', '#ffd8a6']];

export default function blast(root, c0) {
  let c = c0, phase = '', B = null, me = null, preds = [], asked = {}, hits = new Set(), sentAt = 0, sent = '', parts = [], shake = 0, tpAt = -1, lastCell = -1, pass = new Set(), boxes = new Set(), bg = null, bgKey = '', boomed = new Set(), nseq = 0, prev = performance.now(), count = 0;
  const gh = new Ghosts(110), hud = h('div.hud'), body = h('div.full.bl'); root.append(hud, body);
  const W = () => c.g.size[0], H = () => c.g.size[1], my = () => c.g.P?.[c.you], mate = (id) => c.g.team && c.g.team[id] === c.g.team[c.you];

  // ---------- 對戰畫面 ----------
  function arena() {
    const tb = timerBar(), clock = h('b.num'), rd = h('b'); hud.replaceChildren(rd, tb, clock);
    const box = h('div.blbox'), knob = h('div.knob', h('i')), fire = h('button.bombbtn', { id: 'bomb', 'aria-label': '放果凍彈', svg: `<svg viewBox="0 0 100 100">${ICON.bomb}</svg>` }), num = h('em.num'), cut = h('button.btn.key.cut', { onpointerdown: () => c.act({ k: 'pin' }) }, '剪開！'), info = h('div.blinfo'), pad = h('div.blpad', info, fire, cut); fire.append(num); knob.style.display = 'none';
    body.replaceChildren(box, pad, knob); const cv = canvas(box); const v = stick(body, knob);
    fire.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); press(); });
    box.addEventListener('pointerdown', (e) => { const p = my(); if (p?.st !== 'out' || c.g.phase !== 'play') return; const b = box.getBoundingClientRect(), T = B.T, x = Math.floor((e.clientX - b.left - B.ox) / T), y = Math.floor((e.clientY - b.top - B.oy) / T); if (x >= 0 && y >= 0 && x < W() && y < H()) { c.act({ k: 'gb', c: y * W() + x }); sound.tap(); } });
    B = { tb, clock, rd, cv, v, fire, num, cut, info, T: 30, ox: 0, oy: 0, big: null }; bgKey = ''; if (!my()) pad.style.display = 'none';
    window.__pos = (id) => where(id, c.now()); window.__live = { B, press, get me() { return me; }, blocked, get g() { return c.g; }, now: () => c.now() };
  }
  const gone = () => { const n = filled(c.g, c.now()); if (B.gn !== n || !B.gone) { B.gn = n; B.sp ??= spiral(W(), H()); B.gone = new Set(B.sp.slice(0, n)); } return B.gone; };
  const bombs = (now) => [...c.g.bombs.map((b) => ({ ...b, at: bombAt(c.g, b, now) })), ...preds.map((p) => ({ ...p, at: p.c, by: c.you, id: 'n' + p.n }))];
  function blocked(x, y, now, forMe = true) { if (x < 0 || y < 0 || x >= W() || y >= H()) return true; const i = y * W() + x; if (c.g.map[i] === '#' || boxes.has(i) || gone().has(i)) return true; const b = bombs(now).find((q) => q.at === i); if (b && !(forMe && pass.has(b.at))) return b; return false; }
  function press() {
    const p = my(), now = c.now(); if (c.g.phase !== 'play' || p?.st !== 'ok' || !me) return; const x = Math.round(me.x), y = Math.round(me.y), i = y * W() + x;
    if (c.g.map[i] === 'o' || bombs(now).some((b) => b.at === i) || bombs(now).filter((b) => b.by === c.you && !b.gh).length >= p.u.bomb) return void sound.tone(180, 0.08, 'square', 0.08);
    const n = ++nseq; preds.push({ c: i, t: now + FUSE, n, at0: performance.now(), r: p.u.fire }); pass.add(i); c.act({ k: 'b', c: i, at: Math.round(now), n }); sound.tone(260, 0.1, 'sine', 0.25, 0, 150); buzz(15);
  }

  function walk(dt, now) {
    const p = my(); if (!p || p.st !== 'ok' || !me) return; let vx = B.v.x, vy = B.v.y; const g = c.g, mix = g.mix && g.mix.by !== c.you && !mate(g.mix.by) && now < g.mix.t; if (mix) { vx = -vx; vy = -vy; }
    const sp = (3.5 + 0.55 * p.u.shoe) * dt; let moved = false; const strong = Math.max(Math.abs(vx), Math.abs(vy)) > 0.28;
    const go = (dx, dy, dist) => { // 一次只走一個方向；碰到轉角會自動對齊走道
      const along = dx ? 'x' : 'y', cross = dx ? 'y' : 'x', d = dx || dy, cr = me[cross], near = Math.round(cr), other = cr > near ? near + 1 : near - 1, a = Math.round(me[along] + d * 0.001), lanes = Math.abs(cr - near) > 0.14 ? [near, other] : [near]; let lane = null, hit = null;
      for (const l of lanes) { const q = blocked(dx ? a + d : l, dx ? l : a + d, now); if (!q) { lane = l; break; } if (l === near) hit = q; }
      if (lane == null) { const room = (a - me[along]) * d; if (room > 0.001) { me[along] += d * Math.min(room, dist); const off = near - cr; me[cross] += Math.sign(off) * Math.min(Math.abs(off), dist); return true; } if (hit && hit !== true && p.u.kick && typeof hit.id === 'number' && !hit.k && !asked['k' + hit.id]) { asked['k' + hit.id] = 1; setTimeout(() => delete asked['k' + hit.id], 500); c.act({ k: 'kick', id: hit.id, d: dx ? dx : dy * W(), at: Math.round(now) }); sound.tone(180, 0.12, 'square', 0.12, 0, 420); } return false; }
      const off = lane - cr; if (Math.abs(off) > 0.001) { const s = Math.min(Math.abs(off), dist); me[cross] += Math.sign(off) * s; dist -= s * 0.6; } if (dist > 0 && Math.abs(lane - me[cross]) < 0.35) me[along] += d * dist; return true;
    };
    if (strong) { const hx = Math.abs(vx) > Math.abs(vy); me.face = hx ? Math.sign(vx) : me.face; moved = hx ? go(Math.sign(vx), 0, sp) : go(0, Math.sign(vy), sp); if (!moved) { if (hx && Math.abs(vy) > 0.35) moved = go(0, Math.sign(vy), sp); else if (!hx && Math.abs(vx) > 0.35) moved = go(Math.sign(vx), 0, sp); } }
    me.mv = moved; let i = Math.round(me.y) * W() + Math.round(me.x); const ch = g.map[i], b = { '>': [1, 0], '<': [-1, 0], v: [0, 1], '^': [0, -1] }[ch]; if (b) go(b[0], b[1], 1.7 * dt);
    if (ch === 'o' && lastCell !== i && Math.hypot(me.x - Math.round(me.x), me.y - Math.round(me.y)) < 0.3 && now - tpAt > 700) { const os = [...g.map].map((q, k) => (q === 'o' ? k : -1)).filter((k) => k >= 0), to = os[os.length - 1 - os.indexOf(i)]; me.x = to % W(); me.y = Math.floor(to / W()); tpAt = now; i = to; sound.tone(400, 0.25, 'sine', 0.2, 0, 1200); }
    lastCell = i; for (const k of pass) if (Math.abs(me.x - (k % W())) >= 0.92 || Math.abs(me.y - Math.floor(k / W())) >= 0.92) pass.delete(k);
    if (g.item[i] && !asked['i' + i]) { asked['i' + i] = 1; setTimeout(() => delete asked['i' + i], 700); c.act({ k: 'take', c: i }); }
    if (gone().has(i)) { if (!asked.crush) { asked.crush = 1; c.act({ k: 'crush' }); } return; }
    if (now - p.t > 900 || !p.t) for (const f of g.fl) if (!hits.has(f.id) && now >= f.t && now < f.t + FLAME && f.c[i] !== undefined && Math.abs(me.x - (i % W())) < 0.45) { hits.add(f.id); c.act({ k: 'hit', f: f.id, by: f.c[i] }); break; }
    for (const id of g.ps) { const q = g.P[id]; if (id === c.you || q?.st !== 'stuck' || asked['t' + id]) continue; const o = where(id, now); if (o && Math.hypot(o[0] - me.x, o[1] - me.y) < 0.8 && now - q.t > 500) { asked['t' + id] = 1; setTimeout(() => delete asked['t' + id], 400); c.act({ k: 'touch', pid: id }); } }
  }
  const where = (id, now) => (id === c.you && me ? [me.x, me.y, me.face] : gh.at(id, now) || (c.g.P[id] ? [...c.g.P[id].at, 1] : null));

  function ground() { // 地板和牆只畫一次
    const k = c.g.round + c.g.map + B.T; if (k === bgKey) return; const T = B.T, d = Math.min(2, devicePixelRatio || 1), o = document.createElement('canvas'); o.width = W() * T * d; o.height = H() * T * d; const g = o.getContext('2d'); g.scale(d, d); let okay = true; const th = THEME[c.g.stage];
    for (let i = 0; i < W() * H(); i++) { const x = (i % W()) * T, y = Math.floor(i / W()) * T, ch = c.g.map[i]; g.fillStyle = th[(i + (W() % 2 ? 0 : Math.floor(i / W()))) % 2]; g.fillRect(x, y, T + 0.5, T + 0.5); const s = ch === '#' ? img(WALL) : ch === 'o' ? img(HOLE) : null; if (s) { if (!s.complete) okay = false; draw(g, s, x, y, T); } if ('><v^'.includes(ch)) { g.save(); g.translate(x + T / 2, y + T / 2); g.rotate({ '>': 0, v: 1.571, '<': 3.1416, '^': -1.571 }[ch]); g.fillStyle = '#3c4763'; g.fillRect(-T / 2, -T * 0.42, T, T * 0.84); g.strokeStyle = '#ffd23f'; g.lineWidth = T * 0.1; g.lineCap = 'round'; for (const q of [-0.2, 0.14]) { g.beginPath(); g.moveTo(T * (q - 0.08), -T * 0.2); g.lineTo(T * (q + 0.12), 0); g.lineTo(T * (q - 0.08), T * 0.2); g.stroke(); } g.restore(); } }
    bg = o; if (okay) bgKey = k;
  }

  function paint(now, dt) {
    const { cv } = B, g = cv.g, G = c.g, T = Math.min(cv.w / W(), cv.h / H()), ox = (cv.w - T * W()) / 2, oy = (cv.h - T * H()) / 2; if (!T) return; Object.assign(B, { T, ox, oy }); g.clearRect(0, 0, cv.w, cv.h); ground(); g.save(); g.translate(ox + (shake > 0 ? (Math.random() - 0.5) * shake : 0), oy + (shake > 0 ? (Math.random() - 0.5) * shake : 0)); shake = Math.max(0, shake - dt * 40);
    if (bg) g.drawImage(bg, 0, 0, W() * T, H() * T); const XY = (i) => [(i % W()) * T, Math.floor(i / W()) * T];
    for (const [i, it] of Object.entries(G.item)) { const [x, y] = XY(+i), b = Math.sin(now / 200 + +i) * T * 0.05; g.fillStyle = '#fff'; g.beginPath(); g.arc(x + T / 2, y + T / 2 + b, T * 0.43, 0, 7); g.fill(); draw(g, img(ICON[it]), x + T * 0.17, y + T * 0.17 + b, T * 0.66); }
    const cols = (id) => COLORS[c.pl(id).c];
    for (const b of bombs(now)) { let [x, y] = XY(b.at); if (b.k) { const f = Math.min(b.k.n, Math.max(0, (now - b.k.t) / 110)); x = ((b.c % W()) + (Math.abs(b.k.d) === 1 ? Math.sign(b.k.d) * f : 0)) * T; y = (Math.floor(b.c / W()) + (Math.abs(b.k.d) > 1 ? Math.sign(b.k.d) * f : 0)) * T; } const left = b.t - now, s = (b.gh ? 0.3 : 0.4) * (1 + Math.sin(now / (left < 700 ? 45 : 110)) * 0.09); g.fillStyle = '#0003'; g.beginPath(); g.ellipse(x + T / 2, y + T * 0.86, T * 0.34, T * 0.11, 0, 0, 7); g.fill(); g.fillStyle = left < 700 && Math.floor(now / 90) % 2 ? '#fff' : cols(b.by); g.beginPath(); g.arc(x + T / 2, y + T * 0.52, T * s, 0, 7); g.fill(); g.lineWidth = T * 0.06; g.strokeStyle = '#2c2145'; g.stroke(); g.fillStyle = '#fffc'; g.beginPath(); g.arc(x + T * 0.38, y + T * 0.38, T * 0.09, 0, 7); g.fill(); }
    for (const i of boxes) { const [x, y] = XY(i); draw(g, img(BOX), x + 1, y + 1, T - 2); }
    for (const f of G.fl) { const a = now - f.t; if (a < 0 || a > FLAME + 120) continue; const k = a < 70 ? a / 70 : a > FLAME ? 1 - (a - FLAME) / 120 : 1; for (const [i, by] of Object.entries(f.c)) { const [x, y] = XY(+i), s = T * (0.5 + 0.5 * k); g.globalAlpha = 0.92 * k; g.fillStyle = cols(by); rr(g, x + (T - s) / 2, y + (T - s) / 2, s, s, s * 0.36); g.fillStyle = '#ffffffb0'; g.beginPath(); g.arc(x + T * 0.5, y + T * 0.5, s * 0.22, 0, 7); g.fill(); } g.globalAlpha = 1; }
    const list = G.ps.filter((id) => G.P[id] && G.P[id].st !== 'out').map((id) => [id, where(id, now)]).filter((a) => a[1]).sort((a, b) => a[1][1] - b[1][1]);
    for (const [id, [x, y]] of list) {
      const P = c.pl(id), q = G.P[id], mine = id === c.you, i = Math.round(y) * W() + Math.round(x), inB = G.map[i] === ',' && !boxes.has(i); if (inB && !mine && !mate(id) && !c.tv && q.st === 'ok' && !(me && Math.hypot(me.x - x, me.y - y) < 1.6)) continue;
      const X = x * T, Y = y * T, hop = q.st === 'ok' && (mine ? me.mv : true) ? Math.abs(Math.sin(now / 90 + P.c)) * T * 0.08 : 0; g.globalAlpha = inB ? 0.65 : 1; g.fillStyle = '#0003'; g.beginPath(); g.ellipse(X + T / 2, Y + T * 0.9, T * 0.36, T * 0.11, 0, 0, 7); g.fill(); if (mine) { g.strokeStyle = '#2c2145'; g.lineWidth = 3; g.beginPath(); g.ellipse(X + T / 2, Y + T * 0.88, T * 0.46, T * 0.17, 0, 0, 7); g.stroke(); } if (G.team) { g.strokeStyle = G.team[id] ? '#2f7bff' : '#ff3b4e'; g.lineWidth = 4; g.beginPath(); g.ellipse(X + T / 2, Y + T * 0.88, T * 0.44, T * 0.16, 0, 0, 7); g.stroke(); }
      draw(g, slimeImg(P, q.st === 'stuck' ? 'panic' : 'happy'), X - T * 0.02, Y - T * 0.22 - hop, T * 1.04, T * 1.16); if (q.u.shield) { g.strokeStyle = '#4fd0ff'; g.lineWidth = 3; g.beginPath(); g.arc(X + T / 2, Y + T * 0.45, T * 0.6, 0, 7); g.stroke(); }
      if (q.st === 'stuck') { const k = 1 - (now - q.t) / STUCK; g.fillStyle = '#7fe8c288'; g.beginPath(); g.arc(X + T / 2, Y + T * 0.42, T * 0.68, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(X + T / 2, Y + T * 0.42, T * 0.68, -1.57, -1.57 + 6.28 * Math.max(0, k)); g.stroke(); }
      g.globalAlpha = 1; g.font = `900 ${Math.max(10, T * 0.27)}px "Chiron GoRound TC",sans-serif`; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#fff'; g.fillStyle = '#2c2145'; if (!mine) { g.strokeText(P.name, X + T / 2, Y - T * 0.28); g.fillText(P.name, X + T / 2, Y - T * 0.28); }
    }
    for (let i = 0; i < G.map.length; i++) if (G.map[i] === ',' && !boxes.has(i)) { const [x, y] = XY(i); draw(g, img(BUSH), x, y + T * 0.12, T, T * 0.92); }
    const go = gone(); for (const i of go) { const [x, y] = XY(i); g.fillStyle = '#35c98a'; g.fillRect(x - 0.5, y - 0.5, T + 1, T + 1); g.fillStyle = '#7fe8b8'; g.beginPath(); g.arc(x + T * 0.35, y + T * 0.35, T * 0.13, 0, 7); g.fill(); }
    if (G.phase === 'play') { const n = filled(G, now + 1300); for (let k = go.size; k < n; k++) { const [x, y] = XY(B.sp[k]); g.fillStyle = `rgba(53,201,138,${0.35 + 0.3 * Math.sin(now / 60)})`; g.fillRect(x, y, T, T); } }
    parts = parts.filter((p) => (p.l -= dt) > 0); for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 9 * dt; g.fillStyle = p.c; g.globalAlpha = Math.min(1, p.l * 2.5); g.beginPath(); g.arc(p.x * T, p.y * T, p.s * T, 0, 7); g.fill(); } g.globalAlpha = 1;
    if (G.mix && now < G.mix.t && G.mix.by !== c.you && !mate(G.mix.by)) { g.fillStyle = '#b23ad633'; g.fillRect(0, 0, W() * T, H() * T); }
    g.restore();
  }
  const rr = (g, x, y, w, hh, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, hh, r) : g.rect(x, y, w, hh); g.fill(); };
  const burst = (x, y, col, n = 12) => { for (let i = 0; i < n; i++) parts.push({ x: x + 0.5, y: y + 0.5, vx: (Math.random() - 0.5) * 7, vy: -Math.random() * 5, l: 0.4 + Math.random() * 0.4, s: 0.06 + Math.random() * 0.09, c: col }); };

  const stop = loop(() => {
    const t = performance.now(), dt = Math.min(0.05, (t - prev) / 1000); prev = t; const g = c.g; if (!g || !B || !g.map || !['ready', 'play'].includes(g.phase)) return; const now = c.now();
    preds = preds.filter((p) => t - p.at0 < 700 && !g.bombs.some((b) => b.n === p.n && b.by === c.you));
    for (const f of g.fl) if (now >= f.t && !boomed.has(f.id)) { boomed.add(f.id); if (now - f.t < 900) { sound.noise(0.28, 0.32); sound.tone(120, 0.25, 'sawtooth', 0.16, 0, 45); shake = Math.min(12, shake + 5); if (my()?.st === 'ok') buzz(25); for (const i of Object.keys(f.c)) if (Math.random() < 0.6) burst(+i % W(), Math.floor(+i / W()), '#fff', 2); } }
    if (g.phase === 'play') { walk(dt, now); if (me && my()?.st !== 'out' && !c.tv) { const s = me.x.toFixed(2) + me.y.toFixed(2); if (t - sentAt > (s !== sent ? 80 : 600)) { sentAt = t; sent = s; c.fast([Math.round(now), +me.x.toFixed(2), +me.y.toFixed(2), me.face]); } } }
    paint(now, dt); const left = g.t0 + ROUND - now; bar(B.tb, g.phase === 'play' ? left / ROUND : 1); B.clock.textContent = g.phase === 'play' ? secs(left) : ''; if (g.phase === 'ready') { const n = secs(g.until - now); if (n !== count) { count = n; B.big?.remove(); if (n && n <= 3) { B.big = h('div.cd.num', n); B.cv.cv.parentElement.append(B.big); sound.tick(); } } }
    const p = my(); if (p) { const n = p.u.bomb - bombs(now).filter((b) => b.by === c.you && !b.gh).length; B.num.textContent = Math.max(0, n); B.fire.classList.toggle('no', n < 1 || p.st !== 'ok'); B.cut.style.display = p.st === 'stuck' && p.u.pin ? '' : 'none'; const s = p.st === 'out' ? (g.phase === 'play' ? (now >= Math.max(p.gt || 0, p.t + 1500) ? '你出局了。點地圖任何空地，丟小果凍彈報仇！' : '你出局了。小果凍彈準備中…') : '') : p.st === 'stuck' ? (g.team ? '被黏住了！等隊友碰你一下' : p.u.pin ? '快按剪開！' : '被黏住了！別被碰到') : g.mix && g.mix.by !== c.you && !mate(g.mix.by) && now < g.mix.t ? '迷糊了，方向相反！' : ''; if (B.info.s !== s + JSON.stringify(p.u)) { B.info.s = s + JSON.stringify(p.u); B.info.replaceChildren(...(s ? [h('b', s)] : ['bomb', 'fire', 'shoe', 'kick', 'shield', 'pin'].filter((k) => p.u[k]).map((k) => h('span', h('i', { svg: `<svg viewBox="0 0 100 100">${ICON[k]}</svg>` }), h('b.num', p.u[k]))))); } B.fire.style.visibility = p.st === 'out' ? 'hidden' : ''; }
  });

  function pick() {
    const g = c.g, mine = g.pick[c.you], T = STAGE[g.stage]; B?.cv.stop(); B = null; me = null; const clk = h('b.num'); hud.replaceChildren(h('b.grow', `第 ${g.round} / ${g.rounds} 局`), clk); pick.clk = clk;
    body.replaceChildren(h('div.center', { style: { justifyContent: 'flex-start', paddingTop: '10px' } }, h('h2', T.name), h('p', T.tip), g.team && c.in ? h('p.panel', h('b', { style: { color: g.team[c.you] ? '#2f7bff' : '#e0243c' } }, g.team[c.you] ? '你在藍隊' : '你在紅隊'), '，隊友：' + (g.ps.filter((p) => p !== c.you && mate(p)).map((p) => c.pl(p).name).join('、') || '沒有')) : '', h('h3', { style: { marginTop: '8px' } }, c.in ? '挑一個開局強化' : '等大家挑強化'), g.low?.includes(c.you) ? h('p.small', '你目前墊底，開局多送一個隨機道具') : '', h('div.perks', g.offer.map((k) => h('button.perk' + (mine === k ? '.on' : ''), { 'data-perk': k, disabled: !c.in, onclick: () => { sound.ok(); c.act({ k: 'pick', p: k }); } }, h('i', { svg: `<svg viewBox="0 0 100 100">${ICON[k]}</svg>` }), h('b', PERK[k].n), h('small', PERK[k].d)))), g.round > 1 ? h('div', { style: { width: '100%', marginTop: '10px' } }, scoreboard(c, g.score, {}, 8)) : h('p.dim.small', { style: { marginTop: '8px' } }, '最後站著的人得 3 分，每炸翻一個人加 1 分')));
  }
  function show() {
    const g = c.g, w = g.win || [], good = g.gain?.[c.you] === 3; B?.cv.stop(); B = null; hud.replaceChildren(h('b.grow', `第 ${g.round} / ${g.rounds} 局`)); if (good) { confetti(50); sound.win(); } else sound.go();
    const delta = Object.fromEntries(g.ps.map((p) => [p, (g.gain?.[p] || 0) + (g.kills[p] || 0) || null])); body.replaceChildren(h('div.center', h('div.row', (g.team ? g.ps.filter((p) => w.length && g.team[p] === g.team[w[0]]) : w).slice(0, 5).map((p) => h('span.av.hop', { style: { width: '84px' }, svg: slimeSVG(c.pl(p).c, { hat: c.pl(p).hat, face: 'joy' }) }))), h('h2', !w.length ? '同歸於盡！' : g.team ? (g.team[w[0]] ? '藍隊拿下這局' : '紅隊拿下這局') : `${c.pl(w[0]).name} 撐到最後！`), h('div', { style: { width: '100%' } }, scoreboard(c, g.score, delta, 8))));
  }
  const tick = setInterval(() => { if (c.g?.phase === 'pick' && pick.clk) pick.clk.textContent = secs(c.g.until - c.now()); }, 200);

  return {
    fast(f) { gh.push(f, c.you); },
    event(m, x) { c = x; const o = m.pid && c.g?.P?.[m.pid] && B ? where(m.pid, c.now()) : null; if (m.k === 'got' && m.pid === c.you) { sound.tone(700, 0.08, 'triangle', 0.2); sound.tone(1050, 0.12, 'triangle', 0.2, 0.07); } if (m.k === 'got' && m.it === 'mix') sound.tone(500, 0.6, 'sawtooth', 0.1, 0, 150); if (m.k === 'stuck') { sound.tone(420, 0.35, 'sine', 0.25, 0, 110); if (m.pid === c.you) buzz([80, 40, 80]); } if (m.k === 'free') sound.ok(); if (m.k === 'shield') sound.tone(900, 0.2, 'sine', 0.2, 0, 1500); if (m.k === 'out') { sound.pop(); if (o) burst(o[0], o[1], COLORS[c.pl(m.pid).c], 22); if (m.pid === c.you) { sound.bad(); buzz(200); } } },
    update(x) {
      c = x; const g = c.g; if (g.box) boxes = new Set(g.box);
      if (g.phase === 'pick') { const s = g.round + JSON.stringify(g.pick[c.you]) + c.g.ps.length; if (phase !== 'pick' || pick.s !== s) { pick.s = s; pick(); } }
      if (['ready', 'play'].includes(g.phase) && !['ready', 'play'].includes(phase)) { arena(); preds = []; asked = {}; hits = new Set(); boomed = new Set(g.fl.map((f) => f.id)); pass = new Set(); parts = []; gh.m.clear(); lastCell = -1; const p = my(); me = p && p.st !== 'out' ? { x: p.at[0], y: p.at[1], face: 1, mv: false } : null; B.rd.textContent = `${g.round}/${g.rounds}`; if (phase === 'pick') sound.tone(330, 0.2, 'triangle', 0.2); }
      if (g.phase === 'play' && phase === 'ready') { B.big?.remove(); sound.go(); }
      if (g.phase === 'show' && phase !== 'show') show(); phase = g.phase;
    },
    destroy() { stop(); clearInterval(tick); B?.cv.stop(); delete window.__live; },
  };
}
export { ICON };
