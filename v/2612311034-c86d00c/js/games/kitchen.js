import { h, sound, buzz, loop, toast } from '../ui.js';
import { bar, timerBar, secs } from './common.js';

export default function kitchen(root, c0) {
  let c = c0, tools = '', ordN = -1, warned = -1;
  const clock = h('span.num', { style: { width: '44px', textAlign: 'right' } }), hp = h('div.hp', h('i')), dishes = h('span.num');
  const say = h('p.say'), tb = timerBar(), order = h('div.order', { id: 'order' }, h('span.small.dim', '你的指令，大聲喊出來'), say, tb);
  const grid = h('div.tools');
  // 突發事件蓋在最上面，整片都能點
  const rushText = h('div.cue'), rushBar = timerBar(), rushLeft = h('div.verdict.num'); let taps = 0, sentAt = 0;
  const panic = h('div.rush', { id: 'rush', onpointerdown: (e) => { e.preventDefault(); if (!c.in) return; taps++; sound.tap(); buzz(12); flushTaps(); } }, h('b', '突發狀況！'), rushText, rushLeft, h('b', '大家一起狂點螢幕！'), rushBar);
  const flushTaps = (force) => { const n = Date.now(); if (taps && (force || n - sentAt > 220)) { sentAt = n; c.act({ k: 'mash', n: Math.min(10, taps) }); taps = 0; } };
  root.append(h('div.hud', h('span', '鍋子'), hp, dishes, clock), h('div.full', { style: { gap: '10px', marginTop: '6px' } }, order, h('p.small.mid', { style: { fontWeight: 900 } }, '你負責的廚具'), grid));

  const stop = loop(() => {
    const g = c.g; if (!g) return; const now = c.now();
    if (g.rush) { bar(rushBar, (g.rush.until - now) / g.rush.dur); flushTaps(); return; }
    clock.textContent = g.phase === 'ready' ? secs(g.t0 - now) : secs(g.end - now);
    if (g.ord) { const k = (g.ord.until - now) / g.ord.dur; bar(tb, k); order.classList.toggle('late', k < 0.28); if (k < 0.28 && warned !== g.ord.n) { warned = g.ord.n; sound.alarm(); buzz(80); } } else { bar(tb, 0); order.classList.remove('late'); }
  });

  const set = (id, v) => { sound.tap(); buzz(15); c.act({ k: 'set', id, v }); };
  function control(t, wide) {
    const box = h('div.tool' + (wide ? '.w' : ''), { 'data-id': t.id });
    if (t.type === 'b') box.append(h('button.press', { onpointerdown: (e) => { e.preventDefault(); set(t.id, 1); } }, t.name));
    else {
      const n = t.type === 't' ? ['關', '開'] : t.type === 's' ? [0, 1, 2, 3, 4] : t.opts;
      const seg = h('div.seg', n.map((x, i) => h('button', { 'data-v': i, onpointerdown: (e) => { e.preventDefault(); [...seg.children].forEach((b, j) => b.classList.toggle('on', j === i)); set(t.id, i); } }, x)));
      box.append(h('span.nm', t.name), seg);
    }
    return box;
  }

  return {
    destroy: stop,
    event(m) {
      if (m.k === 'dish') { if (m.from === c.you || m.by === c.you) { sound.ok(); if (m.from === c.you) buzz(40); } }
      if (m.k === 'rush') { if (m.ok) { sound.win(); toast('危機解除！鍋子補血'); } else { sound.bad(); buzz([200, 80, 200]); toast('來不及了！鍋子扣血'); } }
      if (m.k === 'miss') { if (m.from === c.you) { sound.bad(); buzz([90, 40, 90]); } hp.classList.remove('shake'); void hp.offsetWidth; hp.classList.add('shake'); }
    },
    update(x) {
      c = x; const g = c.g;
      hp.firstChild.style.width = g.hp + '%'; hp.classList.toggle('low', g.hp < 35);
      if (g.rush) { if (!panic.isConnected) { taps = 0; root.append(panic); sound.alarm(); buzz([100, 60, 100, 60, 100]); } rushText.textContent = g.rush.text; rushLeft.textContent = g.rush.need - g.rush.got; } else panic.remove();
      dishes.textContent = `完成 ${g.ok}`;
      if (!c.in) say.textContent = '觀戰中，下一場就會加入';
      else if (g.phase === 'ready') say.textContent = '先看一下你有哪些廚具';
      else if (!g.ord) say.textContent = '等一下…';
      else if (g.ord.n !== ordN) { ordN = g.ord.n; say.textContent = g.ord.text; say.classList.remove('pop'); void say.offsetWidth; say.classList.add('pop'); }
      const sig = g.ctl.map((t) => t.id).join();
      if (sig !== tools) { tools = sig; const w = g.ctl.map((t) => t.type === 's' || t.type === 'c'); grid.replaceChildren(...order2(g.ctl, w)); }
      for (const t of g.ctl) { const seg = grid.querySelector(`[data-id="${t.id}"] .seg`); if (seg) [...seg.children].forEach((b, j) => b.classList.toggle('on', j === t.v)); }
    },
  };
  // 寬的（滑桿、三選一）排上面，窄的兩個一排
  function order2(list, w) { const wide = list.filter((_, i) => w[i]), thin = list.filter((_, i) => !w[i]); return [...wide.map((t) => control(t, true)), ...thin.map((t, i) => control(t, thin.length % 2 === 1 && i === thin.length - 1))]; }
}
