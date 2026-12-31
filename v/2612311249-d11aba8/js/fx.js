// 共用的畫面基準：光從左上來、深紫描邊、右下陰影，還有水花、煙、火花、慢動作和鏡頭。規則寫在 README「畫面基準」。
// 特效先存成小張點陣再畫，每格只有 drawImage；畫不動的手機（lite()）粒子自動減半、不畫整面光影。
import { dpr, lite } from './live.js';

const { sin, cos, abs, max, min, PI, random, round, atan2, hypot } = Math, calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export const INK = '#1c1430', SUN = '#fff4d6';
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const mix = (a, b, k) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
export const alpha = (hex, a) => `rgba(${rgb(hex)},${a})`;
/** 一個顏色配出整組材質色：ll 反光、l 受光面、b 主色、d 背光面、dd 側面、k 描邊。亮面偏暖、暗面偏紫 */
const tones = new Map();
export const tone = (hex) => { let t = tones.get(hex); if (!t) tones.set(hex, (t = { b: hex, l: mix(hex, SUN, 0.28), ll: mix(hex, '#ffffff', 0.66), d: mix(hex, INK, 0.2), dd: mix(hex, INK, 0.42), k: mix(hex, INK, 0.72) })); return t; };

/* ---------- 點陣快取 ---------- */
const cache = new Map();
/** 把畫起來比較慢的東西存成點陣。w、h 是 CSS 像素；make(g, w, h) 只在第一次或解析度改變時跑 */
export function baked(key, w, h, make) {
  const d = dpr(), k = `${key}|${round(w)}|${round(h)}|${d}`; let c = cache.get(k); if (c) return c; if (cache.size > 260) cache.clear();
  c = document.createElement('canvas'); c.width = max(1, Math.ceil(w * d)); c.height = max(1, Math.ceil(h * d)); const g = c.getContext('2d'); g.scale(d, d); make(g, w, h); cache.set(k, c); return c;
}
const unit = (key, make) => { let c = cache.get('u' + key); if (!c) { c = document.createElement('canvas'); c.width = c.height = 64; make(c.getContext('2d')); cache.set('u' + key, c); } return c; };
const radial = (g, x, y, r, stops, x0 = x, y0 = y) => { const q = g.createRadialGradient(x0, y0, 0, x, y, r); stops.forEach(([o, c]) => q.addColorStop(o, c)); g.fillStyle = q; };

/* ---------- 影子、方塊、材質、光影 ---------- */
/** 地上的影子：邊緣柔和、往右下偏一點。(x, y) 是物體踩地的點，rx 是半寬；離地越高 up 給越大（0→1），影子變淡變小 */
export function shadow(g, x, y, rx, ry = rx * 0.3, up = 0) {
  const c = unit('shadow', (q) => { radial(q, 32, 32, 32, [[0, alpha(INK, 0.55)], [0.55, alpha(INK, 0.42)], [1, alpha(INK, 0)]]); q.fillRect(0, 0, 64, 64); }), s = 1.25 * (1 - up * 0.45), a = g.globalAlpha;
  g.globalAlpha = a * (1 - up * 0.55); g.drawImage(c, x + rx * 0.12 - rx * s, y + ry * 0.1 - ry * s, rx * 2 * s, ry * 2 * s); g.globalAlpha = a;
}
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
/** 有厚度的方塊：臺子、磚塊、木箱、按鈕。lift 是正面看得到的厚度；mat 是材質名稱 */
export function slab(g, x, y, w, h, color, { r = min(w, h) * 0.16, lift = h * 0.16, line = max(1.5, min(w, h) * 0.045), mat = '' } = {}) {
  const c = baked(`slab${color}${r | 0}${lift | 0}${line.toFixed(1)}${mat}`, w + 4, h + 4, (q) => {
    const t = tone(color), a = 2 + line / 2, W = w - line, H = h - line; rr(q, a, a, W, H, r); q.fillStyle = t.dd; q.fill(); q.save(); q.clip();
    const top = H - lift, f = q.createLinearGradient(a, a, a + W * 0.5, a + top); f.addColorStop(0, t.l); f.addColorStop(0.5, t.b); f.addColorStop(1, mix(t.b, t.d, 0.6)); rr(q, a, a, W, top, r); q.fillStyle = f; q.fill();
    if (mat) { q.save(); q.clip(); texture(q, mat, a, a, W, top, color); q.restore(); }
    rr(q, a + line * 0.5, a + line * 0.5, W - line, top - line, max(0, r - line * 0.5)); q.strokeStyle = alpha(t.ll, 0.5); q.lineWidth = max(1, line * 0.55); q.stroke(); q.restore();
    rr(q, a, a, W, H, r); q.strokeStyle = t.k; q.lineWidth = line; q.stroke();
  }); g.drawImage(c, x - 2, y - 2, w + 4, h + 4);
}
const seed = (i) => { const v = sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
/** 材質紋路，疊在底色上。要包在 baked 裡用，不要每格重畫。mat：wood metal stone cloth grass sand water */
export function texture(g, mat, x, y, w, h, color = '#808080') {
  const t = tone(color), n = Math.ceil((w * h) / 260), L = alpha(t.ll, 0.35), D = alpha(t.dd, 0.35); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.lineCap = 'round';
  const each = (m, f) => { for (let i = 0; i < min(m, 900); i++) f(seed(i) * w, seed(i + 0.37) * h, seed(i + 0.71), i); }, ln = (c, lw, ...p) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(p[0], p[1]); p.length === 4 ? g.lineTo(p[2], p[3]) : g.quadraticCurveTo(...p.slice(2)); g.stroke(); };
  if (mat === 'wood') { for (let i = 0, Y = 3; Y < h; Y += 5 + seed(i++) * 5) ln(i % 3 ? D : L, 1, 0, Y, w / 2, Y + (seed(i) - 0.5) * 6, w, Y + (seed(i + 9) - 0.5) * 3); }
  else if (mat === 'metal') { const f = g.createLinearGradient(0, 0, w, h * 0.6); [[0, 0], [0.28, 0.42], [0.36, 0.05], [0.7, 0], [0.78, 0.22], [0.84, 0]].forEach(([o, a]) => f.addColorStop(o, `rgba(255,255,255,${a})`)); g.fillStyle = f; g.fillRect(0, 0, w, h); }
  else if (mat === 'grass') each(n, (X, Y, k) => ln(k > 0.5 ? L : D, 1.2, X, Y, X + (k - 0.5) * 3, Y - 3, X + (k - 0.5) * 6, Y - 4 - k * 3));
  else if (mat === 'cloth') { for (let X = -h; X < w; X += 7) ln(alpha(t.ll, 0.13), 2.4, X, h, X + h, 0); }
  else if (mat === 'water') each(n / 3, (X, Y, k) => ln(alpha('#ffffff', 0.12 + k * 0.16), 1.6, X, Y, X + 6 + k * 6, Y - 3, X + 13 + k * 12, Y));
  else each(n, (X, Y, k) => { g.fillStyle = k > 0.5 ? L : D; g.beginPath(); g.ellipse(X, Y, mat === 'stone' ? 1 + k * 2.4 : 0.8, mat === 'stone' ? 0.8 + k * 1.4 : 0.8, k * 3, 0, 7); g.fill(); });
  g.restore();
}
/** 整面光影：左上一片暖光、四角壓暗，最後疊上去。整個畫面一格只用一次；c 是場景的光色 */
export function mood(g, w, h, { c = SUN, a = 0.16, dark = 0.34 } = {}) {
  if (lite()) return; const k = baked(`mood${c}${a}${dark}`, w / 4, h / 4, (q, W, H) => { radial(q, W * 0.2, 0, W * 0.75, [[0, alpha(c, a)], [1, alpha(c, 0)]]); q.fillRect(0, 0, W, H); radial(q, W / 2, H * 0.46, hypot(W, H) * 0.56, [[0, alpha(INK, 0)], [0.62, alpha(INK, 0)], [1, alpha(INK, dark)]]); q.fillRect(0, 0, W, H); }); g.drawImage(k, 0, 0, w, h);
}
/** 發光：燈泡、火、螢幕。疊在物體上面，用加亮的方式 */
export function glow(g, x, y, r, color = '#ffd27a', a = 0.6) { const c = unit('glow' + color, (q) => { radial(q, 32, 32, 32, [[0, color], [0.18, alpha(color, 0.8)], [0.5, alpha(color, 0.25)], [1, alpha(color, 0)]]); q.fillRect(0, 0, 64, 64); }), o = g.globalCompositeOperation, A = g.globalAlpha; g.globalCompositeOperation = 'lighter'; g.globalAlpha = A * a; g.drawImage(c, x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = o; g.globalAlpha = A; }

/* ---------- 粒子 ---------- */
const ART = {
  puff: (c) => (q) => { const t = tone(c); radial(q, 32, 32, 30, [[0, t.ll], [0.45, c], [0.85, t.d], [1, alpha(t.d, 0)]], 22, 20); q.beginPath(); q.arc(32, 32, 30, 0, 7); q.fill(); },
  drop: (c) => (q) => { const t = tone(c); q.beginPath(); q.moveTo(4, 32); q.quadraticCurveTo(28, 14, 44, 16); q.arc(44, 32, 16, -PI / 2, PI / 2); q.quadraticCurveTo(28, 50, 4, 32); q.fillStyle = c; q.fill(); q.strokeStyle = alpha(t.dd, 0.8); q.lineWidth = 3; q.stroke(); q.fillStyle = '#ffffffe0'; q.beginPath(); q.ellipse(43, 25, 7, 4, -0.3, 0, 7); q.fill(); },
  spark: (c) => (q) => { const f = q.createLinearGradient(2, 0, 62, 0); f.addColorStop(0, alpha(c, 0)); f.addColorStop(0.7, c); f.addColorStop(1, '#ffffff'); q.fillStyle = f; q.beginPath(); q.moveTo(2, 32); q.lineTo(52, 25); q.arc(54, 32, 7, -PI / 2, PI / 2); q.closePath(); q.fill(); },
  flame: () => (q) => { for (const [c, s] of [['#ff4a1f', 1], ['#ff9d2e', 0.72], ['#ffe27a', 0.42]]) { q.save(); q.translate(32, 60); q.scale(s, s); q.fillStyle = c; q.beginPath(); q.moveTo(0, 0); q.bezierCurveTo(-30, -4, -22, -30, -4, -56); q.bezierCurveTo(-2, -40, 26, -28, 20, -10); q.quadraticCurveTo(15, 0, 0, 0); q.fill(); q.restore(); } },
  star: (c) => (q) => { q.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + (i * PI) / 5, r = i % 2 ? 12 : 27; q.lineTo(32 + cos(a) * r, 32 + sin(a) * r); } q.closePath(); q.lineJoin = 'round'; q.strokeStyle = tone(c).k; q.lineWidth = 6; q.stroke(); q.fillStyle = c; q.fill(); q.fillStyle = tone(c).ll; q.beginPath(); q.arc(26, 26, 5, 0, 7); q.fill(); },
  bit: (c) => (q) => { const t = tone(c); q.beginPath(); q.moveTo(12, 20); q.lineTo(44, 10); q.lineTo(54, 42); q.lineTo(24, 54); q.closePath(); q.fillStyle = c; q.fill(); q.fillStyle = t.d; q.beginPath(); q.moveTo(54, 42); q.lineTo(24, 54); q.lineTo(18, 37); q.closePath(); q.fill(); q.beginPath(); q.moveTo(12, 20); q.lineTo(44, 10); q.lineTo(54, 42); q.lineTo(24, 54); q.closePath(); q.strokeStyle = t.k; q.lineWidth = 5; q.lineJoin = 'round'; q.stroke(); },
};
/** 畫一顆特效圖：puff drop spark flame star bit。給自己算位置的動作用（body.js） */
export function mote(g, art, c, x, y, z, a = 1, rot = 0) { if (z <= 0 || a <= 0) return; const i = unit(art + c, ART[art](c)), A = g.globalAlpha; g.globalAlpha = A * a; if (rot) { g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(i, -z / 2, -z / 2, z, z); g.restore(); } else g.drawImage(i, x - z / 2, y - z / 2, z, z); g.globalAlpha = A; }
const pick = (c) => (Array.isArray(c) ? c[(random() * c.length) | 0] : c);
/**
 * 一個畫面一份：const fx = effects()。每格呼叫 fx.draw(g, dt 秒)。座標和 s 都是目前 g 的單位；s 是特效大小，通常給角色身高的一半。
 * fx.splash 水花、fx.drip 小水滴、fx.smoke 煙、fx.steam 蒸氣、fx.dust 揚塵、fx.spark 火花、fx.fire 火苗、fx.star 星星、fx.bits 碎片、fx.ring 衝擊圈
 * 每個都是 (x, y, { s, n 數量, c 顏色或顏色陣列, dir 噴的方向（弧度）, wide 散開的角度 })
 */
export function effects(cap = 150) {
  const q = [], rings = [], put = (o) => { if (q.length >= (lite() ? cap / 2 : cap)) q.shift(); q.push({ t: 0, rot: 0, vr: 0, f: 0, gy: 0, z1: 1, a: 1, ...o }); };
  const many = (n, f) => { for (let i = 0, m = lite() ? Math.ceil(n / 2) : n; i < m; i++) f(i / m, random()); };
  const spray = (art, d) => (x, y, o = {}) => { const { s = 40, n = d.n, c = d.c, dir = -PI / 2, wide = d.wide } = o; many(n, (k, r) => { const a = dir + (random() - 0.5) * wide, v = s * d.v * (0.45 + 0.55 * r); put({ art, c: pick(c), x: x + (random() - 0.5) * s * (d.spread || 0.2), y: y + (random() - 0.5) * s * 0.1, vx: cos(a) * v, vy: sin(a) * v, gy: s * d.gy, f: d.f || 0, l: d.l * (0.65 + 0.35 * random()), z: s * d.z * (0.6 + 0.6 * random()), z1: d.z1, a: d.a ?? 1, rot: d.turn ? random() * 6 : 0, vr: d.turn ? (random() - 0.5) * d.turn : 0, lie: d.lie, add: d.add, up: d.up }); }); };
  const drops = spray('drop', { n: 12, c: ['#8fdcff', '#c9f1ff', '#5cc3f5'], wide: 1.9, v: 6.5, gy: 15, l: 0.85, z: 0.34, z1: 0.6, lie: 1, spread: 0.6 }), foam = spray('puff', { n: 5, c: '#eaf9ff', wide: 2.8, v: 1.3, gy: 1.5, f: 2, l: 0.5, z: 0.36, z1: 1.7, a: 0.85, spread: 0.8 });
  const o = {
    q, splash(x, y, p = {}) { foam(x, y, { s: p.s, n: (p.n || 12) / 2.5 }); drops(x, y, p); o.ring(x, y, { s: p.s, c: '#dff6ff', flat: 0.35 }); },
    drip: spray('drop', { n: 3, c: '#a8e6ff', wide: 1.2, v: 3, gy: 11, l: 0.6, z: 0.22, z1: 0.6, lie: 1 }),
    smoke: spray('puff', { n: 6, c: '#8d8aa3', wide: 1.4, v: 1.1, gy: -0.8, f: 1.4, l: 1.2, z: 0.42, z1: 2.1, a: 0.75, spread: 0.5 }),
    steam: spray('puff', { n: 2, c: '#f7fbff', wide: 0.7, v: 0.8, gy: -0.6, f: 0.8, l: 1.1, z: 0.26, z1: 2.2, a: 0.5, spread: 0.6 }),
    dust: spray('puff', { n: 5, c: '#cdb79a', wide: 3, v: 1.6, gy: -0.3, f: 3.5, l: 0.55, z: 0.3, z1: 1.8, a: 0.8, spread: 0.6 }),
    spark: spray('spark', { n: 10, c: ['#ffd23f', '#ff9d2e', '#fff1a8'], wide: 6.3, v: 6.5, gy: 7, f: 1.5, l: 0.45, z: 0.6, z1: 0.3, lie: 1, add: 1 }),
    fire: spray('flame', { n: 4, c: '#ff8a1f', wide: 0.5, v: 1.4, gy: -1.5, l: 0.5, z: 0.6, z1: 0.35, spread: 0.7, up: 1 }),
    star: spray('star', { n: 6, c: ['#ffd23f', '#fff1a8', '#ff8a5c'], wide: 6.3, v: 3.4, gy: 3, f: 2, l: 0.8, z: 0.46, z1: 0.5, turn: 8 }),
    bits: spray('bit', { n: 8, c: '#b98a55', wide: 2.6, v: 4.6, gy: 12, l: 0.8, z: 0.32, z1: 0.8, turn: 14, spread: 0.4 }),
    ring(x, y, { s = 40, c = '#ffffff', flat = 1, l = 0.38 } = {}) { if (rings.length < 12) rings.push({ x, y, s, c, flat, l, t: 0 }); },
    clear() { q.length = rings.length = 0; },
    draw(g, dt) {
      dt = min(0.05, dt); const A = g.globalAlpha, op = g.globalCompositeOperation; let add = 0;
      for (let i = rings.length; i--;) { const r = rings[i]; r.t += dt; const k = r.t / r.l; if (k >= 1) { rings.splice(i, 1); continue; } const e = 1 - (1 - k) ** 3; g.globalAlpha = A * (1 - k); g.strokeStyle = r.c; g.lineWidth = max(1, r.s * 0.16 * (1 - k)); g.beginPath(); g.ellipse(r.x, r.y, r.s * (0.3 + e * 1.1), r.s * (0.3 + e * 1.1) * r.flat, 0, 0, 7); g.stroke(); }
      let w = 0; for (const p of q) {
        p.t += dt; const k = p.t / p.l; if (k >= 1) continue; q[w++] = p; const drag = Math.exp(-p.f * dt); p.vx *= drag; p.vy = p.vy * drag + p.gy * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        const z = p.z * (1 + (p.z1 - 1) * k); g.globalAlpha = A * p.a * (k > 0.6 ? (1 - k) / 0.4 : 1); if (!!p.add !== !!add) { add = p.add; g.globalCompositeOperation = add ? 'lighter' : op; }
        const c = unit(p.art + p.c, ART[p.art](p.c)), r = p.lie ? atan2(p.vy, p.vx) : p.rot; if (r) { g.save(); g.translate(p.x, p.y); g.rotate(r); g.drawImage(c, -z / 2, -z / 2, z, z); g.restore(); } else g.drawImage(c, p.x - z / 2, p.y - (p.up ? z * 0.9 : z / 2), z, z);
      } q.length = w; g.globalAlpha = A; g.globalCompositeOperation = op;
    },
  }; return o;
}

/* ---------- 關鍵時刻：慢動作和鏡頭 ---------- */
/**
 * 畫布遊戲用：const cam = camera()。
 * cam.hit(x, y, { zoom, ms, slow }) 鏡頭拉近到 (x, y) 並放慢，再自己回來。cam.shake(像素) 震一下。
 * 每格：const t = cam.clock(now) 拿放慢過的時間給動作和特效用；cam.begin(g, w, h, now) 之後畫場景，畫完 cam.end(g)，再畫不該跟著動的文字。
 * 慢動作只放慢畫面，不碰規則和位置同步；放慢後會自己追回來。玩家正在操作時不要用，只用在得分、出局、收尾。
 */
export function camera() {
  let m = null, sh = 0, st = 0;
  return {
    hit(x, y, { zoom = 1.35, ms = 1100, slow = 0.25 } = {}) { m = { x, y, zoom, ms, slow, t: performance.now(), c: null }; },
    shake(px = 6) { if (!calm) sh = max(sh, min(14, px)); },
    get on() { return !!m; },
    clock(now) { if (!m) return now; if (m.c == null) m.c = now; const u = (now - m.c) / m.ms; return u >= 1 || u < 0 ? now : m.c + m.ms * (m.slow * u + (1 - m.slow) * u ** 3); },
    begin(g, w, h, now) {
      const t = performance.now(), dt = min(50, t - (st || t)); st = t; g.save(); if (sh > 0.3) { g.translate(sin(now * 0.09) * sh, cos(now * 0.113) * sh * 0.7); sh *= Math.exp(-dt * 0.009); } else sh = 0;
      if (!m) return; const u = (t - m.t) / m.ms; if (u >= 1) { m = null; return; } if (calm) return; const e = u < 0.18 ? 1 - (1 - u / 0.18) ** 3 : u > 0.72 ? (1 + cos(((u - 0.72) / 0.28) * PI)) / 2 : 1, z = 1 + (m.zoom - 1) * e, X = max(w / 2 / z, min(w - w / 2 / z, m.x)), Y = max(h / 2 / z, min(h - h / 2 / z, m.y)); g.translate(w / 2, h / 2); g.scale(z, z); g.translate(-(w / 2 + (X - w / 2) * min(1, e * 1.2)), -(h / 2 + (Y - h / 2) * min(1, e * 1.2)));
    },
    end(g) { g.restore(); },
  };
}
/** HTML 排版的遊戲用：box 放大到 target 為中心，裡面的 CSS 動畫一起放慢，再自己回來 */
export function closeup(box, target, { zoom = 1.3, ms = 1100, slow = 0.3 } = {}) {
  if (calm || !box?.animate) return; const B = box.getBoundingClientRect(), T = (target || box).getBoundingClientRect(), k = box.offsetWidth / (B.width || 1), ox = (T.left + T.width / 2 - B.left) * k, oy = (T.top + T.height / 2 - B.top) * k, on = { transform: `scale(${zoom})` }, off = { transform: 'none' };
  for (const a of box.getAnimations?.({ subtree: true }) || []) if (a.playbackRate === 1) { a.playbackRate = slow; setTimeout(() => { a.playbackRate = 1; }, ms * 0.7); }
  const was = box.style.transformOrigin; box.style.transformOrigin = `${ox}px ${oy}px`; const a = box.animate([{ ...off, easing: 'cubic-bezier(.1,.8,.3,1)' }, { ...on, offset: 0.18 }, { ...on, offset: 0.72, easing: 'ease-in-out' }, off], { duration: ms }); a.onfinish = a.oncancel = () => { box.style.transformOrigin = was; }; return a;
}
/** HTML 排版的遊戲用：讓一個元素震一下（桌子、招牌） */
export const jolt = (el, px = 6, ms = 320) => (calm ? null : el?.animate?.([0, 1, -0.8, 0.55, -0.3, 0].map((k) => ({ transform: `translate(${k * px}px,${abs(k) * px * 0.5}px)` })), { duration: ms }));
