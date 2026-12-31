// 躲貓貓的三個場地和幾何計算：射線、碰撞、看不看得到。純邏輯，規則、畫面、電腦玩家共用。
// 座標：x 0→W、z 0→D、y 向上，單位公尺。方塊用「中心 x、底部 y、中心 z、寬、高、深」。
export const EYE = 1.2, RAD = 0.27;
/** 形狀。a、b：貼著的面上的半寬、半高；h：凸出來多少；k：方不方（0 圓、1 方）；e：邊緣多銳利（越小越方） */
export const SHAPES = [{ n: '圓的' }, { n: '方的' }, { n: '長的' }, { n: '扁的' }];
const DIM = [{ a: 0.32, b: 0.32, h: 0.44, k: 0, e: 1 }, { a: 0.3, b: 0.3, h: 0.46, k: 0.9, e: 0.22 }, { a: 0.17, b: 0.56, h: 0.2, k: 0.25, e: 0.55 }, { a: 0.42, b: 0.42, h: 0.055, k: 0.8, e: 0.35 }], TALL = { a: 0.19, b: 0.19, h: 0.95, k: 0.1, e: 0.3 };
export const dims = (s) => (s.sh === 2 && Math.abs(s.n[1]) > 0.7 ? TALL : DIM[s.sh] || DIM[0]);

const B = (x, y, z, w, h, d, m, o) => ({ k: 'b', x, y, z, w, h, d, m, ...o }), C = (x, y, z, r, h, m, o) => ({ k: 'c', x, y, z, r, h, m, ...o }), S = (x, y, z, r, m, o) => ({ k: 's', x, y, z, r, m, ...o });
/** 四隻腳的桌子 */
const table = (x, z, w, h, d, top, leg) => [B(x, h - 0.06, z, w, 0.06, d, top), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => B(x + i * (w / 2 - 0.06), 0, z + j * (d / 2 - 0.06), 0.07, h - 0.06, 0.07, leg))];
const stool = (x, z, t) => [C(x, 0, z, 0.13, 0.38, 'plastic', { t }), C(x, 0.38, z, 0.18, 0.05, 'plastic', { t })];
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat();

export const MAPS = [
  { // 柑仔店
    n: '柑仔店', W: 9.4, D: 7, H: 2.8, wall: 'shopwall', floor: 'shopfloor', ceil: 'planks', amb: [0.5, 0.5, 0.53], lamps: [{ p: [3, 2.55, 2.4], c: [1, 0.86, 0.62], i: 1 }, { p: [6.8, 2.55, 4.4], c: [1, 0.86, 0.62], i: 0.95 }], spawn: [4.7, 6.2],
    P: [
      B(1.75, 0, 0.21, 2.5, 2, 0.4, 'wood', { front: 'cans' }), B(4.55, 0, 0.21, 2.5, 2, 0.4, 'wood', { front: 'snacks' }), // 靠牆的貨架
      B(4.5, 0, 3.3, 2.5, 1.15, 0.7, 'wood', { front: 'snacks', back: 'cans' }), B(3.6, 1.15, 3.3, 0.55, 0.4, 0.5, 'carton'), B(4.35, 1.15, 3.3, 0.5, 0.34, 0.45, 'carton', { t: '#ffe6c4' }), C(5.3, 1.15, 3.3, 0.16, 0.36, 'tin'), // 中間的貨架
      B(8.35, 0, 2.1, 0.75, 0.92, 2.3, 'wood', { left: 'counter' }), B(8.4, 0.92, 1.35, 0.42, 0.34, 0.42, 'metal', { t: '#8fb7a6' }), ...[1.95, 2.3, 2.65].map((z, i) => C(8.25, 0.92, z, 0.14, 0.3, 'candy', { t: ['#ffffff', '#ffe0ee', '#e4f6ff'][i] })),
      B(1.1, 0, 5.9, 1.7, 0.88, 0.85, 'freezer', { top: 'glass' }), // 冰櫃
      B(8.75, 0, 5.05, 0.6, 0.55, 0.6, 'carton'), B(8.75, 0, 5.75, 0.62, 0.6, 0.6, 'carton', { t: '#ffe9c9' }), B(8.75, 0.6, 5.7, 0.55, 0.5, 0.52, 'carton', { t: '#f6d2a4' }), B(8.0, 0, 5.85, 0.58, 0.56, 0.56, 'carton'), B(8.7, 0, 6.5, 0.62, 0.55, 0.55, 'carton'), // 紙箱
      B(0.62, 0, 2.6, 1.0, 0.18, 1.3, 'planks'), S(0.42, 0.44, 2.3, 0.27, 'melon'), S(0.92, 0.42, 2.42, 0.25, 'melon'), S(0.45, 0.43, 2.88, 0.26, 'melon'), S(0.94, 0.44, 2.95, 0.27, 'melon'), S(0.68, 0.82, 2.62, 0.25, 'melon'), // 西瓜
      B(0.45, 0, 4.2, 0.62, 0.32, 0.85, 'sack'), B(0.45, 0.32, 4.15, 0.6, 0.3, 0.8, 'sack', { t: '#f4e6cf' }), B(0.5, 0, 4.98, 0.6, 0.3, 0.5, 'sack'),
      C(6.5, 0, 0.42, 0.29, 0.84, 'drum'), C(7.15, 0, 0.42, 0.29, 0.84, 'drum', { t: '#ffd7a0' }), C(6.5, 0.84, 0.42, 0.17, 0.4, 'tin', { t: '#ffb9a6' }),
      B(2.7, 0, 6.68, 0.46, 0.3, 0.36, 'crate', { t: '#ff6a5a' }), B(2.7, 0.3, 6.68, 0.46, 0.3, 0.36, 'crate', { t: '#ffd34d' }), B(3.22, 0, 6.68, 0.46, 0.3, 0.36, 'crate', { t: '#5fb6ff' }),
      ...stool(6.9, 2.6, '#ff5c4d'), ...stool(6.5, 5.2, '#5fb6ff'), C(6.2, 0, 6.6, 0.16, 0.7, 'plastic', { t: '#ff5c4d' }), S(6.2, 0.9, 6.6, 0.24, 'gum'), // 扭蛋機
      B(4.7, 0, 6.98, 1.7, 2.1, 0.03, 'door'), B(0.015, 1.25, 1.1, 0.03, 0.85, 0.62, 'poster1'), B(0.015, 1.2, 3.7, 0.03, 0.85, 0.62, 'poster2'), B(0.015, 1.3, 5.6, 0.03, 0.7, 0.9, 'poster3'), B(9.385, 1.25, 4.2, 0.03, 0.85, 0.62, 'poster2'), B(9.385, 1.3, 2.1, 0.03, 0.75, 1, 'poster3'), B(7.4, 1.25, 6.985, 0.62, 0.85, 0.03, 'poster1'), B(7.5, 1.45, 0.015, 0.95, 0.72, 0.03, 'poster3'),
      S(8.1, 2.45, 0.5, 0.22, 'ball', { t: '#ff6a5a' }), S(8.55, 2.42, 0.55, 0.23, 'ball', { t: '#5fb6ff' }), S(8.35, 2.1, 0.5, 0.22, 'ball', { t: '#ffd34d' }), // 掛著賣的皮球
    ],
  },
  { // 阿嬤家
    n: '阿嬤家', W: 11, D: 8, H: 2.8, wall: 'homewall', floor: 'terrazzo', ceil: 'white', amb: [0.52, 0.5, 0.5], lamps: [{ p: [3.4, 2.5, 3.8], c: [1, 0.88, 0.66], i: 1.05 }, { p: [9, 2.5, 4], c: [0.86, 0.95, 1], i: 0.95 }], spawn: [5.4, 7.2],
    P: [
      B(6.9, 0, 1.45, 0.14, 2.8, 2.9, 'homewall2'), B(6.9, 0, 6.55, 0.14, 2.8, 2.9, 'homewall2'), // 客廳和廚房中間的牆
      B(3.3, 0, 3.7, 3, 0.012, 2.1, 'rug'),
      B(3.2, 0, 0.5, 2.4, 0.42, 0.85, 'floral'), B(3.2, 0.42, 0.18, 2.4, 0.5, 0.24, 'floral'), B(1.9, 0, 0.5, 0.2, 0.62, 0.85, 'wood'), B(4.5, 0, 0.5, 0.2, 0.62, 0.85, 'wood'), B(2.5, 0.42, 0.46, 0.4, 0.36, 0.16, 'cushion'), B(3.9, 0.42, 0.46, 0.4, 0.36, 0.16, 'cushion', { t: '#bfe3ff' }), // 花布沙發
      ...table(3.3, 3.6, 1.35, 0.44, 0.72, 'wood', 'wood'), C(3.0, 0.44, 3.55, 0.09, 0.3, 'tin', { t: '#ff9a8a' }), C(3.6, 0.44, 3.7, 0.17, 0.05, 'metal'),
      B(1.0, 0, 5.4, 0.5, 0.52, 1.7, 'wood', { right: 'drawer' }), B(1.0, 0.52, 5.4, 0.46, 0.58, 0.74, 'tvbody', { right: 'tv' }), C(1.0, 0.52, 6.05, 0.1, 0.3, 'vase'), // 電視櫃
      B(0.3, 0, 2.2, 0.5, 2.1, 1.5, 'wood', { right: 'cabinet' }),
      B(1.05, 0, 7.55, 1.5, 0.75, 0.6, 'wood', { back: 'drawer' }), S(0.62, 0.94, 7.55, 0.2, 'ball', { t: '#ffd9a6' }), B(1.35, 0.75, 7.55, 0.5, 0.3, 0.34, 'tin2'),
      C(6.35, 0, 0.55, 0.2, 0.36, 'clay'), S(6.35, 0.72, 0.55, 0.38, 'leaf'), C(6.4, 0, 7.45, 0.2, 0.36, 'clay'), S(6.4, 0.72, 7.45, 0.38, 'leaf'), C(5.65, 0, 0.42, 0.15, 0.28, 'clay'), S(5.65, 0.48, 0.42, 0.24, 'leaf', { t: '#d8ff9a' }),
      ...table(4.9, 5.5, 0.92, 0.66, 0.92, 'mahjong', 'wood'), ...stool(4.15, 5.5, '#ff5c4d'), ...stool(5.65, 5.5, '#ff5c4d'), ...stool(4.9, 4.75, '#5fb6ff'), // 麻將桌
      B(10.65, 0, 1.0, 0.66, 1.7, 0.7, 'fridge', { left: 'fridge2' }), B(10.66, 0, 3.6, 0.62, 0.84, 3.3, 'kitchen', { top: 'metal' }), B(10.68, 0.84, 2.7, 0.44, 0.12, 0.62, 'metal'), C(10.66, 0.96, 2.7, 0.21, 0.13, 'wok'), C(10.66, 0.84, 3.7, 0.18, 0.28, 'cooker'), C(10.66, 0.84, 4.5, 0.12, 0.3, 'tin', { t: '#a9e4b4' }), B(10.8, 1.55, 3.6, 0.36, 0.6, 2.4, 'wood', { left: 'drawer' }),
      C(8.05, 0, 0.5, 0.3, 0.8, 'plastic', { t: '#5fb6ff' }), C(8.8, 0, 0.45, 0.24, 0.55, 'plastic', { t: '#ff8fb4' }), B(9.5, 0, 0.35, 0.5, 0.5, 0.5, 'carton'),
      ...table(8.7, 5.9, 1.5, 0.72, 0.85, 'wood', 'wood'), ...stool(8.3, 6.75, '#ffd34d'), ...stool(9.2, 6.75, '#ffd34d'), ...stool(8.7, 5.1, '#ffd34d'), C(8.7, 0.72, 5.9, 0.24, 0.12, 'bowl'), B(7.25, 0, 7.5, 0.5, 0.9, 0.8, 'sack'),
      C(10.55, 0, 7.45, 0.26, 0.7, 'gas'), C(10.0, 0, 7.6, 0.2, 0.42, 'plastic', { t: '#7be0a4' }),
      B(5.4, 0, 7.985, 1.1, 2.1, 0.03, 'door2'), B(5.35, 1.15, 0.015, 1, 1.1, 0.03, 'window'), B(0.015, 1.2, 4.0, 0.03, 0.8, 0.56, 'calendar'), B(3.2, 1.45, 0.015, 1.5, 0.7, 0.03, 'photo'), B(0.015, 1.35, 5.4, 0.03, 0.7, 1.3, 'photo'), B(3.4, 1.2, 7.985, 1.4, 1, 0.03, 'window'), B(9.3, 1.2, 7.985, 1.4, 1, 0.03, 'window'), B(6.82, 1.3, 1.6, 0.02, 0.8, 0.56, 'calendar'), B(6.98, 1.25, 6.4, 0.02, 0.85, 0.62, 'poster2'), B(6.98, 1.25, 1.4, 0.02, 0.7, 1.0, 'photo'),
    ],
  },
  { // 夜市
    n: '夜市', W: 12.6, D: 8.6, H: 3.3, wall: 'streetwall', floor: 'asphalt', ceil: 'nightsky', amb: [0.5, 0.48, 0.62], lamps: [{ p: [2.6, 2.7, 2.6], c: [1, 0.72, 0.5], i: 1.1 }, { p: [9.6, 2.7, 2.4], c: [1, 0.6, 0.8], i: 0.95 }, { p: [6.4, 2.8, 6.2], c: [0.6, 0.85, 1], i: 0.95 }], spawn: [6.3, 7.8],
    P: [
      B(2.4, 0, 1.6, 3.2, 0.78, 0.5, 'stripe'), B(2.4, 0.5, 0.03, 3.2, 2, 0.06, 'balloons'), S(0.55, 2.2, 0.3, 0.24, 'ball', { t: '#ff6a8a' }), S(4.25, 2.3, 0.3, 0.25, 'ball', { t: '#5fd0ff' }), S(4.5, 1.8, 0.28, 0.22, 'ball', { t: '#ffd34d' }), S(0.4, 1.65, 0.28, 0.22, 'ball', { t: '#8ce07a' }), // 射氣球
      B(5.9, 0, 0.42, 0.8, 1.9, 0.78, 'clawside', { front: 'claw' }), B(6.75, 0, 0.42, 0.8, 1.9, 0.78, 'clawside', { front: 'claw', t: '#d9f0ff' }), B(7.6, 0, 0.42, 0.8, 1.9, 0.78, 'clawside', { front: 'claw', t: '#ffe3f0' }), // 夾娃娃機
      B(10.6, 0, 1.5, 2.2, 0.9, 0.85, 'metal', { front: 'menu', back: 'menu' }), B(10.6, 2.15, 1.35, 2.6, 0.14, 1.5, 'stripe'), C(9.5, 0, 0.85, 0.04, 2.15, 'metal'), C(11.7, 0, 0.85, 0.04, 2.15, 'metal'), C(10.1, 0.9, 1.5, 0.22, 0.24, 'wok'), C(10.75, 0.9, 1.45, 0.17, 0.3, 'tin'), B(11.3, 0.9, 1.5, 0.4, 0.26, 0.4, 'crate', { t: '#ff6a5a' }), // 小吃攤
      ...[9.6, 10.27, 10.93, 11.6].map((x) => S(x, 1.98, 2.0, 0.15, 'lantern')),
      B(2.1, 0, 4.9, 2.4, 0.46, 1.4, 'stripe', { top: 'felt' }), ...many(8, (i) => C(1.25 + (i % 4) * 0.55, 0.46, 4.6 + (i >> 2) * 0.55, 0.075, 0.32, 'bottle', { t: ['#8ce07a', '#ffd34d', '#ff8fb4', '#5fd0ff'][(i * 3) % 4] })), // 套圈圈
      B(7.1, 0, 4.2, 2.2, 0.42, 1.25, 'plastic', { t: '#4f9fe8', top: 'pond' }), // 撈魚
      C(4.6, 0, 3.4, 0.2, 3.3, 'pole'), C(9.6, 0, 5.3, 0.2, 3.3, 'pole'),
      ...table(10.9, 5.0, 1.0, 0.68, 0.8, 'metal', 'metal'), ...stool(10.2, 5.0, '#ff5c4d'), ...stool(11.6, 5.0, '#ff5c4d'), ...stool(10.9, 5.75, '#ff5c4d'),
      B(12.25, 0, 3.4, 0.56, 0.55, 0.6, 'carton'), B(12.25, 0.55, 3.4, 0.5, 0.5, 0.52, 'carton', { t: '#ffe6c4' }), B(12.25, 0, 4.05, 0.58, 0.6, 0.56, 'carton', { t: '#f6d2a4' }), C(12.2, 0, 6.6, 0.28, 0.84, 'drum'), C(12.2, 0, 7.25, 0.28, 0.84, 'drum', { t: '#ffb9a6' }), C(11.55, 0, 7.1, 0.22, 0.75, 'gas'), S(12.1, 0.26, 7.95, 0.3, 'bag'), S(11.6, 0.24, 8.1, 0.27, 'bag'),
      B(0.42, 0, 6.9, 0.62, 0.6, 0.6, 'crate', { t: '#5fb6ff' }), B(0.42, 0.6, 6.9, 0.6, 0.32, 0.55, 'crate', { t: '#ffd34d' }), B(0.42, 0, 7.6, 0.62, 0.34, 0.6, 'crate', { t: '#ff6a5a' }), ...stool(1.2, 7.9, '#ff5c4d'), S(0.45, 1.18, 7.0, 0.24, 'ball', { t: '#ff9a5a' }),
      B(9.1, 0, 7.15, 1.7, 0.86, 0.75, 'crate', { t: '#ffd34d', top: 'metal' }), C(8.65, 0.86, 7.15, 0.2, 0.3, 'cooker'), B(9.45, 0.86, 7.15, 0.55, 0.32, 0.4, 'carton'), ...stool(8.2, 6.35, '#5fb6ff'), ...stool(9.6, 6.3, '#5fb6ff'), // 飲料攤
      B(4.55, 0, 6.55, 0.62, 0.5, 0.62, 'carton'), B(4.55, 0.5, 6.55, 0.5, 0.42, 0.5, 'crate', { t: '#ff6a5a' }), S(5.15, 0.26, 6.35, 0.27, 'gum'),
      B(3.6, 0, 8.3, 1.8, 1.05, 0.45, 'wood', { back: 'snacks' }), B(3.2, 1.05, 8.3, 0.4, 0.36, 0.3, 'carton'),
      B(0.015, 1.1, 2.9, 0.03, 1.5, 0.55, 'banner1'), B(0.015, 1.1, 4.0, 0.03, 1.5, 0.55, 'banner2'), B(0.015, 1.2, 5.4, 0.03, 0.85, 0.62, 'poster2'), B(12.585, 1.2, 2.2, 0.03, 0.85, 0.62, 'poster1'), B(12.585, 1.1, 5.4, 0.03, 1.5, 0.55, 'banner1'), B(8.9, 0.9, 0.015, 0.55, 1.5, 0.03, 'banner2'), B(6.3, 0, 8.585, 2, 2.2, 0.03, 'gate'), B(9.6, 1.0, 8.585, 1.8, 1.0, 0.03, 'neon'), B(1.6, 1.4, 8.585, 1.2, 0.9, 0.03, 'poster3'),
    ],
  },
];

const { sqrt, abs, min, max, sin, cos, hypot } = Math;
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => hypot(a[0], a[1], a[2]), norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** 往哪裡看。yaw 0 是 +z */
export const look = (yaw, pitch = 0) => [sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)];

/** 射線打到一個物體：回傳距離，沒打到是 Infinity。out 有給就填法線 */
function hit(q, o, d, out) {
  if (q.k === 'b') { // 每秒會算上萬次，所以攤開來寫，不建新陣列
    const w = q.w / 2, e = q.d / 2; let a = -Infinity, b = Infinity, ax = 0, s = 0, t1, t2;
    if (abs(d[0]) < 1e-9) { if (o[0] < q.x - w || o[0] > q.x + w) return Infinity; } else { t1 = (q.x - w - o[0]) / d[0]; t2 = (q.x + w - o[0]) / d[0]; if (d[0] > 0) { a = t1; b = t2; s = -1; } else { a = t2; b = t1; s = 1; } }
    if (abs(d[2]) < 1e-9) { if (o[2] < q.z - e || o[2] > q.z + e) return Infinity; } else { t1 = (q.z - e - o[2]) / d[2]; t2 = (q.z + e - o[2]) / d[2]; if (d[2] < 0) { const t = t1; t1 = t2; t2 = t; } if (t1 > a) { a = t1; ax = 2; s = d[2] > 0 ? -1 : 1; } if (t2 < b) b = t2; }
    if (a > b || b <= 0) return Infinity;
    if (abs(d[1]) < 1e-9) { if (o[1] < q.y || o[1] > q.y + q.h) return Infinity; } else { t1 = (q.y - o[1]) / d[1]; t2 = (q.y + q.h - o[1]) / d[1]; if (d[1] < 0) { const t = t1; t1 = t2; t2 = t; } if (t1 > a) { a = t1; ax = 1; s = d[1] > 0 ? -1 : 1; } if (t2 < b) b = t2; }
    if (a > b || a <= 1e-5) return Infinity; if (out) { out[0] = out[1] = out[2] = 0; out[ax] = s; } return a;
  }
  if (q.k === 's') { const x = o[0] - q.x, y = o[1] - q.y, z = o[2] - q.z, b = x * d[0] + y * d[1] + z * d[2], D = b * b - (x * x + y * y + z * z - q.r * q.r); if (D < 0) return Infinity; const t = -b - sqrt(D); if (t <= 1e-5) return Infinity; if (out) { out[0] = (x + d[0] * t) / q.r; out[1] = (y + d[1] * t) / q.r; out[2] = (z + d[2] * t) / q.r; } return t; }
  const x = o[0] - q.x, z = o[2] - q.z, A = d[0] * d[0] + d[2] * d[2]; let best = Infinity;
  if (A > 1e-9) { const b = x * d[0] + z * d[2], D = b * b - A * (x * x + z * z - q.r * q.r); if (D > 0) { const t = (-b - sqrt(D)) / A, y = o[1] + d[1] * t; if (t > 1e-5 && y >= q.y && y <= q.y + q.h) { best = t; if (out) { out[0] = (x + d[0] * t) / q.r; out[1] = 0; out[2] = (z + d[2] * t) / q.r; } } } }
  for (const s of [1, -1]) { if (d[1] * s >= -1e-9) continue; const t = ((s > 0 ? q.y + q.h : q.y) - o[1]) / d[1]; if (t > 1e-5 && t < best && (x + d[0] * t) ** 2 + (z + d[2] * t) ** 2 <= q.r * q.r) { best = t; if (out) { out[0] = out[2] = 0; out[1] = s; } } }
  return best;
}
/** 從 o 往 d（單位向量）看出去，最先碰到什麼：{ t, p, n, q }。q 沒有就是牆、地板、天花板 */
export function ray(M, o, d, far = 40) {
  let t = far, n = null, q = null; const S = [M.W, M.H, M.D], m = [0, 0, 0];
  for (let i = 0; i < 3; i++) { if (abs(d[i]) < 1e-9) continue; const u = ((d[i] > 0 ? S[i] : 0) - o[i]) / d[i]; if (u > 1e-5 && u < t) { t = u; n = [0, 0, 0]; n[i] = d[i] > 0 ? -1 : 1; } }
  for (const p of M.P) { const u = hit(p, o, d, m); if (u < t) { t = u; n = [...m]; q = p; } }
  return n && { t, p: add(o, d, t), n, q };
}
/** a 看不看得到 b（中間有沒有東西擋住） */
export function clear(M, a, b) { const v = sub(b, a), l = len(v), d = [v[0] / l, v[1] / l, v[2] / l]; for (const p of M.P) if (hit(p, a, d) < l - 0.02) return false; return true; }

/** 走路撞到東西就推開 */
export function slide(M, x, z, r = RAD) {
  for (let k = 0; k < 3; k++) for (const q of M.P) {
    const lo = q.k === 's' ? q.y - q.r : q.y, hi = q.k === 's' ? q.y + q.r : q.y + q.h; if (hi < 0.16 || lo > 1.25) continue;
    let nx = q.x, nz = q.z, R = r + (q.r || 0); if (q.k === 'b') { nx = max(q.x - q.w / 2, min(q.x + q.w / 2, x)); nz = max(q.z - q.d / 2, min(q.z + q.d / 2, z)); R = r; }
    let dx = x - nx, dz = z - nz, d = hypot(dx, dz); if (d >= R) continue;
    if (d < 1e-6) { const e = [[q.x - q.w / 2 - r - x, 0], [q.x + q.w / 2 + r - x, 0], [0, q.z - q.d / 2 - r - z], [0, q.z + q.d / 2 + r - z]].sort((a, b) => abs(a[0] + a[1]) - abs(b[0] + b[1]))[0]; if (q.k === 'b') { x += e[0]; z += e[1]; } else x += R; } else { x = nx + (dx / d) * R; z = nz + (dz / d) * R; }
  }
  return [max(r, min(M.W - r, x)), max(r, min(M.D - r, z))];
}

/* ---------- 黏在牆上的身體 ---------- */
/** 身體的座標軸：T 右、U 上、N 朝外 */
export function frame(s) { const N = s.n, u = abs(N[1]) > 0.9 ? norm(sub([0, 0, -1], N.map((v) => v * -N[2]))) : norm(sub([0, 1, 0], N.map((v) => v * N[1]))), t = cross(u, N), c = cos(s.r || 0), k = sin(s.r || 0); return { T: add(t.map((v) => v * c), u, k), U: add(u.map((v) => v * c), t, -k), N }; }
export const core = (s, k = 0.6) => add(s.p, s.n, dims(s).h * k);
/** 水球有沒有丟到身體：回傳距離。fat 是多寬容（公尺） */
export function struck(s, o, d, fat = 0.05) {
  const f = frame(s), D = dims(s), v = sub(o, s.p), O = [dot(v, f.T), dot(v, f.U), dot(v, f.N)], R = [dot(d, f.T), dot(d, f.U), dot(d, f.N)], t = hit({ k: 'b', x: 0, y: -D.b - fat, z: D.h / 2, w: (D.a + fat) * 2, h: (D.b + fat) * 2, d: D.h + fat * 2 }, O, R); return t;
}
/** 可以走的格子，半公尺一格 */
const grids = new Map();
export function grid(M) {
  let G = grids.get(M); if (G) return G; const w = Math.floor(M.W * 2), h = Math.floor(M.D * 2), ok = new Uint8Array(w * h), at = (i) => [((i % w) + 0.5) / 2, (Math.floor(i / w) + 0.5) / 2], cell = (x, z) => max(0, min(h - 1, Math.floor(z * 2))) * w + max(0, min(w - 1, Math.floor(x * 2)));
  for (let i = 0; i < w * h; i++) { const [x, z] = at(i), p = slide(M, x, z); ok[i] = hypot(p[0] - x, p[1] - z) < 0.06 ? 1 : 0; }
  // 只留從門口走得到的
  const seen = new Uint8Array(w * h), q = [cell(...M.spawn)]; seen[q[0]] = 1; for (let k = 0; k < q.length; k++) for (const j of near(q[k], w, h)) if (ok[j] && !seen[j]) { seen[j] = 1; q.push(j); }
  G = { w, h, ok: seen, at, cell, free: q }; grids.set(M, G); return G;
}
const near = (i, w, h) => { const x = i % w, o = []; if (x) o.push(i - 1); if (x < w - 1) o.push(i + 1); if (i >= w) o.push(i - w); if (i < w * (h - 1)) o.push(i + w); return o; };
/** 從 a 走到 b 的路，一格一格的座標 */
export function route(M, a, b) { const G = grid(M), s = G.cell(...a), e = G.cell(...b), from = new Int32Array(G.w * G.h).fill(-1), q = [e]; from[e] = e; for (let k = 0; k < q.length && from[s] < 0; k++) for (const j of near(q[k], G.w, G.h)) if (from[j] < 0 && (G.ok[j] || j === s)) { from[j] = q[k]; q.push(j); } if (from[s] < 0) return [b]; const o = []; for (let i = s; i !== e && o.length < 99; ) { i = from[i]; o.push(G.at(i)); } return o; }
/** 從多斜的角度還看得到：扁的要從正面看，凸出來的從旁邊、甚至從下面一點也看得到 */
const slant = (s) => { const h = dims(s).h; return h < 0.1 ? 0.1 : h < 0.25 ? 0 : -0.5; };
/** 有幾個站得到的位置看得到這裡。太少就是躲在誰都看不到的死角 */
export function seenFrom(M, s, stop = 99) { const c = core(s, 0.9), G = grid(M); let n = 0, a = slant(s); for (const i of G.free) { const [x, z] = G.at(i), v = [x - c[0], EYE - c[1], z - c[2]], l = len(v); if (l > 6.5 || dot(v, s.n) < l * a || !clear(M, c, [x, EYE, z])) continue; if (++n >= stop) break; } return n; }
export const NEED = 5;
/** 這個人（x, z, yaw, pitch）現在有沒有看著這個身體：0 沒有，越近越接近 1 */
export function gaze(M, s, [x, z, yaw, pitch = 0]) {
  const c = core(s, 0.9), v = [c[0] - x, c[1] - EYE, c[2] - z], l = len(v); if (l > 7.5 || -dot(v, s.n) < l * slant(s)) return 0; const f = look(yaw, pitch); if (dot(v, f) < l * 0.9) return 0;
  return clear(M, [x, EYE, z], c) ? max(0.2, min(1, 1.15 - l / 7)) : 0;
}
/** 身體後面是不是整片都貼著東西（四個角都有靠到） */
export function backed(M, s, k = 0.85) { const f = frame(s), D = dims(s), b = s.n.map((v) => -v); return [[1, 1], [1, -1], [-1, 1], [-1, -1]].every(([x, y]) => { const q = ray(M, add(add(add(s.p, f.T, x * D.a * k), f.U, y * D.b * k), s.n, 0.05), b, 0.2); return q && abs(q.t - 0.05) < 0.02; }); }
/** 隨便找一個能躲的地方（電腦玩家，或時間到還沒躲好的人） */
export function anySpot(M, rnd) {
  const G = grid(M); for (let k = 0; k < 60; k++) {
    const [x, z] = G.at(G.free[Math.floor(rnd() * G.free.length)]), h = ray(M, [x, EYE, z], look(rnd() * 6.283, (rnd() - 0.62) * 1.5), 5); if (!h || h.n[1] < -0.5 && rnd() < 0.8) continue;
    const m = h.q?.m, r = rnd(), sh = abs(h.n[1]) > 0.7 ? (r < 0.4 ? 3 : r < 0.65 ? 0 : r < 0.85 ? 1 : 2) : m === 'ball' || m === 'balloons' || m === 'melon' ? 0 : r < 0.55 ? 3 : r < 0.72 ? 0 : r < 0.88 ? 1 : 2;
    const s = { p: h.p, n: h.n, r: 0, sh }, D = dims(s); if (abs(h.n[1]) < 0.5) s.p = [s.p[0], max(D.b * 0.9, min(M.H - D.b, s.p[1])), s.p[2]]; if (sh === 3 && (h.q?.k === 's' || h.q?.k === 'c')) s.sh = 0; if (h.q?.k === 'b' && abs(h.n[1]) < 0.5 && (h.q.h < 0.5 || min(h.q.w, h.q.d) < 0.05 && h.q.h < 0.6)) continue; if (h.q?.k !== 's' && h.q?.k !== 'c' && rnd() < 0.94 && !backed(M, s, sh === 0 ? 0.6 : 0.85)) continue;
    if (seenFrom(M, s, NEED * 3) >= NEED * 3) return tidy(s);
  }
  return { p: [M.W / 2, 1.1, 0], n: [0, 0, 1], r: 0, sh: 3 };
}
export const tidy = (s) => ({ p: s.p.map((v) => +v.toFixed(3)), n: s.n.map((v) => +v.toFixed(3)), r: +(s.r || 0).toFixed(2), sh: s.sh });
