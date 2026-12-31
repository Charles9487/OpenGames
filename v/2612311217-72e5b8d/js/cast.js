// 結算和頒獎的演出：大家站成一排，贏的演勝利動作、輸的演落敗動作。cast([{ p 玩家, act, big }]) 回傳 { el, stop }，el 的大小由 CSS 決定。
import { h, loop } from './ui.js';
import { dpr } from './live.js';
import { figure } from './body.js';
import { glow, shadow } from './fx.js';

export function cast(list, { cls = '', fill = 1 } = {}) {
  const cv = document.createElement('canvas'), el = h('div.cast' + cls, cv), g = cv.getContext('2d'), sts = list.map(() => ({})), t0 = performance.now(); let w = 0, hh = 0, d = 0;
  // 主角站中間，其他人往兩邊排。有給 at: [x, y, 大小]（畫面比例）就照位置站，順序是由後到前
  const main = list.map((q, i) => [q, i]).sort((a, b) => (b[0].big ? 1 : 0) - (a[0].big ? 1 : 0)), slot = []; main.forEach(([, i], k) => { slot[i] = (k % 2 ? 1 : -1) * Math.ceil(k / 2); });
  const lo = Math.min(...slot), hi = Math.max(...slot), stop = loop(() => {
    if (!el.isConnected && performance.now() - t0 > 1500) return stop(); const W = cv.clientWidth, H = cv.clientHeight; if (!W || H < 64) return; if (W !== w || H !== hh || d !== dpr()) { w = W; hh = H; d = dpr(); cv.width = Math.round(w * d); cv.height = Math.round(H * d); } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, H);
    const now = performance.now(), gap = Math.min(w / (hi - lo + 1.25), H * 0.72), S = Math.min(H * 0.54, gap * 1.15) * fill, base = H - 7, x = (i) => w / 2 + (slot[i] - (lo + hi) / 2) * gap;
    if (list[0].at) { const Z = Math.min(H * 0.4, w * 0.25) * fill; list.forEach((q, i) => { const [ax, ay, z] = q.at, k = Math.min(1, Math.max(0, (performance.now() - t0 - i * 90) / 300)), e = 1 - (1 - k) ** 3; if (k > 0) figure(g, q.p, { x: ax * w, y: ay * H - (1 - e) * H * 0.25, s: Z * z, t: performance.now() + i * 410, act: q.act(performance.now() + i * 1300), st: sts[i], px: 256, a: 1 }); }); return; }
    list.forEach((q, i) => { if (q.big) { glow(g, x(i), base - S * 0.55, S * 1.15, '#ffd27a', 0.3); shadow(g, x(i), base, S * 0.5, S * 0.12); } });
    for (const pass of [0, 1]) list.forEach((q, i) => { if (!!q.big !== !!pass) return; const k = Math.min(1, Math.max(0, (now - t0 - 120 - i * 70) / 260)); if (k <= 0) return; const e = 1 - (1 - k) ** 3; figure(g, q.p, { x: x(i), y: base - (pass ? 0 : H * 0.03) + (1 - e) * H * 0.4, s: S * (pass ? 1 : 0.82), t: now + i * 410, act: k < 1 ? 'joy' : typeof q.act === 'function' ? q.act(now + i * 2400) : q.act, face: q.face, st: sts[i], px: 256 }); });
  });
  return { el, stop };
}

/* ---------- 單獨一隻，給大廳、選角這種用 HTML 排版的畫面 ---------- */
const all = new Set(); let on = null, n = 0;
function tick() {
  n++; const now = performance.now();
  for (const q of all) {
    if (!q.el.isConnected) { if (now - q.t0 > 1500) all.delete(q); continue; } if (q.still ? now - q.t0 > 900 && n % 90 : !q.full && n % 2) continue;
    const { cv, g } = q, W = cv.clientWidth, H = cv.clientHeight, d = dpr(); if (!W || !H) continue; if (q.w !== W || q.h !== H || q.d !== d) { q.w = W; q.h = H; q.d = d; cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    if (q.end && now > q.end) q.end = q.now = 0; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); const s = H * q.size;
    figure(g, q.p, { px: 256, face: q.p.on === false ? 'sleep' : undefined, ...q.o, mid: q.mid, x: W / 2, y: H - s * 0.08, s, t: q.still ? q.o.t || 0 : now + q.off, act: q.now || (typeof q.o.act === 'function' ? q.o.act(now + q.off * 3) : q.o.act), st: q.st });
  }
  if (!all.size) { on?.(); on = null; }
}
/** 會動的一隻。o 同 figure；o.act 可以是函式（依時間換動作）。el.play(動作, 毫秒) 暫時演一下，el.look(玩家) 換角色。離開畫面會自己停 */
export function stand(p, { cls = '', size = 0.6, still = false, full = false, ...o } = {}) {
  const cv = document.createElement('canvas'), el = h('span.av.std' + cls, cv), q = { el, cv, g: cv.getContext('2d'), p, o, size, still, full, mid: o.mid && ((L, R) => o.mid(q.g, L, R)), st: still ? null : {}, off: (p.hat * 731 + p.c * 397) % 5000, t0: performance.now() };
  el.play = (act, ms = 2200) => { q.now = act; q.end = performance.now() + ms; }; el.look = (x) => { q.p = x; }; all.add(q); on ||= loop(tick); return el;
}
/** 大廳裡閒著的樣子：大部分時間站著，偶爾演一次自己的招牌勝利動作 */
export const idling = (t) => (Math.floor(t / 2400) % 6 === 4 ? 'win' : 'idle');
