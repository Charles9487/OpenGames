import { size } from '../stage.js';
import { scene } from './slap-table.js';
import { stand } from '../cast.js';
import { jolt } from '../fx.js';
import { h, slimeSVG, sound, buzz, loop, confetti } from '../ui.js';
import { timerBar, bar, crowd, secs, scoreboard } from './common.js';
import { RULE, NAMES, ACT, STAGE, SPEED } from '../engine/games/slap.js';

const SAY = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三'];

// ---- 動作感應 ----
const M = { ok: false, n: 0, mag: 0, z: 0, last: 0 }, ios = typeof window.DeviceMotionEvent?.requestPermission === 'function';
const onMotion = (e) => { const a = e.acceleration?.x != null ? e.acceleration : null, G = e.accelerationIncludingGravity; if (!a && G?.x == null) return; M.ok = true; M.mag = a ? Math.hypot(a.x, a.y, a.z) : Math.abs(Math.hypot(G.x, G.y, G.z) - 9.8); if (G?.z != null) M.z = ios ? -G.z : G.z; const t = performance.now(); if (M.mag > 9 && t - M.last > 95) { M.last = t; M.n++; } };
const BUG = '<svg viewBox="0 0 100 100"><path d="M44 40Q14 10 8 34t36 16zM56 40Q86 10 92 34T56 50z" fill="#d6ecff" stroke="#7a93ad" stroke-width="3"/><ellipse cx="50" cy="58" rx="12" ry="26" fill="#2c2145"/><circle cx="50" cy="30" r="12" fill="#2c2145"/><circle cx="45" cy="27" r="4" fill="#fff"/><circle cx="55" cy="27" r="4" fill="#fff"/><path d="M50 40V8M38 60L20 78M62 60l18 18M40 70L28 92M60 70l12 22" stroke="#2c2145" stroke-width="4"/></svg>';
/** 手機判定的動作。fin() 完成、fail() 動到了 */
function doing(k, el, fin) {
  const stop = [], prog = h('div.aprog', h('i')), set = (v) => { prog.firstChild.style.transform = `scaleX(${Math.min(1, v)})`; }; const on = (t, f) => { el.addEventListener(t, f); stop.push(() => el.removeEventListener(t, f)); }, every = (f) => stop.push(loop(f));
  if (k === 'shake') { const n0 = M.n; let taps = 0, side = -1; el.append(prog); if (!M.ok) el.append(h('p', '這支手機感應不到，改用左右輪流點')); on('pointerdown', (e) => { if (M.ok) return; const s = e.clientX < size.w / 2 ? 0 : 1; if (s !== side) { side = s; taps++; } }); every(() => { const v = (M.n - n0) / 14 + taps / 18; set(v); if (v >= 1) fin(); }); }
  if (k === 'dead') { let t = 0; el.append(prog); if (!M.ok) el.append(h('p', '這支手機感應不到，改用手掌按住螢幕')); let hold = 0; on('pointerdown', () => { hold = performance.now(); }); on('pointerup', () => { hold = 0; }); every(() => { const now = performance.now(), down = M.ok ? M.z < -6.5 : hold && now - hold > 150; if (!down) t = 0; else t ||= now; set(t ? (now - t) / 700 : 0); if (t && now - t > 700) fin(); }); }
  if (k === 'bug') { const box = h('div.bugs'); let left = 7; el.append(box); for (let i = 0; i < 7; i++) { const b = h('button.bug', { svg: BUG, style: { left: `calc((100% - 110px) * ${(i + Math.random()) / 7})`, top: `calc((100% - 100px) * ${Math.random()} + 27px)`, animationDelay: -Math.random() * 3 + 's' }, onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); if (b.dead) return; b.dead = 1; b.classList.add('dead'); sound.noise(0.08, 0.35); buzz(20); if (!--left) fin(); } }); box.append(b); } }
  if (k === 'wipe') { let d = 0, x = null; const fog = h('div.fog'); el.append(fog, prog); on('pointermove', (e) => { if (x != null) d += Math.abs(e.clientX - x); x = e.clientX; fog.style.opacity = 1 - d / 3600; set(d / 3600); if (d > 3600) fin(); }); on('pointerdown', (e) => { x = e.clientX; }); }
  if (k === 'up') { const S = [new Set(), new Set()]; let t = 0; el.append(h('div.hands', h('b', '左手'), h('b', '右手')), prog); on('pointerdown', (e) => S[e.clientX < size.w / 2 ? 0 : 1].add(e.pointerId)); for (const q of ['pointerup', 'pointercancel']) on(q, (e) => { S[0].delete(e.pointerId); S[1].delete(e.pointerId); }); every(() => { const now = performance.now(), ok = S[0].size && S[1].size; el.dataset.h = (S[0].size ? 'l' : '') + (S[1].size ? 'r' : ''); if (!ok) t = 0; else t ||= now; set(t ? (now - t) / 900 : 0); if (t && now - t > 900) fin(); }); }
  if (k === 'stone') { const t0 = performance.now(); on('pointerdown', () => fin()); every(() => { if (performance.now() - t0 > 1000 && M.ok && M.mag > 2.2) fin(); }); }
  return () => stop.forEach((f) => f());
}

const CROWN = '<svg viewBox="0 0 100 70"><path d="M8 62L2 16l25 20L50 4l23 32 25-20-6 46z" fill="#ffd23f" stroke="#8a5a00" stroke-width="6" stroke-linejoin="round"/></svg>';
/** 出題的人想不到時的靈感 */
const IDEA = { king: ['摸頭頂', '單腳站好', '學狗叫三聲', '指著最會吃的人', '閉上眼睛', '跟旁邊的人碰拳頭', '站起來轉一圈', '比出今天的心情', '摸到紅色的東西'], copy: ['超人起飛', '剛睡醒', '被老闆罵', '中樂透', '便祕', '雕像沉思', '跳芭蕾'], chain: ['油炸的小吃', '台灣的縣市', '去年紅的歌', '便利商店買得到的東西', '不想接的電話', '跨年會做的事'] };
const max0 = (v) => Math.max(0, v), pick3 = (a, n) => [0, 1, 2].map((i) => a[(n * 5 + i * 2) % a.length]).filter((x, i, b) => b.indexOf(x) === i);

export default function slap(root, c0) {
  let c = c0, phase = '', shown = 0, shownAt = 0, hit = 0, ui = null, talk = 0, act = null, beat = 0;
  const tb = timerBar(), rd = h('b'), clk = h('b.num.sclk'), rules = h('div.srules'), seats = h('div.seats'), mid = h('div.smid'), full = h('div.sfull'), right = h('div.sright');
  const btn = h('button.btn.key.flip', { id: 'flip', onpointerdown: (e) => { e.preventDefault(); if (c.g.turn !== c.you || btn.disabled) return; c.act({ k: 'flip' }); sound.tap(); } }), box = h('div.sbox' + (c.in ? '' : '.watch'), h('div.scol', h('div.hud', rd, tb, clk), rules, mid), c.in ? right : '', full); right.append(btn); root.append(box);
  const name = (p) => (p === c.you ? '你' : c.pl(p)?.name ?? ''), here = (p) => c.pl(p) && c.s.players.some((q) => q.id === p), av = (p, face, cls = '') => h('span.av' + cls, { svg: slimeSVG(c.pl(p).c, { hat: c.pl(p).hat, face }) }), list = (a) => a.slice(0, 3).map(name).join('、') + (a.length > 3 ? '等人' : '');
  const chips = () => rules.replaceChildren(...(c.g.rules.length < 3 ? [h('span.rl', '跟數到的一樣')] : []), ...c.g.rules.map((r) => h('span.rl' + (c.g.fresh.includes(r) && ['ready', 'play', 'res'].includes(c.g.phase) ? '.new' : ''), RULE[r].n)));

  // ---- 圍著桌子的人：角色由 slap-table.js 畫，名牌（剩幾張、誰戴王冠、誰差一拍）用 HTML 疊上去 ----
  let sk = '', spots = []; const pills = new Map();
  const put = () => { for (const q of spots) { const e = pills.get(q.p); if (!e) continue; if (q.me) { e.style.cssText = ''; continue; } e.classList.toggle('r', q.dir === 'r'); e.classList.toggle('l', q.dir === 'l'); e.style.cssText = `left:${q.x}px;top:${q.tag}px;width:${q.z * 1.06}px;height:${q.z * 1.12}px`; } };
  function seat() {
    const g = c.g, k = JSON.stringify([g.hand, g.turn, g.phase, g.sr?.take, g.sr?.fast, g.ps.length, g.king]) + !!ui; if (k === sk || !ui) return; sk = k; const all = g.ps.filter(here), i0 = max0(all.indexOf(c.you)), ps = [...all.slice(i0), ...all.slice(0, i0)].slice(0, 12); seats.classList.toggle('many', ps.length > 7); pills.clear();
    const row = ps.map((p) => { const n = g.hand[p] ?? 0; return { p, P: c.pl(p), me: p === c.you, n, turn: g.phase === 'play' && g.turn === p, wait: !n && !['ready', 'rule', 'show'].includes(g.phase) }; });
    seats.replaceChildren(...row.map(({ p, n, turn, wait, me }) => { const e = h('div.seat' + (turn ? '.on' : '') + (me ? '.me' : '') + (g.sr?.take[p] ? '.hit' : '') + (wait ? '.last' : ''), { 'data-p': p }, h('div.spl', g.king === p && h('i.kcrown', { svg: CROWN }), h('b', name(p)), h('span.cnt.num', wait ? '差一拍' : n))); pills.set(p, e); return e; })); ui.sc.seats(row); put();
  }

  // ---- 中間：牌堆 ----
  function table() {
    const zone = h('div.zone' + (c.g.rules.includes('side') ? '.h-two' : ''), h('span.lft', '紅'), h('span.rgt', '黑')), call = h('div.call.num'), msg = h('div.smsg'), n = h('small.h-pn'); zone.append(h('div.callx', h('small', '數到'), call), n, seats);
    if (c.in) zone.addEventListener('pointerdown', (e) => { e.preventDefault(); const b = zone.getBoundingClientRect(); smack(e.clientX < b.left + b.width / 2 ? 0 : 1, e.clientX - b.left, e.clientY - b.top); }); mid.replaceChildren(zone, msg); ui?.sc.stop(); ui = { zone, call, msg, n, sc: null }; ui.sc = scene(zone, (list, G) => { spots = list; zone.style.setProperty('--cw', G.cw + 'px'); put(); }); felt(); shown = 0; sk = ''; seat();
    window.__slap = { smack, get act() { return act; }, get shown() { return shown; }, get at() { return shownAt; }, c: () => c };
  }
  const felt = () => { const two = c.g.rules.includes('side'); ui.zone.classList.toggle('h-two', two); ui.sc.look(c.g.sudden ? 'sud' : two ? 'two' : 'n'); };
  function smack(side, x, y) {
    if (c.g.phase !== 'play' || !shown || hit === shown) return; const ms = performance.now() - shownAt; hit = shown; c.act({ k: 'slap', n: shown, ms: Math.round(ms), side }); sound.noise(0.09, 0.4); sound.tone(120, 0.12, 'square', 0.2, 0, 60); buzz(35);
    ui.sc.slap(x, y);
  }
  function deal(k, now) { // 牌蓋著飛出來，時間到才翻面
    if (!ui || !k || k.n === shown) return; const w = k.at - now; if (w > 0) { if (ui.fly !== k.n) { ui.fly = k.n; ui.sc.fly(k.by, w); sound.tone(500, 0.04, 'triangle', 0.08); } return; }
    shown = k.n; ui.sc.show(k.v, k.s, k.n); const mute = c.g.rules.includes('mute'); ui.call.textContent = mute ? '？' : NAMES[c.g.call]; ui.call.classList.remove('pop'); void ui.call.offsetWidth; ui.call.classList.add('pop'); shownAt = performance.now(); sound.tone(300, 0.05, 'square', 0.1);
    if (c.dj && !sound.muted && !mute && window.speechSynthesis && talk !== k.n) { talk = k.n; try { const u = new SpeechSynthesisUtterance(SAY[c.g.call]); u.lang = 'zh-TW'; u.rate = [1.2, 1.5, 1.9][c.g.sp ?? 1]; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* 沒有語音就看畫面 */ } }
  }
  const say = (t, cls = '') => { if (!ui) return; ui.msg.className = 'smsg pop ' + cls; ui.msg.textContent = t; ui.mt = performance.now() + 1700; };

  // ---- 動作牌：整個畫面 ----
  const endAct = () => { act?.stop?.(); act?.el?.remove(); act = null; };
  function action() { // 時間到才亮出動作牌
    const g = c.g, a = g.act, now = c.now(); if (!a || !ui) return; if (!act || act.n !== g.card.n) { if (now < a.at) { if (ui.fly !== g.card.n) { ui.fly = g.card.n; ui.sc.fly(g.card.by, a.at - now); } return; }
      endAct(); const A = ACT[a.k], t0 = performance.now(), n = g.card.n, stage = h('div.astage'), boss = A.lead && a.by === c.you, who = A.lead && here(a.by) ? h('span.lead', av(a.by, 'sly'), g.king === a.by && h('i.kcrown', { svg: CROWN }), name(a.by)) : null;
      const el = h('div.sact.m-' + a.m + (boss ? '.boss' : ''), h('div.ahead', h('small.atag', '動作牌'), h('h1', A.n), who), h('h3', boss ? A.lead : A.d), a.m !== 'vote' && h('p.asub', a.m === 'do' ? '最慢的收走整疊' : '先動的人收走整疊'), stage); box.append(el); shown = n; ui.call.textContent = ''; act = { n, el, stage, t0, done: false }; sound.alarm(); buzz([40, 30, 40]);
      const fin = () => { if (act?.n !== n || act.done) return; act.done = true; act.stop?.(); act.stop = null; c.act({ k: 'done', n, ms: Math.round(performance.now() - t0) }); if (a.m === 'still') { stage.replaceChildren(h('h2', '你動了！')); sound.bad(); buzz(150); } else { stage.replaceChildren(h('h2', '完成！')); sound.ok(); sound.tone(1200, 0.3, 'sine', 0.25, 0.1); buzz([60, 40, 60]); } }; act.fin = fin; if (c.in && a.m !== 'vote') act.stop = doing(a.k, stage, fin); return; }
    if (c.tv && a.m !== 'vote') { const ok = g.done, k = ok.length; if (act.w !== k) { act.w = k; act.stage.replaceChildren(crowd(c, g.ps, (p) => (ok.includes(p) ? [1, a.m === 'still' ? '動了' : '完成', a.m === 'still' ? 'dead' : 'joy'] : [0, a.m === 'still' ? '不能動' : '還沒好', a.m === 'still' ? 'sleep' : 'panic']))); } return; } // 直播畫面：看大家做到哪
    if (a.m === 'still') { const s = secs(g.until - now); if (act.s !== s && !act.done) { act.s = s; act.stage.replaceChildren(h('b.num.big3', s)); sound.tick(); } }
    if (a.m === 'vote') { const s = secs(a.open - now), open = s <= 0, boss = act.el.classList.contains('boss'), k = (open ? 'o' : s) + '/' + g.voted.length; if (act.k !== k) { const first = open && !act.open; act.k = k; act.open = open; if (first) sound.go(); const A = ACT[a.k];
      if (!open) act.stage.replaceChildren(boss && IDEA[a.k] ? h('div.ideas', h('small', '想不到就挑一個'), ...pick3(IDEA[a.k], g.card.n).map((t) => h('b', t))) : h('h2', A.lead ? `等${name(a.by)}出題` : '快做！'), h('b.num.big2', s));
      else { const can = g.voters.filter((p) => here(p) && p !== c.you && !(A.safe && p === a.by)); act.stage.replaceChildren(h('p', !c.in ? '大家投票中' : !g.voters.includes(c.you) ? '電腦看不到動作，真人投票' : `${a.k === 'chain' ? '誰講不出來' : '誰最慢、最不像'}？點名字收牌`), h('div.vts', can.slice(0, 11).map((p) => h('button.vt' + (act.to === p ? '.on' : ''), { 'data-p': p, disabled: !c.in, onclick: () => { act.to = p; act.k = ''; sound.tap(); c.act({ k: 'v', n: g.card.n, to: p }); } }, av(p), h('b', c.pl(p).name)))), h('small', `${g.voted.length} / ${g.voters.length} 人投了`)); } } }
  }

  // ---- 比完：誰最慢 ----
  function result() {
    const g = c.g, r = g.sr, me = r.take[c.you], n = Object.keys(r.take); if (g.win) { sound.win(); if (g.win === c.you) { confetti(50); buzz([60, 40, 60, 40, 120]); } } else if (me) { sound.bad(); buzz([90, 50, 90]); } else if (r.fast === c.you) sound.win(); else sound.ok();
    const slap = r.mode === 'slap'; ui.showAt = performance.now() + ui.sc.result(slap ? r.rows.filter(([, ms]) => ms != null).map(([p]) => p) : [], Object.entries(r.take), r.pile, g.win || r.fast); setTimeout(() => { if (ui && c.g.sr) { jolt(ui.zone, 6); if (slap && n.length) { sound.noise(0.12, 0.3); buzz(40); } } }, Math.max(0, ui.showAt - performance.now() - 420));
    ui.zone.querySelector('.sres')?.remove(); ui.zone.append(h('div.sres.late' + (g.win ? '.won' : ''), { style: { animationDelay: ui.showAt - performance.now() + 'ms' } }, h('h2', g.win ? `${name(g.win)}拍贏了！` : n.length ? `${list(n)}收走 ${r.pile} 張` : r.mode === 'still' ? '全部忍住，整疊丟掉' : '好險，沒人收牌'),
      h('div.srs' + (r.rows.length > 4 ? '.two' : ''), r.rows.filter(([p]) => c.pl(p)).slice(0, 8).map(([p, ms]) => h('div.sr' + (r.take[p] ? '.h-bad' : '') + (p === r.fast ? '.fast' : ''), av(p, r.take[p] ? 'dead' : 'joy'), h('b', name(p)), h('span.num', r.mode === 'vote' ? `${ms} 票` : r.mode === 'still' ? (ms == null ? '忍住了' : '動了') : ms == null ? (r.mode === 'do' ? '沒做完' : '沒拍') : (ms / 1000).toFixed(2) + (size.h < 330 && r.rows.length > 4 ? '' : ' 秒')), h('small', r.take[p] ? `+${r.take[p]}` : p === r.fast ? '-1' : ''))))));
  }
  const wide = (...x) => { ui?.sc.stop(); ui = null; mid.replaceChildren(); full.replaceChildren(...x); box.classList.add('full'); }, narrow = () => { full.replaceChildren(); box.classList.remove('full'); };
  function rule() {
    const g = c.g, mine = g.who === c.you; wide(h('div.sf-l', h('h2', mine ? '由你選一條新規則' : `${name(g.who)}正在選新規則`), h('p', g.stage === 3 ? '最後一名選規則，另外再隨機加一條' : '最後一名選規則，會一直用到結束'), scoreboard(c, g.score, {}, size.h < 400 ? 5 : 6)), h('div.offers', g.offer.map((k) => h('button.offer', { 'data-r': k, disabled: !mine, onclick: () => { sound.ok(); c.act({ k: 'rule', r: k }); } }, h('b', RULE[k].n), h('small', RULE[k].d)))));
  }
  const NUM = ['', '一', '二', '三'], act3 = () => (c.g.stage === 3 ? '最後一局' : `第${NUM[c.g.round]}局`);
  function ready() {
    const g = c.g, S = STAGE[g.stage], d = g.adv?.[c.you]; narrow(); table(); ui.zone.append(h('div.sres.rd', h('small.atag', act3()), h('h1', S.n), h('p', S.d), g.fresh.length ? h('div.rrs', g.fresh.map((r) => h('p.rr.new', RULE[r].d))) : h('p.rr', '大家一起從 A 數到 K，翻出的牌跟數到的一樣就拍。手牌出完後，再拍贏一次才算贏'), d ? h('p.rr', d < 0 ? `你領先，少拿 ${-d} 張` : `你落後，多拿 ${d} 張`) : g.king && here(g.king) ? h('p.kinga', h('i.kcrown', { svg: CROWN }), g.king === c.you ? '你是國王，動作牌由你出題' : `國王是${name(g.king)}`) : ''));
  }
  function show() {
    const g = c.g, m = Math.max(...Object.values(g.gain)), end = g.stage === 3; if (g.gain[c.you] === m || g.top === c.you) { confetti(50); sound.win(); } else sound.go();
    wide(h('div.sf-l.end', g.top && here(g.top) ? h('div.sbig', stand(c.pl(g.top), { act: 'win', size: 0.7 }), h('i.kcrown', { svg: CROWN })) : '', h('h2', end ? `${name(g.top)}是冠軍！` : g.win ? `${name(g.win)}贏了這一局` : `${name(g.top)}手牌剩最少，贏了這一局`), h('p', end ? '最後一局的名次就是總名次' : g.stage === 1 ? `${name(g.king)}當國王，下一局的動作牌由國王出題` : '最後一局，分數領先的少拿一張，落後的多拿一張')), h('div', { style: { width: '100%' } }, scoreboard(c, g.score, end ? {} : Object.fromEntries(Object.entries(g.gain).filter(([, v]) => v)), 7)));
  }
  function bell() { const g = c.g, s = g.sudden; if (!ui) table(); ui.zone.querySelector('.sres')?.remove(); ui.zone.append(h('div.sres.bell' + (s ? '.sud' : ''), h('h1', s ? '最後一拍定輸贏' : '噹！噹！噹！'), h('h2', s ? '下一次要拍的牌，拍最快的人贏' : '每個人的手牌丟掉一半'))); if (s) { sound.alarm(); buzz([80, 60, 80, 60, 200]); } else { for (const k of [0, 0.35, 0.7]) sound.tone(1568, 0.5, 'sine', 0.28, k, 1480); buzz([60, 290, 60, 290, 60]); } }

  const stop = loop(() => {
    const g = c.g; if (!g) return; const now = c.now(), t = performance.now(), mine = g.turn === c.you && g.phase === 'play', tp = g.phase === 'play' && Object.entries(g.hand).some(([p, n]) => !n && here(p)), my = c.in && g.hand[c.you] === 0; if (g.phase === 'act') action();
    if (g.phase === 'play') { deal(g.card, now); if (ui) { if (mine && ui.tn !== g.card?.n) { ui.tn = g.card?.n; buzz(15); } const pn = g.pile ? `牌堆 ${g.pile} 張` : ''; if (ui.n.textContent !== pn) ui.n.textContent = pn; ui.sc.pile(g.pile); } } ui?.sc.draw(t);
    if (c.in) { const can = mine && (!g.card || now > g.card.at + 620 * SPEED[g.sp ?? 1].k + 20), T = mine ? '換你翻牌' : g.phase !== 'play' ? { act: '動作牌！', ready: '準備拍牌', bell: g.sudden ? '看牌堆' : '搖鈴了' }[g.phase] || '等一下' : my ? '再拍贏\n一次' : `${c.pl(g.turn)?.name ?? ''}\n翻牌中`; if (btn.textContent !== T) btn.textContent = T; if (btn.disabled !== !can) btn.disabled = !can; }
    if (ui?.mt && t > ui.mt) { ui.mt = 0; ui.msg.textContent = ''; } if (ui) { ui.zone.classList.toggle('tp', g.phase === 'play' && my); ui.zone.classList.toggle('sud', !!g.sudden); } if (tp && t - beat > (my ? 760 : 1050)) { beat = t; for (const k of [0, 0.17]) sound.tone(k ? 52 : 62, 0.14, 'sine', my ? 0.5 : 0.28, k, 38); }
    const wait = ['rule', 'ready', 'show'].includes(g.phase), run = (g.act ? g.act.t : now) - g.t0; clk.textContent = wait ? secs(g.until - now) : ''; bar(tb, wait ? 1 : g.sudden ? 0 : 1 - run / g.max); tb.classList.toggle('hot', !wait && !g.sudden && run > g.max - 15000);
  });
  return {
    event(m, x) {
      c = x; const me = m.pid === c.you, n = name(m.pid); if (m.k === 'oops') { ui?.sc.oops(m.pid); say(me ? (m.side ? '拍錯邊！拿 2 張' : '拍錯了！拿 2 張') : `${n} 拍錯，拿 2 張`, 'h-bad'); if (me) { sound.bad(); buzz([60, 40, 60]); } }
      if (m.k === 'listen' && c.g.phase !== 'act') { say(me ? '你沒手牌了！再拍贏一次就贏' : `${n}沒手牌了，再拍贏一次就贏！`, 'gold'); sound.tone(880, 0.12, 'square', 0.12); sound.tone(1174, 0.25, 'square', 0.12, 0.12); } if (m.k === 'king') setTimeout(() => say(me ? '你搶到王冠，當國王了！' : `${n} 搶走王冠當國王`, 'gold'), 60);
    },
    update(x) {
      c = x; const g = c.g; rd.textContent = `${act3()} ${STAGE[g.stage].n}`; chips(); const key = g.phase + g.round, news = key !== phase; seat();
      if (g.phase === 'rule' && news) { sound.go(); rule(); } if (g.phase === 'ready' && news) { sound.go(); ready(); } if (g.phase !== 'act') endAct(); if (['act', 'play', 'res', 'bell'].includes(g.phase) && !ui) { narrow(); table(); }
      if (ui) felt(); if (g.phase === 'play' && news) { ui.zone.querySelector('.sres')?.remove(); ui.sc.calm(); hit = 0; if (!phase.startsWith('bell')) { ui.call.textContent = ''; ui.sc.clear(); shown = 0; } if (phase.startsWith('ready')) { sound.go(); say('開始'); } }
      if (g.phase === 'bell' && news) bell(); if (g.phase === 'res') { if (news && g.card && g.card.v >= 0 && g.card.n !== shown) deal({ ...g.card, at: 0 }, 1); if (news) result(); } if (g.phase === 'show' && news) show(); phase = key;
    },
    destroy() { stop(); endAct(); ui?.sc.stop(); try { window.speechSynthesis?.cancel(); } catch { /* 沒有語音 */ } delete window.__slap; },
  };
}
slap.prepareLabel = '準備好了';
slap.prepare = async () => { try { const D = window.DeviceMotionEvent; if (!D) return ''; if (D.requestPermission && (await D.requestPermission()) !== 'granted') return ''; removeEventListener('devicemotion', onMotion); addEventListener('devicemotion', onMotion); } catch { /* 沒有感應器就用點的 */ } return ''; };
