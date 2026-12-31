// 夜市廚房的電腦玩家：看畫面資料決定下一步要點哪一格。電腦成員、測試、調難度和錄影都用它。
import { NIGHTS, DISH, ING, KIND, CRATE, W, posAt, route, sides, ready, fits, dish, last } from '../engine/games/night.js';

export function think(g, me, now) {
  if (g.phase !== 'cook') return null;
  const N = NIGHTS[g.night], map = N.map, p = g['p_' + me]; if (!p) return null;
  if (p.busy || (p.to != null && now < p.t0 + 2500 && posAt(p, now).join() !== p.pts.slice(-2).join())) return null;
  const pos = posAt(p, now), H = p.hold, menu = N.menu, ct = (c) => g['c' + c], all = [...map].map((_, i) => i);
  const taken = new Set(g.crew.filter((x) => x !== me).map((x) => g['p_' + x]?.to).filter((x) => x != null));
  const len = (c) => route(map, g.door, pos, c)?.len ?? null;
  const best = (cs) => cs.map((c) => [c, len(c)]).filter(([c, l]) => l != null && !taken.has(c)).sort((a, b) => a[1] - b[1])[0]?.[0] ?? null;
  const counter = (c) => '=><v^'.includes(map[c]), cooker = (c) => KIND[map[c]];
  const ends = (c) => sides(map, c); // 兩邊都碰得到的檯面才適合傳東西
  const mine = (i) => route(map, g.door, pos, i) != null;
  const shared = all.filter((c) => counter(c) && ends(c).some((s) => mine(s)) && ends(c).some((s) => !mine(s)));
  const empty = all.filter((c) => counter(c) && !ct(c));
  const put = () => best(empty.filter((c) => shared.includes(c))) ?? best(empty);
  const want = [...g.ord].sort((a, b) => a.end - b.end), wants = (list) => want.some((o) => list.every((i) => DISH[o.r].c.includes(i)));
  const stationFor = (x) => (ING[x.i].cut && x.s === 0 ? all.filter((c) => map[c] === 'b') : all.filter((c) => cooker(c) === ING[x.i].cook));
  const plates = all.filter((c) => ct(c)?.p);
  const fire = all.filter((c) => ct(c)?.fire); if (fire.length && !H) { const c = best(fire); if (c != null) return c; }
  if (H?.p) {
    const r = dish(menu, H.c); if (r && want.some((o) => o.r === r)) return best(all.filter((c) => map[c] === '$')) ?? put();
    const need = new Set(want.filter((o) => H.c.every((i) => DISH[o.r].c.includes(i))).flatMap((o) => DISH[o.r].c).filter((i) => !H.c.includes(i)));
    const src = all.filter((c) => { const x = ct(c); return x?.i && need.has(x.i) && (cooker(c) ? now >= x.d && now < x.b : ready(x)) || (CRATE[map[c]] && need.has(CRATE[map[c]]) && last(CRATE[map[c]]) === 0); });
    return best(src) ?? (H.c.length ? put() : best(all.filter((c) => map[c] === 'd')) ?? put());
  }
  if (H?.i) {
    if (!ready(H)) return best(stationFor(H).filter((c) => !ct(c))) ?? (stationFor(H).some((c) => mine(ends(c)[0])) ? null : put());
    const pl = best(plates.filter((c) => fits(menu, [...ct(c).c, H.i]) && wants([...ct(c).c, H.i])));
    return pl ?? (g.clean ? best([map.indexOf('d')]) : null) ?? put();
  }
  // 空手
  const cs = all.filter((c) => cooker(c) && ct(c)?.b), c1 = best(cs.filter((c) => now >= ct(c).b)); if (c1 != null) return c1;
  const serve = best(plates.filter((c) => { const r = dish(menu, ct(c).c); return r && want.some((o) => o.r === r); })); if (serve != null && best(all.filter((c) => map[c] === '$')) != null) return serve;
  const done = best(cs.filter((c) => now >= ct(c).d - 600)); if (done != null) return done;
  if (g.dirty && (g.clean < 2 || g.dirty > 2)) { const k = best([map.indexOf('k')]); if (k != null) return k; }
  const go = best(all.filter((c) => { const x = ct(c); if (!x?.i || cooker(c) || (map[c] === 'b' && x.by)) return false; if (ready(x)) return plates.some((q) => mine(ends(q)[0]) && wants([...ct(q).c, x.i])) || (g.clean && mine(ends(map.indexOf('d'))[0]) && wants([x.i])); return map[c] === 'b' || stationFor(x).some((s) => !ct(s) && len(s) != null); })); if (go != null) return go;
  const pl = best(plates.filter((c) => { const k = ct(c).c; return want.some((o) => k.every((i) => DISH[o.r].c.includes(i)) && DISH[o.r].c.some((i) => !k.includes(i) && all.some((q) => { const x = ct(q); return x?.i === i && mine(ends(q)[0]) && (cooker(q) ? now >= x.d - 1500 : ready(x)); }))); })); if (pl != null) return pl;
  // 還缺什麼就去拿
  const have = {}; const add = (i) => { have[i] = (have[i] || 0) + 1; };
  for (const c of all) { const x = ct(c); if (x?.i) add(x.i); if (x?.p) x.c.forEach(add); } for (const q of g.crew) { const h = g['p_' + q]?.hold; if (h?.i) add(h.i); if (h?.p) h.c.forEach(add); const to = g['p_' + q]?.to; if (q !== me && to != null && CRATE[map[to]] && !h) add(CRATE[map[to]]); }
  for (const o of want) for (const i of DISH[o.r].c) { if (have[i]) { have[i]--; continue; } if (last(i) === 0) continue; const c = best(all.filter((k) => CRATE[map[k]] === i)); if (c != null) return c; }
  if (g.dirty) { const k = best([map.indexOf('k')]); if (k != null) return k; }
  return null;
}
