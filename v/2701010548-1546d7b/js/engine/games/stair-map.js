// 史萊姆趕下班：樓梯怎麼排、畫面捲多快、人怎麼掉。手機、電腦成員、平衡測試都用同一份，所以大家看到的樓梯一模一樣。
// 單位：史萊姆大約寬 1。往下是正的。時間一律是「從開始往下跑算起的毫秒」（開場等待是負的）。
// 樓梯由種子決定，不用傳給每個人；會變的只有紙箱塌了沒（brk）、錢被撿走沒（got）、有人丟公文（drops）。
export const W = 16, VH = 10.5, TEETH = 1.35, ROW = 2.2, R = 0.42, FLOOR = 5.6, LIFE = 12, READY = 4200, REST = 6500, SHOW = 7500, BACK = 4000;
export const SPEED = 6.4, DASH = 1500, WARN = 800, PAPER = 11, BOX = 480;
const G = 27, FALL = 9.4, GLIDE = 2.7;
/** v：一開始和最後捲多快；last 那段沒有終點，一直加速 */
export const ZONE = [
  { n: '辦公室', fl: [30, 25], v: [1.0, 1.45], d: '走出邊緣往下跳，不要被天花板咬到' },
  { n: '百貨公司', fl: [24, 18], v: [1.25, 1.75], d: '手扶梯會把你往旁邊送，彈簧床會把你彈高' },
  { n: '工地', fl: [17, 10], v: [1.35, 1.9], d: '吊籃會左右移動，等一下可能會停電' },
  { n: '冷氣機房', fl: [9, 2], v: [1.45, 2.05], d: '地板很滑，還有強風，小心加班怪丟公文' },
  { n: '地下停車場', fl: [-1, -99], v: [1.7, 0.036], last: 1, d: '最後決戰！每個人兩條命，撐到最後的人準時下班' },
];
export const RUN = { 1: 46000, 2: 60000 }, CAP = 120000, PACE = { 1: 0.84, 2: 1, 3: 1.17 };
/** 短版跳過冷氣機房 */
export const ROUTE = { 1: [0, 1, 2, 4], 2: [0, 1, 2, 3, 4] };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// 樓梯種類：n 一般、s 圖釘、f 紙箱（會塌）、c 手扶梯、b 彈簧床、m 吊籃（會動）、i 濕地板
// main 是一定接得到的那條路，side 是旁邊多出來的。數字是出現的比例
const MIX = [
  { main: { n: 8, f: 2 }, side: { n: 3, s: 4, f: 3 } },
  { main: { n: 4, c: 4.5, b: 1.5 }, side: { n: 2.5, c: 3, s: 3, b: 1.5 } },
  { main: { n: 4, m: 4, f: 2 }, side: { n: 2, m: 2, s: 4, f: 2 } },
  { main: { n: 4, i: 4.5, b: 1 }, side: { n: 2, i: 3, s: 4, c: 1 } },
  { main: { n: 4.2, c: 1.6, f: 1.6, m: 1.4, i: 0.9, b: 0.4 }, side: { n: 1.5, s: 4.5, f: 2, c: 1, i: 1 } },
];
const WIDE = { n: [2.6, 4], s: [2.2, 3], f: [2.2, 2.8], c: [3, 4.2], b: [2, 2.2], m: [2.6, 3], i: [2.8, 4] };

/** 一場的時間表：每一段什麼時候開始、畫面捲到哪裡 */
export function plan(opt) {
  const k = PACE[opt.lv] || 1, out = []; let t = 0, y = 0;
  for (const z of ROUTE[opt.len] || ROUTE[2]) {
    const Z = ZONE[z], v0 = Z.v[0] * k, ms = Z.last ? CAP : RUN[opt.len] || RUN[2], s = ms / 1000, a = Z.last ? Z.v[1] * k : ((Z.v[1] - Z.v[0]) * k) / s, y1 = y + v0 * s + (a * s * s) / 2;
    out.push({ z, t0: t, t1: t + ms, y0: y, y1, v0, a, last: !!Z.last }); t += ms + REST; y = y1;
  }
  return out;
}
/** 第幾段。休息時間算在剛跑完的那段 */
export const segAt = (P, t) => { let i = 0; while (i < P.length - 1 && t >= P[i + 1].t0) i++; return i; };
export function camAt(P, t) { if (t <= 0) return 0; const s = P[segAt(P, t)], u = Math.min(t, s.t1) - s.t0, q = u / 1000; return s.y0 + s.v0 * q + (s.a * q * q) / 2; }
export const speedAt = (P, t) => { const s = P[segAt(P, t)]; return t < 0 || t > s.t1 ? 0 : s.v0 + (s.a * (t - s.t0)) / 1000; };
/** 現在幾樓：用畫面中間的高度換算 */
export function floorAt(P, t) { const s = P[segAt(P, t)], Z = ZONE[s.z], k = clamp((camAt(P, t) - s.y0) / (s.y1 - s.y0), 0, 1); if (s.last) return 'B' + (1 + Math.floor((camAt(P, t) - s.y0) / 15)); return Math.round(Z.fl[0] + (Z.fl[1] - Z.fl[0]) * k) + 'F'; }

const choose = (r, o) => { const e = Object.entries(o); let v = r() * e.reduce((n, x) => n + x[1], 0); for (const [k, w] of e) if ((v -= w) < 0) return k; return e[0][0]; };

/** 排出整座樓梯。n 是開場人數：人多就多幾塊，才站得下 */
export function build(seed, opt, n) {
  const P = plan(opt), r = rng(seed), U = (a, b) => a + r() * (b - a), rows = [], plats = [], coins = [], papers = [], winds = [], M = { P, rows, plats, coins, papers, winds, rain: null, dark: null, n };
  const plat = (row, o) => { const p = { i: plats.length, row: rows.length, ...o }; plats.push(p); row.p.push(p); return p; }, coin = (o) => { const c = { i: coins.length, v: 1, k: 'c', ...o }; coins.push(c); return c; };
  const floor = (y, z, open) => { const row = { y, z, p: [] }, hs = []; // 一整層的平地，時間到才打開幾個洞
    if (open != null) { const m = 3, at = U(0, 1); for (let i = 0; i < m; i++) hs.push(clamp((W / m) * (i + 0.5) + (at - 0.5) * 2.4 + U(-0.6, 0.6), 1.6, W - 1.6)); } plat(row, { k: 'L', x: 0, w: W, y, z, hs, open }); rows.push(row); };
  floor(FLOOR, P[0].z, 0); let px = W / 2, next = 4;
  P.forEach((s, si) => {
    const z = s.z, mix = MIX[z], yA = s.y0 + FLOOR, yB = s.y1 + (s.last ? VH : FLOOR), span = yB - yA;
    for (let y = yA + ROW * 1.05; y < yB - ROW * 0.8; y += ROW * U(0.93, 1.07)) {
      const k = (y - yA) / span, hard = s.last ? Math.min(1, k * 2.2) : k, row = { y, z, p: [] }, shrink = s.last ? 1 - 0.26 * hard : 1, used = [];
      const make = (kind, cx) => {
        let [a, b] = WIDE[kind], w = Math.round(U(a, b) * (kind === 'b' ? 1 : shrink) * 4) / 4; const sweep = kind === 'm' ? U(0.9, 1.9) : 0, half = w / 2 + sweep;
        for (let q = 0; q < 14; q++) { const c = clamp(cx ?? U(half, W - half), half, W - half); if (used.every(([l, h]) => c + half + 1.2 < l || c - half - 1.2 > h)) { used.push([c - half, c + half]); return plat(row, { k: kind, x: c - w / 2, w, y: y + (used.length > 1 ? U(-0.3, 0.3) : 0), z, ...(kind === 'c' ? { d: r() < 0.5 ? -1 : 1 } : {}), ...(sweep ? { sw: sweep, per: U(3400, 4800), ph: r() } : {}) }); } cx = undefined; }
      };
      const go = U(2.1, 4.7) * (r() < 0.5 ? -1 : 1), to = px + go < 1.5 || px + go > W - 1.5 ? px - go : px + go, prev = rows.at(-1).p[0]?.k; let kind = choose(r, mix.main); if (rows.length < 4) kind = 'n'; if (kind === 'b' && prev === 'b') kind = 'n';
      const main = make(kind, to); px = main.x + main.w / 2;
      const more = (n <= 2 ? 0.95 : n <= 4 ? 1.4 : n <= 6 ? 1.75 : 2.2) * (1 - 0.28 * hard) + ({ 1: 0.3, 3: -0.3 }[opt.lv] || 0), cnt = Math.floor(more + r()); for (let i = 0; i < cnt; i++) make(rows.length < 4 ? 'n' : choose(r, mix.side));
      // 錢：愛放在圖釘和旁邊的樓梯上，引誘大家冒險
      const safe = row.p.filter((p) => p.k !== 's'), spike = row.p.filter((p) => p.k === 's'); if (rows.length > 2) {
        if (--next <= 0 && safe.length) { next = Math.round(U(7, 11)); const p = safe[Math.floor(r() * safe.length)]; coin({ k: choose(r, { bento: 4, umb: 2.4, boba: 2.6 }), p: p.i, dx: p.w / 2, v: 0, y: -0.62 }); }
        else if (r() < 0.34 + 0.05 * Math.min(6, n)) { const p = spike.length && r() < 0.4 ? spike[0] : row.p[Math.floor(r() * row.p.length)], m = p.k === 's' ? 0 : 1 + Math.floor(r() * (1.4 + n / 4)); if (!m) coin({ p: p.i, dx: p.w / 2, v: 3, k: 'bag', y: -0.85 }); else for (let i = 0; i < Math.min(m, 3); i++) coin({ p: p.i, dx: p.w / 2 + (i - (Math.min(m, 3) - 1) / 2) * 0.78, y: -0.5 }); }
      }
      rows.push(row);
    }
    if (!s.last) floor(yB, z, P[si + 1].t0); const at = (q) => s.t0 + (s.t1 - s.t0) * q;
    if (z === 1) { M.rain = [at(0.45), at(0.45) + 12000]; const m = 10 + n * 4; for (let i = 0; i < m; i++) coin({ k: 'red', v: 2, x: U(0.8, W - 0.8), t0: M.rain[0] + (i / m) * 9500 + U(0, 500), sw: U(0.3, 0.9), ph: U(0, 6) }); }
    if (z === 2) M.dark = [at(0.38), at(0.38) + 15000];
    if (z === 3) { let d = r() < 0.5 ? 1 : -1; for (let t = at(0.1); t < s.t1 - 3500; t += 8600) { winds.push({ t, e: t + 5200, d }); if (r() < 0.75) d = -d; } for (let t = at(0.42); t < s.t1 - 2500; t += U(2500, 3600)) papers.push({ t, x: U(1, W - 1) }); }
    if (s.last) for (let t = s.t0 + 14000; t < s.t1; t += U(3600, 5200) * (1 - 0.35 * Math.min(1, (t - s.t0) / 70000))) papers.push({ t, x: U(1, W - 1) });
  });
  return M;
}

/** 吊籃現在的左邊位置 */
export const platX = (p, t) => (p.sw ? p.x + Math.sin((t / p.per + p.ph) * Math.PI * 2) * p.sw : p.x);
const platV = (p, t) => (p.sw ? (Math.cos((t / p.per + p.ph) * Math.PI * 2) * p.sw * Math.PI * 2000) / p.per : p.k === 'c' ? p.d * 2.5 : 0);
export const HOLE = 1.25;
/** 平地的洞開多大（0 到 HOLE，半寬） */
export const holeAt = (p, t) => (p.open == null ? 0 : clamp((t - p.open) / 420, 0, 1) * HOLE);
export const coinAt = (M, c, t) => { if (c.t0 != null) { const u = t - c.t0; return [c.x + Math.sin(u / 420 + c.ph) * c.sw, camAt(M.P, c.t0) - 0.5 + (u / 1000) * 3.5]; } const p = M.plats[c.p]; return [platX(p, t) + c.dx, p.y + c.y]; };
/** 風：-1 到 1。開始前一秒畫面會先提示 */
export function windAt(M, t) { for (const w of M.winds) if (t >= w.t && t < w.e) return w.d * Math.min(1, (t - w.t) / 500, (w.e - t) / 500); return 0; }
/** 公文現在的位置，還在提示時回傳 null。位置跟著畫面算，丟下來的速度才一致 */
export const paperY = (M, d, t) => (t < d.t + WARN ? null : camAt(M.P, t) + TEETH + ((t - d.t - WARN) / 1000) * PAPER);
/** 從第幾列開始找 */
export function rowFrom(M, y) { const a = M.rows; let l = 0, h = a.length; while (l < h) { const m = (l + h) >> 1; if (a[m].y < y) l = m + 1; else h = m; } return l; }
/** 這塊樓梯現在踩不踩得到 x */
export function holds(p, x, t, brk, pad = R * 0.62) {
  if (brk[p.i] != null && t >= brk[p.i]) return false; const l = platX(p, t); if (x < l - pad || x > l + p.w + pad) return false;
  if (p.k === 'L' && p.open != null) { const h = holeAt(p, t); if (h > 0) for (const c of p.hs) if (Math.abs(x - c) < h - pad * 0.4) return false; } return true;
}

/** 一隻史萊姆。(x, y) 是腳底中間 */
export const spawn = (x, y, t, o = {}) => ({ x, y, vx: 0, vy: 0, on: -1, face: 1, life: LIFE, stun: -1e9, dash: -1e9, dd: 1, cd: -1e9, inv: t + 2200, umb: -1e9, big: -1e9, sq: -1e9, drop: -1e9, last: -1, ev: [], ...o });
export const size = (b, t) => (t < b.big ? 1.65 : 1);
/** 被撞飛 */
export function shove(b, d, t, k = 1) { if (t < b.big && k < 2) return false; b.vx = d * 11.5 * Math.min(1.25, k); b.vy = -4.6; b.on = -1; b.stun = t + 340; b.dash = 0; return true; }
/** 走一小步。inp：{ x: -1 到 1, dash }；E：{ M, brk, drops }。發生的事放在 b.ev：land spike bite spring box dash wall paper */
export function step(b, inp, E, t, dt) {
  const { M, brk } = E, free = t >= b.stun && t >= b.sq, z = size(b, t), cam = camAt(M.P, t); let ax = free ? clamp(inp.x, -1, 1) : 0; if (Math.abs(ax) < 0.16) ax = 0; if (ax) b.face = Math.sign(ax);
  const p = b.on >= 0 ? M.plats[b.on] : null, wind = windAt(M, t);
  if (inp.dash && free && t >= b.cd) { b.dash = t + 190; b.dd = ax ? Math.sign(ax) : b.face; b.cd = t + DASH; b.vy = 0; b.ev.push(['dash']); }
  const dashing = t < b.dash;
  if (dashing) b.vx = b.dd * 14; else { const top = SPEED * (z > 1 ? 0.92 : 1), want = ax * top, acc = !free ? (p ? 16 : 3) : p ? (p.k === 'i' ? 10 : ax ? 60 : 48) : ax ? 36 : 14; b.vx += clamp(want - b.vx, -acc * dt, acc * dt); }
  b.x += (b.vx + (p ? platV(p, t) : 0) + wind * (p ? (p.k === 'i' ? 2.1 : 0.9) : 3)) * dt;
  const wall = R * z; if (b.x < wall || b.x > W - wall) { const d = b.x < wall ? 1 : -1; b.x = d > 0 ? wall : W - wall; if (b.vx * d < 0) { if (Math.abs(b.vx) > 9) { b.ev.push(['wall']); b.vx *= -0.45; } else b.vx = 0; } }
  if (p && !holds(p, b.x, t, brk)) b.on = -1;
  if (b.on < 0) {
    const was = b.y; if (!dashing) b.vy = Math.min(b.vy + G * dt, t < b.umb ? GLIDE : FALL); b.y += b.vy * dt;
    if (b.vy >= 0 && t >= b.drop) find: for (let i = rowFrom(M, was - 0.9); i < M.rows.length && M.rows[i].y < b.y + 0.9; i++) for (const q of M.rows[i].p) {
      if (q.y < was - 0.001 || q.y > b.y || !holds(q, b.x, t, brk)) continue; b.y = q.y; const hit = b.vy; b.vy = 0;
      if (q.k === 'b') { b.vy = -10.4; b.ev.push(['spring', q.i]); } else { b.on = q.i; b.ev.push(['land', q.i, hit]); }
      if (q.k === 's') { if (z > 1) b.ev.push(['crush', q.i]); else if (t >= b.inv) { b.life -= 4; b.inv = t + 900; b.hurt = t; b.ev.push(['spike', q.i]); } } else if (b.last !== q.i && b.life < LIFE && b.life > 0) { b.life++; b.ev.push(['heal']); }
      b.last = q.i; if (q.k === 'f' && brk[q.i] == null) { brk[q.i] = t + BOX; b.ev.push(['box', q.i]); } break find;
    }
  }
  if (b.y - 0.86 * z < cam + TEETH - 0.12 && t >= b.drop) { if (t >= b.inv) { b.life -= 4; b.hurt = t; b.ev.push(['bite']); } b.inv = Math.max(b.inv, t + 1000); b.drop = t + 420; b.on = -1; b.vy = Math.max(6, b.vy); }
  for (const l of [M.papers, E.drops]) for (const d of l || []) { if (t < d.t + WARN || t > d.t + WARN + 1100) continue; const y = paperY(M, d, t); if (Math.abs(d.x - b.x) < 0.5 + R * z && y > b.y - 0.95 * z && y < b.y + 0.35 && t >= b.inv) { b.life -= 2; b.hurt = t; b.inv = t + 900; b.sq = t + 420; b.vy = Math.max(b.vy, 3); b.ev.push(['paper', d]); } }
  if (b.life <= 0) b.ev.push(['dead']); else if (b.y > cam + VH + 0.9) b.ev.push(['fell']);
}
/** 跟別人碰撞。others：[{ id, x, y, z 大小, dash, ok }]。回傳要送出去的事：['hit', id, 方向]、['stomp', id]，碰到誰記在 b.by */
export function bump(b, others, t, dt) {
  const z = size(b, t), out = []; for (const o of others) {
    const dx = b.x - o.x, w = R * (z + o.z) + 0.04, dy = b.y - o.y; if (Math.abs(dx) > w || Math.abs(dy) > 1.5 * Math.max(z, o.z)) continue; const d = dx ? Math.sign(dx) : 1;
    if (b.vy > 2.2 && dy < -0.38 * o.z && dy > -1.05 * o.z) { b.vy = -8.8; b.on = -1; b.drop = 0; out.push(['stomp', o.id]); continue; } if (dy < -0.8 * o.z || dy > 0.8 * z) continue;
    if (!b.by || t - b.by.t > 1000 || b.by.id === o.id) b.by = { id: o.id, t: Math.max(t - 1400, b.by?.id === o.id ? b.by.t : 0) }; if (t < b.dash && d === -b.dd) { b.dash = 0; b.vx = -b.dd * 2; out.push(['hit', o.id, b.dd]); continue; } if (t < b.big && o.z < 1.2) { out.push(['hit', o.id, -d, 1]); continue; }
    b.x = clamp(b.x + d * Math.min(w - Math.abs(dx), dt * 7), R * z, W - R * z);
  } return out;
}
export const pack = (b, t) => [+b.x.toFixed(2), +b.y.toFixed(2), b.face, t < b.sq ? 5 : t < b.stun ? 4 : t < b.dash ? 3 : b.on < 0 ? 2 : Math.abs(b.vx) > 0.8 ? 1 : 0, Math.max(0, b.life), (t < b.umb ? 1 : 0) | (t < b.big ? 2 : 0) | (t < b.inv ? 4 : 0)];
