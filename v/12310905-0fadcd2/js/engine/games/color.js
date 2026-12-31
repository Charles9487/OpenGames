// 史萊姆變色：在屋裡找最接近的顏色拍下來。照片只在手機裡算，這裡只收色碼。
const TARGETS = [
  ['番茄紅', '#d8382f'], ['橘子橘', '#f08a24'], ['檸檬黃', '#f3d02f'], ['青菜綠', '#4f9a3c'], ['天空藍', '#5aa9e0'], ['牛仔藍', '#2f4f8f'],
  ['葡萄紫', '#7a4a9e'], ['草莓粉', '#f08aa8'], ['咖啡棕', '#7b4b2a'], ['抹茶綠', '#a9bf6a'], ['奶油白', '#f4ead2'], ['芝麻黑', '#26242a'],
];
const FIND = 35000, SHOW = 8000, TOTAL = 5;

export function lab(hex) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
  const c = Math.cbrt;
  const l = c(0.4122214708 * r + 0.5363325363 * g + 0.0514459945 * b);
  const m = c(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = c(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

/** 0–100。室內燈光主要影響明暗，所以亮度的權重放低。 */
export function match(a, b) {
  const x = lab(a), y = lab(b);
  const d = Math.sqrt(((x[0] - y[0]) * 0.55) ** 2 + (x[1] - y[1]) ** 2 + (x[2] - y[2]) ** 2);
  return Math.max(0, Math.round(100 * (1 - (d / 0.26) ** 0.85)));
}

function next(R, g) {
  g.round++;
  g.target = g.list[g.round - 1];
  g.shot = {}; g.phase = 'find';
  g.at = R.now() + 2500; g.until = g.at + FIND;
}
function close(R, g) {
  for (const [p, s] of Object.entries(g.shot)) { g.score[p] += s.pts; R.stat(p, 'color', s.pts, true); }
  g.phase = 'show'; g.until = R.now() + SHOW;
}
function maybe(R, g) {
  if (g.phase === 'find' && g.ps.filter((p) => R.on(p)).every((p) => g.shot[p]?.lock)) close(R, g);
}

export default {
  min: 1,
  start(R, g) {
    g.list = R.shuffle(TARGETS).slice(0, TOTAL); g.round = 0; g.score = {};
    for (const p of g.ps) g.score[p] = 0;
    next(R, g);
  },
  late(R, g, pid) { if (!g.ps.includes(pid)) { g.ps.push(pid); g.score[pid] = 0; } },
  gone(R, g) { maybe(R, g); },
  act(R, g, pid, m) {
    if (g.phase !== 'find' || !g.ps.includes(pid)) return;
    if (m.k === 'shot' && /^#[0-9a-f]{6}$/i.test(m.hex) && !g.shot[pid]?.lock) {
      const pts = match(m.hex, g.target[1]);
      if (!g.shot[pid] || pts >= g.shot[pid].pts) g.shot[pid] = { hex: m.hex, pts };
      g.shot[pid].last = { hex: m.hex, pts };
    }
    if (m.k === 'lock' && g.shot[pid]) { g.shot[pid].lock = true; maybe(R, g); }
  },
  tick(R, g) {
    if (g.phase === 'find') close(R, g);
    else if (g.round >= TOTAL) R.finish(g.score);
    else next(R, g);
  },
  view(R, g, pid) {
    return {
      ps: g.ps, phase: g.phase, round: g.round, total: TOTAL, target: { name: g.target[0], hex: g.target[1] }, at: g.at, until: g.until,
      mine: g.shot[pid] || null, locked: Object.keys(g.shot).filter((p) => g.shot[p].lock), shots: g.phase === 'show' ? g.shot : null, score: g.score,
    };
  },
};
