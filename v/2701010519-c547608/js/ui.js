// 小工具：建立元素、音效、震動。角色插圖在 chars.js
import { report } from './engine/load.js';
import { slimeSVG, COLORS } from './chars.js';
import { layer } from './stage.js';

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

export { slimeSVG, COLORS };
export const slime = (p, o = {}) => h('span.av', { svg: slimeSVG(p?.c, { hat: p?.hat, ...o }) });

// ---- 音效：全部用程式合成，不需要下載 ----
let ac = null, muted = localStorage.getItem('sp-mute') === '1';
export const sound = {
  get muted() { return muted; }, get ctx() { return ac; },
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
  const run = () => { if (!on) return; id = requestAnimationFrame(run); try { fn(); } catch (e) { report(e); } }; // 一格畫壞了，下一格繼續畫
  id = requestAnimationFrame(run);
  return () => { on = false; cancelAnimationFrame(id); };
}

export function toast(text) {
  document.querySelector('.toast')?.remove();
  const t = h('div.toast', { role: 'status' }, text);
  layer.append(t); setTimeout(() => t.remove(), 2600);
}

export function confetti(n = 60) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = h('div.confetti');
  for (let i = 0; i < n; i++) box.append(h('i', { style: { left: Math.random() * 100 + '%', background: COLORS[i % 11], animationDelay: Math.random() * 0.9 + 's', animationDuration: 2 + Math.random() * 1.6 + 's' } }));
  layer.append(box); setTimeout(() => box.remove(), 4800);
}
