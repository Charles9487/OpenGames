// 史萊姆打群架：怎麼走、怎麼跳、打到誰，手機和電腦玩家共用這一份。純計算，不碰畫面。
// 座標：x 左右、y 前後（0 靠牆，DEEP 靠近鏡頭）、z 離地多高，一格大約是一隻史萊姆寬。
// 誰說了算：近的拳腳由出手的人判定（一碰到就有反應）；飛過來的東西、垃圾車、里長由被打的人判定（看起來閃開了就是閃開了）。
const { abs, max, min, hypot, sign, sin, PI, floor } = Math, clamp = (v, a, b) => max(a, min(b, v));
export const DEEP = 4, HP = 100, EN = 100, REGEN = 6, WALK = 3.7, RUN = 5.9, JUMP = 9.4, GRAV = 27, FLYG = 18, FLYZ = 6.2;
export const wide = (n) => (n <= 3 ? 15 : n <= 6 ? 19 : n <= 10 ? 24 : 30);

/** 出招：ms 整個動作多久、at 第幾毫秒開始打得到、on 打得到的時間多長、r 打多遠、dmg 扣多少血、k 打到會怎樣、f 飛多遠 */
export const HIT = {
  p1: { ms: 300, at: 80, on: 120, r: 1.3, dmg: 5, k: 'jab' }, p2: { ms: 300, at: 80, on: 120, r: 1.3, dmg: 5, k: 'jab' }, p3: { ms: 380, at: 100, on: 130, r: 1.4, dmg: 7, k: 'jab' },
  dash: { ms: 520, at: 20, on: 330, r: 1.05, dmg: 10, k: 'fly', f: 6.5 }, air: { ms: 900, at: 30, on: 700, r: 1.1, dmg: 9, k: 'fly', f: 5 },
  chair: { ms: 430, at: 130, on: 130, r: 1.75, dmg: 13, k: 'fly', f: 7, all: 1 }, broom: { ms: 480, at: 140, on: 150, r: 2.3, dmg: 10, k: 'fly', f: 5.5, all: 1 },
  // 絕招。round 前後左右都打得到、turn 往兩邊撞開、every 每隔多久再打一次、fin 從第幾毫秒起換成最後一下（last）、of 屬於哪一招
  roll: { ms: 950, at: 60, on: 850, r: 0.9, dmg: 15, k: 'fly', f: 7.5, all: 1, turn: 1 }, ice: { ms: 620, at: 170, on: 260, r: 2.8, dmg: 7, k: 'ice', all: 1, cone: 1 }, zap: { ms: 480, at: 90, on: 200, r: 2, dmg: 9, k: 'fly', f: 8, round: 1, all: 1 },
  slam: { ms: 420, at: 0, on: 130, r: 2.2, dmg: 14, k: 'fly', f: 6, round: 1, all: 1 }, comet: { ms: 420, at: 0, on: 140, r: 2, dmg: 16, k: 'burn', round: 1, all: 1 }, burst: { ms: 620, at: 230, on: 220, r: 2.9, dmg: 14, k: 'fly', f: 9.5, round: 1, all: 1 }, steam: { ms: 640, at: 220, on: 260, r: 2.6, dmg: 11, k: 'burn', round: 1, all: 1 },
  upper: { ms: 800, at: 20, on: 300, r: 1.45, dmg: 18, k: 'up', f: 3.2, all: 1 }, iai: { ms: 430, at: 30, on: 310, r: 1, dmg: 17, k: 'fly', f: 7, all: 1, turn: 1 }, blink: { ms: 420, at: 110, on: 150, r: 1.4, dmg: 16, k: 'fly', f: 7.5, all: 1 }, ram: { ms: 820, at: 120, on: 660, r: 1.05, dmg: 13, k: 'fly', f: 10, all: 1 },
  combo: { ms: 1000, at: 70, on: 870, r: 1.5, dmg: 4, k: 'stag', all: 1, every: 140, fin: 780, last: 'comboz' }, comboz: { at: 790, on: 160, r: 1.5, dmg: 9, k: 'fly', f: 9, all: 1, of: 'combo' },
  spin: { ms: 1100, at: 60, on: 980, r: 1.8, dmg: 5, k: 'stag', round: 1, all: 1, every: 230, fin: 890, last: 'spinz' }, spinz: { at: 900, on: 160, r: 1.9, dmg: 7, k: 'fly', f: 7.5, round: 1, all: 1, of: 'spin' },
  drill: { ms: 900, at: 50, on: 790, r: 1.15, dmg: 4, k: 'stag', round: 1, all: 1, every: 125, fin: 720, last: 'drillz' }, drillz: { at: 730, on: 150, r: 1.35, dmg: 8, k: 'up', f: 4, round: 1, all: 1, of: 'drill' },
};
export const ITEM = {
  chair: { n: '塑膠椅', use: 'swing', left: 4 }, broom: { n: '掃把', use: 'swing', left: 6 },
  melon: { n: '西瓜', use: 'throw', dmg: 18, v: 11.5, up: 2.3, f: 7 }, crate: { n: '木箱', use: 'throw', dmg: 22, v: 9.5, up: 3.2, f: 8, slow: 0.68 },
  slip: { n: '藍白拖', use: 'throw', dmg: 9, left: 5, f: 5 }, bang: { n: '鞭炮', use: 'throw', dmg: 0, v: 9, up: 3, f: 0 },
  boba: { n: '珍珠奶茶', use: 'drink' }, soda: { n: '汽水', use: 'drink' }, bucket: { n: '炸雞桶', use: 'throw', dmg: 6, v: 8.5, up: 3.6, f: 4, slow: 0.82 },
};
/** 飛出去的招：v 每秒幾格、ms 飛多久、r 和 w 打得到的左右和前後範圍、all 穿過去繼續打下一個（打不回去）、turn 會追人、grow 越滾越大、loop 飛出去幾格再飛回來 */
export const SHOT = {
  wave: { v: 13, ms: 900, dmg: 7, k: 'jab', r: 0.75, w: 0.62 }, big: { v: 6.6, ms: 2100, dmg: 17, k: 'fly', f: 10, r: 1.35, w: 1.05, all: 1 }, home: { v: 7.6, ms: 2500, dmg: 11, k: 'fly', f: 6, r: 0.75, w: 0.62, turn: 1 }, storm: { v: 4.6, ms: 2600, dmg: 13, k: 'up', f: 3, r: 1.05, w: 0.85, all: 1 },
  rocket: { v: 14, ms: 850, dmg: 11, k: 'burn', r: 0.75, w: 0.62 }, snow: { v: 7.6, ms: 1700, dmg: 9, k: 'fly', f: 7, r: 0.85, w: 0.7, all: 1, grow: 1 }, arrow: { v: 19, ms: 900, dmg: 9, k: 'jab', r: 0.75, w: 0.6 }, fan: { v: 13, ms: 480, dmg: 10, k: 'fly', f: 4.5, r: 0.65, w: 0.55 },
  bolt: { v: 18, ms: 900, dmg: 16, k: 'fly', f: 8, r: 0.85, w: 0.7 }, star: { v: 15, ms: 800, dmg: 9, k: 'jab', r: 0.7, w: 0.55 }, twin: { v: 11, ms: 1100, dmg: 12, k: 'fly', f: 6, r: 0.75, w: 0.6, all: 1 }, needle: { v: 12, ms: 800, dmg: 6, k: 'dizzy', r: 0.75, w: 0.62 }, lid: { v: 0, ms: 1250, dmg: 10, k: 'fly', f: 6, r: 0.85, w: 0.7, all: 1, loop: 7 },
};
/** 一整排從腳下往前炸開：n 幾根、gap 隔多遠、at 第一根多久後、step 每根差多久。sky 從天上掉下來 */
export const ROW = {
  wall: { n: 7, gap: 1.05, at: 170, step: 75, r: 0.9, dmg: 14, k: 'burn', f: 0 }, pillar: { n: 6, gap: 1.2, at: 190, step: 90, r: 0.9, dmg: 13, k: 'up', f: 2.5 }, rain: { n: 6, gap: 1.05, at: 330, step: 95, r: 0.85, dmg: 11, k: 'fly', f: 5, sky: 1 },
};
/** 絕招。cost 用掉多少能量、ms 動作多久（HIT 有寫的看 HIT）、shot 射出什麼和往前後偏多少、big 放的時候畫面會一閃 */
export const SKILL = {
  rocket: { n: '沖天炮', d: '打中會燒起來', cost: 20, ms: 340, shot: [['rocket', 0]] }, comet: { n: '火箭頭槌', d: '飛出去，落地爆炸', cost: 30 }, wall: { n: '一整排火', d: '火一路往前燒過去', cost: 45, ms: 560, big: 1 },
  snow: { n: '滾雪球', d: '越滾越大，一路撞人', cost: 24, ms: 420, shot: [['snow', 0]] }, pillar: { n: '冰柱炸開', d: '冰柱一路從地上冒出來', cost: 45, ms: 560, big: 1 }, ice: { n: '吹冷氣', d: '凍成冰塊，可以搬起來丟', cost: 38 },
  wave: { n: '氣功波', d: '最省力，可以連發', cost: 13, ms: 270, shot: [['wave', 0]] }, burst: { n: '氣場全開', d: '把四周的人全部震飛', cost: 42, big: 1 }, big: { n: '超大氣功', d: '又大又慢，穿過所有人', cost: 50, ms: 680, shot: [['big', 0]], big: 1 },
  iai: { n: '拔刀衝', d: '衝過去，砍飛一排', cost: 24 }, rain: { n: '劍雨', d: '前面掉下一排大竹劍', cost: 45, ms: 560, big: 1 }, spin: { n: '旋風斬', d: '邊轉邊走，連續砍', cost: 40 },
  arrow: { n: '快箭', d: '飛最遠，可以連發', cost: 13, ms: 260, shot: [['arrow', 0]] }, fan: { n: '五箭齊發', d: '一次射五支', cost: 32, ms: 420, shot: [-4, -2, 0, 2, 4].map((v) => ['fan', v]) }, back: { n: '後跳射', d: '往後跳，射飛追你的人', cost: 28, ms: 460, shot: [['bolt', 0]] },
  star: { n: '三支飛鏢', d: '一次飛出三支', cost: 22, ms: 300, shot: [-1.7, 0, 1.7].map((v) => ['star', v]) }, blink: { n: '閃到背後', d: '瞬間移動，再撞一下', cost: 28 }, twin: { n: '分身術', d: '五個分身一起衝過去', cost: 46, ms: 520, shot: [-3, -1.5, 0, 1.5, 3].map((v) => ['twin', v]), big: 1 },
  combo: { n: '連環撞', d: '連撞好幾下再撞飛', cost: 28 }, upper: { n: '升天頂', d: '把人頂上天', cost: 30 }, roll: { n: '打滾', d: '變成球，一路撞飛人', cost: 38 },
  needle: { n: '打針', d: '打中會頭暈', cost: 28, ms: 360, shot: [['needle', 0]] }, heal: { n: '補血', d: '自己和旁邊的隊友補血', cost: 50, ms: 620, big: 1 }, zap: { n: '電擊', d: '彈開旁邊的人，被打時也能用', cost: 50 },
  drill: { n: '陀螺衝', d: '轉著往前鑽，連續打', cost: 28 }, home: { n: '追人陀螺', d: '會自己轉彎追人', cost: 30, ms: 380, shot: [['home', 0]] }, storm: { n: '龍捲風', d: '把人捲上天', cost: 46, ms: 560, shot: [['storm', 0]], big: 1 },
  ram: { n: '鐵甲衝撞', d: '往前衝，撞得最遠', cost: 28 }, lid: { n: '鍋蓋飛盤', d: '飛出去還會飛回來', cost: 26, ms: 400, shot: [['lid', 0]] }, steam: { n: '蒸氣爆發', d: '燙到四周的人', cost: 44, big: 1 },
  slam: { n: '泰山壓頂', d: '跳起來按「絕招」，大家都會', cost: 35 },
};
/** 角色：t 打法、mv [直接按, 往上推再按, 往下推再按]、c 代表色、slow 走路快慢、hard 被打扣多少（1 是一般）、firm 輕輕打不會被打斷 */
export const ROLE = {
  champ: { n: '小拳手', t: '拳擊', d: '貼身連打，把人打上天', c: '#ff5563', mv: ['combo', 'upper', 'roll'] }, chi: { n: '氣功師', t: '氣功', d: '站遠遠的一直發氣功', c: '#ffc92e', mv: ['wave', 'burst', 'big'] },
  top: { n: '陀螺', t: '旋轉', d: '一直轉，把人捲上天', c: '#ff8f3c', mv: ['drill', 'home', 'storm'] }, blade: { n: '竹劍客', t: '劍', d: '衝得快，一次砍一排', c: '#8fdc4a', mv: ['iai', 'rain', 'spin'] },
  bow: { n: '神射手', t: '弓箭', d: '邊退邊射，不讓人靠近', c: '#35b87a', mv: ['arrow', 'fan', 'back'] }, ninja: { n: '忍者', t: '忍術', d: '神出鬼沒，從背後偷襲', c: '#a07bff', mv: ['star', 'blink', 'twin'] },
  pot: { n: '電鍋', t: '盔甲', d: '很耐打，可是走得慢', c: '#9fb4cf', mv: ['ram', 'lid', 'steam'], slow: 0.86, hard: 1.04, firm: 1 }, doc: { n: '小神醫', t: '補血', d: '幫自己和隊友補血', c: '#3fd9b0', mv: ['needle', 'heal', 'zap'] },
  chili: { n: '小辣椒', t: '火', d: '放火、衝進人群爆炸', c: '#ff6a2e', mv: ['rocket', 'comet', 'wall'] }, frost: { n: '剉冰', t: '冰', d: '把人凍住，再搬起來丟', c: '#5fc8ff', mv: ['snow', 'pillar', 'ice'] },
};
export const mvOf = (p) => ROLE[p?.role]?.mv || [], can = (p, m) => m === 'slam' || mvOf(p).includes(m);
/** 搖桿推到哪邊，按「絕招」會用第幾招：0 直接按、1 往上、2 往下 */
export const slot = (x = 0, y = 0) => (abs(y) > 0.5 && abs(y) > abs(x) * 1.15 ? (y < 0 ? 1 : 2) : 0);
export const SLIP = { ms: 1150, r: 6.6 }, TRUCK = { warn: 2600, v: 13, half: 1.9, pad: 7 }, SHOUT = { ms: 1250, r: 9 };
/** 動作的編號，傳給別人用 */
export const ACTS = ['idle', 'walk', 'run', 'jump', 'p1', 'p2', 'p3', 'dash', 'air', 'swing', 'throw', 'held', 'stag', 'fly', 'down', 'dizzy', 'cast', 'drink', 'ice', 'burn', 'ko', 'grab', 'pick'];
const SK = Object.keys(SKILL), A = Object.fromEntries(ACTS.map((k, i) => [k, i]));

// ---------- 大家算出來都一樣的東西 ----------
/** 能走的左右範圍。最後一關看熱鬧的人會圍過來 */
export const bounds = (g, t) => { if (g.seg !== 3 || g.phase !== 'play') return [0.5, g.w - 0.5]; const k = clamp((t - g.t0 - (g.free ? 130000 : 30000)) / 45000, 0, 1) * g.w * 0.27; return [0.5 + k, g.w - 0.5 - k]; };
/** 能量會自己回，血越少回得越快，快輸的人才有機會翻盤。改血之前要先把能量算好存起來 */
export const energy = (p, t) => min(EN, p.en + (max(0, t - p.et) / 1000) * REGEN * (1.9 - (0.9 * p.hp) / HP));
export const foe = (g, a, b) => a !== b && (a === 'boss' || b === 'boss' || (g.seg !== 2 && g.side[a] !== g.side[b]));
/** 魔王。at 在哪個場景、mv 會哪幾招、row 一整排的是什麼、shot 射什麼、hp 血量倍數 */
export const BOSSES = [
  { n: '里長', at: 2, mv: ['aim', 'inhale', 'wind'], hp: 0.85, d: '他衝過來就閃開，撞到牆會頭暈，那時候打最痛。' },
  { n: '火鍋大王', at: 1, mv: ['leap', 'row', 'drop', 'spit'], row: 'wall', shot: 'rocket', hp: 1, d: '地上變紅就快跑。他跳下來的那一圈，要跳起來躲。' },
  { n: '雪山大王', at: 3, mv: ['leap', 'row', 'drop', 'spit'], row: 'pillar', shot: 'snow', hp: 1.15, d: '他丟的雪球可以打回去。落地以後會頭暈，趁現在打。' },
];
/** 丟出去的東西飛多久才落地 */
export const airtime = (k, z = 1.1) => (k === 'slip' ? SLIP.ms : ((ITEM[k].up + Math.sqrt(ITEM[k].up ** 2 + 2 * 14 * z)) / 14) * 1000);
/** 丟出去的東西現在在哪 [x, y, z]。home：藍白拖要飛回去的人在哪 */
export function itemAt(g, it, t, home) {
  const f = it.fl, s = clamp((t - f.t) / 1000, 0, airtime(it.k, f.z) / 1000); let x, y, z;
  if (it.k === 'slip') { const k = s / (SLIP.ms / 1000), q = sin(k * PI), b = home && k > 0.5 ? (k - 0.5) * 2 : 0; x = f.x + f.d * SLIP.r * q; y = f.y + f.vy * q; if (b) { x += (home[0] - f.x) * b; y += (home[1] - f.y) * b; } z = 0.55; } else { const I = ITEM[it.k]; x = f.x + f.d * I.v * s; y = f.y + f.vy * s; z = max(0, f.z + I.up * s - 7 * s * s); }
  return [clamp(x, 0.2, g.w - 0.2), clamp(y, 0, DEEP), z];
}
/** 飛出去的招現在在哪 [x, y, z, 變大幾倍]。b 是什麼時候射出來的，t 是最後一次轉彎的時間 */
export const firm = (o) => SHOT[o.k].all && o.by !== 'boss'; // 打不回去的招；魔王丟的都打得回去
export const shotAt = (o, t) => { const S = SHOT[o.k], s = clamp(min(t, o.b + S.ms) - o.t, 0, S.ms) / 1000; return [S.loop ? o.x + o.d * S.loop * sin((s * 1000 * PI) / S.ms) : o.x + (o.vx ?? o.d * S.v) * s, clamp(o.y + o.vy * s, 0, DEEP), max(0.35, o.z - s * 0.9), S.grow ? 0.75 + 0.95 * clamp((t - o.b) / S.ms, 0, 1) : 1]; };
export const flying = (o, t) => t >= o.t && t < o.b + SHOT[o.k].ms;
/** 這一招會射出什麼。房主照這個放，出手的手機也先照這個畫 */
export const spawn = (m, a, by) => (SKILL[m]?.shot || []).map(([k, v]) => ({ k, by, x: a.x + a.d * 0.5, y: a.y, z: clamp(a.z, 0.5, 2.6), d: a.d, vy: clamp(a.vy + v, -5.5, 5.5), t: a.at + 60, b: a.at + 60 }));
/** 垃圾車：車頭中心的 x，還沒來或開走了是 null */
export const truckX = (g, t) => { const k = g.truck, s = k && (t - k.t - TRUCK.warn) / 1000; if (!k || s < 0) return null; const far = g.w + TRUCK.pad * 2, d = s * TRUCK.v; return d > far ? null : k.d > 0 ? d - TRUCK.pad : g.w + TRUCK.pad - d; };
export const TRUCKMS = (w) => TRUCK.warn + ((w + TRUCK.pad * 2) / TRUCK.v) * 1000;
export const inLane = (lane, y) => (lane ? y > DEEP / 2 - 0.1 : y < DEEP / 2 + 0.1);
/** 里長現在在哪 [x, y] */
export const bossAt = (b, t) => { const k = clamp((t - b.t0) / max(1, b.t1 - b.t0), 0, 1); return b.tx == null ? [b.x, b.y] : [b.x + (b.tx - b.x) * k, b.y + (b.ty - b.y) * k]; };
export const ringR = (b, t) => ((t - b.t0) / SHOUT.ms) * SHOUT.r;
/** 被打飛的路線：過了 s 秒，離原地多遠、多高。自己飛和在別人手機上先演都用這個 */
export const lift = (k) => ({ toss: 3.4, ko: 7.4, up: 10.2 })[k] ?? FLYZ;
export const arc = (h, s) => { const z0 = h.k === 'toss' ? 1.15 : 0.05, vz = lift(h.k), T = (vz + Math.sqrt(vz * vz + 2 * FLYG * z0)) / FLYG, q = min(s, T); return { dx: h.d * h.f * q, dy: (h.vy || 0) * q, z: max(0, z0 + vz * q - (FLYG / 2) * q * q), T }; };

const near = (a, b, dx, dy, dz = 1.1) => abs(a[0] - b[0]) < dx && abs(a[1] - b[1]) < dy && abs((a[2] || 0) - (b[2] || 0)) < dz;
/** 這一刻什麼東西打到我。回傳要告訴房主的動作。pos(id) 是別人在哪；only 只看飛行物（接東西用） */
export function danger(g, id, me, t, pos, only) {
  const M = [me.x, me.y, me.z];
  for (const it of Object.values(g.it)) { const f = it.fl; if (!f || f.by === id || t < f.t + 30 || it.k === 'bang' && !only || (f.by !== 'boss' && !foe(g, f.by, id))) continue; if (near(M, itemAt(g, it, t, it.k === 'slip' && pos(f.by)), only ? 1.5 : 0.8, only ? 0.95 : 0.66, 1)) return { k: 'ouch', i: it.id, key: 'i' + it.id + '/' + f.t }; }
  if (only) return null;
  for (const o of g.sp) if (o.by !== id && foe(g, o.by, id) && flying(o, t)) { const S = SHOT[o.k], q = shotAt(o, t); if (!o.hit?.[id] && near(M, q, S.r * q[3], S.w * q[3], 1.1 * q[3])) return { k: 'ouch', s: o.id, key: 's' + o.id }; }
  for (const o of g.boom) if (!(o.s && !foe(g, o.by, id)) && t >= o.t && t < o.t + 260 && hypot(me.x - o.x, (me.y - o.y) * 1.25) < o.r && me.z < 2.2) return { k: 'ouch', m: o.id, d: sign(me.x - o.x) || 1, key: 'm' + o.id };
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
    for (const k of ['hit', 'jump', 'sp']) if (I[k]) { this.want = { k, t: now, i: I.i ?? slot(I.x, I.y) }; if (k === 'hit') this.tap = now; } if (this.want && now - this.want.t > 220) this.want = null;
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
    if (!loose && this.want?.k === 'sp' && !out && !froze && !hot && this.a === 'stag' && mvOf(P).includes('zap') && this.cast(e, 'zap', I)) this.want = null; // 被打的時候也能放電
    if (loose) this.control(e, I);
    // ---- 移動 ----
    let sx = 0, sy = 0; const h = this.hold(g, now), slow = (ROLE[P.role]?.slow || 1) * (this.car(g, now) ? 0.72 : h ? ITEM[h.k].slow || 1 : 1), m = hypot(I.x || 0, I.y || 0), on = m > 0.22;
    if (loose && (!this.busy(now) || this.air)) {
      if (on) { const k = min(1, m * 1.15) / m, r = this.running(now) && !this.car(g, now) ? RUN : WALK; sx = I.x * k * r * slow; sy = I.y * k * WALK * 0.78 * slow; if (abs(I.x) > 0.2) this.d = sign(I.x); this.mv = true; }
      const s = abs(I.x || 0) > 0.8 ? sign(I.x) : 0; if (s !== this.rd) { this.rd = s; this.run = now; }
      if (!this.air) { const a = on ? (this.running(now) && !this.car(g, now) ? 'run' : 'walk') : 'idle'; if (this.a !== a) { this.a = a; this.t = now; } }
      if (this.air && this.a !== 'jump') { sx *= 0.4; sy *= 0.4; }
    } else if (loose) this.rd = 0;
    if (hot) { const s = floor(now / 430) % 2 ? 1 : -1; this.d = s; sx = s * 5.2; sy = (I.y || 0) * 2.4 + sin(now / 130) * 1.3; this.mv = true; }
    if (this.skill && this.a === 'cast' && this.busy(now)) { const m = this.skill.m, q = (now - this.t) / 1000; if (m === 'roll') { sx = this.d * 9; sy = (I.y || 0) * 2.6; } else if (m === 'comet' && this.air) sx = this.d * 6.6; else if (m === 'ram') { sx = q < 0.12 ? -this.d : this.d * 10.5 * (1 - max(0, q - 0.55) * 2.5); sy = (I.y || 0) * 1.2; } else if (m === 'drill') { sx = this.d * 5.6; sy = (I.y || 0) * 2.2; } else if (m === 'iai') sx = q < 0.3 ? this.d * 17 * (1 - (q / 0.3) ** 2 * 0.8) : 0; else if (m === 'combo') sx = this.d * 2.5; else if (m === 'upper') sx = q < 0.3 ? this.d * 3.2 : 0; else if (m === 'spin') { sx = (I.x || 0) * WALK * 0.85; sy = (I.y || 0) * WALK * 0.6; } else if (m === 'back' && this.air) sx = -this.d * 8; } if (this.a === 'dash') { const q = clamp((now - this.t) / 430, 0, 1); sx = this.d * 8.4 * (1 - q * q); } if (this.a === 'air') sx = this.d * 6.2;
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
    if (w.k === 'sp' && !this.busy(now) && !this.car(g, now)) { const m = this.air ? 'slam' : mvOf(P)[w.i] || mvOf(P)[0]; if (this.cast(e, m, I)) this.want = null; return; }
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
  face(e, r, deep = 1.15, side = 0) {
    const { g, now } = e; let best = null, bd = 9; const see = (o, w = 0) => { const dx = o[0] - this.x, dy = o[1] - this.y; if (abs(dx) > r + w || abs(dy) > deep + w * 0.5 || (side && sign(dx) !== side)) return; const u = abs(dx) + abs(dy) * 1.4 + (sign(dx) === this.d ? 0 : 0.8); if (u < bd) { bd = u; best = [dx, dy, w]; } };
    for (const q of g.ps) { const Q = g.P[q]; if (foe(g, this.id, q) && Q?.st === 'ok' && !Q.up && !(now < Q.inv)) { const o = e.pos(q); if (o) see(o); } } if (g.boss && g.boss.hp > 0) see(bossAt(g.boss, now), 1);
    this.pull = null; if (!best) return; this.d = sign(best[0]) || this.d; const gap = abs(best[0]) - best[2] - 0.85; this.pull = { t: now + 120, x: this.d * clamp(gap, -0.3, 0.7) / 0.12, y: clamp(best[1], -0.55, 0.55) / 0.12 };
  }
  /** 丟東西時，前後方向自動瞄準那一邊最近的人。回傳前後的速度 */
  aim(e, v) { const { g, now } = e; let best = null, bd = 1e9; const see = (o) => { const dx = (o[0] - this.x) * this.d, dy = o[1] - this.y; if (dx > 0.4 && dx < 9 && abs(dy) < dx * 0.8 + 0.5 && dx + abs(dy) * 2 < bd) { bd = dx + abs(dy) * 2; best = [dx, dy]; } }; const c = this.car(g, now); for (const q of g.ps) if (q !== c && foe(g, this.id, q) && g.P[q]?.st === 'ok') { const o = e.pos(q); if (o) see(o); } if (g.boss && g.boss.hp > 0) see(bossAt(g.boss, now)); return best ? clamp(best[1] / (best[0] / v), -5, 5) : 0; }

  /** 用絕招。搖桿有往左右推就照那邊，沒推就自動轉向最近的人 */
  cast(e, m, I = {}) {
    const { g, now } = e, P = g.P[this.id], S = SKILL[m], shot = S?.shot, side = abs(I.x || 0) > 0.35 ? sign(I.x) : 0; if (!S || !can(P, m)) return false; if (energy(P, now) < S.cost || this.hold(g, now)?.k === 'bucket' || now < this.kick) { if (now >= this.kick && (now > this.no || !this.no)) { this.no = now + 500; e.fx?.('empty'); } return false; }
    const ms = HIT[m]?.ms || S.ms, from = [this.x, this.y]; this.kick = now + min(450, ms); if (side) this.d = side; this.face(e, shot ? 9 : ['iai', 'comet', 'roll', 'ram', 'drill'].includes(m) ? 5 : ROW[m] ? 7 : 3, shot ? 2.6 : 1.15, side); this.pull = null; if (m === 'blink') this.jump2(e);
    const vy = shot ? this.aim(e, SHOT[shot[0][0]].v) : 0, a = { k: 'cast', m, x: +this.x.toFixed(2), y: +this.y.toFixed(2), z: +(this.z + 0.6).toFixed(2), d: this.d, vy: +vy.toFixed(2), at: Math.round(now) }; e.act(a);
    this.skill = { m }; this.w = m; this.beat = 0; this.sid = ++this.seq; this.go('cast', now, m === 'slam' || m === 'comet' ? 1e9 : ms); const up = { slam: this.z > 0.3 ? 8 : 12.5, comet: 9.5, upper: 10.5, back: 5 }[m]; if (up) { this.air = true; this.vz = up; } e.fx?.('cast', m, from); return true;
  }
  /** 閃到背後：找最近的人，出現在他背後。旁邊沒人就往前閃 */
  jump2(e) {
    const { g, now } = e, [lo, hi] = bounds(g, now); let to = null, bd = 9; for (const q of g.ps) { const Q = g.P[q]; if (!foe(g, this.id, q) || Q?.st !== 'ok' || Q.up || now < Q.inv) continue; const o = e.pos(q), u = o && hypot(o[0] - this.x, (o[1] - this.y) * 1.3); if (o && u < bd) { bd = u; to = o; } } const b = g.boss; if (!to && b && b.hp > 0) { const o = bossAt(b, now); to = [o[0], o[1], 0, b.d]; bd = 1; }
    if (!to) { this.x = clamp(this.x + this.d * 4, lo, hi); return; } const s = -(to[3] || this.d); let x = to[0] + s * (to.length && b && to[3] === b.d && bd === 1 ? 1.7 : 1); if (x < lo || x > hi) x = to[0] - s; this.x = clamp(x, lo, hi); this.y = clamp(to[1], 0, DEEP); this.d = sign(to[0] - this.x) || this.d;
  }
  /** 出手的人自己判定打到誰 */
  strike(e) {
    const { g, now } = e, s = now - this.t; let H = HIT[this.w]; if (this.set && e.bat !== false && /^(p\d|swing|dash)$/.test(this.a)) this.bat(e, s, H); if (!this.set || !H || !['p1', 'p2', 'p3', 'dash', 'air', 'swing', 'cast'].includes(this.a)) { this.shots(e); return; } if (this.a === 'cast' && this.air && (this.w === 'slam' || this.w === 'comet')) return;
    if (H.every) { const n = s > H.fin ? 99 : floor((s - H.at) / H.every); if (n !== this.beat) { this.beat = n; this.set.clear(); if (n === 99) { this.w = H.last; H = HIT[this.w]; } } } if (s < H.at || s > H.at + H.on + 55) return;
    const hits = (o, w = 0) => { const dx = (o[0] - this.x) * (H.round || H.turn ? sign(o[0] - this.x) || 1 : this.d), dy = abs(o[1] - this.y); return dx > -0.35 - w && dx < H.r + w && dy < (H.round ? 1.45 : H.cone ? 0.55 + dx * 0.25 : 0.74) + w * 0.5 && abs((o[2] || 0) - this.z) < (H.round ? 2 : 1.15); };
    for (const q of g.ps) { const Q = g.P[q]; if (this.set.has(q) || !foe(g, this.id, q) || Q?.st !== 'ok' || Q.up || now < Q.inv || (Q.burn > now && H.k === 'burn')) continue; const o = e.pos(q); if (!o || !hits(o)) continue; if (!H.all && this.set.size) break; if (H.every && Q.h && now < Q.inv) continue; this.set.add(q); const d = H.round || H.turn ? sign(o[0] - this.x) || this.d : this.d; e.act({ k: 'hit', to: q, w: this.w, d, s: this.sid }); this.ct = now; e.fx?.('hit', q, this.w, d); }
    const b = g.boss; if (b && b.hp > 0 && !this.set.has('boss') && hits(bossAt(b, now), 1)) { this.set.add('boss'); e.act({ k: 'hit', to: 'boss', w: this.w, d: this.d, s: this.sid }); this.ct = now; e.fx?.('hit', 'boss', this.w, this.d); }
  }
  /** 打回去：出手的時候剛好有東西飛過來，就打回去給對方 */
  bat(e, s, H) {
    const { g, now } = e; if (s < 30 || s > H.at + H.on + 40) return; for (const o of g.sp) { if (firm(o) || !foe(g, o.by, this.id) || !flying(o, now) || this.done.has('s' + o.id)) continue; const q = shotAt(o, now), dx = (q[0] - this.x) * this.d; if (dx < -0.5 || dx > H.r + 0.7 || abs(q[1] - this.y) > 0.9 || abs(q[2] - this.z - 0.4) > 1.3) continue; this.done.set('s' + o.id, now); e.act({ k: 'back', s: o.id, x: +q[0].toFixed(2), y: +q[1].toFixed(2), d: this.d }); e.fx?.('back', q, this.d); return; }
  }
  /** 我丟出去的東西有沒有打到里長 */
  shots(e) { const { g, now } = e, b = g.boss; if (!b || b.hp <= 0) return; const o = bossAt(b, now), hit = (k, q, m) => { if (!this.done.has(k) && abs(q[0] - o[0]) < 1.3 && abs(q[1] - o[1]) < 1.1) { this.done.set(k, now); e.act({ k: 'hit', to: 'boss', d: this.d, ...m }); e.fx?.('hit', 'boss', 'p3', this.d); } }; for (const it of Object.values(g.it)) if (it.fl?.by === this.id) hit('B' + it.id + it.fl.t, itemAt(g, it, now), { w: 'item', i: it.id }); for (const s of g.sp) if (s.by === this.id && flying(s, now)) hit('S' + s.id, shotAt(s, now), { w: 'shot', i: s.id }); for (const s of g.boom) if (s.s && s.by === this.id && now >= s.t && now < s.t + 260) hit('M' + s.id, [s.x, s.y], { w: 'boom', i: s.id }); }
  pickup(e) { const { g, now } = e; for (const r of g.run) if (now > r.t + 450 && !this.done.has('r' + r.id) && hypot(r.x - this.x, r.y - this.y) < 0.95 && this.z < 1) { this.done.set('r' + r.id, now); e.act({ k: 'mini', i: r.id }); e.fx?.('mini', r); } }

  /** 房主說我被打到了 */
  react(h, now, e) {
    if (h.k === 'nudge') { this.vx += h.d * 1.4; e.fx?.('ow', h); return; } // 很硬的角色：痛，可是動作不會斷
    this.pre = null; this.skill = null; this.want = null; this.pull = null; if (h.k === 'stag') { if (!this.air) this.go('stag', now, 340); this.vx = h.d * 3.2; } else if (h.k === 'dizzy') { this.go('dizzy', now, 1e9); this.vx = h.d * 2.5; }
    else if (h.k === 'ice' || h.k === 'burn') { this.vx = 0; if (this.air) this.vz = min(0, this.vz); } else { const a = arc(h, 0); this.go(h.k === 'ko' ? 'ko' : 'fly', now, 1e9); this.vx = h.d * h.f; this.vy = h.vy || 0; this.vz = lift(h.k); this.z = max(this.z, a.z); this.air = true; this.hop = 1; } e.fx?.('ow', h);
  }
  land(e) {
    const { now } = e; this.z = 0; if (this.a === 'fly' || this.a === 'ko') { if (this.hop-- > 0) { this.vz = 2.6; this.vx *= 0.42; this.vy *= 0.4; this.z = 0.01; e.fx?.('thud'); return; } this.vx *= 0.6; this.vy = 0; this.air = false; if (this.a === 'fly') this.go('down', now, 430); else this.end = 1e15; return; }
    this.air = false; this.vz = 0; const m = this.skill?.m; if (m === 'slam' || m === 'comet') { this.go('cast', now, HIT[m].ms); this.w = m; e.fx?.('slam', m); return; } if (m === 'upper' || m === 'back') { this.skill = null; this.a = 'idle'; this.t = now; this.end = now + 110; } if (this.skill) return; e.fx?.('land'); if (this.a === 'air') { this.a = 'idle'; this.end = now + 120; } else if (!this.busy(now)) { this.a = 'idle'; this.t = now; }
  }
  /** 傳給別人的資料 */
  pack(now) { return [Math.round(now), +this.x.toFixed(2), +this.y.toFixed(2), +this.z.toFixed(2), this.d, A[this.a] || 0, Math.round(this.t), this.skill ? SK.indexOf(this.skill.m) : this.a === 'swing' ? 99 : -1]; }
}
