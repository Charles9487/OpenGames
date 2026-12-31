import { size } from '../stage.js';
import { h, slimeSVG, sound, buzz, loop, confetti, COLORS } from '../ui.js';
import { timerBar, bar, secs, scoreboard } from './common.js';
import { RULE, NAMES, ACT } from '../engine/games/slap.js';

const SUIT = ['<path d="M50 6C44 26 12 40 12 62c0 20 24 24 33 10-1 10-5 16-11 22h32c-6-6-10-12-11-22 9 14 33 10 33-10C88 40 56 26 50 6z"/>', '<path d="M50 92C20 66 6 50 6 32 6 10 38 4 50 28 62 4 94 10 94 32c0 18-14 34-44 60z"/>', '<path d="M50 4l34 46-34 46-34-46z"/>', '<path d="M50 6a21 21 0 0 1 17 34 21 21 0 1 1-12 32c0 10 4 16 10 22H35c6-6 10-12 10-22a21 21 0 1 1-12-32A21 21 0 0 1 50 6z"/>'];
const red = (s) => s === 1 || s === 2, suit = (s) => `<svg viewBox="0 0 100 100" fill="${red(s) ? '#e0243c' : '#231a3a'}">${SUIT[s]}</svg>`;
const SAY = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三'];
export function face([v, s], cls = '') {
  if (v === 0) return h('div.pc.jk' + cls, h('div.pip', '鬼'), h('span.av', { svg: slimeSVG(4, { hat: 3, face: 'sly' }) }), h('div.pip.r', '鬼')); const col = red(s) ? '#e0243c' : '#231a3a', pip = (r) => h('div.pip' + r, { style: { color: col } }, h('b.num', NAMES[v]), h('i', { svg: suit(s) }));
  return h('div.pc' + cls, pip(''), v > 10 ? h('span.av', { svg: slimeSVG(red(s) ? 1 : 2, { hat: v === 13 ? 2 : v === 12 ? 3 : 4, face: v === 11 ? 'sly' : 'happy' }) }) : h('div.h-mid', { style: { color: col } }, h('b.num', NAMES[v]), h('i', { svg: suit(s) })), pip('.r'));
}

// ---- 動作感應 ----
const M = { ok: false, n: 0, mag: 0, z: 0, last: 0 }, ios = typeof window.DeviceMotionEvent?.requestPermission === 'function';
const onMotion = (e) => { const a = e.acceleration?.x != null ? e.acceleration : null, G = e.accelerationIncludingGravity; if (!a && G?.x == null) return; M.ok = true; M.mag = a ? Math.hypot(a.x, a.y, a.z) : Math.abs(Math.hypot(G.x, G.y, G.z) - 9.8); if (G?.z != null) M.z = ios ? -G.z : G.z; const t = performance.now(); if (M.mag > 9 && t - M.last > 95) { M.last = t; M.n++; } };
const BUG = '<svg viewBox="0 0 100 100"><path d="M44 40Q14 10 8 34t36 16zM56 40Q86 10 92 34T56 50z" fill="#d6ecff" stroke="#7a93ad" stroke-width="3"/><ellipse cx="50" cy="58" rx="12" ry="26" fill="#2c2145"/><circle cx="50" cy="30" r="12" fill="#2c2145"/><circle cx="45" cy="27" r="4" fill="#fff"/><circle cx="55" cy="27" r="4" fill="#fff"/><path d="M50 40V8M38 60L20 78M62 60l18 18M40 70L28 92M60 70l12 22" stroke="#2c2145" stroke-width="4"/></svg>';
/** 手機判定的動作。fin() 完成、fail() 動到了 */
function doing(k, el, fin) {
  const stop = [], prog = h('div.aprog', h('i')), set = (v) => { prog.firstChild.style.transform = `scaleX(${Math.min(1, v)})`; }; const on = (t, f) => { el.addEventListener(t, f); stop.push(() => el.removeEventListener(t, f)); }, every = (f) => stop.push(loop(f));
  if (k === 'shake') { const n0 = M.n; let taps = 0, side = -1; el.append(prog); if (!M.ok) el.append(h('p', '這支手機感應不到，改用左右輪流點')); on('pointerdown', (e) => { if (M.ok) return; const s = e.clientX < size.w / 2 ? 0 : 1; if (s !== side) { side = s; taps++; } }); every(() => { const v = (M.n - n0) / 14 + taps / 18; set(v); if (v >= 1) fin(); }); }
  if (k === 'dead') { let t = 0; el.append(prog); if (!M.ok) el.append(h('p', '這支手機感應不到，改用手掌按住螢幕')); let hold = 0; on('pointerdown', () => { hold = performance.now(); }); on('pointerup', () => { hold = 0; }); every(() => { const now = performance.now(), down = M.ok ? M.z < -6.5 : hold && now - hold > 150; if (!down) t = 0; else t ||= now; set(t ? (now - t) / 700 : 0); if (t && now - t > 700) fin(); }); }
  if (k === 'bug') { const box = h('div.bugs'); let left = 7; el.append(box); for (let i = 0; i < 7; i++) { const b = h('button.bug', { svg: BUG, style: { left: 8 + Math.random() * 74 + '%', top: 4 + Math.random() * 78 + '%', animationDelay: -Math.random() * 3 + 's' }, onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); if (b.dead) return; b.dead = 1; b.classList.add('dead'); sound.noise(0.08, 0.35); buzz(20); if (!--left) fin(); } }); box.append(b); } }
  if (k === 'wipe') { let d = 0, x = null; const fog = h('div.fog'); el.append(fog, prog); on('pointermove', (e) => { if (x != null) d += Math.abs(e.clientX - x); x = e.clientX; fog.style.opacity = 1 - d / 3600; set(d / 3600); if (d > 3600) fin(); }); on('pointerdown', (e) => { x = e.clientX; }); }
  if (k === 'up') { const S = [new Set(), new Set()]; let t = 0; el.append(h('div.hands', h('b', '左手'), h('b', '右手')), prog); on('pointerdown', (e) => S[e.clientX < size.w / 2 ? 0 : 1].add(e.pointerId)); for (const q of ['pointerup', 'pointercancel']) on(q, (e) => { S[0].delete(e.pointerId); S[1].delete(e.pointerId); }); every(() => { const now = performance.now(), ok = S[0].size && S[1].size; el.dataset.h = (S[0].size ? 'l' : '') + (S[1].size ? 'r' : ''); if (!ok) t = 0; else t ||= now; set(t ? (now - t) / 900 : 0); if (t && now - t > 900) fin(); }); }
  if (k === 'stone') { const t0 = performance.now(); on('pointerdown', () => fin()); every(() => { if (performance.now() - t0 > 1000 && M.ok && M.mag > 2.2) fin(); }); }
  return () => stop.forEach((f) => f());
}

export default function slap(root, c0) {
  let c = c0, phase = '', shown = 0, shownAt = 0, hit = 0, ui = null, talk = 0, act = null; const tb = timerBar(), rd = h('b'), clk = h('b.num'), hud = h('div.hud', rd, tb, clk), rules = h('div.srules'), seats = h('div.seats'), body = h('div.full.h-sl'); root.append(hud, rules, seats, body);
  const chips = () => rules.replaceChildren(h('span.rl', '數字對上'), ...c.g.rules.map((r) => h('span.rl' + (c.g.fresh.includes(r) && ['ready', 'play', 'res'].includes(c.g.phase) ? '.new' : ''), RULE[r].n)));
  let sk = ''; function seat() { const g = c.g, k = JSON.stringify([g.hand, g.turn, g.phase, g.sr?.take, g.ps.length]); if (k === sk) return; sk = k; seats.replaceChildren(...g.ps.filter((p) => c.pl(p) && c.s.players.some((q) => q.id === p)).slice(0, 12).map((p) => { const t = g.sr?.take[p]; return h('div.seat' + (g.phase === 'play' && g.turn === p ? '.on' : '') + (p === c.you ? '.me' : '') + (t ? '.hit' : ''), { 'data-p': p }, h('span.av', { svg: slimeSVG(c.pl(p).c, { hat: c.pl(p).hat, face: t ? 'dead' : g.hand[p] <= 2 ? 'joy' : 'happy' }) }), h('b', p === c.you ? '你' : c.pl(p).name), h('span.cnt.num', g.hand[p] ?? 0)); })); }

  function table() {
    const zone = h('div.zone' + (c.g.rules.includes('side') ? '.h-two' : ''), h('span.lft', '紅'), h('span.rgt', '黑')), call = h('div.call.num'), pile = h('div.pile'), msg = h('div.smsg'), btn = h('button.btn.key.flip', { id: 'flip', onpointerdown: (e) => { e.preventDefault(); if (c.g.turn !== c.you) return; c.act({ k: 'flip' }); sound.tap(); } }), n = h('small.h-pn'); zone.append(call, pile, n, msg);
    if (c.in) zone.addEventListener('pointerdown', (e) => { e.preventDefault(); const b = zone.getBoundingClientRect(); smack(e.clientX < b.left + b.width / 2 ? 0 : 1, e.clientX - b.left, e.clientY - b.top); }); body.replaceChildren(zone, c.in ? btn : ''); ui = { zone, call, pile, msg, btn, n }; shown = 0;
    window.__slap = { smack, get act() { return act; }, get shown() { return shown; }, get at() { return shownAt; }, c: () => c };
  }
  function smack(side, x, y) {
    if (c.g.phase !== 'play' || !shown || hit === shown) return; const ms = performance.now() - shownAt; hit = shown; c.act({ k: 'slap', n: shown, ms: Math.round(ms), side }); sound.noise(0.09, 0.4); sound.tone(120, 0.12, 'square', 0.2, 0, 60); buzz(35);
    const p = h('i.palm', { style: { left: x + 'px', top: y + 'px', color: COLORS[c.pl(c.you).c] }, svg: '<svg viewBox="0 0 100 100" fill="currentColor" stroke="#fff" stroke-width="5"><path d="M30 92c-14-14-24-30-22-38s12-4 16 6l4-42c1-10 13-9 13 0l1 24 3-32c1-9 13-9 13 1l0 32 6-28c2-9 13-7 12 2l-4 30 9-16c4-8 14-3 11 5-6 18-10 40-24 56z"/></svg>' }); ui.zone.append(p); setTimeout(() => p.remove(), 420);
  }
  function deal(k, now) { // 牌蓋著飛出來，時間到才翻面
    if (!ui || !k || k.n === shown) return; const w = k.at - now; if (w > 0) { if (ui.fly !== k.n) { ui.fly = k.n; ui.pile.append(h('div.pc.bk.fly')); sound.tone(500, 0.04, 'triangle', 0.08); } return; }
    shown = k.n; const e = face([k.v, k.s], '.flipin'); e.style.setProperty('--r', ((k.n * 47) % 13) - 6 + 'deg'); ui.pile.querySelectorAll('.bk').forEach((q) => q.remove()); while (ui.pile.children.length > 3) ui.pile.firstChild.remove(); ui.pile.append(e); const mute = c.g.rules.includes('mute'); ui.call.textContent = mute ? '？' : NAMES[c.g.call]; ui.call.classList.remove('pop'); void ui.call.offsetWidth; ui.call.classList.add('pop'); shownAt = performance.now(); sound.tone(300, 0.05, 'square', 0.1);
    if (c.isHost && !sound.muted && !mute && window.speechSynthesis && talk !== k.n) { talk = k.n; try { const u = new SpeechSynthesisUtterance(SAY[c.g.call]); u.lang = 'zh-TW'; u.rate = 1.5; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* 沒有語音就看畫面 */ } }
  }
  const say = (t, cls = '') => { if (!ui) return; ui.msg.className = 'smsg pop ' + cls; ui.msg.textContent = t; ui.mt = performance.now() + 1300; };
  const endAct = () => { act?.stop?.(); act = null; };
  function action() { // 時間到才亮出動作牌
    const g = c.g, a = g.act, now = c.now(); if (!a || !ui) return; if (!act || act.n !== g.card.n) { if (now < a.at) { if (ui.fly !== g.card.n) { ui.fly = g.card.n; ui.pile.append(h('div.pc.bk.fly')); } return; }
      endAct(); const A = ACT[a.k], t0 = performance.now(), n = g.card.n, stage = h('div.astage'), el = h('div.sres.act.m-' + a.m, h('small.atag', '動作牌'), h('h1', A.n), h('h3', A.d), h('p.asub', { do: '最慢的收走整疊', still: '先動的人收走整疊', vote: '' }[a.m]), stage); ui.zone.append(el); shown = n; ui.call.textContent = ''; act = { n, el, stage, t0, done: false }; sound.alarm(); buzz([40, 30, 40]);
      const fin = () => { if (act?.n !== n || act.done) return; act.done = true; act.stop?.(); act.stop = null; c.act({ k: 'done', n, ms: Math.round(performance.now() - t0) }); if (a.m === 'still') { stage.replaceChildren(h('h2', '你動了！')); sound.bad(); buzz(150); } else { stage.replaceChildren(h('h2', '完成！')); sound.ok(); sound.tone(1200, 0.3, 'sine', 0.25, 0.1); buzz([60, 40, 60]); } }; act.fin = fin; if (c.in && a.m !== 'vote') act.stop = doing(a.k, stage, fin); return; }
    if (a.m === 'still') { const s = secs(g.until - now); if (act.s !== s && !act.done) { act.s = s; act.stage.replaceChildren(h('b.num.big3', s)); sound.tick(); } }
    if (a.m === 'vote') { const open = now > a.at + 3200, k = open + '/' + g.voted.length; if (act.k !== k) { act.k = k; if (!open) act.stage.replaceChildren(h('h2', '快做！')); else act.stage.replaceChildren(h('p', c.in ? '誰最慢、最不像？點名字收牌' : '大家投票中'), h('div.vts', g.ps.filter((p) => c.pl(p) && c.s.players.some((q) => q.id === p) && p !== c.you).slice(0, 11).map((p) => h('button.vt' + (act.to === p ? '.on' : ''), { 'data-p': p, disabled: !c.in, onclick: () => { act.to = p; act.k = ''; sound.tap(); c.act({ k: 'v', n: g.card.n, to: p }); } }, h('span.av', { svg: slimeSVG(c.pl(p).c, { hat: c.pl(p).hat }) }), h('b', c.pl(p).name)))), h('small', `${g.voted.length} / ${g.ps.length} 人投了`)); } }
  }
  function result() {
    const g = c.g, r = g.sr, me = r.take[c.you]; if (me) { sound.bad(); buzz([90, 50, 90]); } else if (r.fast === c.you) { sound.win(); } else sound.ok(); const n = Object.keys(r.take);
    ui.zone.append(h('div.sres', h('h2', n.length ? `${n.map((p) => (p === c.you ? '你' : c.pl(p).name)).slice(0, 3).join('、')}${n.length > 3 ? '等人' : ''}收走 ${r.pile} 張` : r.mode === 'still' ? '全部忍住，整疊丟掉' : '好險，沒人收牌'), ...r.rows.slice(0, 8).map(([p, ms], i) => h('div.sr' + (r.take[p] ? '.h-bad' : '') + (p === c.you ? '.me' : ''), h('span.av', { svg: slimeSVG(c.pl(p).c, { hat: c.pl(p).hat, face: r.take[p] ? 'dead' : 'joy' }) }), h('b', c.pl(p).name), h('span.num', r.mode === 'vote' ? `${ms} 票` : r.mode === 'still' ? (ms == null ? '忍住了' : '動了') : ms == null ? (r.mode === 'do' ? '沒做完' : '沒拍') : `${(ms / 1000).toFixed(2)} 秒`), h('small', r.take[p] ? `+${r.take[p]}` : p === r.fast ? '少 1 張' : '')))));
  }
  function rule() {
    const g = c.g, mine = g.who === c.you, w = c.pl(g.who); ui = null; body.replaceChildren(h('div.center', h('h2', mine ? '你墊底，挑一條新規則' : `${w.name} 正在挑新規則`), h('p', '新規則會一直疊加到最後'), h('div.offers', g.offer.map((k) => h('button.offer', { 'data-r': k, disabled: !mine, onclick: () => { sound.ok(); c.act({ k: 'rule', r: k }); } }, h('b', RULE[k].n), h('small', RULE[k].d)))), h('div', { style: { width: '100%' } }, scoreboard(c, g.score, {}, 8))));
  }
  function ready() { const g = c.g; table(); ui.zone.append(h('div.sres.rd', h('h2', g.round === 1 ? '準備好手掌' : `第 ${g.round} 局`), h('p', '唸到的數字和翻出的牌一樣，馬上拍牌堆'), ...g.rules.map((r) => h('p.rr' + (g.fresh.includes(r) ? '.new' : ''), h('b', RULE[r].n), RULE[r].d)), h('p.small', '最慢的收走整疊，拍錯多拿 2 張。先出完牌的贏。'))); }
  function show() { const g = c.g, m = Math.max(...Object.values(g.gain)); ui = null; if (g.gain[c.you] === m) { confetti(50); sound.win(); } else sound.go(); body.replaceChildren(h('div.center', h('h2', `第 ${g.round} 局結束`), h('p', g.ps.filter((p) => g.gain[p] === m && c.pl(p)).map((p) => c.pl(p).name).join('、') + ' 剩最少牌'), h('div', { style: { width: '100%' } }, scoreboard(c, g.score, g.gain, 8)))); }

  const stop = loop(() => {
    const g = c.g; if (!g) return; const now = c.now(); if (g.phase === 'act') { action(); if (ui) { ui.btn.disabled = true; } } if (g.phase === 'play') { deal(g.card, now); if (ui) { const mine = g.turn === c.you, can = mine && (!g.card || now > g.card.at + 640); const t = mine ? '換你翻牌' : `${c.pl(g.turn)?.name ?? ''} 翻牌中`; if (ui.btn.textContent !== t) ui.btn.textContent = t; ui.btn.disabled = !can; if (mine && ui.tn !== g.card?.n) { ui.tn = g.card?.n; buzz(15); } const pn = g.pile ? `牌堆 ${g.pile} 張` : ''; if (ui.n.textContent !== pn) ui.n.textContent = pn; if (ui.mt && performance.now() > ui.mt) { ui.mt = 0; ui.msg.textContent = ''; } } }
    const left = g.until - now; if (['rule', 'ready', 'show'].includes(g.phase)) clk.textContent = secs(left); else clk.textContent = ''; bar(tb, ['play', 'res', 'act'].includes(g.phase) ? 1 - (now - g.t0) / 95000 : 1);
  });
  return {
    event(m, x) { c = x; if (m.k === 'oops') { const me = m.pid === c.you; say(me ? (m.side ? '拍錯邊！拿 2 張' : '拍錯了！拿 2 張') : `${c.pl(m.pid).name} 拍錯，拿 2 張`, 'h-bad'); if (me) { sound.bad(); buzz([60, 40, 60]); } } },
    update(x) {
      c = x; const g = c.g; rd.textContent = `第 ${g.round}/${g.rounds} 局`; chips(); seat(); const key = g.phase + g.round;
      if (g.phase === 'rule' && key !== phase) { sound.go(); rule(); } if (g.phase === 'ready' && key !== phase) ready();
      if (g.phase !== 'act') endAct(); if (g.phase === 'act' && !ui) table();
      if (g.phase === 'play' && key !== phase) { if (!ui || !phase.startsWith('ready')) table(); else ui.zone.querySelector('.sres')?.remove(); hit = 0; ui.call.textContent = ''; if (phase.startsWith('ready')) sound.go(); say('開始'); }
      if (g.phase === 'res' && key !== phase) { if (!ui) table(); ui.zone.querySelector('.sres')?.remove(); if (g.card && g.card.v >= 0 && g.card.n !== shown) deal({ ...g.card, at: 0 }, 1); result(); } if (g.phase === 'show' && key !== phase) show(); phase = key;
    },
    destroy() { stop(); endAct(); try { window.speechSynthesis?.cancel(); } catch { /* 沒有語音 */ } delete window.__slap; },
  };
}
slap.prepareLabel = '準備好了';
slap.prepare = async () => { try { const D = window.DeviceMotionEvent; if (!D) return ''; if (D.requestPermission && (await D.requestPermission()) !== 'granted') return ''; removeEventListener('devicemotion', onMotion); addEventListener('devicemotion', onMotion); } catch { /* 沒有感應器就用點的 */ } return ''; };
