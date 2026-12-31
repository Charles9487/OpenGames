import { h, slimeSVG, COLORS, sound, buzz, loop, slime } from '../ui.js';
import { bar, timerBar, secs } from './common.js';

export default function draw(root, c0) {
  let c = c0, phase = '', turn = '', live = null, mine = [], drawing = false, sentAt = 0;
  const label = h('span'), tb = timerBar(), clock = h('span.num', { style: { width: '32px', textAlign: 'right' } });
  const stage = h('div.full', { style: { gap: '10px' } });
  root.append(h('div.hud', label, tb, clock), stage);
  const LEN = { peek: 7000, draw: 20000, vote: 60000, guess: 25000, reveal: 12000 };
  const stop = loop(() => { const g = c.g; if (!g) return; const t = g.until - c.now(); bar(tb, t / LEN[g.phase]); clock.textContent = secs(t); if (g.phase === 'draw' && g.who === c.you && t < 350 && mine.length >= 4) submit(); });

  // ---- 畫布 ----
  const cv = h('canvas', { width: 1000, height: 1000, id: 'canvas' }), board = h('div.board', cv), x2 = cv.getContext('2d');
  const stroke = (pts, col, w = 13) => {
    if (!pts || pts.length < 2) return;
    x2.strokeStyle = x2.fillStyle = col; x2.lineWidth = w; x2.lineCap = x2.lineJoin = 'round';
    if (pts.length < 6) { x2.beginPath(); x2.arc(pts[0], pts[1], w * 0.7, 0, 7); x2.fill(); if (pts.length === 2) return; }
    x2.beginPath(); x2.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length - 2; i += 2) x2.quadraticCurveTo(pts[i], pts[i + 1], (pts[i] + pts[i + 2]) / 2, (pts[i + 1] + pts[i + 3]) / 2);
    x2.lineTo(pts.at(-2), pts.at(-1)); x2.stroke();
  };
  const paint = () => {
    x2.clearRect(0, 0, 1000, 1000);
    for (const l of c.g.lines) stroke(l.pts, COLORS[c.pl(l.pid).c]);
    if (live && live.pid === c.g.who) stroke(live.pts, COLORS[c.pl(live.pid).c]);
    if (mine.length) stroke(mine, COLORS[c.me?.c ?? 0]);
  };
  const pos = (e) => { const b = cv.getBoundingClientRect(); return [Math.round(((e.clientX - b.left) / b.width) * 1000), Math.round(((e.clientY - b.top) / b.height) * 1000)].map((v) => Math.max(0, Math.min(1000, v))); };
  // 一筆最多 160 個點，太長就隔點取樣，形狀幾乎看不出差別
  const thin = (p) => { let q = p; while (q.length > 320) { const o = []; for (let i = 0; i < q.length - 2; i += 4) o.push(q[i], q[i + 1]); o.push(q.at(-2), q.at(-1)); q = o; } return q; };
  board.onpointerdown = (e) => { if (c.g.phase !== 'draw' || c.g.who !== c.you) return; e.preventDefault(); try { board.setPointerCapture(e.pointerId); } catch { /* 模擬事件 */ } drawing = true; mine = pos(e); paint(); };
  board.onpointermove = (e) => {
    if (!drawing) return;
    for (const ev of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const [x, y] = pos(ev); if (Math.hypot(x - mine.at(-2), y - mine.at(-1)) > 7) mine.push(x, y); }
    paint();
    if (Date.now() - sentAt > 350) { sentAt = Date.now(); c.act({ k: 'live', pts: thin(mine) }); }
  };
  board.onpointerup = board.onpointercancel = () => { if (!drawing) return; drawing = false; c.act({ k: 'live', pts: thin(mine) }); buttons(); };
  const submit = () => { if (!mine.length) return; const pts = thin(mine); mine = []; drawing = false; c.act({ k: 'line', pts }); sound.ok(); };

  const top = h('div.mid', { style: { minHeight: '64px' } }), foot = h('div', { style: { minHeight: '62px' } });
  function buttons() {
    const g = c.g;
    if (g.who === c.you) foot.replaceChildren(mine.length ? h('div.row', h('button.btn.alt.grow', { id: 'redo', onclick: () => { mine = []; c.act({ k: 'live', pts: [] }); paint(); buttons(); } }, '重畫'), h('button.btn.key.grow', { id: 'send', onclick: submit }, '就這樣')) : h('p.panel.mid', h('b', '在畫布上畫一筆，手放開就算一筆')));
    else foot.replaceChildren(h('div.row', { style: { justifyContent: 'center', gap: '3px', flexWrap: 'wrap' } }, g.ps.map((id) => { const p = c.pl(id); return h('span.av', { style: { width: id === g.who ? '48px' : '32px', opacity: id === g.who ? 1 : 0.6 }, svg: slimeSVG(p.c, { hat: p.hat }) }); })));
  }
  const secret = () => { const g = c.g; return !c.in ? `題目類別：${g.cat}` : g.word ? `題目：${g.word}` : `你是內鬼！類別：${g.cat}`; };

  return {
    destroy: stop,
    event(m) { if (m.k === 'live' && m.pid === c.g?.who && c.g.phase === 'draw') { live = m; paint(); } },
    update(x) {
      const g = x.g; c = x;
      const fresh = phase !== g.phase; phase = g.phase;
      label.textContent = { peek: '記住題目', draw: `第 ${g.lap} 輪，共 ${g.laps} 輪`, vote: '抓內鬼', guess: '最後機會', reveal: '公布答案' }[g.phase];
      if (g.phase === 'peek' && fresh) {
        stage.replaceChildren(h('div.center', c.in ? (g.word ? [h('p', `題目（${g.cat}）`), h('p.secret.pop', { id: 'word' }, g.word), h('p', '別讓別人看到你的手機')] : [h('span.av', { style: { width: '120px' }, svg: slimeSVG(c.me.c, { hat: c.me.hat, face: 'sly' }) }), h('p.secret.pop', { id: 'word' }, '你是內鬼！'), h('p', `你只知道類別是「${g.cat}」。裝作你知道題目。`)]) : [h('h2', '大家正在看題目'), h('p', c.tv ? '有一個人不知道題目' : '你先觀戰')]));
        sound.go();
      }
      if (g.phase === 'draw') {
        if (fresh) stage.replaceChildren(top, board, foot);
        const t = g.lines.length + g.who + g.lap;
        if (t !== turn) { turn = t; live = null; mine = []; drawing = false; if (g.who === c.you) { sound.go(); buzz(120); } else sound.tap(); buttons(); }
        const p = c.pl(g.who);
        top.replaceChildren(h('h2', { style: { color: g.who === c.you ? '#d0213a' : '' } }, g.who === c.you ? '換你畫一筆！' : `${p.name} 正在畫`), h('p.small', { style: { fontWeight: 900 } }, secret(), g.upcoming === c.you ? '，下一個就是你' : ''));
        paint();
      }
      if (g.phase === 'vote') {
        if (fresh) { sound.alarm(); mine = []; live = null; }
        board.style.maxHeight = board.style.maxWidth = 'calc(36*var(--vh))'; paint();
        stage.replaceChildren(h('div.scroll.stackv', { style: { paddingTop: 0 } }, h('h2.mid', '誰是內鬼？'), board, h('p.mid.small', c.in ? `先討論再投，投完可以改。${g.voted.length} / ${g.ps.length} 人投了` : `${g.voted.length} / ${g.ps.length} 人投了`),
          h('div.votes', g.ps.map((id) => { const p = c.pl(id); return h('button.vote' + (g.myVote === id ? '.on' : ''), { 'data-pid': id, disabled: id === c.you || !c.in, onclick: () => { sound.tap(); c.act({ k: 'vote', pid: id }); } }, slime(p), h('div', p.name)); }))));
      }
      if (g.phase === 'guess' && fresh) {
        const p = c.pl(g.fake); sound.alarm();
        stage.replaceChildren(h('div.center', slime(p, { face: 'panic' }), h('h2', g.opts ? '你被抓到了！' : `${p.name} 就是內鬼！`), h('p', g.opts ? '猜中題目就算你贏' : '他正在猜題目，猜中就算他贏'), g.opts && h('div.opts', { style: { gridTemplateColumns: '1fr 1fr' } }, g.opts.map((w) => h('button.btn.alt', { 'data-w': w, onclick: () => c.act({ k: 'guess', w }) }, w)))));
      }
      if (g.phase === 'reveal' && fresh) {
        const p = c.pl(g.fake); board.style.maxHeight = board.style.maxWidth = 'calc(34*var(--vh))'; paint(); sound.go();
        const t = { escape: `沒抓到！內鬼是 ${p.name}`, guessed: `${p.name} 猜中了，內鬼贏了！`, caught: `抓到了！內鬼是 ${p.name}` }[g.outcome];
        stage.replaceChildren(h('div.scroll.stackv', { style: { paddingTop: 0 } }, h('h2.mid', t), board, h('p.mid', '題目是 ', h('b', { style: { fontSize: '26px' } }, g.word), g.guess && g.outcome === 'caught' ? `，內鬼猜「${g.guess}」` : ''),
          h('div.votes', g.ps.map((id) => { const q = c.pl(id), v = Object.entries(g.votes || {}).filter(([, t]) => t === id).map(([a]) => c.pl(a).name); return h('div.vote' + (id === g.fake ? '.on' : ''), slime(q, { face: id === g.fake ? 'sly' : 'happy' }), h('div', q.name), h('div.small', v.length ? `${v.length} 票` : '')); }))));
      }
    },
  };
}
