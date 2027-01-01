// 史萊姆吊臂拼臉：選照片、把圈圈對準五官、切成小張、分段送出去，還有收別人的照片。
// 送出去之前用這一場的隨機鑰匙加密（seal.js），規則那邊只經手亂碼，收到的手機才解開。
// 照片只在記憶體裡：不寫進儲存空間、不放進網址，離開這一頁就沒了。送出去的是重新畫過的 380×380 小圖，拍照地點這類資料不會跟著出去。
import { h, sound, buzz } from '../ui.js';
import { full, unfull } from '../stage.js';
import { GUESS, PARTS, KIND } from '../face-sim.js';
import { find } from './face-find.js';

const SIDE = 380, CHUNK = 12000, { min, max, hypot, atan2, round, PI, cos, sin } = Math, cl = (v, a, b) => max(a, min(b, v)), COL = { eyeL: '#ffe14d', eyeR: '#ffb13b', nose: '#7dffb0', mouth: '#ff9ad0' };
/** 這支手機上一場用的照片，再玩一場可以直接用。重新整理就不見了 */
let kept = null;
const open = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

/** 選照片的畫面。c() 拿最新的狀態；done(f, 圖, p) 是送出去之後，讓自己這邊也先有圖 */
export function studio(c, done) {
  let img = null, at = { x: 0, y: 0, s: 1, r: 0 }, P = null, sel = null, size = 0, f = null, data = null, sent = 0, dirty = true, state = 'pick', tries = 0, timer = 0, dead = false, touched = false, stuck = false; // stuck：圈圈已經對在臉上了，移動照片時要一起動
  const cv = h('canvas'), stage = h('div.fc-cv', cv), file = h('input', { type: 'file', accept: 'image/*', id: 'facefile', onchange: () => { const x = file.files?.[0]; file.value = ''; c().act({ k: 'busy', on: 0 }); if (x) load(x); } }), side = h('div.fc-sd'), el = h('div.fc-ed', stage, side, file), g = cv.getContext('2d');
  const choose = () => { unfull(); sound.tap(); c().act({ k: 'busy', on: 1 }); file.click(); };
  const clone = (q) => Object.fromEntries(PARTS.map((k) => [k, [...q[k]]]));
  async function load(x) {
    const url = URL.createObjectURL(x); let i; try { i = await open(url); } catch { URL.revokeObjectURL(url); note = '這張照片打不開，換一張試試看'; return paint(); } if (dead) return URL.revokeObjectURL(url);
    const k = min(1, 1400 / max(i.naturalWidth, i.naturalHeight)), s = document.createElement('canvas'); s.width = max(1, round(i.naturalWidth * k)); s.height = max(1, round(i.naturalHeight * k)); s.getContext('2d').drawImage(i, 0, 0, s.width, s.height); URL.revokeObjectURL(url); // 太大的照片先縮小，手機才拖得動
    img = s; note = ''; touched = stuck = false; at = { x: 0, y: 0, s: 2 / min(s.width, s.height), r: 0 }; P = clone(GUESS); sel = null; state = 'edit'; f = data = null; paint(); note = '正在找臉…'; label(); const r = await find(s).catch(() => null); if (dead || img !== s) return; note = ''; if (r && !touched) { at = r.at; P = r.P; stuck = true; note = '已經幫你對好了，歪掉的話再拖一下'; } dirty = true; label();
  }
  let note = '';
  const tip = h('p.fc-tip'), label = () => { tip.textContent = note || (sel ? `正在調「${KIND[sel]}」，用手指拖，或按大、小` : '把圈圈拖到眼睛、鼻子、嘴巴上。拖旁邊可以移動照片'); };
  const grow = (k) => { touched = true; note = ''; if (sel) { const q = P[sel]; stuck = true; q[2] = cl(q[2] * k, 0.14, 1.2); q[3] = cl(q[3] * k, 0.12, 1.1); } else zoom(k); dirty = true; label(); sound.tap(); };
  const zoom = (k, x = 0, y = 0) => { const s = cl(at.s * k, 0.0004, 0.06), q = s / at.s; at.s = s; warp((a, b) => [x + (a - x) * q, y + (b - y) * q], q); };
  /** 移動照片。圈圈已經對好的話跟著一起動 */
  const warp = (f, k = 1) => { [at.x, at.y] = f(at.x, at.y); if (stuck) for (const q of Object.values(P)) { [q[0], q[1]] = f(q[0], q[1]); q[2] = cl(q[2] * k, 0.1, 1.3); q[3] = cl(q[3] * k, 0.1, 1.3); } };
  const hold = (k, t) => { let id = 0; const stop = () => { clearInterval(id); id = 0; }; return h('button.fc-sz', { type: 'button', 'aria-label': t, onpointerdown: (e) => { e.preventDefault(); grow(k); id = setInterval(() => grow(k), 120); }, onpointerup: stop, onpointercancel: stop, onpointerleave: stop }, t); };

  function paint() {
    const q = c(), ok = q.g?.ok?.[q.you]; el.dataset.s = state; label();
    if (state === 'edit') side.replaceChildren(h('h2', '對準五官'), tip, h('div.row', hold(1.06, '大'), hold(1 / 1.06, '小'), h('button.btn.alt.sm', { id: 'faceredo', onclick: choose }, '換一張')), h('button.btn.key', { id: 'faceok', onclick: submit }, '用這張'));
    else if (state === 'pick') side.replaceChildren(...[h('h2', '選一張臉部照片'), h('p', '照片會變成等一下要拼的臉。正面、臉大一點的最好玩。'), note && h('p.fc-err', note), h('button.btn.key', { id: 'facepick', onclick: choose }, '從手機選照片'), kept && h('button.btn.alt', { id: 'facekeep', onclick: () => { ({ img, f, data } = kept); at = { ...kept.at }; P = clone(kept.P); stuck = true; f = data = null; state = 'edit'; dirty = true; paint(); } }, '用上一場那張'), h('button.btn.alt', { id: 'facenone', onclick: () => { state = 'none'; q.act({ k: 'none' }); sound.tap(); full(); paint(); } }, '不用照片，用畫好的臉'), h('p.fc-safe', '照片只傳給這一場的人，玩完就清掉，不會存起來。')].filter(Boolean));
    else side.replaceChildren(...[h('h2', state === 'none' ? '用畫好的臉' : state === 'send' ? '正在傳給大家…' : '好了！'), h('p', state === 'send' ? '等一下就好' : '等其他人選好就開始'), state !== 'send' && q.g?.phase === 'pick' && h('button.btn.alt', { id: 'faceback', onclick: () => { q.act({ k: 'redo' }); state = img && state === 'done' ? 'edit' : 'pick'; paint(); } }, state === 'none' ? '改成上傳照片' : '重新調整')].filter(Boolean)); void ok; dirty = true;
  }
  /** 存成小張的正方形，切成幾段送出去 */
  function submit() {
    if (!img || state === 'send') return; full(); const o = document.createElement('canvas'); o.width = o.height = SIDE; const q = o.getContext('2d'); q.fillStyle = '#d9cfe8'; q.fillRect(0, 0, SIDE, SIDE); q.imageSmoothingQuality = 'high'; place(q, SIDE); let d = '', z = 0.74; do { d = o.toDataURL('image/jpeg', z).split(',')[1]; z -= 0.12; } while (d.length > CHUNK * 9 && z > 0.2);
    const p = {}; for (const k of PARTS) p[k] = [cl(P[k][0], -1, 1), cl(P[k][1], -1, 1), cl(P[k][2], 0.1, 1.3), cl(P[k][3], 0.1, 1.3)].map((v) => round(v * 1000) / 1000); f = `${c().you}.${Math.random().toString(36).slice(2, 8).padEnd(4, '0')}`; data = { d, p }; kept = { img, at: { ...at }, P: clone(P), f, data }; tries = 0; state = 'send'; paint(); buzz(20); done(f, o, p); send();
  }
  async function send() { const F = f, p = data.p; tries++; let d; try { d = await c().seal(data.d); } catch { if (f === F) sent = performance.now(); return; } const n = Math.ceil(d.length / CHUNK); for (let i = 0; i < n; i++) { if (dead || f !== F) return; c().act({ k: 'ph', f: F, i, n, d: d.slice(i * CHUNK, (i + 1) * CHUNK) }); await new Promise((r) => setTimeout(r, 130)); } if (dead || f !== F) return; c().act({ k: 'mine', f: F, p }); sent = performance.now(); }

  const place = (q, w) => { q.save(); q.translate(w / 2, w / 2); q.scale(w / 2, w / 2); q.translate(at.x, at.y); q.rotate(at.r); q.scale(at.s, at.s); q.drawImage(img, -img.width / 2, -img.height / 2); q.restore(); };
  function draw(force) {
    const b = stage.getBoundingClientRect(), d = min(2, devicePixelRatio || 1), w = round(min(b.width, b.height)); if (!w) return; if (w !== size) { size = w; cv.width = cv.height = w * d; cv.style.width = cv.style.height = w + 'px'; dirty = true; } if (!dirty && !force) return; dirty = false; g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#d9cfe8'; g.fillRect(0, 0, w, w);
    if (img && state !== 'pick' && state !== 'none') place(g, w); else { g.strokeStyle = '#a897c8'; g.lineWidth = w * 0.012; g.setLineDash([w * 0.03, w * 0.025]); g.beginPath(); g.ellipse(w / 2, w * 0.5, w * 0.34, w * 0.43, 0, 0, 7); g.stroke(); g.setLineDash([]); }
    const Q = P && state !== 'pick' && state !== 'none' ? P : GUESS, m = w / 2; if (state !== 'send' && state !== 'done') for (const k of PARTS) { const [x, y, a, e] = Q[k], on = sel === k; g.beginPath(); g.ellipse(m + x * m, m + y * m, (a * m) / 2, (e * m) / 2, 0, 0, 7); g.fillStyle = on ? COL[k] + '40' : '#ffffff14'; g.fill(); g.lineWidth = on ? 6 : 5; g.strokeStyle = '#1c1430a0'; g.stroke(); g.lineWidth = on ? 3.5 : 2.5; g.strokeStyle = COL[k]; g.stroke(); const s = max(12, w * 0.046); g.font = `900 ${s}px "Chiron GoRound TC",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#1c1430'; const ty = m + y * m + (k === 'mouth' ? 1 : -1) * ((e * m) / 2 + s * 0.62); g.strokeText(KIND[k], m + x * m, ty); g.fillStyle = COL[k]; g.fillText(KIND[k], m + x * m, ty); }
  }
  // 一根手指：拖圈圈或照片。兩根手指：放大、縮小、轉照片
  const T = new Map(); let grab = null; const pos = (e) => { const b = cv.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * 2 - 1, ((e.clientY - b.top) / b.height) * 2 - 1]; };
  stage.addEventListener('pointerdown', (e) => { if (state === 'pick') return choose(); if (state !== 'edit') return; e.preventDefault(); try { stage.setPointerCapture(e.pointerId); } catch { /* 合成事件 */ } const [x, y] = pos(e); T.set(e.pointerId, [x, y]); touched = true; note = ''; if (T.size === 1) { let b = null, bd = 9; for (const k of PARTS) { const q = P[k], d = hypot((x - q[0]) / (q[2] / 2 + 0.05), (y - q[1]) / (q[3] / 2 + 0.05)); if (d < 1 && d < bd) { b = k; bd = d; } } sel = b; grab = b; } else grab = null; dirty = true; label(); });
  stage.addEventListener('pointermove', (e) => { const o = T.get(e.pointerId); if (!o) return; const n = pos(e); if (T.size === 1) { if (grab) { stuck = true; P[grab][0] = cl(P[grab][0] + n[0] - o[0], -0.95, 0.95); P[grab][1] = cl(P[grab][1] + n[1] - o[1], -0.95, 0.95); } else { const dx = cl(at.x + n[0] - o[0], -4, 4) - at.x, dy = cl(at.y + n[1] - o[1], -4, 4) - at.y; warp((a, b) => [a + dx, b + dy]); } } else { const q = [...T].find(([id]) => id !== e.pointerId)[1], a = [o[0] - q[0], o[1] - q[1]], b = [n[0] - q[0], n[1] - q[1]], k = hypot(...b) / (hypot(...a) || 1), r = atan2(b[1], b[0]) - atan2(a[1], a[0]), C = cos(r), N = sin(r); warp((x, y) => [q[0] + (x - q[0]) * C - (y - q[1]) * N, q[1] + (x - q[0]) * N + (y - q[1]) * C]); at.r += r; zoom(k, q[0], q[1]); } T.set(e.pointerId, n); dirty = true; });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(t, (e) => { T.delete(e.pointerId); grab = null; });
  stage.addEventListener('wheel', (e) => { if (state !== 'edit') return; e.preventDefault(); const [x, y] = pos(e); zoom(e.deltaY < 0 ? 1.06 : 1 / 1.06, x, y); dirty = true; }, { passive: false });
  timer = setInterval(() => { // 送出去之後等房主說收到了；四秒沒收到就再送
    const q = c(); if (state !== 'send' || !f || !sent) return; if (q.g?.F?.[f]) { state = 'done'; sent = 0; sound.ok(); paint(); } else if (performance.now() - sent > 4000) { sent = 0; if (tries < 4) send(); else { state = 'edit'; note = '沒有傳成功，再按一次看看'; paint(); } }
  }, 250);
  paint();
  return { el, draw, get state() { return state; }, /** 時間快到了：還在調的就直接送出 */ rush() { if (state === 'edit') submit(); }, stop() { dead = true; clearInterval(timer); } };
}

/** 收別人的照片：一段一段到，湊齊了才解開 */
export class Inbox {
  constructor(album) { this.al = album; this.up = new Map(); this.raw = new Map(); this.ask = new Map(); }
  async take(m, c) { if (this.raw.has(m.f) || !(m.n > 0 && m.n <= 12)) return; let u = this.up.get(m.f); if (u?.length !== m.n) this.up.set(m.f, (u = Array(m.n).fill(null))); u[m.i] = m.d; this.ask.set(m.f, performance.now()); if (u.every((x) => x !== null)) { this.up.delete(m.f); let d; try { d = await c.open(u.join('')); } catch { return; } if (this.raw.has(m.f)) return; this.raw.set(m.f, d); /* 解不開就當沒收到，等一下會再要一次 */ open('data:image/jpeg;base64,' + d).then((i) => this.al.add(m.f, i), () => this.raw.delete(m.f)); } }
  /** 少了哪張就跟房主要。房主自己少了（lack），手上有的人補給他 */
  check(c, give) { const F = c.g?.F || {}, t = performance.now(); for (const f of Object.keys(F)) { if (!this.raw.has(f) && !this.al.has(f)) { const a = this.ask.get(f); if (a === undefined) this.ask.set(f, t); else if (t - a > 3500) { this.ask.set(f, t); c.act({ k: 'need', f }); } } if (c.g.lack?.includes(f) && this.raw.has(f) && t - (this.gave?.[f] || -1e9) > 6000) { (this.gave ||= {})[f] = t; give?.(f, this.raw.get(f)); } } }
}
