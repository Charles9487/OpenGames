// 夜市的演出：排隊的客人、鍋子的煙和油花、會跟著升級變漂亮的攤位。只管畫面，不碰規則。
import { figure, shot } from '../body.js';
import { img, dpr, sharp, lite } from '../live.js';
import { food } from '../art.js';
import { DISH } from '../engine/games/night.js';

const { sin, cos, abs, max, min, floor, PI } = Math, INK = '#1c1430', cl = (v) => max(0, min(1, v));
const rnd = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5; return v - floor(v); };

/* 煙和光都用一張柔邊的小圖放大縮小，比每顆畫圓便宜，也比較像煙 */
const soft = {}; const puffs = (c) => (soft[c] ||= (() => { const v = document.createElement('canvas'); v.width = v.height = 48; const g = v.getContext('2d'), q = g.createRadialGradient(24, 24, 1, 24, 24, 24); q.addColorStop(0, c + 'ff'); q.addColorStop(0.45, c + '99'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(0, 0, 48, 48); return v; })());
const glow = (g, c, x, y, r, a) => { if (a <= 0 || r <= 0) return; g.globalAlpha = min(1, a); g.drawImage(puffs(c), x - r, y - r, r * 2, r * 2); };
const dot = (g, c, x, y, r, a = 1) => { if (a <= 0 || r <= 0) return; g.globalAlpha = min(1, a); g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
/** n 顆輪流冒出來：f(第幾顆, 進度 0→1, 第幾輪) */
const rise = (n, T, dur, f) => { for (let i = 0; i < n; i++) { const v = T / dur + i / n; f(i, v % 1, floor(v)); } };
const smoke = (g, x, y, z, T, n, c, a, tall = 0.95) => rise(lite() ? 2 : n, T, 1.7, (i, p, k) => glow(g, c, x + (rnd(i, k) - 0.5) * z * 0.34 + sin(p * 5 + i * 2.1) * z * 0.09 * p, y - p * z * tall, z * (0.13 + p * 0.26), a * sin(min(1, p * 4) * PI / 2) * (1 - p)));

/** 一口鍋。k：p 炒鍋、o 湯鍋、f 炸鍋；x 是鍋子的狀態，now 是鍋子的時間 */
export function pan(g, k, x, now, cx, cy, z, T) {
  const s = cx * 0.13 + cy * 0.07; T += s; if (x.fire) { glow(g, '#ff7a1f', cx, cy, z * (0.95 + sin(T * 17) * 0.06), 0.55); smoke(g, cx, cy - z * 0.3, z, T, 4, '#3a3440', 0.6, 1.2); rise(6, T, 0.8, (i, p, n) => dot(g, i % 2 ? '#ffd23f' : '#ff8a3c', cx + (rnd(i, n) - 0.5) * z * (0.5 + p * 0.6), cy - p * z * 1.05, z * 0.035 * (1 - p * 0.6), 1 - p)); return; }
  if (now >= x.b) return smoke(g, cx, cy - z * 0.12, z, T, 5, '#2c2733', 0.95, 1.15); const done = now >= x.d, hot = done && x.b - now < 4000, up = cl((now - x.t0) / (x.d - x.t0));
  if (k === 'p') { glow(g, '#ff8a2a', cx - z * 0.04, cy + z * 0.16, z * (0.42 + sin(T * 23) * 0.02), 0.28); rise(8, T, 0.55, (i, p, n) => { const a = -PI * (0.06 + 0.88 * rnd(i, n)); dot(g, ['#fff3b8', '#ffc93c', '#ff9d2e'][i % 3], cx - z * 0.04 + cos(a) * (0.2 + p * 0.42) * z, cy - z * 0.04 + sin(a) * (0.16 + p * 0.44) * z + p * p * z * 0.34, z * 0.042 * (1 - p * 0.5), 1.15 - p); }); }
  if (k === 'o') rise(6, T, 0.9, (i, p, n) => { const a = rnd(i, n) * 6.3, r = z * 0.21 * Math.sqrt(rnd(n, i)), v = z * (0.02 + p * 0.045); g.globalAlpha = (1 - p) * 0.95; g.strokeStyle = '#f1fbff'; g.lineWidth = max(1, z * 0.02); g.beginPath(); g.arc(cx + cos(a) * r, cy - z * 0.08 + sin(a) * r * 0.9, v, 0, 7); g.stroke(); });
  if (k === 'f') { rise(9, T, 0.55, (i, p, n) => dot(g, i % 3 ? '#ffe9a0' : '#fff7d6', cx + (rnd(i, n) - 0.5) * z * 0.56, cy - z * 0.07 + (rnd(n, i) - 0.5) * z * 0.4, z * (0.02 + p * 0.03), (1 - p) * 0.95)); rise(5, T, 0.62, (i, p, n) => { const a = -PI * (0.15 + 0.7 * rnd(i, n + 9)), r = p * z * 0.55; dot(g, '#ffcf4a', cx + cos(a) * r, cy - z * 0.12 + sin(a) * r + p * p * z * 0.42, z * 0.034 * (1 - p * 0.4), 1.1 - p); }); }
  smoke(g, cx, cy - z * 0.22, z, T, k === 'o' ? 4 : 3, hot ? '#6b6472' : '#ffffff', hot ? 0.95 : done ? 0.85 : 0.5 + up * 0.3);
  if (done && !hot) { const p = (T * 0.9) % 1, r = z * 0.13 * sin(p * PI), px = cx + z * 0.2, py = cy - z * 0.3; g.globalAlpha = 1; g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * PI) / 4, q = i % 2 ? r * 0.28 : r; g.lineTo(px + cos(a) * q, py + sin(a) * q); } g.fill(); }
}
/** 屋簷的燈泡：一顆一顆輪流亮 */
export const bulbs = (g, list, z, T, lv) => list.forEach(([x, y, c], i) => { const a = lv > 1 ? 0.35 + 0.65 * max(0, sin(T * 3.2 - i * 0.9)) : 0.55 + 0.1 * sin(T * 2 + i); glow(g, c, x * z, y * z, z * 0.3, a * 0.75); });
/** 新升級剛裝好，亮一下 */
export const spark = (g, x, y, z, T, a) => rise(5, T, 0.9, (i, p, n) => { const px = x + (rnd(i, n) - 0.5) * z * 0.9, py = y + (rnd(n, i) - 0.6) * z * 0.9, r = z * 0.1 * sin(p * PI); g.globalAlpha = a; g.fillStyle = i % 2 ? '#fff' : '#ffe27a'; g.beginPath(); for (let j = 0; j < 8; j++) { const q = (j * PI) / 4, v = j % 2 ? r * 0.25 : r; g.lineTo(px + cos(q) * v, py + sin(q) * v); } g.fill(); });

// ---------- 排隊的客人 ----------
const STOOL = `<path d="M26 52l-8 44M74 52l8 44M42 54l-3 42M58 54l3 42" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M26 52l-8 44M74 52l8 44M42 54l-3 42M58 54l3 42" stroke="#d61f38" stroke-width="7" stroke-linecap="round"/><path d="M16 38h68l-5 20H21z" fill="#ff4d61" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M24 44h34" stroke="#ff9aa6" stroke-width="5" stroke-linecap="round"/>`;
const HEART = '<path d="M50 86C16 60 14 38 28 28c10-7 19-1 22 9 3-10 12-16 22-9 14 10 12 32-22 58z" fill="#ff5a7d" stroke="#1c1430" stroke-width="6" stroke-linejoin="round"/><path d="M29 42q2-7 9-7" stroke="#ffc2cf" stroke-width="6" fill="none" stroke-linecap="round"/>';
const MAD = '<path d="M40 14Q42 38 14 40M60 14Q58 38 86 40M40 86Q42 62 14 60M60 86Q58 62 86 60" stroke="#1c1430" stroke-width="19" fill="none" stroke-linecap="round"/><path d="M40 14Q42 38 14 40M60 14Q58 38 86 40M40 86Q42 62 14 60M60 86Q58 62 86 60" stroke="#ff3b4e" stroke-width="10" fill="none" stroke-linecap="round"/>';
const LEAVE = 1500;
/**
 * 每張訂單前面站一位客人。el 是放訂單卡的那一欄；rows() 回傳 [{ o 訂單, y, h }]（相對於 el 的位置）。
 * out(id, 'yum' | 'mad') 讓那位客人吃到或氣走。
 */
export function guests(el, rows) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.className = 'gsts'; el.append(cv); const Q = new Map(), gone = []; let w = 0, hh = 0, d = 0, tick = 0, busy = false; // 有人在走動才畫 30 格，站著等的時候 20 格就夠
  const fit = () => { const b = el.getBoundingClientRect(), k = min(1.6, dpr()); w = Math.round(b.width) + 14; hh = Math.round(b.height) + 12; d = k; cv.width = Math.round(w * k); cv.height = Math.round(hh * k); cv.style.width = w + 'px'; cv.style.height = hh + 'px'; };
  const ro = new ResizeObserver(fit); ro.observe(el); const off = sharp(fit); fit();
  const make = (o) => { const s = o.id * 7.3 + 3; return { id: o.id, P: o.vip ? { c: 3, hat: 2 } : { c: o.bus ? 6 : [0, 5, 7, 4, 10, 1, 2, 8][floor(rnd(s) * 8)], hat: o.bus ? 4 : o.rude ? 6 : [1, 3, 5, 6, 7, 4][floor(rnd(s, 2) * 6)] }, x: -46, y: null, st: {}, seed: rnd(s, 5) * 900, o }; };
  return {
    out(id, how) { const q = Q.get(id); if (!q) return; Q.delete(id); q.how = how; q.t0 = performance.now(); gone.push(q); if (gone.length > 6) gone.shift(); },
    has: (id) => Q.has(id), ids: () => [...Q.keys()],
    /** now 是遊戲時間；still：不倒數（還沒開店、加碼中）；chair：有買塑膠椅 */
    draw(now, t, dt, { still, chair } = {}) {
      if (++tick % (busy ? 2 : 3) && dt < 0.03) { this.skip = (this.skip || 0) + dt; return; } dt += this.skip || 0; this.skip = 0; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, hh); const T = t / 1000;
      const list = rows(), z = min(62, (list[0]?.h || 50) * 1.12), X = 14 + z * 0.42, live = new Set(list.map((r) => r.o.id)); busy = gone.length > 0; for (const id of Q.keys()) if (!live.has(id)) Q.delete(id);
      const one = (q, x, y, o, mood) => {
        const sit = chair && !o.go; if (sit) { const i = shot('stool', () => STOOL); if (i) { g.globalAlpha = 1; g.drawImage(i, x - z * 0.34, y - z * 0.44, z * 0.68, z * 0.48); } }
        const f = figure(g, q.P, { x: x + (o.dx || 0), y: sit ? y - z * 0.24 : y, s: z * (sit ? 0.94 : 1), t: t + q.seed, st: q.st, px: 128, bare: sit, ...o }), hx = x + (o.dx || 0), hy = (sit ? y - z * 0.22 : y) - z * 0.66;
        if (mood > 1) { g.globalAlpha = 1; g.strokeStyle = INK; g.lineWidth = z * 0.055; g.lineCap = 'round'; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(hx + s * z * 0.19, hy - z * 0.14); g.lineTo(hx + s * z * 0.05, hy - z * 0.07); } g.stroke(); }
        return [hx, hy, f];
      };
      for (const { o, y: ry, h: rh } of list) {
        let q = Q.get(o.id); if (!q) Q.set(o.id, (q = make(o))); const ty = ry + rh + 9; if (q.y == null) q.y = ty; const k = 1 - Math.exp(-dt * 7), mx = X - q.x, my = ty - q.y; q.x += abs(mx) > 0.5 ? Math.sign(mx) * min(abs(mx), dt * 150) : mx; q.y += my * k;
        const left = still ? 1 : (o.end - now) / (o.end - o.t0), mood = left > 0.55 ? 0 : left > 0.3 ? 1 : left > 0.13 ? 2 : 3, move = abs(mx) > 2 || abs(my) > 3, tt = T + q.seed; busy ||= move;
        const a = move ? { act: 'walk', dir: abs(mx) > 2 ? 'r' : 'd' } : mood === 3 ? { act: 'stuck', k: 0.7, dx: sin(T * 40) * 1.2 } : { act: mood === 0 && (tt % 5) < 0.7 ? 'joy' : 'idle' };
        const [hx, hy] = one(q, q.x, q.y, { ...a, face: o.rude && mood < 2 ? 'sly' : ['happy', 'worry', 'worry', 'panic'][mood] }, move ? 0 : mood);
        if (mood === 1 && !move) { const p = (tt * 0.8) % 1; g.globalAlpha = 1 - p * p; g.fillStyle = '#8fd8ff'; g.strokeStyle = INK; g.lineWidth = 1.4; g.beginPath(); const sx = hx + z * 0.33, sy = hy - z * 0.2 + p * z * 0.22; g.moveTo(sx, sy - z * 0.1); g.quadraticCurveTo(sx + z * 0.08, sy + z * 0.05, sx, sy + z * 0.05); g.quadraticCurveTo(sx - z * 0.08, sy + z * 0.05, sx, sy - z * 0.1); g.fill(); g.stroke(); }
        if (mood > 1) { const i = shot('mad', () => MAD), v = z * (0.24 + 0.05 * sin(T * 9)); g.globalAlpha = 1; if (i) g.drawImage(i, hx + z * 0.3 - v / 2, hy - z * 0.3 - v / 2, v, v); if (mood > 2) for (const s of [-1, 1]) rise(2, T * 1.6, 1, (j, p) => glow(g, '#ffffff', hx + s * z * (0.34 + p * 0.2), hy - z * (0.05 + p * 0.12), z * (0.07 + p * 0.1), 0.9 - p * 0.9)); }
      }
      // 吃到的端著盤子、冒愛心；等太久的冒煙跺腳走人
      for (let n = gone.length - 1; n >= 0; n--) {
        const q = gone[n], p = (t - q.t0) / LEAVE; if (p >= 1) { gone.splice(n, 1); continue; } const go = p > 0.55, k = go ? (p - 0.55) / 0.45 : 0, x = q.x - k * k * (q.x + z), hop = go ? 0 : abs(sin(T * 11)) * z * 0.05;
        if (q.how === 'yum') { const [hx, hy] = one(q, x, q.y - hop, { act: go ? 'walk' : 'idle', dir: go ? 'l' : 'd', hold: shot('gd' + q.o.r, () => food({ p: 1, c: DISH[q.o.r].c })), face: 'joy', go: 1 }, 0), i = img(HEART, '0 0 100 100', 64); rise(3, T, 0.9, (j, r) => { const v = z * 0.24 * sin(min(1, r * 3) * PI / 2); g.globalAlpha = 1 - r * r; if (i.complete && i.naturalWidth) g.drawImage(i, hx + (j - 1) * z * 0.27 - v / 2 + sin(r * 6 + j) * 3, hy - z * (0.22 + r * 0.42) - v / 2, v, v); }); }
        else { g.globalAlpha = 1; const [hx, hy] = one(q, x + (go ? 0 : sin(T * 45) * 1.6), q.y - abs(sin(T * 14)) * z * 0.07, { act: go ? 'walk' : 'stuck', dir: go ? 'l' : 'd', face: 'panic', go: 1 }, 2); const i = shot('mad', () => MAD), v = z * 0.34; g.globalAlpha = 1; if (i) g.drawImage(i, hx + z * 0.24, hy - z * 0.5, v, v); smoke(g, hx, hy - z * 0.2, z, T * 1.8, 4, '#ffffff', 0.9, 0.5); }
      }
      g.globalAlpha = 1;
    },
    stop() { ro.disconnect(); off(); },
  };
}
