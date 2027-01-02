// 在照片裡找臉和五官（Viola-Jones），全部在自己的手機上算，照片不會送到別的地方。選了照片才載入資料（vendor/faces.js）。
// 找不到臉就回傳 null。結果：at 照片怎麼擺（給 face-photo.js），P 五官的位置，sure 是不是真的像人臉（至少看到一隻眼睛；風景、花、文件有時候會誤認，但看不到眼睛）。
import { GUESS, PARTS } from '../face-sim.js';
const { min, max, abs, hypot, atan2, sqrt, floor, cos, sin } = Math;

/** 看 (x, y) 開始、放大 k 倍的框像不像。S 積分圖、Q 平方的積分圖、R 轉 45 度的積分圖，W 是積分圖的寬 */
function like(D, S, Q, R, W, x, y, k) {
  const bw = floor(D[0] * k), bh = floor(D[1] * k), a = y * W + x, inv = 1 / (bw * bh), m = (S[a] - S[a + bw] - S[a + bh * W] + S[a + bh * W + bw]) * inv, v = (Q[a] - Q[a + bw] - Q[a + bh * W] + Q[a + bh * W + bw]) * inv - m * m, sd = v > 0 ? sqrt(v) : 1;
  for (let w = 2; w < D.length;) {
    let sum = 0; const need = D[w++]; let n = D[w++];
    while (n--) { let r = 0; const tilt = D[w++]; let c = D[w++]; while (c--) { const l = (x + D[w++] * k + 0.5) | 0, t = (y + D[w++] * k + 0.5) | 0, rw = (D[w++] * k + 0.5) | 0, rh = (D[w++] * k + 0.5) | 0, q = D[w++]; if (tilt) r += ((R[l - rh + rw + (t + rw + rh - 1) * W] || 0) + (R[l + (t - 1) * W] || 0) - (R[l - rh + (t + rh - 1) * W] || 0) - (R[l + rw + (t + rw - 1) * W] || 0)) * q; else { const p = t * W + l; r += (S[p] - S[p + rw] - S[p + rh * W] + S[p + rh * W + rw]) * q; } } const t = D[w++], A = D[w++], B = D[w++]; sum += r * inv < t * sd ? A : B; }
    if (sum < need) return false;
  } return true;
}
/** 在 box 範圍裡找，回傳 [中心 x, 中心 y, 寬, 高, 幾個框重疊]，最多的排前面 */
function scan(D, I, box, lo, hi, step) {
  const hit = [], [x0, y0, x1, y1] = box; for (let k = max(1, lo / D[0]); k * D[0] <= hi; k *= 1.14) { const w = floor(D[0] * k), h = floor(D[1] * k), d = max(1, floor(k * step)); for (let y = max(0, floor(y0)); y + h < min(I.h, y1); y += d) for (let x = max(0, floor(x0)); x + w < min(I.w, x1); x += d) if (like(D, I.S, I.Q, I.R, I.W, x, y, k)) hit.push([x + w / 2, y + h / 2, w, h]); }
  const g = []; for (const q of hit) { const m = g.find((o) => hypot(o[0] / o[4] - q[0], o[1] / o[4] - q[1]) < q[2] * 0.28 && abs(o[2] / o[4] - q[2]) < q[2] * 0.45); if (m) { for (let i = 0; i < 4; i++) m[i] += q[i]; m[4]++; } else g.push([...q, 1]); } return g.map((o) => [o[0] / o[4], o[1] / o[4], o[2] / o[4], o[3] / o[4], o[4]]).sort((a, b) => b[4] - a[4]);
}
/** 縮小成灰階，算好積分圖 */
function integral(src, side) {
  const k = min(1, side / max(src.width, src.height)), w = max(24, Math.round(src.width * k)), h = max(24, Math.round(src.height * k)), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, W = w, S = new Float64Array(w * h), Q = new Float64Array(w * h), R = new Float64Array(w * h), G = new Float64Array(w * h);
  for (let y = 0; y < h; y++) { let a = 0, b = 0; for (let x = 0; x < w; x++) { const p = y * w + x, v = d[p * 4] * 0.299 + d[p * 4 + 1] * 0.587 + d[p * 4 + 2] * 0.114; G[p] = v; a += v; b += v * v; S[p] = a + (y ? S[p - w] : 0); Q[p] = b + (y ? Q[p - w] : 0); } }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = y * w + x, u = y ? p - w : -1; R[p] = (y && x ? R[u - 1] : 0) + (y && x < w - 1 ? R[u + 1] : 0) - (y > 1 ? R[p - 2 * w] : 0) + G[p] + (y ? G[u] : 0); }
  return { w, h, W, S, Q, R, k };
}
const rest = () => new Promise((r) => setTimeout(r));
/** 先找正的，找不到再看仔細一點，最後試試歪頭的 */
export async function find(src) {
  const D = await import('../vendor/faces.js'); let weak = null; for (const [side, r] of [[220, 0], [360, 0], [320, 0.2], [320, -0.2]]) { await rest(); const c = r ? document.createElement('canvas') : src; if (r) { c.width = src.width; c.height = src.height; const g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); g.rotate(r); g.drawImage(src, -c.width / 2, -c.height / 2); } const o = await look(D, c, side); if (o) { o.at.r += r; if (o.sure) return o; weak ||= o; } } return weak;
}
async function look(D, src, px0) {
  let I = integral(src, px0); const side = min(I.w, I.h), faces = scan(D.face, I, [0, 0, I.w, I.h], max(24, side * 0.12), side, 1.6).filter((f) => f[4] > 1); if (!faces.length) return null;
  const best = faces.sort((a, b) => b[2] * sqrt(b[4]) - a[2] * sqrt(a[4]))[0].map((v, i) => (i < 4 ? v / I.k : v)), [cx, cy, F] = best; await rest();
  // 只看臉的範圍，放大一點再找眼睛和嘴巴
  const pad = 0.15, x0 = cx - F * (0.5 + pad), y0 = cy - F * (0.5 + pad), L = F * (1 + pad * 2), c = document.createElement('canvas'); c.width = c.height = 200; c.getContext('2d').drawImage(src, x0, y0, L, L, 0, 0, 200, 200); I = integral(c, 200); const u = 200 / (1 + pad * 2), X = (v) => (v + pad) * u, out = (q) => [x0 + (q[0] / 200) * L, y0 + (q[1] / 200) * L], eye = (a, b) => scan(D.eye, I, [X(a), X(0.1), X(b), X(0.66)], u * 0.16, u * 0.42, 1.2).filter((q) => q[4] > 1 && abs(q[1] - X(0.38)) < u * 0.14)[0];
  const l = eye(-0.02, 0.54), r = eye(0.46, 1.02); let E = [l ? out(l) : null, r ? out(r) : null], rot = 0, d = F * 0.38; if (E[0] && E[1]) { const dx = E[1][0] - E[0][0], dy = E[1][1] - E[0][1]; if (dx > F * 0.24 && dx < F * 0.58 && abs(dy) < dx * 0.45) { rot = -atan2(dy, dx); d = hypot(dx, dy); } else E = [null, null]; }
  if (!E[0] || !E[1]) E = [[cx - F * 0.19, cy - F * 0.115], [cx + F * 0.19, cy - F * 0.115]]; const mx = (E[0][0] + E[1][0]) / 2, my = (E[0][1] + E[1][1]) / 2, s = 0.62 / d, P = Object.fromEntries(PARTS.map((k) => [k, [...GUESS[k]]])), ey = -0.15;
  // 照片擺正：兩眼中間放到 (0, ey)。face-photo.js 的 at 是以照片中心為準
  const px = (src.width / 2 - mx) * s, py = (src.height / 2 - my) * s, at = { s, r: rot, x: px * cos(rot) - py * sin(rot), y: px * sin(rot) + py * cos(rot) + ey }, map = ([x, y]) => { const a = (x - src.width / 2) * s, b = (y - src.height / 2) * s; return [a * cos(rot) - b * sin(rot) + at.x, a * sin(rot) + b * cos(rot) + at.y]; };
  P.eyeL[0] = -0.31; P.eyeR[0] = 0.31; P.eyeL[1] = P.eyeR[1] = ey - 0.03; P.nose[1] = ey + 0.3; P.mouth[1] = ey + 0.66;
  const m = scan(D.mouth, I, [X(0.12), X(0.58), X(0.88), X(1.14)], u * 0.26, u * 0.62, 1.4).filter((q) => q[4] > 2).map((q) => [...map(out(q)), q[4]]).filter((q) => abs(q[0]) < 0.2 && abs(q[1] - P.mouth[1]) < 0.2)[0]; if (m) { P.mouth[0] = m[0] * 0.7; P.mouth[1] = (P.mouth[1] + m[1] * 2) / 3; P.nose[1] = ey + (P.mouth[1] - ey) * 0.46; P.nose[0] = P.mouth[0] * 0.5; }
  return { at, P, found: [!!l, !!r, !!m], sure: !!(l || r), n: best[4] };
}
