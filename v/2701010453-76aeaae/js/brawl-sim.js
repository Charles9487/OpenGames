// 史萊姆打群架：怎麼走、怎麼跳、打到誰，手機和電腦玩家共用這一份。純計算，不碰畫面。
// 座標：x 左右、y 前後（0 靠牆，DEEP 靠近鏡頭）、z 離地多高，一格大約是一隻史萊姆寬。
// 誰說了算：近的拳腳由出手的人判定（一碰到就有反應）；飛過來的東西、垃圾車、里長由被打的人判定（看起來閃開了就是閃開了）。
const { abs, max, min, hypot, sign, sin, PI, floor } = Math, clamp = (v, a, b) => max(a, min(b, v));
export const DEEP = 4, HP = 100, EN = 100, REGEN = 5, WALK = 3.7, RUN = 5.9, JUMP = 9.4, GRAV = 27, FLYG = 18, FLYZ = 6.2;
export const wide = (n) => (n <= 3 ? 15 : n <= 6 ? 19 : n <= 10 ? 24 : 30);

/** 出招：ms 整個動作多久、at 第幾毫秒開始打得到、on 打得到的時間多長、r 打多遠、dmg 扣多少血、k 打到會怎樣、f 飛多遠 */
export const HIT = {
  p1: { ms: 300, at: 80, on: 120, r: 1.3, dmg: 5, k: 'jab' }, p2: { ms: 300, at: 80, on: 120, r: 1.3, dmg: 5, k: 'jab' }, p3: { ms: 380, at: 100, on: 130, r: 1.4, dmg: 7, k: 'jab' },
  dash: { ms: 520, at: 20, on: 330, r: 1.05, dmg: 10, k: 'fly', f: 6.5 }, air: { ms: 900, at: 30, on: 700, r: 1.1, dmg: 9, k: 'fly', f: 5 },
  chair: { ms: 430, at: 130, on: 130, r: 1.75, dmg: 13, k: 'fly', f: 7, all: 1 }, broom: { ms: 480, at: 140, on: 150, r: 2.3, dmg: 10, k: 'fly', f: 5.5, all: 1 },
  roll: { ms: 950, at: 60, on: 850, r: 0.85, dmg: 12, k: 'fly', f: 7.5, all: 1, turn: 1 }, fire: { ms: 720, at: 160, on: 430, r: 2.9, dmg: 9, k: 'burn', all: 1 }, ice: { ms: 620, at: 170, on: 260, r: 2.7, dmg: 7, k: 'ice', all: 1 },
  zap: { ms: 480, at: 90, on: 200, r: 2.1, dmg: 11, k: 'fly', f: 8, round: 1, all: 1 }, slam: { ms: 420, at: 0, on: 130, r: 2.2, dmg: 15, k: 'fly', f: 6, round: 1, all: 1 },
};
export const ITEM = {
  chair: { n: '塑膠椅', use: 'swing', left: 4 }, broom: { n: '掃把', use: 'swing', left: 6 },
  melon: { n: '西瓜', use: 'throw', dmg: 18, v: 11.5, up: 2.3, f: 7 }, crate: { n: '木箱', use: 'throw', dmg: 22, v: 9.5, up: 3.2, f: 8, slow: 0.68 },
  slip: { n: '藍白拖', use: 'throw', dmg: 9, left: 5, f: 5 }, bang: { n: '鞭炮', use: 'throw', dmg: 0, v: 9, up: 3, f: 0 },
  boba: { n: '珍珠奶茶', use: 'drink' }, soda: { n: '汽水', use: 'drink' }, bucket: { n: '炸雞桶', use: 'throw', dmg: 6, v: 8.5, up: 3.6, f: 4, slow: 0.82 },
};
export const SKILL = {
  spit: { n: '吐口水', d: '往前吐一大口，打得最遠', cost: 35 }, roll: { n: '打滾', d: '變成球滾過去，一路撞飛人', cost: 45 }, fire: { n: '噴火', d: '燒到的人會亂跑，還會燒到別人', cost: 45 },
  ice: { n: '冷氣', d: '把人凍成冰塊，可以搬起來丟', cost: 45 }, zap: { n: '放電', d: '把身邊的人彈開，被打的時候也能用', cost: 40 }, slam: { n: '泰山壓頂', d: '跳很高再坐下去，壓扁附近的人', cost: 50 },
};
export const SPIT = { v: 12, ms: 950, dmg: 12, f: 6 }, SLIP = { ms: 1150, r: 6.6 }, TRUCK = { warn: 2600, v: 13, half: 1.9, pad: 7 }, SHOUT = { ms: 1250, r: 9 };
/** 動作的編號，傳給別人用 */
export const ACTS = ['idle', 'walk', 'run', 'jump', 'p1', 'p2', 'p3', 'dash', 'air', 'swing', 'throw', 'held', 'stag', 'fly', 'down', 'dizzy', 'cast', 'drink', 'ice', 'burn', 'ko', 'grab', 'pick'];
const A = Object.fromEntries(ACTS.map((k, i) => [k, i]));

// ---------- 大家算出來都一樣的東西 ----------
/** 能走的左右範圍。最後一關看熱鬧的人會圍過來 */
export const bounds = (g, t) => { if (g.seg !== 3 || g.phase !== 'play') return [0.5, g.w - 0.5]; const k = clamp((t - g.t0 - 30000) / 45000, 0, 1) * g.w * 0.27; return [0.5 + k, g.w - 0.5 - k]; };
export const energy = (p, t) => min(EN, p.en + (max(0, t - p.et) / 1000) * REGEN);
export const foe = (g, a, b) => a !== b && g.seg !== 2 && g.side[a] !== g.side[b];
/** 丟出去的東西飛多久才落地 */
export const airtime = (k, z = 1.1) => (k === 'slip' ? SLIP.ms : ((ITEM[k].up + Math.sqrt(ITEM[k].up ** 2 + 2 * 14 * z)) / 14) * 1000);
/** 丟出去的東西現在在哪 [x, y, z]。home：藍白拖要飛回去的人在哪 */
export function itemAt(g, it, t, home) {
  const f = it.fl, s = clamp((t - f.t) / 1000, 0, airtime(it.k, f.z) / 1000); let x, y, z;
  if (it.k === 'slip') { const k = s / (SLIP.ms / 1000), q = sin(k * PI), b = home && k > 0.5 ? (k - 0.5) * 2 : 0; x = f.x + f.d * SLIP.r * q; y = f.y + f.vy * q; if (b) { x += (home[0] - f.x) * b; y += (home[1] - f.y) * b; } z = 0.55; } else { const I = ITEM[it.k]; x = f.x + f.d * I.v * s; y = f.y + f.vy * s; z = max(0, f.z + I.up * s - 7 * s * s); }
  return [clamp(x, 0.2, g.w - 0.2), clamp(y, 0, DEEP), z];
}
export const spitAt = (o, t) => { const s = clamp((t - o.t) / 1000, 0, SPIT.ms / 1000); return [o.x + o.d * SPIT.v * s, clamp(o.y + o.vy * s, 0, DEEP), max(0.35, o.z - s * 0.9)]; };
/** 垃圾車：車頭中心的 x，還沒來或開走了是 null */
export const truckX = (g, t) => { const k = g.truck, s = k && (t - k.t - TRUCK.warn) / 1000; if (!k || s < 0) return null; const far = g.w + TRUCK.pad * 2, d = s * TRUCK.v; return d > far ? null : k.d > 0 ? d - TRUCK.pad : g.w + TRUCK.pad - d; };
export const TRUCKMS = (w) => TRUCK.warn + ((w + TRUCK.pad * 2) / TRUCK.v) * 1000;
export const inLane = (lane, y) => (lane ? y > DEEP / 2 - 0.1 : y < DEEP / 2 + 0.1);
/** 里長現在在哪 [x, y] */
export const bossAt = (b, t) => { const k = clamp((t - b.t0) / max(1, b.t1 - b.t0), 0, 1); return b.tx == null ? [b.x, b.y] : [b.x + (b.tx - b.x) * k, b.y + (b.ty - b.y) * k]; };
export const ringR = (b, t) => ((t - b.t0) / SHOUT.ms) * SHOUT.r;
/** 被打飛的路線：過了 s 秒，離原地多遠、多高。自己飛和在別人手機上先演都用這個 */
export const arc = (h, s) => { const z0 = h.k === 'toss' ? 1.15 : 0.05, vz = h.k === 'toss' ? 3.4 : h.k === 'ko' ? 7.4 : FLYZ, T = (vz + Math.sqrt(vz * vz + 2 * FLYG * z0)) / FLYG, q = min(s, T); return { dx: h.d * h.f * q, dy: (h.vy || 0) * q, z: max(0, z0 + vz * q - (FLYG / 2) * q * q), T }; };

const near = (a, b, dx, dy, dz = 1.1) => abs(a[0] - b[0]) < dx && abs(a[1] - b[1]) < dy && abs((a[2] || 0) - (b[2] || 0)) < dz;
/** 這一刻什麼東西打到我。回傳要告訴房主的動作。pos(id) 是別人在哪；only 只看飛行物（接東西用） */
export function danger(g, id, me, t, pos, only) {
  const M = [me.x, me.y, me.z];
  for (const it of Object.values(g.it)) { const f = it.fl; if (!f || f.by === id || t < f.t + 30 || it.k === 'bang' && !only || (f.by !== 'boss' && !foe(g, f.by, id))) continue; if (near(M, itemAt(g, it, t, it.k === 'slip' && pos(f.by)), only ? 1.5 : 0.8, only ? 0.95 : 0.66, 1)) return { k: 'ouch', i: it.id, key: 'i' + it.id + '/' + f.t }; }
  if (only) return null;
  for (const o of g.sp) if (o.by !== id && foe(g, o.by, id) && t < o.t + SPIT.ms && near(M, spitAt(o, t), 0.75, 0.62)) return { k: 'ouch', s: o.id, key: 's' + o.id };
  for (const o of g.boom) if (t >= o.t && t < o.t + 260 && hypot(me.x - o.x, (me.y - o.y) * 1.25) < o.r && me.z < 2.2) return { k: 'ouch', m: o.id, d: sign(me.x - o.x) || 1, key: 'm' + o.id };
  for (const q of g.ps) {
    const P = g.P[q]; if (q === id || !P) continue;
    if (P.fl && t < P.fl.t + 950 && P.fl.by !== id && foe(g, P.fl.by, id)) { const o = pos(q); if (o && near(M, o, 0.95, 0.75, 1)) return { k: 'ouch', b: q, key: 'b' + q + P.fl.t }; }
    if (t < P.burn - 150 && (P.bd || 0) < 2 && g.side[q] !== g.side[id] && t > (g.P[id].burn || 0) + 1500) { const o = pos(q); if (o && near(M, o, 0.85, 0.55)) return { k: 'ouch', f: q, key: 'f' + q + floor(P.burn) }; }
  }
  const tx = truckX(g, t); if (tx != null && inLane(g.truck.lane, me.y) && abs(me.x - tx) < TRUCK.half && me.z < 1.9) return { k: 'ouch', t: 1, d: g.truck.d, key: 't' + g.truck.t };
  const b = g.boss; if (b && b.a === 'rush' && t >= b.t0) { const o = bossAt(b, t); if (abs(me.x - o[0]) < 1.35 && abs(me.y - o[1]) < 1 && me.z < 1.6) return { k: 'ouch', o: 'rush', d: b.d, key: 'o' + b.n }; }
  if (b && b.a === 'shout' && t >= b.t0) { const r = ringR(b, t), u = hypot(me.x - b.x, (me.y - b.y) * 1.3); if (r < SHOUT.r && abs(u - r) < 0.5 && me.z < 0.4) return { k: 'ouch', o: 'shout', d: sign(me.x - b.x) || 1, key: 'o' + b.n }; }
  return null;
}

// ---------- 一隻史萊姆 ----------
export class Fighter {
  constructor(id) { this.id = id; this.sn = null; this.seq = 0; this.reset(0, 0, 1); }
  reset(x, y, d) { Object.assign(this, { x, y, z: 0, vx: 0, vy: 0, vz: 0, d, a: 'idle', t: 0, end: 0, run: 0, rd: 0, want: null, combo: 0, ct: 0, set: null, air: false, hop: 0, pre: null, done: new Map(), mv: false, skill: null, tap: -1e9, seen: 0, kick: 0, dir: 0 }); }
  /** 這一刻手上拿的東西（剛撿、房主還沒回應時先當作拿到了） */
  hold(g, t) { const P = g.P[this.id], p = this.pre; if (P.hold) return g.it[P.hold] || null; return p && p.hold && t < p.t + 600 ? p.hold : null; }
  car(g, t) { const P = g.P[this.id], p = this.pre; return P.car || (p && p.car && t < p.t + 500 ? p.car : null); }
  /** 按「打」會做什麼。畫面用它決定按鈕的字 */
  plan(e) {
    const { g, now, pos } = e, P = g.P[this.id], h = this.hold(g, now); if (this.car(g, now)) return { k: 'toss' };
    if (!h && this.z < 1.2) { const o = danger(g, this.id, this, now, pos, 1); if (o) return { k: 'catch', i: o.i }; }
    if (h) { const u = ITEM[h.k].use; return u === 'swing' ? (this.air ? { k: 'air' } : { k: 'swing', w: h.k }) : { k: 'throw', it: h }; } if (this.air) return { k: 'air' };
    let best = null, hit = false, bd = 9; for (const q of g.ps) { const Q = g.P[q]; if (!foe(g, this.id, q) || Q?.st !== 'ok' || Q.up || now < Q.inv) continue; const o = pos(q); if (!o) continue; const dx = abs(o[0] - this.x), dy = abs(o[1] - this.y); if (dx < 1.5 && dy < 0.95 && (o[2] || 0) < 0.6) { if ((Q.dz > now + 60 || Q.ice > now + 60) && dx < bd) { best = q; bd = dx; } hit = true; } }
    if (best) return { k: 'grab', to: best }; const b = g.boss; if (b && b.hp > 0) { const o = bossAt(b, now); if (abs(o[0] - this.x) < 2.3 && abs(o[1] - this.y) < 1.5) hit = true; }
    if (!hit) { let it = null; bd = 1.15; for (const i of Object.values(g.it)) { if (i.fl || i.by || now < i.t + 250) continue; const u = hypot(i.x - this.x, (i.y - this.y) * 1.1); if (u < bd) { bd = u; it = i; } } if (it) return { k: ITEM[it.k].use === 'drink' ? 'drink' : 'take', it }; }
    return { k: this.running(now) ? 'dash' : 'punch' };
  }
  running(t) { return this.rd && t - this.run > 430; }
  busy(t) { return t < this.end; }
  go(a, t, ms) { this.a = a; this.t = t; this.end = t + ms; this.set = new Set(); }

  /** e：{ g, now, dt 秒, in: { x, y, hit, jump, sp }, pos(id) → [x, y, z], act(動作), fx(名稱, …) } */
  step(e) {
    const { g, now, dt } = e, P = g.P[this.id], I = e.in || {}, [lo, hi] = bounds(g, now); if (!P) return;
    if (P.sn !== this.sn) { this.sn = P.sn; this.reset(P.at[0], P.at[1], P.at[0] > g.w / 2 ? -1 : 1); this.hn = P.h?.n || 0; }
    if (this.pre && now > this.pre.t + 700) this.pre = null; if (this.pre?.car && P.car) this.pre = null; if (this.pre?.hold && P.hold) this.pre = null;
    if (P.h && P.h.n !== this.hn) { this.hn = P.h.n; this.react(P.h, now, e); }
    for (const k of ['hit', 'jump', 'sp']) if (I[k]) { this.want = { k, t: now }; if (k === 'hit') this.tap = now; } if (this.want && now - this.want.t > 220) this.want = null;
    const press = !!(I.hit || I.jump || I.sp); this.mv = false;
    // 被抓、被凍、暈了：只能狂按掙脫
    if (P.up) { if (this.a !== 'held') this.go('held', now, 1e9); const o = e.pos(P.up); if (o) { this.x = o[0]; this.y = o[1]; this.z = (o[2] || 0) + 0.92; this.d = o[3] || this.d; } this.vx = this.vz = 0; this.air = true; if (press && now - this.seen > 90) { this.seen = now; e.act({ k: 'wig' }); } return; }
    if (this.a === 'held') { this.go('fly', now, 1e9); this.vx = 0; this.vz = 1; this.air = true; }
    const out = P.st !== 'ok', froze = !out && now < P.ice, dazed = !out && now < P.dz, hot = !out && now < P.burn;
    if (froze && !this.air) { if (this.a !== 'ice') this.go('ice', now, 1e9); } else if (this.a === 'ice') this.go('idle', now, 0);
    if (dazed && this.a !== 'dizzy' && !this.air && this.a !== 'stag') this.go('dizzy', now, 1e9); else if (this.a === 'dizzy' && !dazed) this.go('idle', now, 0);
    if (hot && this.a !== 'burn' && !this.air) this.go('burn', now, 1e9); else if (this.a === 'burn' && !hot) this.go('idle', now, 0);
    if ((froze || dazed) && press && now - this.seen > 90) { this.seen = now; e.act({ k: 'wig' }); }
    const loose = !out && !froze && !dazed && !hot && !['stag', 'fly', 'down', 'ko'].includes(this.a);
    if (!loose && this.want?.k === 'sp' && !out && !froze && !hot && this.a === 'stag' && this.cast(e, 'zap')) this.want = null; // 被打的時候也能放電
    if (loose) this.control(e, I);
    // ---- 移動 ----
    let sx = 0, sy = 0; const h = this.hold(g, now), slow = this.car(g, now) ? 0.72 : h ? ITEM[h.k].slow || 1 : 1, m = hypot(I.x || 0, I.y || 0), on = m > 0.22;
    if (loose && (!this.busy(now) || this.air)) {
      if (on) { const k = min(1, m * 1.15) / m, r = this.running(now) && !this.car(g, now) ? RUN : WALK; sx = I.x * k * r * slow; sy = I.y * k * WALK * 0.78 * slow; if (abs(I.x) > 0.2) this.d = sign(I.x); this.mv = true; }
      const s = abs(I.x || 0) > 0.8 ? sign(I.x) : 0; if (s !== this.rd) { this.rd = s; this.run = now; }
      if (!this.air) { const a = on ? (this.running(now) && !this.car(g, now) ? 'run' : 'walk') : 'idle'; if (this.a !== a) { this.a = a; this.t = now; } }
      if (this.air && this.a !== 'jump') { sx *= 0.4; sy *= 0.4; }
    } else if (loose) this.rd = 0;
    if (hot) { const s = floor(now / 430) % 2 ? 1 : -1; this.d = s; sx = s * 5.2; sy = (I.y || 0) * 2.4 + sin(now / 130) * 1.3; this.mv = true; }
    if (this.skill?.m === 'roll' && this.busy(now)) { sx = this.d * 9; sy = (I.y || 0) * 2.6; } if (this.a === 'dash') { const q = clamp((now - this.t) / 430, 0, 1); sx = this.d * 8.4 * (1 - q * q); } if (this.a === 'air') sx = this.d * 6.2;
    if (this.pull && now < this.pull.t) { sx += this.pull.x; sy += this.pull.y; } const free = this.a === 'fly' || this.a === 'ko';
    if (free) { sx = this.vx; sy = this.vy; } else if (abs(this.vx) > 0.05) { sx += this.vx; this.vx *= Math.exp(-dt * 9); }
    this.x += sx * dt; this.y += sy * dt; if (this.air) { this.vz -= (free ? FLYG : this.a === 'air' ? GRAV * 0.9 : GRAV) * dt; this.z += this.vz * dt; if (this.z <= 0) this.land(e); }
    if (this.x < lo || this.x > hi) { if (free && abs(this.vx) > 3) this.vx *= -0.35; this.x = clamp(this.x, lo, hi); } this.y = clamp(this.y, 0, DEEP);
    // 不要疊在別人身上：靠太近就慢慢被擠開，才看得清楚誰是誰
    if (!this.air && !out && !this.skill && this.a !== 'dash') for (const q of g.ps) { if (q === this.id || g.P[q]?.st !== 'ok' || g.P[q].up || g.P[q].off) continue; const o = e.pos(q); if (!o || (o[2] || 0) > 0.4) continue; const dx = this.x - o[0], dy = this.y - o[1]; if (abs(dx) < 0.72 && abs(dy) < 0.4) { const k = dt * 2.6 * (1 - abs(dx) / 0.72); this.x = clamp(this.x + (sign(dx) || (this.id < q ? 1 : -1)) * k, lo, hi); this.y = clamp(this.y + (sign(dy) || (this.id < q ? 1 : -1)) * k * 0.4, 0, DEEP); } }
    if (g.boss && g.boss.hp > 0 && !this.air && g.boss.a !== 'rush') { const o = bossAt(g.boss, now), dx = this.x - o[0]; if (abs(dx) < 1 && abs(this.y - o[1]) < 0.7) this.x += (sign(dx) || 1) * dt * 5; }
    if (this.a === 'down' && now >= this.end && !out) this.go('idle', now, 0); if (['stag', 'p1', 'p2', 'p3', 'dash', 'swing', 'throw', 'cast', 'drink', 'pick', 'grab'].includes(this.a) && now >= this.end) { this.a = this.air ? 'jump' : 'idle'; this.t = now; this.skill = null; }
    if (P.st !== 'ok') return; this.strike(e); this.pickup(e);
    if (!(now < P.inv)) { const o = danger(g, this.id, this, now, e.pos); if (o && !this.done.has(o.key)) { this.done.set(o.key, now); if (this.done.size > 60) this.done.delete(this.done.keys().next().value); delete o.key; e.act(o); } }
  }

  /** 沒被控制住的時候，按鈕做什麼 */
  control(e, I) {
    const w = this.want, { g, now } = e; if (!w) return; const P = g.P[this.id];
    if (w.k === 'jump' && !this.air && (!this.busy(now) || now > this.end - 90)) { this.want = null; if (this.car(g, now)) return; this.air = true; this.vz = JUMP; this.a = 'jump'; this.t = now; this.end = 0; this.skill = null; e.fx?.('jump'); return; }
    if (w.k === 'sp' && !this.busy(now) && !this.car(g, now)) { const m = P.mv[this.air && P.mv[1] ? 1 : 0]; if (this.cast(e, m)) this.want = null; return; }
    if (w.k !== 'hit' || this.busy(now) && !(now > this.end - 70)) return; const o = this.plan(e), aim = (k) => this.aim(e, k); this.want = null;
    if (abs(I.x || 0) > 0.3 && o.k !== 'grab') this.d = sign(I.x);
    if (o.k === 'catch') { e.act({ k: 'catch', i: o.i }); this.pre = { hold: g.it[o.i], t: now }; this.go('pick', now, 140); e.fx?.('catch'); return; }
    if (o.k === 'toss') { const q = aim(8); e.act({ k: 'toss', d: this.d, vy: q, x: +this.x.toFixed(2), y: +this.y.toFixed(2) }); this.go('throw', now, 300); e.fx?.('toss', this.car(g, now)); this.pre = { t: now }; return; }
    if (o.k === 'throw') { const q = aim(9); e.act({ k: 'throw', x: +this.x.toFixed(2), y: +this.y.toFixed(2), z: +(this.z + 1.05).toFixed(2), d: this.d, vy: +q.toFixed(2), at: Math.round(now) }); this.go('throw', now, 280); e.fx?.('throw', o.it.k); return; }
    if (o.k === 'grab') { const q = e.pos(o.to); if (q) this.d = sign(q[0] - this.x) || this.d; e.act({ k: 'grab', to: o.to }); this.pre = { car: o.to, t: now }; this.go('grab', now, 180); e.fx?.('grab', o.to); return; }
    if (o.k === 'take' || o.k === 'drink') { e.act({ k: 'take', i: o.it.id }); if (o.k === 'take') this.pre = { hold: o.it, t: now }; this.go(o.k === 'take' ? 'pick' : 'drink', now, o.k === 'take' ? 150 : 520); e.fx?.(o.k, o.it.k); return; }
    if (o.k === 'air') { if (this.a !== 'air') { this.go('air', now, HIT.air.ms); this.w = 'air'; this.sid = ++this.seq; this.vz = min(this.vz, 1.5); e.fx?.('swing'); } return; }
    if (o.k === 'dash') { this.go('dash', now, HIT.dash.ms); this.w = 'dash'; this.sid = ++this.seq; e.fx?.('dash'); return; }
    if (o.k === 'swing') { this.face(e, 2.6); this.go('swing', now, HIT[o.w].ms); this.w = o.w; this.sid = ++this.seq; e.fx?.('swing'); return; }
    this.combo = now - this.ct < 700 ? (this.combo % 3) + 1 : 1; this.w = 'p' + this.combo; this.ct = now; this.face(e, 2); this.go(this.w, now, HIT[this.w].ms); this.sid = ++this.seq; e.fx?.('swing');
  }
  /** 自動轉向最近的對手，差一點點就滑過去，手機上比較打得到 */
  face(e, r) {
    const { g, now } = e; let best = null, bd = 9; const see = (o, w = 0) => { const dx = o[0] - this.x, dy = o[1] - this.y; if (abs(dx) > r + w || abs(dy) > 1.15 + w * 0.5) return; const u = abs(dx) + abs(dy) * 1.4 + (sign(dx) === this.d ? 0 : 0.8); if (u < bd) { bd = u; best = [dx, dy, w]; } };
    for (const q of g.ps) { const Q = g.P[q]; if (foe(g, this.id, q) && Q?.st === 'ok' && !Q.up && !(now < Q.inv)) { const o = e.pos(q); if (o) see(o); } } if (g.boss && g.boss.hp > 0) see(bossAt(g.boss, now), 1);
    this.pull = null; if (!best) return; this.d = sign(best[0]) || this.d; const gap = abs(best[0]) - best[2] - 0.85; this.pull = { t: now + 120, x: this.d * clamp(gap, -0.3, 0.7) / 0.12, y: clamp(best[1], -0.55, 0.55) / 0.12 };
  }
  /** 丟東西時，前後方向自動瞄準那一邊最近的人。回傳前後的速度 */
  aim(e, v) { const { g, now } = e; let best = null, bd = 1e9; const see = (o) => { const dx = (o[0] - this.x) * this.d, dy = o[1] - this.y; if (dx > 0.4 && dx < 9 && abs(dy) < dx * 0.8 + 0.5 && dx + abs(dy) * 2 < bd) { bd = dx + abs(dy) * 2; best = [dx, dy]; } }; const c = this.car(g, now); for (const q of g.ps) if (q !== c && foe(g, this.id, q) && g.P[q]?.st === 'ok') { const o = e.pos(q); if (o) see(o); } if (g.boss && g.boss.hp > 0) see(bossAt(g.boss, now)); return best ? clamp(best[1] / (best[0] / v), -5, 5) : 0; }

  cast(e, m) {
    const { g, now } = e, P = g.P[this.id], S = SKILL[m]; if (!S || !P.mv.includes(m)) return false; if (energy(P, now) < S.cost || this.hold(g, now)?.k === 'bucket' || now < this.kick) { if (now > this.no || !this.no) { this.no = now + 500; e.fx?.('empty'); } return false; }
    this.kick = now + 500; this.face(e, m === 'spit' ? 8 : 3); this.pull = null; const vy = m === 'spit' ? this.aim(e, SPIT.v) : 0; e.act({ k: 'cast', m, x: +this.x.toFixed(2), y: +this.y.toFixed(2), z: +(this.z + 0.6).toFixed(2), d: this.d, vy: +vy.toFixed(2), at: Math.round(now) });
    this.skill = { m }; this.w = m; this.sid = ++this.seq; if (m === 'slam') { this.go('cast', now, 1e9); this.air = true; this.vz = this.z > 0.3 ? 8 : 12.5; } else this.go('cast', now, m === 'spit' ? 380 : HIT[m].ms); e.fx?.('cast', m); return true;
  }
  /** 出手的人自己判定打到誰 */
  strike(e) {
    const { g, now } = e, H = HIT[this.w]; if (!this.set || !H || !['p1', 'p2', 'p3', 'dash', 'air', 'swing', 'cast'].includes(this.a)) { this.shots(e); return; } if (this.a === 'cast' && (this.skill?.m === 'spit' || (this.skill?.m === 'slam' && this.air))) return; const s = now - this.t; if (s < H.at || s > H.at + H.on + 55) return;
    const hits = (o, w = 0) => { const dx = (o[0] - this.x) * (H.round || H.turn ? sign(o[0] - this.x) || 1 : this.d), dy = abs(o[1] - this.y); return dx > -0.35 - w && dx < H.r + w && dy < (H.round ? 1.45 : this.w === 'fire' || this.w === 'ice' ? 0.55 + dx * 0.25 : 0.74) + w * 0.5 && abs((o[2] || 0) - this.z) < (H.round ? 2 : 1.15); };
    for (const q of g.ps) { const Q = g.P[q]; if (this.set.has(q) || !foe(g, this.id, q) || Q?.st !== 'ok' || Q.up || now < Q.inv || (Q.burn > now && this.w === 'fire')) continue; const o = e.pos(q); if (!o || !hits(o)) continue; if (!H.all && this.set.size) break; this.set.add(q); const d = H.round || H.turn ? sign(o[0] - this.x) || this.d : this.d; e.act({ k: 'hit', to: q, w: this.w, d, s: this.sid }); this.ct = now; e.fx?.('hit', q, this.w, d); }
    const b = g.boss; if (b && b.hp > 0 && !this.set.has('boss') && hits(bossAt(b, now), 1)) { this.set.add('boss'); e.act({ k: 'hit', to: 'boss', w: this.w, d: this.d, s: this.sid }); this.ct = now; e.fx?.('hit', 'boss', this.w, this.d); }
  }
  /** 我丟出去的東西有沒有打到里長 */
  shots(e) { const { g, now } = e, b = g.boss; if (!b || b.hp <= 0) return; const o = bossAt(b, now), hit = (k, q, m) => { if (!this.done.has(k) && abs(q[0] - o[0]) < 1.3 && abs(q[1] - o[1]) < 1.1) { this.done.set(k, now); e.act({ k: 'hit', to: 'boss', d: this.d, ...m }); e.fx?.('hit', 'boss', 'p3', this.d); } }; for (const it of Object.values(g.it)) if (it.fl?.by === this.id) hit('B' + it.id + it.fl.t, itemAt(g, it, now), { w: 'item', i: it.id }); for (const s of g.sp) if (s.by === this.id) hit('S' + s.id, spitAt(s, now), { w: 'spit', i: s.id }); }
  pickup(e) { const { g, now } = e; for (const r of g.run) if (now > r.t + 450 && !this.done.has('r' + r.id) && hypot(r.x - this.x, r.y - this.y) < 0.95 && this.z < 1) { this.done.set('r' + r.id, now); e.act({ k: 'mini', i: r.id }); e.fx?.('mini', r); } }

  /** 房主說我被打到了 */
  react(h, now, e) {
    this.pre = null; this.skill = null; this.want = null; this.pull = null; if (h.k === 'stag') { if (!this.air) this.go('stag', now, 340); this.vx = h.d * 3.2; } else if (h.k === 'dizzy') { this.go('dizzy', now, 1e9); this.vx = h.d * 2.5; }
    else if (h.k === 'ice' || h.k === 'burn') { this.vx = 0; if (this.air) this.vz = min(0, this.vz); } else { const a = arc(h, 0); this.go(h.k === 'ko' ? 'ko' : 'fly', now, 1e9); this.vx = h.d * h.f; this.vy = h.vy || 0; this.vz = h.k === 'toss' ? 3.4 : h.k === 'ko' ? 7.4 : FLYZ; this.z = max(this.z, a.z); this.air = true; this.hop = 1; } e.fx?.('ow', h);
  }
  land(e) {
    const { now } = e; this.z = 0; if (this.a === 'fly' || this.a === 'ko') { if (this.hop-- > 0) { this.vz = 2.6; this.vx *= 0.42; this.vy *= 0.4; this.z = 0.01; e.fx?.('thud'); return; } this.vx *= 0.6; this.vy = 0; this.air = false; if (this.a === 'fly') this.go('down', now, 430); else this.end = 1e15; return; }
    this.air = false; this.vz = 0; if (this.skill?.m === 'slam') { this.go('cast', now, HIT.slam.ms); this.w = 'slam'; e.fx?.('slam'); return; } if (this.skill) return; e.fx?.('land'); if (this.a === 'air') { this.a = 'idle'; this.end = now + 120; } else if (!this.busy(now)) { this.a = 'idle'; this.t = now; }
  }
  /** 傳給別人的資料 */
  pack(now) { return [Math.round(now), +this.x.toFixed(2), +this.y.toFixed(2), +this.z.toFixed(2), this.d, A[this.a] || 0, Math.round(this.t), this.skill ? Object.keys(SKILL).indexOf(this.skill.m) : this.a === 'swing' ? 9 : -1]; }
}
