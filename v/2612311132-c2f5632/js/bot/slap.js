// 電腦成員：心臟病
import { should, TRICK, SPEED } from '../engine/games/slap.js';
import { rnd, any } from './util.js';

export function slap(x) {
  const { id, g, m, now, act, wait } = x, { k } = SPEED[g.opt?.sp ?? 1];
  if (g.phase === 'rule') { if (g.who === id && wait('rule' + g.round, 2500, 4500)) act({ k: 'rule', r: any(g.offer) }); return; }
  if (g.phase === 'act') { const n = g.card.n, t = now - g.act.at; if (g.act.m === 'do' && t > 0 && wait('do' + n, 1900, 6200 - m.lv * 2500)) act({ k: 'done', n, ms: t }); if (g.act.m === 'still' && m.w['s' + n] === undefined) m.w['s' + n] = Math.random() < 0.07 ? now + rnd(1200, 3800) : Infinity; if (g.act.m === 'still' && now > m.w['s' + n]) act({ k: 'done', n, ms: t }); return; }
  const sec = g.sec?.[id] || [], foes = g.ps.filter((p) => p !== id && x.R.on(p)), low = [...foes].sort((a, b) => g.hand[a] - g.hand[b])[0]; // 道具卡多半留給快贏的人
  if (g.phase === 'res') { const i = sec.findIndex((k) => TRICK[k].at === 'take'), n = g.sr.take[id]; if (i >= 0 && n > 2 && !g.sr.saves.some((q) => q.by === id) && wait('sv' + g.round + '-' + g.n, 900, 2600)) act({ k: 'save', i, to: low }); return; }
  if (g.phase !== 'play') return; if (!g.arm[id] && !g.sudden && now - g.t0 > 6000 && wait('arm' + g.round + '-' + sec.length, 4000, 26000)) { const i = sec.findIndex((k) => TRICK[k].at === 'flip'); if (i >= 0) act({ k: 'arm', i, to: Math.random() < 0.6 ? low : any(foes) }); }  const c = g.card; if (g.turn === id && !g.hot && (!c || now > c.at + 620 * k) && wait('flip' + g.n, 350 * k, 1100 * k)) { act({ k: 'flip' }); return; }
  if (!c || c.v < 0 || now < c.at) return; if (m.card !== c.n) { m.card = c.n; const q = [1.25, 1, 0.85][g.opt?.sp ?? 1], hot = should(g.rules, c, g.p1, g.p2); m.rt = hot ? (Math.random() < 0.93 ? q * rnd(430, 1000 - m.lv * 330) : Infinity) : Math.random() < 0.018 ? rnd(420, 700) : Infinity; }
  if (now - c.at >= m.rt) { m.rt = Infinity; act({ k: 'slap', n: c.n, ms: now - c.at, side: c.s === 1 || c.s === 2 ? 0 : 1 }); }
}
