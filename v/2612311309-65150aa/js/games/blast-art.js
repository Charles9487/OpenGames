// 爆破戰的圖：都是 SVG，第一次畫的時候 live.js 會存成點陣，之後每格只是貼圖
import { img, draw, dpr } from '../live.js';
import { baked } from '../fx.js';

const INK = '#2c2145', hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** 顏色調亮（k > 0）或調暗（k < 0） */
export const tone = (c, k) => '#' + hex(c).map((v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, '0')).join('');
const shine = (id, a, b, x = 0.35, y = 0.25, r = 0.85) => `<radialGradient id="${id}" cx="${x}" cy="${y}" r="${r}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
const down = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

export const FLOOR = [['#ffe6f1', '#ffd3e5', '#7a74d8'], ['#ebe4ff', '#dbd0ff', '#5b86b5'], ['#e2f7cd', '#cfeeb5', '#3f9c97'], ['#e8edf6', '#d5dcea', '#6c7fa8'], ['#ffe9cb', '#ffd9a8', '#4f8fc0']];
export const TILE = (c) => `<rect width="100" height="100" fill="${c}"/><rect x="5" y="5" width="90" height="90" rx="16" fill="#fff" opacity=".26"/><path d="M14 40V26q0-12 12-12h14" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".7"/><path d="M86 62v12q0 12-12 12H62" stroke="${tone(c, -0.22)}" stroke-width="4" stroke-linecap="round" fill="none" opacity=".45"/>`;
export const WALL = (c) => `<defs>${down('a', tone(c, 0.3), c)}${down('b', tone(c, -0.32), tone(c, -0.55))}</defs><rect x="1" y="4" width="98" height="95" rx="20" fill="url(#b)"/><rect x="1" y="1" width="98" height="80" rx="20" fill="url(#a)"/><rect x="11" y="10" width="78" height="60" rx="13" fill="${tone(c, 0.14)}"/><path d="M20 34V28q0-9 9-9h26" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".75"/><circle cx="70" cy="19.500" r="3.500" fill="#fff" opacity=".75"/><path d="M80 44v10q0 8-8 8H58" stroke="${tone(c, -0.25)}" stroke-width="5" stroke-linecap="round" fill="none" opacity=".6"/>`;
export const BOX = `<defs>${down('a', '#f6b865', '#dd8c38')}</defs><rect x="4" y="6" width="92" height="91" rx="15" fill="#7e3f17"/><rect x="4" y="3" width="92" height="82" rx="15" fill="url(#a)"/><path d="M8 30H92M8 57H92" stroke="#b9702b" stroke-width="4"/><path d="M20 15q14 5 30 0M54 43q14-5 28 0M18 70q16 5 32 0" stroke="#c98240" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M17 13L83 76M83 13L17 76" stroke="#7e3f17" stroke-width="17" stroke-linecap="round" opacity=".35"/><path d="M17 11L83 74M83 11L17 74" stroke="#ffcf85" stroke-width="12" stroke-linecap="round"/><path d="M17 11L83 74M83 11L17 74" stroke="#e8a04c" stroke-width="5" stroke-linecap="round"/><g fill="#8a4a1d"><circle cx="17" cy="12" r="4"/><circle cx="83" cy="12" r="4"/><circle cx="17" cy="74" r="4"/><circle cx="83" cy="74" r="4"/><circle cx="50" cy="43" r="5"/></g><path d="M14 9q4-3 12-3h40" stroke="#fff" stroke-width="3.500" stroke-linecap="round" fill="none" opacity=".6"/>`;
export const BUSH = `<defs>${down('a', '#8be07a', '#3fae58')}</defs><path d="M5 95c-9-28 3-45 17-43-3-22 19-33 29-20 13-15 33-1 29 19 15 0 23 22 15 44z" fill="#23753d"/><path d="M12 93c-5-19 4-32 16-30 0-15 17-22 25-11 11-10 25 0 21 15 11 0 17 14 12 26z" fill="url(#a)"/><path d="M29 72q-1-11 9-13M53 62q1-8 10-7M65 82q9-2 10-9M37 86q-8 0-9-6" stroke="#dcffcf" stroke-width="4.500" stroke-linecap="round" fill="none" opacity=".75"/><g><circle cx="46" cy="74" r="5" fill="#ff7aa8"/><circle cx="46" cy="74" r="2" fill="#fff3b0"/><circle cx="73" cy="71" r="4" fill="#fff"/><circle cx="73" cy="71" r="1.700" fill="#ffd23f"/></g>`;
/** 道具外面的泡泡 */
export const BUB = `<defs>${shine('a', '#ffffff', '#e9f3ff', 0.4, 0.3)}</defs><circle cx="50" cy="50" r="46" fill="url(#a)"/><circle cx="50" cy="50" r="45" fill="none" stroke="#9fc4ea" stroke-width="5"/><path d="M17 42q5-20 24-25" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/>`;
/** 果凍彈 */
export const BALL = (c, big) => `<defs>${shine('a', tone(c, 0.45), tone(c, -0.12))}</defs><path d="M62 17q3-13 17-12" stroke="#5a4a3a" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="46" y="8" width="20" height="13" rx="4" transform="rotate(16 56 14)" fill="${tone(c, -0.45)}"/><circle cx="50" cy="55" r="40" fill="url(#a)" stroke="${big ? '#ffd23f' : INK}" stroke-width="${big ? 8 : 5.5}"/><path d="M22 76a37 37 0 0 0 56 0q-28 13-56 0z" fill="${tone(c, -0.35)}" opacity=".5"/><ellipse cx="35" cy="38" rx="11" ry="8" transform="rotate(-32 35 38)" fill="#fff" opacity=".95"/><circle cx="25" cy="52" r="4" fill="#fff" opacity=".8"/><g fill="#fff" opacity=".35"><circle cx="62" cy="62" r="5"/><circle cx="50" cy="72" r="3.500"/><circle cx="70" cy="48" r="3"/></g>${big ? '<path d="M50 40v30M35 55h30" stroke="#fff" stroke-width="9" stroke-linecap="round"/>' : ''}`;
const LOBE = 'M50 1c11 0 12 9 21 8s17-7 24 3-2 15-1 23 7 9 6 17-9 10-8 18 5 16-4 23-15 0-22 2-9 6-16 6-10-7-18-6-17 4-23-4 1-15 1-23-9-10-9-17 9-10 9-18S3 16 12 8s14 2 21 1S39 1 50 1z';
/** 噴出來的果凍，一格一團 */
export const SPLAT = (c) => `<defs>${shine('a', '#ffffff', c, 0.5, 0.5, 0.62)}</defs><path d="${LOBE}" fill="${tone(c, -0.18)}"/><path d="${LOBE}" transform="translate(7 5) scale(.86)" fill="url(#a)"/><g fill="#fff"><ellipse cx="29" cy="25" rx="8" ry="5" transform="rotate(-35 29 25)"/><circle cx="75" cy="33" r="4"/><circle cx="68" cy="74" r="5" opacity=".7"/></g>`;
/** 爆炸後留在地上的果凍漬 */
export const STAIN = (c) => `<path d="${LOBE}" transform="translate(14 14) scale(.72)" fill="${c}"/><g fill="${c}"><circle cx="12" cy="30" r="6"/><circle cx="88" cy="64" r="7"/><circle cx="30" cy="91" r="5"/></g><path d="M34 34q7-9 18-9" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>`;

const RAGE = ['#8a4df0', '#c03ac4', '#f0344c'];
const EYES = {
  0: (s) => `<ellipse cx="35" cy="${58 + s}" rx="9" ry="${9 - s * 1.5}" fill="#fff"/><ellipse cx="65" cy="${58 + s}" rx="9" ry="${9 - s * 1.5}" fill="#fff"/><circle cx="37" cy="59.500" r="${4.6 - s * 0.6}" fill="#1c0d3b"/><circle cx="63" cy="59.500" r="${4.6 - s * 0.6}" fill="#1c0d3b"/><path d="M22 ${46 - s * 2}L43 ${51 + s * 2.5}M78 ${46 - s * 2}L57 ${51 + s * 2.5}" stroke="#2b0f5c" stroke-width="${5 + s}" stroke-linecap="round"/>`,
  1: () => '<path d="M27 52l13 6-13 6M73 52l-13 6 13 6" stroke="#2b0f5c" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  3: () => '<path d="M29 52l12 12M41 52L29 64M59 52l12 12M71 52L59 64" stroke="#2b0f5c" stroke-width="5" stroke-linecap="round"/>',
};
const MOUTH = {
  0: (s) => (s ? `<path d="M${33 - s * 2} 82Q50 ${68 - s * 2} ${67 + s * 2} 82Q50 ${86 + s * 2} ${33 - s * 2} 82z" fill="#2b0f5c" stroke="#2b0f5c" stroke-width="4" stroke-linejoin="round"/><path d="M39 78l4 6 5-7 5 7 5-7 4 5" fill="none" stroke="#fff" stroke-width="3.500" stroke-linejoin="round"/>` : '<path d="M36 78q14-10 28 0" stroke="#2b0f5c" stroke-width="5" fill="none" stroke-linecap="round"/>'),
  1: () => '<ellipse cx="50" cy="78" rx="8" ry="7" fill="#2b0f5c"/>', 2: () => '<ellipse cx="50" cy="79" rx="12" ry="9" fill="#2b0f5c"/><path d="M42 82q8-6 16 0" fill="#ff7a9c"/>', 3: () => '<path d="M34 79q5-6 10 0t11 0 11 0" stroke="#2b0f5c" stroke-width="5" fill="none" stroke-linecap="round"/>',
};
/** 果凍大王：s 是火氣 0 到 2；m 是 0 平常、1 鼓起來、2 被打到、3 被打倒 */
export const KING = (s, m) => {
  const c = m === 1 ? '#ff4d8d' : RAGE[s], f = m === 1 ? 6 : 0, tilt = [0, -5, 10][s];
  return `<defs>${shine('a', tone(c, m === 2 ? 0.8 : 0.42), tone(c, m === 2 ? 0.35 : -0.14), 0.36, 0.2, 0.95)}${down('g', '#ffe27a', '#f2a81d')}</defs><path d="M${10 - f} 93C${2 - f} 50 22 25 50 25s${48 + f} 25 ${40 + f} 68q-6 7-14 1-7 7-15 1-7 6-14 0-8 7-16 0-7 6-${21 + f * 2}-2z" fill="url(#a)" stroke="#33125f" stroke-width="4" stroke-linejoin="round"/><path d="M20 60c2-13 8-21 17-25" stroke="#fff" stroke-opacity=".75" stroke-width="7" fill="none" stroke-linecap="round"/><g fill="#fff" opacity=".28"><circle cx="77" cy="74" r="5"/><circle cx="83" cy="62" r="3"/><circle cx="22" cy="82" r="4"/><circle cx="70" cy="86" r="3"/></g>
  <g transform="rotate(${tilt} 50 28)"><path d="M27 31L22 6l15 11L50-1l13 18L78 6l-5 25q-23-9-46 0z" fill="url(#g)" stroke="#8f5a00" stroke-width="3.500" stroke-linejoin="round"/><path d="M29 27q21-8 42 0" stroke="#fff6c9" stroke-width="2.500" fill="none" opacity=".8"/><circle cx="50" cy="17" r="4.500" fill="#ff2f6e"/><circle cx="33" cy="21" r="3" fill="#37c6ff"/><circle cx="67" cy="21" r="3" fill="#37c6ff"/>${s > 0 ? '<path d="M60 9l4 6-5 4 4 7" stroke="#8f5a00" stroke-width="2.500" fill="none"/>' : ''}</g>
  ${(EYES[m === 2 ? 1 : m] || EYES[0])(s)}${MOUTH[m](s)}${s > 0 ? '<g transform="rotate(-28 24 70)"><rect x="13" y="66" width="22" height="9" rx="4" fill="#ffe3c2" stroke="#b98a5c" stroke-width="1.500"/><rect x="20" y="66" width="8" height="9" fill="#f3c79a"/></g>' : ''}${s > 1 ? '<path d="M72 34q5 3 4 8M84 36q-6 2-5 7M73 47q4-3 9 0" stroke="#7d0018" stroke-width="3.500" fill="none" stroke-linecap="round"/><path d="M84 70l-7 5 5 4-6 6" stroke="#5c0a1c" stroke-width="3" fill="none"/>' : ''}`;
};
export const kingImg = (s, m) => img(KING(s, m), '0 -6 100 106', 320);

/** 淹水：一格一張小圖（四種浪輪流），只有岸邊的泡沫每格重畫。cells 是淹掉的格子 */
const wave = (T, n) => baked('sea' + n, T + 1, T + 1, (g) => {
  g.fillStyle = '#1fb489'; g.fillRect(0, 0, T + 1, T + 1); const q = Math.sin((n / 6) * Math.PI * 2), z = T * (0.16 + 0.05 * q); g.lineCap = 'round'; g.lineWidth = T * 0.055;
  for (const [c, d] of [['#14946f', 0.05], ['#8ff0cd', 0]]) { g.strokeStyle = c; g.beginPath(); g.moveTo(z, T * (0.36 + 0.05 * q + d)); g.quadraticCurveTo(T * 0.38, T * (0.24 + 0.05 * q + d), T * 0.6, T * (0.36 + 0.05 * q + d)); if (n % 2) { g.moveTo(T * 0.56, T * (0.76 - 0.05 * q + d)); g.quadraticCurveTo(T * 0.7, T * (0.67 - 0.05 * q + d), T * 0.86, T * (0.76 - 0.05 * q + d)); } g.stroke(); }
});
export function sea(g, cells, W, H, T, t, memo) {
  if (!cells.size) return; const k = cells.size + '/' + T;
  if (memo.k !== k) { memo.k = k; const e = (memo.e = []); for (const i of cells) { const x = i % W, y = Math.floor(i / W); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < W && b < H && !cells.has(b * W + a)) e.push([x, y, dx, dy]); } } }
  const s = Math.floor(t / 170), d = dpr(), c = (memo.c ??= document.createElement('canvas')); // 海面存成一張，每 0.17 秒才更新
  if (memo.s !== s + k + d) { memo.s = s + k + d; const w = Math.ceil(W * T * d), h = Math.ceil(H * T * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const q = c.getContext('2d'); q.setTransform(d, 0, 0, d, 0, 0); for (const i of cells) q.drawImage(wave(T, (s + i * 5) % 6), (i % W) * T, Math.floor(i / W) * T, T + 1, T + 1); }
  g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, c.width / d, c.height / d); g.imageSmoothingEnabled = true;
  g.lineCap = 'round'; g.beginPath(); for (const [x, y, dx, dy] of memo.e) { const cx = (x + 0.5 + dx * 0.52) * T, cy = (y + 0.5 + dy * 0.52) * T, s = Math.sin(t / 240 + (x + y) * 2) * T * 0.07; if (dx) { g.moveTo(cx, y * T); g.quadraticCurveTo(cx + s, (y + 0.5) * T, cx, (y + 1) * T); } else { g.moveTo(x * T, cy); g.quadraticCurveTo((x + 0.5) * T, cy + s, (x + 1) * T, cy); } } g.strokeStyle = '#e6fff5'; g.lineWidth = T * 0.11; g.stroke();
}
/** 腳邊的水圈 */
export function ripple(g, x, y, T, t, run) {
  g.strokeStyle = '#ffffffb8'; g.lineWidth = Math.max(1.2, T * 0.035); for (let i = 0; i < 2; i++) { const k = ((t / (run ? 420 : 1100)) + i / 2) % 1; g.globalAlpha = 1 - k; g.beginPath(); g.ellipse(x, y, T * (0.24 + 0.34 * k), T * (0.08 + 0.12 * k), 0, 0, 7); g.stroke(); } g.globalAlpha = 1;
}
export { draw, img };
