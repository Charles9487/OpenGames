// 樂器：全部用程式算出來，不用下載。每個音先算成一小段聲音存著，演奏時直接播放，所以放音樂幾乎不吃手機效能。
// 有音高的寫在 I，傳入頻率；打擊樂寫在 D；環境音寫在 AMB。回傳 { x: 波形, f: 實際頻率, s: 1 表示可以一直拉長 }。
const SR = 32000, TAU = Math.PI * 2, { sin, cos, min, max, round, floor, exp, abs } = Math;
export const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const buf = (s) => new Float32Array(Math.ceil(SR * s));
let sd = 11; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd / 2147483647) * 2 - 1; }, r01 = () => (rnd() + 1) / 2;
const fade = (x, a = 0.002, b = 0.02) => { const n = floor(a * SR), m = floor(b * SR); for (let i = 0; i < n && i < x.length; i++) x[i] *= i / n; for (let i = 0; i < m && i < x.length; i++) x[x.length - 1 - i] *= i / m; return x; };
/** 二階濾波，直接改 x。k：lp hp bp */
function bq(x, k, f, q = 0.707) { const w = (TAU * min(f, SR * 0.46)) / SR, c = cos(w), al = sin(w) / (2 * q), a0 = 1 + al; let b0, b1, b2; if (k === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (k === 'hp') { b1 = -(1 + c); b0 = b2 = -b1 / 2; } else { b0 = al; b1 = 0; b2 = -al; } b0 /= a0; b1 /= a0; b2 /= a0; const a1 = (-2 * c) / a0, a2 = (1 - al) / a0; let p = 0, q1 = 0, r = 0, s = 0; for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + b1 * p + b2 * q1 - a1 * r - a2 * s; q1 = p; p = v; s = r; r = y; x[i] = y; } return x; }
const mixin = (x, y, g = 1, at = 0) => { const o = floor(at * SR); for (let i = 0; i < y.length && i + o < x.length; i++) x[i + o] += y[i] * g; return x; };
const noise = (s, t60) => { const x = buf(s), g = t60 ? 10 ** (-3 / (t60 * SR)) : 1; let e = 1; for (let i = 0; i < x.length; i++) { x[i] = rnd() * e; e *= g; } return x; };
/** 一組會衰減的正弦波：[倍頻, 音量, 衰減秒數] */
function modes(f, sec, list, x = buf(sec)) {
  for (const [r, a, t] of list) { const w = (TAU * f * r) / SR; if (w > 2.8) continue; const c = 2 * cos(w), g = 10 ** (-3 / (t * SR)), n = min(x.length, floor(t * 1.4 * SR)); let y1 = -sin(w), y2 = -sin(2 * w), e = a; for (let i = 0; i < n; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; x[i] += y * e; e *= g; } }
  return x;
}
/** 撥弦。t 餘音秒數、b 越大越悶、soft 撥得越軟、pk 撥弦位置、body 琴身共鳴 [頻率, Q, 音量] */
function str(f, sec, { t = 2, b = 0.3, soft = 0.4, pk = 0.2, body, det, snap = 0 }) {
  const one = (ff) => {
    const N = max(8, round(SR / ff + 1)), x = buf(sec), d = new Float32Array(N), T = t * (220 / ff) ** 0.35, g = 10 ** ((-3 * (N - 1)) / (SR * T)), B = min(0.5, max(0.004, b * (200 / ff) ** 0.7)), e = new Float32Array(N); let lp = 0, m = 0;
    for (let i = 0; i < N; i++) { lp += (rnd() - lp) * (1 - soft); e[i] = lp; } const c = max(1, round(N * pk)); for (let i = 0; i < N; i++) d[i] = e[i] - e[(i - c + N) % N]; for (const v of d) m += v / N; for (let i = 0; i < N; i++) d[i] -= m;
    let p = 0; for (let i = 0; i < x.length; i++) { const a = d[p], n1 = d[(p + 1) % N], n2 = d[(p + 2) % N]; x[i] = a; d[p] = g * (n1 * (1 - B) + (a + n2) * B * 0.5); p = (p + 1) % N; } return [x, SR / (N - 1)];
  };
  const [x, f0] = one(f); if (det) { const [y] = one(f * 2 ** (det / 1200)); for (let i = 0; i < x.length; i++) x[i] = x[i] * 0.6 + y[i] * 0.5; }
  if (snap) mixin(x, bq(noise(0.05, 0.03), 'bp', 2400, 0.8), snap); if (body) { const o = x.slice(); for (const [bf, q, a] of body) mixin(x, bq(o.slice(), 'bp', bf, q), a * 2); } return { x: fade(x, 0.0008, 0.08), f: f0 };
}
const TN = 2048;
/** 把泛音做成一圈波形。h(第幾個泛音, 頻率) 回傳音量 */
function table(f, h, top = 13000) { const t = new Float32Array(TN + 1), K = min(90, floor(top / f)); for (let k = 1; k <= K; k++) { const a = h(k, k * f); if (abs(a) < 0.0008) continue; const w = (TAU * k) / TN, c = 2 * cos(w); let y1 = -sin(w), y2 = -sin(2 * w); for (let i = 0; i < TN; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; t[i] += y * a; } } t[TN] = t[0]; return t; }
/** 可以一直吹、一直拉的聲音。vib [每秒幾次, 音分, 多久後開始]，sc 從低幾音分滑上來 [音分, 秒]，br 亮度從 h2（暗）到 h（亮）[起, 最高, 幾秒到, 之後]，n 氣聲，det 幾個一起、各差幾音分 */
function wav(f, sec, { h, h2, att = 0.02, vib, sc, br, n = 0, nf = 2, det = [0], trem, dip = 1, dt = 0.3 }) {
  const A = table(f, h), B = h2 ? table(f, h2) : null, x = buf(sec), step = (f * TN) / SR; let v0 = 0;
  det.forEach((ct, j) => {
    let p = (j * 0.37 * TN) % TN; const q = step * 2 ** (ct / 1200), g = 1 / Math.sqrt(det.length);
    for (let i = 0; i < x.length; i++) { const t = i / SR; if (!(i & 31)) { let c = 0; if (vib) c += vib[1] * min(1, max(0, (t - (vib[2] || 0)) / 0.35)) * sin(TAU * vib[0] * t + j); if (sc) c -= sc[0] * exp(-t / (sc[1] / 3)); v0 = q * (1 + c * 0.000578); } p += v0; if (p >= TN) p -= TN; const k = floor(p), r = p - k; let y = A[k] + (A[k + 1] - A[k]) * r; if (B) { const u = B[k] + (B[k + 1] - B[k]) * r, e = br ? (t < br[2] ? br[0] + ((br[1] - br[0]) * t) / br[2] : br[3] + (br[1] - br[3]) * exp(-(t - br[2]) / 0.25)) : 0.5; y = u + (y - u) * e; } x[i] += y * g; }
  });
  if (n) { const z = bq(noise(sec), 'bp', min(9000, f * nf), 1.2), w = bq(noise(sec), 'hp', 3000); for (let i = 0; i < x.length; i++) { const t = i / SR, e = 1 + 2.2 * exp(-t / 0.04); x[i] += (z[i] * 1.6 + w[i] * 0.12) * n * e; } }
  for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] *= (t < att ? t / att : 1) * (dip + (1 - dip) * exp(-max(0, t - att) / dt)) * (trem ? 1 - trem[1] * (0.5 + 0.5 * sin(TAU * trem[0] * t)) : 1); }
  return { x: fade(x, 0.001, 0.12), f, s: 1 };
}
/** 調頻：電鋼琴、電子鈴 */
function fm(f, sec, { r = 1, i0 = 2, it = 0.5, t = 2, tine = 0, trem }) { const x = buf(sec), g = 10 ** (-3 / (t * SR)); let e = 1; for (let i = 0; i < x.length; i++) { const u = i / SR, w = TAU * f * u; x[i] = sin(w + i0 * exp(-u / it) * sin(w * r)) * e + (tine && f * 14 < 15000 ? tine * exp(-u / 0.06) * sin(w * 14) : 0); if (trem) x[i] *= 1 - trem[1] * (0.5 + 0.5 * sin(TAU * trem[0] * u)); e *= g; } return { x: fade(x, 0.002, 0.1), f }; }
const form = (...fs) => (k, fk) => fs.reduce((a, [c, w, g]) => a + g * exp(-(((fk - c) / w) ** 2)), 0), saw = (k) => 1 / k, list = (...a) => (k) => a[k - 1] || 0, odd = (k) => (k % 2 ? 1 / k : 0), lpf = (h, c, n = 2) => (k, f) => h(k, f) / (1 + (f / c) ** (2 * n)) ** 0.5, mul = (a, b) => (k, f) => a(k, f) * b(k, f), mod = (f, sec, l) => ({ x: fade(modes(f, sec, l), 0.0008, 0.05), f });
const sh = (f, p = 0.5) => (262 / f) ** p;

export const I = {
  // 原本背景音的主旋律音色，留著當招牌
  chip: (f) => wav(f, 2.6, { h: lpf(odd, 2600, 2), att: 0.012, det: [0, 7], vib: [5.5, 9, 0.25] }),
  pulse: (f) => wav(f, 1.6, { h: lpf((k) => sin(k * TAU * 0.125) / k, 5200), att: 0.006, vib: [6, 10, 0.2] }),
  lead: (f) => wav(f, 2.6, { h: lpf(saw, 4200), h2: lpf(saw, 900), br: [0.5, 1, 0.03, 0.55], det: [-7, 6], att: 0.01, vib: [5.5, 14, 0.25] }),
  pluk: (f) => wav(f, 1.1, { h: lpf(saw, 5200), h2: lpf(saw, 500), br: [1, 1, 0.01, 0], det: [-8, 0, 8], att: 0.003, dip: 0, dt: 0.22 }),
  super: (f) => wav(f, 3.4, { h: lpf(saw, 6000, 1), det: [-14, -6, 0, 7, 13], att: 0.03 }),
  // 彈撥
  nylon: (f) => str(f, 2.4, { t: 2.6, b: 0.3, soft: 0.5, pk: 0.22, body: [[105, 5, 0.5], [215, 4, 0.5]] }),
  steel: (f) => str(f, 2.4, { t: 3, b: 0.1, soft: 0.2, pk: 0.13, body: [[120, 4, 0.3], [240, 3, 0.3]] }),
  uke: (f) => str(f, 1.3, { t: 1, b: 0.26, soft: 0.4, pk: 0.27, body: [[290, 3, 0.7], [560, 3, 0.3]] }),
  yue: (f) => str(f, 1.2, { t: 0.75, b: 0.09, soft: 0.12, pk: 0.1, body: [[430, 3, 0.6], [980, 3, 0.5]], det: 4, snap: 0.25 }),
  sanx: (f) => str(f, 1, { t: 0.55, b: 0.12, soft: 0.1, pk: 0.08, body: [[330, 4, 0.9], [760, 3, 0.5]], snap: 0.6 }),
  koto: (f) => str(f, 2.8, { t: 2.6, b: 0.09, soft: 0.28, pk: 0.11, body: [[180, 4, 0.3], [380, 4, 0.3]] }),
  harp: (f) => str(f, 3, { t: 3, b: 0.32, soft: 0.66, pk: 0.42 }),
  oud: (f) => str(f, 1.7, { t: 1.5, b: 0.24, soft: 0.3, pk: 0.15, body: [[140, 4, 0.7], [300, 3, 0.6]], det: 5, snap: 0.2 }),
  banjo: (f) => str(f, 1, { t: 0.7, b: 0.06, soft: 0.08, pk: 0.09, body: [[620, 2, 0.6], [1400, 2, 0.4]] }),
  pizz: (f) => str(f, 0.7, { t: 0.32, b: 0.4, soft: 0.55, pk: 0.3, body: [[280, 3, 0.9], [460, 3, 0.6]] }),
  twang: (f) => str(f, 2.4, { t: 2.8, b: 0.05, soft: 0.16, pk: 0.07, det: 3 }),
  vih: (f) => str(f, 0.9, { t: 0.5, b: 0.14, soft: 0.2, pk: 0.18, body: [[240, 3, 0.7], [520, 3, 0.4]] }),
  clav: (f) => { const o = str(f, 1, { t: 0.7, b: 0.04, soft: 0.05, pk: 0.06, det: 2 }); bq(o.x, 'lp', 3800); return o; },
  bass: (f) => { const o = str(f, 1.6, { t: 1.1, b: 0.5, soft: 0.8, pk: 0.3, body: [[95, 3, 0.4], [190, 3, 0.4]], snap: 0.05 }); modes(o.f, 1.6, [[1, 0.35, 0.9], [2, 0.16, 0.5]], o.x); return o; },
  ebass: (f) => { const o = str(f, 1.8, { t: 1.6, b: 0.28, soft: 0.6, pk: 0.16 }); modes(o.f, 1.8, [[1, 0.3, 1.4]], o.x); return o; },
  // 敲的
  marim: (f) => mod(f, 1.3, [[1, 1, 1 * sh(f)], [3.93, 0.28, 0.2], [9.6, 0.08, 0.06]]),
  xylo: (f) => mod(f, 0.8, [[1, 1, 0.42 * sh(f)], [3, 0.42, 0.16], [6.1, 0.22, 0.08], [10.2, 0.1, 0.04]]),
  glock: (f) => mod(f, 1.8, [[1, 1, 1.5], [2.76, 0.32, 0.7], [5.4, 0.2, 0.28], [8.9, 0.07, 0.12]]),
  mbox: (f) => { const o = mod(f, 1.7, [[1, 1, 1.3], [2.01, 0.12, 0.8], [3.02, 0.24, 0.45], [5.9, 0.2, 0.16], [9.1, 0.1, 0.06]]); mixin(o.x, bq(noise(0.012, 0.008), 'hp', 3500), 0.3); return o; },
  cele: (f) => mod(f, 1.7, [[1, 1, 1.3], [2, 0.22, 0.7], [4, 0.14, 0.3], [9, 0.05, 0.08]]),
  vibes: (f) => { const o = mod(f, 2.8, [[1, 1, 2.8 * sh(f, 0.3)], [4, 0.2, 1], [10, 0.05, 0.2]]); for (let i = 0; i < o.x.length; i++) o.x[i] *= 1 - 0.14 * (1 + sin((TAU * 4.6 * i) / SR)); return o; },
  kalim: (f) => { const o = mod(f, 1.4, [[1, 1, 1 * sh(f)], [2.01, 0.1, 0.4], [5.4, 0.18, 0.1], [6.8, 0.1, 0.07]]); mixin(o.x, bq(noise(0.02, 0.012), 'bp', 1600), 0.3); return o; },
  toy: (f) => mod(f, 1.1, [[1, 1, 0.8], [2.72, 0.5, 0.36], [5.2, 0.3, 0.18], [8.4, 0.12, 0.08]]),
  pan: (f) => mod(f, 1.4, [[1, 1, 0.9], [2, 0.5, 0.6], [3.01, 0.22, 0.35], [4.03, 0.1, 0.2]]),
  bell: (f) => mod(f, 3.4, [[0.5, 0.35, 3], [1, 1, 2.8], [1.19, 0.34, 1.8], [1.5, 0.22, 1.4], [2, 0.5, 1.4], [2.74, 0.28, 0.9], [3.76, 0.18, 0.5]]),
  ep: (f) => fm(f, 2.6, { i0: 1.5 * sh(f, 0.4), it: 0.45, t: 2.6, tine: 0.14, trem: [4.4, 0.16] }),
  piano: (f) => { const l = []; for (let n = 1; n < 15; n++) { const r = n * Math.sqrt(1 + 0.0005 * n * n), a = (abs(sin(Math.PI * n * 0.13)) + 0.1) / n ** (0.75 + f / 900); l.push([r, a, (3.4 * sh(f, 0.5)) / n ** 0.75], [r * 1.0009, a * 0.7, (4.4 * sh(f, 0.5)) / n ** 0.75]); } const o = mod(f, 2.6, l); mixin(o.x, bq(noise(0.04, 0.03), 'lp', 900), 0.35); return o; },
  // 吹的、拉的
  flute: (f) => wav(f, 3, { h: list(1, 0.34, 0.13, 0.05, 0.02), att: 0.05, vib: [5, 16, 0.3], n: 0.05 }),
  reco: (f) => wav(f, 2, { h: list(1, 0.05, 0.22, 0.03, 0.08), att: 0.025, vib: [4.6, 7, 0.4], n: 0.035, nf: 3 }),
  dizi: (f) => wav(f, 2.6, { h: (k, q) => [1, 0.5, 0.36, 0.16, 0.12, 0.08][k - 1] || 0.05 * exp(-(((q - 4200) / 1600) ** 2)), att: 0.03, vib: [5.4, 20, 0.22], sc: [60, 0.06], n: 0.05 }),
  shaku: (f) => wav(f, 3.6, { h: list(1, 0.3, 0.18, 0.05, 0.03), att: 0.09, vib: [4.2, 30, 0.7], sc: [110, 0.14], n: 0.13 }),
  ney: (f) => wav(f, 3.2, { h: list(0.9, 0.42, 0.22, 0.1, 0.05), att: 0.07, vib: [5, 26, 0.5], sc: [90, 0.1], n: 0.12 }),
  whis: (f) => wav(f, 2.4, { h: list(1, 0.03, 0.01), att: 0.04, vib: [5.6, 24, 0.2], sc: [80, 0.07], n: 0.035, nf: 1 }),
  harmo: (f) => wav(f, 2.6, { h: mul((k) => (k % 2 ? 1 : 0.6) / k ** 0.8, (k, q) => 0.35 + exp(-(((q - 2200) / 1300) ** 2))), det: [-5, 5], att: 0.045, vib: [5.2, 12, 0.3], trem: [5.2, 0.16], n: 0.02 }),
  accor: (f) => wav(f, 3, { h: mul((k) => 1 / k ** 0.85, (k, q) => 1 / (1 + (q / 3600) ** 3)), det: [-8, 0, 8], att: 0.04 }),
  clar: (f) => wav(f, 2.4, { h: (k, q) => ([1, 0.04, 0.58, 0.05, 0.34, 0.05, 0.17, 0.05, 0.1][k - 1] || 0.02) / (1 + (q / 4000) ** 4), att: 0.035, vib: [5, 6, 0.4], n: 0.012 }),
  bsn: (f) => wav(f, 1.8, { h: mul((k) => 1 / k ** 0.5, form([480, 220, 1], [1150, 260, 0.4], [150, 160, 0.6])), att: 0.03, vib: [5, 7, 0.3] }),
  tuba: (f) => wav(f, 1.6, { h: lpf(saw, 620, 2), h2: lpf(saw, 220, 2), br: [0.2, 1, 0.05, 0.5], att: 0.025, dip: 0.6, dt: 0.25 }),
  brass: (f) => wav(f, 2.4, { h: mul((k) => 1 / k ** 0.6, (k, q) => exp(-(((q - 1100) / 1700) ** 2)) + 0.05), h2: lpf(saw, 700), br: [0.1, 1, 0.07, 0.68], att: 0.025, vib: [5.3, 13, 0.35], sc: [40, 0.05], det: [-4, 4] }),
  suona: (f) => wav(f, 2.4, { h: mul((k) => 1 / k ** 0.35, form([1500, 700, 1], [2900, 800, 0.55], [700, 400, 0.35])), att: 0.02, vib: [6, 26, 0.18], sc: [150, 0.07], det: [0, 3] }),
  erhu: (f) => wav(f, 3, { h: mul((k) => 1 / k ** 0.7, form([500, 450, 1], [1150, 400, 0.7], [2600, 700, 0.3])), att: 0.07, vib: [5.6, 32, 0.25], sc: [120, 0.1], n: 0.02, nf: 4 }),
  fidd: (f) => wav(f, 2.6, { h: mul((k) => 1 / k ** 0.8, (k, q) => 0.4 + form([420, 200, 0.6], [1100, 500, 0.5], [2700, 800, 0.6])(k, q)), att: 0.04, vib: [5.8, 22, 0.25], sc: [40, 0.05] }),
  strg: (f) => wav(f, 4.6, { h: mul(lpf(saw, 2600, 1), (k, q) => 0.5 + form([450, 250, 0.5], [1200, 500, 0.4])(k, q)), det: [-9, -3, 4, 10], att: 0.16, vib: [5.2, 8, 0.3] }),
  choir: (f) => wav(f, 4.6, { h: mul((k) => 1 / k ** 0.6, form([680, 220, 1], [1120, 260, 0.6], [2800, 500, 0.16], [200, 200, 0.5])), det: [-8, 0, 9], att: 0.2, vib: [4.8, 12, 0.2] }),
  pad: (f) => wav(f, 4.8, { h: lpf(saw, 900, 1), det: [-8, 0, 8], att: 0.3, trem: [0.4, 0.15] }),
  glass: (f) => wav(f, 4.4, { h: list(1, 0.16, 0.3, 0.05, 0.08), det: [-4, 4], att: 0.28, trem: [3.1, 0.14] }),
  organ: (f) => wav(f, 2.6, { h: list(0.8, 1, 0.7, 0.5, 0, 0.3, 0, 0.35), att: 0.008, vib: [6.4, 10, 0], trem: [6.4, 0.12] }),
  // 低音
  tri: (f) => wav(f, 1.8, { h: (k) => (k % 2 ? 1 / (k * k) : 0) + (k === 2 ? 0.12 : 0), att: 0.008, dip: 0.55, dt: 0.3 }),
  sbass: (f) => wav(f, 1.4, { h: lpf(saw, 900, 2), h2: lpf(saw, 260, 2), br: [1, 1, 0.01, 0.35], att: 0.005, dip: 0.6, dt: 0.2 }),
  sub: (f) => wav(f, 2, { h: list(1, 0.28, 0.14, 0.04), att: 0.012, dip: 0.7, dt: 0.4 }),
};

const thump = (a, b, t, t60, sec = t60 * 1.2) => { const x = buf(sec), g = 10 ** (-3 / (t60 * SR)); let p = 0, e = 1; for (let i = 0; i < x.length; i++) { p += (TAU * (b + (a - b) * exp(-i / (t * SR)))) / SR; x[i] = sin(p) * e; e *= g; } return x; };
const hiss = (s, t60, k, f, q, g = 1) => { const x = bq(noise(s, t60), k, f, q); for (let i = 0; i < x.length; i++) x[i] *= g; return x; };
const mix = (sec, ...l) => { const x = buf(sec); for (const [y, g = 1, at = 0] of l) mixin(x, y, g, at); return x; };
const sweep = (s, a, b, v) => { const x = noise(s); let y = 0, z = 0; for (let i = 0; i < x.length; i++) { const u = i / x.length, c = min(0.9, (TAU * (a * (b / a) ** u)) / SR), n = x[i]; y += (n - y) * c; z += (y - z) * c; x[i] = (y - z * 0.6) * v(u); } return x; };
const skin = (f, t, n = 0.3, nf = 1800) => mix(t * 1.3, [modes(f, t * 1.3, [[1, 1, t], [1.59, 0.45, t * 0.6], [2.14, 0.3, t * 0.45], [2.65, 0.18, t * 0.3]])], [thump(f * 1.5, f, 0.015, t * 0.5), 0.5], [hiss(0.05, 0.03, 'bp', nf, 0.8), n]), metal = (fs, t, hp) => { const x = buf(t * 1.1); for (const f of fs) modes(f, t * 1.1, [[1, 1, t * (0.5 + 0.5 * r01())]], x); mixin(x, hiss(t, t * 0.7, 'hp', hp, 0.7), 1.4); return bq(x, 'hp', hp * 0.5); };
const METAL = [2130, 2570, 3190, 3710, 4480, 5230, 5870, 6710, 7390, 8230];
export const D = {
  k: () => mix(0.3, [thump(150, 44, 0.03, 0.26)], [hiss(0.01, 0.006, 'hp', 1500), 0.25]), kd: () => mix(0.5, [thump(120, 47, 0.035, 0.42)], [hiss(0.008, 0.005, 'lp', 2500), 0.2]), k8: () => thump(95, 46, 0.05, 0.6),
  s: () => mix(0.24, [hiss(0.22, 0.17, 'bp', 1900, 0.6), 1.5], [modes(190, 0.15, [[1, 0.5, 0.1], [1.7, 0.25, 0.07]])], [hiss(0.14, 0.1, 'hp', 5200), 0.35]), sd: () => mix(0.34, [hiss(0.3, 0.26, 'bp', 1500, 0.5), 1.4], [modes(170, 0.2, [[1, 0.7, 0.16]])]), rim: () => mix(0.08, [modes(820, 0.07, [[1, 1, 0.04], [2.1, 0.6, 0.03]])], [hiss(0.02, 0.01, 'hp', 2000), 0.5]),
  clap: () => mix(0.28, [hiss(0.02, 0.012, 'bp', 1300, 0.9), 1.2], [hiss(0.02, 0.012, 'bp', 1400, 0.9), 1.2, 0.011], [hiss(0.24, 0.16, 'bp', 1250, 0.9), 1.5, 0.023]), fs: () => mix(0.12, [hiss(0.1, 0.05, 'bp', 2300, 2.2), 2], [modes(1500, 0.05, [[1, 0.5, 0.03]])]),
  br: () => fade(hiss(0.16, 0.13, 'bp', 3600, 0.5), 0.006, 0.03), brs: () => fade(hiss(0.3, 0, 'bp', 4200, 0.6, 0.6), 0.1, 0.16), h: () => metal(METAL.slice(3), 0.06, 7000), o: () => metal(METAL.slice(2), 0.3, 6500), ride: () => mix(0.9, [metal(METAL.slice(1), 0.8, 5000), 0.5], [modes(3100, 0.5, [[1, 0.5, 0.35], [1.47, 0.35, 0.3]])]),
  sh: () => fade(hiss(0.1, 0.09, 'bp', 6200, 0.8), 0.022, 0.03), tb: () => mix(0.24, [metal([4300, 5100, 6300, 7600, 8800], 0.16, 6000)], [hiss(0.03, 0.02, 'bp', 2200), 0.5]), sl: () => { const x = buf(0.34); for (const [at, g] of [[0, 1], [0.028, 0.5], [0.06, 0.35]]) mixin(x, modes(4650, 0.26, [[1, 0.6, 0.2], [1.21, 0.5, 0.18], [1.43, 0.5, 0.16], [1.72, 0.3, 0.12]]), g, at); return mixin(x, hiss(0.1, 0.08, 'hp', 7000), 0.4); },
  cH: () => skin(340, 0.2, 0.25, 2200), cL: () => skin(215, 0.3, 0.2, 1500), cS: () => mix(0.14, [hiss(0.1, 0.06, 'bp', 1900, 1.4), 2], [modes(380, 0.1, [[1, 0.7, 0.08]])]), bH: () => skin(480, 0.12, 0.3, 2800), bL: () => skin(330, 0.17, 0.25, 2200),
  dum: () => mix(0.5, [thump(150, 92, 0.03, 0.36)], [modes(185, 0.3, [[1, 0.3, 0.2]])], [hiss(0.02, 0.01, 'lp', 1400), 0.3]), tek: () => mix(0.16, [modes(620, 0.14, [[1, 0.6, 0.09], [1.73, 0.6, 0.07], [2.9, 0.4, 0.05]])], [hiss(0.05, 0.03, 'bp', 3400, 0.9), 1.1]), ka: () => mix(0.12, [modes(700, 0.1, [[1, 0.45, 0.06], [1.9, 0.5, 0.05]])], [hiss(0.04, 0.025, 'bp', 3900, 1), 0.9]),
  wH: () => modes(1180, 0.1, [[1, 1, 0.06], [2.4, 0.4, 0.03]]), wL: () => modes(790, 0.13, [[1, 1, 0.08], [2.5, 0.35, 0.04]]), mu: () => mix(0.2, [modes(430, 0.18, [[1, 1, 0.12], [1.9, 0.3, 0.06]])], [hiss(0.01, 0.006, 'bp', 1200), 0.3]), cow: () => bq(modes(562, 0.3, [[1, 0.8, 0.22], [1.505, 0.9, 0.2], [2.7, 0.3, 0.08]]), 'hp', 400), cl: () => modes(2480, 0.1, [[1, 1, 0.07]]), ca: () => mix(0.07, [hiss(0.03, 0.016, 'bp', 2700, 2), 2], [modes(1900, 0.04, [[1, 0.7, 0.025]])]), tri: () => modes(3960, 1.3, [[1, 0.7, 1.1], [1.43, 0.5, 0.9], [2.02, 0.3, 0.6]]),
  xg: () => { const x = buf(0.8); let p = 0; for (let i = 0; i < x.length; i++) { const t = i / SR, f = 640 + 190 * (1 - exp(-t / 0.1)); p += (TAU * f) / SR; x[i] = (sin(p) + 0.5 * sin(p * 2.37) + 0.35 * sin(p * 3.6) * exp(-t / 0.1)) * exp(-t / 0.22); } return fade(x); }, gong: () => mix(3, [modes(118, 3, [[1, 0.9, 2.8], [1.48, 0.5, 2.2], [2.12, 0.5, 1.8], [2.9, 0.35, 1.3], [3.7, 0.3, 1], [5.2, 0.2, 0.7]])], [fade(hiss(1.2, 0.9, 'bp', 1500, 0.4), 0.05, 0.2), 0.3]), bo: () => metal([1480, 1910, 2370, 2980, 3530, 4210, 5050, 6100], 0.34, 2600),
  tg: () => mix(0.75, [skin(92, 0.5, 0.35, 900)], [thump(130, 74, 0.04, 0.45), 0.8]), tr: () => mix(0.1, [modes(980, 0.08, [[1, 0.8, 0.045], [1.6, 0.6, 0.035]])], [hiss(0.03, 0.02, 'bp', 2400), 0.7]), taiko: () => mix(1, [thump(105, 62, 0.05, 0.8)], [skin(70, 0.5, 0.2, 600), 0.5]), tH: () => skin(210, 0.26, 0.15), tM: () => skin(155, 0.32, 0.15), tL: () => skin(108, 0.4, 0.15),
  cr: () => mix(1.9, [metal(METAL, 1.5, 3600)], [fade(hiss(1.6, 1.2, 'hp', 4200), 0.003, 0.2), 0.9]), gs: () => mix(0.13, ...[0, 1, 2, 3, 4, 5].map((i) => [hiss(0.012, 0.006, 'bp', 2900, 1.6), 1, i * 0.016])), gl: () => mix(0.42, ...Array.from({ length: 17 }, (_, i) => [hiss(0.012, 0.006, 'bp', 2500 + i * 50, 1.6), 0.5 + i * 0.03, i * 0.021])), chop: () => mix(0.13, [modes(240, 0.1, [[1, 0.8, 0.07], [2.3, 0.5, 0.05]])], [hiss(0.03, 0.014, 'bp', 2100, 0.8), 1.3]),
  bam: () => mix(0.5, [modes(345, 0.4, [[1, 1, 0.22], [2.7, 0.35, 0.1]])], [hiss(0.02, 0.01, 'bp', 1100), 0.6]), drop: () => { const x = buf(0.2); let p = 0; for (let i = 0; i < x.length; i++) { const t = i / SR; p += (TAU * (780 + 1500 * (t / 0.1) ** 1.6)) / SR; x[i] = sin(p) * exp(-t / 0.035); } return fade(x); }, bub: () => { const x = buf(0.14); let p = 0; for (let i = 0; i < x.length; i++) { const t = i / SR; p += (TAU * (340 + 3300 * t)) / SR; x[i] = sin(p) * exp(-t / 0.045); } return fade(x, 0.008); },
  spark: () => mix(1.5, ...Array.from({ length: 15 }, (_, i) => [modes(1500 * 1.085 ** i, 0.7, [[1, 0.6, 0.55], [2.7, 0.2, 0.2]]), 0.5, i * 0.045])), rat: () => mix(0.34, ...Array.from({ length: 9 }, (_, i) => [modes(1300, 0.03, [[1, 0.7, 0.015], [2.2, 0.6, 0.01]]), 1, i * 0.033])), tick: () => mix(0.05, [modes(2300, 0.03, [[1, 0.8, 0.015]])], [hiss(0.01, 0.005, 'hp', 3000), 0.5]), tock: () => mix(0.07, [modes(1500, 0.05, [[1, 0.9, 0.025]])], [hiss(0.01, 0.005, 'hp', 2000), 0.4]),
  heart: () => mix(0.34, [thump(74, 46, 0.04, 0.24)], [modes(92, 0.2, [[1, 0.35, 0.14]])]), heart2: () => mix(0.3, [thump(88, 54, 0.03, 0.18)], [modes(112, 0.2, [[1, 0.35, 0.1]])]), boom: () => mix(1.6, [thump(120, 34, 0.09, 1.3)], [hiss(0.9, 0.6, 'lp', 420), 1.4]), rise: () => sweep(1.9, 260, 7000, (u) => u ** 1.7), fall: () => sweep(1, 6000, 200, (u) => (1 - u) ** 1.3), yay: () => { const x = buf(1.8), fm1 = [620, 760, 900]; for (let v = 0; v < 14; v++) { const y = buf(1.5), f = 170 + r01() * 260, at = r01() * 0.16; let p = 0; for (let i = 0; i < y.length; i++) { const t = i / SR; p += (f * (1 + 0.16 * min(1, t / 0.22) - 0.1 * max(0, t - 0.6) + 0.006 * sin(40 * t + v))) / SR; p -= floor(p); y[i] = (p * 2 - 1) * min(1, t / 0.05) * exp(-max(0, t - 0.5) / 0.3); } const z = y.slice(); bq(y, 'bp', fm1[v % 3], 3); bq(z, 'bp', 1500 + 300 * (v % 4), 4); mixin(x, y, 0.9, at); mixin(x, z, 0.5, at); } return mixin(x, fade(hiss(1.5, 1.1, 'bp', 1900, 0.5), 0.08, 0.3), 0.35); },
  clink: () => mix(0.9, [modes(2100, 0.9, [[1, 0.6, 0.6], [2.32, 0.5, 0.45], [4.25, 0.3, 0.2]])]), ding: () => modes(1568, 1.4, [[1, 0.9, 1.1], [2.76, 0.3, 0.5], [5.4, 0.15, 0.2]]), coin: () => mix(0.6, [modes(988, 0.08, [[1, 0.6, 0.3], [3, 0.2, 0.2]])], [modes(1319, 0.5, [[1, 0.7, 0.4], [3, 0.2, 0.2]]), 1, 0.075]), creak: () => mix(0.3, [hiss(0.26, 0.2, 'bp', 700, 8), 2]),
};

// 環境音：幾秒鐘的聲音一直循環，頭尾已經接好。很小聲地墊在音樂下面
const bed = (sec, f) => { const tail = 0.8, x = buf(sec + tail); f(x); const n = floor(sec * SR), m = floor(tail * SR), y = x.slice(0, n); for (let i = 0; i < m; i++) { const u = i / m; y[i] = x[i] * Math.sqrt(u) + x[n + i] * Math.sqrt(1 - u); } return y; };
const rumble = (sec, k, f, q, g, lfo = 0, d = 0) => { const x = bq(noise(sec), k, f, q); for (let i = 0; i < x.length; i++) x[i] *= g * (1 - d * (0.5 + 0.5 * sin(TAU * lfo * (i / SR)))); return x; };
const chirp = (x, at, f0, f1, d, v, n = 1, gap = 0.1) => { for (let j = 0; j < n; j++) { const o = floor((at + j * gap) * SR), m = floor(d * SR); let p = 0; for (let i = 0; i < m && o + i < x.length; i++) { const u = i / m; p += (TAU * (f0 + (f1 - f0) * u + 260 * sin(u * 20))) / SR; x[o + i] += sin(p) * sin(Math.PI * u) ** 1.5 * v; } } };
export const AMB = {
  birds: () => bed(9, (x) => { mixin(x, rumble(9.8, 'lp', 500, 0.7, 0.05, 0.11, 0.5)); for (const [t, a, b, n] of [[0.5, 3100, 4200, 3], [2.1, 4600, 3800, 5], [3.4, 2600, 3300, 2], [5, 3600, 4700, 4], [6.6, 4300, 3600, 3], [7.9, 2900, 3700, 2]]) chirp(x, t, a, b, 0.07, 0.11, n, 0.12); }),
  cicada: () => bed(8, (x) => { for (const [f, am, v, sw] of [[4300, 92, 0.2, 0.13], [5200, 71, 0.12, 0.21], [3600, 110, 0.07, 0.3]]) { const y = bq(noise(8.8), 'bp', f, 9); for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] += y[i] * v * (0.55 + 0.45 * sin(TAU * am * t)) * (0.35 + 0.65 * (0.5 + 0.5 * sin(TAU * sw * t + f))); } } }),
  cricket: () => bed(6, (x) => { for (const [f, r, v, o] of [[4150, 2.1, 0.06, 0], [4620, 1.7, 0.04, 0.4], [3820, 1.3, 0.03, 0.9]]) for (let i = 0; i < x.length; i++) { const t = i / SR + o, u = (t * r) % 1; x[i] += sin(TAU * f * t) * v * (u < 0.34 ? 0.5 + 0.5 * sin(TAU * 46 * t) : 0) * sin(Math.PI * min(1, u / 0.34)); } mixin(x, rumble(6.8, 'lp', 300, 0.7, 0.06)); }),
  crowd: () => bed(9, (x) => { for (let v = 0; v < 26; v++) { let t = r01() * 1.5; const ff = 380 + r01() * 520, f2 = 1100 + r01() * 900, p0 = 95 + r01() * 130; while (t < 9.6) { const d = 0.08 + r01() * 0.16, m = floor(d * SR), y = new Float32Array(m); let p = 0; const q0 = p0 * (0.9 + 0.3 * r01()); for (let i = 0; i < m; i++) { p += q0 / SR; p -= floor(p); y[i] = (p * 2 - 1 + rnd() * 0.5) * sin((Math.PI * i) / m); } const z = y.slice(); bq(y, 'bp', ff * (0.8 + 0.5 * r01()), 3); bq(z, 'bp', f2, 4); mixin(x, y, 0.1, t); mixin(x, z, 0.05, t); t += d + (r01() < 0.25 ? r01() * 1.4 : r01() * 0.08); } } bq(x, 'lp', 2400); }),
  water: () => bed(7, (x) => { mixin(x, rumble(7.8, 'bp', 900, 0.5, 0.16, 0.5, 0.25)); mixin(x, rumble(7.8, 'bp', 2600, 0.7, 0.07, 1.3, 0.5)); for (let i = 0; i < 46; i++) { const t = r01() * 7.6, f = 500 + r01() * 1200; chirp(x, t, f, f * 1.7, 0.05, 0.05 * r01()); } }),
  deep: () => bed(8, (x) => { mixin(x, rumble(8.8, 'lp', 260, 0.7, 0.5, 0.12, 0.4)); for (let j = 0; j < 7; j++) { const t = r01() * 7.4, n = 3 + floor(r01() * 5); for (let i = 0; i < n; i++) { const f = 300 + r01() * 400; chirp(x, t + i * 0.07, f, f * 2.3, 0.05, 0.045); } } }),
  train: () => bed(10, (x) => { const y = rumble(10.8, 'lp', 220, 0.8, 1), z = rumble(10.8, 'bp', 700, 0.5, 0.2); for (let i = 0; i < x.length; i++) { const t = i / SR, e = 0.25 + 0.75 * exp(-(((t - 5) / 2.1) ** 2)); x[i] = (y[i] * 0.34 + z[i] * 0.3) * e; } for (let t = 2.6; t < 7.6; t += 0.62) for (const o of [0, 0.13]) mixin(x, skin(120, 0.09, 0.5, 900), 0.1 * exp(-(((t - 5) / 1.9) ** 2)), t + o); }),
  hall: () => bed(7, (x) => { mixin(x, rumble(7.8, 'lp', 420, 0.6, 0.2, 0.14, 0.4)); mixin(x, rumble(7.8, 'bp', 1400, 0.5, 0.018)); }),
  vinyl: () => bed(6, (x) => { mixin(x, rumble(6.8, 'bp', 3000, 0.4, 0.02)); for (let i = 0; i < 90; i++) { const o = floor(r01() * 6.6 * SR), a = 0.1 * r01() ** 2; for (let j = 0; j < 14; j++) if (o + j < x.length) x[o + j] += rnd() * a * (1 - j / 14); } }),
  fire: () => bed(7, (x) => { mixin(x, rumble(7.8, 'lp', 340, 0.7, 0.24, 0.4, 0.5)); for (let i = 0; i < 70; i++) mixin(x, hiss(0.02, 0.008 + r01() * 0.01, 'bp', 1200 + r01() * 3200, 1.5), 0.25 * r01() ** 2, r01() * 7.5); }),
  arcade: () => bed(8, (x) => { const P = [0, 2, 4, 7, 9, 12, 14, 16]; for (let j = 0; j < 9; j++) { const t = r01() * 7.2, o = floor(r01() * 4), up = r01() < 0.6; for (let i = 0; i < 4; i++) { const f = hz(72 + P[o + (up ? i : 3 - i)]), y = buf(0.07); let p = 0; for (let k = 0; k < y.length; k++) { p += f / SR; p -= floor(p); y[k] = (p < 0.5 ? 1 : -1) * (1 - k / y.length); } mixin(x, bq(y, 'lp', 2200), 0.028, t + i * 0.075); } } mixin(x, rumble(8.8, 'lp', 500, 0.7, 0.07)); }),
  wind: () => bed(8, (x) => { mixin(x, rumble(8.8, 'bp', 480, 1.6, 0.34, 0.25, 0.7)); mixin(x, rumble(8.8, 'bp', 900, 2, 0.1, 0.375, 0.8)); }),
  waves: () => bed(9, (x) => { mixin(x, rumble(9.8, 'lp', 700, 0.6, 0.3, 0.222, 0.85)); mixin(x, rumble(9.8, 'bp', 2400, 0.5, 0.06, 0.222, 0.95)); }),
  rain: () => bed(7, (x) => { mixin(x, rumble(7.8, 'bp', 3200, 0.4, 0.14)); mixin(x, rumble(7.8, 'lp', 400, 0.7, 0.1)); for (let i = 0; i < 130; i++) chirp(x, r01() * 7.6, 1500 + r01() * 2500, 1000, 0.012, 0.05 * r01()); }),
  sizzle: () => bed(7, (x) => { mixin(x, rumble(7.8, 'hp', 4200, 0.7, 0.05, 0.3, 0.6)); mixin(x, AMB.crowd().slice(0, floor(7.8 * SR)), 1); }),
  fan: () => bed(6, (x) => { for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] = (sin(TAU * 60 * t) * 0.03 + sin(TAU * 120 * t) * 0.02) * (1 + 0.2 * sin(TAU * 0.33333 * t)); } mixin(x, rumble(6.8, 'bp', 620, 0.6, 0.12, 0.33333, 0.35)); }),
};

// 每個音的音量先調成差不多大，寫曲子的時候才好配
const loud = (x, n) => { const y = bq(x.slice(0, n), 'hp', 140, 0.6); let s = 0; for (const v of y) s += v * v; return Math.sqrt(s / max(1, y.length)); };
const level = (x, n, to, cap) => { const r = loud(x, min(x.length, n)) || 1; let pk = 0; for (const v of x) pk = max(pk, abs(v)); const g = min(to / r, cap / (pk || 1)); for (let i = 0; i < x.length; i++) x[i] *= g; return x; };
export const BASSY = new Set(['bass', 'ebass', 'tri', 'sbass', 'sub', 'tuba']);
// 打擊樂的基本音量：聲音尖的要小聲一點，聽起來才一樣大
const LV = { k: 0.9, kd: 0.85, s: 0.6, sd: 0.65, rim: 0.62, clap: 0.62, fs: 0.75, br: 0.62, brs: 0.5, h: 0.36, o: 0.32, ride: 0.34, sh: 0.5, tb: 0.36, sl: 0.4, cH: 0.55, cL: 0.65, cS: 0.5, bH: 0.5, bL: 0.55, dum: 0.9, tek: 0.55, ka: 0.45, wH: 0.55, wL: 0.62, mu: 0.7, cow: 0.4, cl: 0.45, ca: 0.55, tri: 0.3, xg: 0.45, gong: 0.55, bo: 0.28, tg: 0.85, tr: 0.55, taiko: 0.9, tH: 0.6, tM: 0.65, tL: 0.7, cr: 0.32, gs: 0.5, gl: 0.45, chop: 0.62, bam: 0.85, drop: 0.6, bub: 0.6, spark: 0.45, rat: 0.45, tick: 0.95, tock: 0.95, heart2: 0.85, rise: 0.45, fall: 0.4, yay: 0.42, clink: 0.4, ding: 0.45, coin: 0.45, creak: 0.4 };
/** 殘響用的空間聲，左右各一份 */
const space = (sec, sr) => { const n = floor(sr * sec), q = SR / sr, pre = floor(sr * 0.012), g1 = 10 ** (-3 / (sec * 0.9 * sr)); return [0, 1].map(() => { const x = new Float32Array(n); let a = 1, e = 0; for (let i = pre; i < n; i++) { x[i] = rnd() * a; a *= g1; } bq(x, 'lp', 5200 * q); bq(x, 'hp', 220 * q); for (const v of x) e += v * v; const g = 1 / Math.sqrt(e || 1); for (let i = 0; i < n; i++) x[i] *= g; return x; }); };
/** 算出一個聲音。名稱：'piano60' 有音高的，'*k' 打擊，'~rain' 環境音，'=1.2@48000' 殘響。同一個名稱每次算出來都一樣 */
export function make(k) {
  sd = 11 + [...k].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 99991, 7); const n = k.slice(1);
  if (k[0] === '*') { const x = level(D[n](), SR * 0.12, 0.3, 1), g = LV[n] ?? 1; for (let i = 0; i < x.length; i++) x[i] *= g; return { x: [x] }; } if (k[0] === '~') return { x: [AMB[n]()] }; if (k[0] === '=') { const [sec, sr] = n.split('@').map(Number); return { x: space(sec, sr), sr }; }
  const [i, m] = k.split('@'), o = I[i](hz(+m)); level(o.x, SR * 0.35, i === 'sub' ? 0.06 : BASSY.has(i) ? 0.115 : 0.2, 1.1); return { x: [o.x], f: o.f, s: o.s };
}
// 算好的聲音放這裡重複用。現場播放時交給另一個執行緒算（worker.js），舊手機換歌才不會卡一下；還沒算好的音先跳過
const bank = new Map(), asked = new Set(); let W = null, size = 0;
const store = (k, o) => { const b = new AudioBuffer({ length: o.x[0].length, numberOfChannels: o.x.length, sampleRate: o.sr || SR }); o.x.forEach((x, i) => b.copyToChannel(x, i)); const v = { b, f: o.f, s: o.s, n: b.length * o.x.length }; bank.set(k, v); size += v.n; for (const [q, w] of bank) { if (size < 11e6 || q === k) break; bank.delete(q); size -= w.n; } return v; }; // 最多約 44 MB
const idle = () => { const k = asked.values().next().value; if (k == null) return; asked.delete(k); if (!bank.has(k)) store(k, make(k)); setTimeout(idle, 60); };
function helper() {
  if (W !== null) return W; try { W = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); W.onmessage = (e) => { asked.delete(e.data.k); if (!bank.has(e.data.k)) store(e.data.k, e.data); }; W.onerror = () => { W = false; idle(); }; } catch { W = false; } return W;
}
/** 先準備好這些聲音。fresh：丟掉之前還沒算的，先算這批 */
export function need(ks, fresh) { const w = helper(); if (fresh) asked.clear(); for (const k of ks) if (bank.has(k)) { const v = bank.get(k); bank.delete(k); bank.set(k, v); } const l = [...new Set(ks)].filter((k) => !bank.has(k) && !asked.has(k)), was = asked.size; for (const k of l) asked.add(k); if (w) w.postMessage({ l, fresh }); else if (!was && l.length) setTimeout(idle, 20); }
export const has = (k) => bank.has(k);
/** 拿一個聲音。live：沒有就回傳 null 並排隊算，不等它 */
export const get = (k, live) => { const v = bank.get(k); if (v) { bank.delete(k); bank.set(k, v); return v; } if (live) { need([k]); return null; } return store(k, make(k)); };
/** 有音高的：每三個半音算一個，中間的用播放速度補 */
export const noteKey = (n, m) => n + '@' + round(m / 3) * 3;
export const raw = { SR, I, D, AMB, level, LV };
