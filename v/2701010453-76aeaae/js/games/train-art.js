// 史萊姆末班車的畫：車廂、窗外、乘客、行李箱。不動的東西都先存成點陣（baked），每格只貼圖。
// 透視很簡單：深度 z 越大越靠近鏡頭、越大、越下面。S(z) 是一格有幾像素，Y(z) 是踩地的高度。
import { slimeSVG, COLORS, HAT } from '../chars.js';
import { img, draw, lite, dpr } from '../live.js';
import { baked, tone, alpha, mix, shadow, glow, INK } from '../fx.js';
import { CL, DOORS, HALF, SEATS, where, hatAt, gap, ahead, dist, doors, TOSS } from '../engine/games/train-sim.js';

const { sin, cos, abs, max, min, PI, floor, round } = Math, cl = (v) => max(0, min(1, v)), rnd = (i) => { const v = sin(i * 127.1 + 311.7) * 43758.5453; return v - floor(v); };
const FONT = '"Chiron GoRound TC","PingFang TC","Noto Sans TC",sans-serif';
export const S = (h, z) => h * (0.145 + 0.072 * (z < 0 ? z * 0.6 : z)), Y = (h, z) => h * (0.62 + 0.33 * (z < 0 ? z * 0.6 : z));
const TOP = 0.115, WIN = [0.212, 0.44], DOORT = 0.2, BASE = 0.62, LOW = 0.672; // 牆頂、窗戶、門、牆腳、椅子前緣（畫面高度的幾成）
const WINS = [[0.55, 1.85], [4.25, 7.75], [10.15, 11.45]], RED = '#d8344a', CREAM = '#efe6d2';

/* ---------- 乘客和行李箱 ---------- */
const BOX = '-16 -28 140 124', BW = 1.4, BH = 1.24; // 身體寬 100 = 一格
const MASK = '<path d="M26 58L8 50M74 58L92 50" stroke="#dff1f7" stroke-width="2.500" fill="none"/><path d="M25 57Q50 49 75 57V68Q72 80 50 82T25 68z" fill="#eefaff" stroke="#8fc3d6" stroke-width="2.500" stroke-linejoin="round"/><path d="M31 65Q50 60 69 65M32 71Q50 67 68 71" stroke="#a9d5e4" stroke-width="2" fill="none" stroke-linecap="round"/>';
const TEA = '<g transform="translate(97 62)"><path d="M3-16L8-37" stroke="#1c1430" stroke-width="8" stroke-linecap="round"/><path d="M3-16L8-37" stroke="#ff5a7a" stroke-width="4.500" stroke-linecap="round"/><path d="M-15-14H17L13 20Q12 25 7 25H-5Q-10 25-11 20z" fill="#e0ab74" stroke="#1c1430" stroke-width="3.500" stroke-linejoin="round"/><path d="M-13-5H15L14.500 1H-12.500z" fill="#f6dcb6"/><path d="M-18-14H20" stroke="#1c1430" stroke-width="8" stroke-linecap="round"/><path d="M-18-14H20" stroke="#fff" stroke-width="4" stroke-linecap="round"/><g fill="#33202e"><circle cx="-5" cy="19" r="3.200"/><circle cx="2" cy="20" r="3.200"/><circle cx="9" cy="18" r="3.200"/><circle cx="-2" cy="13" r="3.200"/><circle cx="6" cy="12" r="3.200"/></g></g>';
const body = (c, o) => slimeSVG(c, o).replace('<svg ', '<svg x="0" y="-20" width="100" height="112" ');
const wheels = '<circle cx="24" cy="89" r="6" fill="#2c3040"/><circle cx="76" cy="89" r="6" fill="#2c3040"/><circle cx="24" cy="89" r="2.400" fill="#b9c1d3"/><circle cx="76" cy="89" r="2.400" fill="#b9c1d3"/>';
/** 行李箱：身體跟史萊姆一樣，但眼睛是鈕釦、中間有拉鍊，還有拉桿和輪子 */
const luggage = (b) => { const t = tone(COLORS[b.c]); return `<path d="M84 50V-14Q84-20 90-20H104Q110-20 110-14V50" stroke="#2c3040" stroke-width="6" fill="none" transform="translate(-8 0)"/>` + body(b.c, { hat: b.hat, face: 'back' }) + `<path d="M8 62Q50 74 92 62" stroke="${t.dd}" stroke-width="5" fill="none"/><path d="M8 62Q50 74 92 62" stroke="#ffe08a" stroke-width="2.500" fill="none" stroke-dasharray="3 3"/><rect x="66" y="64" width="6" height="12" rx="3" fill="#ffe08a" stroke="${t.k}" stroke-width="1.500"/>${[36, 64].map((x) => `<circle cx="${x}" cy="48" r="6.500" fill="${t.dd}"/><circle cx="${x - 2}" cy="48" r="1.300" fill="#fff"/><circle cx="${x + 2}" cy="48" r="1.300" fill="#fff"/>`).join('')}${wheels}`; };
const made = new Map(), once = (k, f) => { let v = made.get(k); if (!v) made.set(k, v = f()); return v; }; // slimeSVG 每次的編號都不一樣，要自己記著
export const guestArt = (p, { hat = p.hat, face = 'happy' } = {}) => once([p.c, hat, face, p.mask, p.tea].join(), () => img(`<g>${body(p.c, { hat, face })}${p.mask ? MASK : ''}${p.tea ? TEA : ''}</g>`, BOX, 220));
export const bagArt = (b) => once('bag' + b.c + b.hat, () => img(luggage(b), BOX, 220));
const SHADE = () => once('shade', () => img(`<g>${body(0, { color: '#5b6486', face: 'back' })}</g>`, BOX, 120));
/** 題目卡用的小圖，直接放進 HTML */
export const face = (p) => `<svg viewBox="${BOX}" aria-hidden="true">${body(p.c, { hat: p.hat, face: p.face || 'happy' })}${p.mask ? MASK : ''}${p.tea ? TEA : ''}</svg>`;
export const bagSVG = (b) => `<svg viewBox="${BOX}" aria-hidden="true">${luggage(b)}</svg>`;
export const hatSVG = (h) => `<svg viewBox="12 -24 76 52" aria-hidden="true">${HAT[h]}</svg>`, maskSVG = `<svg viewBox="2 40 96 50" aria-hidden="true">${MASK}</svg>`, teaSVG = `<svg viewBox="72 20 50 72" aria-hidden="true">${TEA}</svg>`;

/* ---------- 窗外 ---------- */
const sky = (q, w, h, ...c) => { const f = q.createLinearGradient(0, 0, 0, h); c.forEach((v, i) => f.addColorStop(i / (c.length - 1), v)); q.fillStyle = f; q.fillRect(0, 0, w, h); };
const houses = (q, w, h, n, lo, hi, col, lights, s) => { let x = 0; for (let i = 0; x < w; i++) { const bw = w / n * (0.6 + rnd(s + i) * 0.8), bh = h * (lo + rnd(s + i * 3.1) * (hi - lo)), W = min(bw, w - x); q.fillStyle = mix(col, '#000000', rnd(s + i * 7) * 0.25); q.fillRect(x, h - bh, W + 1, bh); if (rnd(s + i * 5) < 0.3) { q.fillRect(x + W * 0.3, h - bh - h * 0.05, W * 0.22, h * 0.06); } const g = h * 0.05; for (let a = x + g * 0.5; a < x + W - g * 0.6; a += g) for (let b = h - bh + g * 0.6; b < h; b += g * 1.25) if (rnd(a * 3.7 + b * 1.9 + s) < 0.42) { q.fillStyle = lights[floor(rnd(a + b * 7) * lights.length)]; q.globalAlpha = 0.45 + rnd(a * b) * 0.5; q.fillRect(a, b, g * 0.46, g * 0.6); q.globalAlpha = 1; } x += bw; } };
const WARM = ['#ffd98a', '#ffe9b8', '#ffb86b', '#bfe6ff'];
/** 每段一種風景：[天空, 遠景, 近景]。遠景慢慢移、近景飛快過去 */
const VIEW = [
  { sky: (q, w, h) => { sky(q, w, h, '#191b4d', '#3b3580', '#84539a', '#d98aa0'); stars(q, w, h); q.fillStyle = '#fff6d6'; q.beginPath(); q.arc(w * 0.72, h * 0.3, h * 0.09, 0, 7); q.fill(); q.fillStyle = '#2b2866'; q.beginPath(); q.arc(w * 0.72 + h * 0.045, h * 0.27, h * 0.08, 0, 7); q.fill(); }, far: (q, w, h) => houses(q, w, h, 16, 0.25, 0.62, '#4a3a72', WARM, 3), near: (q, w, h) => houses(q, w, h, 7, 0.1, 0.3, '#2a2250', WARM, 9) },
  { sky: (q, w, h) => { sky(q, w, h, '#14163f', '#2a2a66', '#5b3a78'); stars(q, w, h); }, far: (q, w, h) => houses(q, w, h, 14, 0.3, 0.7, '#27295c', WARM, 21), near: (q, w, h) => { houses(q, w, h, 9, 0.05, 0.2, '#1c1a40', WARM, 30); for (let i = 0; i < 9; i++) { const x = (i + 0.1) * w / 9, s = w / 9 * 0.78; q.fillStyle = ['#ff5a4d', '#ffb300', '#35c98a', '#ff78c2'][i % 4]; q.fillRect(x, h * 0.72, s, h * 0.07); q.fillStyle = '#fff3cf'; q.fillRect(x + s * 0.06, h * 0.79, s * 0.88, h * 0.13); for (let k = 0; k < 5; k++) { q.fillStyle = k % 2 ? '#ffd23f' : '#ff8a5c'; q.beginPath(); q.arc(x + s * (k + 0.5) / 5, h * 0.66, h * 0.022, 0, 7); q.fill(); } } } },
  { sky: (q, w, h) => sky(q, w, h, '#0b0a18', '#14122a', '#0b0a18'), far: (q, w, h) => { q.fillStyle = '#1b1933'; for (let i = 0; i < 12; i++) q.fillRect(i * w / 12, 0, w / 60, h); q.fillStyle = '#28254a'; for (const y of [0.16, 0.24, 0.74]) q.fillRect(0, h * y, w, h * 0.028); }, near: (q, w, h) => { for (let i = 0; i < 2; i++) { const x = (i + 0.5) * w / 2; q.fillStyle = '#2f6b4f'; q.fillRect(x, h * 0.5, w * 0.03, h * 0.08); } } },
  { sky: (q, w, h) => { sky(q, w, h, '#0d1a47', '#1f3f7a', '#3e74a8'); stars(q, w, h); q.fillStyle = '#fff6d6'; q.beginPath(); q.arc(w * 0.3, h * 0.24, h * 0.085, 0, 7); q.fill(); q.fillStyle = '#16335f'; q.fillRect(0, h * 0.62, w, h * 0.38); q.fillStyle = '#ffeeb030'; for (let i = 0; i < 9; i++) q.fillRect(w * 0.3 - h * (0.1 - i * 0.006) + sin(i * 9) * h * 0.02, h * (0.65 + i * 0.037), h * (0.2 - i * 0.012), h * 0.012); }, far: (q, w, h) => { q.save(); q.beginPath(); q.rect(0, 0, w, h * 0.63); q.clip(); q.translate(0, -h * 0.37); houses(q, w, h, 22, 0.08, 0.34, '#1a2a58', WARM, 41); q.restore(); }, near: (q, w, h) => { q.strokeStyle = '#8aa0c8'; q.lineWidth = h * 0.03; for (let i = 0; i < 4; i++) { const x = i * w / 4; q.beginPath(); q.moveTo(x, 0); q.lineTo(x, h); q.moveTo(x, 0); q.lineTo(x + w / 4, h); q.moveTo(x + w / 4, 0); q.lineTo(x, h); q.stroke(); } } },
  { sky: (q, w, h) => { sky(q, w, h, '#0a0b2a', '#1b1b52', '#37306e'); stars(q, w, h); stars(q, w, h, 77); }, far: (q, w, h) => { for (const [c, b, a, f] of [['#232050', 0.55, 0.16, 2], ['#1a1840', 0.72, 0.1, 3]]) { q.fillStyle = c; q.beginPath(); q.moveTo(0, h); for (let i = 0; i <= 60; i++) q.lineTo(i * w / 60, h * (b - a * sin(i / 60 * PI * 2 * f) - a * 0.4 * sin(i / 60 * PI * 2 * 5))); q.lineTo(w, h); q.fill(); } for (let i = 0; i < 26; i++) { q.fillStyle = WARM[i % 4]; q.fillRect(rnd(i) * w, h * (0.72 + rnd(i + 50) * 0.2), h * 0.018, h * 0.018); } }, near: (q, w, h) => { q.fillStyle = '#100f2c'; for (let i = 0; i < 12; i++) { const x = (i + rnd(i) * 0.6) * w / 12, r = h * (0.1 + rnd(i + 9) * 0.1); q.beginPath(); q.arc(x, h, r, 0, 7); q.arc(x + r, h * 1.02, r * 0.8, 0, 7); q.fill(); } } },
];
function stars(q, w, h, s = 0) { q.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { q.globalAlpha = 0.3 + rnd(i + s) * 0.6; const r = h * (0.004 + rnd(i * 3 + s) * 0.006); q.fillRect(rnd(i * 7 + s) * w, rnd(i * 11 + s) * h * 0.5, r * 2, r * 2); } q.globalAlpha = 1; }
/** 點陣照原大小、對齊到整數像素貼上去：不用內插，舊手機快很多 */
const blit = (g, c, x, y) => { const d = dpr(); g.drawImage(c, round(x * d) / d, round(y * d) / d, c.width / d, c.height / d); };
/** 一直重複的風景，只貼看得到的那幾格（窗戶和車門）。off 是往左移了多少，holes 是 [左, 右, 上, 下] */
function strip(g, c, off, y, holes) {
  const d = dpr(), W = c.width, O = ((round(off * d) % W) + W) % W, Y = round(y * d);
  for (const [a, b, t, u] of holes) { const y0 = max(0, floor(t * d) - Y), n = min(c.height, Math.ceil(u * d) - Y) - y0, x1 = Math.ceil(b * d); for (let x = floor(a * d); x < x1;) { const sx = (x + O) % W, m = min(x1 - x, W - sx); g.drawImage(c, sx, y0, m, n, x / d, (Y + y0) / d, m / d, n / d); x += m; } }
}
const VIS = 0.6; // 窗戶只看得到上面六成，風景就畫在那裡
/** 窗外 */
function outside(g, W, h, L, t, cam) {
  const y = h * DOORT - 1, hh = h * (BASE - DOORT) + 2, d = dist(L, t), u = S(h, 0), v = VIEW[L.i], tw = max(hh * 5, W * 1.12), holes = [], hole = (a, b, t, e) => { const x0 = max(0, W / 2 + (a - cam) * u), x1 = min(W, W / 2 + (b - cam) * u); if (x1 > x0) holes.push([x0, x1, t, e]); };
  for (let c = max(0, floor((cam - W / 2 / u) / CL)); c <= min(L.cars - 1, floor((cam + W / 2 / u) / CL)); c++) { for (const [a, b] of WINS) hole(c * CL + a, c * CL + b, h * WIN[0], h * WIN[1]); for (const q of DOORS) hole(c * CL + q - HALF, c * CL + q + HALF, y, y + hh); }
  const e = ahead(L, t), in0 = e === null ? 1e9 : W / 2 + (e - 3 - cam) * u, in1 = e === null ? -1e9 : W / 2 + (e + L.len + 3 - cam) * u; // 月台的左邊和右邊
  const sky = holes.filter(([a, b]) => a < in0 || b > in1);
  strip(g, baked('tnfar' + L.i, tw, hh, (q, w, H) => { v.sky(q, w, H * VIS); v.far(q, w, H * VIS); }), cam * u * 0.25 + d * u * 0.12, y, sky); strip(g, baked('tnnear' + L.i, tw, hh * VIS, v.near), cam * u * 0.6 + d * u * (L.i === 2 ? 1.5 : 0.9), y, sky);
  if (L.i === 3) for (let i = 0; i < 3; i++) { const k = ((t + i * 1300) % 3900) / 3900, n = floor((t + i * 1300) / 3900), x = (((rnd(n + i * 9) * W * 1.4 - cam * u * 0.12) % W) + W) % W, yy = y + hh * (0.14 + rnd(n * 3 + i) * 0.26); if (k > 0.3) { const q = (k - 0.3) / 0.7, R = hh * 0.24 * (1 - (1 - q) ** 3); g.fillStyle = ['#ffd23f', '#ff7ab8', '#7dfbff', '#8bd450'][(n + i) % 4]; g.globalAlpha = 1 - q; for (let j = 0; j < 12; j++) { const a = j / 12 * PI * 2; g.fillRect(x + cos(a) * R - 1.5, yy + sin(a) * R + q * q * hh * 0.06 - 1.5, 3, 3); } g.globalAlpha = 1; } }
  const pf = holes.map(([a, b, ...o]) => [max(a, in0), min(b, in1), ...o]).filter(([a, b]) => b > a); if (!pf.length) return;
  const pw = CL * u, pc = baked('tnplat' + L.via, pw, hh, (q, w, H) => { q.fillStyle = '#e9e3d4'; q.fillRect(0, 0, w, H); q.fillStyle = RED; q.fillRect(0, H * 0.06, w, H * 0.14); q.fillStyle = '#fff'; q.font = `900 ${H * 0.105}px ${FONT}`; q.textBaseline = 'middle'; q.textAlign = 'center'; for (const x of [0.22, 0.72]) q.fillText(L.via + '站', w * x, H * 0.135); q.fillStyle = '#d3cbb8'; for (let i = 0; i < 16; i++) q.fillRect(i * w / 16, H * 0.2, 1.5, H * 0.36); for (const [x, c] of [[0.4, '#3a80cc'], [0.9, '#f6a63c']]) { q.fillStyle = INK; q.fillRect(w * x - 2, H * 0.25 - 2, w * 0.11 + 4, H * 0.24 + 4); q.fillStyle = c; q.fillRect(w * x, H * 0.25, w * 0.11, H * 0.24); q.fillStyle = '#ffffffc0'; q.fillRect(w * (x + 0.015), H * 0.29, w * 0.08, H * 0.05); q.fillRect(w * (x + 0.015), H * 0.37, w * 0.05, H * 0.03); } const f = q.createLinearGradient(0, H * 0.56, 0, H); f.addColorStop(0, '#a79f8e'); f.addColorStop(1, '#cfc7b6'); q.fillStyle = f; q.fillRect(0, H * 0.56, w, H * 0.44); q.fillStyle = '#f6c92e'; q.fillRect(0, H * 0.9, w, H * 0.06); });
  strip(g, pc, (cam - e) * u - W / 2, y, pf);
}

/* ---------- 車廂 ---------- */
const rr = (q, x, y, w, h, r) => { q.beginPath(); q.roundRect(x, y, w, h, r); };
const word = (q, s, x, y, z, c, a = 'center') => { q.font = `900 ${z}px ${FONT}`; q.textAlign = a; q.textBaseline = 'middle'; q.fillStyle = c; q.fillText(s, x, y); };
const ADS = [['#ffd23f', INK, '巷口熱湯麵', ''], ['#3a80cc', '#fff', '逛夜市坐到底', ''], ['#35c98a', '#fff', '今天少喝一杯', ''], ['#ff78c2', '#fff', '徵室友不打呼', ''], ['#6d42f0', '#fff', '水族館週一休', ''], ['#ff8427', '#fff', '雞排買一送湯', ''], ['#eef0f5', INK, '誰的雨傘在這', ''], ['#d8344a', '#fff', '先下車再上車', ''], ['#00b3c2', '#fff', '早點睡明天見', ''], ['#9ccc22', INK, '鳳梨酥', '排隊兩小時']];
/** 一節車廂的牆：窗戶和車門的地方是透明的，看得到外面 */
function wall(h, car, n) {
  const u = S(h, 0); return baked(`tnwall${car}/${n}`, CL * u, h * LOW, (q, w, H) => {
    const top = h * TOP, base = h * BASE, X = (x) => x * u; const f = q.createLinearGradient(0, top, 0, base); f.addColorStop(0, '#fffaf0'); f.addColorStop(0.4, CREAM); f.addColorStop(1, '#d9ccb2'); q.fillStyle = f; q.fillRect(0, top, w + 1, base - top);
    q.fillStyle = '#c8bda4'; for (const x of [2.05, 3.95, 8.05, 9.95]) q.fillRect(X(x) - 0.75, top, 1.5, base - top);
    // 上緣：廣告和顯示板
    q.fillStyle = '#dfe4e8'; q.fillRect(0, top, w + 1, h * 0.012); [[0.45, 1.5], [4.15, 1.75], [6.1, 1.75], [10.05, 1.5]].forEach(([x, ww], i) => { const [bg, fg, a, b] = ADS[(car * 4 + i) % ADS.length]; rr(q, X(x), h * 0.135, X(ww), h * 0.064, 3); q.fillStyle = INK; q.fill(); rr(q, X(x) + 1.5, h * 0.135 + 1.5, X(ww) - 3, h * 0.064 - 3, 2); q.fillStyle = bg; q.fill(); word(q, a + b, X(x + ww / 2), h * 0.168, h * 0.031, fg); });
    // 門上面：第幾車
    for (const d of DOORS) { rr(q, X(d - 0.95), h * 0.132, X(1.9), h * 0.058, 4); q.fillStyle = '#1c1a22'; q.fill(); word(q, `${car + 1} 車`, X(d), h * 0.1625, h * 0.036, '#ffb84a'); }
    // 椅子
    for (const [i, [a, b]] of WINS.entries()) { const c = i === 1 ? '#35a9c4' : '#3457b8', t = tone(c), y0 = h * 0.468, y1 = h * 0.556; rr(q, X(a - 0.1), y0, X(b - a + 0.2), h * 0.1, 7); q.fillStyle = t.k; q.fill(); rr(q, X(a - 0.1) + 2, y0 + 2, X(b - a + 0.2) - 4, h * 0.1, 6); q.fillStyle = t.b; q.fill(); q.fillStyle = t.l; q.fillRect(X(a - 0.1) + 6, y0 + 3, X(b - a + 0.2) - 12, h * 0.008);
      rr(q, X(a - 0.14), y1, X(b - a + 0.28), h * (LOW - 0.006) - y1, 6); q.fillStyle = t.k; q.fill(); rr(q, X(a - 0.14) + 2, y1 + 1, X(b - a + 0.28) - 4, h * 0.042, 5); q.fillStyle = t.l; q.fill(); q.fillStyle = t.d; q.fillRect(X(a - 0.14) + 2, y1 + h * 0.044, X(b - a + 0.28) - 4, h * 0.05); q.fillStyle = alpha(t.k, 0.5); for (const s of SEATS) if (s > a && s < b && s !== SEATS[1] && i === 1) q.fillRect(X(s - 0.57), y0 + 4, 2, h * 0.13); }
    // 挖洞：窗戶、車門
    q.globalCompositeOperation = 'destination-out'; q.fillStyle = '#000'; for (const [a, b] of WINS) { rr(q, X(a), h * WIN[0], X(b - a), h * (WIN[1] - WIN[0]), 9); q.fill(); } for (const d of DOORS) { rr(q, X(d - HALF), h * DOORT, X(HALF * 2), base - h * DOORT + 1, [6, 6, 0, 0]); q.fill(); } q.globalCompositeOperation = 'source-over';
    for (const [a, b] of WINS) { rr(q, X(a), h * WIN[0], X(b - a), h * (WIN[1] - WIN[0]), 9); q.strokeStyle = '#8f9aa6'; q.lineWidth = 4.5; q.stroke(); q.strokeStyle = '#f4f7fa'; q.lineWidth = 1.6; q.stroke(); q.save(); q.clip(); q.fillStyle = '#ffffff1c'; q.beginPath(); const x = X(a + (b - a) * 0.3); q.moveTo(x, h * WIN[0]); q.lineTo(x + h * 0.06, h * WIN[0]); q.lineTo(x - h * 0.04, h * WIN[1]); q.lineTo(x - h * 0.1, h * WIN[1]); q.fill(); q.restore(); }
    for (const d of DOORS) { rr(q, X(d - HALF), h * DOORT, X(HALF * 2), base - h * DOORT + 4, [6, 6, 0, 0]); q.strokeStyle = '#8f9aa6'; q.lineWidth = 5; q.stroke(); q.strokeStyle = '#eef2f5'; q.lineWidth = 1.6; q.stroke(); q.fillStyle = '#f6c92e'; q.fillRect(X(d - HALF), base - 1, X(HALF * 2), h * 0.014); }
  });
}
const leaf = (h) => baked('tnleaf', HALF * S(h, 0), h * (BASE - DOORT), (q, w, H) => { const f = q.createLinearGradient(0, 0, w, 0); f.addColorStop(0, '#dfe5ea'); f.addColorStop(1, '#bfc8d0'); q.fillStyle = f; q.fillRect(0, 0, w, H); q.fillStyle = '#3a80cc'; q.fillRect(0, H * 0.66, w, H * 0.07); q.globalCompositeOperation = 'destination-out'; rr(q, w * 0.16, H * 0.09, w * 0.68, H * 0.5, 7); q.fill(); q.globalCompositeOperation = 'source-over'; q.strokeStyle = '#7d8996'; q.lineWidth = 2.5; q.stroke(); q.strokeStyle = '#7d8996'; q.lineWidth = 2; q.strokeRect(1, 0, w - 2, H); });
const strap = (h) => baked('tnstrap', h * 0.05, h * 0.1, (q, w, H) => { q.strokeStyle = '#8a7f6a'; q.lineWidth = w * 0.14; q.beginPath(); q.moveTo(w / 2, 0); q.lineTo(w / 2, H * 0.56); q.stroke(); q.beginPath(); q.moveTo(w / 2, H * 0.52); q.lineTo(w * 0.16, H * 0.93); q.lineTo(w * 0.84, H * 0.93); q.closePath(); q.strokeStyle = '#6f7684'; q.lineWidth = w * 0.2; q.lineJoin = 'round'; q.stroke(); q.strokeStyle = '#ffffff'; q.lineWidth = w * 0.1; q.stroke(); });
const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };

/** 車頭車尾的牆：一扇駕駛室的門，門上有小窗 */
function cab(g, X, h, b, s, front) {
  const P = (z, k) => [X(b, z), h * (TOP - 0.17 * z) + (Y(h, z) - h * (TOP - 0.17 * z)) * k], q = (c, z0, z1, k0, k1) => poly(g, c, ...P(z0, k0), ...P(z1, k0), ...P(z1, k1), ...P(z0, k1));
  q('#8f9aa6', 0.16, 0.66, 0.2, 1); q(front ? '#e7bf3f' : '#dfe5ea', 0.18, 0.64, 0.215, 0.995); q('#1c1430', 0.25, 0.57, 0.28, 0.52); q(front ? '#4a4a86' : '#2a2a5c', 0.265, 0.555, 0.293, 0.507); q('#ffffff30', 0.3, 0.38, 0.293, 0.507); q('#5b6486', 0.55, 0.58, 0.62, 0.7); q('#b8ac92', 0, 0.16, 0.86, 1); q('#b8ac92', 0.66, 1.15, 0.86, 1); void s;
}
/** 車身晃多少：平常輕輕搖，進站、起步、緊急煞車時往前或往後 */
export function sway(L, t) { let a = sin(t / 620) * 0.05 + sin(t / 270) * 0.02; const e = gap(L, t); if (e) { const [s0, s1] = L.stop, u = t < s0 ? (s0 - t) / 3200 : 1 - (t - s1) / 3200; a += (t < s0 ? 1 : -1) * 0.3 * min(1, u * 2, (1 - u) * 5); } else if (e === 0) a = sin(t / 900) * 0.01; if (L.brake && t > L.brake) { const k = (t - L.brake) / 1000; if (k < 4) a += 1.05 * Math.exp(-k * 1.3) * cos(k * 5.2); } return a; }
/** 緊急煞車時大家往前滑幾格 */
export const slide = (L, t) => { if (!L.brake || t < L.brake || t > L.brake + 1700) return 0; const k = (t - L.brake) / 1700; return k < 0.22 ? 1.15 * (1 - (1 - k / 0.22) ** 2) : 1.15 * (1 + cos(((k - 0.22) / 0.78) * PI)) / 2; };

/**
 * 畫一格畫面。R：{ w, h, cam 鏡頭在第幾格 }；L 是這一段；t 是這一段的第幾毫秒（公布答案時停在最後）。
 * o.men：場上的玩家 [{ z, draw(x, y, 一格幾像素) , x }]；o.veil 公布答案：{ on: Set 已經數到的乘客, no: 編號, k }；o.hide 看不清楚乘客（直播）；o.none 不畫乘客
 */
export function paint(g, R, L, t, o = {}) {
  const { w, h } = R, cam = R.cam, u = S(h, 0), X = (x, z) => w / 2 + (x - cam) * S(h, z), sw = sway(L, t), push = slide(L, t), see = (x, z, m = 1.3) => { const a = X(x, z), b = S(h, z) * m; return a > -b && a < w + b; };
  outside(g, w, h, L, t, cam);
  // 車外的人（月台上）
  const all = []; if (!o.none) for (const p of L.pop) { const q = where(p, t, (p.o ||= {})); if (!q.on) continue; const e = q.z < 0 && t < (L.stop?.[0] ?? 0) ? ahead(L, t) : 0; if (see(q.x + e, q.z)) all.push(p); }
  const one = (p) => {
    const q = p.o, z = q.sit ? 0 : q.z, s = S(h, z), off = z < 0 && t < (L.stop?.[0] ?? 0) ? ahead(L, t) : 0, x = X(q.x + off + (z < 0 ? 0 : push * (q.sit ? 0.25 : 1)), z), hop = q.mv ? abs(sin(t / 95 + p.s * 9)) : 0, y = Y(h, z) - (q.sit ? h * 0.073 : 0) - hop * s * 0.13, hat = hatAt(p, t), shock = L.brake && t > L.brake && t < L.brake + 1900, f = shock ? 'panic' : q.sit && p.s > 0.5 && !q.mv ? 'sleep' : p.s < 0.14 ? 'joy' : 'happy', key = hat + f;
    if (!o.hide && p.ik !== key) { p.ik = key; p.im = guestArt(p, { hat: max(0, hat), face: f }); } const im = o.hide ? SHADE() : p.im.complete ? (p.ok = p.im) : p.ok || p.im, sq = 1 + (q.mv ? 0.05 - hop * 0.09 : sin(t / 420 + p.s * 20) * 0.018), up = o.veil?.up?.(p) || 0;
    if (!q.sit && z >= 0) shadow(g, x, Y(h, z), s * 0.42, s * 0.11, hop * 0.2); g.save(); g.translate(x, y - up * s); g.transform((q.d < 0 && !p.tea ? -1 : 1) * sq, 0, -(sw * (z < 0 || q.sit ? 0.1 : 0.35) + (q.mv ? q.d * 0.06 : 0)), 1 / sq, 0, 0); draw(g, im, -0.66 * s, -1.16 * s, BW * s, BH * s); g.restore();
  };
  for (const p of all) if (p.o.z < -0.05) one(p);
  if (!o.hide && !o.none && gap(L, t) === null) { // 玻璃上的倒影：晚上窗戶會照出車裡的人
    g.globalAlpha = L.dark && t > L.dark[0] && t < L.dark[1] ? 0.5 : L.i === 2 ? 0.34 : 0.14; if (!lite() || g.globalAlpha > 0.3) for (const p of all) { const q = p.o; if (q.sit || q.z > 0.62 || q.z < 0 || !p.ok) continue; const s = u * 0.86, x = X(q.x + push, -0.25); draw(g, p.ok, x + 0.7 * s, h * 0.462 - 1.16 * s, -BW * s, BH * s); } g.globalAlpha = 1;
  }
  const open = doors(L, t), c0 = max(0, floor((cam - w / 2 / u) / CL)), c1 = min(L.cars - 1, floor((cam + w / 2 / u) / CL)), lf = leaf(h), lw = HALF * u, lh = h * (BASE - DOORT);
  for (let c = c0; c <= c1; c++) for (const d of DOORS) { const x = X(c * CL + d, 0), m = lw * (1 - open * 0.92), k = lf.width * (m / lw); if (m > 1) { g.drawImage(lf, lf.width - k, 0, k, lf.height, x - lw, h * DOORT, m, lh); g.save(); g.translate(x + lw, 0); g.scale(-1, 1); g.drawImage(lf, lf.width - k, 0, k, lf.height, 0, h * DOORT, m, lh); g.restore(); } }
  // 天花板、地板
  blit(g, baked('tnroof', w, h * TOP + 1, (q, a, b) => { const f = q.createLinearGradient(0, 0, 0, b); f.addColorStop(0, '#b9bdc6'); f.addColorStop(1, '#e8e6df'); q.fillStyle = f; q.fillRect(0, 0, a, b); q.fillStyle = '#fffef2'; q.fillRect(0, b * 0.3, a, b * 0.26); q.fillStyle = '#8d93a0'; q.fillRect(0, b * 0.24, a, b * 0.05); q.fillRect(0, b * 0.57, a, b * 0.05); }), 0, 0);
  blit(g, baked('tnfloor', w, h * (1 - BASE) + 1, (q, a, b) => { const f = q.createLinearGradient(0, 0, 0, b); f.addColorStop(0, '#a69d8b'); f.addColorStop(0.25, '#bdb4a2'); f.addColorStop(1, '#d3cbba'); q.fillStyle = f; q.fillRect(0, 0, a, b); q.fillStyle = '#8b826f'; q.fillRect(0, 0, a, b * 0.02); }), 0, h * BASE);
  const yb = h * BASE, zf = 1.15, yf = Y(h, zf); g.strokeStyle = '#a89f8c'; g.lineWidth = 1.4; g.beginPath(); for (let x = max(0, floor((cam - w / 2 / u) / 2) * 2); x <= min(L.len, cam + w / 2 / u); x += 2) { g.moveTo(X(x, 0), yb); g.lineTo(X(x, zf), yf); } g.stroke();
  for (let c = c0; c <= c1; c++) for (const d of DOORS) { const a = c * CL + d; poly(g, '#e7bf3f', X(a - HALF, 0.05), Y(h, 0.05), X(a + HALF, 0.05), Y(h, 0.05), X(a + HALF, 0.15), Y(h, 0.15), X(a - HALF, 0.15), Y(h, 0.15)); }
  for (let c = c0; c <= c1; c++) { blit(g, wall(h, c, L.cars), X(c * CL, 0), 0); }
  // 兩節車廂中間、車頭車尾
  for (let c = max(0, c0); c <= c1 + 1; c++) { const b = c * CL, e = c === 0 || c === L.cars, x0 = X(b, 0), x1 = X(b, 0.2), t0 = h * TOP, t1 = h * (TOP - 0.17 * 0.2), y1 = Y(h, 0.2); if (e) { const s = c ? 1 : -1, far = s > 0 ? w + 9 : -9; poly(g, '#cfc4ab', x0, t0, x0, yb, X(b, zf), yf, far, h, far, 0, X(b, 0.68), 0); poly(g, '#b8ac92', x0, t0, x0, yb, x0 + s * 3, yb + 3, x0 + s * 3, t0); cab(g, X, h, b, s, e && c === 0); poly(g, '#8c8169', X(b, 0), yb, X(b, zf), yf, X(b, zf) + s * 8, yf, x0 + s * 6, yb - h * 0.02); continue; }
    poly(g, '#8a8f9c', x0, t0, X(b, 0.72), 0, X(b, 0.72) + 11, 0, x0 + 7, t0); poly(g, '#6d7382', x0 - 3, t0, x0 - 3, yb, x1 - 4, y1, x1 - 4, t1); poly(g, '#a7adba', x1 - 4, t1, x1 - 4, y1, x1 + 5, y1, x1 + 5, t1); poly(g, '#77705f', x0 - 2, yb, X(b, zf) - 5, yf, X(b, zf) + 5, yf, x0 + 2, yb); }
  // 拉環
  const zs = 0.3, ys = Y(h, zs) - S(h, zs) * 3.61, ss = S(h, zs); g.fillStyle = '#aeb5c2'; g.fillRect(max(0, X(0, zs)), ys - 2, min(w, X(L.len, zs)) - max(0, X(0, zs)), 4.5); const st = strap(h); if (!o.hide) for (let x = max(0.6, floor((cam - w / 2 / ss) / 0.8) * 0.8 + 0.6); x < min(L.len, cam + w / 2 / ss); x += 0.8) { const a = X(x, zs); g.save(); g.translate(a, ys); g.rotate(-sw * 0.9 - sin(t / 500 + x) * 0.03); g.drawImage(st, -h * 0.025, 0, h * 0.05, h * 0.1); g.restore(); }
  // 由遠到近：乘客、行李箱、玩家、柱子
  const q = []; for (const p of all) if (p.o.z >= -0.05 && !o.veil?.on?.has(p.id)) q.push([p.o.sit ? 0 : p.o.z, 0, p]); if (!o.none && !o.hide) for (const b of L.bags) if (see(b.x, b.z)) q.push([b.sit ? 0.005 : b.z, 1, b]); for (const m of o.men || []) if (see(m.x, m.z, 4)) q.push([m.z, 2, m]); for (let c = c0; c <= c1; c++) for (const d of DOORS) q.push([0.52, 3, c * CL + d]);
  q.sort((a, b) => a[0] - b[0]); const roll = push * 0.5;
  for (const [z, k, p] of q) {
    if (k === 0) one(p); else if (k === 2) p.draw(X(p.x, z), Y(h, z), S(h, z));
    else if (k === 1) { const s = S(h, p.sit ? 0 : z), x = X(p.x + (p.sit ? 0 : roll), p.sit ? 0 : z), y = Y(h, p.sit ? 0 : z) - (p.sit ? h * 0.073 : 0), im = (p.im ||= bagArt(p)); if (!p.sit) shadow(g, x, y, s * 0.42, s * 0.1); g.save(); g.translate(x, y); g.transform(p.d, 0, -sw * 0.15, 1, 0, 0); draw(g, im, -0.66 * s, -1.2 * s, BW * s, BH * s); g.restore(); if (o.veil?.bag) o.veil.bag(x, y - s * 1.35, s); }
    else { const x = X(p, z), s = S(h, z), a = s * 0.09, y = Y(h, z); shadow(g, x, y, s * 0.2, s * 0.06); g.fillStyle = '#767e8e'; g.fillRect(x - a / 2, 0, a, y); g.fillStyle = '#dfe5ee'; g.fillRect(x - a * 0.28, 0, a * 0.34, y); g.fillStyle = '#767e8e'; g.beginPath(); g.ellipse(x, y, s * 0.15, s * 0.045, 0, 0, 7); g.fill(); }
  }
  if (L.brake && !o.none && !o.hide && t > L.brake + 150 && t < L.brake + 150 + TOSS) for (const p of L.pop) if (p.to != null && p.hat) { const b = (L.by ||= new Map(L.pop.map((v) => [v.id, v]))).get(p.to), k = (t - p.fly) / TOSS, A = where(p, t, {}), B = where(b, t, {}), pa = [X(A.x + push, A.z), Y(h, A.sit ? 0 : A.z) - S(h, A.z) * 0.9], pb = [X(B.x + push, B.z), Y(h, B.sit ? 0 : B.z) - S(h, B.z) * 0.9], x = pa[0] + (pb[0] - pa[0]) * k, y = pa[1] + (pb[1] - pa[1]) * k - sin(k * PI) * h * 0.3, s = S(h, 0.4) * 1.05; if (x < -s || x > w + s) continue; g.save(); g.translate(x, y); g.rotate(k * 12 * (p.s > 0.5 ? 1 : -1)); draw(g, img(HAT[p.hat], '0 -24 100 52', 150), -s / 2, -s * 0.28, s, s * 0.52); g.restore(); }
  if (o.veil) { g.fillStyle = `rgba(16,12,40,${0.62 * o.veil.k})`; g.fillRect(0, 0, w, h); const tags = []; for (const p of all) if (o.veil.on.has(p.id)) { const a = p.o, s = S(h, a.sit ? 0 : a.z), x = X(a.x, a.sit ? 0 : a.z), y = Y(h, a.sit ? 0 : a.z) - (a.sit ? h * 0.073 : 0); glow(g, x, y - s * 0.5, s * 1.1, '#ffd27a', 0.4); one(p); tags.push([p, x, y - s * (1.28 + o.veil.up(p)), s]); } for (const a of tags) o.veil.tag(...a); }
}
/** 熄燈：整片暗下來，只有玩家身邊有光。lights：[x, y, 半徑] */
let night = null;
export function gloom(g, w, h, k, lights) {
  if (k <= 0.01) return; const z = 0.25, c = (night ||= document.createElement('canvas')), W = Math.ceil(w * z), H = Math.ceil(h * z); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const q = c.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, H); q.fillStyle = `rgba(7,6,20,${0.965 * k})`; q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'destination-out';
  for (const [x, y, r] of lights) { if (x < -r || x > w + r) continue; const f = q.createRadialGradient(x * z, y * z, 0, x * z, y * z, r * z); f.addColorStop(0, '#000'); f.addColorStop(0.62, '#000000e8'); f.addColorStop(1, '#00000000'); q.fillStyle = f; q.fillRect((x - r) * z, (y - r) * z, r * 2 * z, r * 2 * z); } g.drawImage(c, 0, 0, w, h);
}
