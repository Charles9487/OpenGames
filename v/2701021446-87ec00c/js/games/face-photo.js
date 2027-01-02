// 史萊姆吊臂拼臉：選照片、決定怎麼切、縮成小張、分段送出去，還有收別人的照片。
// 切法有兩種：人臉拆成五官（mode 是 face，拖圈圈對準），其他照片切下四塊拼圖（mode 是 cut，拖框框選地方）。先自動判斷，玩家可以自己換。
// 送出去之前用這一場的隨機鑰匙加密（seal.js），規則那邊只經手亂碼，收到的手機才解開。
// 照片只在記憶體裡：不寫進儲存空間、不放進網址，離開這一頁就沒了。送出去的是重新畫過的 380×380 小圖，拍照地點這類資料不會跟著出去。
import { h, sound, buzz } from '../ui.js';
import { full, unfull } from '../stage.js';
import { GUESS, PARTS, CUTS, CUT, EDGE, KIND } from '../face-sim.js';
import { find } from './face-find.js';
import { jigsaw } from './face-art.js';

const SIDE = 380, CHUNK = 12000, { min, max, abs, hypot, atan2, round, cos, sin } = Math, cl = (v, a, b) => max(a, min(b, v)), COL = { eyeL: '#ffe14d', eyeR: '#ffb13b', nose: '#7dffb0', mouth: '#ff9ad0', p1: '#ffe14d', p2: '#7dffb0', p3: '#7ad8ff', p4: '#ff9ad0' };
/** 這支手機上一場用的照片，再玩一場可以直接用。重新整理就不見了 */
let kept = null;
const open = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

/** 挑四個適合切下來的地方：東西多、顏色變化大，而且不會疊在一起。c 是已經擺好的正方形照片 */
export function spots(c) {
  const n = 48, s = document.createElement('canvas'); s.width = s.height = n; const g = s.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data, E = new Float32Array(n * n); for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) { const p = (y * n + x) * 4; let e = 0; for (let k = 0; k < 3; k++) e += min(60, abs(d[p + k] - d[p + 4 + k])) + min(60, abs(d[p + k] - d[p + n * 4 + k])); E[y * n + x] = e; }
  const L = [], r = (CUT / 4) * n; for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) { const x = (i / 3 - 1) * EDGE, y = (j / 3 - 1) * EDGE, X = ((x + 1) / 2) * n, Y = ((y + 1) / 2) * n; let e = 0, m = 0; for (let b = max(0, round(Y - r)); b < min(n, Y + r); b++) for (let a = max(0, round(X - r)); a < min(n, X + r); a++) { e += E[b * n + a]; m++; } L.push([x, y, e / m + 4 - hypot(x, y) * 3]); }
  L.sort((a, b) => b[2] - a[2]); const pick = (got, from) => { if (got.length === 4) return got; for (let i = from; i < L.length; i++) if (got.every((q) => apart(q, L[i]))) { const o = pick([...got, L[i]], i + 1); if (o) return o; } return null; };
  const o = pick([], 0).sort((a, b) => a[1] - b[1]); if (o[0][0] > o[1][0]) o.splice(0, 2, o[1], o[0]); if (o[2][0] > o[3][0]) o.splice(2, 2, o[3], o[2]); return Object.fromEntries(CUTS.map((k, i) => [k, [o[i][0], o[i][1], CUT, CUT]]));
}
const apart = (a, b) => max(abs(a[0] - b[0]), abs(a[1] - b[1])) > CUT * 1.2;

/** 選照片的畫面。c() 拿最新的狀態；done(f, 圖, p, q) 是送出去之後，讓自己這邊也先有圖 */
export function studio(c, done) {
  let img = null, at = { x: 0, y: 0, s: 1, r: 0 }, P = null, sel = null, size = 0, f = null, data = null, sent = 0, dirty = true, state = 'pick', tries = 0, timer = 0, dead = false, touched = false, stuck = false; // stuck：圈圈已經對在臉上了（拼圖是自己拖過框框），移動照片時要一起動
  let mode = 'face', hit = null, keep = {};
  const cv = h('canvas'), stage = h('div.fc-cv', cv), file = h('input', { type: 'file', accept: 'image/*', id: 'facefile', onchange: () => { const x = file.files?.[0]; file.value = ''; c().act({ k: 'busy', on: 0 }); if (x) load(x); } }), side = h('div.fc-sd'), el = h('div.fc-ed', stage, side, file), g = cv.getContext('2d');
  const choose = () => { unfull(); sound.tap(); c().act({ k: 'busy', on: 1 }); file.click(); };
  const clone = (q) => Object.fromEntries(Object.keys(q).map((k) => [k, [...q[k]]])), ks = () => (mode === 'cut' ? CUTS : PARTS);
  /** 換成這一種切法，照片和圈圈放回最適合的位置 */
  function fresh(m) { mode = m; sel = null; const r = m === 'face' && hit; at = r ? { ...r.at } : { x: 0, y: 0, s: 2 / min(img.width, img.height), r: 0 }; stuck = !!r; P = r ? clone(r.P) : m === 'face' ? clone(GUESS) : null; if (m === 'cut') auto(); dirty = true; }
  /** 拼圖：沒有自己拖過框框的話，照片動了就重新挑四個地方 */
  function auto() { if (mode !== 'cut' || (stuck && P)) return; const o = document.createElement('canvas'); o.width = o.height = 96; const q = o.getContext('2d'); q.fillStyle = '#d9cfe8'; q.fillRect(0, 0, 96, 96); place(q, 96); P = spots(o); dirty = true; }
  const turn = (m) => { if (m === mode) return; keep[mode] = { at, P, stuck }; if (keep[m]) { ({ at, P, stuck } = keep[m]); mode = m; sel = null; dirty = true; } else fresh(m); touched = true; note = ''; sound.tap(); paint(); };
  async function load(x) {
    const url = URL.createObjectURL(x); let i; try { i = await open(url); } catch { URL.revokeObjectURL(url); note = '這張照片打不開，換一張試試看'; return paint(); } if (dead) return URL.revokeObjectURL(url);
    const k = min(1, 1400 / max(i.naturalWidth, i.naturalHeight)), s = document.createElement('canvas'); s.width = max(1, round(i.naturalWidth * k)); s.height = max(1, round(i.naturalHeight * k)); s.getContext('2d').drawImage(i, 0, 0, s.width, s.height); URL.revokeObjectURL(url); // 太大的照片先縮小，手機才拖得動
    img = s; note = ''; touched = stuck = false; hit = null; keep = {}; sel = null; state = 'look'; f = data = null; fresh('cut'); paint(); const r = await find(s).catch(() => null); if (dead || img !== s || state !== 'look') return; hit = r; keep = {}; state = 'edit'; fresh(r?.sure ? 'face' : 'cut'); note = mode === 'face' ? '眼睛、鼻子、嘴巴已經對好了，歪掉再拖一下' : '這張不是人臉，會切成四塊拼圖。想換地方就拖框框'; paint();
  }
  let note = '';
  const tip = h('p.fc-tip'), label = () => { tip.textContent = note || (mode === 'cut' ? '框框裡的四塊會切下來。拖框框換地方，拖旁邊移動照片' : sel ? `正在調「${KIND[sel]}」，用手指拖，或按大、小` : '把圈圈拖到眼睛、鼻子、嘴巴上。拖旁邊可以移動照片'); };
  const grow = (k) => { touched = true; note = ''; if (sel && mode === 'face') { const q = P[sel]; stuck = true; q[2] = cl(q[2] * k, 0.14, 1.2); q[3] = cl(q[3] * k, 0.12, 1.1); } else { zoom(k); auto(); } dirty = true; label(); sound.tap(); };
  const zoom = (k, x = 0, y = 0) => { const s = cl(at.s * k, 0.0004, 0.06), q = s / at.s; at.s = s; warp((a, b) => [x + (a - x) * q, y + (b - y) * q], q); };
  /** 移動照片。圈圈已經對好的話跟著一起動 */
  const warp = (f, k = 1) => { [at.x, at.y] = f(at.x, at.y); if (stuck && mode === 'cut') for (const q of Object.values(P)) { const [x, y] = f(q[0], q[1]); q[0] = cl(x, -EDGE, EDGE); q[1] = cl(y, -EDGE, EDGE); } else if (stuck) for (const q of Object.values(P)) { [q[0], q[1]] = f(q[0], q[1]); q[2] = cl(q[2] * k, 0.1, 1.3); q[3] = cl(q[3] * k, 0.1, 1.3); } };
  const hold = (k, t) => { let id = 0; const stop = () => { clearInterval(id); id = 0; }; return h('button.fc-sz', { type: 'button', 'aria-label': t, onpointerdown: (e) => { e.preventDefault(); grow(k); id = setInterval(() => grow(k), 120); }, onpointerup: stop, onpointercancel: stop, onpointerleave: stop }, t); };

  function paint() {
    const q = c(), ok = q.g?.ok?.[q.you]; el.dataset.s = state; label();
    if (state === 'look') side.replaceChildren(h('h2', '看一下這張照片…'));
    else if (state === 'edit') side.replaceChildren(h('div.fc-tab', [['face', '拼五官'], ['cut', '切成拼圖']].map(([m, t]) => h('button' + (m === mode ? '.on' : ''), { type: 'button', id: 'tab' + m, 'aria-pressed': m === mode ? 'true' : 'false', onclick: () => turn(m) }, t))), tip, h('div.row', hold(1.06, '大'), hold(1 / 1.06, '小'), h('button.btn.alt.sm', { id: 'faceredo', onclick: choose }, '換一張')), h('button.btn.key', { id: 'faceok', onclick: submit }, '用這張'));
    else if (state === 'pick') side.replaceChildren(...[h('h2', '選一張照片'), h('p', '什麼照片都可以。人臉會拆成五官，其他照片會切成拼圖。'), note && h('p.fc-err', note), h('button.btn.key', { id: 'facepick', onclick: choose }, '從手機選照片'), kept && h('button.btn.alt', { id: 'facekeep', onclick: () => { ({ img, mode, hit } = kept); at = { ...kept.at }; P = clone(kept.P); stuck = true; keep = {}; f = data = null; state = 'edit'; dirty = true; paint(); } }, '用上一場那張'), h('button.btn.alt', { id: 'facenone', onclick: () => { state = 'none'; q.act({ k: 'none' }); sound.tap(); full(); paint(); } }, '這次不用照片'), h('p.fc-safe', '照片只傳給這一場的人，玩完就清掉，不會存起來。')].filter(Boolean));
    else side.replaceChildren(...[h('h2', state === 'none' ? '這次不用照片' : state === 'send' ? '正在傳給大家…' : '好了！'), h('p', state === 'send' ? '等一下就好' : '等其他人選好就開始'), state !== 'send' && q.g?.phase === 'pick' && h('button.btn.alt', { id: 'faceback', onclick: () => { q.act({ k: 'redo' }); state = img && state === 'done' ? 'edit' : 'pick'; paint(); } }, state === 'none' ? '改成上傳照片' : '重新調整')].filter(Boolean)); void ok; dirty = true;
  }
  /** 存成小張的正方形，切成幾段送出去 */
  function submit() {
    if (!img || state === 'send') return; full(); const o = document.createElement('canvas'); o.width = o.height = SIDE; const q = o.getContext('2d'); q.fillStyle = '#d9cfe8'; q.fillRect(0, 0, SIDE, SIDE); q.imageSmoothingQuality = 'high'; place(q, SIDE); let d = '', z = 0.74; do { d = o.toDataURL('image/jpeg', z).split(',')[1]; z -= 0.12; } while (d.length > CHUNK * 9 && z > 0.2);
    const p = {}, cut = mode === 'cut'; for (const k of ks()) p[k] = [cl(P[k][0], -1, 1), cl(P[k][1], -1, 1), cl(P[k][2], 0.1, 1.3), cl(P[k][3], 0.1, 1.3)].map((v) => round(v * 1000) / 1000); f = `${c().you}.${Math.random().toString(36).slice(2, 8).padEnd(4, '0')}`; data = { d, p, q: cut ? 1 : 0 }; kept = { img, at: { ...at }, P: clone(P), mode, hit }; tries = 0; state = 'send'; paint(); buzz(20); done(f, o, p, data.q); send();
  }
  async function send() { const F = f, { p, q } = data; tries++; let d; try { d = await c().seal(data.d); } catch { if (f === F) sent = performance.now(); return; } const n = Math.ceil(d.length / CHUNK); for (let i = 0; i < n; i++) { if (dead || f !== F) return; c().act({ k: 'ph', f: F, i, n, d: d.slice(i * CHUNK, (i + 1) * CHUNK) }); await new Promise((r) => setTimeout(r, 130)); } if (dead || f !== F) return; c().act({ k: 'mine', f: F, p, ...(q ? { q: 1 } : {}) }); sent = performance.now(); }

  const place = (q, w) => { q.save(); q.translate(w / 2, w / 2); q.scale(w / 2, w / 2); q.translate(at.x, at.y); q.rotate(at.r); q.scale(at.s, at.s); q.drawImage(img, -img.width / 2, -img.height / 2); q.restore(); };
  function draw(force) {
    const b = stage.getBoundingClientRect(), d = min(2, devicePixelRatio || 1), w = round(min(b.width, b.height)); if (!w) return; if (w !== size) { size = w; cv.width = cv.height = w * d; cv.style.width = cv.style.height = w + 'px'; dirty = true; } if (!dirty && !force) return; dirty = false; g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#d9cfe8'; g.fillRect(0, 0, w, w);
    if (img && state !== 'pick' && state !== 'none') place(g, w); else { g.strokeStyle = '#a897c8'; g.lineWidth = w * 0.012; g.setLineDash([w * 0.03, w * 0.025]); g.beginPath(); g.roundRect(w * 0.12, w * 0.12, w * 0.76, w * 0.76, w * 0.08); g.stroke(); g.setLineDash([]); g.lineCap = 'round'; g.lineWidth = w * 0.035; g.beginPath(); g.moveTo(w * 0.5, w * 0.38); g.lineTo(w * 0.5, w * 0.62); g.moveTo(w * 0.38, w * 0.5); g.lineTo(w * 0.62, w * 0.5); g.stroke(); } if (state !== 'edit') return;
    const Q = P, m = w / 2; if (mode === 'cut') { for (const k of CUTS) { const on = sel === k; g.save(); g.translate(m + Q[k][0] * m, m + Q[k][1] * m); jigsaw(g, k, CUT * m); g.fillStyle = on ? COL[k] + '50' : '#ffffff18'; g.fill(); g.lineJoin = 'round'; g.lineWidth = on ? 9 : 7; g.strokeStyle = '#1c1430b0'; g.stroke(); g.lineWidth = on ? 5 : 3.5; g.strokeStyle = COL[k]; g.stroke(); g.restore(); } return; }
    for (const k of PARTS) { const [x, y, a, e] = Q[k], on = sel === k; g.beginPath(); g.ellipse(m + x * m, m + y * m, (a * m) / 2, (e * m) / 2, 0, 0, 7); g.fillStyle = on ? COL[k] + '40' : '#ffffff14'; g.fill(); g.lineWidth = on ? 6 : 5; g.strokeStyle = '#1c1430a0'; g.stroke(); g.lineWidth = on ? 3.5 : 2.5; g.strokeStyle = COL[k]; g.stroke(); const s = max(12, w * 0.046); g.font = `900 ${s}px "Chiron GoRound TC",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#1c1430'; const ty = m + y * m + (k === 'mouth' ? 1 : -1) * ((e * m) / 2 + s * 0.62); g.strokeText(KIND[k], m + x * m, ty); g.fillStyle = COL[k]; g.fillText(KIND[k], m + x * m, ty); }
  }
  // 一根手指：拖圈圈或照片。兩根手指：放大、縮小、轉照片
  const T = new Map(); let grab = null; const pos = (e) => { const b = cv.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * 2 - 1, ((e.clientY - b.top) / b.height) * 2 - 1]; };
  stage.addEventListener('pointerdown', (e) => { if (state === 'pick') return choose(); if (state !== 'edit') return; e.preventDefault(); try { stage.setPointerCapture(e.pointerId); } catch { /* 合成事件 */ } const [x, y] = pos(e); T.set(e.pointerId, [x, y]); touched = true; note = ''; if (T.size === 1) { let b = null, bd = 9; for (const k of ks()) { const q = P[k], X = (x - q[0]) / (q[2] / 2 + 0.05), Y = (y - q[1]) / (q[3] / 2 + 0.05), d = mode === 'cut' ? max(abs(X), abs(Y)) : hypot(X, Y); if (d < 1 && d < bd) { b = k; bd = d; } } sel = b; grab = b; } else grab = null; dirty = true; label(); });
  stage.addEventListener('pointermove', (e) => { const o = T.get(e.pointerId); if (!o) return; const n = pos(e); if (T.size === 1) { if (grab) { const e = mode === 'cut' ? EDGE : 0.95; stuck = true; P[grab][0] = cl(P[grab][0] + n[0] - o[0], -e, e); P[grab][1] = cl(P[grab][1] + n[1] - o[1], -e, e); } else { const dx = cl(at.x + n[0] - o[0], -4, 4) - at.x, dy = cl(at.y + n[1] - o[1], -4, 4) - at.y; warp((a, b) => [a + dx, b + dy]); } } else { const q = [...T].find(([id]) => id !== e.pointerId)[1], a = [o[0] - q[0], o[1] - q[1]], b = [n[0] - q[0], n[1] - q[1]], k = hypot(...b) / (hypot(...a) || 1), r = atan2(b[1], b[0]) - atan2(a[1], a[0]), C = cos(r), N = sin(r); warp((x, y) => [q[0] + (x - q[0]) * C - (y - q[1]) * N, q[1] + (x - q[0]) * N + (y - q[1]) * C]); at.r += r; zoom(k, q[0], q[1]); } T.set(e.pointerId, n); dirty = true; });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(t, (e) => { if (!T.delete(e.pointerId)) return; if (mode === 'cut') { if (grab) tidy(grab); else if (!T.size) { if (stuck) CUTS.forEach(tidy); else auto(); } sel = null; dirty = true; } grab = null; });
  /** 拼圖不能疊在一起：疊到就移到最近的空位 */
  const tidy = (k) => { const q = P[k], R = CUTS.filter((x) => x !== k).map((x) => P[x]), ok = (x, y) => R.every((r) => max(abs(r[0] - x), abs(r[1] - y)) > CUT * 1.08); if (ok(q[0], q[1])) return; let b = null, d = 9; for (let i = -12; i < 13; i++) for (let j = -12; j < 13; j++) { const x = (i / 12) * EDGE, y = (j / 12) * EDGE, e = hypot(x - q[0], y - q[1]); if (e < d && ok(x, y)) { d = e; b = [x, y]; } } if (b) [q[0], q[1]] = b; };
  stage.addEventListener('wheel', (e) => { if (state !== 'edit') return; e.preventDefault(); const [x, y] = pos(e); zoom(e.deltaY < 0 ? 1.06 : 1 / 1.06, x, y); auto(); dirty = true; }, { passive: false });
  timer = setInterval(() => { // 送出去之後等房主說收到了；四秒沒收到就再送
    const q = c(); if (state !== 'send' || !f || !sent) return; if (q.g?.F?.[f]) { state = 'done'; sent = 0; sound.ok(); paint(); } else if (performance.now() - sent > 4000) { sent = 0; if (tries < 4) send(); else { state = 'edit'; note = '沒有傳成功，再按一次看看'; paint(); } }
  }, 250);
  paint();
  return { el, draw, get state() { return state; }, get mode() { return mode; }, get P() { return P; }, /** 時間快到了：還在調的就直接送出 */ rush() { if (state === 'edit' || state === 'look') submit(); }, stop() { dead = true; clearInterval(timer); } };
}

/** 收別人的照片：一段一段到，湊齊了才解開 */
export class Inbox {
  constructor(album) { this.al = album; this.up = new Map(); this.raw = new Map(); this.ask = new Map(); }
  async take(m, c) { if (this.raw.has(m.f) || !(m.n > 0 && m.n <= 12)) return; let u = this.up.get(m.f); if (u?.length !== m.n) this.up.set(m.f, (u = Array(m.n).fill(null))); u[m.i] = m.d; this.ask.set(m.f, performance.now()); if (u.every((x) => x !== null)) { this.up.delete(m.f); let d; try { d = await c.open(u.join('')); } catch { return; } if (this.raw.has(m.f)) return; this.raw.set(m.f, d); /* 解不開就當沒收到，等一下會再要一次 */ open('data:image/jpeg;base64,' + d).then((i) => this.al.add(m.f, i), () => this.raw.delete(m.f)); } }
  /** 少了哪張就跟房主要。房主自己少了（lack），手上有的人補給他 */
  check(c, give) { const F = c.g?.F || {}, t = performance.now(); for (const f of Object.keys(F)) { if (!this.raw.has(f) && !this.al.has(f)) { const a = this.ask.get(f); if (a === undefined) this.ask.set(f, t); else if (t - a > 3500) { this.ask.set(f, t); c.act({ k: 'need', f }); } } if (c.g.lack?.includes(f) && this.raw.has(f) && t - (this.gave?.[f] || -1e9) > 6000) { (this.gave ||= {})[f] = t; give?.(f, this.raw.get(f)); } } }
}
