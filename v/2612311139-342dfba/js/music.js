// 背景音樂：用程式即時演奏，不用下載。只有房主的手機（或大螢幕）會放，免得每支手機各放各的。
import { sound } from './ui.js';
const N = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, hz = (m) => 440 * 2 ** ((m - 69) / 12);
const note = (s) => { const m = /^([a-g])(#|b)?(\d)$/.exec(s); return m ? 12 * (+m[3] + 1) + N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) : null; };
const seq = (s) => s.replaceAll('|', ' ').trim().split(/\s+/);
// 一格是八分音符。lead：主旋律，_ 延長，- 休息。ch：每小節一個和弦（根音 + 性質）。drum：k 大鼓 s 小鼓 h 銅鈸
const SONG = {
  lobby: { bpm: 108, sw: 0.12, ch: ['c4', 'a3m', 'f3', 'g3', 'c4', 'a3m', 'd4m', 'g3'], lead: 'g5 - e5 - g5 - a5 _ | g5 _ e5 - c5 _ - - | a5 - f5 - a5 - c6 _ | b5 _ a5 _ g5 _ - - | e6 - d6 - c6 - g5 _ | a5 _ c6 - a5 _ - - | f5 - a5 - d6 - c6 _ | b5 _ g5 _ - - - -', drum: 'k h s h k k s h', arp: 1 },
  night: { bpm: 126, sw: 0.1, ch: ['a3m', 'a3m', 'f3', 'g3', 'a3m', 'c4', 'd4m', 'e4'], lead: 'a5 - c6 d6 e6 - d6 c6 | a5 - g5 - a5 _ - - | c6 - a5 g5 f5 - g5 a5 | g5 - d5 - e5 _ - - | a5 - c6 d6 e6 - g6 e6 | d6 - c6 - e6 _ - - | d6 c6 a5 - d6 c6 a5 - | b5 - g#5 - e5 _ - -', drum: 'k h s h k h s s', bass: 1 },
  trip: { bpm: 120, sw: 0.14, ch: ['g3', 'g3', 'c4', 'd4', 'e4m', 'c4', 'a3m', 'd4'], lead: 'd5 - g5 - b5 - d6 _ | c6 b5 a5 - b5 _ g5 - | e5 - g5 - c6 - e6 _ | d6 c6 b5 - a5 _ - - | b5 - e6 - d6 - b5 _ | c6 - a5 - g5 _ e5 - | a5 - c6 - e6 - d6 c6 | b5 - a5 - g5 _ - -', drum: 'k h s h k h s h', arp: 1 },
  kart: { bpm: 158, ch: ['e3m', 'e3m', 'c4', 'd4', 'e3m', 'g3', 'a3m', 'b3'], lead: 'e5 e5 - g5 - a5 b5 - | d6 - b5 a5 - g5 a5 - | g5 g5 - c6 - b5 g5 - | a5 - f#5 d5 - e5 f#5 - | e5 e5 - g5 - a5 b5 - | d6 - e6 d6 - b5 g5 - | c6 - b5 a5 - c6 e6 - | d#6 _ _ - b5 _ - -', drum: 'k h s h k k s h', bass: 1 },
  blast: { bpm: 140, ch: ['d4m', 'd4m', 'a#3', 'c4', 'd4m', 'f3', 'g3m', 'a3'], lead: 'd5 - f5 d5 - a5 - g#5 | a5 - f5 - d5 _ - - | f5 - a#5 f5 - d6 - c6 | c6 - g5 - e5 _ - - | d5 - f5 d5 - a5 - d6 | c6 - a5 - f5 _ - - | g5 a#5 d6 - a#5 g5 - - | a5 - c#6 - e6 _ - -', drum: 'k h s h k h s h', bass: 1 },
  rope: { bpm: 132, sw: 0.08, ch: ['f3', 'g3', 'e3m', 'a3m', 'f3', 'g3', 'c4', 'c4'], lead: 'a5 - c6 a5 - g5 a5 - | b5 - d6 b5 - a5 g5 - | g5 - b5 g5 - e5 g5 - | a5 _ e5 - c5 _ - - | a5 - c6 a5 - c6 e6 - | d6 - b5 g5 - b5 d6 - | e6 - d6 c6 - g5 c6 - | c6 _ _ - e6 - g6 -', drum: 'k h s h k k s h', arp: 1, bass: 1 },
  slap: { bpm: 128, ch: ['a3m', 'a3m', 'a3m', 'e4', 'f3', 'd4m', 'e4', 'e4'], lead: 'a4 - - c5 - - e5 - | d#5 - e5 - - - - - | a4 - - c5 - - e5 - | g#5 - e5 - - - - - | f5 - - e5 - - c5 - | d5 - f5 - - - - - | e5 - - d5 - - c5 - | b4 - g#4 - - - - -', drum: 'k - s - k k s -', bass: 1 },
};
// 拉大網：船歌
SONG.fish = { bpm: 134, sw: 0.16, ch: ['d4m', 'd4m', 'c4', 'c4', 'd4m', 'f3', 'g3m', 'a3'], lead: 'd5 - d5 f5 a5 - a5 - | f5 - e5 d5 a4 _ - - | c5 - c5 e5 g5 - g5 - | e5 - d5 c5 g4 _ - - | d5 - f5 a5 d6 - c6 a5 | f5 - a5 - c6 _ a5 - | a#5 - a5 g5 d5 - g5 - | e5 - c#5 - a4 _ - -', drum: 'k h s h k k s h', bass: 1 };
let cur = null, timer = null, at = 0, i = 0, out = null, speed = 1, vol = 0.5;
function tone(ac, f, t, d, type, v, cut) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.setValueAtTime(v, t + Math.max(0.02, d * 0.55)); g.gain.exponentialRampToValueAtTime(0.0008, t + d); let e = o; if (cut) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; o.connect(q); e = q; } e.connect(g).connect(out); o.start(t); o.stop(t + d + 0.03); }
let hiss = null; function drum(ac, k, t) { if (k === 'k') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); g.gain.setValueAtTime(0.42, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); o.connect(g).connect(out); o.start(t); o.stop(t + 0.18); return; } if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate * 0.2, ac.sampleRate); const a = hiss.getChannelData(0); for (let j = 0; j < a.length; j++) a[j] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(), sn = k === 's'; s.buffer = hiss; q.type = sn ? 'bandpass' : 'highpass'; q.frequency.value = sn ? 1900 : 7500; g.gain.setValueAtTime(sn ? 0.22 : 0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + (sn ? 0.12 : 0.04)); s.connect(q).connect(g).connect(out); s.start(t); s.stop(t + 0.15); }
function step(ac, S, n, t, d) {
  const bar = Math.floor(n / 8) % S.ch.length, b = n % 8, c = /^([a-g]#?\d)(m)?$/.exec(S.ch[bar]), root = note(c[1]), tri = [0, c[2] ? 3 : 4, 7, 12]; const L = S.L, x = L[n % L.length]; if (x !== '-' && x !== '_') { let len = 1; while (L[(n + len) % L.length] === '_') len++; const m = note(x); tone(ac, hz(m), t, d * len * 0.95, 'square', 0.075, 2600); tone(ac, hz(m) * 1.004, t, d * len * 0.95, 'triangle', 0.07); }
  const base = root - 12 - (root > 60 ? 12 : 0); if (S.bass) tone(ac, hz(base + (b % 4 === 3 ? 12 : 0)), t, d * 0.8, 'sawtooth', 0.12, 620); else if (b % 2 === 0) tone(ac, hz(base + (b === 4 ? 7 : 0)), t, d * 1.6, 'triangle', 0.22); if (S.arp) tone(ac, hz(root + 12 + tri[(b * 3) % 4]), t, d * 0.7, 'triangle', 0.045); else if (b === 2 || b === 6) for (const k of tri.slice(0, 3)) tone(ac, hz(root + 12 + k - (root > 58 ? 12 : 0)), t, d * 0.5, 'square', 0.022, 1800);
  const k = S.D[b]; if (k !== '-') drum(ac, k, t);
}
function pump() {
  const ac = sound.ctx; if (!cur || !ac || ac.state !== 'running') return; if (sound.muted || document.hidden) { if (out) { out.disconnect(); out = null; } at = 0; return; }
  if (!out) { out = ac.createGain(); out.gain.value = vol; out.connect(ac.destination); at = 0; } if (at < ac.currentTime) at = ac.currentTime + 0.06; const S = SONG[cur]; while (at < ac.currentTime + 0.35) { const d = 30 / (S.bpm * speed), sw = (i % 2 ? 1 : 0) * (S.sw || 0) * d; step(ac, S, i, at + sw, d); at += d; i++; }
}
export const music = {
  play(id) { const k = SONG[id] ? id : null; if (k === cur) return; this.stop(); if (!k) return; cur = k; SONG[k].L ??= seq(SONG[k].lead); SONG[k].D ??= seq(SONG[k].drum); i = 0; at = 0; speed = 1; timer = setInterval(pump, 90); },
  stop() { clearInterval(timer); timer = null; cur = null; if (out && sound.ctx) { const o = out; o.gain.setTargetAtTime(0, sound.ctx.currentTime, 0.12); setTimeout(() => o.disconnect(), 600); } out = null; },
  /** 時間快到時加快 */ speed(x) { speed = x; }, get id() { return cur; }, /** 錄影用：改接到別的輸出 */ set out(g) { out = g; }, set volume(v) { vol = v; if (out) out.gain.value = v; }, SONG, step,
};
