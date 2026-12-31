// 夜市廚房的電腦玩家：看畫面資料決定下一步要點哪一格。電腦成員、測試、調難度和錄影都用它。
import { NIGHTS, DISH, ING, KIND, CRATE, W, posAt, route, sides, ready, fits, dish, last, mapOf, hides, join, MIS, SAB } from '../engine/games/night.js';
import { rnd, any } from './util.js';

export function think(g, me, now) {
  if (g.phase !== 'cook' || (g.over && !g.ot)) return null; const real = now; if (g.off != null) now = g.off; // 停電時鍋子的時間不走
  const N = NIGHTS[g.night], map = mapOf(g.night, g.flip), p = g['p_' + me]; if (!p) return null;
  if (p.busy || (p.to != null && real < p.t0 + 2500 && posAt(p, real).join() !== p.pts.slice(-2).join())) return null;
  const pos = posAt(p, real), H = p.hold, menu = N.menu, ct = (c) => g['c' + c], all = [...map].map((_, i) => i);
  // 突發事件：警察快到就躲，停電就派一個人去站發電機
  const hs = hides(g.night, g.flip); if (g.ev?.k === 'cop' && !g.ev.on && g.ev.at - real < 3600) { const h = hs.map((c) => [c, route(map, g.door, pos, c)?.len]).filter(([, l]) => l != null).sort((a, b) => a[1] - b[1])[0]; return h?.[1] ? h[0] : null; }
  if (g.ev?.k === 'dark' && g.ev.on && g.crew.length > 1) { const way = g.crew.map((q) => [q, g['p_' + q] && route(map, g.door, posAt(g['p_' + q], real), hs[0])?.len]).filter(([, l]) => l != null).sort((a, b) => a[1] - b[1])[0]; if (way?.[0] === me) return way[1] ? hs[0] : null; }
  const taken = new Set(g.crew.filter((x) => x !== me).map((x) => g['p_' + x]?.to).filter((x) => x != null));
  const len = (c) => route(map, g.door, pos, c)?.len ?? null;
  const best = (cs) => cs.map((c) => [c, len(c)]).filter(([c, l]) => l != null && !taken.has(c)).sort((a, b) => a[1] - b[1])[0]?.[0] ?? null;
  const counter = (c) => '=><v^'.includes(map[c]), cooker = (c) => KIND[map[c]];
  const ends = (c) => sides(map, c); // 兩邊都碰得到的檯面才適合傳東西
  const mine = (i) => route(map, g.door, pos, i) != null;
  const shared = all.filter((c) => counter(c) && ends(c).some((s) => mine(s)) && ends(c).some((s) => !mine(s)));
  const empty = all.filter((c) => counter(c) && !ct(c));
  const put = () => best(empty.filter((c) => shared.includes(c))) ?? best(empty);
  const want = [...g.ord].sort((a, b) => a.end - b.end), wants = (list) => new Set(list).size === list.length && want.some((o) => list.every((i) => DISH[o.r].c.includes(i)));
  const stationFor = (x) => (ING[x.i].cut && x.s === 0 ? all.filter((c) => map[c] === 'b') : all.filter((c) => cooker(c) === ING[x.i].cook));
  const plates = all.filter((c) => ct(c)?.p);
  const hot = (j) => all.some((c) => { const x = ct(c); return x?.i === j && (cooker(c) ? now >= x.d - 2500 && now < x.b : ready(x)); });
  // 盤子不夠時，做太多的那幾盤要倒掉，不然全部人都在等盤子
  const extra = (list) => !g.clean && !g.dirty && plates.filter((c) => ct(c).c.join() === list.join()).length >= want.filter((o) => list.every((i) => DISH[o.r].c.includes(i))).length;
  /** 跟做好的 i 合得起來的：檯面上的盤子、做好的食材、快好的鍋子。沒有乾淨盤子時只能找已經裝盤的 */
  const mates = (i) => all.filter((c) => { const x = ct(c); if (x?.p) return fits(menu, [...x.c, i]) && wants([...x.c, i]); return !!g.clean && !!x?.i && x.i !== i && (cooker(c) ? now >= x.d - 1500 && now < x.b : ready(x)) && fits(menu, [x.i, i]) && wants([x.i, i]); });
  const fire = all.filter((c) => ct(c)?.fire); if (fire.length && !H) { const c = best(fire); if (c != null) return c; }
  if (H?.p) {
    if (g.star && !g.star.ok && g.star.pid !== me && dish(menu, H.c) && want.length) { const c = put(); if (c != null) return c; } // 網紅只拍一個人，做好的放檯面給他
    const r = dish(menu, H.c); if (r && want.some((o) => o.r === r)) return best(all.filter((c) => map[c] === '$')) ?? put();
    const rest = want.filter((o) => H.c.every((i) => DISH[o.r].c.includes(i))).map((o) => DISH[o.r].c.filter((i) => !H.c.includes(i))), need = new Set(rest.flat()), grab = new Set(rest.filter((l) => l.every((i) => last(i) === 0 || hot(i))).flat()); // 奶茶隨手就有，等珍珠快好了再裝，不然會佔住盤子
    const src = all.filter((c) => { const x = ct(c); return x?.i && need.has(x.i) && (cooker(c) ? now >= x.d && now < x.b : ready(x)) || (x?.p && !cooker(c) && (join(menu, x, H) || []).length > H.c.length && wants(join(menu, x, H))) || (CRATE[map[c]] && grab.has(CRATE[map[c]]) && last(CRATE[map[c]]) === 0); });
    return best(src) ?? (H.c.length ? (extra(H.c) ? best(all.filter((c) => map[c] === 'x')) : null) ?? put() : best(all.filter((c) => map[c] === 'd')) ?? put());
  }
  if (H?.i) {
    if (!ready(H)) return best(stationFor(H).filter((c) => !ct(c))) ?? (stationFor(H).some((c) => mine(ends(c)[0])) ? null : put());
    const pl = best(mates(H.i));
    if (pl == null && last(H.i) === 0) return best(all.filter((c) => CRATE[map[c]] === H.i)) ?? put(); return pl ?? (g.clean && wants([H.i]) ? best([map.indexOf('d')]) : null) ?? put();
  }
  // 空手
  const lazy = g.mis?.v != null && g.mis.a[g.mis.v] === 'lazy' && g.crew.length > 2;
  const cs = all.filter((c) => cooker(c) && ct(c)?.b), c1 = best(cs.filter((c) => now >= ct(c).b)); if (c1 != null) return c1;
  const serve = best(plates.filter((c) => { const r = dish(menu, ct(c).c); return r && want.some((o) => o.r === r); })); if (serve != null && best(all.filter((c) => map[c] === '$')) != null) return serve;
  if (g.dirty && !g.clean && !lazy && !cs.some((c) => now >= ct(c).b - 3500)) { const k = best([map.indexOf('k')]); if (k != null) return k; } // 沒盤子可以裝，先洗
  const done = best(cs.filter((c) => now >= ct(c).d - 600)); if (done != null) return done;
  if (g.dirty && !lazy && (g.clean < 2 || g.dirty > 2)) { const k = best([map.indexOf('k')]); if (k != null) return k; }
  const go = best(all.filter((c) => { const x = ct(c); if (!x?.i || cooker(c) || (map[c] === 'b' && x.by)) return false; if (ready(x)) return mates(x.i).some((q) => q !== c && mine(ends(q)[0])) || (dish(menu, [x.i]) && g.clean && mine(ends(map.indexOf('d'))[0]) && wants([x.i])); return map[c] === 'b' || stationFor(x).some((s) => !ct(s) && len(s) != null); })); if (go != null) return go;
  const pl = best(plates.filter((c) => { const k = ct(c).c; return want.some((o) => k.every((i) => DISH[o.r].c.includes(i)) && DISH[o.r].c.some((i) => !k.includes(i) && all.some((q) => { const x = ct(q); return x?.i === i && mine(ends(q)[0]) && (cooker(q) ? now >= x.d - 1500 : ready(x)); }))); })); if (pl != null) return pl;
  const ex = best(plates.filter((c) => ct(c).c.length && extra(ct(c).c) && plates.filter((q) => ct(q).c.join() === ct(c).c.join()).length > want.filter((o) => ct(c).c.every((i) => DISH[o.r].c.includes(i))).length)); if (ex != null && best(all.filter((c) => map[c] === 'x')) != null) return ex;
  // 還缺什麼就去拿
  const have = {}; const add = (i) => { have[i] = (have[i] || 0) + 1; };
  for (const c of all) { const x = ct(c); if (x?.i) add(x.i); if (x?.p) x.c.forEach(add); } for (const q of g.crew) { const h = g['p_' + q]?.hold; if (h?.i) add(h.i); if (h?.p) h.c.forEach(add); const to = g['p_' + q]?.to; if (q !== me && to != null && CRATE[map[to]] && !h) add(CRATE[map[to]]); }
  for (const o of want) for (const i of DISH[o.r].c) { if (have[i]) { have[i]--; continue; } if (last(i) === 0) continue; const c = best(all.filter((k) => CRATE[map[k]] === i)); if (c != null) return c; }
  if (g.dirty && !lazy) { const k = best([map.indexOf('k')]); if (k != null) return k; }
  return null;
}

// 看單做菜，動作比真人慢一點
export function night(x) {
  const { id, m, now, act, wait, again } = x;
  const g = x.g, K = g.k.find((k) => k.ps.includes(id)); if (!K) return; const ats = g.phase + g.at, mates = K.ps.filter((p) => p !== id && x.R.on(p));
  if (g.phase === 'ready') { if (K.mis?.[id] && K.mis[id].v == null && wait(ats, 2000, 6500)) act({ k: 'mis', i: K.mis[id].a.findIndex((k) => (MIS[k].p > 1) === Math.random() < 0.4) & 1 }); return; }
  if (g.phase === 'bet') { if (K.s > 1 && K.bet[id] == null && wait(ats, 1500, 5000)) act({ k: 'bet', v: Math.random() < 0.6 ? 1 : 0 }); return; }
  if (g.phase === 'ghost') { if (K.mis && !K.gv[id] && mates.length && wait(ats, 2500, 8000)) act({ k: 'ghost', to: any(mates) }); return; }
  if (g.phase === 'shop') { const v = K.shop.v[id] || []; if (v.length < K.shop.n && wait(ats + v.length, 3000, 9000)) { const u = K.shop.a.filter((q) => !v.includes(q)); act({ k: 'up', u: u.find((q) => Object.values(K.shop.v).some((w) => w.includes(q)) && Math.random() < 0.7) || any(u) }); } return; }
  if (K.tk?.by === id && wait('tk' + K.tk.until, 2000, 5000)) act({ k: 'tk', x: any(Object.keys(SAB)) });
  if (x.g.phase !== 'cook' || !wait('go', 300, 900)) return; const c = think(x.R.view(id).g, id, now); m.w.go = now + (c == null ? 250 : rnd(700, 1900 - m.lv * 800)); if (c != null) act({ k: 't', c, at: Math.round(now) });
}
