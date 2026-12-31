// 心臟病的牌桌：大家圍著桌子坐，翻牌、搶拍、收牌都有動作。只管畫面，不碰規則，也不會提早洩漏誰拍了。
import { figure, shot } from '../body.js';
import { canvas, dpr, lite } from '../live.js';
import { slimeSVG } from '../chars.js';
import { INK, tone, alpha, baked, texture, shadow, glow, mood, effects } from '../fx.js';

const { sin, cos, abs, max, min, round, PI, hypot, ceil } = Math, cl = (v) => max(0, min(1, v)), out = (k) => 1 - (1 - cl(k)) ** 3, lerp = (a, b, k) => a + (b - a) * k;
const NAME = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], RED = (s) => s === 1 || s === 2, FONT = 'system-ui,"PingFang TC","Noto Sans TC",sans-serif';
const SUIT = ['M50 6C44 26 12 40 12 62c0 20 24 24 33 10-1 10-5 16-11 22h32c-6-6-10-12-11-22 9 14 33 10 33-10C88 40 56 26 50 6z', 'M50 92C20 66 6 50 6 32 6 10 38 4 50 28 62 4 94 10 94 32c0 18-14 34-44 60z', 'M50 4l34 46-34 46-34-46z', 'M50 6a21 21 0 0 1 17 34 21 21 0 1 1-12 32c0 10 4 16 10 22H35c6-6 10-12 10-22a21 21 0 1 1-12-32A21 21 0 0 1 50 6z'], P2 = [];
const suit = (g, s, x, y, z, c, a = 1) => { g.save(); g.globalAlpha *= a; g.translate(x - z / 2, y - z / 2); g.scale(z / 100, z / 100); g.fillStyle = c; g.fill((P2[s] ||= new Path2D(SUIT[s]))); g.restore(); };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }, ell = (g, x, y, a, b) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); };

// ---------- 牌面 ----------
/** 紙的底：左上亮、右下暗，邊緣一圈淡灰，再加一條細框 */
const paper = (g, w, h, c1, c2, line) => { rr(g, 0.8, 0.8, w - 1.6, h - 1.6, w * 0.1); const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, c1); q.addColorStop(1, c2); g.fillStyle = q; g.fill(); g.lineWidth = max(1.4, w * 0.018); g.strokeStyle = '#4a3f66'; g.stroke(); if (line) { rr(g, w * 0.05, w * 0.05, w * 0.9, h - w * 0.1, w * 0.065); g.lineWidth = max(0.8, w * 0.01); g.strokeStyle = line; g.stroke(); } };
const num = (g, t, x, y, z, c) => { g.font = `900 ${z}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = c; g.fillText(t, x, y); };
const corner = (g, w, h, t, s, c) => { for (const k of [0, 1]) { g.save(); if (k) { g.translate(w, h); g.rotate(PI); } num(g, t, w * 0.155, w * 0.24, w * (t.length > 1 ? 0.17 : 0.2), c); if (s != null) suit(g, s, w * 0.155, w * 0.355, w * 0.16, c); g.restore(); } };
/** 臉牌的圖還沒載好就先不要存 */
const WHO = { 0: [4, 3, 'sly'], 11: [1, 4, 'sly'], 12: [2, 3, 'happy'], 13: [1, 2, 'happy'] }, pic = (v, s) => { if (!WHO[v]) return 1; const [c, hat, f] = WHO[v], k = v ? (RED(s) ? 1 : 2) : c; return shot(`cf${v}/${k}`, () => slimeSVG(k, { hat, face: f }), '0 -20 100 112', 200); };
function paint(g, w, h, v, s, im) {
  if (v === 0) { // 鬼牌
    paper(g, w, h, '#4a3a86', '#1f1740', '#ffd23f'); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; g.fillStyle = '#ffd23f22'; g.beginPath(); g.moveTo(w / 2, h * 0.54); g.lineTo(w / 2 + cos(a) * w * 0.45, h * 0.54 + sin(a) * w * 0.45); g.lineTo(w / 2 + cos(a + 0.26) * w * 0.45, h * 0.54 + sin(a + 0.26) * w * 0.45); g.fill(); }
    if (im !== 1 && im) g.drawImage(im, w * 0.17, h * 0.3, w * 0.66, w * 0.74); num(g, '鬼牌', w / 2, h * 0.24, w * 0.24, '#ffd23f'); return;
  }
  const c = RED(s) ? '#dc1f3a' : '#241a3d'; paper(g, w, h, '#ffffff', '#efe8da', alpha(c, 0.28)); corner(g, w, h, NAME[v], s, c);
  if (v > 10) { // J、Q、K：字母還是最大，人物在後面
    g.save(); rr(g, w * 0.27, h * 0.33, w * 0.62, h * 0.52, w * 0.07); g.clip(); const q = g.createLinearGradient(0, h * 0.3, w, h); q.addColorStop(0, RED(s) ? '#ffe0b0' : '#d8dcff'); q.addColorStop(1, RED(s) ? '#ff9f8a' : '#9aa2ea'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) suit(g, s, w * (0.34 + (i % 3) * 0.24), h * (0.4 + (i >> 1) * 0.17), w * 0.13, c, 0.13); if (im) g.drawImage(im, w * 0.28, h * 0.38, w * 0.6, w * 0.672); g.restore();
    g.lineJoin = 'round'; g.font = `900 ${w * 0.62}px ${FONT}`; g.textAlign = 'center'; g.lineWidth = w * 0.09; g.strokeStyle = '#fffaf0'; g.strokeText(NAME[v], w * 0.4, h * 0.41); num(g, NAME[v], w * 0.4, h * 0.41, w * 0.62, c); return;
  }
  num(g, NAME[v], w * (v === 10 ? 0.5 : 0.52), h * 0.585, w * (v === 10 ? 0.62 : 0.74), c); suit(g, s, w * 0.52, h * 0.77, w * 0.3, c); g.fillStyle = '#ffffff55'; g.beginPath(); g.moveTo(w * 0.06, h * 0.2); g.lineTo(w * 0.3, h * 0.04); g.lineTo(w * 0.42, h * 0.04); g.lineTo(w * 0.06, h * 0.28); g.fill();
}
const back = (g, w, h) => { paper(g, w, h, '#ffffff', '#efe8da'); g.save(); rr(g, w * 0.08, w * 0.08, w * 0.84, h - w * 0.16, w * 0.06); g.clip(); const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#ff6473'); q.addColorStop(1, '#c01838'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff3d'; g.lineWidth = w * 0.022; for (let i = -h; i < w + h; i += w * 0.15) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.moveTo(i, 0); g.lineTo(i - h, h); g.stroke(); } g.restore(); ell(g, w / 2, h / 2, w * 0.26, w * 0.26); g.fillStyle = '#fff'; g.fill(); suit(g, 1, w / 2, h / 2 + w * 0.02, w * 0.32, '#e0243c'); };
/** 畫一張牌，中心在 (x, y)。sx 是翻面時的寬度；v < 0 或沒給就是背面 */
// 牌面只存兩種大小（桌上那張、手上那張），飛的時候用縮放的，不然每一格大小不同都要重畫一張
let full = 100;
const face = (c, big, im) => baked(c ? `pc${c.v}/${c.v ? c.s : 0}` : 'pcbk', full * (big ? 1 : 0.36), full * (big ? 1.42 : 0.511), c ? (q, W, H) => paint(q, W, H, c.v, c.s, im) : back);
/** 整副牌趁沒事的時候一格存一張，翻牌那一下才不會卡 */
const deck = [{ v: 0, s: 0 }]; for (let v = 1; v <= 13; v++) for (let s = 0; s < 4; s++) deck.push({ v, s });
function card(g, x, y, w, rot, sx, c) {
  const h = w * 1.42, big = w > full * 0.5, im = c ? pic(c.v, c.s) : 1; g.save(); g.translate(x, y); g.rotate(rot); if (sx !== 1) g.scale(max(0.02, sx), 1);
  if (c && !im) { g.translate(-w / 2, -h / 2); paint(g, w, h, c.v, c.s, null); } else g.drawImage(face(c, big, im), -w / 2, -h / 2, w, h); g.restore();
}

// ---------- 房間和桌子 ----------
function room(g, w, h) {
  const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#17473f'); q.addColorStop(0.5, '#0e332f'); q.addColorStop(1, '#0a2624'); g.fillStyle = q; g.fillRect(0, 0, w, h); const s = max(16, w / 22);
  for (let x = s / 2; x < w; x += s) { g.fillStyle = '#ffffff08'; g.fillRect(x, 0, s * 0.5, h); g.fillStyle = '#00000022'; g.fillRect(x + s * 0.5, 0, 1.2, h); }
  g.fillStyle = '#6d3f1e'; g.fillRect(0, h * 0.3, w, h * 0.05); g.fillStyle = '#a5662f'; g.fillRect(0, h * 0.3, w, h * 0.014); g.save(); g.globalAlpha = 0.5; texture(g, 'wood', 0, h * 0.3, w, h * 0.05, '#8a5226'); g.restore(); g.fillStyle = '#0000003a'; g.fillRect(0, h * 0.35, w, h * 0.03);
  const r = g.createRadialGradient(w / 2, 0, 4, w / 2, 0, w * 0.5); r.addColorStop(0, '#ffdf9a55'); r.addColorStop(1, '#ffdf9a00'); g.fillStyle = r; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#2b1a10'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-4, h * 0.03); g.quadraticCurveTo(w * 0.25, h * 0.13, w * 0.5, h * 0.03); g.quadraticCurveTo(w * 0.75, h * 0.13, w + 4, h * 0.03); g.stroke();
  for (let i = 0; i < 14; i++) { const k = (i + 0.5) / 14, u = (k * 2) % 1, y = h * (0.03 + 0.1 * 2 * u * (1 - u)) + 4; g.fillStyle = ['#ffd23f', '#ff8a5c', '#7fe0c0', '#ff7ab8'][i % 4]; ell(g, k * w, y, 2.8, 3.8); g.fill(); glow(g, k * w, y, 11, '#ffd27a', 0.5); }
}
const LOOK = { n: ['#2aa876', '#0d6b4a'], sud: ['#d23a55', '#6d1230'] };
function felt(g, G, kind) {
  const { cx, cy, rx, ry, h } = G, [a, b] = LOOK[kind === 'sud' ? 'sud' : 'n'], e = max(9, h * 0.05), W = tone('#a5622c');
  ell(g, cx, cy + e * 1.3, rx + e, ry + e); g.fillStyle = alpha(INK, 0.5); g.fill(); ell(g, cx, cy + e * 0.7, rx + e, ry + e); g.fillStyle = W.dd; g.fill(); g.lineWidth = 2.4; g.strokeStyle = W.k; g.stroke();
  g.save(); ell(g, cx, cy, rx + e, ry + e); g.clip(); let q = g.createLinearGradient(cx - rx, cy - ry, cx + rx * 0.6, cy + ry); q.addColorStop(0, W.l); q.addColorStop(0.45, W.b); q.addColorStop(1, W.d); g.fillStyle = q; g.fillRect(0, 0, G.w, h * 1.5); g.globalAlpha = 0.6; texture(g, 'wood', 0, cy - ry - e, G.w, h, '#a5622c'); g.restore(); ell(g, cx, cy, rx + e, ry + e); g.lineWidth = 2.4; g.strokeStyle = W.k; g.stroke(); ell(g, cx, cy + 1.5, rx + e - 2.6, ry + e - 2.6); g.lineWidth = 1.6; g.strokeStyle = alpha(W.ll, 0.6); g.stroke();
  g.save(); ell(g, cx, cy, rx, ry); g.clip(); q = g.createRadialGradient(cx - rx * 0.2, cy - ry * 0.4, 8, cx, cy, rx * 1.05); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, G.w, h * 1.5);
  if (kind === 'two') { q = g.createLinearGradient(0, 0, G.w, 0); q.addColorStop(0, '#8f1f33'); q.addColorStop(0.5, '#c5334c'); q.addColorStop(0.5, '#33265c'); q.addColorStop(1, '#1a1233'); g.fillStyle = q; g.fillRect(0, 0, G.w, h * 1.5); }
  texture(g, 'cloth', 0, cy - ry, G.w, ry * 2, a); g.lineWidth = e * 1.1; g.strokeStyle = '#00000040'; ell(g, cx, cy + 2, rx, ry); g.stroke(); g.restore();
  ell(g, cx, cy, rx, ry); g.lineWidth = 2; g.strokeStyle = W.k; g.stroke(); ell(g, cx, cy + 2, rx * 0.9, ry * 0.86); g.lineWidth = 1.6; g.strokeStyle = '#ffe08a88'; g.stroke();
  if (kind !== 'two') for (let i = 0; i < 4; i++) suit(g, i, cx + [-0.66, 0.66, -0.56, 0.56][i] * rx, cy + [-0.2, -0.2, 0.28, 0.28][i] * ry, h * 0.09, '#ffffff', 0.09);
}

// ---------- 撲上去拍 ----------
/** 史萊姆沒有手，搶拍就是整隻從座位撲到牌堆上，壓扁再彈起來。k 是離座位多遠（0 到 1），land 是落地後幾毫秒 */
function pounce(g, P, x, y, X, Y, z, Z, k, land, t) {
  const s = lerp(z, Z, k), w = land >= 0 ? 1 + 0.42 * Math.exp(-land / 90) * cos(land / 42) : 1 - 0.14 * sin(k * PI); g.save(); g.translate(lerp(x, X, k), lerp(y, Y, k) - sin(k * PI) * Z * 0.45); g.scale(w, 1 / w); figure(g, P, { x: 0, y: 0, s, t, act: 'idle', dir: 'd', face: land >= 0 ? 'joy' : 'panic', bare: 1 }); g.restore();
}

/** el 是桌子那一塊（.zone）。座位的名牌由 slap.js 用 HTML 排，位置從 onPlace 拿 */
export function scene(el, onPlace) {
  const fx = effects(90), st = {}; let cv = null, folk = document.createElement('canvas'), base = document.createElement('canvas'), box = document.createElement('div'), baseK = '', bent = false, tick = 0, drew = 0, ready = 0, busy = 0, L = [], G = null, kind = 'n', top = [], fly = null, hands = [], got = null, mad = {}, react = {}, sh = 0, was = 0, count = 0, me = null, meP = { c: 0, hat: 0 }, sent = '', up = new Set();
  /** 桌子和每個座位的位置 */
  function place() {
    const w = cv?.w || el.clientWidth, h = cv?.h || el.clientHeight; if (!w || !h) return; const cw = min(h * 0.4, w * 0.2, 170); G = { w, h, cx: w / 2, cy: h * 0.79, rx: w * 0.365, ry: h * 0.465, cw, px: w / 2, py: h * 0.665 }; const e = max(9, h * 0.05); full = cw;
    const o = L.filter((q) => !q.me), m = o.length, a0 = [90, 90, 46, 28, 20, 13, 8, 4, 0, -4, -7, -9][min(11, m)] * (PI / 180), z0 = min(h * 0.38, w * 0.19, m > 5 ? (w * 1.42) / m * 0.9 : 999);
    o.forEach((q, i) => { const a = PI + a0 + (m > 1 ? (i / (m - 1)) * (PI - 2 * a0) : 0), sd = cos(a), z = z0 * lerp(0.8, 1, abs(sd)), ex = G.cx + sd * (G.rx + e + z * 0.34 * abs(sd)), ey = G.cy - e * 0.6 + sin(a) * (G.ry + e * 0.4); q.z = z; q.x = max(z * 0.46, min(w - z * 0.46, ex)); q.dir = abs(sd) < 0.45 ? 'd' : sd < 0 ? 'r' : 'l'; q.ey = ey; q.y = ey + z * lerp(0.08, 0.36, abs(sd)); q.tag = min(h - 3, lerp(ey + h * 0.068, q.y + h * 0.047, cl(abs(sd) * 1.6 - 0.7))); q.sx = q.x + (q.dir === 'r' ? z * 0.18 : q.dir === 'l' ? -z * 0.18 : 0); q.sy = q.y - z * 0.3; });
    const k = L.find((q) => q.me); if (k) { k.z = min(h * 0.44, w * 0.2); k.x = k.sx = w / 2 + k.z * 0.3; k.y = k.sy = h + k.z * 0.35; k.ey = h; } const key = JSON.stringify([round(w), round(h), L.map((q) => [q.p, round(q.x), round(q.ey)])]); if (key !== sent) { sent = key; onPlace?.(L, G); }
  }
  // 房間和桌子、人，各自先畫在看不到的畫布上，每格再貼過來。房間只在大小或桌布換了才重畫，人隔一格畫一次，舊手機才跟得上
  box.className = 'sscene'; el.append(box); cv = canvas(box, () => cv && place()); place();
  const ground = () => {
    const { w, h } = G, d = dpr(), k = `${kind}|${round(w)}|${round(h)}|${d}`; if (k === baseK) return; baseK = k; ready = 0;
    for (const c of [base, folk]) { c.width = cv.cv.width; c.height = cv.cv.height; c.getContext('2d').scale(d, d); } const g = base.getContext('2d'); room(g, w, h); mood(g, w, h, { dark: 0.3 }); felt(g, G, kind); people(folk.getContext('2d'), performance.now());
  };
  const seat = (p) => L.find((q) => q.p === p), spot = (q, i = 0) => [G.px + cl(abs(q.sx - G.px) / 90) * Math.sign(q.sx - G.px) * G.cw * 0.3 + sin(i * 5) * G.cw * 0.08, G.py + G.cw * (q.me ? 0.24 : 0.12 - i * 0.1)];
  const hit = (x, y, big) => { busy = performance.now() + 1300; sh = max(sh, big ? 7 : 4); fx.ring(x, y, { s: G.cw * 0.6, c: '#fff6d8', flat: 0.7 }); if (big) fx.dust(x, y + G.cw * 0.3, { s: G.cw * 0.4, n: 4, c: '#d8ccb0' }); if (big) fx.star(x, y, { s: G.cw * 0.6, n: 5 }); };
  const people = (g, t) => {
    const T = t / 1000; g.clearRect(0, 0, G.w, G.h); for (const q of [...L].filter((k) => !k.me && !up.has(k.p)).sort((a, b) => a.ey - b.ey)) {
      const R = react[q.p], on = R?.act && t > R.t, m = mad[q.p] > t, jump = sh > 1 ? -min(5, sh) * abs(sin(t * 0.02 + q.x)) : 0; if (q.turn && !on) glow(g, q.x, q.y - q.z * 0.6, q.z * 0.85, '#ffe08a', 0.45 + 0.12 * sin(T * 5));
      figure(g, q.P, { x: q.x, y: q.y + jump, s: q.z, t: t + q.x * 9, st: (st[q.p] ||= {}), dir: on ? 'd' : q.dir, act: on ? R.act : m ? 'stuck' : fly?.p === q.p ? 'toss' : q.wait ? 'joy' : 'idle', p: fly ? cl((t - fly.t) / fly.ms) : 1, k: 0.7, face: m ? 'panic' : q.n > 9 ? 'worry' : q.wait ? 'joy' : q.turn ? 'sly' : 'happy', bare: 1 });
    }
    // 擦掉蓋到桌子的部分，看起來就像坐在桌子後面。只擦人站的那幾塊，整張桌子都擦很慢
    const e = max(9, G.h * 0.05) + 1; g.save(); g.beginPath(); for (const q of L) if (!q.me) g.rect(q.x - q.z * 0.75, q.y - q.z * 0.9, q.z * 1.5, q.z * 1.5); g.clip(); g.globalCompositeOperation = 'destination-out'; for (const d of [0, e * 0.7]) { ell(g, G.cx, G.cy + d, G.rx + e, G.ry + e); g.fill(); } g.restore();
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over'; g.drawImage(base, 0, 0); g.restore(); // 房間墊在人後面，之後每格只要貼一張
  };
  const S = {
    /** list：[{ p, P, me, n, turn, wait }]，自己坐在下面，其他人從左邊開始照順序圍一圈 */
    seats(list) { const old = L; L = list.map((q) => ({ ...old.find((x) => x.p === q.p), ...q })); me = list.find((q) => q.me)?.p ?? null; meP = list.find((q) => q.me)?.P ?? meP; place(); }, place,
    look(k) { kind = k; }, pile(n) { count = n; }, get geo() { return G; }, seat,
    /** 牌蓋著從 p 手上飛到桌子中間，ms 後翻開 */
    fly(p, ms) { fly = { p, t: performance.now(), ms, r: ((p.length * 31 + top.length * 47 + count * 13) % 13) - 6 }; },
    show(v, s, n) { fly = null; top.push({ v, s, r: (((n * 47) % 13) - 6) * (PI / 180), t: performance.now() }); if (top.length > 3) top.shift(); if (hands.length) hands = hands.filter((q) => performance.now() - q.t < 300); },
    clear() { top = []; fly = null; hands = []; got = null; react = {}; count = 0; },
    /** 自己拍下去：馬上撲過去 */
    slap(x, y) { hands.push({ p: me, P: meP, x, y, t: performance.now() - 30, up: 650 }); hit(x, y, 0); },
    /** 拍錯：手拍下去、嚇一跳，兩張牌飛回他手上 */
    oops(p) { const q = seat(p), t = performance.now(); if (!q || !G) return; const [x, y] = spot(q, 1); if (!q.me) hands.push({ p, P: q.P, x, y, t, up: 420, hit: 1 }); mad[p] = t + 1100; got = { t: t + 320, take: [[p, 2]], n: 2, keep: 1 }; },
    /** 結果出來：照快慢一隻一隻疊上去，再把整疊推給收牌的人。回傳動畫多久 */
    result(order, take, n, win) {
      const t = performance.now(), gap = min(95, 420 / max(1, order.length)); let d = 0; order.forEach((p, i) => { const q = seat(p); d = i * gap; const mine = hands.find((x) => x.p === p); if (mine) { mine.up = 1e9; mine.end = t + 0; return; } if (q) { const [x, y] = spot(q, i); hands.push({ p, P: q.P, x, y, t: t + d, up: 1e9, hit: 1, big: i === order.length - 1 }); } });
      hands.sort((a, b) => order.indexOf(a.p) - order.indexOf(b.p)); const go = t + (order.length ? d + 260 : 120); for (const h of hands) h.end = go; got = { t: go, take, n }; react = {}; for (const q of L) react[q.p] = { t: go + 260, act: take.some(([p]) => p === q.p) ? 'lose' : win === q.p ? 'win' : null }; return go - t + 380;
    },
    calm() { react = {}; hands = []; got = null; },
    draw(t) {
      if (!G || !cv.w) return; const last = top.at(-1), calm = !fly && !got && !hands.length && sh <= 0.3 && !(last && t - last.t < 260), { w, h, cw } = G; tick++;
      if (abs(cv.w - w) > 1 || abs(cv.h - h) > 1) { place(); return; } ground();
      if (sh > 0.3) { box.style.transform = `translate(${(sin(t * 0.09) * sh).toFixed(1)}px,${(abs(cos(t * 0.113)) * sh * 0.8).toFixed(1)}px)`; bent = true; sh *= Math.exp(-(t - (was || t)) / 125); } else if (bent) { bent = false; box.style.transform = ''; }
      hands = hands.filter((q) => seat(q.p) && t < min(q.end || 1e12, q.t + q.up) + 230); const air = hands.filter((q) => t >= q.t).map((q) => q.p); if (air.length !== up.size || air.some((p) => !up.has(p))) { up = new Set(air); people(folk.getContext('2d'), t); }
      // 有動作時每格都畫，沒動作時人只是在呼吸，隔一格畫一次；舊手機再各少一半。畫人和貼上去錯開在不同格，不會擠在同一格
      const slow = lite() ? 2 : 1; if (tick % (2 * slow) === 1) people(folk.getContext('2d'), t); if (tick % (calm && t > busy ? 2 * slow : slow)) { was = t; const c = calm && t > busy && tick % (2 * slow) !== 1 && deck[ready], im = c && pic(c.v, c.s); if (im) { face(c, 1, im); ready++; } return; }
      const g = cv.g, dt = min(0.07, (t - (drew || t)) / 1000); was = drew = t; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.drawImage(folk, 0, 0); g.restore(); g.save();
      // 每個人面前的手牌
      for (const q of L) { if (q.me || !q.n) continue; const n = min(5, q.n), hw = cw * 0.2, v = [G.px - q.x, G.py - q.ey], l = hypot(...v) || 1, X = q.x + (v[0] / l) * q.z * 0.62, Y = q.ey + (q.dir === 'd' ? cw * 0.2 + h * 0.035 : (v[1] / l) * q.z * 0.62 + q.z * 0.12); for (let i = 0; i < n; i++) card(g, X + (i - (n - 1) / 2) * hw * 0.42, Y, hw, (i - (n - 1) / 2) * 0.12, 1); }
      // 牌堆
      const moving = got && !got.keep && t > got.t, { px, py } = G; if ((top.length || count > 1) && !moving) {
        const lay = min(9, ceil(count / 2)); shadow(g, px + 2, py + cw * 0.72, cw * 0.62, cw * 0.16); if (lay) { const W = cw + 20, H = cw * 1.42 + 36; g.drawImage(baked('stk' + lay, W, H, (q) => { for (let i = lay; i > 0; i--) card(q, W / 2 + sin(i * 7) * 1.6, cw * 0.71 + 10 + i * 1.5, cw, sin(i * 5) * 0.03, 1); }), px - W / 2, py - cw * 0.71 - 10, W, H); }
        top.forEach((c, i) => { const k = cl((t - c.t) / 110); card(g, px, py - i * 0.6, cw * (i === top.length - 1 ? 1 + 0.1 * (1 - out((t - c.t) / 220)) : 1), c.r, i === top.length - 1 ? 0.35 + 0.65 * k : 1, c); });
      }
      if (fly) { const q = seat(fly.p), k = out((t - fly.t) / fly.ms), sx = q ? q.sx : px, sy = q ? q.sy : -30, X = lerp(sx, px, k), Y = lerp(sy, py, k) - sin(k * PI) * h * 0.08; card(g, X, Y, cw * lerp(q?.me ? 1 : 0.4, 1, k), (1 - k) * 1.1 + fly.r * 0.017, 1); fly.done = t; fly.q = q; }
      // 收走的牌
      if (got && t > got.t) { const k = (t - got.t) / 420; if (k >= 1.1) got = null; else { let j = 0; for (const [p, n] of got.take) { const q = seat(p); if (!q) continue; const m = min(9, max(2, n)); for (let i = 0; i < m; i++, j++) { const u = out(cl(k * 1.35 - i * 0.04)); card(g, lerp(px, q.sx, u) + sin(i * 9) * 7 * u, lerp(py + i, q.me ? h + cw * 0.3 : q.ey + q.z * 0.3, u) - sin(u * PI) * h * 0.1, cw * lerp(1, q.me ? 1 : 0.32, u), u * (i - m / 2) * 0.5, 1); } } if (!got.take.length && !got.keep) for (let i = 0; i < 6; i++) { const u = out(k); g.globalAlpha = 1 - u; card(g, px + (i - 2.5) * 30 * u, py - u * h * 0.2, cw, (i - 2.5) * 0.3 * u, 1); g.globalAlpha = 1; } } }
      // 撲上來拍的人，後到的疊在上面
      for (const q of hands) { const o = seat(q.p); if (!o || t < q.t) continue; if (q.hit && t > q.t + 100) { q.hit = 0; hit(q.x, q.y, q.big); } const e = min(q.end || 1e12, q.t + q.up), k = t > e ? 1 - out((t - e) / 230) : out((t - q.t) / 130); pounce(g, q.P, o.x, o.y, q.x, q.y + cw * 0.3, o.z, cw * 0.72, k, t > e || t < q.t + 100 ? -1 : t - q.t - 100, t + o.x * 9); }
      fx.draw(g, dt); g.restore();
    },
    stop() { cv.stop?.(); box.remove(); },
  };
  return S;
}
