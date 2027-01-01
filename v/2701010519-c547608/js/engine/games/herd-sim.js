// 史萊姆趕企鵝的場地和企鵝怎麼走。房主用它算正式的位置，每支手機也用同一份先算出接下來 0.1 到 0.3 秒，自己一靠近企鵝就會馬上跑，不用等網路。
// 長度單位是格：畫面高度大約 10 格，史萊姆寬約 1 格。y 往下。
const { hypot, min, max, abs, sin, cos, atan2, floor, PI, exp } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v));
export const STEP = 50, TAU = PI * 2;
/** 企鵝的狀態：free 走路、slip 肚子滑行、nap 睡著、wet 掉進水裡、home 進門了、held 被海豹叼走、gone 沒趕上 */
export const FREE = 0, SLIP = 1, NAP = 2, WET = 3, HOME = 4, HELD = 5;
/** 企鵝的種類：一般、愛睡、黏人、大胖、皮蛋 */
export const NORMAL = 0, SLEEPY = 1, CLINGY = 2, BIG = 3, BRAT = 4;
/** 技能：voice 大聲公、skate 溜冰鞋、snack 小魚乾、belly 大肚子 */
export const TOOLS = ['voice', 'skate', 'snack', 'belly'];
export const SPEED = 4.3, YELL = 3.3, YELL_CD = 2000, LURE = 5.2, LURE_MS = 2800, LURE_CD = 7000, BODY = 0.5;
export const yellR = (tool) => (tool === 'voice' ? YELL * 1.5 : YELL);
export const cool = (tool) => (tool === 'snack' ? LURE_CD : YELL_CD);
const SIZE = [0.3, 0.3, 0.3, 0.62, 0.34];

// ---------- 場地 ----------
// walls：[x1, y1, x2, y2, 半徑, 樣子]，一段圓頭的牆，石頭就是長度為 0 的牆。pools：[x, y, 半徑] 水洞。river：[x1, x2]。exit：[x, y, 半寬, 顏色]，在右邊界。
// spout：掉進水裡的企鵝從哪裡冒出來。fresh：這一關新加入的企鵝在哪裡
const fence = (x1, y1, x2, y2) => [x1, y1, x2, y2, 0.16, 'fence'], drift = (x1, y1, x2, y2, r = 0.5) => [x1, y1, x2, y2, r, 'drift'], rail = (x1, y1, x2, y2) => [x1, y1, x2, y2, 0.15, 'rail'], rock = (x, y, r = 0.7, k = 'rock') => [x, y, x, y, r, k], ice = (x1, y1, x2, y2, r = 0.42) => [x1, y1, x2, y2, r, 'crystal'];
export const PLACES = [
  { id: 'snow', W: 27, H: 12, s: 70, wave: 17000, exits: [[26.3, 6, 1.2]], spout: [1, 6],
    walls: [fence(21.4, 0.9, 26, 4.5), fence(21.4, 11.5, 26, 7.5), rock(9, 3.1), rock(14.6, 8.6, 0.85), rock(17.6, 3.9, 0.6, 'tree'), rock(5.4, 9.4, 0.6, 'tree'), rock(11.8, 6, 0.55, 'tree')], pools: [],
    from: [[4, 2.6], [7, 7], [12.6, 2.4], [12, 9.8], [17.4, 6.6], [19, 10.2], [18.6, 2]] },
  { id: 'lake', W: 28, H: 12, s: 80, ice: 1, exits: [[27.3, 4.6, 1.5]], spout: [2.6, 6],
    walls: [drift(24.2, 1, 27.4, 1.9, 0.95), fence(23, 11.4, 27, 6.2), rock(13.2, 1.5, 0.6), rock(10.6, 10.9, 0.7)], pools: [[9.4, 3.9, 1.25], [12.6, 8.2, 1.55], [17.4, 4.3, 1.35], [20.6, 9, 1.35]],
    from: [[4, 6]], fresh: [[14.6, 10.9], [14.4, 3], [21.4, 2], [7.6, 9.6], [18, 10.8], [20.3, 6.2]] },
  { id: 'river', W: 28, H: 12, s: 100, river: [10.6, 17.4], rafts: [[3.35, 0], [8.95, 7.9]], exits: [[27.3, 6.2, 1.5]], spout: [3, 6.2],
    walls: [fence(22.8, 0.9, 27, 4.7), fence(22.8, 11.4, 27, 7.7), rock(7.4, 6.15, 0.75), rock(20.8, 6.2, 0.7), rock(3, 1.9, 0.6, 'tree'), rock(21, 10.6, 0.6, 'tree'), ...[10.45, 17.55].flatMap((x) => [rail(x, 0.6, x, 1.55), rail(x, 5.2, x, 7.1), rail(x, 10.8, x, 12)])], pools: [],
    from: [[4.6, 6]], fresh: [[3, 10.4], [7.6, 1.9], [8.6, 10.6]] },
  { id: 'cave', W: 30, H: 12, s: 100, dark: 1, exits: [[29.3, 7.6, 1.45]], spout: [2.6, 6],
    walls: [ice(10.2, 0, 10.2, 4.2), ice(10.2, 7.8, 10.2, 12), ice(20, 0, 20, 1.6), ice(20, 5.2, 20, 12), ice(28.6, 11.2, 29.6, 9.4, 0.3), rock(15, 5.4, 0.9, 'gem'), rock(6.2, 5, 0.65, 'gem'), rock(24.4, 6.4, 0.75, 'gem'), rock(13.2, 9.6, 0.55, 'gem')], pools: [],
    doors: [[10.2, 4.2, 10.2, 7.8], [20, 1.6, 20, 5.2]], plates: [[3.2, 10.4, 0], [13, 1.8, 0], [16.9, 10.4, 1], [27, 1.9, 1]],
    from: [[4.4, 6]], fresh: [[12.4, 6.4], [17.4, 7.6], [17, 2], [24, 10]] },
  { id: 'bay', W: 29, H: 12, s: 85, night: 1, ice: 1, seals: 1, exits: [[28.3, 6, 1.5]], spout: [2.6, 6],
    walls: [drift(8.4, 5.9, 10.6, 6.1, 0.55), drift(18, 2.2, 18.2, 4, 0.5), drift(18, 8.2, 18.2, 9.8, 0.5), fence(24.2, 0.9, 28, 4.5), fence(24.2, 11.4, 28, 7.5)], pools: [[7, 2.6, 1.1], [8, 9.8, 1.1], [14, 6, 1.3], [21.6, 2, 1.05], [21.8, 10, 1.05]],
    from: [[3.8, 6]], fresh: [[12, 2], [12, 10.4], [18, 6], [24, 6]] },
  { id: 'home', W: 28, H: 12, s: 95, exits: [[27.3, 3, 1.35, 0], [27.3, 9, 1.35, 1]], spout: [2.6, 6],
    walls: [fence(18.6, 6, 27.6, 6), drift(23.4, 0.5, 28, 0.9, 0.6), drift(23.4, 11.9, 28, 11.5, 0.6), rock(8.2, 3.3, 0.7, 'snowman'), rock(13.4, 8.6, 0.7, 'snowman'), rock(13, 2.6, 0.6, 'tree'), rock(6.8, 9.8, 0.6, 'tree')], pools: [],
    from: [[4, 6]], fresh: [[11, 10.6], [10.8, 5.6], [16.4, 3.4], [17, 9]] },
];

/** 史萊姆一開始站的位置，g 是 view */
export const startAt = (g, id) => { const M = PLACES[g.st], i = g.ps.indexOf(id), n = g.ps.length; return [1.1 + (i % 2) * 0.9, M.H / 2 + 0.3 + (i - (n - 1) / 2) * min(1.3, 8.5 / n)]; };

// ---------- 浮冰 ----------
export const RAFT = { w: 4.3, h: 3.1, wait: 6000, go: 1900 }, LOOP = (RAFT.wait + RAFT.go) * 2;
/** 第 k 塊浮冰在時間 t（毫秒，從這一關開始算）的位置。on：靠在哪一岸，0 左、1 右、-1 正在漂 */
export function raftAt(pl, k, t) {
  const M = PLACES[pl], [y, off] = M.rafts[k], [a, b] = M.river, q = (((t + off * 1000) % LOOP) + LOOP) % LOOP, far = b - a - RAFT.w, { wait, go } = RAFT; let u = 0, on = 0, v = 0;
  const ease = (z) => z * z * (3 - 2 * z), rate = (z) => 6 * z * (1 - z);
  if (q >= wait && q < wait + go) { const z = (q - wait) / go; u = ease(z); v = rate(z); on = -1; } else if (q >= wait + go && q < wait * 2 + go) { u = 1; on = 1; } else if (q >= wait * 2 + go) { const z = (q - wait * 2 - go) / go; u = 1 - ease(z); v = -rate(z); on = -1; }
  const left = q < wait ? wait - q : q < wait + go ? 0 : q < wait * 2 + go ? wait * 2 + go - q : 0;
  return { x: a + far * u, y: y - RAFT.h / 2, w: RAFT.w, h: RAFT.h, v: (v * far) / (go / 1000), on, left };
}
const rafts = (pl, t) => (PLACES[pl].rafts ? PLACES[pl].rafts.map((_, k) => raftAt(pl, k, t)) : []);
const onRaft = (L, x, y) => L.find((r) => x > r.x - 0.05 && x < r.x + r.w + 0.05 && y > r.y && y < r.y + r.h);

// ---------- 碰撞 ----------
/** 點到一段牆最近的向量：[dx, dy, 距離] */
function near(w, x, y) { const [a, b, c, d] = w, ux = c - a, uy = d - b, l = ux * ux + uy * uy, k = l ? cl(((x - a) * ux + (y - b) * uy) / l) : 0, dx = x - a - ux * k, dy = y - b - uy * k; return [dx, dy, hypot(dx, dy)]; }
/** 史萊姆撞東西：快過 HARD 才算撞到，會彈開 */
export const HARD = 2.3; const BOUNCE = 0.42, spring = (k, b) => (b < 0 ? (k > HARD ? BOUNCE : 0) : b);
/** 推出牆外。bounce：撞到時速度反彈多少，-1 是大力撞才彈。回傳撞上去的速度，沒碰到是 0 */
function block(w, o, r, bounce) {
  const R = w[4] + r, [dx, dy, d] = near(w, o.x, o.y); if (d >= R) return 0; const nx = d > 1e-4 ? dx / d : 1, ny = d > 1e-4 ? dy / d : 0; o.x += nx * (R - d); o.y += ny * (R - d);
  const k = -(o.u * nx + o.v * ny); if (k <= 0) return 0; const b = k * (1 + spring(k, bounce)); o.u += nx * b; o.v += ny * b; return k;
}
const DOOR = (d) => [...d, 0.3, 'door'];
/** 現在擋路的牆，包含關著的門 */
export const solids = (G) => { const M = PLACES[G.st]; return M.doors ? [...M.walls, ...M.doors.filter((_, i) => !G.op?.[i]).map(DOOR)] : M.walls; };
/** 在水裡嗎。pad 大於 0 是離水多近也算 */
export function inWater(G, x, y, L = rafts(G.st, G.tt), pad = 0) { const M = PLACES[G.st]; for (const p of M.pools) if (hypot(x - p[0], y - p[1]) < p[2] - 0.18 + pad) return true; return !!M.river && x > M.river[0] + 0.1 - pad && x < M.river[1] - 0.1 + pad && !onRaft(L, x, y); }

/** 腳下多滑：[推搖桿時多快跟上, 放開後多快停下來]，數字越小滑越遠。溜冰鞋到哪裡都停得住 */
const SLICK = { snow: [8.5, 3.4], dark: [6.5, 2.7], ice: [3.8, 1.9], skate: [14, 11] };
/** 肚子滑行：趴下去往前衝。撞到的企鵝會整排滑出去，撞牆會暈一下 */
export const DASH = 9.4, DASH_CD = 2600, DIZZY = 0.5, DRAG = { snow: 1, dark: 0.85, ice: 0.7 };
export function dash(s, dx, dy) { const l = hypot(dx, dy) || 1; s.sl = 1; s.u = (dx / l) * DASH; s.v = (dy / l) * DASH; }
/**
 * 史萊姆走一步。s：{ x, y, u, v, sl 趴著滑, dz 還要暈幾秒 }，(ix, iy) 是搖桿（長度 0 到 1）。G：{ st 地方, tt 這一關過了幾毫秒, op 開著的門 }。
 * 回傳有沒有掉進水裡；s.hit 是這一步撞牆的速度，沒撞到是 0
 */
export function walk(G, s, ix, iy, dt, tool) {
  const M = PLACES[G.st], on = M.ice ? 'ice' : M.dark ? 'dark' : 'snow', top = SPEED * (tool === 'skate' ? 1.28 : tool === 'belly' ? 0.92 : 1); if (s.dz > 0) { s.dz -= dt; ix = iy = 0; } const m = hypot(ix, iy);
  if (s.sl) { // 趴著滑：只能慢慢轉彎，往回推會煞車
    let sp = hypot(s.u, s.v), a = atan2(s.v, s.u), drag = DRAG[on]; if (m > 0.2) { let d = atan2(iy, ix) - a; while (d > PI) d -= TAU; while (d < -PI) d += TAU; if (abs(d) > 2) drag *= 2.6; else { const t = (tool === 'skate' ? 3.4 : 1.6) * dt; a += max(-t, min(t, d)); } }
    sp *= exp(-drag * dt); s.u = cos(a) * sp; s.v = sin(a) * sp; if (sp < 3.6) s.sl = 0;
  } else { const [go, stop] = SLICK[tool === 'skate' ? 'skate' : on], k = 1 - exp(-(stop + (go - stop) * min(1, m * 1.6)) * dt); s.u += (ix * top - s.u) * k; s.v += (iy * top - s.v) * k; if (!m && hypot(s.u, s.v) < 0.25) s.u = s.v = 0; }
  s.x += s.u * dt; s.y += s.v * dt;
  const L = rafts(G.st, G.tt), r = onRaft(L, s.x, s.y); if (r) { s.x += r.v * dt; if (r.on < 0) s.x = cl(s.x, r.x + 0.5, r.x + r.w - 0.5); }
  const b = tool === 'belly' ? 0.72 : BODY; s.hit = 0; for (const w of solids(G)) s.hit = max(s.hit, block(w, s, b * 0.85, -1)); s.hit = max(s.hit, edge(M, s, 0.55, -1)); if (s.sl && s.hit > 3.8) { s.sl = 0; s.dz = DIZZY; }
  return inWater(G, s.x, s.y, L);
}
/** 史萊姆互相撞到會彈開，大肚子比較重。S：其他人 [{ x, y, u, v, tool }]，m 是重量（省略就看技能）。各自只算自己這一半。回傳撞上去的速度 */
export function bump(s, S, tool, dt) {
  let hit = 0; const big = (t) => t === 'belly', R0 = big(tool) ? 0.62 : 0.43, m = big(tool) ? 1.8 : 1;
  for (const o of S) {
    const R = R0 + (o.r ?? (big(o.tool) ? 0.62 : 0.43)), ex = s.x - o.x, ey = s.y - o.y; if (ex > R || ex < -R || ey > R || ey < -R) continue; const d = hypot(ex, ey); if (d >= R || d < 0.02) continue;
    const nx = ex / d, ny = ey / d, w = o.m ?? (big(o.tool) ? 1.8 : 1), f = w / (m + w), q = min((R - d) * f, 2.4 * dt); s.x += nx * q; s.y += ny * q;
    const k = -((s.u - o.u) * nx + (s.v - o.v) * ny); if (k > 0) { const j = min(3.6, k * (1 + (k > HARD ? 0.5 : 0)) * f); s.u += nx * j; s.v += ny * j; hit = max(hit, k); }
  }
  return hit;
}
function edge(M, o, r, bounce) {
  const a = r, b = M.W - r, c = r + 0.55, d = M.H - r + 0.15; let hit = 0; const turn = (v, s) => { const k = -v * s; if (k <= 0) return v; hit = max(hit, k); return s * k * spring(k, bounce); };
  if (o.x < a) { o.x = a; o.u = turn(o.u, 1); } if (o.x > b) { o.x = b; o.u = turn(o.u, -1); } if (o.y < c) { o.y = c; o.v = turn(o.v, 1); } if (o.y > d) { o.y = d; o.v = turn(o.v, -1); } return hit;
}

const hash = (i, j) => { const v = sin(i * 127.1 + j * 311.7 + 7.3) * 43758.5453; return v - floor(v); };
/** 有人大叫：附近的企鵝嚇到，肚子貼地往外滑 */
export function scare(P, x, y, r, hit) {
  for (const p of P) { if (p.s > NAP || p.k === BRAT) { if (p.k !== BRAT || p.s !== FREE) continue; } let dx = p.x - x, dy = p.y - y; const d = hypot(dx, dy); if (d > r) continue; if (d < 0.05) { dx = 1; dy = 0; } const q = d || 1, f = (p.k === BIG ? 0.42 : p.k === BRAT ? 0.8 : 1) * (3.4 + 3.4 * (1 - d / r)); p.u = (dx / q) * f; p.v = (dy / q) * f; p.s = SLIP; hit?.(p); }
}

/**
 * 企鵝走一步（秒數固定 STEP）。P：企鵝陣列 { i 編號, k 種類, c 圍巾顏色, x, y, u, v, s 狀態 }。
 * S：史萊姆 [{ x, y, u, v, tool, lure 拿小魚乾引誘中 }]；seals：海豹 [{ x, y, s }]；
 * on：房主才給，{ home(p, exit), wrong(p), splash(p) }，手機預測時省略就只動位置。knock(p, s)：企鵝被趴著滑的史萊姆撞飛。
 */
export function step(G, P, S, now, seals = [], on = null, knock = null) {
  const M = PLACES[G.st], dt = STEP / 1000, L = rafts(G.st, G.tt), W = solids(G), A = P.filter((p) => p.s <= NAP), n = A.length, tick = floor(now / 1700), two = M.exits.length > 1;
  for (let a = 0; a < n; a++) {
    const p = A[a]; if (p.k === BRAT) { brat(G, p, S, now, W, L, dt); continue; } const sz = SIZE[p.k]; let dx = 0, dy = 0, fear = 0, lead = null;
    // 被史萊姆嚇到就往反方向走；走得越快、越靠近，跑得越快
    for (const s of S) {
      const ex = p.x - s.x, ey = p.y - s.y, d = hypot(ex, ey) || 0.01;
      if (s.lure && d < LURE) { if (!lead || d < lead[2]) lead = [-ex / d, -ey / d, d, 3.3]; continue; }
      if (p.k === CLINGY && p.s === FREE) { if (d < 6.5 && (!lead || d < lead[2])) lead = [-ex / d, -ey / d, d, 3.4]; continue; }
      const R = s.sl ? 1.3 : (s.tool === 'belly' ? 2.5 : 1.75) + 0.3 * hypot(s.u, s.v); /* 趴著滑過來的比較沒有防備 */ if (d > R) continue; const f = 1 - d / R; fear += f; const pw = (p.k === BIG ? 1.9 : 4.4) * f ** 0.75; dx += (ex / d) * pw; dy += (ey / d) * pw;
    }
    for (const s of seals) { if (s.s !== 1 && s.s !== 2) continue; const ex = p.x - s.x, ey = p.y - s.y, d = hypot(ex, ey) || 0.01; if (d < 2.6) { const f = 1 - d / 2.6; fear += f; dx += (ex / d) * 5 * f; dy += (ey / d) * 5 * f; } }
    if (p.s === NAP) { p.u *= 0.8; p.v *= 0.8; if (lead?.[3] === 3.3) p.s = FREE; } else if (p.s === SLIP) { const k = exp(-dt * (M.ice ? 0.75 : 1.5)); p.u *= k; p.v *= k; if (hypot(p.u, p.v) < 1.5) p.s = FREE; } else {
      // 跟著旁邊的企鵝走
      let cx = 0, cy = 0, vx = 0, vy = 0, m = 0; for (let b = 0; b < n; b++) { if (a === b) continue; const q = A[b], ex = q.x - p.x, ey = q.y - p.y; if (ex > 2.3 || ex < -2.3 || ey > 2.3 || ey < -2.3 || q.s === NAP || (two && q.c !== p.c)) continue; m++; cx += ex; cy += ey; vx += q.u; vy += q.v; }
      if (m && !lead) { const sp = hypot(vx, vy) / m; if (sp > 0.7) { const k = fear > 0 ? 0.3 : 0.34; dx += (vx / m) * k; dy += (vy / m) * k; } const k = fear > 0 ? 0.55 : 0.1; dx += (cx / m) * k; dy += (cy / m) * k; }
      if (lead) { const go = lead[2] > 1.15 ? lead[3] * cl((lead[2] - 1.1) * 1.4) : 0; dx = dx * 0.3 + lead[0] * go; dy = dy * 0.3 + lead[1] * go; }
      else if (fear < 0.02 && hash(p.i, tick) < 0.42) { const a2 = hash(p.i, tick + 99) * TAU; dx += cos(a2) * 0.6; dy += sin(a2) * 0.6; }
      if (L.length) { const q = onRaft(L, p.x, p.y); if (q?.on === 1) dx += 2.4; else if (!q && fear > 0) for (const f of L) if (!f.on && f.left > 500) { const ex = f.x + 1.6 - p.x, ey = f.y + f.h / 2 - p.y; if (ex > 0 && ex < 3.6 && abs(ey) < 2) { dx += 1.6; dy += ey * 1.3; } } } // 浮冰靠岸了會自己下船；被趕到停好的浮冰旁邊會自己跳上去
      if (two && fear > 0) dy += (p.c ? 1.5 : -1.5) * cl((p.x - 8) / 7) * (abs(p.y - M.exits[p.c][1]) > 0.8 ? 1 : 0); // 最後一關：大概認得自己家在哪一邊
      // 看得到家門口就自己走過去
      for (const e of M.exits) { if (e[3] != null && e[3] !== p.c) continue; const ex = e[0] + 0.3 - p.x, ey = e[1] - p.y, d = hypot(ex, ey); if (d < (two ? 4.6 : 3.3) && abs(ey) < e[2] + 0.6) { const k = 1.5 * max(0, 1 - d / 4.4) + 0.5; dx += (ex / d) * k; dy += (ey / d) * k; } }
      // 被逼到牆邊會沿著牆溜走，不會卡在角落
      if (fear > 0) { const Z = 0.95, pw = 2.6 + fear; if (p.x < Z) dx += (1 - p.x / Z) * pw; if (p.x > M.W - Z) dx -= (1 - (M.W - p.x) / Z) * pw; if (p.y < Z + 0.55) dy += (1 - (p.y - 0.55) / Z) * pw; if (p.y > M.H - Z + 0.1) dy -= (1 - (M.H + 0.1 - p.y) / Z) * pw; for (const w of W) { const [ex, ey, d] = near(w, p.x, p.y), q = 1 - (d - w[4]) / 0.8; if (q > 0 && d > 0.01) { dx += (ex / d) * q * pw * 0.8; dy += (ey / d) * q * pw * 0.8; } } }
      const sp = hypot(dx, dy), cap = p.k === BIG ? 3 : lead ? 3.4 : 3.7; if (sp > cap) { dx *= cap / sp; dy *= cap / sp; }
      // 怕水：不是被逼得很緊就會在水邊停下來
      if (fear < 1.7) { const l = hypot(dx, dy); if (l > 0.05) { const fx = p.x + (dx / l) * 0.75, fy = p.y + (dy / l) * 0.75; if (inWater(G, fx, fy, L, 0.12)) { const g = shore(G, p, L); const k = dx * g[0] + dy * g[1]; if (k < 0) { dx -= g[0] * k; dy -= g[1] * k; } dx += g[0] * 0.5; dy += g[1] * 0.5; } } }
      const k = 1 - exp(-dt * (M.ice ? 3.4 : 9)); p.u += (dx - p.u) * k; p.v += (dy - p.v) * k;
    }
    p.x += p.u * dt; p.y += p.v * dt; const r = onRaft(L, p.x, p.y); if (r) { p.x += r.v * dt; if (r.on < 0) p.x = cl(p.x, r.x + sz, r.x + r.w - sz); }
  }
  // 不會疊在一起；滑行的企鵝撞到別隻，別隻也會滑出去
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    const p = A[a], q = A[b], R = (SIZE[p.k] + SIZE[q.k]) * 0.95, ex = q.x - p.x, ey = q.y - p.y; if (ex > R || ex < -R || ey > R || ey < -R) continue; const d = hypot(ex, ey) || 0.01; if (d >= R) continue; const wp = p.k === BIG ? 0.15 : 0.5, wq = q.k === BIG ? 0.15 : 0.5, t = (R - d) / (wp + wq), nx = ex / d, ny = ey / d; p.x -= nx * t * wp; p.y -= ny * t * wp; q.x += nx * t * wq; q.y += ny * t * wq;
    for (const [f, g, m] of [[p, q, 1], [q, p, -1]]) if (f.s === SLIP && g.s !== SLIP && g.k !== BRAT) { const k = (f.u * nx + f.v * ny) * m; if (k > 2.6) { const z = g.k === BIG ? 0.3 : 0.85; g.u = nx * m * k * z; g.v = ny * m * k * z; f.u *= 0.78; f.v *= 0.78; if (hypot(g.u, g.v) > 1.6) g.s = SLIP; } }
  }
  for (const p of A) {
    const sz = SIZE[p.k], slip = p.s === SLIP; for (const s of S) {
      const wide = s.tool === 'belly', R = sz + (s.sl ? (wide ? 1 : 0.66) : wide ? 0.74 : 0.46), ex = p.x - s.x, ey = p.y - s.y, d = hypot(ex, ey) || 0.01;
      if (s.sl && d < R) { const sp = hypot(s.u, s.v), nx = s.u / sp, ny = s.v / sp; if (sp > 3.4 && p.u * nx + p.v * ny < sp * 0.9) { const ax = nx * 0.85 + (ex / d) * 0.4, ay = ny * 0.85 + (ey / d) * 0.4, l = hypot(ax, ay) || 1, f = max(7, min(7.7, sp * 1.1)) * (p.k === BIG ? 0.55 : p.k === BRAT ? 0.85 : 1); p.u = (ax / l) * f; p.v = (ay / l) * f; p.s = SLIP; knock?.(p, s); } continue; }
      if (d < R) { p.x += (ex / d) * (R - d); p.y += (ey / d) * (R - d); if (slip) { const k = (p.u * ex + p.v * ey) / d; if (k < 0) { p.u -= (ex / d) * k * 1.6; p.v -= (ey / d) * k * 1.6; } } }
    }
    for (const w of W) block(w, p, sz, slip ? 0.75 : 0); edge(M, p, sz + 0.1, slip ? 0.7 : 0);
    const e = M.exits.find((q) => p.x > q[0] - 0.35 && abs(p.y - q[1]) < q[2]);
    if (e && p.s !== NAP) { if (e[3] == null || p.k === BRAT || e[3] === p.c) { if (on) { p.s = HOME; on.home(p, e); } else { p.u = 2.5; } continue; } if (on) { p.s = WET; on.wrong(p); } continue; } // 走錯門，被丟回場中間
    if (inWater(G, p.x, p.y, L)) { if (on) { p.s = WET; on.splash(p); } else p.s = WET; }
  }
}
/** 離水最近的那一邊，指向岸上 */
function shore(G, p, L) { const M = PLACES[G.st]; let best = [0, 0], d0 = 9; for (const q of M.pools) { const ex = p.x - q[0], ey = p.y - q[1], d = hypot(ex, ey) || 0.01; if (d - q[2] < d0) { d0 = d - q[2]; best = [ex / d, ey / d]; } } if (M.river) { const r = onRaft(L, p.x, p.y); if (r) return [0, p.y < r.y + r.h / 2 ? 1 : -1].map((v, i) => (i && min(p.y - r.y, r.y + r.h - p.y) < 0.9 ? v : 0)); return [p.x < (M.river[0] + M.river[1]) / 2 ? -1 : 1, 0]; } return best; }

/** 皮蛋：跑得比史萊姆快，會挑空的地方鑽，跑一陣子會喘 */
function brat(G, p, S, now, W, L, dt) {
  const M = PLACES[G.st]; if (p.s === SLIP) { const k = exp(-dt * 1.8); p.u *= k; p.v *= k; if (hypot(p.u, p.v) < 1.6) { p.s = FREE; p.e = min(p.e ?? 1, 0.25); } p.x += p.u * dt; p.y += p.v * dt; return; }
  let close = 99; for (const s of S) close = min(close, hypot(p.x - s.x, p.y - s.y)); p.e ??= 1; const run = close < 4.3 && !p.z; p.e = cl(p.e + (run ? -dt / 3.6 : dt / 2)); if (p.e <= 0) p.z = 1; if (p.z && p.e > 0.75) p.z = 0;
  let bx = 0, by = 0, best = -1e9; const fast = p.z ? 2.1 : 5.3;
  if (close < 4.6) for (let i = 0; i < 16; i++) { // 往十六個方向看一步，挑離大家最遠、又不會撞牆的
    const a = (i / 16) * TAU, ux = cos(a), uy = sin(a), R = p.z ? 0.9 : 1.9, x = p.x + ux * R, y = p.y + uy * R; if (x < 0.5 || x > M.W - 1.4 || y < 1.1 || y > M.H - 0.5) continue; let sc = 0, hit = 0; for (const w of W) if (near(w, x, y)[2] < w[4] + 0.45 || near(w, p.x + ux * R * 0.5, p.y + uy * R * 0.5)[2] < w[4] + 0.4) { hit = 1; break; } if (hit) continue;
    for (const s of S) { const d = hypot(x - s.x, y - s.y); sc -= 6 / (d * d + 0.25); } const mid = min(x, M.W - x, 5) * 0.1 + min(y - 0.5, M.H - y, 4) * 0.14; sc += mid + (ux * p.u + uy * p.v) * 0.045; if (sc > best) { best = sc; bx = ux; by = uy; }
  } else if (hash(p.i, floor(now / 900)) < 0.5) { const a = hash(3, floor(now / 900)) * TAU; bx = cos(a) * 0.3; by = sin(a) * 0.3; }
  const k = 1 - exp(-dt * 8); p.u += (bx * fast - p.u) * k; p.v += (by * fast - p.v) * k; p.x += p.u * dt; p.y += p.v * dt;
}

// ---------- 壓縮位置 ----------
const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', IDX = Object.fromEntries([...AB].map((c, i) => [c, i])), two = (v) => { const q = cl(Math.round(v * 100), 0, 4095); return AB[q >> 6] + AB[q & 63]; }, one = (v) => AB[cl(Math.round((v + 8) * 4), 0, 63)];
/** 一隻企鵝 7 個字：位置、速度、狀態。皮蛋喘氣時狀態加 8 */
export const pack = (P) => P.map((p) => two(p.x) + two(p.y) + one(p.u) + one(p.v) + AB[p.s + (p.z ? 8 : 0)]).join('');
/** 解開成 [{ x, y, u, v, s, z }]；種類和顏色由 kinds 補上 */
export const unpack = (t, kinds) => { const o = []; for (let i = 0; i * 7 < t.length; i++) { const c = (j) => IDX[t[i * 7 + j]], k = kinds[i]; if (!k) break; const s = c(6); o.push({ i: k[0], k: k[1], c: k[2], x: (c(0) * 64 + c(1)) / 100, y: (c(2) * 64 + c(3)) / 100, u: c(4) / 4 - 8, v: c(5) / 4 - 8, s: s & 7, z: s >> 3, e: s >> 3 ? 0.3 : 0.7 }); } return o; };

// ---------- 路線：每一格到門口還有多遠。電腦成員用它知道要往哪裡趕 ----------
const G0 = 0.5, flows = new Map();
/** 從 goals（[x, y] 陣列）往外算的距離圖。raft：把浮冰的航道當成能走；pad：離牆和水多遠 */
export function field(pl, goals, pad = 0.42) {
  const M = PLACES[pl], w = Math.ceil(M.W / G0), h = Math.ceil(M.H / G0), D = new Float32Array(w * h).fill(1e9), ok = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = (i + 0.5) * G0, y = (j + 0.5) * G0; if (y < 0.8) continue; let free = 1; for (const q of M.walls) if (near(q, x, y)[2] < q[4] + pad) free = 0; for (const q of M.pools) if (hypot(x - q[0], y - q[1]) < q[2] + pad * 0.5) free = 0; if (M.river && x > M.river[0] && x < M.river[1] && !M.rafts.some(([ry]) => abs(y - ry) < RAFT.h / 2 - 0.5)) free = 0; ok[j * w + i] = free; }
  const q = []; for (const [x, y] of goals) { const i = cl(floor(x / G0), 0, w - 1), j = cl(floor(y / G0), 0, h - 1); D[j * w + i] = 0; q.push(j * w + i); }
  for (let n = 0; n < q.length; n++) { const a = q[n], i = a % w, j = (a - i) / w; for (const [dx, dy, c] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]]) { const x = i + dx, y = j + dy, b = y * w + x; if (x < 0 || y < 0 || x >= w || y >= h || !ok[b] || (dx && dy && (!ok[j * w + x] || !ok[y * w + i]))) continue; if (D[a] + c < D[b] - 0.01) { D[b] = D[a] + c; q.push(b); } } }
  return { D, w, h };
}
/** 在 (x, y) 該往哪走：[dx, dy, 還有幾格遠] */
export function flow(F, x, y) {
  const i = cl(floor(x / G0), 0, F.w - 1), j = cl(floor(y / G0), 0, F.h - 1); let b = [0, 0], d = F.D[j * F.w + i]; const d0 = d;
  for (let r = 1; r <= 3 && (!b[0] && !b[1]); r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = i + dx, Y = j + dy; if ((!dx && !dy) || X < 0 || Y < 0 || X >= F.w || Y >= F.h) continue; const v = F.D[Y * F.w + X] + (d0 > 1e8 ? hypot(dx, dy) * 1.5 : 0); if (v < d) { d = v; b = [dx, dy]; } }
  const l = hypot(...b) || 1; return [b[0] / l, b[1] / l, min(d0, d + 1) * G0];
}
/** 到門口的路線圖，c 是圍巾顏色（最後一關兩個門） */
export function toExit(pl, c) { const M = PLACES[pl], k = pl + '/' + (M.exits.length > 1 ? c : 0); let F = flows.get(k); if (!F) flows.set(k, (F = field(pl, M.exits.filter((e) => e[3] == null || e[3] === c).flatMap(([x, y]) => [[x, y], [x, y - 0.5], [x, y + 0.5]]), 0.5))); return F; }
