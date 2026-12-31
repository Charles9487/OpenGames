import { h, slimeSVG, sound, buzz, loop, confetti, COLORS } from '../ui.js';
import { timerBar, bar, secs } from './common.js';
import { Ghosts, img, draw, canvas, stick, dpr } from '../live.js';
import { figure, facing } from '../body.js';
import { SEG, PERK, TASTE, FUSE, FLAME, STUCK, ICE, HELP, BONE, LIVES, bombAt, cargoAt, CARGO, filled, tiny, spiral, power, powered, toss, solid } from '../engine/games/blast.js';

const ICON = {
  bomb: '<circle cx="50" cy="56" r="33" fill="#6b3fe0"/><circle cx="39" cy="45" r="9" fill="#c9b3ff"/><path d="M62 26q4-16 20-14" stroke="#ffd23f" stroke-width="8" fill="none" stroke-linecap="round"/>',
  fire: '<path d="M50 8c6 20 30 26 30 54a30 30 0 0 1-60 0c0-16 9-20 11-32 7 4 9 8 10 14 6-10 10-20 9-36z" fill="#ff5a3c"/><path d="M50 46c4 11 15 14 15 28a15 15 0 0 1-30 0c0-11 9-15 15-28z" fill="#ffd23f"/>',
  shoe: '<path d="M14 40c10 6 20 4 26-6l34 22c10 4 14 8 14 18H14z" fill="#2fb6ff"/><rect x="12" y="72" width="78" height="11" rx="5" fill="#fff"/><path d="M42 44l-8 10M54 51l-8 10" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
  kick: '<path d="M30 10h24l4 40 26 14c6 4 6 14 0 14H26z" fill="#ff8427"/><path d="M78 20l12-8M82 36h14M78 50l10 6" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/>',
  shield: '<circle cx="50" cy="50" r="38" fill="#7fe3ff" opacity=".55"/><circle cx="50" cy="50" r="38" fill="none" stroke="#fff" stroke-width="6"/><path d="M28 40q6-14 20-16" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>',
  pin: '<circle cx="30" cy="74" r="13" fill="none" stroke="#e2374a" stroke-width="9"/><circle cx="70" cy="74" r="13" fill="none" stroke="#e2374a" stroke-width="9"/><path d="M37 63L64 14M63 63L36 14" stroke="#dfe5f5" stroke-width="9" stroke-linecap="round"/>',
  mix: '<path d="M14 50a36 32 0 0 1 72 0z" fill="#b23ad6"/><circle cx="36" cy="36" r="7" fill="#fff"/><circle cx="60" cy="30" r="8" fill="#fff"/><path d="M38 50h24l4 34H34z" fill="#ffe9c9"/>',
  mega: '<circle cx="50" cy="54" r="40" fill="#ff2f6e"/><circle cx="36" cy="40" r="11" fill="#ffc2d4"/><path d="M50 30v48M26 54h48" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M66 18q4-14 20-12" stroke="#ffd23f" stroke-width="8" fill="none" stroke-linecap="round"/>',
  gold: '<path d="M14 78C8 40 26 14 50 14s42 26 36 64c-2 12-70 12-72 0z" fill="#ffc21f" stroke="#c98500" stroke-width="5"/><path d="M28 48c2-12 8-18 16-20" stroke="#fff6c9" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M38 60q12 10 24 0" stroke="#8a5a00" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="38" cy="50" r="4.500" fill="#8a5a00"/><circle cx="62" cy="50" r="4.500" fill="#8a5a00"/>',
  life: '<path d="M50 86C18 64 8 48 8 32c0-24 32-28 42-8 10-20 42-16 42 8 0 16-10 32-42 54z" fill="#ff2f6e" stroke="#fff" stroke-width="6"/>',
  hot: '<path d="M66 20c18 10 20 36 2 54C54 88 30 90 12 80c24-2 34-14 36-30 2-14 6-26 18-30z" fill="#ff3b30"/><path d="M64 22c-2-8 4-14 12-16" stroke="#2f8f4a" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M62 38c4 10 0 22-10 30" stroke="#ffb0a8" stroke-width="6" fill="none" stroke-linecap="round"/>',
  mochi: '<ellipse cx="50" cy="60" rx="40" ry="28" fill="#fff" stroke="#e5b8c8" stroke-width="5"/><ellipse cx="50" cy="52" rx="30" ry="16" fill="#ffe3ec"/><path d="M20 22q30-22 60 0" stroke="#ff78a8" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="10 12"/><path d="M84 12v14H70" stroke="#ff78a8" stroke-width="7" fill="none" stroke-linecap="round"/>',
  pop: '<path d="M22 34L6 24v52l16-10zM78 34l16-10v52L78 66z" fill="#ff78c2"/><circle cx="50" cy="50" r="28" fill="#8a5cf0"/><path d="M54 26L38 54h12l-4 20 18-30H52z" fill="#ffe04a"/>',
  mint: '<path d="M84 14C40 10 12 34 16 82c46 6 72-20 68-68z" fill="#2fc7a0"/><path d="M24 74L72 28M42 56l-4-20M54 44l20 2" stroke="#d8fff2" stroke-width="6" stroke-linecap="round" fill="none"/>',
  herb: '<path d="M8 46h84c0 26-16 42-42 42S8 72 8 46z" fill="#fff" stroke="#c8cede" stroke-width="5"/><path d="M22 46l6-24 20-4 4 28zM50 46l2-22 22 2 4 20z" fill="#3a2a4a"/><path d="M30 28l12-2M58 32l12 2" stroke="#8c7aa5" stroke-width="5" stroke-linecap="round"/>',
  pud: '<path d="M28 26h44l16 52H12z" fill="#ffd76a"/><path d="M28 22h44l6 20q-8 8-14 0-7 9-14 0-7 9-14 0-7 8-14 0z" fill="#a8551c"/><path d="M8 82h84" stroke="#fff" stroke-width="9" stroke-linecap="round"/>',
};
const BOX = '<rect x="4" y="6" width="92" height="90" rx="16" fill="#8f4a1d"/><rect x="4" y="4" width="92" height="80" rx="16" fill="#e59a45"/><path d="M20 20h60v48H20z" fill="none" stroke="#b8702a" stroke-width="8"/><path d="M22 22l56 44" stroke="#b8702a" stroke-width="8"/>';
const WALL = '<rect x="2" y="2" width="96" height="96" rx="18" fill="#1d3b5e"/><rect x="2" y="2" width="96" height="78" rx="18" fill="#5b86b5"/><path d="M18 20h34" stroke="#a9cdef" stroke-width="8" stroke-linecap="round"/>';
const HOLE = '<circle cx="50" cy="50" r="42" fill="#311a6b"/><circle cx="50" cy="50" r="30" fill="none" stroke="#a56bff" stroke-width="7" stroke-dasharray="30 16"/><circle cx="50" cy="50" r="13" fill="#e6d4ff"/>';
const BUSH = '<path d="M6 92c-8-26 4-42 16-40-2-20 18-30 28-18 12-14 32 0 28 18 14 0 22 20 14 40z" fill="#2f8f4a"/><path d="M14 92c-4-16 4-28 14-26 0-12 16-20 24-10 10-8 24 0 20 14 10 0 14 12 10 22z" fill="#56c46a"/>';
const HOLE0 = '<circle cx="50" cy="50" r="38" fill="#b9b2cc"/><path d="M26 38h48M22 50h56M26 62h48" stroke="#9089a8" stroke-width="7" stroke-linecap="round"/>';
const CRATE = '<rect x="6" y="8" width="88" height="84" rx="16" fill="#7a4fd0"/><rect x="6" y="6" width="88" height="72" rx="16" fill="#a884f5"/><path d="M50 8v70M8 42h84" stroke="#ffd23f" stroke-width="12"/><circle cx="50" cy="42" r="12" fill="#fff"/>';
/** 果凍大王：m 是 0 平常、1 鼓起來、2 被打到 */
const KING = (m) => `<path d="M${m === 1 ? 4 : 10} 92C${m === 1 ? -4 : 2} 50 22 26 50 26s${m === 1 ? 54 : 48} 24 ${m === 1 ? 46 : 40} 66c-2 9-${m === 1 ? 90 : 78} 9-${m === 1 ? 92 : 80} 0z" fill="${m === 2 ? '#fff' : m === 1 ? '#ff4d8d' : '#8a4df0'}" stroke="#3b1a78" stroke-width="4"/><path d="M22 58c3-12 9-19 17-22" stroke="#fff" stroke-opacity=".6" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M28 30L24 6l14 10L50 0l12 16L76 6l-4 24q-22-9-44 0z" fill="#ffc21f" stroke="#a86b00" stroke-width="3.500" stroke-linejoin="round"/><circle cx="50" cy="17" r="4" fill="#ff2f6e"/>${m === 1 ? '<path d="M28 52l12 6-12 6M72 52l-12 6 12 6" stroke="#3b1a78" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="50" cy="76" r="8" fill="#3b1a78"/>' : '<circle cx="36" cy="58" r="8" fill="#fff"/><circle cx="64" cy="58" r="8" fill="#fff"/><circle cx="37" cy="59" r="4.500" fill="#1c0d3b"/><circle cx="63" cy="59" r="4.500" fill="#1c0d3b"/><path d="M26 46l14 5M74 46l-14 5" stroke="#3b1a78" stroke-width="5" stroke-linecap="round"/><path d="M36 76q14-10 28 0" stroke="#3b1a78" stroke-width="5" fill="none" stroke-linecap="round"/>'}`;
const THEME = [['#ffe3ef', '#ffd2e4'], ['#e8e0ff', '#dacfff'], ['#dff6c8', '#cfeeb3'], ['#e3e8f2', '#d3dae8'], ['#ffe6c4', '#ffd8a6']], svg = (k) => `<svg viewBox="0 0 100 100">${ICON[k]}</svg>`, ic = (k) => h('i', { svg: svg(k) }), F = (n) => `900 ${n}px "Chiron GoRound TC",sans-serif`;

export default function blast(root, c0) {
  let c = c0, phase = '', seg = -1, B = null, me = null, preds = [], asked = {}, hits = new Set(), sentAt = 0, sent = '', parts = [], shake = 0, tpAt = -1, lastCell = -1, pass = new Set(), boxes = new Set(), bg = null, bgKey = '', boomed = new Set(), nseq = 0, prev = performance.now(), count = 0, stillAt = 0, seenAt = 0, hold = null;
  const gh = new Ghosts(110), hud = h('div.hud'), body = h('div.full.bl'); root.append(hud, body);
  const W = () => c.g.size[0], H = () => c.g.size[1], my = () => c.g.P?.[c.you], mate = (id) => c.g.team && c.g.team[id] === c.g.team[c.you], tasty = (p, k) => !!p?.taste?.includes(k), nm = (id) => (id === c.you ? '你' : c.pl(id).name), once = (k, ms) => { if (asked[k]) return false; asked[k] = 1; setTimeout(() => delete asked[k], ms); return true; };
  const head = (id, face = 'happy', cls = '') => h('span.av' + cls, { svg: slimeSVG(c.pl(id).c, { hat: c.pl(id).hat, face }) });

  // ---------- 對戰畫面 ----------
  function arena() {
    const tb = timerBar(), clock = h('b.num'), rd = h('b.blseg'); hud.replaceChildren(rd, tb, clock);
    const box = h('div.blbox'), knob = h('div.knob', h('i')), fire = h('button.bombbtn', { id: 'bomb', 'aria-label': '放果凍彈', svg: svg('bomb') }), num = h('em.num'), sub = h('button.bombbtn.sub', { 'aria-label': '第二顆按鈕' }), alt = h('div.blalt'), info = h('div.blinfo'), list = h('div.blist'), msg = h('div.blmsg'), pad = h('div.blpad', list, info, sub, fire, alt); fire.append(num); knob.style.display = 'none';
    body.replaceChildren(box, msg, pad, knob); const cv = canvas(box), v = stick(body, knob);
    fire.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (!tasty(my(), 'mochi')) return press(); clearTimeout(hold); hold = setTimeout(() => { hold = null; press({ d: dirOf() }); }, 260); });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) fire.addEventListener(t, () => { if (hold) { clearTimeout(hold); hold = null; press(); } });
    sub.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (sub.k === 'mega') press({ mega: 1 }); if (sub.k === 'det') { c.act({ k: 'det' }); buzz(20); } });
    box.addEventListener('pointerdown', (e) => { const p = my(); if (p?.st !== 'out' || c.g.phase !== 'play') return; const b = box.getBoundingClientRect(), T = B.T, x = Math.floor((e.clientX - b.left - B.ox) / T), y = Math.floor((e.clientY - b.top - B.oy) / T); if (x >= 0 && y >= 0 && x < W() && y < H()) { c.act({ k: 'gb', c: y * W() + x }); sound.tap(); } });
    B = { tb, clock, rd, cv, v, box, fire, num, sub, alt, info, list, msg, T: 30, ox: 0, oy: 0, big: null }; bgKey = ''; if (!my()) for (const e of [fire, sub, alt, info]) e.style.display = 'none';
    window.__pos = (id) => where(id, c.now()); window.__live = { B, press, get me() { return me; }, blocked, get g() { return c.g; }, now: () => c.now() };
  }
  const crown = () => h('i.bcr', { svg: '<svg viewBox="0 0 100 60"><path d="M8 56L4 10l26 20L50 2l20 28 26-20-4 46z" fill="#ffc21f" stroke="#a86b00" stroke-width="6" stroke-linejoin="round"/></svg>' });
  const dirOf = () => (me?.d ? me.d[0] + me.d[1] * W() : 1);
  const gone = () => { const n = filled(c.g, c.now()); if (B.gn !== n || !B.gone) { B.gn = n; B.sp ??= spiral(W(), H()); B.gone = new Set(B.sp.slice(0, n)); } return B.gone; };
  const bombs = (now) => [...c.g.bombs.map((b) => ({ ...b, at: bombAt(c.g, b, now) })), ...preds.map((p) => ({ ...p, at: p.c, by: c.you, id: 'n' + p.n }))];
  function blocked(x, y, now, forMe = true) { if (x < 0 || y < 0 || x >= W() || y >= H()) return true; const i = y * W() + x; if (c.g.map[i] === '#' || boxes.has(i) || gone().has(i)) return true; const b = bombs(now).find((q) => q.at === i); if (b && !(forMe && pass.has(b.at))) return b; return false; }
  function press(o = {}) {
    const p = my(), now = c.now(), g = c.g; if (g.phase !== 'play' || p?.st !== 'ok' || !me) return; const i = Math.round(me.y) * W() + Math.round(me.x), P = power(p), own = bombs(now).filter((b) => b.by === c.you && !b.gh), ok = (k) => g.map[k] !== '#' && !boxes.has(k) && !gone().has(k) && !(powered(g) && g.hole.includes(k)) && !bombs(now).some((b) => b.at === k);
    if (own.length >= P.bomb) { if (tasty(p, 'pop')) return c.act({ k: 'det' }); return void sound.tone(180, 0.08, 'square', 0.08); }
    let to = i, th = null; if (o.d) { const j = toss(g, i, o.d, ok); if (j != null) { to = j; th = i; } } if (!ok(to)) return void sound.tone(180, 0.08, 'square', 0.08);
    const n = ++nseq; preds.push({ c: to, t: now + FUSE, n, at0: performance.now(), r: P.fire, ...(th != null ? { th, tt: now } : {}), ...(o.mega ? { all: 1 } : {}) }); if (th == null) pass.add(i); seenAt = now; c.act({ k: 'b', c: i, at: Math.round(now), n, ...(o.d ? { d: o.d } : {}), ...(o.mega ? { mega: 1 } : {}) }); th != null ? sound.tone(300, 0.18, 'sine', 0.2, 0, 700) : sound.tone(260, 0.1, 'sine', 0.25, 0, 150); buzz(15);
  }

  const icy = (i, now) => c.g.fl.some((f) => f.i && now > f.t + FLAME && now < f.t + FLAME + ICE && f.i.includes(i));
  /** 果凍大王現在的位置：[x, y, 離地多高]，x、y 是左上角 */
  function king(now) { const b = c.g.boss; if (!b) return null; if (now < b.t0) return [b.x, b.y, ((b.t0 - now) / 1800) * 9]; const k = Math.min(1, Math.max(0, (now - b.h) / 420)); return b.n ? [b.fx + (b.x - b.fx) * k, b.fy + (b.y - b.fy) * k, Math.sin(k * Math.PI) * 0.7] : [b.x, b.y, 0]; }
  function walk(dt, now) {
    const p = my(); if (!p || p.st !== 'ok' || !me) return; let vx = B.v.x, vy = B.v.y; const g = c.g, mix = g.mix && g.mix.by !== c.you && !mate(g.mix.by) && now < g.mix.t; if (mix) { vx = -vx; vy = -vy; }
    let sp = power(p).speed * dt, moved = false, strong = Math.max(Math.abs(vx), Math.abs(vy)) > 0.28; if (now < (p.glue || 0)) strong = false;
    const go = (dx, dy, dist) => { // 一次只走一個方向；碰到轉角會自動對齊走道
      const along = dx ? 'x' : 'y', cross = dx ? 'y' : 'x', d = dx || dy, cr = me[cross], near = Math.round(cr), other = cr > near ? near + 1 : near - 1, a = Math.round(me[along] + d * 0.001), lanes = Math.abs(cr - near) > 0.14 ? [near, other] : [near]; let lane = null, hit = null;
      for (const l of lanes) { const q = blocked(dx ? a + d : l, dx ? l : a + d, now); if (!q) { lane = l; break; } if (l === near) hit = q; }
      if (lane == null) { const room = (a - me[along]) * d; if (room > 0.001) { me[along] += d * Math.min(room, dist); const off = near - cr; me[cross] += Math.sign(off) * Math.min(Math.abs(off), dist); return true; } if (hit && hit !== true && p.u.kick && typeof hit.id === 'number' && !hit.k && once('k' + hit.id, 500)) { c.act({ k: 'boot', id: hit.id, d: dx ? dx : dy * W(), at: Math.round(now) }); sound.tone(180, 0.12, 'square', 0.12, 0, 420); } return false; }
      const off = lane - cr; if (Math.abs(off) > 0.001) { const s = Math.min(Math.abs(off), dist); me[cross] += Math.sign(off) * s; dist -= s * 0.6; } if (dist > 0 && Math.abs(lane - me[cross]) < 0.35) me[along] += d * dist; return true;
    };
    const face = (dx, dy) => { me.d = [dx, dy]; if (dx) me.face = dx; }, here = () => Math.round(me.y) * W() + Math.round(me.x);
    if (me.sl && icy(here(), now)) { moved = go(...me.sl, 7.5 * dt); if (!moved) me.sl = null; } else {
      me.sl = null; if (strong) { const hx = Math.abs(vx) > Math.abs(vy); hx ? face(Math.sign(vx), 0) : face(0, Math.sign(vy)); moved = go(...me.d, sp); if (!moved) { if (hx && Math.abs(vy) > 0.35) { moved = go(0, Math.sign(vy), sp); if (moved) face(0, Math.sign(vy)); } else if (!hx && Math.abs(vx) > 0.35) { moved = go(Math.sign(vx), 0, sp); if (moved) face(Math.sign(vx), 0); } } if (moved && icy(here(), now)) { me.sl = [...me.d]; if (once('ice', 400)) sound.tone(1200, 0.25, 'sine', 0.08, 0, 1900); } }
    }
    me.mv = moved; if (moved) stillAt = now; let i = here(); const on = powered(g), belt = on && g.belts.find((b) => b.p.includes(i)); if (belt) Math.abs(belt.d) === 1 ? go(belt.d, 0, 1.7 * dt) : go(0, Math.sign(belt.d), 1.7 * dt); i = here();
    if (on && g.hole.includes(i) && lastCell !== i && Math.hypot(me.x - Math.round(me.x), me.y - Math.round(me.y)) < 0.3 && now - tpAt > 700) { const to = g.hole[1 - g.hole.indexOf(i)]; me.x = to % W(); me.y = Math.floor(to / W()); tpAt = now; i = to; sound.tone(400, 0.25, 'sine', 0.2, 0, 1200); }
    lastCell = i; for (const k of pass) if (Math.abs(me.x - (k % W())) >= 0.92 || Math.abs(me.y - Math.floor(k / W())) >= 0.92) pass.delete(k);
    if (g.item[i] && once('i' + i, 700)) c.act({ k: 'take', c: i });
    if (gone().has(i)) { if (once('crush', 500)) c.act({ k: 'crush', c: i }); return; }
    if (now >= (p.inv || 0)) {
      const b = g.boss, K = b && !b.dead ? king(now) : null; if (K && now > b.t0 && K[2] < 0.35 && Math.abs(me.x - K[0] - 0.5) < 1.12 && Math.abs(me.y - K[1] - 0.5) < 1.12 && once('king', 400)) return c.act({ k: 'hit', by: 'boss', c: i });
      for (const f of g.fl) if (!hits.has(f.id) && now >= f.t && now < f.t + FLAME && f.c[i] !== undefined && Math.abs(me.x - (i % W())) < 0.45) { hits.add(f.id); return c.act({ k: 'hit', f: f.id, by: f.c[i], c: i }); }
    }
    if (now >= (p.glue || 0)) for (const id of g.ps) { const q = g.P[id]; if (id === c.you || q?.st !== 'stuck' || q.deal || now - q.t <= 500) continue; const o = where(id, now); if (o && Math.hypot(o[0] - me.x, o[1] - me.y) < 0.8 && once('t' + id, 400)) c.act({ k: 'touch', pid: id }); }
  }
  const where = (id, now) => { if (id === c.you && me) return [me.x, me.y, me.face, 0]; const P = c.g.P[id]; if (!P) return null; return gh.last(id) >= (P.inv || 0) - 2100 && gh.at(id, now) || [...P.at, 1, 0]; };

  function ground() { // 地板、牆、設備只在有變化時重畫
    const k = c.g.map + powered(c.g) + B.T; if (k === bgKey) return; const T = B.T, d = dpr(), o = document.createElement('canvas'); o.width = W() * T * d; o.height = H() * T * d; const g = o.getContext('2d'), on = powered(c.g); g.scale(d, d); let okay = true; const th = THEME[c.g.kind];
    for (let i = 0; i < W() * H(); i++) { const x = (i % W()) * T, y = Math.floor(i / W()) * T, ch = c.g.map[i]; g.fillStyle = th[(i + (W() % 2 ? 0 : Math.floor(i / W()))) % 2]; g.fillRect(x, y, T + 0.5, T + 0.5); const s = ch === '#' ? img(WALL) : c.g.hole.includes(i) ? img(on ? HOLE : HOLE0) : null; if (s) { if (!s.complete) okay = false; draw(g, s, x, y, T); } }
    for (const b of c.g.belts) for (const i of b.p) { g.save(); g.translate(((i % W()) + 0.5) * T, (Math.floor(i / W()) + 0.5) * T); g.rotate(b.d === 1 ? 0 : b.d === -1 ? Math.PI : b.d > 0 ? Math.PI / 2 : -Math.PI / 2); g.fillStyle = on ? '#3c4763' : '#a9b0c4'; g.fillRect(-T / 2, -T * 0.42, T + 0.5, T * 0.84); g.strokeStyle = on ? '#ffd23f' : '#c3c9d8'; g.lineWidth = T * 0.1; g.lineCap = 'round'; for (const q of [-0.2, 0.14]) { g.beginPath(); g.moveTo(T * (q - 0.08), -T * 0.2); g.lineTo(T * (q + 0.12), 0); g.lineTo(T * (q - 0.08), T * 0.2); g.stroke(); } g.restore(); }
    bg = o; if (okay) bgKey = k;
  }

  /** 角色現在在做什麼：走、放炸彈、丟炸彈、踢、被黏住 */
  const guys = {};
  function guy(id, x, y, now, q) {
    const w = (guys[id] ||= { x, y, dir: 'd', st: {}, t: 0, mv: 0 }), dx = x - w.x, dy = y - w.y, mine = id === c.you; w.x = x; w.y = y; if (Math.hypot(dx, dy) > 0.004 && Math.hypot(dx, dy) < 1.5) { w.mv = now; w.dir = facing(dx, dy, w.dir); } if (mine && me?.d) w.dir = facing(...me.d);
    const run = mine ? me?.mv : now - w.mv < 120; if (run || q.st !== 'ok') w.t = now; else if (now - w.t > 700) w.dir = 'd';
    if (q.st === 'stuck') return { w, act: 'stuck' }; for (const b of bombs(now)) { const a = now - (b.t - FUSE), z = b.tt ? now - b.tt : -1; if (b.by === id && z >= 0 && z < 300) return { w, act: 'toss', p: z / 220 }; if (b.by === id && b.th == null && a >= 0 && a < 230) return { w, act: 'plant' }; const k = b.k ? now - b.k.t : -1; if (k >= 0 && k < 240 && Math.hypot((b.c % W()) - x, Math.floor(b.c / W()) - y) < 1.4) return { w, act: 'kick' }; }
    return now < (q.glue || 0) ? { w, act: 'stuck', k: 0.45 } : { w, act: run ? 'walk' : 'idle' };
  }

  function paint(now, dt) {
    const { cv } = B, g = cv.g, G = c.g, TOP = 0.4, T = Math.min(cv.w / W(), cv.h / (H() + TOP)), ox = (cv.w - T * W()) / 2, oy = (cv.h - T * (H() + TOP)) / 2 + T * TOP; if (!T) return; Object.assign(B, { T, ox, oy }); g.clearRect(0, 0, cv.w, cv.h); ground(); g.save(); g.translate(ox + (shake > 0 ? (Math.random() - 0.5) * shake : 0), oy + (shake > 0 ? (Math.random() - 0.5) * shake : 0)); shake = Math.max(0, shake - dt * 40);
    if (bg) g.drawImage(bg, 0, 0, W() * T, H() * T); const XY = (i) => [(i % W()) * T, Math.floor(i / W()) * T], cols = (id) => (id === 'boss' ? '#8a4df0' : COLORS[c.pl(id).c]);
    for (const f of G.fl) if (f.i && now > f.t + FLAME && now < f.t + FLAME + ICE) { const k = Math.min(1, (f.t + FLAME + ICE - now) / 500); g.globalAlpha = 0.75 * k; for (const i of f.i) { const [x, y] = XY(i); g.fillStyle = '#bff4ff'; rr(g, x + 1, y + 1, T - 2, T - 2, T * 0.2); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x + T * 0.2, y + T * 0.5); g.lineTo(x + T * 0.5, y + T * 0.2); g.lineTo(x + T * 0.62, y + T * 0.2); g.lineTo(x + T * 0.2, y + T * 0.62); g.fill(); } g.globalAlpha = 1; }
    for (const [i, it] of Object.entries(G.item)) { const [x, y] = XY(+i), b = Math.sin(now / 200 + +i) * T * 0.05; if (it[0] === 'g') { const n = +it.slice(1); for (let k = 0; k < n; k++) draw(g, img(ICON.gold), x + T * (0.2 + (n > 1 ? (k - (n - 1) / 2) * 0.2 : 0)), y + T * 0.18 + b + (k % 2) * T * 0.08, T * 0.6); continue; } g.fillStyle = '#fff'; g.beginPath(); g.arc(x + T / 2, y + T / 2 + b, T * 0.43, 0, 7); g.fill(); draw(g, img(ICON[it]), x + T * 0.17, y + T * 0.17 + b, T * 0.66); }
    for (const b of bombs(now)) {
      let [x, y] = XY(b.at), up = 0; if (b.k) { const f = Math.min(b.k.n, Math.max(0, (now - b.k.t) / 110)); x = ((b.c % W()) + (Math.abs(b.k.d) === 1 ? Math.sign(b.k.d) * f : 0)) * T; y = (Math.floor(b.c / W()) + (Math.abs(b.k.d) > 1 ? Math.sign(b.k.d) * f : 0)) * T; } if (b.th != null && now - b.tt < 320) { const k = Math.max(0, (now - b.tt) / 320), [a, e] = XY(b.th); x = a + (x - a) * k; y = e + (y - e) * k; up = Math.sin(k * Math.PI) * T * 0.9; }
      const left = b.t - now, s = (b.gh ? 0.3 : b.all ? 0.56 : 0.4) * (1 + Math.sin(now / (left < 700 ? 45 : 110)) * 0.09); g.fillStyle = '#0003'; g.beginPath(); g.ellipse(x + T / 2, y + T * 0.86, T * 0.34, T * 0.11, 0, 0, 7); g.fill(); g.fillStyle = left < 700 && Math.floor(now / 90) % 2 ? '#fff' : cols(b.by); g.beginPath(); g.arc(x + T / 2, y + T * 0.52 - up, T * s, 0, 7); g.fill(); g.lineWidth = T * 0.06; g.strokeStyle = b.all ? '#ffd23f' : '#2c2145'; g.stroke(); g.fillStyle = '#fffc'; g.beginPath(); g.arc(x + T * 0.38, y + T * 0.38 - up, T * 0.09, 0, 7); g.fill();
    }
    for (const i of boxes) { const [x, y] = XY(i); draw(g, img(BOX), x + 1, y + 1, T - 2); }
    for (const k of G.cargo) { const p = G.belts[k.b].p, f = (now - k.t) / CARGO; if (f < 0) continue; const a = Math.min(p.length - 1, Math.floor(f)), q = Math.min(1, f - a), [x0, y0] = XY(p[a]), [x1, y1] = XY(p[a + 1] ?? G.belts[k.b].out); draw(g, img(CRATE), x0 + (x1 - x0) * q + T * 0.1, y0 + (y1 - y0) * q + T * 0.06, T * 0.8); }
    for (const f of G.fl) { const a = now - f.t; if (a < 0 || a > FLAME + 120) continue; const k = a < 70 ? a / 70 : a > FLAME ? 1 - (a - FLAME) / 120 : 1; for (const [i, by] of Object.entries(f.c)) { const [x, y] = XY(+i), s = T * (0.5 + 0.5 * k); g.globalAlpha = 0.92 * k; g.fillStyle = cols(by); rr(g, x + (T - s) / 2, y + (T - s) / 2, s, s, s * 0.36); g.fillStyle = '#ffffffb0'; g.beginPath(); g.arc(x + T * 0.5, y + T * 0.5, s * 0.22, 0, 7); g.fill(); } g.globalAlpha = 1; }
    const list = G.ps.filter((id) => G.P[id] && ['ok', 'stuck'].includes(G.P[id].st)).map((id) => [id, where(id, now)]).filter((a) => a[1]), K = G.boss && king(now); if (K && (!G.boss.dead || now - G.boss.dead < 200)) list.push(['boss', [K[0], K[1] + 0.9]]); list.sort((a, b) => a[1][1] - b[1][1]);
    const cap = (t, x, y, n, col = '#2c2145', line = '#fff') => { g.font = F(n); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = Math.max(3, n * 0.24); g.strokeStyle = line; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); }, fs = Math.max(10, T * 0.27);
    let chased = null;
    for (const [id, [x, y, , hid]] of list) {
      if (id === 'boss') { drawKing(g, G.boss, K, T, now, cap); continue; }
      const P = c.pl(id), q = G.P[id], mine = id === c.you, i = Math.round(y) * W() + Math.round(x), inB = G.map[i] === ',' && !boxes.has(i), sneak = mine ? tasty(q, 'herb') && hidden(now) : hid === 1; if ((inB || sneak) && !mine && !mate(id) && !c.tv && q.st === 'ok' && !(me && Math.hypot(me.x - x, me.y - y) < 1.6 && !sneak)) continue;
      const X = x * T, Y = y * T, A = guy(id, x, y, now, q); g.globalAlpha = sneak ? 0.35 : inB ? 0.65 : now < (q.inv || 0) && Math.floor(now / 110) % 2 ? 0.45 : 1; g.fillStyle = '#0003'; g.beginPath(); g.ellipse(X + T / 2, Y + T * 0.9, T * 0.36, T * 0.11, 0, 0, 7); g.fill(); if (mine) { g.strokeStyle = '#2c2145'; g.lineWidth = 3; g.beginPath(); g.ellipse(X + T / 2, Y + T * 0.88, T * 0.46, T * 0.17, 0, 0, 7); g.stroke(); } if (G.team) { g.strokeStyle = G.team[id] ? '#2f7bff' : '#ff3b4e'; g.lineWidth = 4; g.beginPath(); g.ellipse(X + T / 2, Y + T * 0.88, T * 0.44, T * 0.16, 0, 0, 7); g.stroke(); }
      figure(g, P, { x: X + T / 2, y: Y + T * 0.9, s: T * 1.24, t: now + P.c * 90, act: A.act, dir: A.act === 'stuck' ? 'd' : A.w.dir, st: A.w.st, k: A.k, p: A.p, bare: 1, face: q.st === 'stuck' ? 'panic' : now < (q.glue || 0) ? 'worry' : 'happy' }); if (q.u.shield) { g.strokeStyle = '#4fd0ff'; g.lineWidth = 3; g.beginPath(); g.arc(X + T / 2, Y + T * 0.45, T * 0.6, 0, 7); g.stroke(); }
      if (now < (q.glue || 0)) { g.fillStyle = '#ffd76acc'; g.beginPath(); g.ellipse(X + T / 2, Y + T * 0.85, T * 0.5, T * 0.2, 0, 0, 7); g.fill(); }
      if (q.st === 'stuck') { const k = 1 - (now - q.t) / STUCK; g.fillStyle = '#7fe8c288'; g.beginPath(); g.arc(X + T / 2, Y + T * 0.42, T * 0.68, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(X + T / 2, Y + T * 0.42, T * 0.68, -1.57, -1.57 + 6.28 * Math.max(0, k)); g.stroke(); }
      g.globalAlpha = 1; let ty = Math.max(Y - T * 0.42, fs * 0.9 - T * TOP); if (!mine) { cap(P.name, X + T / 2, ty, fs); ty -= fs * 1.05; } if (G.seg === 3) { const n = q.lives, s = T * 0.26; for (let k = 0; k < n; k++) draw(g, img(ICON.life), X + T / 2 + (k - n / 2) * s, ty - s * 0.75, s); } else if (G.boss?.to === id && !G.boss.dead) chased = () => cap(mine ? '大王追你！' : '被大王追', X + T / 2, ty, fs, '#fff', '#8a4df0');
      if (q.st === 'stuck' && q.help) bubble(g, X + T / 2, Y - T * 0.76, T, q.deal ? '考慮中…' : `出 ${HELP} 顆，放我走！`);
    }
    for (let i = 0; i < G.map.length; i++) if (G.map[i] === ',' && !boxes.has(i)) { const [x, y] = XY(i); draw(g, img(BUSH), x, y + T * 0.12, T, T * 0.92); } chased?.(); // 被大王追的字不要被草叢蓋住
    const go = gone(); for (const i of go) { const [x, y] = XY(i); g.fillStyle = '#35c98a'; g.fillRect(x - 0.5, y - 0.5, T + 1, T + 1); g.fillStyle = '#7fe8b8'; g.beginPath(); g.arc(x + T * 0.35, y + T * 0.35, T * 0.13, 0, 7); g.fill(); }
    if (G.phase === 'play') { const n = filled(G, now + 1800); for (let k = go.size; k < n; k++) { const [x, y] = XY(B.sp[k]); g.fillStyle = `rgba(53,201,138,${0.35 + 0.3 * Math.sin(now / 60)})`; g.fillRect(x, y, T, T); } }
    parts = parts.filter((p) => (p.l -= dt) > 0); for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 9 * dt; g.fillStyle = p.c; g.globalAlpha = Math.min(1, p.l * 2.5); g.beginPath(); g.arc(p.x * T, p.y * T, p.s * T, 0, 7); g.fill(); } g.globalAlpha = 1;
    if (G.mix && now < G.mix.t && G.mix.by !== c.you && !mate(G.mix.by)) { g.fillStyle = '#b23ad633'; g.fillRect(0, 0, W() * T, H() * T); }
    g.restore();
  }
  function bubble(g, x, y, T, t) { const n = Math.max(11, T * 0.3); g.font = F(n); const w = g.measureText(t).width + n; g.fillStyle = '#fff'; g.strokeStyle = '#ff2f6e'; g.lineWidth = 2.5; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - n * 1.6, w, n * 1.7, n * 0.6) : g.rect(x - w / 2, y - n * 1.6, w, n * 1.7); g.fill(); g.stroke(); g.fillStyle = '#d3154f'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(t, x, y - n * 0.4); }
  function drawKing(g, b, [x, y, z], T, now, cap) {
    const puff = now > b.sp - 2000 && now < b.sp, X = (x + 1) * T, Y = (y + 2) * T, land = Math.max(0, 1 - Math.abs(now - b.h - 460) / 120), hurt = b.hurt && now - b.hurt < 160, s = T * (puff ? 2.35 + Math.sin(now / 50) * 0.1 : 2.2), sx = 1 + land * 0.16 - Math.min(0.1, z * 0.1), sy = 1 - land * 0.16 + Math.min(0.1, z * 0.1);
    g.fillStyle = '#0004'; g.beginPath(); g.ellipse(X, Y - T * 0.12, T * Math.max(0.35, 0.95 - z * 0.12), T * Math.max(0.1, 0.3 - z * 0.04), 0, 0, 7); g.fill(); if (b.dead) return; draw(g, img(KING(hurt ? 2 : puff ? 1 : 0), '0 0 100 100', 320), X - (s * sx) / 2, Y - z * T - s * sy, s * sx, s * sy);
    if (now < b.t0) return; const w = T * 1.9, k = b.hp / b.max, yy = Y - z * T - s * sy - T * 0.2; g.fillStyle = '#2c2145'; rr(g, X - w / 2 - 2, yy - 2, w + 4, T * 0.22 + 4, 5); g.fillStyle = '#ff2f6e'; rr(g, X - w / 2, yy, Math.max(4, w * k), T * 0.22, 4); if (puff) cap('要噴了！', X, yy - T * 0.12, T * 0.42, '#fff', '#ff2f6e');
  }
  const rr = (g, x, y, w, hh, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, hh, r) : g.rect(x, y, w, hh); g.fill(); };
  const burst = (x, y, col, n = 12) => { for (let i = 0; i < n; i++) parts.push({ x: x + 0.5, y: y + 0.5, vx: (Math.random() - 0.5) * 7, vy: -Math.random() * 5, l: 0.4 + Math.random() * 0.4, s: 0.06 + Math.random() * 0.09, c: col }); };
  const hidden = (now) => now - stillAt > 1500 && now - seenAt > 3000;
  const shout = (t, cls = '') => { if (!B) return; B.box.querySelector('.blshout')?.remove(); const e = h('div.blshout' + cls, t); B.box.append(e); setTimeout(() => e.remove(), 1900); };

  // ---------- 兩側的資訊和按鈕 ----------
  function sides(now) {
    const g = c.g, p = my(), top = Math.max(1, ...g.ps.map((id) => g.P[id].gold)), last = g.seg === 3, k = JSON.stringify([last, g.ps.map((id) => { const q = g.P[id]; return [id, last ? q.lives : q.gold, q.st, c.pl(id).on]; }), p?.bet]); if (B.list.k !== k) { B.list.k = k; B.list.replaceChildren(...g.ps.filter((id) => c.s.players.some((q) => q.id === id)).slice(0, 9).map((id) => { const q = g.P[id]; return h('span.bp' + (id === c.you ? '.me' : '') + (q.st === 'out' ? '.gone' : '') + (g.team ? (g.team[id] ? '.t1' : '.t0') : ''), head(id, q.st === 'stuck' ? 'panic' : q.st === 'out' ? 'dead' : 'happy'), ic(last ? 'life' : 'gold'), h('b.num', last ? q.lives : q.gold), !last && q.gold === top ? crown() : '', p?.bet === id ? h('small', '押') : ''); })); }
    if (!p) return; const out = p.st === 'out', stuck = p.st === 'stuck', own = bombs(now).filter((b) => b.by === c.you && !b.gh).length, n = power(p).bomb - own, det = tasty(p, 'pop') && own > 0 && p.st === 'ok', deal = g.ps.find((id) => g.P[id].deal?.by === c.you), bets = out && p.betT && !p.bet && !g.team && now < p.betT;
    B.num.textContent = Math.max(0, n); B.fire.classList.toggle('no', (n < 1 && !det) || p.st !== 'ok'); const sk = p.st !== 'ok' ? '' : p.u.mega && last ? 'mega' : det ? 'det' : ''; if (B.sub.k !== sk) { B.sub.k = sk; B.sub.style.display = sk ? '' : 'none'; if (sk) B.sub.replaceChildren(ic(sk === 'mega' ? 'mega' : 'pop'), h('small', sk === 'mega' ? '巨無霸' : '引爆')); }
    const ak = deal ? 'd' + deal : stuck ? 's' + !!p.u.pin + (powered(g) && p.gold >= HELP && !p.help) + !!p.help + !!p.deal : bets ? 'b' + g.ps.filter((id) => g.P[id].st !== 'out') : ''; if (B.alt.k !== ak) {
      B.alt.k = ak; const hit = (t, cls, f) => h('button.btn' + cls, { onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); f(); } }, t); B.alt.className = 'blalt' + (bets ? ' bets' : '');
      B.alt.replaceChildren(...(deal ? [hit(`收 ${HELP} 顆放人`, '.ok#deal1', () => { sound.ok(); c.act({ k: 'deal', pid: deal, v: 1 }); }), hit('戳破！', '.key#deal0', () => { sound.pop(); c.act({ k: 'deal', pid: deal, v: 0 }); })] : stuck ? [p.u.pin && !p.deal ? hit('剪開！', '.key.cut2#cut', () => c.act({ k: 'pin' })) : '', powered(g) && p.gold >= HELP && !p.help ? hit(`出 ${HELP} 顆求救`, '.ok#help', () => { sound.tone(600, 0.2, 'triangle', 0.2, 0, 900); c.act({ k: 'help' }); }) : ''] : bets ? [h('b', '押誰會贏'), ...g.ps.filter((id) => g.P[id].st !== 'out').slice(0, 7).map((id) => h('button.bet', { 'data-bet': id, onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); sound.ok(); c.act({ k: 'bet', pid: id }); } }, head(id), c.pl(id).name))] : [])); if (deal) { sound.alarm(); buzz(40); }
    } B.fire.style.visibility = out || stuck || deal ? 'hidden' : ''; if (deal || stuck) B.sub.style.display = 'none'; else if (sk) B.sub.style.display = '';
    const s = deal ? `${c.pl(deal).name} 出 ${HELP} 顆求你放人` : bets ? '命用完了，押一個會贏的人' : out ? (g.phase !== 'play' ? '' : (p.bet ? `你押 ${c.pl(p.bet).name}。` : '') + (now >= (p.gt || 0) ? '點地圖丟小果凍彈' + (p.back || tiny(g, now) ? '' : '，炸到人就能回場') : '小果凍彈準備中…')) : p.st === 'down' ? '被戳破了，馬上回來' : stuck ? (p.deal ? `${c.pl(p.deal.by).name} 正在考慮…` : p.help ? '等人來收錢' : g.team ? '被黏住了！等隊友碰你一下' : '被黏住了！別被碰到') : now < (p.glue || 0) ? '布丁黏腳！動不了' : g.mix && g.mix.by !== c.you && !mate(g.mix.by) && now < g.mix.t ? '迷糊了，方向相反！' : ''; if (B.msg.s !== s) { B.msg.s = s; B.msg.textContent = s; B.msg.style.display = s ? '' : 'none'; }
    const ik = JSON.stringify([p.u, p.taste]); if (B.info.s !== ik) { B.info.s = ik; B.info.replaceChildren(...p.taste.map((t) => h('span.ta', ic(t))), ...['bomb', 'fire', 'shoe', 'kick', 'shield', 'pin'].filter((q) => p.u[q]).map((q) => h('span', ic(q), h('b.num', p.u[q])))); }
  }

  const stop = loop(() => {
    const t = performance.now(), dt = Math.min(0.05, (t - prev) / 1000); prev = t; const g = c.g; if (!g || !B || !['ready', 'gap', 'play'].includes(g.phase)) return; const now = c.now();
    preds = preds.filter((p) => t - p.at0 < 700 && !g.bombs.some((b) => b.n === p.n && b.by === c.you));
    for (const f of g.fl) if (now >= f.t && !boomed.has(f.id)) { boomed.add(f.id); if (now - f.t < 900) { sound.noise(0.28, 0.32); sound.tone(120, 0.25, 'sawtooth', 0.16, 0, 45); shake = Math.min(12, shake + 5); if (my()?.st === 'ok') buzz(25); for (const i of Object.keys(f.c)) if (Math.random() < 0.6) burst(+i % W(), Math.floor(+i / W()), '#fff', 2); } }
    const k = g.boss; if (k && !k.dead && k.n !== B.hop && now > k.h + 420) { B.hop = k.n; if (k.n) { shake = Math.min(9, shake + 3.5); sound.tone(90, 0.12, 'sine', 0.22, 0, 45); } }
    if (g.phase === 'play') { const p = my(); if (p && p.sp !== me?.sp && p.st === 'ok') { me = { x: p.at[0], y: p.at[1], face: 1, d: [1, 0], mv: false, sp: p.sp }; lastCell = -1; pass = new Set(); stillAt = now; } walk(dt, now); if (me && ['ok', 'stuck'].includes(my()?.st) && !c.tv) { const hid = tasty(my(), 'herb') && hidden(now) && my().st === 'ok' ? 1 : 0, s = me.x.toFixed(2) + me.y.toFixed(2) + hid; if (t - sentAt > (s !== sent ? 80 : 600)) { sentAt = t; sent = s; c.fast([Math.round(now), +me.x.toFixed(2), +me.y.toFixed(2), me.face, hid]); } } }
    paint(now, dt); sides(now); const len = SEG[g.seg].ms, left = g.t0 + len - now; bar(B.tb, g.phase === 'play' ? left / len : 1); B.clock.textContent = g.phase === 'play' ? secs(left) : ''; if (g.phase === 'play' && left < 5400 && secs(left) !== B.tk) { B.tk = secs(left); sound.tick(); } if (g.phase !== 'play') { const n = secs(g.until - now); if (n !== count) { count = n; B.big?.remove(); if (n && n <= 3) { B.big = h('div.cd.num', n); B.box.append(B.big); sound.tick(); } } }
  });

  /** 段落預告：蓋在場地上，下一段開始就收掉 */
  function card() { const g = c.g, s = SEG[g.seg]; B.box.querySelector('.blcard')?.remove(); B.rd.textContent = `${g.seg + 1}/4 ${s.n}`; if (g.phase === 'play') return; B.box.append(h('div.blcard', h('small', `第 ${g.seg + 1} 段，共 4 段`), h('h2', s.n), h('p', s.d))); }

  // ---------- 選口味 ----------
  const hearts = (n) => h('span.hearts', Array.from({ length: n }, () => ic('life')));
  function pick() {
    const g = c.g, p = my(), mine = g.pick[c.you], two = g.phase === 'swap', out = !p || p.st === 'out'; B?.cv.stop(); B = null; me = null; const clk = h('b.num'); hud.replaceChildren(h('b.grow', two ? '決戰前' : '開場'), clk); pick.clk = clk;
    const who = g.ps.filter((id) => c.s.players.some((q) => q.id === id)).slice(0, 9).map((id) => h('span.fo' + (g.pick[id] ? '.ok' : ''), head(id, g.pick[id] ? 'joy' : 'happy'), two ? h('b', h('i', { svg: svg('life') }), g.P[id].lives) : '', ...g.P[id].taste.map(ic)));
    body.replaceChildren(h('div.center.flav', two && p ? h('div.swap', h('span', ic('gold'), h('b.num', p.gold)), h('em', '換到'), hearts(p.lives), h('small', `先送一條命，每 ${BONE} 顆再換一條，最多 ${LIVES} 條`)) : h('h2', out ? '等大家選口味' : '選一種口味'), two ? h('h3', out ? '等大家選第二種口味' : '再加一種口味，兩種效果疊在一起') : h('p', '整場都帶著走，決戰前還能再加一種'), h('div.perks.six', Object.entries(TASTE).map(([k, t]) => h('button.perk' + (mine === k ? '.on' : '') + (p?.taste.includes(k) ? '.had' : ''), { 'data-perk': k, disabled: out || p.taste.includes(k), onclick: () => { sound.ok(); c.act({ k: 'pick', p: k }); } }, ic(k), h('b', t.n), h('small', t.d), h('small.weak', p?.taste.includes(k) ? '已經有了' : t.x)))), h('div.foes', who), g.team && p && !two ? h('p.small', h('b', { style: { color: g.team[c.you] ? '#2f7bff' : '#e0243c' } }, g.team[c.you] ? '你在藍隊' : '你在紅隊'), '，隊友：' + (g.ps.filter((q) => q !== c.you && mate(q)).map((q) => c.pl(q).name).join('、') || '沒有')) : ''));
  }
  function show() {
    const g = c.g, w = g.win || [], good = w.includes(c.you) || g.right?.includes(c.you); B?.cv.stop(); B = null; hud.replaceChildren(h('b.grow', '決戰結束')); if (good) { confetti(60); sound.win(); } else sound.go();
    body.replaceChildren(h('div.center.blwin', h('div.row', w.slice(0, 5).map((p) => head(p, 'joy', '.hop.bigav'))), h('h2', !w.length ? '同歸於盡！' : g.team ? (g.team[w[0]] ? '藍隊獲勝！' : '紅隊獲勝！') : `${w.map(nm).join('、')} 是最後的果凍！`), g.right?.length ? h('div.row.betwin', g.right.slice(0, 6).map((p) => head(p, 'joy')), h('b', `${g.right.map(nm).join('、')} 押對了，一起上台`)) : ''));
  }
  const tick = setInterval(() => { if (['pick', 'swap'].includes(c.g?.phase) && pick.clk) pick.clk.textContent = secs(c.g.until - c.now()); }, 200);

  return {
    fast(f) { gh.push(f, c.you); },
    event(m, x) {
      c = x; const G = c.g, o = m.pid && G?.P?.[m.pid] && B ? where(m.pid, c.now()) : null, mine = m.pid === c.you;
      if (m.k === 'got' && mine) { sound.tone(700, 0.08, 'triangle', 0.2); sound.tone(1050, 0.12, 'triangle', 0.2, 0.07); } if (m.k === 'got' && m.it === 'mix') sound.tone(500, 0.6, 'sawtooth', 0.1, 0, 150); if (m.k === 'stuck') { sound.tone(420, 0.35, 'sine', 0.25, 0, 110); if (mine) buzz([80, 40, 80]); } if (m.k === 'free') { sound.ok(); if (mine && m.by && m.by !== c.you) shout(`${nm(m.by)}放你走了`); } if (m.k === 'shield') sound.tone(900, 0.2, 'sine', 0.2, 0, 1500);
      if (m.k === 'out') { sound.pop(); if (o) burst(o[0], o[1], COLORS[c.pl(m.pid).c], 22); if (mine) { sound.bad(); buzz(200); if (m.gold) shout(`掉了 ${m.gold} 顆金果凍`, '.bad'); } else if (m.by === c.you && G.seg < 3) shout(`炸翻 ${nm(m.pid)}，+3 顆`); if (G.seg === 3 && m.left === 0) shout(`${nm(m.pid)}出局！`, '.bad'); }
      if (m.k === 'king') { shout('果凍大王掉下來了！', '.king'); sound.alarm(); } if (m.k === 'bonk') { sound.tone(220, 0.12, 'square', 0.16, 0, 330); if (mine) { sound.tone(900, 0.1, 'triangle', 0.18, 0.05); shout('打中大王，+2 顆'); } } if (m.k === 'kingdown') { sound.win(); shake = 16; const b = G?.boss; if (b) for (let i = 0; i < 4; i++) burst(b.x + (i % 2), b.y + (i >> 1), i % 2 ? '#ffc21f' : '#8a4df0', 22); shout(`${nm(m.pid)}打倒大王！拿到巨無霸彈`, '.king'); if (mine) confetti(50); } if (m.k === 'kingpop') { shake = 16; sound.boom(); shout('大王自己爆開，快搶金果凍！', '.king'); }
      if (m.k === 'help') sound.tone(520, 0.2, 'triangle', 0.14, 0, 780); if (m.k === 'glue' && mine) { buzz(60); sound.tone(160, 0.3, 'sine', 0.2, 0, 90); } if (m.k === 'back') { sound.go(); shout(`${nm(m.pid)}報仇成功，帶一條命回場！`, '.king'); } if (m.k === 'bet') { sound.ok(); shout(`${nm(m.pid)}押 ${nm(m.on)}`); }
    },
    update(x) {
      c = x; const g = c.g; boxes = new Set(g.box); const live = ['ready', 'gap', 'play'].includes(g.phase);
      if (g.phase === 'pick' || g.phase === 'swap') { const s = g.phase + JSON.stringify(g.pick) + g.ps.length; if (phase !== g.phase || pick.s !== s) { pick.s = s; pick(); } }
      if (live && !B) { arena(); preds = []; asked = {}; hits = new Set(); boomed = new Set(g.fl.map((f) => f.id)); pass = new Set(); parts = []; gh.m.clear(); lastCell = -1; const p = my(); me = p && p.st !== 'out' && p.st !== 'down' ? { x: p.at[0], y: p.at[1], face: 1, d: [1, 0], mv: false, sp: p.sp } : null; }
      if (live && (phase !== g.phase || seg !== g.seg)) { card(); if (g.phase === 'gap') { sound.go(); preds = []; pass = new Set(); } if (g.phase === 'ready') sound.tone(330, 0.2, 'triangle', 0.2); if (g.phase === 'play') { B.big?.remove(); count = 0; sound.go(); stillAt = c.now(); } }
      if (g.phase === 'show' && phase !== 'show') show(); phase = g.phase; seg = g.seg;
    },
    destroy() { stop(); clearInterval(tick); clearTimeout(hold); B?.cv.stop(); delete window.__live; },
  };
}
export { ICON };
