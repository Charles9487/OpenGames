// 史萊姆拉大網的場景：水底、水紋、兩岸、竹筏、天氣。全部先畫成點陣存起來，每一格只貼圖，舊手機也不會多花力氣。
import { img, lite } from '../live.js';
import { ART, KINGART, PROP, SCENE, RAFT, TUB, BITS } from './fish-art.js';

const { sin, cos, abs, max, min, round, ceil, PI } = Math, TW = 14, H = 9, UP = 2.4, LOW = 1.5, INK = '#2c2145';
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), rgba = (s, a) => `rgba(${hex(s)},${a})`, mix = (a, b, k) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const rnd = (n) => { let s = n * 7919 + 17; return (a = 1, b = 0) => { s = (s * 48271) % 2147483647; return b + (s / 2147483647) * (a - b); }; };
/** 每一段河底和岸上的細節 */
const LOOK = {
  creek: { bed: 'stone', land: 'grass', far: '#a5dc84' }, market: { bed: 'glow', land: 'pave', far: '#6a53a0' }, rapids: { bed: 'stone', land: 'rock', far: '#dcb487' }, fog: { bed: 'dark', land: 'rock', far: '#7c919b' },
  mangrove: { bed: 'weed', land: 'grass', far: '#86b873' }, storm: { bed: 'dark', land: 'pave', far: '#9aabbd' }, sea: { bed: 'weed', land: 'sky', far: '#5f8be0' }, king: { bed: 'dark', land: 'night', far: '#3a4aa0' },
};

export class Scene {
  constructor(cv) { this.cv = cv; this.S = 0; this.ox = this.oy = 0; this.m = new Map(); this.n = 0; }
  size(S, ox, oy) { this.S = S; this.ox = ox; this.oy = oy; this.z = S * (this.cv.d || 1); this.n = 0; }
  /** 這一段的底圖都畫好了嗎。一格只畫一張大的，換段才不會頓一下 */
  ready(leg) { return [this.bed(leg), lite() || this.ripple(leg, 0), this.ripple(leg, 1), this.foam(leg), this.foam(leg, 1), this.bank(leg), this.near(leg)].every(Boolean); }
  /** 用不到的段把底圖丟掉，省記憶體 */
  only(legs) { for (const k of this.m.keys()) { const l = k.split(':')[1]; if (l && !legs.includes(l)) this.m.delete(k); } }
  /** 存好的點陣。大小差太多才重畫；圖還沒載入就先回傳舊的 */
  keep(key, w, hh, f, big = 0) {
    const q = this.m.get(key); if (q && abs(q.z - this.z) < this.z * (big ? 0.012 : 0.18)) return q; if (big && this.n++) return q || null; const c = document.createElement('canvas'); c.width = ceil(w * this.z); c.height = ceil(hh * this.z); const g = c.getContext('2d', { alpha: big !== 2 }); g.scale(c.width / w, c.height / hh); if (f(g, w, hh) === false) return q || null; const o = { c, z: this.z, w, h: hh }; this.m.set(key, o); return o;
  }
  /** SVG 圖。wu 是寬度（格）；shade 會在下面加柔和的影子 */
  pic(key, inner, box, wu, shade = 0) {
    const [bx, , bw, bh] = box.split(' ').map(Number), hu = (wu * bh) / bw, p = shade ? 0.12 : 0.02, im = img(inner, box, 200);
    return this.keep(key, wu + p * 2, hu + p * 2, (g) => { if (!im.complete || !im.naturalWidth) return false; if (shade) { const z = this.z; g.shadowColor = `rgba(8,20,60,${shade})`; g.shadowBlur = z * 0.07; g.shadowOffsetY = z * 0.13; } g.drawImage(im, p, p, wu, hu); });
  }
  /** 貼一張圖，x、y 是中心。大小剛好時對齊實際像素，畫起來快很多 */
  put(g, q, x, y, k = 1) { if (!q) return; const d = this.cv.d || 1, e = k === 1 && abs(q.z - this.z) < this.z * 0.012, w = e ? q.c.width / d : q.w * k * this.S, hh = e ? q.c.height / d : q.h * k * this.S; x -= w / 2; y -= hh / 2; if (e) { x = round(x * d) / d; y = round(y * d) / d; } g.drawImage(q.c, x, y, w, hh); }
  /** 魚：尾巴會擺。x、y 是畫布座標，sz 是身長（格），wag 是尾巴偏多少。擺尾的每一格先存好，一條魚只貼一次圖 */
  fish(g, k, x, y, sz, rot = 0, a = 1, wag = 0, wet = 1) {
    const base = SIZE[k], sh = wet && !lite() ? 0.32 : 0, n = max(-3, min(3, round(wag / 0.16))), id = 'f' + k + (sh ? 'w' : ''), q0 = this.pic(id, ART[k], '-3 -4 106 70', base * 1.06, sh); if (!q0) return; const up = abs(n) * 0.16 * q0.w * 0.4, q = n ? this.keep(id + n, q0.w, q0.h + up * 2, (c) => { c.translate(q0.w / 2, q0.h / 2 + up); const S = this.S; this.S = 1; this.bend(c, q0, 1, n * 0.16, 0.6); this.S = S; }) : q0;
    const A = g.globalAlpha; if (a !== 1) g.globalAlpha = A * a; if (rot) { g.save(); g.translate(x, y); g.rotate(rot); this.put(g, q, 0, 0, sz / base); g.restore(); } else this.put(g, q, x, y, sz === base ? 1 : sz / base); if (a !== 1) g.globalAlpha = A;
  }
  bend(g, q, r, wag, j) { const W = q.w * r * this.S, hh = q.h * r * this.S, cw = q.c.width, ch = q.c.height, cut = round(cw * j); if (!wag) return void g.drawImage(q.c, -W / 2, -hh / 2, W, hh); g.drawImage(q.c, 0, 0, cut + 1, ch, -W / 2, -hh / 2, (W * (cut + 1)) / cw, hh); g.translate(-W / 2 + (W * cut) / cw, 0); g.transform(1 - abs(wag) * 0.25, wag, 0, 1, 0, 0); g.drawImage(q.c, cut, 0, cw - cut, ch, 0, -hh / 2, (W * (cw - cut)) / cw, hh); }
  king(g, wag) { const q = this.pic('king', KINGART, '-6 -14 232 118', 7.25); if (!q) return; g.save(); g.translate(this.S * (110 - 95) / 32, this.S * (45 - 50) / 32); this.bend(g, q, 1, wag, 0.74); g.restore(); }

  // ---------- 水 ----------
  bed(leg) {
    const C = SCENE[leg], L = LOOK[leg]; return this.keep('bed:' + leg, TW, H + 0.3, (g, w, hh) => {
      const G = g.createLinearGradient(0, 0, 0, hh), sh = mix(C.w1, '#ffffff', L.bed === 'dark' || L.bed === 'glow' ? 0.06 : 0.24); for (const [p, c] of [[0, mix(sh, C.edge, 0.25)], [0.035, sh], [0.13, C.w1], [0.3, mix(C.w1, C.w2, 0.75)], [0.62, C.w2], [0.86, mix(C.w1, C.w2, 0.6)], [0.965, sh], [1, mix(sh, C.edge, 0.25)]]) G.addColorStop(p, c); g.fillStyle = G; g.fillRect(0, 0, w, hh);
      const r = rnd(leg.length * 31 + leg.charCodeAt(0)), all = (f) => { for (const d of [-w, 0, w]) f(d); }, blob = (x, y, a, b, c, o) => all((d) => { g.save(); g.translate(x + d, y); g.scale(a, b); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, rgba(c, o)); q.addColorStop(1, rgba(c, 0)); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); });
      for (let i = 0; i < 9; i++) blob(r(w), r(8.2, 0.8), r(3.2, 1.4), r(1.1, 0.5), mix(C.w2, '#0a1440', 0.55), 0.34); for (let i = 0; i < 7; i++) blob(r(w), r(8, 1), r(2.4, 1), r(0.8, 0.35), mix(C.w1, '#ffffff', 0.35), 0.3);
      if (L.bed === 'stone') for (let i = 0; i < 95; i++) { const x = r(w), n = r(1), y = n < 0.5 ? r(1.5, 0.15) : r(hh - 0.15, hh - 1.6), a = r(0.26, 0.07), c = [mix(C.w2, '#23405e', 0.5), mix(C.w1, '#ffffff', 0.3), mix(C.w2, '#b9a78a', 0.4)][i % 3]; all((d) => { g.fillStyle = rgba(mix(C.w2, '#0a1440', 0.5), 0.3); g.beginPath(); g.ellipse(x + d + 0.02, y + 0.05, a, a * 0.66, 0, 0, 7); g.fill(); g.fillStyle = rgba(c, 0.55); g.beginPath(); g.ellipse(x + d, y, a, a * 0.62, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(x + d - a * 0.25, y - a * 0.2, a * 0.42, a * 0.2, 0, 0, 7); g.fill(); }); }
      if (L.bed === 'weed') for (let i = 0; i < 26; i++) { const x = r(w), y = i % 2 ? r(2, 0.6) : r(hh - 0.2, hh - 1.6); all((d) => { g.lineCap = 'round'; for (let j = 0; j < 4; j++) { g.strokeStyle = rgba(j % 2 ? mix(C.w2, '#0d3b35', 0.6) : mix(C.w2, '#4dbb7f', 0.35), 0.42); g.lineWidth = 0.09; g.beginPath(); g.moveTo(x + d + j * 0.11, y); g.quadraticCurveTo(x + d + j * 0.11 - 0.24, y - 0.22, x + d + j * 0.12 - 0.42 - j * 0.05, y - 0.16 - j * 0.07); g.stroke(); } }); }
      if (L.bed === 'glow') for (let i = 0; i < 16; i++) { const x = r(w), c = ['#ffb04a', '#ff6f7a', '#ffe27a', '#4de0d2'][i % 4]; blob(x, r(1.6, 0.3), r(0.34, 0.16), r(1.7, 0.8), c, 0.5); }
      if (lite()) this.waves(g, w, H, leg, 0); // 畫不動的手機少疊一層
    }, 2);
  }
  ripple(leg, n) { return this.keep('rip' + n + ':' + leg, TW, H, (g, w, hh) => this.waves(g, w, hh, leg, n), 1); }
  waves(g, w, hh, leg, n) { // 水紋：兩端尖的月牙，亮面加一道暗邊
    const C = SCENE[leg], fast = leg === 'rapids', r = rnd(n * 57 + leg.length); for (let i = 0; i < (n ? 26 : 46); i++) { const x = r(w), y = r(hh - 0.25, 0.2), l = r(n ? 2.1 : 1.1, n ? 0.9 : 0.35) * (fast ? 1.8 : 1), b = r(0.15, 0.05) * (n ? 1.5 : 1), t = r(0.075, 0.03), o = r(n ? 0.3 : 0.5, 0.14) * (leg === 'fog' ? 0.6 : 1); for (const d of [-w, 0, w]) { const cres = (dy, c, a, th) => { g.fillStyle = rgba(c, a); g.beginPath(); g.moveTo(x + d, y + dy); g.quadraticCurveTo(x + d + l / 2, y + dy - b * 2, x + d + l, y + dy); g.quadraticCurveTo(x + d + l / 2, y + dy - b * 2 + th * 2.6, x + d, y + dy); g.fill(); }; cres(0.07, mix(C.w2, '#0a1440', 0.6), o * 0.55, t); cres(0, C.foam, o, t); } }
  }
  foam(leg, up = 0) { // 岸邊的白浪；up 是下面那一岸，上下顛倒
    const C = SCENE[leg]; return this.keep((up ? 'foamu:' : 'foam:') + leg, TW, 0.72, (g, w, hh) => { if (up) { g.translate(0, hh); g.scale(1, -1); } const line = (a, b, o) => { g.fillStyle = rgba(C.foam, o); g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= w + 0.01; x += 0.1) { const q = (x / w) * 2 * PI; g.lineTo(x, a + b * (0.5 * sin(q * 9) + 0.35 * sin(q * 14 + 1) + 0.3 * sin(q * 5 + 2))); } g.lineTo(w, 0); g.fill(); }; line(0.44, 0.12, 0.16); line(0.26, 0.09, 0.32); line(0.12, 0.05, 0.6); }, 1);
  }
  /** 漁網的網格：一小塊菱形花紋，用填滿的方式畫，比一條一條描線快很多 */
  mesh(g, x, y) { const d = this.cv.d || 1, q = this.keep('mesh', 0.62, 0.62, (c, w) => { c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(0, 0, w, w); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = max(1.2 / this.S, 0.045); c.beginPath(); for (const o of [-w, 0, w]) { c.moveTo(o - w, -w); c.lineTo(o + w * 2, w * 2); c.moveTo(o + w * 2, -w); c.lineTo(o - w, w * 2); } c.stroke(); }); q.p ??= g.createPattern(q.c, 'repeat'); q.p.setTransform(new DOMMatrix([1 / d, 0, 0, 1 / d, round(x * d) / d, round(y * d) / d])); return q.p; }
  /** 會弄破網子的東西外面那圈紅虛線 */
  warn(g, k, x, y) { const a = SIZE[k] * 0.6, b = SIZE[k] * (k === 'lg' ? 0.34 : 0.5); this.put(g, this.keep('warn' + k, a * 2 + 0.1, b * 2 + 0.1, (c, w, hh) => { c.strokeStyle = 'rgba(255,60,80,.8)'; c.lineWidth = 0.075; c.setLineDash([0.22, 0.16]); c.beginPath(); c.ellipse(w / 2, hh / 2, a, b, 0, 0, 7); c.stroke(); }), x, y); }
  /** 風浪河口的四道大浪 */
  surge(g, w, t) { const S = this.S, L = ceil(w / S) + 6; for (let i = 0; i < 4; i++) this.put(g, this.keep('surge' + (i % 2), 2, H, (c, W, hh) => { c.lineCap = 'round'; for (const [dx, a, lw, col] of [[0.16, 0.22, 0.3, '#0d2f55'], [0, 0.5, 0.15, '#ffffff']]) { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let y = 0; y <= hh; y += 0.3) c.lineTo(W / 2 + dx + sin(y * 1.1 + (i % 2) * 2.4) * 0.5, y); c.stroke(); } }), (L - ((t * 2.2 + (i * L) / 4) % L) - 4 + sin(t * 2 + i) * 0.15) * S, this.oy + (H / 2) * S); }

  // ---------- 兩岸 ----------
  bank(leg) {
    const C = SCENE[leg], L = LOOK[leg], P = [...C.prop, ...C.prop], gap = 3.1, w0 = gap * P.length, open = L.land === 'sky' || L.land === 'night', ims = P.map((k) => img(PROP[k], '-4 -4 108 108', 200));
    return this.keep('bank:' + leg, w0, UP, (g, w, hh) => {
      if (ims.some((i) => !i.complete || !i.naturalWidth)) return false; const r = rnd(leg.length * 13 + leg.charCodeAt(1)), all = (f) => { for (const d of [-w, 0, w]) f(d); }, G = g.createLinearGradient(0, 0, 0, hh);
      if (open) { const sky = L.land === 'sky' ? ['#8fc4ff', '#5a92e6', '#2d5fc4'] : ['#0d1238', '#1c2766', '#33459c']; G.addColorStop(0, sky[0]); G.addColorStop(0.55, sky[1]); G.addColorStop(1, sky[2]); } else { G.addColorStop(0, mix(C.bank, L.far, 0.7)); G.addColorStop(0.5, C.bank); G.addColorStop(1, mix(C.bank, C.edge, 0.55)); } g.fillStyle = G; g.fillRect(0, 0, w, hh);
      if (L.land === 'night') { for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(255,250,220,${r(0.95, 0.3)})`; g.beginPath(); g.arc(r(w), r(1.3), r(0.035, 0.012), 0, 7); g.fill(); } all((d) => { g.fillStyle = 'rgba(255,240,190,.16)'; g.beginPath(); g.arc(d + 7.6, 0.85, 0.75, 0, 7); g.fill(); g.fillStyle = '#fff2c4'; g.beginPath(); g.arc(d + 7.6, 0.85, 0.44, 0, 7); g.fill(); g.fillStyle = 'rgba(214,190,120,.5)'; g.beginPath(); g.arc(d + 7.5, 0.76, 0.1, 0, 7); g.arc(d + 7.74, 0.98, 0.07, 0, 7); g.fill(); }); }
      if (L.land === 'sky') for (let i = 0; i < 7; i++) { const x = r(w), y = r(0.75, 0.2); all((d) => { g.fillStyle = 'rgba(255,255,255,.75)'; for (const [a, b, s] of [[0, 0, 0.24], [0.27, 0.05, 0.19], [-0.27, 0.06, 0.17], [0.1, -0.12, 0.18]]) { g.beginPath(); g.arc(x + d + a, y + b, s, 0, 7); g.fill(); } }); }
      if (!open) for (let i = 0; i < 15; i++) { const x = r(w), a = r(1.5, 0.7), b = r(0.62, 0.3); all((d) => { g.fillStyle = rgba(L.far, 0.75); g.beginPath(); g.ellipse(x + d, 0.46, a, b, 0, PI, 0); g.fill(); }); } // 遠方的樹影、山影
      const dark = mix(C.bank, '#10203a', 0.32), lite = mix(C.bank, '#ffffff', 0.32);
      if (L.land === 'grass') for (let i = 0; i < 95; i++) { const x = r(w), y = r(hh - 0.25, 0.75), s = r(0.17, 0.08); all((d) => { g.lineCap = 'round'; g.lineWidth = 0.035; g.strokeStyle = i % 3 ? dark : lite; g.beginPath(); g.moveTo(x + d - s * 0.6, y - s); g.lineTo(x + d, y); g.lineTo(x + d + s * 0.1, y - s * 1.3); g.moveTo(x + d, y); g.lineTo(x + d + s * 0.7, y - s * 0.8); g.stroke(); if (i % 9 === 0) { g.fillStyle = ['#fff', '#ffe27a', '#ffb9c9'][i % 3]; g.beginPath(); g.arc(x + d + 0.12, y - 0.06, 0.05, 0, 7); g.fill(); } }); }
      if (L.land === 'rock') for (let i = 0; i < 55; i++) { const x = r(w), y = r(hh - 0.3, 0.7), s = r(0.24, 0.06); all((d) => { g.fillStyle = rgba(dark, 0.55); g.beginPath(); g.ellipse(x + d, y + s * 0.2, s, s * 0.55, 0, 0, 7); g.fill(); g.fillStyle = rgba(lite, 0.75); g.beginPath(); g.ellipse(x + d - s * 0.08, y, s * 0.86, s * 0.45, 0, 0, 7); g.fill(); }); }
      if (L.land === 'pave') { g.lineWidth = 0.03; g.strokeStyle = rgba(dark, 0.6); for (let y = 1.1, j = 0; y < hh; y += 0.3, j++) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); for (let x = (j % 2) * 0.31; x < w; x += 0.62) { g.moveTo(x, y); g.lineTo(x - 0.05, y + 0.3); } g.stroke(); } }
      if (leg === 'market') { g.lineWidth = 0.04; g.strokeStyle = INK; g.beginPath(); for (let i = 0; i <= P.length * 2; i++) { const x = (i * w) / (P.length * 2); i ? g.quadraticCurveTo(x - w / P.length / 4, 0.95, x, 0.55) : g.moveTo(x, 0.55); } g.stroke(); for (let i = 0; i < P.length * 6; i++) { const f = (i % 3 + 0.5) / 3, x = ((i + 0.5) * w) / (P.length * 6), y = 0.55 + 0.8 * f * (1 - f) + 0.12, c = ['#ff5a4d', '#ffd23f', '#ff9d3c'][i % 3]; g.fillStyle = rgba(c, 0.3); g.beginPath(); g.arc(x, y, 0.24, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 0.1, 0.12, 0, 0, 7); g.fill(); g.fillStyle = '#fff3c0'; g.beginPath(); g.ellipse(x, y, 0.045, 0.07, 0, 0, 7); g.fill(); } }
      // 前排的東西，加上腳下的影子
      P.forEach((k, i) => { const x = i * gap + 0.35 + ((i * 5) % 3) * 0.28, s = 2.05 * (0.9 + ((i * 3) % 4) * 0.055); all((d) => { g.fillStyle = open ? 'rgba(255,255,255,.18)' : 'rgba(10,20,40,.26)'; g.beginPath(); g.ellipse(x + d + s / 2, hh - 0.12, s * 0.42, 0.11, 0, 0, 7); g.fill(); g.drawImage(ims[i], x + d, hh - 0.04 - s, s, s); }); });
      if (!open) { const E = g.createLinearGradient(0, hh - 0.24, 0, hh); E.addColorStop(0, rgba(C.edge, 0)); E.addColorStop(0.45, C.edge); E.addColorStop(1, mix(C.edge, '#10203a', 0.45)); g.fillStyle = E; g.fillRect(0, hh - 0.24, w, 0.24); for (let i = 0; i < 40; i++) { const x = r(w), s = r(0.17, 0.08); all((d) => { g.fillStyle = L.land === 'grass' ? (i % 2 ? mix(C.bank, '#ffffff', 0.12) : dark) : i % 2 ? lite : mix(C.edge, '#10203a', 0.2); g.beginPath(); if (L.land === 'grass') { g.moveTo(x + d - s, hh - 0.17); g.quadraticCurveTo(x + d - s * 0.5, hh - 0.02, x + d - s * 0.3, hh); g.quadraticCurveTo(x + d, hh - 0.06, x + d + s * 0.4, hh - 0.01); g.lineTo(x + d + s, hh - 0.17); } else g.ellipse(x + d, hh - 0.07, s, s * 0.5, 0, 0, 7); g.fill(); }); } }
    }, 1);
  }
  mirror(leg, q) { return this.keep('mirror:' + leg, q.w, 1.32, (g, w, hh) => { g.save(); g.scale(1, -0.72); g.globalAlpha = leg === 'fog' ? 0.1 : 0.24; g.drawImage(q.c, 0, -UP, w, UP); g.restore(); const G = g.createLinearGradient(0, 0, 0, hh); G.addColorStop(0.55, 'rgba(0,0,0,0)'); G.addColorStop(1, '#000'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = G; g.fillRect(0, 0, w, hh); }, 1); } // 岸邊的倒影，越遠越淡
  near(leg) { // 畫面下緣那一岸
    const C = SCENE[leg], L = LOOK[leg], open = L.land === 'sky' || L.land === 'night'; return this.keep('near:' + leg, TW, LOW, (g, w, hh) => {
      const r = rnd(leg.length * 5 + 3), all = (f) => { for (const d of [-w, 0, w]) f(d); }, G = g.createLinearGradient(0, 0.18, 0, hh), a = open ? mix(C.w2, '#0a1440', 0.2) : C.edge, b = open ? mix(C.w2, '#0a1440', 0.55) : mix(C.bank, '#10203a', 0.12); G.addColorStop(0, a); G.addColorStop(open ? 1 : 0.22, b); g.fillStyle = G; g.beginPath(); g.moveTo(0, hh); for (let x = 0; x <= w + 0.01; x += 0.1) { const q = (x / w) * 2 * PI; g.lineTo(x, 0.24 + (open ? 0.05 : 0.07) * (sin(q * 7) * 0.6 + sin(q * 12 + 1) * 0.4)); } g.lineTo(w, hh); g.fill();
      const dark = mix(C.bank, '#10203a', 0.42), lite = mix(C.bank, '#ffffff', 0.26); if (!open) for (let i = 0; i < 60; i++) { const x = r(w), y = i < 34 ? 0.34 : r(hh, 0.45), s = r(0.3, 0.14); all((d) => { if (L.land === 'grass') { g.lineCap = 'round'; g.lineWidth = 0.055; g.strokeStyle = i % 3 ? lite : dark; g.beginPath(); for (const q of [-0.7, -0.25, 0.2, 0.65]) { g.moveTo(x + d, y); g.quadraticCurveTo(x + d + q * s * 0.4, y - s * 0.7, x + d + q * s, y - s * (1.15 - abs(q) * 0.4)); } g.stroke(); } else { g.fillStyle = rgba(dark, 0.8); g.beginPath(); g.ellipse(x + d, y + 0.05, s, s * 0.52, 0, 0, 7); g.fill(); g.fillStyle = i % 2 ? lite : mix(C.bank, C.edge, 0.3); g.beginPath(); g.ellipse(x + d - 0.02, y, s * 0.9, s * 0.44, 0, 0, 7); g.fill(); } }); }
      if (leg === 'market') for (let i = 0; i < 9; i++) { const x = (i + 0.5) * (w / 9); g.fillStyle = 'rgba(255,190,90,.3)'; g.beginPath(); g.arc(x, 0.72, 0.36, 0, 7); g.fill(); g.fillStyle = ['#ff5a4d', '#ffd23f', '#ff9d3c'][i % 3]; g.beginPath(); g.ellipse(x, 0.72, 0.13, 0.16, 0, 0, 7); g.fill(); g.fillStyle = '#fff3c0'; g.beginPath(); g.ellipse(x, 0.72, 0.06, 0.09, 0, 0, 7); g.fill(); }
    }, 1);
  }

  // ---------- 每一格 ----------
  /** 橫向接著貼，off 是捲了多遠（格）。對齊實際像素，手機才不用重新取樣 */
  roll(g, q, off, y, w, hh = 0) { const d = this.cv.d || 1, k = abs(q.z - this.z) < this.z * 0.012 ? 1 / d : this.S / q.z, W = q.c.width * k, snap = (v) => round(v * d) / d; let x = snap(-(((off * this.S) % W) + W) % W); for (; x < w; x += W) g.drawImage(q.c, x, snap(y), W, hh ? hh * this.S : q.c.height * k); }
  back(g, w, hh, t, leg, a = 1) {
    const S = this.S, y0 = this.oy, C = SCENE[leg], V = VEL[leg]; g.globalAlpha = a; const top = LOOK[leg], q = this.bank(leg), bed = this.bed(leg), n = this.near(leg); g.fillStyle = top.land === 'sky' ? '#8fc4ff' : top.land === 'night' ? '#0d1238' : mix(C.bank, top.far, 0.7); g.fillRect(0, 0, w, y0); if (q) this.roll(g, q, t * 0.75, y0 - UP * S, w);
    if (bed) this.roll(g, bed, t * V * 0.55, y0 - 0.05 * S, w); else { g.fillStyle = C.w1; g.fillRect(0, y0, w, H * S); }
    if (q && !lite()) { const m = this.mirror(leg, q); if (m) this.roll(g, m, t * 0.75 + sin(t * 1.3) * 0.05, y0 + 0.02 * S, w); }
    g.globalAlpha = a; for (const n2 of lite() ? [1] : [0, 1]) { const q2 = this.ripple(leg, n2); if (q2) this.roll(g, q2, t * V * (n2 ? 1 : 0.8) + n2 * 5, y0 + sin(t * (0.9 - n2 * 0.2) + n2 * 2) * 0.05 * S, w); }
    const f = this.foam(leg), f2 = this.foam(leg, 1); if (f) this.roll(g, f, t * 0.75, y0 - (0.1 - 0.05 * sin(t * 1.7)) * S, w); if (f2) this.roll(g, f2, t * 0.9 + 4, y0 + (H - 0.6 + 0.05 * sin(t * 1.5 + 1)) * S, w); if (n) this.roll(g, n, t * 0.9, y0 + (H - 0.12) * S, w); const e = y0 + (H - 0.12 + LOW) * S; if (e < hh) { g.fillStyle = top.land === 'sky' || top.land === 'night' ? mix(C.w2, '#0a1440', 0.55) : mix(C.bank, '#10203a', 0.12); g.fillRect(0, e - 1, w, hh - e + 1); } g.globalAlpha = 1;
  }
  /** 漂在水面上的小東西和反光，畫在魚的下面 */
  drift(g, w, t, leg) {
    const S = this.S, V = VEL[leg], L = w / S + 4, go = (i, v) => L - 2 - ((t * v + i * 5.37) % L), star = this.pic('star', BITS.star, '0 0 100 100', 0.5), n = leg === 'fog' ? 0 : leg === 'king' || leg === 'sea' ? 13 : 7;
    for (let i = 0; i < n; i++) { const p = (t * 0.9 + i * 0.37) % 1, x = (go(i * 1.7, V * 0.4) * S), y = this.oy + (0.6 + ((i * 2.9) % 7.8)) * S, k = sin(p * PI); g.globalAlpha = k * 0.75; this.put(g, star, x, y, 0.35 + k * 0.6); } g.globalAlpha = 1;
    const kind = { creek: 'leaf', mangrove: 'leaf', market: 'lamp', rapids: 'leaf' }[leg]; if (kind) for (let i = 0; i < 4; i++) { const q = this.pic(kind, BITS[kind], '0 0 100 100', kind === 'lamp' ? 0.72 : 0.5, 0.25), x = go(i * 1.31 + 1, V * 0.62) * S, y = this.oy + (i % 2 ? 8.45 : 0.72) * S + sin(t * 1.4 + i) * 0.08 * S; if (kind === 'lamp') { g.globalAlpha = 0.28; g.fillStyle = '#ffc35a'; g.beginPath(); g.ellipse(x, y, S * 0.62, S * 0.4, 0, 0, 7); g.fill(); g.globalAlpha = 1; } g.save(); g.translate(x, y); g.rotate(kind === 'lamp' ? sin(t * 2 + i) * 0.08 : t * 0.5 + i * 2); this.put(g, q, 0, 0); g.restore(); }
    if (leg === 'king') { g.fillStyle = '#fff2c4'; for (let i = 0; i < 9; i++) { const y = this.oy + (0.35 + i * 0.95) * S, a = 0.5 + 0.5 * sin(t * 3 + i * 1.9); g.globalAlpha = 0.07 + a * 0.13; g.beginPath(); g.ellipse(w * 0.83 + sin(t * 1.1 + i) * S * 0.2, y, S * (0.5 + i * 0.09) * (0.6 + a * 0.5), S * 0.07, 0, 0, 7); g.fill(); } g.globalAlpha = 1; }
  }
  /** 雨和遠方的閃光，畫在最上面 */
  air(g, w, hh, t, leg) {
    if (leg !== 'storm') return; const S = this.S; g.strokeStyle = 'rgba(225,240,255,.42)'; g.lineWidth = max(1, S * 0.045); g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 38; i++) { const v = 1.5 + (i % 4) * 0.35, y = (((t * v + i * 0.137) % 1) * 1.2 - 0.1) * hh, x = (((i * 0.618) % 1) * 1.25 - ((y / hh) * 0.16)) * w; g.moveTo(x, y); g.lineTo(x - S * 0.17, y + S * 0.62); } g.stroke(); const f = t % 11; if (f < 0.45) { g.globalAlpha = 0.16 * (1 - f / 0.45); g.fillStyle = '#eaf4ff'; g.fillRect(0, 0, w, hh); g.globalAlpha = 1; }
  }
  raft(g, x, y, t) { const S = this.S, q = this.pic('raft', RAFT, '0 0 1200 116', 12, 0.4), b = sin(t / 0.7 + y) * 0.04; if (!q) return; g.globalAlpha = 0.5; g.strokeStyle = '#fff'; g.lineWidth = S * 0.06; g.lineCap = 'round'; for (const [dx, dy, l] of [[11.95, 0.2, 0.5], [12.05, 0.62, 0.32], [-0.1, 0.5, -0.8]]) { const s = l * (1 + 0.25 * sin(t * 4 + dx)); g.beginPath(); g.moveTo(x + dx * S, y + dy * S); g.quadraticCurveTo(x + (dx + s * 0.5) * S, y + (dy - 0.14) * S, x + (dx + s) * S, y + dy * S); g.stroke(); } g.globalAlpha = 1; this.put(g, q, x + 6 * S - 0.3 * S, y + (0.42 + b) * S); }
  tub(g, part, x, y) { this.put(g, this.pic('tub' + part, TUB[part], '0 0 300 220', 3, part === 'back' ? 0.35 : 0), x, y + 0.35 * this.S); }
}
export const VEL = { creek: 1.5, market: 1.6, rapids: 3.4, fog: 1.2, mangrove: 1.5, storm: 2.2, sea: 2, king: 1.3 };
export const SIZE = { sp: 1.15, mk: 1.5, gl: 1.3, sq: 1.45, tn: 2.6, gd: 1.45, ch: 1.4, pf: 1.5, lg: 2.3, jl: 1.5 };
