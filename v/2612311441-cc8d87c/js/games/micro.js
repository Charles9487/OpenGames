import { h, slimeSVG, COLORS, rng, sound, buzz, loop } from '../ui.js';
import { bar, crowd, timerBar, scoreboard } from './common.js';

const at = (x, y, w) => ({ left: x + '%', top: y + '%', width: w });
const down = (f) => ({ onpointerdown: (e) => { e.preventDefault(); f(e); } });
/** 把 n 個東西撒在格子裡，不會互相蓋到 */
function spread(r, n, cols, rows) {
  const cells = r.shuffle(Array.from({ length: cols * rows }, (_, i) => i)).slice(0, n);
  return cells.map((i) => [((i % cols) + 0.5 + (r() - 0.5) * 0.3) * (100 / cols), (Math.floor(i / cols) + 0.5 + (r() - 0.5) * 0.3) * (100 / rows)]);
}
const opts = (list, ok, a, cols = 1) => h('div.opts', { style: { gridTemplateColumns: `repeat(${cols},1fr)` } }, list.map((o) => h('button.mgb', { ...down(() => (o === ok ? a.win() : a.lose())), 'data-ok': o === ok ? 1 : null, style: { width: '100%' } }, o)));
const mid = (...k) => h('div.center', { style: { position: 'absolute', inset: 0, gap: '20px' } }, ...k);
const ARROW = { up: '↑', down: '↓', left: '←', right: '→' };

// 每個挑戰：cue(r,lvl) 決定題目，play(arena, r, api, 題目資料) 放上畫面。
// api.win() / api.lose() 只算第一次；end() 是時間到時的判定（預設失敗）。
const FRUIT = ['<circle cx="50" cy="50" r="44" fill="#1f9d55"/><circle cx="50" cy="50" r="37" fill="#fff"/><circle cx="50" cy="50" r="33" fill="#ff4d5e"/><path d="M38 40v9M58 36v9M48 58v9M64 56v9M33 60v7" stroke="#2c2145" stroke-width="5" stroke-linecap="round"/>', '<circle cx="50" cy="50" r="44" fill="#ff9d1e"/><circle cx="50" cy="50" r="36" fill="#ffd27a"/><path d="M50 16v68M16 50h68M26 26l48 48M74 26L26 74" stroke="#ff9d1e" stroke-width="5"/>', '<circle cx="50" cy="50" r="44" fill="#8a5a2b"/><circle cx="50" cy="50" r="38" fill="#a8d94a"/><circle cx="50" cy="50" r="13" fill="#f5f9d8"/><path d="M50 27v5M50 68v5M27 50h5M68 50h5M34 34l3 3M63 63l3 3M66 34l-3 3M37 63l-3 3" stroke="#2c2145" stroke-width="5" stroke-linecap="round"/>'];

export const GAMES = {
  react: { cue: () => ['變綠色才可以點！'], play(el, r, a, d, lvl) {
    const at = 900 + r() * (1700 - lvl * 250); let go = false;
    const t = h('div.cue', '還沒…'); el.append(h('div.center', { style: { position: 'absolute', inset: 0, background: '#2c2145', color: '#fff', borderRadius: '28px' }, id: 'light' }, t));
    a.later(() => { go = true; el.firstChild.style.background = '#1fb573'; t.textContent = '點！'; el.dataset.go = 1; sound.tick(); }, at);
    el.onpointerdown = () => (go ? a.win() : a.lose());
  } },
  lights: { cue: () => ['把燈全部打開！'], play(el, r, a, d, lvl) {
    const on = Array.from({ length: 9 }, () => r() < 0.35); if (on.every(Boolean)) on[0] = false;
    const paint = (b, i) => { b.style.background = on[i] ? '#ffd23f' : '#2c2145'; b.style.boxShadow = on[i] ? '0 0 0 6px #ffd23f55' : 'none'; b.toggleAttribute('data-ok', !on[i]); };
    el.append(h('div', { style: { position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '16px', placeContent: 'center' } }, on.map((_, i) => { const b = h('button', { 'aria-label': '燈', style: { aspectRatio: 1, borderRadius: '50%' }, ...down(() => { on[i] = !on[i]; paint(b, i); sound.tap(); if (on.every(Boolean)) a.win(); }) }); paint(b, i); return b; })));
  } },
  catch: { cue: () => ['接住掉下來的史萊姆！'], play(el, r, a, d, lvl) {
    const x = 14 + r() * 72, fall = 1700 - lvl * 180, t0 = performance.now(); let bx = 50;
    const s = h('span.av.abs', { style: at(x, 0, '24%'), svg: slimeSVG(3, { face: 'panic' }) }), bowl = h('span.av.abs', { style: at(bx, 90, '36%'), svg: '<svg viewBox="0 0 100 60"><path d="M4 12h92c0 30-18 46-46 46S4 42 4 12z" fill="#fff"/><path d="M4 12h92l-2 12H6z" fill="#3b86ff"/></svg>' });
    el.append(s, bowl, h('p.mid', { style: { position: 'absolute', inset: 'auto 0 -4px', fontWeight: 900 } }, '左右滑動碗')); el.dataset.x = x;
    const mv = (e) => { const b = el.getBoundingClientRect(); bx = Math.max(12, Math.min(88, ((e.clientX - b.left) / b.width) * 100)); bowl.style.left = bx + '%'; };
    el.onpointerdown = mv; el.onpointermove = mv;
    a.loop(() => { const k = (performance.now() - t0 - 350) / fall; s.style.top = Math.max(4, k * k * 82) + '%'; if (k >= 1) Math.abs(bx - x) < 19 ? a.win() : a.lose(); });
  } },
  pair: { cue: () => ['點出一模一樣的兩隻！'], play(el, r, a, d, lvl) {
    const n = lvl > 1 ? 9 : 6, all = r.shuffle(Array.from({ length: 28 }, (_, i) => [i % 7, 1 + Math.floor(i / 7) * 2])).slice(0, n - 1), list = r.shuffle([...all, all[0]]); let first = null;
    el.append(h('div', { style: { position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', placeItems: 'center' } }, list.map((x) => { const ok = x === all[0], b = h('span.av', { 'data-ok': ok ? 1 : null, style: { width: '86%', borderRadius: '24px' }, svg: slimeSVG(x[0], { hat: x[1] }), ...down(() => { if (!ok) return a.lose(); if (first === b) return; if (first) return a.win(); first = b; b.style.background = '#fff'; b.removeAttribute('data-ok'); sound.tap(); }) }); return b; })));
  } },
  simon: { cue: () => ['記住順序，照著點！'], play(el, r, a, d, lvl) {
    const n = lvl > 1 ? 4 : 3, seq = [r.int(4)]; while (seq.length < n) { const k = r.int(4); if (k !== seq.at(-1)) seq.push(k); }
    const step = 430 - lvl * 30, C = ['#ffd23f', '#3b86ff', '#35c98a', '#ffffff']; let i = 0, open = false;
    const pads = C.map((c, k) => h('button', { 'aria-label': '色塊 ' + (k + 1), style: { background: c, opacity: 0.35, borderRadius: '30px', transition: 'opacity .08s' }, ...down(() => { if (!open) return; pads[k].style.opacity = 1; setTimeout(() => { pads[k].style.opacity = 0.75; }, 130); sound.tone(300 + k * 130, 0.15); if (seq[i] !== k) return a.lose(); if (++i === n) a.win(); }) }));
    el.append(h('div', { style: { position: 'absolute', inset: '2% 0', display: 'grid', gridTemplate: '1fr 1fr / 1fr 1fr', gap: '14px' } }, pads)); el.dataset.seq = seq.join('');
    seq.forEach((k, j) => { a.later(() => { pads[k].style.opacity = 1; sound.tone(300 + k * 130, 0.2); }, 200 + j * step); a.later(() => { pads[k].style.opacity = 0.35; }, 200 + j * step + step * 0.7); });
    a.later(() => { open = true; el.dataset.go = 1; pads.forEach((p) => { p.style.opacity = 0.75; }); }, 200 + n * step);
  } },
  spin: { cue: () => ['用手指轉圈圈！'], play(el, r, a, d, lvl) {
    const need = (3 + lvl * 0.5) * Math.PI * 2; let sum = 0, last = null;
    const s = h('span.av', { style: { width: '54%' }, svg: slimeSVG(6, { face: 'dead' }) }), ring = h('div', { style: { position: 'absolute', left: '50%', top: '50%', width: 'min(92%,calc(46*var(--vh)))', aspectRatio: 1, transform: 'translate(-50%,-50%)', borderRadius: '50%', border: '14px dashed #fff', opacity: 0.7 } }), t = h('b', { style: { position: 'absolute', top: 0, left: 0, right: 0, textAlign: 'center', fontSize: '30px' } });
    el.append(ring, mid(s), t); el.dataset.need = need;
    el.onpointermove = (e) => { const b = el.getBoundingClientRect(), g = Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2); if (last != null) { let q = g - last; if (q > Math.PI) q -= 2 * Math.PI; if (q < -Math.PI) q += 2 * Math.PI; if (Math.abs(q) < 1.6) sum += q; } last = g; s.style.transform = `rotate(${sum}rad)`; const left = Math.max(0, need - Math.abs(sum)) / (Math.PI * 2); t.textContent = `還要 ${Math.ceil(left)} 圈`; if (Math.abs(sum) >= need) a.win(); };
    el.onpointerup = () => { last = null; };
  } },
  slice: { cue: () => ['用手指切開全部水果！'], play(el, r, a, d, lvl) {
    let left = 5 + (lvl > 1 ? 1 : 0); let prev = null;
    const f = spread(r, left, 3, 3).map(([x, y]) => { const e = h('span.av.abs', { 'data-fruit': 1, style: at(x, y, '25%'), svg: `<svg viewBox="0 0 100 100">${r.pick(FRUIT)}</svg>` }); el.append(e); return e; });
    el.onpointerdown = (e) => { prev = [e.clientX, e.clientY]; };
    el.onpointermove = (e) => { if (!prev || Math.hypot(e.clientX - prev[0], e.clientY - prev[1]) < 6) return; prev = [e.clientX, e.clientY]; for (const x of f) { if (x.cut) continue; const b = x.getBoundingClientRect(); if (Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) < b.width * 0.42) { x.cut = true; x.removeAttribute('data-fruit'); x.animate([{ transform: 'translate(-50%,-50%)' }, { transform: 'translate(-50%,20%) rotate(50deg) scale(.4)', opacity: 0 }], { duration: 260, fill: 'forwards' }); sound.pop(); if (!--left) a.win(); } } };
    el.onpointerup = () => { prev = null; };
  } },
  bubbles: { cue: () => ['戳破全部泡泡！'], play(el, r, a, d, lvl) {
    let left = 5 + lvl;
    for (const [x, y] of spread(r, left, 3, 4)) { const b = h('span.av.abs', { 'data-ok': 1, style: { ...at(x, y, '26%'), padding: '4px' }, svg: '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="27" fill="#fff" fill-opacity=".5" stroke="#fff" stroke-width="4"/><path d="M14 24Q18 12 30 11" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>', ...down(() => { b.remove(); sound.pop(); if (!--left) a.win(); }) }); el.append(b); }
  } },
  green: { cue: () => ['只戳綠色的！'], play(el, r, a, d, lvl) {
    let left = 3 + (lvl > 1 ? 1 : 0); const pos = spread(r, left + 4 + lvl, 3, 4);
    pos.forEach(([x, y], i) => { const ok = i < left; const b = h('span.av.abs', { 'data-ok': ok ? 1 : null, style: at(x, y, '27%'), svg: slimeSVG(ok ? 0 : r.pick([1, 5, 7]), { face: ok ? 'happy' : 'sly' }), ...down(() => { if (!ok) return a.lose(); b.remove(); sound.pop(); if (!--left) a.win(); }) }); el.append(b); });
    left = pos.length - (4 + lvl);
  } },
  swipe: { cue: (r, lvl) => { const dir = r.pick(Object.keys(ARROW)), rev = lvl > 0 && r() < 0.5; return [rev ? '往反方向滑！' : '往箭頭方向滑！', { dir, rev }]; }, play(el, r, a, d) {
    const flip = { up: 'down', down: 'up', left: 'right', right: 'left' }, want = d.rev ? flip[d.dir] : d.dir;
    el.dataset.want = want;
    el.append(mid(h('div', { style: { fontSize: 'min(calc(52*var(--vw)),220px)', lineHeight: 1, fontWeight: 900 } }, ARROW[d.dir])));
    let s = null;
    el.onpointerdown = (e) => { s = [e.clientX, e.clientY]; };
    el.onpointermove = (e) => { if (!s) return; const x = e.clientX - s[0], y = e.clientY - s[1]; if (Math.hypot(x, y) < 45) return; s = null; const got = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up'; got === want ? a.win() : a.lose(); };
  } },
  hold: { cue: () => ['按住，到綠色放開！'], play(el, r, a, d, lvl) {
    const lo = 0.55 + r() * 0.2, hi = lo + 0.2 - lvl * 0.02, speed = 0.62 + lvl * 0.08; let t0 = 0, v = 0;
    const fill = h('div', { style: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 0, background: '#2c2145' } });
    const tube = h('div', { style: { position: 'relative', width: '44%', height: '78%', background: '#fff', borderRadius: '28px', overflow: 'hidden' } }, h('div', { style: { position: 'absolute', left: 0, right: 0, bottom: lo * 100 + '%', height: (hi - lo) * 100 + '%', background: '#35c98a' } }), fill);
    el.append(mid(tube, h('b', '按住畫面任何地方')));
    el.dataset.hold = Math.round(((lo + hi) / 2 / speed) * 1000);
    el.onpointerdown = (e) => { try { el.setPointerCapture(e.pointerId); } catch { /* 模擬事件 */ } if (!t0) t0 = performance.now(); };
    const up = () => { if (t0) v >= lo && v <= hi ? a.win() : a.lose(); };
    el.onpointerup = up; el.onpointercancel = up;
    a.loop(() => { if (!t0) return; v = ((performance.now() - t0) / 1000) * speed; fill.style.height = Math.min(100, v * 100) + '%'; if (v > hi) a.lose(); });
  } },
  hands: { cue: () => ['什麼都不要碰！'], play(el, r, a) {
    el.append(mid(h('span.av.hop', { style: { width: '56%' }, svg: slimeSVG(5, { face: 'sly', hat: 3 }) }), h('div.mgb', { style: { padding: '0 34px', animation: 'jig .4s infinite' } }, r.pick(['快按我！', '按了加 100 分', '不按後悔喔', '免費珍奶']))));
    el.onpointerdown = () => a.lose();
    return { end: () => true };
  } },
  count: { cue: () => ['有幾隻史萊姆？'], play(el, r, a, d, lvl) {
    const n = 4 + r.int(4 + lvl), box = h('div', { style: { position: 'absolute', inset: '0 0 96px' } });
    for (const [x, y] of spread(r, n, 4, 3)) box.append(h('span.av.abs', { style: at(x, y, '22%'), svg: slimeSVG(r.int(8), { hat: r.int(4) }) }));
    const c = r.shuffle([n, n + 1, n - 1]).sort((x, y) => x - y), o = opts(c, n, a, 3); Object.assign(o.style, { position: 'absolute', bottom: '4px' }); el.append(box, o);
  } },
  odd: { cue: () => ['找出不一樣的！'], play(el, r, a, d, lvl) {
    const n = lvl > 1 ? 20 : 12, cols = 4, bad = r.int(n), col = r.int(8), t = r.int(3);
    el.append(h('div', { style: { position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: `repeat(${cols},1fr)`, placeItems: 'center' } }, Array.from({ length: n }, (_, i) => { const x = i === bad; return h('span.av', { 'data-ok': x ? 1 : null, style: { width: '86%', maxWidth: '84px' }, svg: slimeSVG(col, { face: x && t === 0 ? 'joy' : x && t === 1 ? 'worry' : 'happy', hat: x && t === 2 ? 3 : 0 }), ...down(() => (x ? a.win() : a.lose())) }); })));
  } },
  math: { cue: () => ['快算！'], play(el, r, a, d, lvl) {
    const x = 3 + r.int(7 + lvl * 3), y = 2 + r.int(7), minus = r() < 0.4 && x > y, v = minus ? x - y : x + y;
    el.append(mid(h('div.verdict.num', `${x}${minus ? '−' : '+'}${y}`), opts(r.shuffle([v, v + 1 + r.int(2), v - 1 - r.int(2)]), v, a, 3)));
  } },
  order: { cue: () => ['從 1 開始照順序點！'], play(el, r, a, d, lvl) {
    const n = 5 + (lvl > 1 ? 1 : 0); let next = 1;
    spread(r, n, 3, 3).forEach(([x, y], i) => { const k = i + 1, b = h('button.mgb.abs.num', { 'data-n': k, style: { ...at(x, y, '27%'), height: '23%', borderRadius: '50% 50% 42% 42%' }, ...down(() => { if (k !== next) return a.lose(); next++; sound.tap(); b.style.visibility = 'hidden'; if (next > n) a.win(); }) }, k); el.append(b); });
  } },
  stroop: { cue: () => ['字是什麼「顏色」？'], play(el, r, a) {
    const C = [['紅', '#e0243c'], ['藍', '#1f5fe0'], ['綠', '#118a4c'], ['黃', '#ffd400']], [w, ink] = r.shuffle([0, 1, 2, 3]);
    el.append(mid(h('div.verdict', { style: { color: C[ink][1], background: ink === 3 ? '#2c2145' : '#fff', borderRadius: '30px', padding: '12px 34px' } }, C[w][0]), opts(C.map((x) => x[0]), C[ink][0], a, 4)));
  } },
  mash: { cue: () => ['狂點！'], play(el, r, a, d, lvl) {
    const n = 14 + lvl * 2; let k = 0;
    const s = h('span.av', { style: { width: '62%', transition: 'transform .05s' }, svg: slimeSVG(7, { face: 'panic' }) }), t = h('div.verdict.num', n);
    el.append(mid(t, s)); el.dataset.mash = n;
    el.onpointerdown = () => { k++; t.textContent = Math.max(0, n - k); s.style.transform = k % 2 ? 'scale(1.15,.8)' : 'scale(.9,1.1)'; sound.tap(); if (k >= n) a.win(); };
  } },
  stop: { cue: () => ['停在綠色！'], play(el, r, a, d, lvl) {
    const w = 0.24 - lvl * 0.02, lo = 0.2 + r() * (0.6 - w), period = 1500 - lvl * 170, t0 = performance.now(); let v = 0;
    const pin = h('div', { style: { position: 'absolute', top: '-16px', bottom: '-16px', width: '12px', marginLeft: '-6px', background: '#2c2145', borderRadius: '8px' } });
    el.append(mid(h('div', { style: { position: 'relative', width: '100%', height: '84px', background: '#fff', borderRadius: '24px' } }, h('div', { style: { position: 'absolute', top: 0, bottom: 0, left: lo * 100 + '%', width: w * 100 + '%', background: '#35c98a', borderRadius: '14px' } }), pin), h('b', '點畫面停住')));
    a.loop(() => { const p = ((performance.now() - t0) / period) % 2; v = p < 1 ? p : 2 - p; pin.style.left = v * 100 + '%'; el.dataset.stop = v > lo + 0.02 && v < lo + w - 0.02 ? 1 : 0; });
    el.onpointerdown = () => (v >= lo - 0.01 && v <= lo + w + 0.01 ? a.win() : a.lose());
  } },
  drag: { cue: () => ['把史萊姆拖進碗裡！'], play(el, r, a) {
    const L = r() < 0.5, sx = L ? 22 : 78, bx = L ? 74 : 26, sy = 18 + r() * 12, by = 78;
    const bowl = h('span.av.abs', { style: at(bx, by, '46%'), 'data-goal': 1, svg: '<svg viewBox="0 0 100 60"><path d="M4 12h92c0 30-18 46-46 46S4 42 4 12z" fill="#fff"/><path d="M4 12h92l-2 12H6z" fill="#3b86ff"/><ellipse cx="50" cy="12" rx="46" ry="7" fill="#d7e4ff"/></svg>' });
    const s = h('span.av.abs', { 'data-drag': 1, style: { ...at(sx, sy, '32%'), touchAction: 'none', zIndex: 2 }, svg: slimeSVG(0, { face: 'joy' }) }); el.append(bowl, s);
    let on = false;
    s.onpointerdown = (e) => { on = true; try { el.setPointerCapture(e.pointerId); } catch { /* 模擬事件 */ } };
    el.onpointermove = (e) => { if (!on) return; const b = el.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * 100, y = ((e.clientY - b.top) / b.height) * 100; s.style.left = x + '%'; s.style.top = y + '%'; if (Math.abs(x - bx) < 17 && Math.abs(y - by) < 12) { on = false; a.win(); } };
    el.onpointerup = () => { on = false; };
  } },
  memory: { cue: () => ['記住這一隻！'], play(el, r, a, d, lvl) {
    const all = r.shuffle(Array.from({ length: 24 }, (_, i) => [i % 8, Math.floor(i / 8) * 2 + (i % 2)])).slice(0, 6), ok = all[0];
    const v = ([c, hat]) => slimeSVG(c, { hat });
    el.append(mid(h('span.av.hop', { style: { width: '58%' }, svg: v(ok) })));
    a.later(() => el.replaceChildren(h('div', { style: { position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', placeItems: 'center' } }, r.shuffle(all).map((x) => h('span.av', { 'data-ok': x === ok ? 1 : null, style: { width: '84%' }, svg: v(x), ...down(() => (x === ok ? a.win() : a.lose())) })))), 1100 - lvl * 120);
  } },
  big: { cue: (r) => { const s = r() < 0.4; return [s ? '點最小的！' : '點最大的！', { s }]; }, play(el, r, a, d, lvl) {
    const n = 6, step = 3.4 - lvl * 0.4, sizes = r.shuffle(Array.from({ length: n }, (_, i) => 15 + i * step)), want = d.s ? Math.min(...sizes) : Math.max(...sizes);
    spread(r, n, 2, 3).forEach(([x, y], i) => el.append(h('span.av.abs', { 'data-ok': sizes[i] === want ? 1 : null, style: at(x, y, sizes[i] + '%'), svg: slimeSVG(r.int(8)), ...down(() => (sizes[i] === want ? a.win() : a.lose())) })));
  } },
  wipe: { cue: () => ['擦乾淨！'], play(el, r, a) {
    const g = h('div.goo', Array.from({ length: 42 }, () => h('i'))); let left = 42; el.append(g); el.dataset.wipe = 1;
    const rub = (e) => { const b = g.getBoundingClientRect(), cw = b.width / 6, ch = b.height / 7; for (const [dx, dy] of [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]]) { const x = Math.floor((e.clientX - b.left) / cw + dx), y = Math.floor((e.clientY - b.top) / ch + dy); if (x < 0 || y < 0 || x > 5 || y > 6) continue; const c = g.children[y * 6 + x]; if (c.style.opacity !== '0') { c.style.opacity = '0'; left--; if (left % 4 === 0) sound.tap(); if (left <= 2) a.win(); } } };
    el.onpointerdown = rub; el.onpointermove = (e) => { for (const x of e.getCoalescedEvents?.() || []) rub(x); rub(e); };
  } },
  rps: { cue: (r, lvl) => { const lose = lvl > 0 && r() < 0.45; return [lose ? '猜拳要「輸」！' : '猜拳要「贏」！', { lose }]; }, play(el, r, a, d) {
    const E = ['✊', '✌️', '🖐️'], foe = r.int(3), win = (foe + 2) % 3, lose = (foe + 1) % 3; // 石頭贏剪刀，剪刀贏布，布贏石頭
    el.append(mid(h('div', { style: { fontSize: 'min(calc(34*var(--vw)),150px)', lineHeight: 1.1 } }, E[foe]), opts(E, E[d.lose ? lose : win], a, 3)));
  } },
};

export default function micro(root, c0) {
  const hud = h('div.hud'), label = h('span.num'), tb = timerBar(), pts = h('span.num');
  hud.append(label, tb, pts);
  const stage = h('div.full'); root.append(hud, stage);
  let key = '', stopAll = [], spec = null;
  const clean = () => { stopAll.forEach((f) => f()); stopAll = []; };

  function round(c) {
    const g = c.g, G = GAMES[g.mg], r = rng(g.seed), [text, data] = G.cue(r, g.lvl);
    const cue = h('div.center', g.dbl ? h('b.panel', { style: { padding: '4px 16px' } }, '分數兩倍！') : g.lvl && (g.round - 1) % 3 === 0 ? h('b.panel', { style: { padding: '4px 16px' } }, '加速！') : null, h('p.cue.pop', text));
    stage.replaceChildren(cue); sound.go();
    let started = false, done = false;
    const finish = (ok) => {
      if (done) return; done = true; clean2();
      const ms = c.now() - g.at;
      act({ ok, ms });
      sound[ok ? 'ok' : 'bad'](); buzz(ok ? 40 : [60, 50, 60]);
      stage.replaceChildren(h('div.center', h('div.verdict.pop', ok ? '成功' : '失敗'), h('p', '等其他人…')));
    };
    const act = (m) => c.act({ k: 'res', round: g.round, ...m });
    let local = []; const clean2 = () => { local.forEach((f) => f()); local = []; };
    stopAll.push(clean2);
    let end = null;
    stopAll.push(loop(() => {
      const t = ctx.now() - g.at;
      bar(tb, t < 0 ? 1 : 1 - t / g.dur);
      if (done) return;
      if (t >= 0 && !started) {
        started = true;
        if (ctx.tv) { const team = h('div'); let n = -1; const show = () => { const f = ctx.g?.fin || []; if (ctx.g?.phase === 'play' && f.length !== n) { n = f.length; team.replaceChildren(crowd(ctx, ctx.g.ps, (p) => (f.includes(p) ? [1, '按完了', 'happy'] : [0, '還在拚']))); } }; stage.replaceChildren(h('div.center', h('p.cue', text), team)); show(); local.push(loop(show)); done = true; return; }
        if (!ctx.in) { stage.replaceChildren(h('div.center', h('p.cue', text), h('p.spec', '觀戰中，下一關就會加入'))); done = true; return; }
        const arena = h('div.arena', { 'data-mg': g.mg });
        stage.replaceChildren(h('p.mid', { style: { fontWeight: 900, fontSize: '20px' } }, text), arena);
        const api = { win: () => finish(true), lose: () => finish(false), loop: (f) => local.push(loop(f)), later: (f, ms) => { const id = setTimeout(f, ms); local.push(() => clearTimeout(id)); } };
        end = G.play(arena, r, api, data, g.lvl)?.end;
      }
      if (t >= g.dur) finish(!!end?.());
    }));
  }

  let ctx = c0;
  return {
    destroy: clean,
    update(c) {
      ctx = c; const g = c.g, k = g.round + g.phase;
      label.textContent = `${g.round}/${g.total}`; pts.textContent = c.in ? `${g.score[c.you] || 0} 分` : '';
      if (k === key) return; key = k; clean();
      if (g.phase === 'play' && !g.mine) round(c);
      else if (g.phase === 'play') stage.replaceChildren(h('div.center', h('p', '等其他人…')));
      else {
        const d = Object.fromEntries(g.ps.map((p) => [p, g.res[p]?.pts ?? 0])), m = g.res[c.you], n = Object.values(g.res).filter((x) => x.ok).length;
        bar(tb, 0);
        stage.replaceChildren(h('div.center', c.in ? h('div', { class: 'big pop' }, m?.ok ? `+${m.pts}` : '沒有得分') : null, h('p', `${g.ps.length} 人中有 ${n} 人成功`), scoreboard(c, g.score, d)));
      }
    },
  };
}
