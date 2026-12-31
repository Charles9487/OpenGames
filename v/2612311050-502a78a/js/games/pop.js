import { h, slimeSVG, sound, buzz, loop, slime } from '../ui.js';
import { actor } from '../body.js';
import { bar, timerBar, scoreboard } from './common.js';
import { CHEERS } from '../meta.js';

export default function pop(root, c0) {
  let c = c0, key = '', lastCheer = 0;
  const label = h('span'), tb = timerBar(), hud = h('div.hud', label, tb);
  const who = h('h2.mid'), sub = h('p.mid', { style: { minHeight: '26px' } });
  const body = h('span.av', { style: { transition: 'transform .18s cubic-bezier(.3,1.9,.5,1)', transformOrigin: '50% 100%' } });
  const pit = h('div', { style: { flex: 1, minHeight: 0, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', overflow: 'visible', position: 'relative' } }, body), man = actor(150, 150, 'ppman'); let pumpAt = -1e9; pit.append(man.el);
  const line = h('div.row', { style: { justifyContent: 'center', gap: '2px', flexWrap: 'wrap' } });
  const foot = h('div.stackv', { style: { paddingTop: '14px', minHeight: '136px' } });
  const main = h('div.full', { style: { gap: '6px' } }, who, sub, pit, line, foot);
  root.append(hud, main);
  const stop = loop(() => { const g = c.g; if (!g) return; bar(tb, (g.until - c.now()) / (g.phase === 'turn' ? 9000 : 4200)); const P = c.pl(g.who); if (g.phase === 'turn' && P) { const t = performance.now(), k = g.pumps / g.max; man.play(P, { x: 44, y: 144, s: 104, t, act: 'pump', dir: 'r', p: (t - pumpAt) / 300, at: [104, -8], face: k > 0.5 ? 'panic' : k > 0.25 ? 'worry' : 'happy' }); } });

  // 用畫面剩下的空間決定能吹多大
  const size = (g) => 0.4 + 0.6 * Math.min(1, g.pumps / g.max) ** 0.8;
  let sized = 1, face = '';
  const draw = (g) => { body.style.width = Math.max(120, Math.min(pit.clientWidth, pit.clientHeight * 0.88)) + 'px'; sized = size(g); const k = g.pumps / g.max, f = k > 0.5 ? 'panic' : k > 0.25 ? 'worry' : 'happy'; if (f !== face) { face = f; body.innerHTML = slimeSVG(5, { face: f }); } body.style.transform = `scale(${sized})`; };

  return {
    destroy: stop,
    event(m) {
      if (m.k === 'pump') { pumpAt = performance.now(); sound.pump(m.n); buzz(25); body.animate([{ transform: `scale(${sized * 1.16},${sized * 0.86})` }, { transform: `scale(${sized})` }], { duration: 240, easing: 'ease-out' }); }
      if (m.k === 'boom') { sound.boom(); buzz([200, 60, 300]); root.classList.remove('shake'); void root.offsetWidth; root.classList.add('shake'); }
      if (m.k === 'bank' && m.pts) sound.ok();
    },
    update(x) {
      c = x; const g = c.g, mine = g.who === c.you && g.phase === 'turn';
      label.textContent = `第 ${g.round}/${g.total} 隻`;
      if (g.phase === 'boom') {
        if (key !== 'boom' + g.round) { key = 'boom' + g.round; const p = c.pl(g.victim); main.replaceChildren(h('div.center', h('div.verdict.pop', '爆了！'), slime(p, { face: 'dead' }), h('h2', `${p.name} 打爆了，扣 40 分`), h('p', `這隻打到第 ${g.pumps} 下就爆了`), g.lost > 40 ? h('p', `這次拿到的 ${g.lost - 40} 分也沒了`) : null, scoreboard(c, g.score, {}, 5))); }
        return;
      }
      if (key.startsWith('boom') || !key) { main.replaceChildren(who, sub, pit, line, foot); face = ''; }
      draw(g);
      const p = c.pl(g.who);
      who.textContent = mine ? '輪到你了！' : `${p.name} 正在打氣`;
      sub.textContent = mine ? (g.mine ? `目前 ${g.pot} 分，再打一下多 ${g.next} 分` : `至少打一下，第一下 ${g.next} 分`) : g.pot ? `這次已經拿到 ${g.pot} 分` : ' ';
      const k = [g.round, g.who, mine, g.mine > 0, g.ps.length].join();
      if (k !== key) {
        if (mine && !key.includes(c.you + ',true')) { sound.go(); buzz(120); }
        key = k;
        const i = g.ps.indexOf(g.who), n = g.ps.length;
        line.replaceChildren(...Array.from({ length: Math.min(n, 7) }, (_, j) => { const q = c.pl(g.ps[(i + j) % n]); return h('span.av', { style: { width: j ? '34px' : '50px', opacity: q.on ? 1 - j * 0.1 : 0.25 }, svg: slimeSVG(q.c, { hat: q.hat }) }); }));
        foot.replaceChildren(...(mine
          ? [h('button.btn.key', { id: 'pump', style: { minHeight: '78px', fontSize: '26px' }, onpointerdown: (e) => { e.preventDefault(); c.act({ k: 'pump' }); } }, '打氣！'), h('button.btn.alt', { id: 'pass', disabled: !g.mine, onclick: () => c.act({ k: 'pass' }) }, '傳給下一位')]
          : c.tv ? [] : [h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px' } }, CHEERS.map((t, e) => h('button.btn.sm.alt', { style: { width: '100%' }, onclick: () => { const n = Date.now(); if (n - lastCheer < 500) return; lastCheer = n; c.act({ k: 'cheer', e }); } }, t)))]));
      }
    },
  };
}
