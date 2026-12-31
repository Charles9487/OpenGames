import { h, sound, buzz, loop } from '../ui.js';
import { actor } from '../body.js';
import { bar, timerBar, secs } from './common.js';

let motion = 'none'; // none：還沒試；ok：有收到感應資料；no：不能用，改成左右輪流點
let level = 0, grav = null, lastAt = 0;
const onMotion = (e) => {
  const a = e.acceleration, b = e.accelerationIncludingGravity; let m = null;
  if (a && a.x != null) m = Math.hypot(a.x, a.y, a.z);
  else if (b && b.x != null) { grav = grav ? grav.map((g, i) => g * 0.9 + [b.x, b.y, b.z][i] * 0.1) : [b.x, b.y, b.z]; m = Math.hypot(b.x - grav[0], b.y - grav[1], b.z - grav[2]); }
  if (m == null) return;
  motion = 'ok'; const now = performance.now(), dt = Math.min(100, now - lastAt || 16); lastAt = now;
  level += (m - level) * Math.min(1, dt / 90);
};

const MONSTER = {
  peek: '<svg viewBox="0 0 200 120"><path d="M10 0h180c6 60-24 108-90 108S4 60 10 0z" fill="#5a3ea8"/><path d="M10 0h180l-3 26H13z" fill="#44308a"/><path d="M40 46h46a23 23 0 0 1-46 0z" fill="#fff"/><circle cx="63" cy="52" r="8" fill="#c9213b"/><path d="M120 48q17 14 34 0" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M84 82q16 8 32 0" fill="none" stroke="#1c1430" stroke-width="7" stroke-linecap="round"/></svg>',
  sleep: '<svg viewBox="0 0 200 120"><path d="M10 0h180c6 60-24 108-90 108S4 60 10 0z" fill="#5a3ea8"/><path d="M10 0h180l-3 26H13z" fill="#44308a"/><path d="M46 48q17 14 34 0M120 48q17 14 34 0" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><ellipse cx="100" cy="82" rx="10" ry="7" fill="#1c1430"/></svg>',
  awake: '<svg viewBox="0 0 200 120"><path d="M10 0h180c6 60-24 108-90 108S4 60 10 0z" fill="#5a3ea8"/><path d="M10 0h180l-3 26H13z" fill="#44308a"/><circle cx="63" cy="44" r="25" fill="#fff"/><circle cx="137" cy="44" r="25" fill="#fff"/><circle cx="63" cy="50" r="10" fill="#c9213b"/><circle cx="137" cy="50" r="10" fill="#c9213b"/><path d="M62 82h76l-9 14-10-10-9 12-10-12-10 12-9-12-10 10z" fill="#fff"/></svg>',
};

export default function red(root, c0) {
  let c = c0, awake = null, acc = 0, sentAt = 0, caughtN = -1, foot = 0, stun = 0, wakeAt = 0, base = 0;
  const tap = motion !== 'ok';
  const label = h('span', '終點'), tb = timerBar(), clock = h('span.num', { style: { width: '40px', textAlign: 'right' } });
  const mon = h('div.monster'), msg = h('div.big', { style: { position: 'absolute', left: 0, right: 0, top: 'min(calc(40*var(--vw)),190px)' } }), lanes = h('div.lanes');
  const sky = h('div.sky', mon, msg, lanes);
  const step = (i) => { if (awake) return hit(); if (i === foot) return; foot = i; if (c.now() > c.g.t0) { acc += 1.15; sound.tick(); } };
  const btns = tap && c0.in && !c0.tv ? h('div.steps', ['左腳', '右腳'].map((t, i) => h('button.btn.alt', { id: 'foot' + i, onpointerdown: (e) => { e.preventDefault(); step(i + 1); } }, t))) : null;
  root.append(h('div.hud', label, tb, clock), sky, btns || '');

  function hit() {
    const n = c.g.segs.at(-1).n;
    if (!awake || c.now() < c.g.t0 || caughtN === n || !c.in || c.g.done.includes(c.you)) return;
    if (c.now() - wakeAt < 550) return; // 睜眼後的緩衝
    caughtN = n; stun = performance.now() + 900; acc = 0; c.act({ k: 'caught', n });
    sound.bad(); buzz([200, 80, 200]); msg.textContent = '被抓到了！'; root.classList.remove('shake'); void root.offsetWidth; root.classList.add('shake');
  }

  let prev = performance.now(), over = 0, peeking = false;
  const stop = loop(() => {
    const g = c.g; if (!g) return; const now = c.now(), t = performance.now(), dt = Math.min(100, t - prev); prev = t;
    bar(tb, (g.end - now) / (g.end - g.t0)); clock.textContent = secs(g.end - now);
    const seg = [...g.segs].reverse().find((s) => s.at <= now) || g.segs[0];
    if (seg.awake !== awake) {
      awake = seg.awake; wakeAt = seg.at; sky.classList.toggle('awake', awake && now >= g.t0); mon.innerHTML = MONSTER[awake ? 'awake' : 'sleep']; over = 0;
      if (now >= g.t0) { awake ? (sound.alarm(), buzz([60, 40, 60])) : sound.go(); }
    }
    const peek = !awake && seg.fake && now > seg.fake && now < seg.fake + 750;
    if (peek !== peeking) { peeking = peek; if (!awake) mon.innerHTML = MONSTER[peek ? 'peek' : 'sleep']; if (peek) sound.tone(200, 0.3, 'sawtooth', 0.1, 0, 320); }
    for (const L of lanes.children) { const id = L.dataset.p, P = id && c.pl(id); if (!P || !L.man) continue; const done = g.done.includes(id), hurt = t < (L.hurt || 0); L.man.play(P, { t: t + P.c * 80, act: done ? 'joy' : hurt ? 'stuck' : t < (L.run || 0) ? 'walk' : 'idle', dir: done || hurt ? 'd' : 'r', face: done ? 'joy' : hurt ? 'panic' : awake && now >= g.t0 ? 'worry' : 'happy' }); }
    const fin = g.done.includes(c.you);
    if (t > stun) msg.textContent = now < g.t0 ? `準備！${secs(g.t0 - now)}` : fin ? `你第 ${g.done.indexOf(c.you) + 1} 個抵達！` : awake ? '不要動！' : tap ? '左右輪流點！' : '搖！快搖！';
    if (!c.in || fin || now < g.t0) return;
    if (!tap) {
      if (!awake && level > 2.2) acc += (Math.min(level, 22) / 22) * 8.5 * (dt / 1000);
      if (awake && now - wakeAt > 550) { over = level > 1.7 ? over + dt : Math.max(0, over - dt * 2); if (over > 110) hit(); }
    }
    if (acc > 0 && t - sentAt > 400) { sentAt = t; c.act({ k: 'run', d: Math.min(8, Math.round(acc * 100) / 100) }); acc = 0; }
  });

  return {
    destroy: stop,
    event(m) { if (m.k === 'goal') sound.win(); if (m.k === 'caught') { const q = lanes.querySelector(`[data-p="${m.pid}"]`); if (q) q.hurt = performance.now() + 900; } if (m.k === 'caught' && m.pid !== c.you) { const el = lanes.querySelector(`[data-p="${m.pid}"]`); el?.classList.remove('shake'); void el?.offsetWidth; el?.classList.add('shake'); } },
    update(x) {
      c = x; const g = c.g;
      const ids = [...g.ps].filter((id) => c.s.players.some((p) => p.id === id));
      const list = c.tv || ids.length <= 8 ? ids : [...new Set([c.you, ...ids.sort((a, b) => g.pos[b] - g.pos[a])])].filter((i) => ids.includes(i)).slice(0, 8);
      const lh = Math.max(20, Math.min(62, Math.floor((sky.clientHeight - Math.min(innerWidth * 0.4, 190) - 60) / Math.max(1, list.length)))); lanes.style.setProperty('--lh', lh + 'px');
      if (lanes.children.length !== list.length) lanes.replaceChildren(...list.map(() => { const man = actor(40, 40, 'rlman'), L = h('div.lane', man.el, h('span.nm')); L.man = man; return L; }));
      list.forEach((id, i) => { const L = lanes.children[i], p = c.pl(id), z = Math.round(lh * 1.12), at = g.pos[id] || 0; if (L.z !== z) { L.z = z; L.man.size(z, z); } if (L.dataset.p !== id) { L.dataset.p = id; L.at = at; L.style.background = id === c.you ? 'rgba(255,255,255,.2)' : ''; } if (at > L.at) L.run = performance.now() + 650; L.at = at; L.firstChild.style.left = `calc(${g.pos[id] || 0}% - ${(g.pos[id] || 0) * 0.62}px)`; L.lastChild.textContent = g.done.includes(id) ? '抵達' : p.name; });
    },
  };
}
red.prepareLabel = '開啟動作感應，準備好了';
red.prepare = async () => {
  try {
    const D = window.DeviceMotionEvent; if (!D) throw 0;
    if (D.requestPermission && (await D.requestPermission()) !== 'granted') throw 0;
    removeEventListener('devicemotion', onMotion); addEventListener('devicemotion', onMotion);
    await new Promise((r) => setTimeout(r, 700));
    if (motion !== 'ok') throw 0; return '';
  } catch { motion = 'no'; return '這支手機沒有動作感應，等等改用左右輪流點'; }
};
