// 電腦成員：在房主的手機上跟著房間引擎一起跑，讓人少的時候也能玩。
// 每位電腦只做真人做得到的動作（room.act 和即時位置），反應時間和失誤用亂數，強度每隻不同。
import { SHOT, RING } from '../engine/arena.js';
import { think } from './night.js';
import { ready as cooked, MIS, SAB } from '../engine/games/night.js';
import { fish } from './fish.js';
import { rope } from './rope.js';
import { should, TRICK } from '../engine/games/slap.js';
import { GOODS } from '../engine/games/trip.js';
import { KARTS, TRACKS, track, grid, boxes, point } from '../engine/games/kart.js';
import { TOP, step, spawn, pilot, prog, safe, hurt, mobs } from '../kart-sim.js';
import { solid, bombAt, filled, power, rays, body as bulk, powered, FLAME, FUSE, TASTE, HELP } from '../engine/games/blast.js';
import { match } from '../engine/games/color.js';
import { fit } from './fit.js';
import { rumble } from './rumble.js';

const rnd = (a, b) => a + Math.random() * (b - a), any = (a) => a[Math.floor(Math.random() * a.length)];
const lerpTo = (v, to, k) => v + (to - v) * k;

export class Bots {
  /** spots：大家最新的即時位置；put(pid, d)：送出電腦的即時位置 */
  constructor(room, spots, put) { this.R = room; this.spots = spots; this.put = put; this.mem = {}; this.last = 0; }
  ids() { return Object.values(this.R.s.players).filter((p) => p.bot).map((p) => p.id); }
  tick(now) {
    const s = this.R.s, dt = Math.min(0.25, Math.max(0, (now - this.last) / 1000)); this.last = now;
    if (s.phase !== 'play' || !s.g) { this.mem = {}; return; }
    for (const id of this.ids()) {
      const g = s.g; if (s.phase !== 'play' || g !== s.g) return; if (!(g.ps || g.order || []).includes(id)) continue;
      const m = (this.mem[id] ??= { w: {}, lv: 0.35 + ((parseInt(id.slice(1), 10) * 37) % 60) / 100 });
      const x = { id, g, m, now, dt, act: (a) => this.R.act(id, a), put: (d) => this.put(id, d), spots: this.spots, R: this.R,
        /** 第一次問的時候開始計時，過了 a 到 b 毫秒才回傳 true */
        wait: (k, a, b = a) => { const t = (m.w[k] ??= now + rnd(a, b)); return now >= t; }, again: (k) => { delete m.w[k]; } };
      try { PLAY[s.gid]?.(x); } catch (e) { this.fail?.(e); if (!this.bad) { this.bad = 1; console.error('電腦成員', s.gid, e); } } // 一隻卡住不影響其他人
    }
  }
}

const PLAY = {
  fish, // 拉大網，寫在 bot/fish.js
  fit,
  rumble,
  rope, // 霓虹牽線隊，見 bot/rope.js

  // ---------- 道具賽車：用跟真人一樣的物理開車 ----------
  kart(x) {
    const { id, g, m, now, act, wait, again } = x;
    if (g.phase === 'pick' || g.phase === 'show') { if (g.phase === 'pick' && !g.kart[id] && wait('pick' + g.race, 1200, 5000)) act({ k: 'kart', v: any(Object.keys(KARTS)) }); return; }
    const T = track(g.track); if (m.race !== g.race) { Object.assign(m, { race: g.race, k: spawn(T, grid(T, g.slot[id] ?? 0), g.kart[id]), done: false, lane: rnd(-2, 2), seen: new Set(), w: {}, tea: 0, uses: 0, launch: Math.random() < m.lv }); }
    const k = m.k, D = TRACKS[g.track]; const fl = () => (now < k.boost ? 2 : 0) | (now < k.bub ? 4 : 0) | (now < k.spin ? 8 : 0) | (now < k.rocket ? 16 : 0) | (now < k.hot ? 32 : 0);
    const send = () => x.put([Math.round(now), +k.x.toFixed(2), +k.y.toFixed(2), +k.a.toFixed(3), +k.v.toFixed(1), fl(), +prog(k).toFixed(4), k.dr]);
    if (g.phase !== 'race') return send(); if (m.launch) { m.launch = false; k.boost = now + 1300; }
    if (g.fin[id] != null) m.done = true; const where = (p) => (p === id ? null : x.spots[p]), pr = (p) => (g.fin[p] != null ? 1e7 - g.fin[p] : p === id ? prog(k) : where(p)?.[6] ?? g.prog[p] ?? -9);
    const order = [...g.ps].sort((a, b) => pr(b) - pr(a)), rank = order.indexOf(id), ahead = order.slice(0, rank).filter((p) => g.fin[p] == null);
    // 跟真人保持差不多的距離：領先太多就放慢，落後就追
    const men = g.ps.filter((p) => !x.R.s.players[p]?.bot && g.fin[p] == null), lead = men.length ? prog(k) - Math.max(...men.map((p) => Math.min(9, pr(p)))) : 0, top = TOP[g.opt.sp || 1] * (0.9 + m.lv * 0.09 - Math.max(-0.05, Math.min(0.12, lead * 0.4)));
    if (wait('lane', 1500, 5000)) { m.lane = rnd(-D.w * 0.45, D.w * 0.45); again('lane'); }
    const i = pilot(k, T, g.track, m.lv > 0.55 ? 1 : 0.3, m.lane); if (now < m.tea) i.s = Math.max(-1, Math.min(1, i.s + Math.sin(now / 260) * 0.8)); const cfg = { ti: g.track, top, gap: 0, auto: m.done }, n = Math.max(1, Math.ceil(x.dt / 0.03)); let ev = [];
    for (let q = 0; q < n; q++) ev = ev.concat(step(k, i, x.dt / n, now, T, cfg));
    if (k.v < 1.5 && now > k.spin && now > k.stall && now - g.t0 > 3000) { if (wait('stuck', 1800)) { const [a, b, c] = T.pts[k.idx]; Object.assign(k, { x: a, y: b, a: c, va: c, v: 5 }); again('stuck'); } } else again('stuck');
    if (!m.done) {
      const bang = (by, w, goo, ms = 1100) => { const had = now < k.bub, ok = !hurt(k, now, ms); if (ok && !had && !goo) return; act({ k: 'hit', by, w, goo, ok: ok ? 1 : 0 }); };
      for (const p of g.ps) { const o = where(p); if (!o || g.fin[p] != null) continue; const dx = k.x - o[1], dy = k.y - o[2], d = Math.hypot(dx, dy) || 0.01; if (d < 1.75 && !(o[5] & 16) && now > k.rocket) { const f = (1.75 - d) * 0.4; k.x += (dx / d) * f; k.y += (dy / d) * f; } if (d < 1.9 && o[5] & 48 && !safe(k, now)) bang(p, o[5] & 16 ? 'rocket' : 'hot'); }
      boxes(g.track).forEach(([a, b], j) => { if (!(g.box[j] > now) && Math.hypot(k.x - a, k.y - b) < 1.7) act({ k: 'box', i: j, r: rank }); });
      for (const [f, off] of D.pad) { const [a, b] = point(T, f, off); if (Math.hypot(k.x - a, k.y - b) < 1.9) k.boost = Math.max(k.boost, now + 800); }
      for (const q of [...g.goo]) if (!m.seen.has('g' + q.id) && Math.hypot(k.x - q.x, k.y - q.y) < 1.35) { m.seen.add('g' + q.id); bang(q.by, 'goo', q.id); }
      for (const [a, b] of mobs(g.track, now)) if (Math.hypot(k.x - a, k.y - b) < 1.7 && !safe(k, now)) bang(null, 'mob');
      for (const s of g.shots) if (s.to === id && now >= s.t && !m.seen.has('s' + s.id)) { m.seen.add('s' + s.id); if (now - s.t < 3000) bang(s.by, 'seek'); }
      for (const f of g.fx) if (f.to.includes(id) && !m.seen.has('f' + f.id) && now >= f.t + 700) { m.seen.add('f' + f.id); if (f.k === 'sneeze') bang(f.by, 'sneeze', null, 800); else if (!safe(k, now)) m.tea = now + 3500; }
      const it = g.have[id]; if (it || m.uses) { if (wait('item', 1500, 6000) && now > k.spin) { const u = it || 'jet3', to = ahead.at(-1); if (u === 'seek' && !to) { if (wait('drop', 9000)) again('item'); } else { if (it) act({ k: 'use', x: +(k.x - Math.cos(k.a) * 2).toFixed(2), y: +(k.y - Math.sin(k.a) * 2).toFixed(2), to, a: ahead, d: to ? Math.max(0, Math.min(3, pr(to)) - prog(k)) : 0 }); if (u === 'jet' || u === 'jet3') k.boost = Math.max(k.boost, now + 1300); if (u === 'bub') k.bub = now + 9000; if (u === 'hot') k.hot = now + 6500; if (u === 'rocket') { k.rocket = now + 4000; k.dr = 0; } m.uses = u === 'jet3' ? (it ? 2 : m.uses - 1) : 0; again('item'); again('drop'); } } } else again('item');
      if (wait('p', 1300)) { again('p'); act({ k: 'p', v: +prog(k).toFixed(3) }); }
      if (ev.includes('goal')) { m.done = true; act({ k: 'fin', ms: Math.round(now - g.t0) }); }
    }
    send();
  },

  // ---------- 炸彈對戰：躲爆炸、炸箱子、搶金果凍、打大王、追被黏住的人 ----------
  blast(x) {
    const { id, g, m, now, act, wait, again } = x, P = g.P?.[id]; if (!P) return;
    if (g.phase === 'pick' || g.phase === 'swap') { if (!g.pick[id] && P.st !== 'out' && wait(g.phase, 1200, 6000)) act({ k: 'pick', p: any(Object.keys(TASTE).filter((k) => !P.taste.includes(k))) }); return; }
    const [W, H] = g.size, mate = (q) => g.team && g.team[q] === g.team[id]; m.hit ??= new Set(); m.skip ??= {};
    if (m.sp !== P.sp) { Object.assign(m, { sp: P.sp, x: P.at[0], y: P.at[1], face: 1, w: {} }); }
    const pos = (q) => { const o = x.spots[q]; return q === id ? [m.x, m.y] : o && o[0] >= g.P[q].inv - 2100 ? [o[1], o[2]] : g.P[q].at; }, put = () => x.put([Math.round(now), +m.x.toFixed(2), +m.y.toFixed(2), m.face, 0]);
    if (g.phase === 'ready' || g.phase === 'gap') return put(); if (g.phase !== 'play') return;
    if (P.st === 'out') {
      if (P.betT && !P.bet && wait('bet', 900, 3000)) { const v = g.ps.filter((q) => g.P[q].st !== 'out').sort((a, b) => g.P[b].lives - g.P[a].lives); if (v.length) act({ k: 'bet', pid: Math.random() < 0.7 ? v[0] : any(v) }); }
      if (now > (P.gt || 0) && wait('ghost', 900, 5000)) { again('ghost'); const v = g.ps.filter((q) => g.P[q].st === 'ok' && !mate(q) && q !== P.bet); if (v.length) { const [a, b] = pos(any(v)); act({ k: 'gb', c: Math.max(0, Math.min(W * H - 1, Math.round(b) * W + Math.round(a) + any([0, 1, -1, W, -W]))) }); } } return;
    }
    if (P.st === 'down') return; put(); if (P.st === 'stuck') { if (P.u.pin && wait('cut' + P.t, 700, 1600)) act({ k: 'pin' }); else if (!P.help && P.gold >= HELP && powered(g) && wait('help' + P.t, 500, 2600)) act({ k: 'help' }); return; }
    const owe = g.ps.find((q) => g.P[q].deal?.by === id); if (owe && wait('deal' + g.P[owe].t, 350, 1100)) act({ k: 'deal', pid: owe, v: Math.random() < 0.5 ? 1 : 0 });
    const can = power(P), cx = Math.round(m.x), cy = Math.round(m.y), at0 = cy * W + cx, sunk = new Set(g.spiral.slice(0, filled(g, now))), wet = new Set(g.spiral.slice(0, filled(g, now + 2600))), bs = g.bombs.map((b) => ({ ...b, at: bombAt(g, b, now) })), K = g.boss && !g.boss.dead ? g.boss : null, KB = K ? new Set(bulk(g, K)) : null;
    if (sunk.has(at0)) return act({ k: 'crush', c: at0 });
    // 危險的格子；弱的電腦偶爾會漏看一顆
    const bad = new Map(), worse = (i, t) => bad.set(i, Math.min(t, bad.get(i) ?? 1e15)), mark = (c, r, t, all) => { for (const i of rays(g, c, r, all)) worse(i, t); };
    for (const b of bs) { m.skip[b.id] ??= b.by !== id && Math.random() < (1 - m.lv) * 0.3; if (!m.skip[b.id]) mark(b.at, b.r, b.t, b.all); } for (const f of g.fl) if (now < f.t + FLAME + 80) for (const q of Object.keys(f.c)) bad.set(+q, 0); for (const q of wet) bad.set(q, now + 1500);
    if (K && m.lv > 0.2) { for (let a = -1; a <= 2; a++) for (let b = -1; b <= 2; b++) { const ax = K.x + a, ay = K.y + b; if (ax >= 0 && ay >= 0 && ax < W && ay < H) worse(ay * W + ax, now + 450); } if (now > K.sp - 1700) for (const i of KB) mark(i, 4, K.sp); }
    const free = (i) => !solid(g, i) && !sunk.has(i) && !bs.some((b) => b.at === i && i !== at0);
    const path = (goal, avoid) => { const from = { [at0]: null }, q = [at0]; for (let n = 0; n < q.length; n++) { const a = q[n]; if (goal(a)) { const r = []; for (let z = a; z !== at0; z = from[z]) r.unshift(z); return r; } const ax = a % W, ay = Math.floor(a / W); for (const [dx, dy] of DIR) { const bx = ax + dx, by = ay + dy, b = by * W + bx; if (bx < 0 || by < 0 || bx >= W || by >= H || b in from || !free(b)) continue; const t = bad.get(b); if (t !== undefined && (avoid || t < now + 500)) continue; from[b] = a; q.push(b); } } return null; };
    const near = (a) => DIR.map(([dx, dy]) => ((a % W) + dx < 0 || (a % W) + dx >= W ? -1 : a + dx + dy * W)), foes = g.ps.filter((q) => q !== id && !['out', 'down'].includes(g.P[q].st) && !mate(q));
    const fp = foes.filter((q) => g.P[q].st === 'ok' && now >= g.P[q].inv && !x.spots[q]?.[4]).map(pos), own = g.bombs.filter((b) => b.by === id && !b.gh), aim = (c, r, all) => { const s = new Set(rays(g, c, r, all)); return { king: !!KB && [...KB].some((i) => s.has(i)), foe: fp.some((f) => s.has(Math.round(f[1]) * W + Math.round(f[0]))) }; };
    if (own.length && P.taste.includes('pop') && !bad.has(at0) && wait('det', 200, 700)) { const a = aim(bombAt(g, own[0], now), own[0].r); if (a.king || a.foe) act({ k: 'det' }); again('det'); }
    let go = null; if (bad.has(at0)) go = path((a) => !bad.has(a));
    else {
      const glue = g.ps.filter((q) => q !== id && g.P[q].st === 'stuck' && !g.P[q].deal).map((q) => pos(q).map(Math.round)).map(([a, b]) => b * W + a); if (glue.length && (m.lv > 0.5 || wait('greed', 800, 2500))) go = path((a) => glue.includes(a) || near(a).some((q) => glue.includes(q) && a === at0), true);
      if (!go?.length) {
        const close = (a, d) => fp.some((f) => Math.abs(f[0] - (a % W)) + Math.abs(f[1] - Math.floor(a / W)) < d), a0 = aim(at0, can.fire);
        if (own.length < can.bomb && !(powered(g) && g.hole.includes(at0)) && (near(at0).some((q) => g.box[q] != null) || a0.king || close(at0, 2.3) || (a0.foe && m.lv > 0.6)) && wait('bomb', 250, 1500 - m.lv * 900)) {
          const keep = new Map(bad), mega = P.u.mega && g.seg === 3 && a0.foe ? 1 : 0; mark(at0, mega ? 99 : can.fire, now + FUSE, mega); const esc = path((a) => !bad.has(a)); if (esc?.length && esc.length < 7) { act({ k: 'b', c: at0, at: Math.round(now), n: Math.round(now % 1e6), ...(mega ? { mega } : {}) }); again('bomb'); go = esc; } else { bad.clear(); keep.forEach((v, q) => bad.set(q, v)); } }
        go ??= path((a) => a !== at0 && (g.item[a] || near(a).some((q) => g.box[q] != null) || close(a, 1.6) || (KB && aim(a, can.fire).king)), true); if (!go && wait('roam', 600, 1600)) { again('roam'); go = path((a) => a !== at0 && Math.random() < 0.2, true); }
      }
    }
    // 走過去：一次走一格，永遠貼著走道中線
    let left = now < P.glue ? 0 : can.speed * (0.82 + m.lv * 0.16) * x.dt; const cells = go?.length ? go : [at0]; for (const n of cells.slice(0, 2)) { const tx = n % W, ty = Math.floor(n / W); while (left > 0.0001) { const dx = tx - m.x, dy = ty - m.y; if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) break; const onX = Math.abs(dx) > 0.001 && (Math.abs(dy) < 0.001 || Math.round(m.y) !== ty ? Math.abs(m.x - Math.round(m.x)) > 0.001 || Math.abs(dy) < 0.001 : true), d = onX ? dx : dy, s = Math.min(Math.abs(d), left); if (onX) { m.x += Math.sign(d) * s; m.face = Math.sign(d); } else m.y += Math.sign(d) * s; left -= s; } }
    const i = Math.round(m.y) * W + Math.round(m.x); if (g.item[i]) act({ k: 'take', c: i }); if (g.phase !== 'play' || P.st !== 'ok') return;
    if (now >= P.inv) { if (K && now > K.t0 && now > K.h + 260 && Math.abs(m.x - K.x - 0.5) < 1.1 && Math.abs(m.y - K.y - 0.5) < 1.1) act({ k: 'hit', by: 'boss', c: i }); for (const f of g.fl) if (!m.hit.has(f.id) && now >= f.t && now < f.t + FLAME && f.c[i] !== undefined) { m.hit.add(f.id); act({ k: 'hit', f: f.id, by: f.c[i], c: i }); break; } }
    for (const q of g.ps) { if (x.R.s.phase !== 'play' || g.phase !== 'play') return; if (q === id || g.P[q].st !== 'stuck' || g.P[q].deal || now - g.P[q].t < 600) continue; const [a, b] = pos(q); if (Math.hypot(a - m.x, b - m.y) < 0.8) act({ k: 'touch', pid: q }); }
  },

  // ---------- 夜市：看單做菜，動作比真人慢一點 ----------
  night(x) {
    const { id, m, now, act, wait, again } = x;
    const g = x.g, K = g.k.find((k) => k.ps.includes(id)); if (!K) return; const ats = g.phase + g.at, mates = K.ps.filter((p) => p !== id && x.R.on(p));
    if (g.phase === 'ready') { if (K.mis?.[id] && K.mis[id].v == null && wait(ats, 2000, 6500)) act({ k: 'mis', i: K.mis[id].a.findIndex((k) => (MIS[k].p > 1) === Math.random() < 0.4) & 1 }); return; }
    if (g.phase === 'bet') { if (K.s > 1 && K.bet[id] == null && wait(ats, 1500, 5000)) act({ k: 'bet', v: Math.random() < 0.6 ? 1 : 0 }); return; }
    if (g.phase === 'ghost') { if (K.mis && !K.gv[id] && mates.length && wait(ats, 2500, 8000)) act({ k: 'ghost', to: any(mates) }); return; }
    if (g.phase === 'shop') { const v = K.shop.v[id] || []; if (v.length < K.shop.n && wait(ats + v.length, 3000, 9000)) { const u = K.shop.a.filter((q) => !v.includes(q)); act({ k: 'up', u: u.find((q) => Object.values(K.shop.v).some((w) => w.includes(q)) && Math.random() < 0.7) || any(u) }); } return; }
    if (K.tk?.by === id && wait('tk' + K.tk.until, 2000, 5000)) act({ k: 'tk', x: any(Object.keys(SAB)) });
    if (x.g.phase !== 'cook' || !wait('go', 300, 900)) return; const c = think(x.R.view(id).g, id, now); m.w.go = now + (c == null ? 250 : rnd(700, 1900 - m.lv * 800)); if (c != null) act({ k: 't', c, at: Math.round(now) });
  },

  // ---------- 環島尋寶 ----------
  trip(x) {
    const { id, g, act, wait } = x, K = g.round + g.phase;
    if (g.phase === 'intro') { if (wait(K, 900, 2200)) { act({ k: 'ok' }); } return; }
    if (g.phase === 'mini') return MINIS[g.mini.id]?.(x, g.mini, x.now - g.mini.t0);
    if (g.phase !== 'plan') return; const my = g.my[id], P = g.P[id]; if (!my || my.path) return;
    if (!my.n) {
      if (!x.m.w['b' + K] && wait('buy' + K, 1200, 3500)) { x.m.w['b' + K] = 1; const it = g.shop.find((q) => GOODS[q].p + 6 < P.coin && Math.random() < 0.5); if (it && !P.bought && P.bag.length < 3) act({ k: 'buy', it }); }
      if (!x.m.w['u' + K] && wait('use' + K, 3600, 6500)) { x.m.w['u' + K] = 1; const it = P.bag.find((q) => q !== 'charm' && Math.random() < 0.6), foe = [...g.ps].filter((p) => p !== id).sort((a, b) => g.P[b].pine - g.P[a].pine || g.P[b].coin - g.P[a].coin)[0]; if (it) act({ k: 'use', it, to: it === 'rail' ? any([0, 6, 12, 21].filter((q) => q !== P.at)) : foe }); }
      if (wait('roll' + K, 6600, 10500)) act({ k: 'roll', d: my.dice === 'pin' ? 6 : 'one' }); return;
    }
    if (wait('walk' + K + my.n, 1500, 3800)) { const k = my.ways.findIndex((p) => p.some((n) => g.stand.includes(n))); act({ k: 'walk', i: k >= 0 && P.coin >= 20 ? k : Math.floor(Math.random() * my.ways.length) }); }
  },

  // ---------- 心臟病 ----------
  slap(x) {
    const { id, g, m, now, act, wait } = x;
    if (g.phase === 'rule') { if (g.who === id && wait('rule' + g.round, 2500, 4500)) act({ k: 'rule', r: any(g.offer) }); return; }
    if (g.phase === 'act') { const n = g.card.n, t = now - g.act.at; if (g.act.m === 'do' && t > 0 && wait('do' + n, 1900, 6200 - m.lv * 2500)) act({ k: 'done', n, ms: t }); if (g.act.m === 'still' && m.w['s' + n] === undefined) m.w['s' + n] = Math.random() < 0.07 ? now + rnd(1200, 3800) : Infinity; if (g.act.m === 'still' && now > m.w['s' + n]) act({ k: 'done', n, ms: t }); return; }
    const sec = g.sec?.[id] || [], foes = g.ps.filter((p) => p !== id && x.R.on(p)), low = [...foes].sort((a, b) => g.hand[a] - g.hand[b])[0]; // 暗牌多半留給快贏的人
    if (g.phase === 'res') { const i = sec.findIndex((k) => TRICK[k].at === 'take'), n = g.sr.take[id]; if (i >= 0 && n > 2 && !g.sr.saves.some((q) => q.by === id) && wait('sv' + g.round + '-' + g.n, 900, 2600)) act({ k: 'save', i, to: low }); return; }
    if (g.phase !== 'play') return; if (!g.arm[id] && !g.sudden && now - g.t0 > 6000 && wait('arm' + g.round + '-' + sec.length, 4000, 26000)) { const i = sec.findIndex((k) => TRICK[k].at === 'flip'); if (i >= 0) act({ k: 'arm', i, to: Math.random() < 0.6 ? low : any(foes) }); }  const c = g.card; if (g.turn === id && !g.hot && (!c || now > c.at + 620) && wait('flip' + g.n, 350, 1100)) { act({ k: 'flip' }); return; }
    if (!c || c.v < 0 || now < c.at) return; if (m.card !== c.n) { m.card = c.n; const hot = should(g.rules, c, g.p1, g.p2); m.rt = hot ? (Math.random() < 0.93 ? rnd(430, 1000 - m.lv * 330) : Infinity) : Math.random() < 0.018 ? rnd(420, 700) : Infinity; }
    if (now - c.at >= m.rt) { m.rt = Infinity; act({ k: 'slap', n: c.n, ms: now - c.at, side: c.s === 1 || c.s === 2 ? 0 : 1 }); }
  },

  // ---------- 快玩 ----------
  micro(x) { const { g, m, now, act, id } = x; if (g.phase !== 'play' || g.res[id] || now < g.at) return; if (m.round !== g.round) { m.round = g.round; m.ms = g.dur * rnd(0.3, 0.92 - m.lv * 0.25); m.ok = Math.random() < 0.6 + m.lv * 0.35; } if (now >= g.at + m.ms) act({ k: 'res', round: g.round, ok: m.ok, ms: Math.round(m.ms) }); },
  pop(x) { const { g, m, act, wait, again, id } = x; if (g.phase !== 'turn' || g.ps[g.turn] !== id) { m.want = 0; m.w = {}; return; } if (!m.want) m.want = 1 + Math.floor(Math.random() ** 1.6 * 5); if (!wait('p', 650, 1500)) return; again('p'); if (g.mine < m.want) act({ k: 'pump' }); else act({ k: 'pass' }); },
  kitchen(x) {
    const { g, m, act, wait, again, id, R } = x; if (g.phase === 'rush') { if (wait('mash', 180, 320)) { again('mash'); act({ k: 'mash', n: 1 }); } return; } if (g.phase !== 'cook') return;
    const o = g.ord[id]; if (o && m.said !== o.n && wait('say' + o.n, 300, 900)) { m.said = o.n; if (!R.s.players[g.ctl[o.cid].pid]?.bot) R.event({ k: 'botsay', pid: id, text: o.text }); } // 廚具在真人手上，喊給他看
    for (const [p, q] of Object.entries(g.ord)) if (g.ctl[q.cid]?.pid === id && wait('do' + p + q.n, 1700, 5200 - m.lv * 1800)) { const c = g.ctl[q.cid]; act({ k: 'set', id: c.id, v: q.want }); return; }
  },
  draw(x) {
    const { g, id, act, wait } = x;
    if (g.phase === 'draw' && g.order[g.i % g.order.length] === id && wait('l' + g.i, 2200, 4500)) { let a = rnd(250, 750), b = rnd(250, 750), d = rnd(0, 6.28); const pts = [], turn = rnd(-0.5, 0.5); for (let i = 0; i < 14; i++) { pts.push(Math.round(a), Math.round(b)); d += turn + rnd(-0.15, 0.15); a = Math.max(60, Math.min(940, a + Math.cos(d) * 34)); b = Math.max(60, Math.min(940, b + Math.sin(d) * 34)); } act({ k: 'line', pts }); }
    if (g.phase === 'vote' && !g.votes[id] && wait('v', 3000, 8000)) act({ k: 'vote', pid: any(g.order.filter((p) => p !== id)) });
    if (g.phase === 'guess' && g.fake === id && wait('g', 3000, 6000)) act({ k: 'guess', w: any(g.opts) });
  },
  color(x) { const { g, id, act, wait } = x; if (g.phase !== 'find' || g.shot[id]?.lock) return; if (!g.shot[id]) { if (!wait('s' + g.round, 6000, 17000)) return; const n = parseInt(g.target[1].slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v + rnd(-1, 1) * (62 - x.m.lv * 34))))); return act({ k: 'shot', hex: '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('') }); } if (wait('k' + g.round, 1200, 6000)) act({ k: 'lock' }); },
  red(x) {
    const { g, id, m, now, act, wait, again } = x; if (now < g.t0 || g.done.includes(id)) return; const s = now >= g.seg.at ? g.seg : g.prev; if (m.seg !== s.n) { m.seg = s.n; m.stop = now + rnd(150, 420); if (s.awake && s.n > 1 && Math.random() < 0.3 - m.lv * 0.2) return act({ k: 'caught', n: s.n }); }
    if (!s.awake && wait('r', 400)) { again('r'); act({ k: 'run', d: rnd(0.9, 1.5 + m.lv * 0.9) }); }
  },
};
const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// 環島尋寶的十三款小遊戲。t：開始後幾毫秒
const pickOnce = (x, k, a, b, v) => { if (!x.m.w['x' + k] && x.wait(k, a, b)) { x.m.w['x' + k] = 1; x.act({ k: 'm', ...v() }); } };
const key = (x) => x.g.round + x.g.mini.id;
const MINIS = {
  chest: (x, m) => pickOnce(x, key(x), 1500, 6000, () => ({ v: Math.floor(Math.random() * m.box.length) })),
  low: (x) => pickOnce(x, key(x), 1500, 7000, () => ({ v: 1 + Math.floor(Math.random() ** 1.5 * 7) })),
  air: (x, m) => { if (!m.open) pickOnce(x, key(x) + m.k, 1200, 5000, () => ({ v: Math.floor(Math.random() * m.gold.length) })); },
  mine: (x, m) => { if (m.open.length && !m.boom && m.out[x.id] == null) pickOnce(x, key(x) + m.open.length, 900, 3200, () => { const warn = new Set(m.open.filter((c) => typeof c === 'string')).size; return { v: Math.random() < [0.97, 0.72, 0.42, 0.2][warn] - ((m.bag[x.id] || 0) > 12 ? 0.25 : 0) ? 1 : 0 }; }); },
  tug: (x, m, t) => { if (t > 1700 && x.wait('tug', 250)) { x.again('tug'); x.act({ k: 'm', v: Math.random() < 0.55 + x.m.lv * 0.3 ? 2 : 1 }); } },
  clock: (x, m, t) => { const k = 'c' + key(x); x.m.w[k] ??= m.goal * 1000 + rnd(-1, 1) * (1900 - x.m.lv * 1100); if (t > x.m.w[k] && m.hit[x.id] == null) x.act({ k: 'm', v: Math.round(t) }); },
  hot: (x, m) => { if (m.burst || m.hold[x.id] == null) return void x.again('hot'); if (x.now > m.hold[x.id] && x.wait('hot', 350, 1500 - x.m.lv * 500)) { x.again('hot'); const o = m.ps.filter((p) => p !== x.id && m.hold[p] == null && x.R.on(p)); if (o.length) x.act({ k: 'm', to: any(o) }); } },
  count: (x, m) => pickOnce(x, key(x), 6500, 12000, () => ({ v: Math.max(1, Math.round(m.goal * (1 + rnd(-0.32, 0.32) * (1.15 - x.m.lv)))), end: 1 })),
  simon: (x, m, t) => climb(x, t, 3600, 1200), odd: (x, m, t) => climb(x, t, 2300, 0), ink: (x, m, t) => climb(x, t, 1500, 0),
  photo(x, m, t) {
    const F = SHOT.f, i = Math.min(3, Math.floor(t / 5600)), me = body(x, m, () => SHOT.at(m.ps.indexOf(x.id), m.ps.length)); if (me.i !== i) { me.i = i; me.ox = rnd(-0.8, 0.8) * (1.3 - x.m.lv); me.oy = rnd(-0.6, 0.9) * (1.3 - x.m.lv); }
    const [cx, cy, w, h] = F[i], dx = cx + me.ox - me.x, dy = cy + me.oy - me.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d) * (t % 5600 < 900 ? 0.2 : 0.9); me.vx = lerpTo(me.vx, (dx / d) * 5 * k, Math.min(1, x.dt * 7)); me.vy = lerpTo(me.vy, (dy / d) * 5 * k, Math.min(1, x.dt * 7)); const oth = shove(x, m, me, 1.1, 0.95); me.x += me.vx * x.dt; me.y += me.vy * x.dt; SHOT.keep(me);
    const s = Math.floor(t / 5600) - 1; if (s >= 0 && s < 4 && s > (me.snap ?? -1)) { me.snap = s; const [a, b, c, e] = F[s], u = Math.abs(me.x - a) / c, v = Math.abs(me.y - b) / e, hid = oth.some((q) => q.y > me.y && q.y - me.y < 1 && Math.abs(q.x - me.x) < 0.65); x.act({ k: 'm', i: s, v: Math.round((Math.max(u, v) < 1 ? 10 * (1 - Math.min(1, Math.hypot(u, v)) * 0.8) : 0) / (hid ? 2 : 1)) }); }
    x.put([Math.round(x.now), +me.x.toFixed(2), +me.y.toFixed(2), +me.vx.toFixed(1), +me.vy.toFixed(1), 0]);
  },
  sumo(x, m, t) {
    const { now } = x, R = RING.r(t), { x: RX, y: RY } = RING, me = body(x, m, () => ({ ...RING.at(m.ps.indexOf(x.id), m.ps.length), f: 0 }));
    if (me.dead) { if (now > me.dead) { const a = rnd(0, 6.28); Object.assign(me, { dead: 0, x: RX + Math.cos(a), y: RY + Math.sin(a), vx: 0, vy: 0, f: 0, safe: now + 1200 }); } } else {
      const oth = near(x, m).filter((q) => q.f !== 9), foe = oth.sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0], out = RING.out(me), edge = out > R * 0.72; let tx = foe ? foe.x : RX, ty = foe ? foe.y : RY; if (edge) { tx = RX; ty = RY; } const dx = tx - me.x, dy = ty - me.y, d = Math.hypot(dx, dy) || 1, dash = now < (me.dash || 0);
      if (t > 1200) { me.vx += (dx / d) * 11 * x.dt; me.vy += (dy / d) * 11 * x.dt; if (foe && !edge && d < 3 && x.wait('dash', 900, 3200 - x.m.lv * 1400)) { x.again('dash'); const p = rnd(8, 12); me.vx = (dx / d) * p; me.vy = (dy / d) * p; me.dash = now + 380; } } const fr = Math.exp(-(dash ? 1 : 3) * x.dt); me.vx *= fr; me.vy *= fr; me.f = dash ? 1 : 0;
      if (!(now < me.safe)) shove(x, m, me, 1.2, 1, (q, f) => { if (f > 1) { me.by = q.p; me.byAt = now; } }); me.x += me.vx * x.dt; me.y += me.vy * x.dt; if (RING.out(me) > R + 0.25) { me.dead = now + 1900; me.f = 9; x.act({ k: 'm', fall: 1, by: now - (me.byAt || 0) < 3500 ? me.by : null }); me.by = null; }
    }
    x.put([Math.round(now), +me.x.toFixed(2), +me.y.toFixed(2), +me.vx.toFixed(1), +me.vy.toFixed(1), me.f]);
  },
};
const climb = (x, t, ms, more) => { const k = key(x), c = (x.m.c ??= {}); c[k] ??= { n: 0, at: ms * rnd(1, 1.7) }; if (t > c[k].at) { c[k].n++; c[k].at = t + (ms + more * c[k].n * 0.5) * rnd(0.75, 1.5) * (1.35 - x.m.lv * 0.5); x.act({ k: 'm', v: c[k].n }); } };
const body = (x, m, at) => { const k = key(x); if (x.m.bk !== k) { x.m.bk = k; x.m.b = { vx: 0, vy: 0, ...at() }; } return x.m.b; };
const near = (x, m) => m.ps.filter((p) => p !== x.id).map((p) => [p, x.spots[p]]).filter(([, d]) => d?.length === 6 && d[0] > m.t0 - 500 && x.now - d[0] < 1500).map(([p, d]) => ({ p, x: d[1], y: d[2], vx: d[3], vy: d[4], f: d[5] || 0 }));
const shove = (x, m, me, r, k, cb) => { const oth = near(x, m); for (const q of oth) { if (q.f === 9) continue; const dx = me.x - q.x, dy = me.y - q.y, d = Math.hypot(dx, dy) || 0.01; if (d >= r) continue; const nx = dx / d, ny = dy / d, rv = (q.vx - me.vx) * nx + (q.vy - me.vy) * ny, p = (r - d) * 0.45; me.x += nx * p; me.y += ny * p; if (rv > 0.2) { const f = q.f === 1 ? 1.45 : k; me.vx += nx * rv * f; me.vy += ny * rv * f; cb?.(q, rv); } } return oth; };
