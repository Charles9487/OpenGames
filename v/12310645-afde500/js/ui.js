// 小工具：建立元素、史萊姆插圖、音效、震動
export function h(sel, props, ...kids) {
  const [name, id] = sel.split('#'), [tag, ...cls] = name.split('.');
  const el = document.createElement(tag || 'div');
  if (id) el.id = id;
  if (cls.length) el.className = cls.join(' ');
  if (props != null && props !== false && (typeof props !== 'object' || props.nodeType || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [a, b] of Object.entries(v)) a.startsWith('--') ? el.style.setProperty(a, b) : (el.style[a] = b);
    else if (k === 'svg') el.innerHTML = v; // 只放程式自己產生的 SVG
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter((x) => x != null && x !== false).map((x) => (x.nodeType ? x : String(x))));
  return el;
}

export const COLORS = ['#35c98a', '#ff5563', '#3b86ff', '#ffb300', '#9b59ff', '#ff78c2', '#00b3c2', '#ff8427', '#96603c', '#6d7890', '#9ccc22', '#2c2145'];
export const HATS = 8;

const mix = (hex, to, k) => {
  const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16);
  const c = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return '#' + ((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1);
};

const EYES = {
  back: () => '',
  happy: (x) => `<circle cx="${x}" cy="50" r="8.5" fill="#fff"/><circle cx="${x + 1.5}" cy="51" r="5" fill="#1c1430"/><circle cx="${x + 3.4}" cy="48.8" r="1.7" fill="#fff"/>`,
  worry: (x) => `<circle cx="${x}" cy="50" r="9" fill="#fff"/><circle cx="${x}" cy="53" r="3.6" fill="#1c1430"/>`,
  panic: (x) => `<circle cx="${x}" cy="49" r="11" fill="#fff"/><circle cx="${x}" cy="49" r="2.6" fill="#1c1430"/>`,
  sleep: (x) => `<path d="M${x - 8} 51q8 7 16 0" fill="none" stroke="#1c1430" stroke-width="3.4" stroke-linecap="round"/>`,
  dead: (x) => `<path d="M${x - 6} 45l12 12m0-12l-12 12" stroke="#1c1430" stroke-width="3.8" stroke-linecap="round"/>`,
  sly: (x) => `<path d="M${x - 9} 47h18a9 9 0 0 1-18 0z" fill="#fff"/><circle cx="${x + 2}" cy="50.4" r="3.4" fill="#1c1430"/>`,
  joy: (x) => `<path d="M${x - 8} 53q8-11 16 0" fill="none" stroke="#1c1430" stroke-width="3.8" stroke-linecap="round"/>`,
};
const MOUTH = {
  back: ' ',
  happy: '<path d="M42 62q8 8 16 0" fill="none" stroke="#1c1430" stroke-width="3.2" stroke-linecap="round"/>',
  worry: '<path d="M43 67q7-7 14 0" fill="none" stroke="#1c1430" stroke-width="3.2" stroke-linecap="round"/>',
  panic: '<ellipse cx="50" cy="69" rx="6.5" ry="8" fill="#1c1430"/>',
  sleep: '<ellipse cx="50" cy="66" rx="3.4" ry="4" fill="#1c1430"/>',
  dead: '<path d="M42 68h16" stroke="#1c1430" stroke-width="3.2" stroke-linecap="round"/>',
  sly: '<path d="M43 64q10 5 15-2" fill="none" stroke="#1c1430" stroke-width="3.2" stroke-linecap="round"/>',
  joy: '<path d="M40 60h20a10 11 0 0 1-20 0z" fill="#1c1430"/><path d="M45 68a10 11 0 0 0 10 0q-5-5-10 0z" fill="#ff6b81"/>',
};
const HAT = [
  '',
  '<path d="M50 17C48 5 57-3 70-3 71 9 63 17 50 17z" fill="#2fa84f"/><path d="M50 18Q55 7 66 1" fill="none" stroke="#1c7a36" stroke-width="2"/>',
  '<path d="M31 18l-4-23 13 9 10-14 10 14 13-9-4 23z" fill="#ffc928"/><path d="M31 18l-1-6h40l-1 6z" fill="#e39a00"/><circle cx="50" cy="8" r="3.4" fill="#ff4d6d"/>',
  '<path d="M50 9L30-3v22zM50 9l20-12v22z" fill="#ff4d8d"/><circle cx="50" cy="9" r="5.5" fill="#c9205f"/>',
  '<path d="M28 17Q28-10 50-10T72 17z" fill="#3a2fd0"/><rect x="20" y="13" width="60" height="7" rx="3.5" fill="#251c94"/>',
  '<path d="M50-16L33 17h34z" fill="#ff5a3c"/><path d="M42-1l17 7M37 9l24 9" stroke="#ffe27a" stroke-width="4"/><circle cx="50" cy="-15" r="5" fill="#ffe27a"/>',
  '<path d="M24 25Q14 2 20-6q14 4 20 22zM76 25Q86 2 80-6q-14 4-20 22z" fill="#fff"/><path d="M25 17Q19 4 22 0q8 4 12 14zM75 17Q81 4 78 0q-8 4-12 14z" fill="#ffb3c7"/>',
  '<ellipse cx="50" cy="13" rx="27" ry="7" fill="#f7f2e8"/><path d="M30 12c-11-3-8-20 5-18 3-9 27-9 30 0 13-2 16 15 5 18z" fill="#fff"/>',
];

// 深色史萊姆的嘴巴改用淺色，不然看不見
const dark = (base, svg) => (parseInt(base.slice(3, 5), 16) < 0x40 && parseInt(base.slice(1, 3), 16) < 0x40 ? svg.replaceAll('#1c1430', '#e9dcff') : svg);

let uid = 0;
/** face: happy worry panic sleep dead sly joy */
export function slimeSVG(c = 0, { hat = 0, face = 'happy', color } = {}) {
  const base = color || COLORS[c] || COLORS[0], id = 's' + ++uid;
  const eye = EYES[face] || EYES.happy;
  return `<svg class="slime" viewBox="0 -20 100 112" aria-hidden="true"><defs><clipPath id="${id}"><path d="M50 14C70 14 85 36 91 58 97 82 84 88 50 88S3 82 9 58C15 36 30 14 50 14z"/></clipPath></defs>
<g clip-path="url(#${id})"><rect x="0" y="0" width="100" height="92" fill="${base}"/><path d="M0 60Q24 86 58 82T100 44V92H0z" fill="${mix(base, '#1c1430', 0.2)}"/><ellipse cx="34" cy="30" rx="11" ry="6" transform="rotate(-38 34 30)" fill="${mix(base, '#ffffff', 0.62)}"/><circle cx="23" cy="43" r="3" fill="${mix(base, '#ffffff', 0.62)}"/></g>
${eye(36)}${eye(64)}${dark(base, MOUTH[face] || MOUTH.happy)}${HAT[hat] || ''}</svg>`;
}
export const slime = (p, o = {}) => h('span.av', { svg: slimeSVG(p?.c, { hat: p?.hat, ...o }) });

// ---- 音效：全部用程式合成，不需要下載 ----
let ac = null, muted = localStorage.getItem('sp-mute') === '1';
export const sound = {
  get muted() { return muted; },
  toggle() { muted = !muted; localStorage.setItem('sp-mute', muted ? '1' : '0'); return muted; },
  unlock() {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!ac && C) ac = new C();
    if (ac?.state !== 'running') ac?.resume?.().catch(() => {});
  },
  tone(f, d = 0.12, type = 'triangle', v = 0.18, when = 0, to = null) {
    if (muted || !ac || ac.state !== 'running') return;
    const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
  },
  noise(d = 0.3, v = 0.3) {
    if (muted || !ac || ac.state !== 'running') return;
    const n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = v; s.connect(g).connect(ac.destination); s.start();
  },
  tap() { this.tone(520, 0.07, 'triangle', 0.14, 0, 760); },
  pop() { this.tone(340 + Math.random() * 240, 0.09, 'sine', 0.24, 0, 1100); },
  ok() { this.tone(660, 0.1); this.tone(990, 0.18, 'triangle', 0.2, 0.09); },
  bad() { this.tone(210, 0.28, 'sawtooth', 0.12, 0, 90); },
  tick() { this.tone(880, 0.05, 'square', 0.05); },
  go() { this.tone(523, 0.1); this.tone(784, 0.1, 'triangle', 0.18, 0.1); this.tone(1046, 0.24, 'triangle', 0.2, 0.2); },
  pump(n) { this.tone(150 + n * 16, 0.16, 'sine', 0.3, 0, 260 + n * 22); },
  boom() { this.noise(0.7, 0.55); this.tone(130, 0.6, 'sawtooth', 0.25, 0, 36); },
  alarm() { this.tone(740, 0.13, 'square', 0.12); this.tone(560, 0.22, 'square', 0.12, 0.13); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.26, 'triangle', 0.2, i * 0.11)); },
};
export const buzz = (p) => { try { navigator.vibrate?.(p); } catch { /* iPhone 不支援 */ } };

export function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = (n) => Math.floor(f() * n);
  f.pick = (x) => x[f.int(x.length)];
  f.shuffle = (x) => { const b = [...x]; for (let i = b.length - 1; i > 0; i--) { const j = f.int(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  return f;
}

/** 每個畫格呼叫一次；回傳停止函式 */
export function loop(fn) {
  let on = true, id;
  const run = () => { if (!on) return; fn(); id = requestAnimationFrame(run); };
  id = requestAnimationFrame(run);
  return () => { on = false; cancelAnimationFrame(id); };
}

export function toast(text) {
  document.querySelector('.toast')?.remove();
  const t = h('div.toast', { role: 'status' }, text);
  document.body.append(t); setTimeout(() => t.remove(), 2600);
}

export function confetti(n = 60) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = h('div.confetti');
  for (let i = 0; i < n; i++) box.append(h('i', { style: { left: Math.random() * 100 + '%', background: COLORS[i % 11], animationDelay: Math.random() * 0.9 + 's', animationDuration: 2 + Math.random() * 1.6 + 's' } }));
  document.body.append(box); setTimeout(() => box.remove(), 4800);
}
