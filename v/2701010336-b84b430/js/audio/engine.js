// 演奏：把 songs.js 的樂譜排成一個一個音，跟著戰況加減樂器、加快、換成激戰版，關鍵時刻停半拍再打一聲重擊。
// 樂譜寫法看 songs.js 開頭。這裡不碰畫面和遊戲規則，也能在離線的 AudioContext 裡跑（試聽檔、demo 影片）。
import { hz, noteKey, get, has, need } from './synth.js';
const { floor, max, min, round } = Math, NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export const midi = (s) => { const m = /^([a-g])(#|b)?(\d)$/.exec(s); return m ? 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) : null; };
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], 9: [0, 4, 10, 14], M9: [0, 4, 11, 14], m9: [0, 3, 10, 14], add9: [0, 4, 7, 14], sus4: [0, 5, 7], sus2: [0, 2, 7], dim: [0, 3, 6], m7b5: [0, 3, 6, 10], aug: [0, 4, 8], 5: [0, 7, 12], '7b9': [0, 4, 10, 13], '7sus4': [0, 5, 7, 10] };
/** 和弦：'Am7'、'F/C'、'Bb'。回傳 { r 根音 0 到 11, t 組成音, b 低音 } */
export const chord = (s) => { const m = /^([A-G])(#|b)?([^/]*)(?:\/([A-G])(#|b)?)?$/.exec(s), pc = (n, a) => (NOTE[n.toLowerCase()] + (a === '#' ? 1 : a === 'b' ? -1 : 0) + 12) % 12; if (!m || !QUAL[m[3]]) throw Error('和弦寫錯：' + s); const r = pc(m[1], m[2]); return { r, t: QUAL[m[3]], b: m[4] ? pc(m[4], m[5]) : r }; };
const near = (pc, lo) => lo + ((((pc - lo) % 12) + 12) % 12), words = (s) => s.replaceAll('|', ' ').trim().split(/\s+/);
/** 和弦排在 lo 以上最近的位置，換和弦時手不用跳很遠 */
const voice = (c, lo) => [...new Set(c.t.map((x) => near((c.r + x) % 12, lo)))].sort((a, b) => a - b);

/** 一段旋律：一格一個音，_ 延長、- 休息、a,b 把一格平分、~ 接在音後面表示輕一點、! 重一點 */
function line(s, per) {
  const out = []; let last = null; words(s).forEach((w, i) => { const sub = w.split(','); sub.forEach((q, j) => { const o = i + j / sub.length, d = 1 / sub.length; if (q === '_') { if (last) last.d += d; return; } if (q === '-') { last = null; return; } const v = q.endsWith('!') ? 1.25 : q.endsWith('~') ? 0.6 : 1, m = midi(q.replace(/[!~]$/, '')); if (m == null) throw Error('音寫錯：' + q); out.push((last = { o, d, m, v })); }); }); return { ev: out, n: words(s).length / per };
}
const drumV = { x: 0.8, X: 1.15, o: 0.4, '.': 0, '-': 0 };
/** 把一段（A、B…）排成每一格要彈的音 */
function section(S, sec, name) {
  const per = S.bar || 8, bars = words(sec.ch), n = bars.length, steps = Array.from({ length: n * per }, () => []), ch = bars.map((b) => b.split(',').map(chord)), at = (b, o) => { const c = ch[b]; return c[min(c.length - 1, floor((o / per) * c.length))]; };
  const put = (k, b, o, e) => { let s = b * per + floor(o + 1e-6), f = o - floor(o + 1e-6); if (s < n * per) steps[s].push({ ...e, k, o: f }); }, lines = {};
  for (const [k, P] of Object.entries(S.P)) {
    const own = sec[k], bar = (b) => (P.on === 'last' ? b === n - 1 : P.on === 'first' ? b === 0 : P.on === 'even' ? b % 2 === 1 : true); if (own === 0) continue;
    if (P.kit) { const K = own || P.kit; for (const [dr, pat] of Object.entries(K)) { const W = words(pat); for (let b = 0; b < n; b++) { if (!bar(b)) continue; const w = W[b % W.length]; [...w].forEach((c, i) => { const v = drumV[c]; if (v) put(k, b, (i * per) / w.length, { dr, v }); }); } } continue; }
    if (P.arp) { const W = words(own || P.arp), lo = midi(P.at || 'c4'); for (let b = 0; b < n; b++) { if (!bar(b)) continue; const w = W[b % W.length]; [...w].forEach((c, i) => { if (c === '.' || c === '-') return; const o = (i * per) / w.length, V = voice(at(b, o), lo), q = parseInt(c, 16), L = per / w.length; let d = L; for (let j = i + 1; j < w.length && w[j] === '-'; j++) d += L; put(k, b, o, { m: V[q % V.length] + 12 * floor(q / V.length), d, v: i % (w.length / (per / 2)) ? 0.8 : 1 }); }); } continue; }
    if (P.comp) { const W = words(own || P.comp), lo = midi(P.at || 'g3'); for (let b = 0; b < n; b++) { if (!bar(b)) continue; const w = W[b % W.length]; [...w].forEach((c, i) => { const v = drumV[c]; if (!v) return; const L = per / w.length, o = i * L; let d = L; for (let j = i + 1; j < w.length && w[j] === '-'; j++) d += L; const V = voice(at(b, o), lo); V.forEach((m, j) => put(k, b, o, { m, d: d * (P.gate || 0.9), v, st: j * (P.strum || 0) })); }); } continue; }
    if (P.bass) { const W = words(own || P.bass), lo = midi(P.at || 'e2'); for (let b = 0; b < n; b++) { if (!bar(b)) continue; const w = W[b % W.length]; [...w].forEach((c, i) => { if (c === '.' || c === '-') return; const L = per / w.length, o = i * L, C = at(b, o), r = near(C.b, lo); let d = L; for (let j = i + 1; j < w.length && w[j] === '-'; j++) d += L; const nx = near(at((b + 1) % n, 0).b, lo), has = (x) => C.t.some((t) => t % 12 === x), th = has(4) ? 4 : has(3) ? 3 : has(5) ? 5 : 2, fi = has(7) ? 7 : has(6) ? 6 : has(8) ? 8 : 7, m = { 1: r, 3: near((C.r + th) % 12, lo), 5: near((C.r + fi) % 12, r), 4: near((C.r + fi) % 12, lo), 8: r + 12, 6: r + 9, 7: near((C.r + (has(11) ? 11 : 10)) % 12, lo), a: nx - 1, b: nx + 2, c: nx + 1 }[c]; if (m == null) throw Error('低音寫錯：' + w); put(k, b, o, { m, d: d * (P.gate || 0.92), v: i ? 0.9 : 1 }); }); } continue; }
    const src = P.of ? null : own || P.line; if (!src) continue; const l = (lines[k] = line(src, per)); if (l.n !== floor(l.n) || (own && l.n !== n)) throw Error(`${S.id || ''} ${name}.${k} 有 ${l.n} 小節，應該是 ${n}`); for (let r = 0; r * l.n < n; r++) for (const e of l.ev) if (bar(r * l.n + floor(e.o / per))) put(k, r * l.n, e.o, e);
  }
  for (const [k, P] of Object.entries(S.P)) if (P.of && sec[k] !== 0) for (const e of lines[P.of]?.ev || []) { if (P.on === 'even' && floor(e.o / per) % 2 === 0) continue; // 跟著別的聲部：third 找和弦裡比較低的音一起唱，oct 高低八度，dly 慢幾格當回音
    let m = e.m + 12 * (P.oct || 0); if (P.third) { const b = floor(e.o / per), C = at(b, e.o % per), pcs = C.t.map((t) => (C.r + t) % 12); let q = m - 3; while (q > m - 10 && !pcs.includes(((q % 12) + 12) % 12)) q--; m = q; } put(k, 0, e.o + (P.dly || 0), { ...e, m });
  }
  return { n, per, steps, ch };
}
const made = new Map();
export function compile(S) { let c = made.get(S); if (!c) { const secs = {}; for (const k of new Set([...S.form, ...(S.hot || [])])) secs[k] = section(S, S[k], k); made.set(S, (c = secs)); } return c; }

/** 現在該放哪個環境音：[名稱, 音量]，或照時間排的陣列（null 是那段不放） */
const bedAt = (A, act = 0) => (A.some(Array.isArray) ? (A[act] === undefined ? A.at(-1) : A[act]) : A);
/** 這首歌會用到哪些聲音，照出場順序。act 第幾個時間、hot 激戰版、key 移調 */
function keysOf(S, act = 0, hot = false, key = 0) {
  const out = new Set(), C = compile(S), tr = (S.tr?.[act] || 0) + (hot ? S.up ?? 2 : 0) + key, first = [...S.form.slice(0, 1), ...new Set(hot ? S.hot || S.form : S.form)];
  for (const f of hot ? first.slice(1) : first) for (const st of C[f].steps) for (const e of st) { const P = S.P[e.k]; if (P.a && !P.a.includes(String(act))) continue; out.add(e.dr ? '*' + e.dr : noteKey(Array.isArray(P.i) ? P.i[act] || P.i.at(-1) : P.i, e.m + tr + 12 * (P.o || 0))); } return [...out];
}
/** 每首都可能用到的：重擊、心跳、滴答、進激戰版的鼓 */
const COMMON = () => { const o = ['tick', 'tock', 'heart', 'heart2', 'rise', 'boom', 'cr', 's', 'tM', 'tH'].map((d) => '*' + d); for (const X of Object.values(STING)) { for (const [d] of X.d) o.push('*' + d); for (const [n, iv, , , tr] of X.n) for (const i of iv) for (let r = 55; r < 67; r++) o.push(noteKey(n, r + i + tr)); } return [...new Set(o)]; };
/** 一首歌正在演奏。at 是下一格的時間 */
class Track {
  constructor(B, S, st, t, once, key = 0) {
    this.B = B; this.S = S; this.C = compile(S); this.once = once; this.at = t; this.i = 0; this.x = 0; this.form = S.form; this.hot = false; this.heat = st.heat || 0; this.bp = 0; this.grid = []; this.end = 0; this.fill = -1; this.ch = {}; this.key = key;
    const ac = B.ac, o = (this.out = ac.createGain()); o.gain.value = 1; o.connect(B.bus); this.wet = ac.createGain(); this.wet.gain.value = S.wet ?? 0.5; if (B.rev) { B.space(S); this.wet.connect(B.rev); } this.born = ac.currentTime;
    this.beds = []; if (!once) this.air(st, t);
  }
  /** 環境音：一直循環，音樂剛開始時慢慢出來 */
  air(st, t) { const A = this.S.amb; if (!A) return; const n = bedAt(A, st.act), k = n?.[0]; if (this.bedK === k) return; this.bedK = k; if (k && !this.B.get('~' + k)) { this.bedK = null; return; } for (const b of this.beds) { b.g.gain.setTargetAtTime(0, t, 0.5); b.s.stop(t + 3); } this.beds = []; if (!k) return; const ac = this.B.ac, a = this.B.get('~' + k), s = ac.createBufferSource(), g = ac.createGain(); s.buffer = a.b; s.loop = true; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(n[1], t + 1.6); s.connect(g).connect(this.out); s.start(t); this.beds.push({ s, g }); }
  chan(k) { let c = this.ch[k]; if (c) return c; const P = this.S.P[k], ac = this.B.ac; c = ac.createGain(); c.gain.value = (P.v ?? 0.5) * (this.S.g ?? 0.6); let e = c; if (P.p && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = P.p; c.connect(p); e = p; } e.connect(this.out); const r = P.r ?? (P.kit ? 0.12 : P.bass ? 0 : 0.3); if (r && this.B.rev) { const s = ac.createGain(); s.gain.value = r; e.connect(s).connect(this.wet); } return (this.ch[k] = c); }
  tempo(st) { const S = this.S, want = S.bpm * (S.bp?.[st.act || 0] ?? 1) * (st.sp || 1) * (this.hot ? S.hx || 1.14 : 1 + (S.hb ?? 0.05) * this.heat); this.bp = this.bp ? this.bp + (want - this.bp) * 0.25 : want; return 30 / this.bp; }
  step(st) {
    const S = this.S, sec = this.C[this.form[this.x % this.form.length]], per = sec.per, b0 = this.i % per === 0, t = this.at, d = this.tempo(st); const w = min(1, st.heat || 0); this.heat += max(-0.03, min(0.07, w - this.heat));
    if (b0) { this.B.space(S); if (!this.once) this.air(st, t); }
    if (b0 && !this.once && this.fill < 0 && !!st.hot !== this.hot && !(st.soft && !this.hot)) { if (st.hot && !st.soft) this.fill = 0; else this.turn(false); }
    if (this.fill >= 0) return this.roll(d, per);
    const lv = this.hot ? 1.5 : this.heat, tr = (S.tr?.[st.act || 0] || 0) + (this.hot ? S.up ?? 2 : 0) + this.key, sw = this.i % 2 ? (S.sw || 0) * d : 0, act = String(st.act || 0), cur = sec.steps[this.i];
    for (const e of cur) {
      const P = S.P[e.k], h = P.h ?? 0, lo = Array.isArray(h) ? h[0] : h, hi = Array.isArray(h) ? h[1] : 9; if (lv < lo || lv >= hi || (P.a && !P.a.includes(act)) || (st.soft && !P.q)) continue;
      const g = S.sw16 ? ((e.o * 2) % 1 ? S.sw16 * d * 0.5 : 0) : 0, hum = (Math.random() - 0.5) * (P.kit ? 0.004 : 0.01), tt = max(t, t + e.o * d + (e.o ? sw * (1 - e.o) : sw) + g + (e.st || 0) + (P.lag || 0) + hum), v = e.v * (0.94 + Math.random() * 0.12) * (this.once ? 1 : 0.84 + 0.2 * lv);
      if (e.dr) this.drum(e.k, e.dr, tt, v); else this.note(e.k, (Array.isArray(P.i) ? P.i[st.act || 0] || P.i.at(-1) : P.i), e.m + tr + 12 * (P.o || 0), tt, e.d * d, v);
    }
    const pu = S.pu || 2, bt = pu * (d * pu < 0.44 ? 2 : 1); if (st.beat > 0.02 && this.i % bt === 0 && !this.once) { const q = this.B; q.hit('heart', t, 0.95 * st.beat); q.hit('heart2', t + min(0.24, (d * bt) / 3), 0.7 * st.beat); }
    if (st.last && this.i % pu === 0) this.B.hit(this.i % (pu * 2) ? 'tock' : 'tick', t, 1.1);
    this.grid.push(t); if (this.grid.length > 24) this.grid.shift(); this.at += d; if (++this.i >= sec.steps.length) { this.i = 0; this.x++; if (this.once && this.x >= this.form.length) this.end = this.at; }
  }
  /** 第一小節要用的聲音：算好了才開始，最多等一秒半 */
  head() { if (this.hd) return this.hd; const st = this.B.st, a = st.act || 0, k = new Set(); for (const s of this.C[this.form[0]].steps.slice(0, this.C[this.form[0]].per)) for (const e of s) { const P = this.S.P[e.k]; if ((P.h ?? 0) > 0.2 || Array.isArray(P.h) || (P.a && !P.a.includes(String(a)))) continue; k.add(e.dr ? '*' + e.dr : noteKey(Array.isArray(P.i) ? P.i[a] || P.i.at(-1) : P.i, e.m + (this.S.tr?.[a] || 0) + this.key + 12 * (P.o || 0))); } return (this.hd = [...k]); }
  turn(on) { this.hot = on; this.form = on ? this.S.hot || this.S.form : this.S.form; this.x = 0; this.i = 0; }
  /** 進激戰版前的一小節：小鼓越滾越大聲、往上衝，最後空半拍 */
  roll(d, per) {
    const n = this.fill++, t = this.at, B = this.B; if (!n) { B.hit('rise', t + max(0, per * d - 1.95), 0.5); this.out.gain.setTargetAtTime(0.75, t, 0.1); } if (n < per - 1) { const v = 0.16 + (0.5 * n) / per; B.hit('s', t, v); B.hit('s', t + d / 2, v * 0.8); if (n % 2 === 0) B.hit(n < per / 2 ? 'tM' : 'tH', t, 0.5); if (this.S.P.bass) this.note('bass', this.S.P.bass.i, near((this.C[this.form[0]].ch[0][0].r + 7) % 12, 28), t, d * 0.7, 0.7); }
    this.grid.push(t); this.at += d; if (this.fill >= per) { this.fill = -1; this.turn(true); this.out.gain.setTargetAtTime(1, this.at - 0.01, 0.005); B.hit('cr', this.at, 0.5); B.hit('boom', this.at, 0.5); }
  }
  note(k, n, m, t, d, v) {
    const a = this.B.get(noteKey(n, m)); if (!a) return; const ac = this.B.ac, P = this.S.P[k], s = ac.createBufferSource(), g = ac.createGain(), len = a.b.duration, ring = P.ring && !a.s; s.buffer = a.b; s.playbackRate.value = hz(m) / a.f; g.gain.setValueAtTime(v, t); const rel = P.rel ?? (a.s ? 0.05 : 0.09), off = t + max(a.s ? 0.05 : P.stac ? 0.05 : 0.18, d * (ring ? 9 : P.leg ?? 0.96)); if (off < t + len) { g.gain.setValueAtTime(v, off); g.gain.setTargetAtTime(0, off, rel); } s.connect(g).connect(this.chan(k)); s.start(t); s.stop(min(t + len + 0.1, off + rel * 7));
  }
  drum(k, n, t, v) { const a = this.B.get('*' + n); if (!a) return; const ac = this.B.ac, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = a.b; g.gain.value = v; s.connect(g).connect(this.chan(k)); s.start(t); }
  /** 停下來。f 是幾秒淡出 */
  stop(t, f = 0.12) { const g = this.out.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, f); for (const b of this.beds) b.s.stop(t + f * 8); this.dead = t + f * 8; if (this.B.live) setTimeout(() => { try { this.out.disconnect(); this.wet.disconnect(); } catch { /* 已經斷開 */ } }, 1500 + f * 8000); }
}

// 關鍵時刻的一聲重擊：[打擊樂器, 音量, 晚幾秒]，和弦用那首歌現在的調
const STING = {
  down: { d: [['boom', 1], ['tL', 1.1], ['cr', 0.9]], n: [['brass', [0, 3, 6], 0.6, 0.5, -12], ['tri', [0], 0.9, 0.8, -24]], gap: 1 },
  up: { d: [['cr', 1.3], ['boom', 0.6], ['yay', 1.2, 0.05], ['clap', 0.9]], n: [['brass', [0, 4, 7], 0.55, 0.16, 0], ['brass', [0, 4, 7], 0.55, 0.16, 0, 0.17], ['brass', [5, 9, 12], 0.6, 0.6, 0, 0.34]], gap: 1 },
  near: { d: [['wH', 1.4], ['wL', 1.4, 0.14]], n: [['clar', [11], 0.5, 0.13, 0], ['clar', [10], 0.5, 0.13, 0, 0.16], ['clar', [9], 0.5, 0.13, 0, 0.32], ['clar', [8], 0.55, 0.55, 0, 0.48]], gap: 1 },
  hit: { d: [['boom', 0.8], ['cr', 1.1]], n: [['brass', [0, 7, 12], 0.55, 0.3, -12]], gap: 1 },
  good: { d: [['spark', 1.2], ['clap', 0.8]], n: [['glock', [0, 4, 7, 12], 0.5, 0.5, 12]], gap: 0 },
};

/** 樂隊：管音量、殘響、現在這首和接下來要放的。st 是現在的氣氛 */
export class Band {
  constructor(ac, dest, { live = false, rev = true, vol = 1 } = {}) {
    this.ac = ac; this.live = live; this.st = { heat: 0 }; this.vol = ac.createGain(); this.vol.gain.value = vol; const c = ac.createDynamicsCompressor(); c.threshold.value = -9; c.knee.value = 8; c.ratio.value = 4; c.attack.value = 0.004; c.release.value = 0.16; this.cmp = c; c.connect(this.vol).connect(dest);
    this.gate = ac.createGain(); this.wob = ac.createDelay(0.1); this.wob.delayTime.value = 0.02; this.lfo = ac.createOscillator(); this.lfo.frequency.value = 0.85; this.dep = ac.createGain(); this.dep.gain.value = 0; this.lfo.connect(this.dep).connect(this.wob.delayTime); this.lfo.start(); this.bus = ac.createGain(); this.bus.connect(this.wob).connect(this.gate).connect(c);
    this.get = (k) => get(k, live); this.fx = ac.createGain(); this.fx.gain.value = 0.55; this.fx.connect(c); if (rev) { this.rev = ac.createConvolver(); this.rev.normalize = false; this.rev.connect(this.bus); } this.cur = null; this.q = null; this.stung = -9;
  }
  /** 先把聲音準備好：短音樂、這首現在的版本、環境音，再來是激戰版和重擊 */
  ready(S, jin) { if (!this.live) return; const a = this.st.act || 0, sp = (X) => (X && this.rev ? ['=' + (X.rv ?? 1.2) + '@' + this.ac.sampleRate] : []), A = S?.amb && bedAt(S.amb, a); need([...(jin ? [...keysOf(jin, 0, false, this.key(S)), ...sp(jin)] : []), ...(S ? [...keysOf(S, a), ...sp(S)] : []), ...(A?.[0] ? ['~' + A[0]] : []), ...(S ? keysOf(S, a, true) : []), ...COMMON()], true); }
  space(S) { const k = '=' + (S.rv ?? 1.2) + '@' + this.ac.sampleRate; if (!this.rev || this.rvs === k) return; const a = this.get(k); if (a) { this.rev.buffer = a.b; this.rvs = k; } }
  hit(n, t, v) { const a = this.get('*' + n); if (!a) return; const ac = this.ac, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = a.b; g.gain.value = v; s.connect(g).connect(this.fx); s.start(max(t, ac.currentTime)); }
  tone(n, m, t, d, v) { const a = this.get(noteKey(n, m)); if (!a) return; const ac = this.ac, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = a.b; s.playbackRate.value = hz(m) / a.f; g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0, t + d, 0.06); s.connect(g).connect(this.fx); s.start(t); s.stop(t + d + 0.5); }
  /** 換歌。jin：先放一段短音樂，放完剛好接上 */
  play(S, t, jin) { this.ready(S, jin); this.cur?.stop(t, 0.09); this.q = null; if (jin) { this.cur = new Track(this, jin, this.st, t + 0.05, true, this.key(S)); this.q = S; } else this.cur = S ? new Track(this, S, this.st, t + 0.06) : null; }
  /** 中間插一段短音樂，放完接著原本那首 */
  cut(jin, t) { const c = this.cur; if (!c || c.once) return this.play(this.q || null, t, jin); const S = c.S; if (this.live) need(keysOf(jin, 0, false, this.key(S))); c.stop(t, 0.06); this.cur = new Track(this, jin, this.st, t + 0.04, true, this.key(S)); this.q = S; }
  /** 短音樂都寫成 C 調，放的時候移到下一首的調，接起來才順 */
  key(S) { if (!S) return 0; const r = compile(S)[S.form[0]].ch[0][0].r + (S.tr?.[this.st.act || 0] || 0); return ((((r + 6) % 12) + 12) % 12) - 6; }
  stop(t) { this.cur?.stop(t); this.cur = null; this.q = null; }
  /** 關鍵時刻：馬上安靜半拍，下一拍打下去，音樂再接著走 */
  sting(k, t) {
    const X = STING[k], c = this.cur; if (!X || this.quiet || t - this.stung < 2.5) return; if (X.gap) this.stung = t; let at = t + 0.03, r = 9;
    if (c) { const d = 30 / (c.bp || 120), g = c.grid.filter((x) => x > t + (X.gap ? 0.2 : 0.02)); at = g[0] ?? max(t + 0.24, c.at); while (at < t + (X.gap ? 0.2 : 0.02)) at += d; const s = c.C[c.form[c.x % c.form.length]], b = floor(c.i / s.per); r = s.ch[b]?.[0].r ?? 0; r += (c.S.tr?.[this.st.act || 0] || 0) + (c.hot ? c.S.up ?? 2 : 0); if (X.gap) { const q = this.gate.gain; q.cancelScheduledValues(t); q.setTargetAtTime(0, t, 0.012); q.setValueAtTime(0, at - 0.004); q.linearRampToValueAtTime(1, at); } }
    for (const [n, v, o = 0] of X.d) this.hit(n, at + o, v); const root = near(((r % 12) + 12) % 12, 55); for (const [n, iv, v, d, tr, o = 0] of X.n) for (const i of iv) this.tone(n, root + i + tr, at + o, d, v / Math.sqrt(iv.length));
  }
  set(o, t = this.ac.currentTime) { const act = this.st.act; Object.assign(this.st, o); if (o.wob != null) this.dep.gain.setTargetAtTime(0.0062 * min(1, o.wob), t, 0.3); if (o.act != null && o.act !== act && this.cur) { this.ready(this.cur.once ? this.q : this.cur.S, this.cur.once ? this.cur.S : null); if (!this.cur.once) this.cur.air(this.st, this.cur.at); } if (o.low != null && o.low !== this.low) { this.low = o.low; this.bus.gain.setTargetAtTime(o.low ? 0.45 : 1, t, 0.25); } if (o.hush != null && !!o.hush !== !!this.quiet) { this.quiet = !!o.hush; const q = this.gate.gain; q.cancelScheduledValues(t); q.setTargetAtTime(this.quiet ? 0 : 1, t, this.quiet ? 0.015 : 0.03); } }
  /** 排到 until 這個時間為止 */
  run(until) { for (let n = 0; n < 4000 && this.cur && this.cur.at < until; n++) { const c = this.cur; if (c.end) { const t = c.at; this.cur = null; if (this.q) { const S = this.q; this.q = null; this.cur = new Track(this, S, this.st, t); } continue; } if (this.live && !c.x && !c.i && this.ac.currentTime - c.born < 1.5 && !c.head().every(has)) { c.at = Math.max(c.at, this.ac.currentTime + 0.1); return; } c.step(this.st); } if (this.cur?.end && !this.q && this.cur.at < until + 0.4) this.cur = null; }
}
