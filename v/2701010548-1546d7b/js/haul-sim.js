// 史萊姆扛水晶的手感：兩個人各管一頭，水晶是硬的。自己那一頭馬上動，隊友那一頭用收到的位置，兩邊各讓一半，
// 所以網路慢一點也不會卡住。手機和電腦成員都用這一份。
import { field, R } from './haul-map.js';

export const SPEED = 3.3, BOOST = 2.15, BOOST_MS = 620;
const TIE = 11, SLACK = 0.55, BODY = 0.34, G = [0, 0];

/** 水晶的骨架：[x, y, 靠近乙的比例, 半徑]。e 是彎的那一點（直的就在中間） */
export function bones(shape, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, e = [(a.x + b.x) / 2 + (dy / d) * shape.bend, (a.y + b.y) / 2 - (dx / d) * shape.bend], out = [[a.x, a.y, 0, R]], leg = shape.bend ? Math.hypot(e[0] - a.x, e[1] - a.y) : d / 2, n = Math.max(2, Math.round(leg / 0.5));
  for (let i = 1; i <= n; i++) out.push([a.x + ((e[0] - a.x) * i) / n, a.y + ((e[1] - a.y) * i) / n, (0.5 * i) / n, BODY]); for (let i = 1; i < n; i++) out.push([e[0] + ((b.x - e[0]) * i) / n, e[1] + ((b.y - e[1]) * i) / n, 0.5 + (0.5 * i) / n, BODY]);
  out.push([b.x, b.y, 1, R]); out.e = e; return out;
}
/** 到長方形石牆的距離；G 是往外推的方向 */
function box(g, x, y) { const cx = Math.max(g.x, Math.min(g.x + g.w, x)), cy = Math.max(g.y, Math.min(g.y + g.h, y)), dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy); if (d > 1e-4) { G[0] = dx / d; G[1] = dy / d; return d; } const l = x - g.x, r = g.x + g.w - x; G[0] = l < r ? -1 : 1; G[1] = 0; return -Math.min(l, r); }

/**
 * 走一小步。s：{ a, b 兩頭 {x, y, vx, vy}, own [甲歸我管, 乙歸我管], wet [快掉下水的秒數 ×2] }，in：兩頭的搖桿 [{x, y}, {x, y}]，
 * o：{ shape, gates 還沒撞開的石牆, free 能不能動, boost 正在一起衝, stiff 水晶現在多長 }。
 * 回傳 { hit 撞牆的速度, at 撞到哪裡, gate 撞到哪一道石牆, fall 誰掉下水, pull 拉得多緊 }
 */
export function step(M, s, input, dt, o) {
  const E = [s.a, s.b], own = s.own, L = o.shape.L, res = { hit: 0, at: null, gate: null, fall: -1, pull: 0 };
  const sp = SPEED * (o.boost ? BOOST : 1), k = 1 - Math.exp(-dt * (o.boost ? 18 : 10));
  for (const i of [0, 1]) {
    const e = E[i]; if (!own[i]) continue; const q = input[i] || { x: 0, y: 0 }, m = Math.hypot(q.x, q.y), v = o.free && m > 0.14 ? (sp * Math.min(1, m * 1.15)) / m : 0;
    e.vx += (q.x * v - e.vx) * k; e.vy += (q.y * v - e.vy) * k; if (!o.free) { e.vx *= 1 - k; e.vy *= 1 - k; } e.x += e.vx * dt; e.y += e.vy * dt;
  }
  // 水晶是硬的：離太遠或太近，兩邊各讓一半；隊友那一頭讓多少由他自己的手機決定，這裡只是先算給眼睛看
  const tie = () => { const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y, d = Math.hypot(dx, dy) || 1e-4; return [dx / d, dy / d, d - L]; };
  let [nx, ny, e0] = tie(); const c = 1 - Math.exp(-TIE * dt), give = own[0] && own[1] ? c : c; s.a.x += nx * e0 * give; s.a.y += ny * e0 * give; s.b.x -= nx * e0 * give; s.b.y -= ny * e0 * give;
  [nx, ny, e0] = tie(); res.pull = e0; if (Math.abs(e0) > SLACK) { const x = e0 - Math.sign(e0) * SLACK, both = own[0] === own[1] ? 0.5 : 1; if (own[0]) { s.a.x += nx * x * both; s.a.y += ny * x * both; } if (own[1]) { s.b.x -= nx * x * both; s.b.y -= ny * x * both; } }
  // 牆：整根水晶都不能穿過去，碰到哪裡就從哪裡推開
  const vx = (t) => s.a.vx * (1 - t) + s.b.vx * t, vy = (t) => s.a.vy * (1 - t) + s.b.vy * t;
  for (let n = 0; n < 4; n++) { let bad = false; for (const [x, y, t, r] of bones(o.shape, s.a, s.b)) {
    const push = (d, gate) => { if (d >= r) return; bad = true; const q = r - d, A = 1 - t, D = A * A + t * t, hit = -(vx(t) * G[0] + vy(t) * G[1]); if (!n && hit > res.hit) { res.hit = hit; res.at = [x - G[0] * r, y - G[1] * r]; } if (!n && gate) res.gate = gate; s.a.x += (G[0] * q * A) / D; s.a.y += (G[1] * q * A) / D; s.b.x += (G[0] * q * t) / D; s.b.y += (G[1] * q * t) / D; };
    push(field(M, M.wall, x, y, G)); for (const g of o.gates) if (Math.abs(g.y + g.h / 2 - y) < g.h && Math.abs(g.x - x) < 3) push(box(g, x, y), g);
  } if (!bad) break; }
  // 水邊：自己走不會掉下去，被隊友拉太久才會
  if (M.dry) for (const i of [0, 1]) { const e = E[i]; if (!own[i]) continue; const d = field(M, M.dry, e.x, e.y, G), m = 0.12; if (d < m) { const q = m - d, hard = Math.min(1, dt * 16); e.x += G[0] * q * hard; e.y += G[1] * q * hard; const out = e.vx * G[0] + e.vy * G[1]; if (out < 0) { e.vx -= out * G[0]; e.vy -= out * G[1]; } if (d < -0.5) { e.x += G[0] * (-0.5 - d); e.y += G[1] * (-0.5 - d); } } s.wet[i] = Math.max(0, s.wet[i] + (d < 0.02 && Math.abs(res.pull) > 0.16 ? dt : -dt * 1.5)); if (s.wet[i] > 0.75) { s.wet[i] = 0; res.fall = i; } }
  return res;
}

// ---------- 一隊扛著走：手機和電腦共用。位置、變長、機關、掉下水、走到下一段都在這裡 ----------
import { SPRING, TOP, along, mole, cart, drop, front, CART } from './haul-map.js';
const lerp = (a, b, k) => a + (b - a) * k, end = (x, y) => ({ x, y, vx: 0, vy: 0 });
/** 現在的形狀：進到新的一段，水晶會在一秒內慢慢變長、變彎 */
export function shapeAt(M, t, now) { const s = M.z[t.z].shape, p = t.z && M.z[t.z - 1].shape; if (!p) return s; let k = Math.max(0, Math.min(1, (now - t.zt - 250) / 1000)); if (k >= 1) return s; k = k * k * (3 - 2 * k); return { L: lerp(p.L, s.L, k), bend: lerp(p.bend, s.bend, k) }; }
/** 姿勢離路線上哪一筆最近。w：甲、乙各看多重；回傳 [方向, 第幾筆, 差多少] */
export function nearest(q, a, b, w = [1, 1], from = null) {
  let best = [0, 0, 1e9]; for (const o of from ? [from[0]] : [0, 1]) { const P = q.path[o], A = from ? Math.max(0, from[1] - 14) : 0, B = from ? Math.min(P.length, from[1] + 15) : P.length; for (let i = A; i < B; i++) { const p = P[i], d = w[0] * ((p[0] - a.x) ** 2 + (p[1] - a.y) ** 2) + w[1] * ((p[2] - b.x) ** 2 + (p[3] - b.y) ** 2); if (d < best[2]) best = [o, i, d]; } } return best;
}
/** 這個姿勢在 t 這個時間會不會撞到機關：回傳 mole、cart、drop 或空字串。t 是 null 時只看會不會經過機關 */
export function danger(q, B, t, lv) {
  for (const m of q.mole) { if (t !== null && mole(m, t, lv).up < 0.55) continue; for (const [x, y, , r] of B) if (Math.hypot(x - m.x, (y - m.y) * 1.1) < r + 0.5) return 'mole'; }
  for (const c of q.rail) { const C = t === null ? null : cart(c, t, lv); if (C && C.x === null) continue; for (const [x, y, , r] of B) if (Math.abs(y - c.y) < CART.wide + r - 0.08 && (C ? Math.abs(x - C.x) < CART.half + r - 0.08 : x > c.a && x < c.b)) return 'cart'; }
  for (const d of q.drop) { if (t !== null && !drop(d, t, lv).hit) continue; for (const [x, y, , r] of B) if (Math.hypot(x - d.x, y - d.y) < r + 0.72) return 'drop'; }
  return '';
}
/** 路線上每一筆姿勢會不會經過機關，先算好。0 安全，1 會 */
const risky = new Map();
export function exposed(M, z, o) { const k = `${M.key}/${z}/${o}`; let r = risky.get(k); if (!r) { const q = M.z[z]; risky.set(k, (r = q.path[o].map((p) => (danger(q, bones(q.shape, { x: p[0], y: p[1] }, { x: p[2], y: p[3] }), null, 2) ? 1 : 0)))); } return r; }
export class Carry {
  constructor(M, act) { this.M = M; this.act = act; this.s = null; this.ep = -1; this.hint = -1; this.hz = -1; this.sent = {}; this.r = {}; this.k = 0; this.prog = 0; }
  put(p) { this.s = { a: end(p[0], p[1]), b: end(p[2], p[3]), own: [true, true], wet: [0, 0] }; }
  once(k, ms, now) { if (now < (this.sent[k] || 0)) return false; this.sent[k] = now + ms; return true; }
  /** t 我這隊、own 哪幾頭歸我、mate 隊友那一頭收到的位置（沒有就 null）、input 兩頭的搖桿 */
  tick({ g, t, own, mate, input, now, dt }) {
    const M = this.M, q = M.z[t.z]; if (this.ep !== t.ep) { const again = this.ep >= 0; this.ep = t.ep; const [z, i, o] = t.cp, P = M.z[z].path[o]; if (!this.s || again) { this.put(P[Math.min(P.length - 1, i)]); this.jumped = now; } this.hint = -1; }
    const s = this.s; s.own = own; for (const e of [0, 1]) if (!own[e] && mate?.[e]) { const E = e ? s.b : s.a, p = mate[e]; E.vx = lerp(E.vx, (p[0] - (E.gx ?? p[0])) / Math.max(dt, 0.008), 0.25); E.vy = lerp(E.vy, (p[1] - (E.gy ?? p[1])) / Math.max(dt, 0.008), 0.25); E.gx = p[0]; E.gy = p[1]; E.x = p[0]; E.y = p[1]; }
    const shape = shapeAt(M, t, now), boost = now < t.up + BOOST_MS, play = g.phase === 'play' && now >= g.go, free = play && now >= t.st && now > (this.jumped || 0) + 350, gates = M.gates.filter((w) => !g.open.includes(w.i) && Math.abs(w.y - s.a.y) < 14), n = Math.max(1, Math.ceil(dt / 0.022)), R1 = { hit: 0, at: null, gate: null, fall: -1, pull: 0 };
    for (let i = 0; i < n; i++) { const r = step(M, s, input, dt / n, { shape, gates, free, boost }); if (r.hit > R1.hit) { R1.hit = r.hit; R1.at = r.at; } R1.gate ||= r.gate; if (r.fall >= 0) R1.fall = r.fall; R1.pull = r.pull; }
    this.r = R1; this.shape = shape; const cx = (s.a.x + s.b.x) / 2, cy = (s.a.y + s.b.y) / 2; if (this.hz !== t.z) { this.hz = t.z; this.hint = -1; } const w = along(q, cx, cy, this.hint); this.hint = w.i; this.far = w.s; this.prog = w.k; if (!play || t.fin) return R1;
    if (R1.gate && boost && this.once('g' + R1.gate.i, 400, now)) this.act({ k: 'break', g: R1.gate.i }); else if (R1.hit > (boost ? 3.4 : 2.5) && !R1.gate && this.once('wall', 700, now)) this.act({ k: 'hit', w: boost ? 'rush' : 'wall' });
    if (R1.fall >= 0 && this.once('fall', 900, now)) { const [o, i] = nearest(q, s.a, s.b); this.act({ k: 'hit', w: 'fall', o, cp: Math.max(0, i - 3) }); }
    const B = bones(shape, s.a, s.b); if (now > t.st + 700) { const d = danger(q, B, now - g.go, g.lv); if (d && this.once(d, 500, now)) this.act({ k: 'hit', w: d }); }
    if (q.chase && front(t, now, g.lv) > w.s + 0.4 && this.once('chase', 900, now)) this.act({ k: 'hit', w: 'chase' });
    for (const m of M.gems) if (g.got[m.i] === undefined && Math.abs(m.y - cy) < 5) for (const e of [0, 1]) if (own[e] && Math.hypot((e ? s.b : s.a).x - m.x, (e ? s.b : s.a).y - m.y) < 0.95 && this.once('m' + m.i, 600, now)) this.act({ k: 'gem', g: m.i });
    const nx = M.z[t.z + 1]; if (nx ? cy < nx.y + nx.h - SPRING + 0.9 && Math.abs(cx - nx.x - nx.in) < 3 : cy < TOP - 0.6) { if (this.once('go' + t.z, 500, now)) this.act(nx ? { k: 'zone', z: t.z + 1 } : { k: 'out' }); }
    if (own[0] && this.once('at', 1100, now)) this.act({ k: 'at', z: t.z, s: +w.k.toFixed(3) }); return R1;
  }
}
/** 配合真人：看他那一頭在路線的哪裡，回傳另一頭（e）該往哪裡推。i 是路線上第幾筆、P 是路線、mem 記住他多久沒動、X 哪幾筆會經過機關 */
export function assist(q, P, i, E, e, now, mem, up, X) {
  const o = 1 - e, k = E[e], h = E[o], at = (j) => P[Math.max(0, Math.min(P.length - 1, j))], p = at(i), f = at(i + 1), b = at(i - 1), fw = h.vx * (f[o * 2] - b[o * 2]) + h.vy * (f[o * 2 + 1] - b[o * 2 + 1]); if (Math.hypot(h.vx, h.vy) > 0.5) mem.mv = now;
  // 他停著的時候，只要不用他動，就先把自己這頭繞到前面擺好；前面有機關就不要自己先過去
  let j = i; const back = fw < 0 && now - (mem.mv || 0) < 250; if (back) j = i - 2; else { while (j < Math.min(P.length - 1, i + 14) && Math.hypot(at(j + 1)[o * 2] - h.x, at(j + 1)[o * 2 + 1] - h.y) < 0.6 && !(X && X[j + 1] && !X[i])) j++; if (now - (mem.mv || 0) < 250) j += up ? 4 : 1; }
  const t = at(j); let dx = t[e * 2] - k.x, dy = t[e * 2 + 1] - k.y;
  if (Math.hypot(p[o * 2] - h.x, p[o * 2 + 1] - h.y) > 1.25) { const u = h.x - k.x, v = h.y - k.y, l = Math.hypot(u, v) || 1, s = (l - q.shape.L) * 5; dx = (u / l) * s + h.vx * 0.25; dy = (v / l) * s + h.vy * 0.25; } // 他走到路線外面（例如去撿小水晶）就跟著他
  const l = Math.hypot(dx, dy) * 1.5; return l > 1 ? { x: (dx * 1.5) / l, y: (dy * 1.5) / l } : { x: dx * 1.5, y: dy * 1.5 };
}
/** 位置的傳法：[時間, 甲 x, 甲 y, 乙 x, 乙 y, 哪幾頭是真的（1 甲、2 乙）, ep] */
export const enc = (now, c) => [now, c.s.a.x, c.s.a.y, c.s.b.x, c.s.b.y].map((v, i) => (i ? +v.toFixed(3) : v)).concat([(c.s.own[0] ? 1 : 0) + (c.s.own[1] ? 2 : 0), c.ep]);
export const dec = (d, e) => (Array.isArray(d) && d[5] & (1 << e) && Number.isFinite(d[1 + e * 2]) && Number.isFinite(d[2 + e * 2]) ? [d[1 + e * 2], d[2 + e * 2], d[6]] : null);
