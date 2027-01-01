// 史萊姆扛水晶的手機畫面。左手搖桿走自己這一頭，右手「嘿咻！」跟隊友一起按會往前衝。
// 自己那一頭在這支手機上算（haul-sim.js），別人的位置用收到的補間；地圖和機關看 haul-map.js，圖看 haul-art.js。
import { h, slimeSVG, sound, buzz, loop, confetti } from '../ui.js';
import { secs } from './common.js';
import { Ghosts, canvas, stick, lite } from '../live.js';
import { figure, facing } from '../body.js';
import { effects, glow, shadow, alpha, tone, mix, mote, INK } from '../fx.js';
import { build, LEVEL, TOP, mole, cart, drop, front } from '../haul-map.js';
import { Carry, bones, shapeAt, nearest, exposed, assist, enc, dec, BOOST_MS } from '../haul-sim.js';
import { order, ranking, score, worth, BONUS, GEM, LAST } from '../engine/games/haul.js';
import { LOOK, GEMS, ground, scenery, crystal, trophy, gem, wagon, molehill, boulder, gate, splinter } from './haul-art.js';

const { sin, cos, max, min, floor, round, hypot, abs, PI } = Math, FONT = '"Chiron GoRound TC",sans-serif', VIEW = 8.6, CH = 8, cl = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (k) => 1 - (1 - k) ** 3, rnd = (i) => { const v = sin(i * 91.7 + 3.1) * 43758.5453; return v - floor(v); };
const GROW = ['', '水晶變長了！', '水晶又變長了！', '水晶變彎了！', '水晶變直了！', '水晶變得超長！'], PLACE = ['第一', '第二', '第三', '第四'];
const SHARD = '<svg viewBox="0 0 24 24"><path d="M12 1l7 6v9l-7 7-7-7V7z" fill="var(--c)" stroke="#1c1430" stroke-width="2" stroke-linejoin="round"/><path d="M12 2.5L6.5 7.500v8L12 21z" fill="#fff" opacity=".45"/></svg>', BIT = '<svg viewBox="0 0 24 24"><path d="M8 22L5 11l4-8 4 8-1 11zM14 22l1-9 4-4 1 6-3 7z" fill="#c9a2ff" stroke="#3b1f7a" stroke-width="2" stroke-linejoin="round"/></svg>';

/** 地面切成一塊一塊先畫好。沒看過的地方先偷偷畫起來放，走到才不會頓 */
class Floor {
  constructor() { this.m = new Map(); this.last = 0; }
  bake(M, i, j, px) { const k = i + ',' + j, old = this.m.size > 27 ? this.m.keys().next().value : null, cv = (old && this.m.get(old)) || document.createElement('canvas'); if (old) this.m.delete(old); cv.width = cv.height = CH * px; const g = cv.getContext('2d'); g.scale(px, px); g.translate(-i * CH, -j * CH); g.beginPath(); g.rect(i * CH, j * CH, CH, CH); g.clip(); ground(g, M, i * CH, j * CH, CH); this.m.set(k, cv); this.last = performance.now(); return cv; }
  draw(g, M, v, px, ahead) {
    if (this.px !== px || this.M !== M) { this.m.clear(); this.px = px; this.M = M; } const z = v.T * v.d, { x0, y0 } = v; let n = 0; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    for (let j = floor(y0 / CH); j * CH < y0 + v.h / v.T; j++) for (let i = floor(x0 / CH); i * CH < x0 + v.w / v.T; i++) { const k = i + ',' + j; let c = this.m.get(k); if (!c) { if (n++ > 2) continue; c = this.bake(M, i, j, px); } else { this.m.delete(k); this.m.set(k, c); } const X = round((i * CH - x0) * z + v.x * v.d), Y = round((j * CH - y0) * z + v.y * v.d); g.drawImage(c, X, Y, round(((i + 1) * CH - x0) * z + v.x * v.d) - X, round(((j + 1) * CH - y0) * z + v.y * v.d) - Y); }
    g.restore(); if (!n && ahead) this.fetch(M, px, ahead[0], ahead[1]);
  }
  fetch(M, px, x, y) { if (performance.now() - this.last < 130) return false; for (const [a, b] of [[0, 0], [-4, 0], [4, 0], [0, -3], [0, 3]]) { const i = floor((x + a) / CH), j = floor((y + b) / CH); if (j < 0 || (j * CH) > M.H || this.m.has(i + ',' + j)) continue; this.bake(M, i, j, px); return true; } return false; }
}

export default function haul(root, c0) {
  let c = c0, M = null, me = null, prev = performance.now(), phase = '', sentAt = 0, still = 0, sentKey = '', dead = false, count = -1, finAt = 0, pick = [], pickAt = 0, hudAt = 0, waitMe = 0, waitHim = 0, overAt = 0, shake = 0, bell = {}, cams = [], last = {}, trail = {}, pops = [], says = {}, shock = {}, knock = {}, wall = {}, heap = {};
  const gh = new Ghosts(110), fx = effects(150), soil = new Floor(), body = {}, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, G = () => c.g, myT = () => (c.tv ? -1 : c.g.T.findIndex((t) => t.m.includes(c.you))), names = (t) => t.m.map((p) => c.pl(p).name).join('、'), C = (i) => GEMS[i % GEMS.length];
  const box = h('div.hl-box'), knob = h('div.knob', h('i')), pad = h('div.hl-pad', knob), btn = h('button.hl-go', { id: 'heave' }, h('b', '嘿咻！'), h('small', '兩人一起按')), val = h('div.hl-val', h('i', { svg: SHARD }), h('b.num', '100'), h('span', h('i', { svg: BIT }), h('em.num', '0'))), road = h('div.hl-road'), ban = h('div.hl-ban'), msg = h('div.hl-msg'), clk = h('b.hl-clk.num'), big = h('div.hl-big.num'), over = h('div.hl-over'); knob.style.display = 'none';
  const wrap = h('div.hl', box, pad, val, road, msg, clk, btn, ban, big, over); root.append(wrap); const cv = canvas(box), g = cv.g, st = stick(pad, knob), dusk = document.createElement('canvas');

  // ---------- 操作 ----------
  const keys = new Set(), KEY = { KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const kd = (e) => { if (KEY[e.code]) { keys.add(e.code); e.preventDefault(); } else if (e.code === 'Space' && !e.repeat) { e.preventDefault(); heave(); } }, ku = (e) => keys.delete(e.code); addEventListener('keydown', kd); addEventListener('keyup', ku); // 用電腦測試時：方向鍵和空白鍵
  const input = () => { const v = { x: st.x, y: st.y }; for (const k of keys) { v.x += KEY[k][0]; v.y += KEY[k][1]; } return v; };
  function heave() { const i = myT(), t = c.g?.T[i], now = c.now(); if (!t || t.fin || c.g.phase !== 'play' || now < c.g.go || now - waitMe < 250) return; waitMe = now; c.act({ k: 'heave' }); buzz(18); sound.tone(300, 0.1, 'triangle', 0.14, 0, 420); btn.animate([{ transform: 'scale(.9)' }, { transform: 'none' }], 130); }
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); heave(); });
  const spot = (i, e, now) => gh.at(i + '/' + e, now);
  /** 搬出洞口之後，兩個人自己走到草地上排好 */
  const park = (i, e, E) => { const x = M.mouth + (i - (c.g.T.length - 1) / 2) * 4 + (e ? 1.5 : -1.5) - E.x, y = 4.6 - E.y, l = hypot(x, y) * 0.6; return l > 1 ? { x: (x * 0.6) / l, y: (y * 0.6) / l } : { x: x * 0.6, y: y * 0.6 }; };
  function control(now, dt) {
    const g = c.g, i = myT(), t = g.T[i], own = t ? [t.o[0] === c.you, t.o[1] === c.you] : []; if (!t || (!own[0] && !own[1])) { me = null; return; } if (!me || me.i !== i || me.c.M !== M) me = { i, at: performance.now(), mem: {}, c: new Carry(M, (m) => c.act(m)) };
    const k = me.c, e = own[0] ? 0 : 1, o = 1 - e, solo = own[0] && own[1], q = M.z[t.z], mate = [null, null], d = solo ? null : spot(i, o, now); if (d && d[2] === t.ep) mate[o] = d; me.end = e; me.solo = solo;
    if (!k.s && now > g.go + 1500 && !t.fin) { // 重新整理或中途進來：站到隊友旁邊，沒有隊友就照走了多少擺
      const near = mate[o] && now - gh.last(i + '/' + o) < 3000; if (!near && !solo && performance.now() - me.at < 800) return; let P = q.path[t.cp[2]], j = max(0, q.run.findIndex((s) => s / q.len >= t.s)); if (near) { const E = { x: d[0], y: d[1] }, n = nearest(q, E, E, o ? [0, 1] : [1, 0]); P = q.path[n[0]]; j = n[1]; } k.put(P[min(P.length - 1, j)]); k.ep = t.ep;
    }
    const v = [{ x: 0, y: 0 }, { x: 0, y: 0 }]; if (k.s && t.fin) { for (const z of [0, 1]) if (own[z]) v[z] = park(i, z, z ? k.s.b : k.s.a); } else v[e] = input();
    if (solo && k.s && !t.fin) { const w = e ? [0.25, 1] : [1, 0.25], m = me.mem; if (m.z !== t.z || m.ep !== t.ep) Object.assign(m, { z: t.z, ep: t.ep, at: null }); let n = nearest(q, k.s.a, k.s.b, w, m.at); if (!m.at || n[2] > 5) { const f = nearest(q, k.s.a, k.s.b, w); if (!m.at || f[2] < n[2] * 0.5) n = f; } m.at = n; v[o] = assist(q, q.path[n[0]], n[1], [k.s.a, k.s.b], o, now, m, now < t.up + BOOST_MS, exposed(M, t.z, n[0])); } // 隊友斷線：另一頭自動配合
    const r = k.tick({ g, t, own, mate, input: v, now, dt }); if (!k.s) return; me.x = (e ? k.s.b : k.s.a).x; me.y = (e ? k.s.b : k.s.a).y; if (r.hit > 2.5 && now - (me.bump || 0) > 260) { me.bump = now; if (r.at) fx.spark(r.at[0], r.at[1], { s: 0.9, n: 6, c: [C(i), '#ffffff', '#ffe9a0'] }); sound.noise(0.09, 0.12); buzz(14); }
    const T = performance.now(), key = [k.s.a, k.s.b].map((p) => p.x.toFixed(2) + p.y.toFixed(2)).join() + k.ep; still = key !== sentKey ? 0 : still; if (T - sentAt > (still < 3 ? 62 : 450)) { still++; sentAt = T; sentKey = key; c.fast(enc(now, k)); }
  }

  // ---------- 每一隊現在在哪裡 ----------
  function where(i, now, dt) {
    const t = c.g.T[i], mine = me?.i === i && me.c.s, P = (M.z[t.cp[0]].path[t.cp[2]] || [])[t.cp[1]] || [0, 0, 3, 0], E = [0, 1].map((e) => { const s = mine ? (e ? me.c.s.b : me.c.s.a) : null, d = s ? null : spot(i, e, now); return s ? [s.x, s.y] : d && d[2] === t.ep ? [d[0], d[1]] : [P[e * 2], P[e * 2 + 1]]; });
    const shape = shapeAt(M, t, now), a = { x: E[0][0], y: E[0][1] }, b = { x: E[1][0], y: E[1][1] }; [a, b].forEach((p, e) => { const k = (body[i + '/' + e] ||= { x: p.x, y: p.y, vx: 0, vy: 0, dir: 'd', st: {} }), f = 1 - Math.exp(-dt * 12), jump = hypot(p.x - k.x, p.y - k.y) > 1.5; if (dt > 0.001) { k.vx += ((jump ? 0 : (p.x - k.x) / dt) - k.vx) * f; k.vy += ((jump ? 0 : (p.y - k.y) / dt) - k.vy) * f; } k.x = p.x; k.y = p.y; if (hypot(k.vx, k.vy) > 0.7) k.dir = facing(k.vx, k.vy, k.dir); p.k = k; });
    const dx = b.x - a.x, dy = b.y - a.y, l = hypot(dx, dy) || 1; return { i, t, a, b, e: [(a.x + b.x) / 2 + (dy / l) * shape.bend, (a.y + b.y) / 2 - (dx / l) * shape.bend], shape, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, L: l };
  }

  // ---------- 畫 ----------
  const word = (g, t, x, y, px, col = '#fff', w = 0.24, line = INK) => { g.font = `900 ${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = px * w; g.strokeStyle = line; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
  /** 一個畫面：v 是位置和大小，f 是跟著哪一隊 */
  function view(v, f, W, now, dt) {
    const Q = c.g, u = W[f], t = u.t, q = M.z[t.z], R = performance.now(), T = v.T, lv = Q.lv, clock = now - Q.go, k = (cams[v.n] ||= { x: u.x, y: u.y, f });
    const A = q.mid[min(q.mid.length - 1, (u.hint ?? 0) + 8)] || [u.x, u.y], dx = cl(A[0] - u.x, -2.2, 2.2) * 0.8, dy = cl(A[1] - u.y, -1.5, 1.5) * 0.7, tx = t.fin ? M.mouth : u.x + dx, ty = t.fin ? 5.2 : u.y + dy, far = hypot(tx - k.x, ty - k.y); if (k.f !== f || far > 14) { k.x = tx; k.y = ty; k.f = f; } else { const z = 1 - Math.exp(-dt * 3.6); k.x += (tx - k.x) * z; k.y += (ty - k.y) * z; }
    v.x0 = v.w / T > M.W ? (M.W - v.w / T) / 2 : cl(k.x - v.w / T / 2, 0, M.W - v.w / T); v.y0 = cl(k.y - v.h / T / 2, 0, M.H - v.h / T); if (shake > 0.01 && !calm) { v.x0 += sin(R * 0.09) * shake; v.y0 += cos(R * 0.113) * shake; } const { x0, y0 } = v, x1 = x0 + v.w / T, y1 = y0 + v.h / T, on = (x, y, r = 2) => x > x0 - r && x < x1 + r && y > y0 - r && y < y1 + r;
    g.save(); g.beginPath(); g.rect(v.x, v.y, v.w, v.h); g.clip(); g.fillStyle = LOOK[q.id].rock; g.fillRect(v.x, v.y, v.w, v.h); soil.draw(g, M, v, v.px, A); g.translate(v.x - x0 * T, v.y - y0 * T); g.scale(T, T); g.lineCap = g.lineJoin = 'round';
    const S = scenery(M), Z = M.z.filter((z) => z.y < y1 + 2 && z.y + z.h > y0 - 2); if (!lite()) for (const [a, b, id, n] of S.lamps) if (on(a, b, 4)) glow(g, a, b + 0.3, 2.2 + sin(R / 170 + n * 2) * 0.25, LOOK[id].lamp, 0.2 + sin(R / 90 + n) * 0.03);
    // 貼在地上的：水波、軌道警告、落石的影子、地鼠、小水晶、石牆
    for (const z of Z) {
      for (const r of z.rail) { if (abs(r.y - (y0 + y1) / 2) > v.h / T) continue; const C0 = clock < 0 ? { x: null, next: 9e9 } : cart(r, clock, lv), soon = C0.x === null && C0.next < 1400; if (soon) { g.fillStyle = alpha('#ff3b3b', 0.15 + 0.35 * abs(sin(R / 110))); g.fillRect(r.a, r.y - 0.68, r.b - r.a, 1.36); } else if (C0.x !== null) { const a = r.d > 0 ? cl(C0.x, r.a, r.b) : r.a, b = r.d > 0 ? r.b : cl(C0.x, r.a, r.b); g.fillStyle = alpha('#ff3b3b', 0.22); g.fillRect(a, r.y - 0.68, b - a, 1.36); } if (soon) { const x = cl(r.d > 0 ? r.a + 0.9 : r.b - 0.9, x0 + 0.8, x1 - 0.8), b = 1 + abs(sin(R / 110)) * 0.25; g.fillStyle = '#ffd23f'; g.strokeStyle = INK; g.lineWidth = 0.12; g.beginPath(); g.moveTo(x, r.y - 0.75 * b); g.lineTo(x + 0.75 * b, r.y + 0.5 * b); g.lineTo(x - 0.75 * b, r.y + 0.5 * b); g.closePath(); g.stroke(); g.fill(); word(g, '!', x, r.y + 0.08, 0.95, INK, 0); } }
      for (const d of z.drop) if (on(d.x, d.y) && clock > 0) { const s = drop(d, clock, lv); if (s.warn) { const p = s.warn; g.beginPath(); g.ellipse(d.x, d.y + 0.1, 0.45 + p * 0.55, 0.32 + p * 0.38, 0, 0, 7); g.fillStyle = alpha(INK, 0.25 + p * 0.35); g.fill(); g.strokeStyle = alpha('#ff4d3b', 0.5 + 0.5 * sin(R / 60)); g.lineWidth = 0.1; g.stroke(); } }
      for (const m of z.mole) if (on(m.x, m.y)) molehill(g, m, clock < 0 ? { up: 0, warn: 0 } : mole(m, clock, lv), R);
      if (z.k && on(z.x + z.in, z.y + z.h - 4, 3)) { const x = z.x + z.in, y = z.y + z.h - 4; for (let i = 0; i < 2; i++) { const p = (R / 1900 + i / 2) % 1; g.strokeStyle = alpha('#eaffff', 0.7 * (1 - p)); g.lineWidth = 0.07; g.beginPath(); g.ellipse(x, y + 0.14, 0.3 + p * 1.2, 0.2 + p * 0.85, 0, 0, 7); g.stroke(); } }
    }
    for (const m of M.gems) if (Q.got[m.i] === undefined && on(m.x, m.y)) gem(g, m.x, m.y, R, m.i);
    for (const w of M.gates) if (on(w.x, w.y + w.h / 2, 4)) { if (Q.open.includes(w.i)) splinter(g, w); else { gate(g, w, max(0, 1 - (R - (knock[w.i] || -9999)) / 350)); if (abs(u.x - w.x) < 5.5 && abs(u.y - w.y - w.h / 2) < 4) { const b = sin(R / 150) * 0.08; word(g, '一起嘿咻！', w.x + w.w / 2, w.y - 0.15 + b, 0.62, '#ffe45e'); } } }
    if (q.chase && !t.fin) rubble(u, q, now, R, on);
    // 會動的照前後排：礦車、每一隊
    const list = []; for (const z of Z) for (const r of z.rail) { const C0 = clock < 0 ? { x: null } : cart(r, clock, lv); if (C0.x !== null && on(C0.x, r.y, 3)) list.push([r.y + 0.3, () => { g.save(); g.beginPath(); g.rect(r.a, r.y - 3, r.b - r.a, 5); g.clip(); wagon(g, C0.x, r.y, r.d, R); g.restore(); if (Math.random() < dt * 20) fx.spark(C0.x - r.d * 0.9, r.y + 0.75, { s: 0.45, n: 1, c: '#ffd23f', dir: r.d > 0 ? PI + 0.5 : -0.5, wide: 0.8 }); }]); }
    if (!v.bare) for (const w of W) if (on(w.x, w.y, 5)) list.push([w.y + (w.i === f ? 0.01 : 0), () => team(w, f, now, R)]); list.sort((a, b) => a[0] - b[0]); for (const o of list) o[1]();
    for (const z of Z) for (const d of z.drop) if (on(d.x, d.y, 6) && clock > 0) { const s = drop(d, clock, lv), id = d.i + '/' + z.k; if (s.warn > 0.7) { const p = (s.warn - 0.7) / 0.3; boulder(g, d.x, d.y - 0.3 - (1 - p * p) * 8, 0.86, p * 4); } if (s.hit || (s.age && s.age < 900)) { if (s.hit && !wall[id]) { wall[id] = 1; fx.dust(d.x, d.y, { s: 1.4, n: 7 }); fx.bits(d.x, d.y, { s: 1.1, n: 6, c: ['#8a6a62', '#a58279'] }); if (hypot(d.x - u.x, d.y - u.y) < 6) { shake = max(shake, 0.09); sound.noise(0.25, 0.16); } } g.globalAlpha = cl((900 - s.age) / 500); boulder(g, d.x, d.y - 0.15, 0.86, 4); g.globalAlpha = 1; } else wall[id] = 0; }
    fx.draw(g, v.n ? 0 : dt); if (Z.some((z) => z.dark)) dark(v, W, f, now, R, Z.find((z) => z.dark)); if (!v.bare) tags(W, f, v, R, now); g.restore();
  }
  /** 停電：只照亮自己那一頭。前面走過的隊伍會留下發亮的痕跡 */
  function dark(v, W, f, now, R, z) {
    const s = 0.25, w = Math.ceil(v.w * s), hh = Math.ceil(v.h * s), T = v.T; if (dusk.width !== w || dusk.height !== hh) { dusk.width = w; dusk.height = hh; } const q = dusk.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, w, hh); q.setTransform(T * s, 0, 0, T * s, -v.x0 * T * s, -v.y0 * T * s);
    const a = q.createLinearGradient(0, z.y - 0.5, 0, z.y + z.h + 0.5), C0 = '#0b0720'; [[0, 0], [2.6, 0.97], [z.h - 3.4, 0.97], [z.h + 0.6, 0]].forEach(([y, k]) => a.addColorStop(cl(y / (z.h + 1)), alpha(C0, k))); q.fillStyle = a; q.fillRect(v.x0 - 1, v.y0 - 1, v.w / T + 2, v.h / T + 2); q.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, k = 1) => { const b = q.createRadialGradient(x, y, r * 0.35, x, y, r); b.addColorStop(0, `rgba(0,0,0,${k})`); b.addColorStop(0.55, `rgba(0,0,0,${k * 0.75})`); b.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = b; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); }, lamp = LEVEL[c.g.lv].lamp;
    for (const t of W) for (const e of [0, 1]) { const p = e ? t.b : t.a, mine = me?.i === t.i && !c.tv && !t.t.fin; hole(p.x, p.y - 0.2, mine ? (me.solo || me.end === e ? lamp + sin(R / 210) * 0.07 : 1.1) : t.i === f ? 1.9 : 1.1, 1); } for (const [x, y, id] of scenery(M).lamps) if (id === z.id) hole(x, y, 1.2, 0.6); for (const m of M.gems) if (m.z === z.k && c.g.got[m.i] === undefined) hole(m.x, m.y, 1, 0.55);
    g.drawImage(dusk, v.x0, v.y0, w / (T * s), hh / (T * s)); for (const [i, L] of Object.entries(trail)) for (const p of L) { const a2 = cl(1 - (now - p[2]) / 30000); if (a2 > 0) { g.globalAlpha = a2 * 0.75; g.fillStyle = C(+i); g.beginPath(); g.arc(p[0], p[1], 0.11, 0, 7); g.fill(); } } g.globalAlpha = 1;
  }
  function rubble(u, q, now, R, on) { // 從後面滾過來的石頭堆。追到人之後會停一下，已經掉下來的石頭不會消失
    const real = front(u.t, now, c.g.lv), far = q.run[u.hint ?? 0] ?? 0, k0 = u.i + '/' + u.t.zt; if (!(heap[k0] >= real)) heap[k0] = real; const s = max(real, min(heap[k0], far - 1.4)); if (s < -6.5) return; let i = 0; while (i < q.run.length - 1 && q.run[i] < s) i++; const P = (d) => { if (d < 0) { const a = q.mid[0], b = q.mid[min(4, q.mid.length - 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [a[0], a[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, d]; } let j = i; while (j > 0 && q.run[j] > d) j--; const a = q.mid[max(0, j - 2)], b = q.mid[min(q.mid.length - 1, j + 2)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [...q.mid[j], (b[0] - a[0]) / l, (b[1] - a[1]) / l, 0]; };
    for (let n = floor((s - 7) / 0.75); n <= floor(s / 0.75); n++) { const d = n * 0.75; if (d < -8) continue; const [x, y, ux, uy, back] = P(d), age = (s - d) / 0.75; for (let z = -2; z <= 2; z++) { const r = rnd(n * 5 + z), px = x + ux * back - uy * z * 0.72 + (r - 0.5) * 0.4, py = y + uy * back + ux * z * 0.72 + (rnd(n + z * 7) - 0.5) * 0.4, k = cl(age * 1.4 - r * 0.3); if (k <= 0 || !on(px, py)) continue; boulder(g, px, py - 0.25 - (1 - k) * 1.6, 0.5 + r * 0.32, r * 6 + (1 - k) * 3, r > 0.5 ? '#8a5a50' : '#6f4a4a'); } }
    const [x, y] = P(max(0, s)); if (Math.random() < 0.25) fx.dust(x + (Math.random() - 0.5) * 2.4, y + (Math.random() - 0.5), { s: 1.1, n: 1, c: '#b08a7a' }); const near = real - far; if (u.i === me?.i && near > -4) shake = max(shake, 0.02 + cl((near + 4) / 4) * 0.035);
  }
  function team(w, f, now, R) {
    const { i, t, a, b } = w, mine = i === f, U = c.g.T[f], col = C(i), up = now < t.up + BOOST_MS, near = !mine && !t.fin && hypot(w.x - last.x, w.y - last.y) < 3.2, hurt = R - (shock[i]?.t ?? -9999); g.save(); if (near) g.globalAlpha = 0.5; const done = c.g.over || (t.fin && now > t.fin + 900);
    for (const p of [a, b]) if (mine && !c.tv && me?.i === i && me.end === (p === b ? 1 : 0)) { g.strokeStyle = '#ffffff'; g.lineWidth = 0.09; g.beginPath(); g.ellipse(p.x, p.y + 0.3, 0.66 + sin(R / 200) * 0.03, 0.34, 0, 0, 7); g.stroke(); g.fillStyle = alpha(col, 0.35); g.fill(); } else shadow(g, p.x, p.y + 0.3, 0.42, 0.14);
    if (up && Math.random() < 0.6) fx.dust(w.x, w.y + 0.4, { s: 0.8, n: 1, c: '#e9dcc4' }); const j = hurt < 260 ? sin(R / 14) * 0.05 * (1 - hurt / 260) : 0; crystal(g, { x: a.x + j, y: a.y }, { x: b.x + j, y: b.y }, [w.e[0] + j, w.e[1]], w.shape.bend, hurt < 130 ? '#ffffff' : col, t.hp, i + 1, R, { glow: up ? 0.75 : 0.32, up: 0.42 + (up ? abs(sin(R / 60)) * 0.12 : 0) });
    for (const [p, o, e] of [[a, b, 0], [b, a, 1]].sort((x, y) => x[0].y - y[0].y)) { const P = c.pl(t.m[e]), k = p.k, sp = hypot(k.vx, k.vy), down = now < t.st, pull = mine && me?.i === i && me.c.r.pull > 0.3 && !down, x = o.x - p.x, y = o.y - p.y; if (!P) continue;
      figure(g, P, { x: p.x, y: p.y + 0.34, s: 1.24, t: R + e * 170 + i * 90, act: done ? 'win' : down ? (shock[i] && R - shock[i].t < 800 ? 'fall' : 'stuck') : sp > 0.6 ? 'walk' : pull ? 'pull' : 'idle', p: shock[i] ? (R - shock[i].t) / 800 : 1, k: 0.5, at: [x, y], dir: done || down ? 'd' : k.dir, face: P.on === false ? 'sleep' : done ? 'joy' : down ? 'dead' : up ? 'joy' : pull || hurt < 900 ? 'panic' : 'happy', st: k.st, bare: 1, a: near ? 0.5 : 1 }); } g.restore();
  }
  function tags(W, f, v, R, now) { // 名字、喊的話、掉多少
    const px = (n) => n / v.T; for (const w of W) { if (w.t.fin && c.g.over) continue; const own = w.i === f; for (const [p, e] of [[w.a, 0], [w.b, 1]]) { const pid = w.t.m[e], you = pid === c.you && !c.tv, q = says[pid]; if (own || hypot(w.x - W[f].x, w.y - W[f].y) > 3) { const P = c.pl(pid); if (P) { g.globalAlpha = own ? 1 : 0.8; word(g, you ? '你' : [...P.name].slice(0, 5).join(''), p.x, p.y + 0.72, max(px(own ? 13 : 11), 0.28), you ? '#ffe94a' : own ? '#fff' : mix(C(w.i), '#ffffff', 0.5)); g.globalAlpha = 1; } } if (q) { const a = R - q.t; if (a > 700) delete says[pid]; else word(g, q.s, p.x, p.y - 1.15 - ease(cl(a / 200)) * 0.25, 0.55 * ease(cl(a / 120 + 0.3)), '#ffe45e'); } } }
    pops = pops.filter((p) => R - p.t < p.ms); for (const p of pops) { const a = (R - p.t) / p.ms; g.globalAlpha = cl((1 - a) * 3); const w = p.i === undefined ? p : W[p.i]; word(g, p.s, w.x, (p.i === undefined ? w.y : w.y - 1.2) - ease(a) * 0.9, p.z * ease(cl(a * 8 + 0.3)), p.c); g.globalAlpha = 1; }
  }
  const pop = (i, s, col = '#fff', z = 0.7, ms = 1000) => pops.push({ i, s, c: col, z, ms, t: performance.now() });

  /** 直播畫面：兩隊左右，三四隊切四格，再多就看前四名 */
  function screens(now, dt, W) {
    g.setTransform(cv.d, 0, 0, cv.d, 0, 0);     const n = min(4, W.length); if (!pick.length || (W.length > 4 && now - pickAt > 5000) || pick.length !== n) { pick = W.length > 4 ? order(c.g.T).slice(0, 4).sort((a, b) => a - b) : W.map((_, i) => i); pickAt = now; } const cols = n > 1 ? 2 : 1, rows = Math.ceil(n / 2) || 1, gap = 6, top = 46, w = (cv.w - gap * (cols - 1)) / cols, hh = (cv.h - top - gap * (rows - 1)) / rows, T = max(hh / 9.5, w / 20); g.fillStyle = '#120a1e'; g.fillRect(0, 0, cv.w, cv.h);
    pick.forEach((f, k) => { const last1 = n === 3 && k === 2, v = { n: k, x: last1 ? cv.w / 4 : (k % 2) * (w + gap), y: top + floor(k / 2) * (hh + gap), w, h: hh, T, d: cv.d, px: min(64, round(T * cv.d)) }; last = W[f]; view(v, f, W, now, dt); const t = c.g.T[f]; g.fillStyle = '#1c1430b0'; g.fillRect(v.x, v.y, w, 34); g.fillStyle = C(f); g.fillRect(v.x, v.y, 8, 34); g.font = `900 19px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#fff'; g.fillText(names(t), v.x + 18, v.y + 18, w * 0.55); g.textAlign = 'right'; g.fillText(`${t.fin ? PLACE[min(3, t.rank)] + '個到' : M.z[t.z].n}　水晶 ${round(t.hp)}`, v.x + w - 12, v.y + 18); });
  }
  function paint(now, dt) {
    if (!cv.w) return; const Q = c.g, W = Q.T.map((_, i) => where(i, now, dt)); g.setTransform(cv.d, 0, 0, cv.d, 0, 0); shake *= Math.exp(-dt * 7); for (const w of W) { w.hint = near(w); if (M.z[w.t.z].dark && !w.t.fin) { const L = (trail[w.i] ||= []), p = L.at(-1); if (!p || hypot(p[0] - w.x, p[1] - w.y) > 0.75) { L.push([w.x, w.y, now]); if (L.length > 90) L.shift(); } } }
    if (Q.phase === 'end') return dawn(W, now); if (c.tv) return screens(now, dt, W); const i = myT(), t = Q.T[i]; let f = i; if (i < 0 || (t.fin && now > t.fin + 3500)) { const o = order(Q.T); f = o.find((k) => !Q.T[k].fin) ?? o[0]; } watch(i, f); last = W[f]; const T = max(cv.h / VIEW, cv.w / 19); view({ n: 0, x: 0, y: 0, w: cv.w, h: cv.h, T, d: cv.d, px: min(64, round(T * cv.d)) }, f, W, now, dt);
    const S = M.z[Q.T[f].z]; if (i === f) for (const r of S.rail) { const C0 = now < Q.go ? null : cart(r, now - Q.go, Q.lv); if (C0 && C0.x === null && C0.next < 1300 && abs(r.y - W[f].y) < 5 && bell[r.i] !== round((now + C0.next) / 400)) { bell[r.i] = round((now + C0.next) / 400); for (const z of [0, 0.16, 0.32]) sound.tone(1175, 0.1, 'square', 0.05, z); } }
  }
  /** 這一隊走到路線的第幾筆（鏡頭往前看用） */
  const near = (w) => { const q = M.z[w.t.z], k = (near[w.i] ||= { z: -1, j: 0 }); if (k.z !== w.t.z) { k.z = w.t.z; k.j = 0; } let b = k.j, d = 1e9; for (let j = max(0, k.j - 12); j < min(q.mid.length, k.j + 20); j++) { const e = hypot(q.mid[j][0] - w.x, q.mid[j][1] - w.y); if (e < d) { d = e; b = j; } } return (k.j = b); };

  // ---------- 搬出來之後：日出 ----------
  function dawn(W, now) {
    const w = cv.w, hh = cv.h, k = ease(cl((now - c.g.over) / 2600)), R = performance.now(), f = g.createLinearGradient(0, 0, 0, hh); [[0, '#3a4fa0'], [0.35, '#e88aa8'], [0.62, '#ffc27a'], [0.8, '#fff0b8']].forEach(([o, s]) => f.addColorStop(o, s)); g.fillStyle = f; g.fillRect(0, 0, w, hh);
    const sx = w * 0.3, sy = hh * (0.74 - k * 0.3); glow(g, sx, sy, hh * 0.9, '#ffdf8a', 0.75); g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(sx, sy, hh * 0.13, 0, 7); g.fill(); if (!calm) { g.save(); g.translate(sx, sy); g.rotate(R / 9000); g.fillStyle = '#fff3c030'; for (let i = 0; i < 12; i++) { g.rotate(PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-hh * 0.09, -hh * 1.4); g.lineTo(hh * 0.09, -hh * 1.4); g.fill(); } g.restore(); }
    for (const [y, a, s, z] of [[0.62, 0.11, '#b07aa8', 2.1], [0.7, 0.09, '#8f6a9c', 3.3], [0.76, 0.05, '#6fa25a', 1.4]]) { g.fillStyle = s; g.beginPath(); g.moveTo(0, hh); for (let x = 0; x <= w + 20; x += 20) g.lineTo(x, hh * (y - a * (0.5 + 0.5 * sin((x / w) * 6.3 * z + z * 4)))); g.lineTo(w, hh); g.fill(); } const gr = g.createLinearGradient(0, hh * 0.74, 0, hh); gr.addColorStop(0, '#9ccf5a'); gr.addColorStop(1, '#5f9a3e'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, hh); g.lineTo(0, hh * 0.8); g.quadraticCurveTo(w * 0.3, hh * 0.72, w, hh * 0.82); g.lineTo(w, hh); g.fill();
    const o = ranking(c.g.T).slice(0, 4), room = c.tv ? w * 0.5 : w * 0.5, gap = room / (o.length + 0.2), s = min(hh * 0.19, gap * 0.42); g.lineCap = g.lineJoin = 'round'; o.map((i, n) => [i, n]).reverse().forEach(([i, n]) => { const t = c.g.T[i], x = w * 0.02 + gap * (0.55 + n), y = hh * (n ? 0.9 : 0.87), z = n ? s * 0.9 : s * 1.1, L = 1.2 + (worth(t) / 100) * 1.1; g.save(); g.translate(x, y - z * 0.15); g.scale(z, z); trophy(g, L, C(i), t.hp, i + 1, R, !n); g.restore(); t.m.forEach((p, e) => { const P = c.pl(p); if (P) figure(g, P, { x: x + (e ? 1 : -1) * z * 0.72, y: y + z * 0.12, s: z * 1.05, t: R + e * 200 + n * 90, act: n === 0 ? 'win' : n === o.length - 1 ? 'lose' : 'joy', dir: 'd', face: n === 0 ? 'joy' : 'happy', st: (body['e' + p] ||= {}) }); }); });
    fx.draw(g, 0.016); if (!overAt) { overAt = R; }
  }

  // ---------- 上面的數字和字 ----------
  const say = (s, cls = '', ms = 2400) => { msg.replaceChildren(h('span' + (cls ? '.' + cls : ''), s)); clearTimeout(say.t); say.t = setTimeout(() => msg.replaceChildren(), ms); };
  const banner = (z) => { const q = M.z[z]; ban.replaceChildren(...[GROW[q.id] && h('small', GROW[q.id]), h('h2', q.n), h('p', q.tip)].filter(Boolean)); ban.className = 'hl-ban on'; clearTimeout(banner.t); banner.t = setTimeout(() => { ban.className = 'hl-ban'; }, 3400); };
  function roads() { const n = c.g.zs.length; road.replaceChildren(h('div.hl-bar', c.g.zs.map((id) => h('i', { style: { '--c': LOOK[id].lamp } }))), ...c.g.T.map((t, i) => h('u' + (t.m.includes(c.you) && !c.tv ? '.me' : ''), { style: { '--c': C(i) } }, t.m.includes(c.you) && !c.tv ? h('b', '你們') : ''))); roads.n = n; roads.k = c.g.T.length; }
  function watch(i, f) { const s = i >= 0 && f !== i ? f : -1; if (watch.f === s) return; watch.f = s; wrap.classList.toggle('see', s >= 0 || i < 0); if (s >= 0) say(`你們搬完了，看${names(c.g.T[s])}還在搬`, '', 4000); }
  function hud(now) {
    const Q = c.g, i = myT(), t = Q.T[i], left = Q.end - now, warn = Q.rush && left < LAST + 500, cd = Math.ceil((Q.go - now) / 1000); if (roads.k !== Q.T.length || roads.n !== Q.zs.length) roads();
    const s = now < Q.go ? (cd > 3 ? '' : String(cd)) : now < Q.go + 800 ? '出發！' : ''; if (big.textContent !== s) { big.textContent = s; if (s) { big.classList.remove('pop'); void big.offsetWidth; big.classList.add('pop'); if (now < Q.go) sound.tick(); else sound.go(); } }
    clk.textContent = warn ? secs(left) : ''; clk.classList.toggle('hot', warn && left < 10500); if (warn && secs(left) !== count) { count = secs(left); if (count <= 10 && count > 0) sound.tick(); }
    if (performance.now() - hudAt < 120) return; hudAt = performance.now(); Q.T.forEach((q, k) => { const el = road.children[k + 1], p = q.fin ? 1 : (q.z + (me?.i === k ? cl(me.c.prog) : q.s)) / Q.zs.length; if (el) el.style.left = (p * 100).toFixed(1) + '%'; });
    if (!t) return; if (banner.z !== t.z) { banner.z = t.z; banner(t.z); } const hp = String(round(t.hp)), b = val.children[1]; if (b.textContent !== hp) { const down = +hp < +b.textContent; b.textContent = hp; if (down) val.animate([{ transform: 'scale(1.3)', color: '#ff6b6b' }, { transform: 'none' }], 380); } const gm = String(t.gem), e = val.children[2].children[1]; if (e.textContent !== gm) { e.textContent = gm; val.children[2].animate([{ transform: 'scale(1.5)' }, { transform: 'none' }], 300); }
    const sync = LEVEL[Q.lv].sync, wm = now - waitMe < sync, wh = now - waitHim < sync, mode = now < t.up + BOOST_MS ? 'go' : wh ? 'him' : wm ? 'me' : ''; if (hud.m !== mode) { hud.m = mode; btn.className = 'hl-go' + (mode ? ' ' + mode : ''); btn.children[1].textContent = { go: '衝！', him: '快按！', me: '等隊友…', '': '兩人一起按' }[mode]; }
  }
  const pair = (t, i) => h('div.hl-pair', { style: { '--c': C(i) } }, h('div.hl-two', h('span.av.hop', { svg: slimeSVG(c.pl(t.m[0]).c, { hat: c.pl(t.m[0]).hat, face: 'joy' }) }), h('i', { svg: SHARD }), h('span.av.hop', { svg: slimeSVG(c.pl(t.m[1]).c, { hat: c.pl(t.m[1]).hat, face: 'joy' }) })), h('b', names(t)));
  function teams() {
    const i = myT(), t = c.g.T[i], mate = t?.m.find((p) => p !== c.you), ok = h('button.btn.key', { id: 'ok', onclick: () => { ok.disabled = true; ok.textContent = '等其他人…'; c.act({ k: 'ok' }); } }, '知道了'), clk2 = h('b.num'); teams.clk = clk2;
    over.className = 'hl-over on'; over.replaceChildren(h('div.hl-teams', h('div.hl-mine', t ? pair(t, i) : '', h('h2', t ? `你和${c.pl(mate).name}一隊` : c.tv ? '分隊' : '這場你先觀戰'), h('p', !t ? '兩人一隊，比哪一隊又快又完整。' : c.s.players.find((p) => p.id === mate)?.bot ? '隊友是電腦，會跟著你走。你負責帶路。' : '一人扛一頭，要說好往哪邊走。'), t ? h('div.row', ok, clk2) : clk2), h('div.hl-foes', h('b', t ? '對手' : '每一隊'), c.g.T.map((q, k) => (k === i ? null : pair(q, k))))));
  }
  function finale() {
    const o = ranking(c.g.T), w = c.g.T[o[0]]; over.className = 'hl-over on end'; over.replaceChildren(h('div.hl-end', h('h1', w.fin ? '搬出來了，日出！' : '時間到！'), o.slice(0, 5).map((k, n) => { const t = c.g.T[k]; return h('div.hl-rank' + (k === myT() ? '.me' : ''), { style: { '--c': C(k) } }, h('b.num', n + 1), h('div.grow', h('span', names(t)), h('small', `水晶 ${worth(t)}${t.fin ? '' : '（沒搬完）'}${t.gem ? `　小水晶 ${t.gem * GEM}` : ''}${t.fin ? `　${PLACE[min(3, t.rank)]}個到 ${BONUS[min(3, t.rank)]}` : ''}`)), h('b.num', score(t))); }))); if (o[0] === myT()) confetti(); sound.win();
  }

  // ---------- 接上房間 ----------
  /** 分隊的時候，後面先看得到出發的地方 */
  const stage = (now, dt) => { const W = c.g.T.map((_, i) => where(i, now, dt)), f = max(0, myT()), T = max(cv.h / VIEW, cv.w / 19); g.setTransform(cv.d, 0, 0, cv.d, 0, 0); last = W[f]; view({ bare: 1, n: 0, x: 0, y: 0, w: cv.w, h: cv.h, T, d: cv.d, px: min(64, round(T * cv.d)) }, f, W, now, dt); };
  const warm = () => { const q = M.z[0], T = max(cv.h / VIEW, cv.w / 19), px = min(64, round(T * cv.d)); if (soil.px !== px || soil.M !== M) { soil.m.clear(); soil.px = px; soil.M = M; } for (const d of [0, 10, 20]) { const p = q.mid[min(q.mid.length - 1, d)]; if (soil.fetch(M, px, p[0], p[1])) return; } };
  const stop = loop(() => { const t = performance.now(), dt = min(0.05, (t - prev) / 1000); prev = t; if (dead || !c.g?.T || !cv.w) return; const now = c.now(), Q = c.g; if (M?.ids !== Q.zs.join()) { M = build(Q.zs); M.ids = Q.zs.join(); } if (Q.phase === 'team') { if (teams.clk) teams.clk.textContent = secs(Q.until - now) || ''; if (c.tv) screens(now, dt, Q.T.map((_, i) => where(i, now, dt))); else stage(now, dt); g.fillStyle = '#1c1028a8'; g.fillRect(0, 0, cv.w, cv.h); warm(); return; } if (Q.phase === 'play') { control(now, dt); hud(now); } paint(now, dt); });
  const show = () => {
    const p = c.g?.phase; if (!p) return; const k = c.g.T.map((t) => t.m.join()).join('/'); M = build(c.g.zs); M.ids = c.g.zs.join();
    if (p !== phase) { phase = p; wrap.dataset.p = p; if (p === 'team') teams(); else if (p === 'play') { me = null; over.className = 'hl-over'; over.replaceChildren(); roads(); banner.z = -1; } else finale(); } else if (p === 'team' && show.k !== k) teams(); else if (p === 'play' && show.k !== k) roads(); show.k = k;
  };
  window.__live = { kind: 'haul', get me() { return me; }, get M() { return M; }, st, now: () => c.now(), cams };
  return {
    update(x) { c = x; show(); },
    fast(f) { if (!c.g?.T) return; for (const [pid, d] of Object.entries(f)) { if (pid === c.you && !c.tv) continue; const i = c.g.T.findIndex((t) => t.m.includes(pid)); if (i >= 0) for (const e of [0, 1]) { const s = dec(d, e); if (s) gh.push({ [i + '/' + e]: [d[0], ...s] }); } } },
    event(m) {
      if (!c.g?.T || c.g.phase !== 'play' || !M) return; const i = myT(), my = m.i === i, R = performance.now(), b = (e) => body[m.i + '/' + e] || { x: 0, y: 0 }, x = (b(0).x + b(1).x) / 2, y = (b(0).y + b(1).y) / 2, nm = names(c.g.T[m.i] || { m: [] }), see = my || c.tv || hypot(x - last.x, y - last.y) < 8;
      if (m.k === 'zone') { if (my) { sound.ok(); buzz([20, 30, 40]); } if (see) { fx.splash(x, y, { s: 1.6, n: 16, c: ['#8ff6ff', '#eaffff', C(m.i)] }); fx.star(x, y, { s: 1.3, n: 6 }); } }
      if (m.k === 'hey') { says[m.pid] = { s: '嘿！', t: R }; if (my && m.pid !== c.you) { waitHim = c.now(); sound.tone(392, 0.12, 'triangle', 0.16, 0, 520); buzz(20); } }
      if (m.k === 'heave') { const t = c.g.T[m.i]; for (const p of t.m) says[p] = { s: '嘿咻！', t: R }; if (my) { waitHim = 0; waitMe = c.now(); sound.tone(330, 0.22, 'sawtooth', 0.13, 0, 760); sound.noise(0.2, 0.14); buzz(45); } if (see) fx.ring(x, y, { s: 1.5, c: '#fff3b0', flat: 0.6 }); }
      if (m.k === 'break') { const w = M.gates[m.g]; knock[m.g] = R; if (w && see) { for (let k = 0; k < 4; k++) { const Y = w.y + ((k + 0.5) * w.h) / 4; fx.bits(w.x + 0.5, Y, { s: 1.5, n: 6, c: ['#9a8a86', '#c9b8ae', '#86767a'], wide: 5 }); fx.dust(w.x + 0.5, Y, { s: 1.5, n: 3 }); } shake = max(shake, my ? 0.24 : 0.08); pops.push({ x: w.x + 0.5, y: w.y + w.h / 2, s: '撞開了！', c: '#ffe45e', z: 1, ms: 1100, t: R }); } if (my) { sound.boom(); buzz(90); } else if (see) sound.noise(0.3, 0.14); }
      if (m.k === 'gem') { const q = M.gems[m.g]; if (q && see) { fx.star(q.x, q.y, { s: 1, n: 7, c: ['#c9a2ff', '#ffffff', '#e6d3ff'] }); pops.push({ x: q.x, y: q.y - 0.5, s: `+${GEM}`, c: '#e3ccff', z: 0.8, ms: 1000, t: R }); } if (my) { sound.tone(880, 0.1, 'triangle', 0.18); sound.tone(1319, 0.22, 'triangle', 0.18, 0.08); } }
      if (m.k === 'hit') { shock[m.i] = { t: R, w: m.w }; if (see) { fx.bits(x, y - 0.4, { s: 1.1, n: m.d > 4 ? 9 : 4, c: [C(m.i), '#ffffff', mix(C(m.i), '#ffffff', 0.5)] }); if (m.d) pop(m.i, '-' + m.d, '#ff8d8d', m.d > 5 ? 0.95 : 0.65); if (m.w === 'fall') fx.splash(x, y, { s: 1.8, n: 18 }); } if (my) { if (m.w === 'wall' || m.w === 'rush') sound.tone(1500, 0.12, 'triangle', 0.1, 0, 700); else { sound.bad(); sound.noise(0.25, 0.25); shake = max(shake, 0.18); buzz(80); } const S = { cart: '被礦車撞到了！', fall: '掉進水裡了！', chase: '被落石追上了，快跑！' }[m.w]; if (S) say(S, 'bad', 1700); } }
      if (m.k === 'out') { if (my) { confetti(); sound.win(); finAt = R; say(`你們${PLACE[min(3, m.rank)]}個搬出來！`, 'good', 3300); } else { if (!c.tv) sound.alarm(); say(m.rank ? `${nm}也搬出來了` : i >= 0 && !c.g.T[i].fin ? `${nm}搬出來了，剩 45 秒！` : `${nm}搬出來了`, m.rank ? '' : 'bad', 3000); } }
    },
    destroy() { dead = true; stop(); cv.stop(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); clearTimeout(say.t); clearTimeout(banner.t); if (window.__live?.kind === 'haul') delete window.__live; },
  };
}
