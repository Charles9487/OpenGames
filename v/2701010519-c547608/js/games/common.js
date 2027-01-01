import { h, slimeSVG } from '../ui.js';

/** 倒數條：fn 回傳 0–1 */
export function bar(el, k) { el.firstChild.style.transform = `scaleX(${Math.max(0, Math.min(1, k))})`; }
export const timerBar = () => h('div.timer', h('i'));
export const secs = (ms) => Math.max(0, Math.ceil(ms / 1000));

export function scoreboard(c, score, delta = {}, limit = 6) {
  const rows = c.g.ps.filter((id) => c.s.players.some((p) => p.id === id)).map((id) => ({ id, s: score[id] || 0 })).sort((a, b) => b.s - a.s);
  let rank = 0; rows.forEach((r, i) => { if (!i || r.s !== rows[i - 1].s) rank = i + 1; r.rank = rank; });
  const top = rows.slice(0, c.tv ? 20 : limit), me = rows.find((r) => r.id === c.you);
  if (me && !top.includes(me)) top.splice(-1, 1, me);
  return h('div.ranks', top.map((r) => { const p = c.pl(r.id), d = delta[r.id]; return h('div.rank' + (r.id === c.you ? '.me' : ''), h('span.n.num', r.rank), h('span.av', { svg: slimeSVG(p.c, { hat: p.hat, face: d > 0 ? 'joy' : d === 0 ? 'dead' : 'happy' }) }), h('span.nm', p.name), d != null && h('span.up.num', d > 0 ? '+' + d : d === 0 ? '✕' : d), h('span.num', r.s)); }));
}

/** 直播畫面用：大家站一排，看得出誰做完了。f(id) 回傳 [做完沒, 標籤, 表情] */
export const crowd = (c, ids, f) => h('div.lv-acts', ids.filter((id) => c.s.players.some((p) => p.id === id)).map((id) => { const p = c.pl(id), [on, tag, face] = f(id); return h('div' + (on ? '.on' : ''), { 'data-p': id }, h('span.av', { svg: slimeSVG(p.c, { hat: p.hat, face: face || (on ? 'joy' : 'panic') }) }), h('b', p.name), h('small', tag)); }));
