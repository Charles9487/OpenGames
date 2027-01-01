// 即時對戰共用：別人的位置平滑、搖桿、把 SVG 轉成畫布用的圖
import { slimeSVG } from './ui.js';
import { scale, size, onSize } from './stage.js';

/** 收到的位置加上時間補間。資料格式：[時間, x, y, 其他…]，時間用大家同步過的鐘 */
export class Ghosts {
  // 緩衝時間會跟著實際網路調整：手機直連約 0.1 秒，只靠轉接站時約 0.3 秒，別人的動作才不會一頓一頓
  constructor(delay = 130) { this.m = new Map(); this.delay = this.min = delay; this.lat = []; }
  push(f, me) { for (const [id, d] of Object.entries(f)) { if (id === me || !Array.isArray(d)) continue; let q = this.m.get(id); if (!q) this.m.set(id, (q = [])); if (!q.length || d[0] > q.at(-1)[0]) { if (q.length && this.clk) { const gap = d[0] - q.at(-1)[0], late = this.clk + performance.now() - this.pt - d[0]; if (gap < 500 && late > -50 && late < 1500) { this.lat.push(late + gap * 0.6); if (this.lat.length > 40) this.lat.shift(); } } q.push(d); } if (q.length > 24) q.shift(); }
    if (this.lat.length > 8) { const o = [...this.lat].sort((a, b) => a - b), w = Math.max(this.min, Math.min(380, o[Math.floor(o.length * 0.8)])); this.delay += (w - this.delay) * 0.04; } }
  /** 回傳 [x, y, …]；wrap：第幾個欄位是角度 */
  at(id, now, angle = -1, jump = 4) {
    this.clk = now; this.pt = performance.now();
    const q = this.m.get(id); if (!q?.length) return null; const t = now - this.delay; let i = q.length - 1; while (i > 0 && q[i][0] > t) i--;
    const a = q[i], b = q[i + 1]; if (!b) { const p = q[i - 1], late = Math.min(220, t - a[0]); if (!p || late <= 0 || a[0] - p[0] > 600) return a.slice(1); const k = late / (a[0] - p[0]); if (Math.abs(a[1] - p[1]) + Math.abs(a[2] - p[2]) > jump) return a.slice(1); return [a[1] + (a[1] - p[1]) * k, a[2] + (a[2] - p[2]) * k, ...a.slice(3)]; }
    if (t < a[0] || Math.abs(b[1] - a[1]) + Math.abs(b[2] - a[2]) > jump) return (t < a[0] ? a : b).slice(1);
    const k = (t - a[0]) / (b[0] - a[0]), o = a.slice(1); o[0] += (b[1] - a[1]) * k; o[1] += (b[2] - a[2]) * k; if (angle > 0) { let d = b[angle] - a[angle]; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; o[angle - 1] = a[angle] + d * k; } return o;
  }
  last(id) { return this.m.get(id)?.at(-1)?.[0] ?? 0; }
}

const cache = new Map();
/** SVG 內容 → 可以 drawImage 的圖（同樣內容只做一次） */
export function img(inner, box = '0 0 100 100', px = 160) {
  const k = box + inner; let i = cache.get(k); if (i) return i; const [, , w, hh] = box.split(' ').map(Number);
  i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(inner.startsWith('<svg') ? inner.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${Math.round((px * hh) / w)}" `) : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="${px}" height="${Math.round((px * hh) / w)}">${inner}</svg>`); cache.set(k, i); return i;
}
export const slimeImg = (p, face = 'happy', px = 160) => { const k = `sl${p.c}/${p.hat}/${face}`; let i = cache.get(k); if (!i) { i = img(slimeSVG(p.c, { hat: p.hat, face }), '0 -20 100 112', px); cache.set(k, i); } return i; };
/* SVG 直接畫會每格重算向量，先照要用的大小存成點陣，放大很多時才重做 */
function bake(i, w) {
  if (i.bm && i.bm.width >= w * 0.8) return i.bm; const c = i.bm || document.createElement('canvas'), W = Math.ceil(Math.min(1200, Math.max(48, w * 1.2)));
  if (c.width === W && i.bm) return c; c.width = W; c.height = Math.max(1, Math.round((W * i.naturalHeight) / i.naturalWidth)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return (i.bm = c);
}
export const draw = (g, i, x, y, w, hh = w) => { if (!i.complete || !i.naturalWidth) return; const m = g.getTransform(); g.drawImage(bake(i, Math.abs(w) * Math.hypot(m.a, m.b)), x, y, w, hh); };

/* 畫不順的手機自動降解析度：一秒多的中位畫格超過 26 毫秒就試著降，沒有變快（例如省電模式鎖 30 格）就改回來；之後比試的那時候再慢三成以上才重試 */
let low = false, tried = false, watching = 0, gate = 26; const fits = new Set();
export const dpr = () => (scale() === 1 ? Math.min(2, devicePixelRatio || 1) : Math.min((devicePixelRatio || 1) * scale(), 1200 / size.h)) * (low ? 0.6 : 1); // 直播畫面放大時，最多畫到 1200 行
let zoomed = 1; onSize(() => { if (zoomed === scale()) return; zoomed = scale(); for (const f of fits) f(); });
/** 這支手機畫不動，已經降了解析度：特效也要跟著省 */
export const lite = () => low;
const refit = (v) => { low = v; for (const f of fits) f(); };
function watch() {
  if (watching || tried || window.__hq) return; let l = 0, t = [], was = 0;
  const f = (n) => {
    if (!fits.size) { watching = 0; if (was) low = false; return; } const d = n - l; l = n; if (d > 0 && d < 250) t.push(d);
    if (t.length >= 50) { const m = t.sort((a, b) => a - b)[25]; t = []; if (was) { if (m <= was * 0.85) { tried = true; watching = 0; return; } gate = Math.max(m, was) * 1.3; was = 0; refit(false); } else if (m > gate) { was = m; refit(true); t = []; } }
    watching = requestAnimationFrame(f);
  };
  watching = requestAnimationFrame(f);
}

/** 自己管理畫布大小的遊戲用這個登記：解析度改變時會呼叫 f，回傳取消登記 */
export const sharp = (f) => { fits.add(f); watch(); return () => fits.delete(f); };

/** 會跟著容器大小調整的畫布。draw(g, w, h) 用 CSS 像素 */
export function canvas(el, onSize) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.className = 'live'; el.append(cv); const o = { cv, g, w: 0, h: 0 };
  const fit = () => { const b = el.getBoundingClientRect(), d = dpr(); if (!b.width) return; o.d = d; o.w = b.width; o.h = b.height; cv.width = Math.round(b.width * d); cv.height = Math.round(b.height * d); g.setTransform(d, 0, 0, d, 0, 0); onSize?.(o); };
  const ro = new ResizeObserver(fit); ro.observe(el); fit(); const off = sharp(fit); o.stop = () => { ro.disconnect(); off(); }; return o;
}

/** 浮動搖桿：手指放哪裡哪裡就是中心。v = {x, y} 介於 -1 到 1 */
/** want(e)（可不給）決定這一下算什麼：0 不理會，1 馬上當搖桿，給函式就是「點一下」：手指沒移動就放開才呼叫，移動了照樣變搖桿 */
export function stick(el, knob, want) {
  const v = { x: 0, y: 0, on: false, base: null }; let id = null, ox = 0, oy = 0, tap = null; const R = 46;
  // 左下角一直看得到的搖桿底座，讓人知道要推哪裡；手指放在別的地方也可以，搖桿會跟到手指那邊
  if (knob?.parentElement) { v.base = document.createElement('div'); v.base.className = 'joyb'; v.base.innerHTML = '<i></i><b>移動</b>'; knob.before(v.base); }
  const set = (x, y) => { let dx = x - ox, dy = y - oy; const d = Math.hypot(dx, dy); if (d > R * 1.35) { ox += dx * (1 - (R * 1.35) / d); oy += dy * (1 - (R * 1.35) / d); dx = x - ox; dy = y - oy; } v.x = Math.max(-1, Math.min(1, dx / R)); v.y = Math.max(-1, Math.min(1, dy / R)); if (knob?.parentElement) { const b = knob.parentElement.getBoundingClientRect(); knob.style.display = ''; knob.style.left = ox - b.left + 'px'; knob.style.top = oy - b.top + 'px'; knob.firstChild.style.transform = `translate(${v.x * R * 0.8}px,${v.y * R * 0.8}px)`; } };
  const end = (e) => { if (e.pointerId !== id) return; const f = tap; id = tap = null; v.x = v.y = 0; v.on = false; v.base?.classList.remove('on'); if (knob) knob.style.display = 'none'; if (f && e.type === 'pointerup') f(); };
  const start = () => { tap = null; v.on = true; el.classList.add('touched'); v.base?.classList.add('on'); };
  el.addEventListener('pointerdown', (e) => { if (id !== null || e.target.closest('button')) return; const w = want ? want(e) : 1; if (!w) return; e.preventDefault(); id = e.pointerId; ox = e.clientX; oy = e.clientY; try { el.setPointerCapture(id); } catch { /* 合成事件 */ } if (typeof w === 'function') tap = w; else { start(); set(ox, oy); } });
  el.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; if (tap) { if (Math.hypot(e.clientX - ox, e.clientY - oy) < 12) return; start(); } set(e.clientX, e.clientY); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, end);
  return v;
}
