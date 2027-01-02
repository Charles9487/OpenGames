// 配樂指揮：看現在的戰況，決定放哪一首、多緊張、什麼時候停半拍。樂譜在 audio/，播放在 music.js。
// 玩家都聽得到這台的音樂，所以祕密不能從音樂聽出來：躲貓貓不看鬼離誰多近，抖抖釣不看還沒拉上來的魚多大，誰在亂畫不看誰是內鬼。
// 躲貓貓的場景名稱要從規則檔拿。分開載入：那款壞掉時，別款的音樂照常
let stage = () => ({ n: '柑仔店', act: 0 }); export const ready = import('./engine/games/hide.js').then((m) => { stage = m.stage; }, () => {});
/** 要看某款自己的資料時才載入那個檔案，讀不到就照一般的放 */
const files = {}, lazy = (n) => { if (!(n in files)) { files[n] = null; import(`./engine/games/${n}.js`).then((m) => { files[n] = m; }, () => {}); } return files[n]; };
/** x 有沒有落在 [開始, 結束] 裡，也可以給好幾段 */
const during = (r, x) => Array.isArray(r) && (Array.isArray(r[0]) ? r.some((q) => during(q, x)) : x >= r[0] && x < r[1]);
/** 扛水晶：走最前面的那隊在第幾段 */
const front = (g) => Math.min(g.zs.length - 1, Math.max(0, ...g.T.map((T) => T.z || 0)));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v || 0)), vals = (o) => Object.values(o || {}), part = (t, a, b) => clamp((t - a) / Math.max(1, b - a)), most = (a) => Math.max(0, ...a);
/** 短音樂：換關 round、垃圾車 truck、天黑 dusk、公布答案 reveal。重擊：down 出局或倒掉、up 逆轉或大成功、near 差一點、hit 大事發生、good 小成功 */

/** 每款的氣氛。回傳 { heat 0 到 1, hot 激戰版, soft 只留伴奏, song 換別首, act 第幾個時間, sp 速度, beat 心跳, wob 搖晃, last 倒數滴答, hush 安靜, low 小聲, cue [代號, 這段開始後幾毫秒, 重擊], k 現在是哪一段（換段才會離開激戰版）} */
const MOOD = {
  night(g, t) { // 客人越多、盤子越髒越忙；每晚最後 40 秒客人變多；最後一晚倒數和延長營業是激戰版
    const left = g.until - t, end = g.at === g.of - 1; if (g.phase !== 'cook') return { soft: g.phase !== 'truth', heat: 0.1, k: g.phase + g.at };
    return { k: 'cook' + g.at + g.over, heat: 0.14 + 0.13 * g.at + 0.08 * (g.ord?.length || 0) + 0.03 * (g.dirty || 0) + (left < 40000 ? 0.15 : 0) + (g.ev?.on ? 0.15 : 0), hot: !!g.over || (end && left < 30000), last: left < 10000 && !g.over };
  },
  blast(g, t) {
    const left = g.until - t, go = part(t, g.t0, g.until), k = g.phase + g.seg; if (g.phase !== 'play') return { soft: g.phase !== 'show', heat: 0.1 + g.seg * 0.1, k };
    if (g.seg === 2) { const b = g.boss, hp = b && !b.dead ? b.hp / b.max : 1; return { song: 'boss', k: k + (b?.dead ? 'x' : ''), heat: 0.35 + 0.55 * (1 - hp), hot: !!b && !b.dead && hp <= 0.5, last: left < 10000 }; }
    const alive = vals(g.P).filter((p) => p.st !== 'out').length; return { k, heat: [0.15, 0.38, 0, 0.6][g.seg] + 0.3 * go, hot: g.seg === 3 && (left < 42000 || (alive <= 2 && g.ps.length > 2)), last: left < 10000 };
  },
  slap(g) { // 牌疊越高越快
    const pile = g.pile || 0; if (['ready', 'rule', 'show'].includes(g.phase)) return { soft: true, heat: 0.1, k: 'r' + g.round + g.phase };
    return { k: 's' + g.round, heat: 0.12 + pile * 0.055 + (g.bell ? 0.15 : 0), sp: 1 + Math.min(0.2, pile * 0.013), hot: !!g.sudden || (g.stage === 3 && !!g.bell) };
  },
  fish(g, t) { // 越往外海越熱鬧；大魚王用魔王曲
    const k = g.phase + g.z; if (['fork', 'turn', 'land'].includes(g.phase)) return { soft: true, heat: 0.15, k };
    if (g.phase === 'king') { const hp = (g.king?.hp ?? 100) / 100; return { song: 'boss', k, heat: 0.35 + 0.5 * (1 - hp) + (g.king?.rage ? 0.1 : 0), hot: hp <= 0.5 || g.until - t < 30000 }; }
    return { k, heat: [0.1, 0.35, 0.25, 0.5, 0.85][g.z] + 0.2 * part(t, g.t0, g.until) + (g.torn ? 0.25 : 0) + (g.shark ? 0.2 : 0), beat: g.shark ? 0.8 : 0, last: g.leg === 'sea' && g.until - t < 8000 };
  },
  fit(g, t) {
    if (g.phase === 'duel') { const low = Math.min(...g.T.filter((T) => !T.down).map((T) => T.hp / (T.max || 1))), b = g.T.some((T) => T.boss); return { song: b ? 'boss' : undefined, heat: 0.45 + 0.5 * (1 - low), hot: low <= 0.25 || g.until - t < 30000 }; } // 舊版：機器人對戰
    const top = most(g.T.map((T) => T.tw?.length || 0)), act = top >= 13 ? 2 : top >= 8 ? 1 : 0, left = (g.fin || g.until) - t, k = 'b', wob = clamp(globalThis.__wob); if (!['build', 'ev'].includes(g.phase)) return { soft: true, heat: 0.1, act, k: g.phase };
    return { k, act, wob, heat: g.quick ? 0.35 + 0.4 * part(t, g.t0, g.until) : 0.12 + 0.045 * top + (g.phase === 'ev' ? 0.25 : 0) + wob * 0.15, hot: g.ev?.k === 'storm' || (left < 30000 && left > -2000), last: left < 10000 };
  },
  rumble(g, t) { // 白天、晚上是兩首。幾個人在拉、拉多久，畫面上都看得到，魚多大不算進來
    const P = vals(g.pull), n = P.length, rob = P.some((o) => Object.keys(o).length > 1), long = most(vals(g.fish).filter((f) => f.h && f.k !== 'king').map((f) => t - f.h)), left = g.until - t, k = g.phase + g.st, song = g.st > 1 ? 'rumble2' : 'rumble', act = g.st;
    if (g.phase === 'feel') return { soft: true, heat: 0.1, k }; if (g.phase === 'show') return { song: 'rumble2', act: 4, heat: 0.35, k }; if (g.phase === 'pull') return { song: 'rumble2', act: 4, heat: 1, last: true, k: 'last4' };
    if (g.phase === 'last') return { song, act, k, heat: 0.3 + 0.4 * part(t, g.t0, g.until), last: left < 10000 };
    const king = g.pull?.king; return { song, act, k: k + (king ? 'K' : ''), heat: [0.1, 0.25, 0.35, 0.3][g.st] + n * 0.07 + (rob ? 0.25 : 0) + clamp(long / 9000) * 0.25 + (king ? 0.4 : 0), hot: !!king && (g.king > 0.35 || Object.keys(king).length > 2), last: left < 8000 };
  },
  rope(g, t) { // 爬越高，聲音一層一層打開；頂樓和最後 45 秒是激戰版
    if (g.phase !== 'play') return { soft: g.phase === 'team', heat: g.phase === 'end' ? 0.6 : 0.1, k: g.phase }; const n = g.fl.length, top = most(g.T.map((T) => T.f)), [a, b = 0] = g.T.map((T) => T.f).sort((x, y) => y - x), left = g.end - t;
    return { k: 'play', heat: 0.1 + 0.7 * (top / n) + (a === b && a ? 0.12 : 0), hot: !!g.rush || top >= n - 1 || left < 30000, last: left < 10000 };
  },
  hide(g, t) { // 每個場景一首，跟著時間變。心跳只看剩多少時間、還剩幾個人，鬼聽得到也沒關係
    const song = 'hide:' + stage(g).n, act = stage(g).act, left = g.until - t, k = g.phase + g.st, go = part(t, g.t0, g.until); if (g.phase === 'card') return { song, act, soft: true, heat: 0.1, k };
    if (g.phase === 'hide') return { song, act, k, heat: 0.2 + 0.15 * go, last: left < 10000 }; if (g.phase === 'go') return { song, act, k, heat: 0.5 }; if (g.phase === 'show') return { song, act, k, heat: 0.3 };
    const all = Object.keys(g.B).length, hid = vals(g.B).filter((b) => !b.by).length, few = all > 1 ? 1 - hid / all : 0; return { song, act, k, heat: 0.38 + 0.3 * go + 0.25 * few, hot: left < 20000 && hid > 0, beat: go < 0.35 && !few ? 0 : clamp(0.25 + 0.45 * go + 0.4 * few), last: left < 10000 };
  },
  brawl(g, t) { // 打群架。打魔王用魔王曲；頂樓剩兩幫或最後 30 秒是激戰版；大亂鬥看大家的命剩多少
    const k = g.phase + g.seg + (g.bi || ''), act = g.free || g.co ? g.map || 0 : g.seg, left = g.until - t, go = part(t, g.t0, g.until); if (g.phase !== 'play') return { act, k, soft: g.phase !== 'show', heat: g.phase === 'show' ? 0.35 : 0.1 };
    if (g.boss) { const hp = g.boss.a === 'ko' ? 1 : g.boss.hp / g.boss.max; return { song: 'boss', k: k + (g.boss.a === 'ko' ? 'x' : ''), heat: 0.35 + 0.55 * (1 - hp), hot: hp <= (g.co && g.bi < 2 ? 0.15 : 0.35), last: left < 10000 }; }
    if (g.free) { const n = vals(g.P).map((p) => p.n || 0), gone = 1 - n.reduce((a, b) => a + b, 0) / (5 * n.length || 1); return { act, k, heat: clamp(0.3 + 0.45 * gone + 0.15 * go), hot: gone > 0.9 || left < 30000, last: left < 10000 }; }
    const side = vals(g.side), few = side.length > 2 && new Set(side).size === 2; return { act, k, heat: [0.18, 0.34, 0.4, 0.55][g.seg] + 0.32 * go + (few ? 0.15 : 0), hot: g.seg === 3 && (few || left < 30000), last: left < 10000 };
  },
  stair(g, t) { // 越往下越趕；停電只剩心跳和低音；停車場決戰是激戰版，剩兩個人時最快
    const k = g.phase + g.z, act = g.z, go = part(t, g.t0, g.until); if (g.phase === 'last') { const P = vals(g.P), few = P.length > 2 && P.filter((p) => p.st !== 'out').length <= 2; return { act, k, heat: 1, hot: true, sp: 1 + 0.1 * go + (few ? 0.06 : 0), beat: few ? 0.8 : 0 }; }
    if (g.phase !== 'run') return { act, k, soft: g.phase !== 'end', heat: g.phase === 'end' ? 0.35 : 0.1 }; if (during(g.dark, t)) return { act, k, soft: true, heat: 0.1, beat: 0.8 }; return { act, k, heat: 0.14 + 0.13 * g.z + 0.32 * go + (during(g.rain, t) ? 0.12 : 0) };
  },
  bomb(g, t) { // 傳炸彈：只看炸彈現在什麼顏色（大家都看得到），什麼時候爆不能從音樂聽出來。越往下越熱，地下室決戰是激戰版
    const k = g.phase + g.z, act = g.z; if (g.phase === 'ready') return { soft: true, heat: 0.1, k }; if (g.phase === 'rest') return { act, k, hush: true }; if (g.phase === 'sky') return { act, k, soft: true, heat: 0.4 }; if (g.phase === 'end') return { act: 0, k, heat: 0.4 };
    const hot = most(g.bombs.filter((b) => b.k !== 'g').map((b) => b.sg)), few = g.phase === 'last' && g.ps.length > 2 && vals(g.P).filter((p) => p.st !== 'out').length <= 2; return { act, k, heat: 0.12 + 0.05 * g.z + [0, 0.22, 0.5][hot] + (g.need ? 0.12 * (g.ex / g.need) : 0), hot: g.phase === 'last', sp: 1 + 0.025 * hot + (few ? 0.05 : 0), beat: hot > 1 ? 0.8 : few ? 0.5 : 0 };
  },
  train(g, t) { // 數人頭。答案幾隻、上下車幾隻、別人數到幾都不能從音樂聽出來，只看第幾段、時間、煞車和熄燈這些畫面上看得到的
    const k = g.phase + g.i, sim = lazy('train-sim'), rule = lazy('train'), x = t - g.t0; if (g.phase === 'card') return { act: 1, soft: true, heat: 0.1, k }; if (g.phase === 'lock') return { act: 1, soft: true, heat: 0.3, last: true, k };
    if (g.phase === 'show') { const done = rule?.beat?.(g.res?.ans)?.done; return { act: 1, soft: true, low: true, heat: 0.1, k, cue: done ? [k, done, vals(g.res.row).some((r) => r.v === g.res.ans) ? 'up' : 'near'] : null }; }
    const end = g.i === g.of - 1, kind = sim?.PLAN?.[g.len]?.[g.i] ?? (end ? 4 : Math.min(3, g.i)), L = sim?.trip?.(g.seed, g.len, g.lv)?.[g.i] || sim?.LEGS?.[kind] || {}, stop = during(L.stop, x), dark = during(L.dark, x);
    return { k, act: stop ? 1 : dark ? 2 : 0, heat: dark ? 0.25 + 0.4 * part(t, g.t0, g.until) : stop ? 0.25 : [0.15, 0.32, 0.38, 0.6, 0.85][kind] + 0.25 * part(t, g.t0, g.until), hot: end && !dark, last: g.until - t < 8000, cue: L.brake ? [k, L.brake, 'hit'] : null };
  },
  haul(g, t) { // 聲音只有一台放，看走最前面的那隊。停電那段安靜、有回音，洞要塌了是激戰版
    if (g.phase !== 'play') return { soft: g.phase === 'team', heat: 0.25, k: g.phase }; const f = front(g), act = g.zs[f], left = g.end - t;
    return { act, k: 'play' + act, heat: act === 3 ? 0.12 : 0.16 + 0.5 * (f / Math.max(1, g.zs.length - 1)) + (g.rush ? 0.25 : 0) + (most(g.T.map((T) => T.hp ?? 100)) < 50 ? 0.1 : 0), sp: g.rush ? 1.05 : 1, hot: act === 5 || (!!g.rush && left < 30000), last: !!g.rush && left < 10000 };
  },
  herd(g, t) { // 剩很多隻又快沒時間最緊張；最後追皮蛋那段是激戰版。每個地方換樂器和環境音
    const act = g.st, left = g.until - t, k = g.phase + g.st; if (g.phase === 'brat') return { act, k, heat: 1, hot: true, last: left < 8000 }; if (g.phase !== 'run') return { act, k, soft: ['card', 'pick'].includes(g.phase), heat: 0.25 };
    const rest = clamp((g.need - g.inn) / (g.need || 1)); return { act, k, heat: 0.14 + 0.04 * g.st + 0.65 * part(t, g.t0, g.until) * (0.35 + 0.65 * rest) + ((typeof g.seals === 'number' ? g.seals : vals(g.seals).length) ? 0.2 : 0), last: left < 8000 && rest > 0 };
  },
  face(g, t) { // 拼臉。停電那張安靜，最後一張最熱鬧；放得準不準要等公布，不能先從音樂聽出來
    const act = g.job?.st || 0, k = g.phase + g.z, belt = !!g.job?.belt, left = g.until - t, n = g.job?.parts.length || 0; if (g.phase === 'show') return { act, k, soft: true, heat: 0.2, cue: [k, 2000 + n * 430, most(g.art.map((a) => a.p)) >= 60 ? 'up' : 'near'] };
    if (g.phase !== 'play') return { act, k, soft: !['vote', 'end'].includes(g.phase), heat: g.phase === 'vote' ? 0.35 : 0.15 }; const go = belt ? part(t, g.t0, g.until) : most(g.T.map((T) => T.i)) / (n || 1); return { act, k, heat: [0.16, 0.34, 0.42, 0.2, 0.55][act] + 0.34 * go, hot: act === 4 && left < 35000, last: belt && left < 8000 };
  },
  micro: (g) => ({ k: 'm' + (g.dbl ? 1 : 0), heat: 0.15 + 0.7 * (g.round / g.total), sp: 1 + g.lvl * 0.05, hot: !!g.dbl }),
  pop: (g) => ({ k: 'p' + g.round, heat: g.phase === 'boom' ? 0 : clamp(g.pumps / g.max) * 1.1, sp: 1 + clamp(g.pumps / g.max) * 0.25 }),
  kitchen: (g, t) => (g.phase === 'ready' ? { soft: true, heat: 0.1, k: 'r' } : { k: 'c', heat: g.phase === 'rush' ? 1 : 0.15 + (1 - g.hp / 100) * 0.5 + (g.level || 0) * 0.08, hot: g.end - t < 25000, last: g.end - t < 10000 }),
  draw: (g, t) => ({ k: g.phase, soft: g.phase === 'peek', heat: { draw: 0.1 + 0.35 * (g.lap / (g.laps || 1)), vote: 0.7, guess: 0.9, reveal: 0.4 }[g.phase] || 0.1, last: ['vote', 'guess'].includes(g.phase) && g.until - t < 8000 }),
  color: (g, t) => (g.phase === 'show' ? { soft: true, heat: 0.2, k: 's' + g.round } : { k: 'f' + g.round, heat: 0.15 + 0.7 * part(t, g.at, g.until), hot: false, last: g.until - t < 8000 }),
  red(g, t) { const [a, b] = g.segs, s = t >= b.at ? b : a; return s.n === 0 ? { soft: true, heat: 0.1, k: 'w' } : { k: 'r', hush: s.awake, heat: 0.2 + 0.6 * (most(vals(g.pos)) / g.goal) }; },
};
let lead = -1, flock = [0, 0]; // 牽線隊現在誰領先；趕企鵝這一秒進門幾隻
/** 事件打一聲重擊：回傳名稱，或 [名稱, 至少隔幾秒] */
const HIT = {
  night: { see: (a, b) => (b.lost && b.lost[0] !== a.lost?.[0] ? ['near', 14] : b.combo >= 5 && b.combo % 5 === 0 && b.combo !== a.combo ? ['good', 8] : b.ev && !b.ev.on && b.ev.k !== a.ev?.k ? 'hit' : b.goal?.some((x) => a.money < x && b.money >= x) && a.team === b.team ? 'up' : null) },
  blast: { ev: (m) => ({ out: m.left === 0 ? 'down' : null, king: 'hit', kingdown: 'up', back: 'up' })[m.k] },
  slap: { ev: (m) => ({ king: ['up', 6], listen: ['good', 4] })[m.k], see: (a, b) => (b.phase === 'res' && a.phase !== 'res' && vals(b.sr?.take).reduce((x, y) => x + y, 0) >= 6 ? 'down' : b.phase === 'bell' && a.phase !== 'bell' ? 'hit' : null) },
  fish: { ev: (m) => (m.k === 'haul' ? (m.king ? 'hit' : m.tags?.torn ? 'down' : m.q === 'perfect' ? ['good', 16] : null) : { dive: 'near', bit: m.ok ? ['good', 5] : 'down' }[m.k]) },
  fit: { ev: (m) => ({ fall: 'down', down: 'down', zone: m.first ? 'up' : ['good', 8], land: m.q === 'perfect' ? ['good', 12] : null, first: 'up', up: 'up', steal: ['near', 10] })[m.k] },
  rumble: { ev: (m) => ({ catch: m.cm > 100 || m.rob ? ['up', 8] : null, rob: ['hit', 12], zap: ['near', 10], shoe: ['near', 10], kinghook: m.n > 1 ? null : 'hit', 'king!': 'up', kingoff: 'down' })[m.k] },
  rope: { ev: (m) => ({ fin: 'up', cut: m.w === 'hot' && !m.half ? ['near', 15] : null })[m.k], see: (a, b) => { const w = (g) => (g.T[1] && g.T[0].f !== g.T[1].f ? +(g.T[1].f > g.T[0].f) : -1), x = w(b); return x >= 0 && lead >= 0 && x !== lead ? ((lead = x), ['up', 10]) : (x >= 0 && (lead = x), null); } },
  hide: { ev: (m, g) => (m.k === 'splat' && m.hit ? (vals(g.B).filter((b) => !b.by).length <= 1 ? 'up' : ['hit', 4]) : m.k === 'run' ? ['near', 8] : null) },
  brawl: { ev: (m, g) => ({ ko: g.seg === 3 ? ['down', 7] : ['near', 14], join: ['good', 12], boss: 'hit', bossko: 'up', win: 'up' })[m.k] },
  stair: { ev: (m, g) => ({ out: g.phase !== 'last' ? (m.by ? ['good', 25] : null) : m.lf > 0 ? ['near', 12] : m.left === 1 ? 'up' : 'down', hit: m.big ? ['near', 25] : null, rain: 'good', dark: 'hit' })[m.k] },
  bomb: { ev: (m, g) => (m.k === 'boom' ? (m.b === 'g' ? 'up' : m.left === 1 ? 'up' : m.out ? 'down' : ['near', 14]) : m.k === 'bat' && m.n >= 3 ? ['good', 12] : null) },
  train: { ev: (m) => (m.k === 'puff' ? ['good', 30] : null), see: (a, b) => (b.phase === 'lock' && a.phase === 'ride' ? 'hit' : null) },
  haul: { ev: (m) => ({ break: ['hit', 5], out: 'up', hit: ['cart', 'fall'].includes(m.w) ? ['near', 8] : null })[m.k] },
  face: { ev: (m) => ({ put: m.out ? ['near', 12] : null, soon: 'good' })[m.k] },
  herd: { ev: (m) => ({ all: 'up', grab: ['near', 8], save: ['good', 4], brat: 'hit', got: 'up' })[m.k], see: (a, b, t) => { if (b.inn < a.inn || t - flock[0] > 1200) flock = [t, a.inn]; return b.phase === 'run' && b.inn - flock[1] >= 5 ? ((flock = [t, b.inn]), ['good', 6]) : null; } },
  pop: { ev: (m) => ({ boom: 'down', bank: m.pts >= 60 ? ['good', 15] : null })[m.k] },
  kitchen: { ev: (m) => (m.k === 'rush' ? (m.ok ? 'up' : 'down') : null) },
  red: { ev: (m) => (m.k === 'goal' ? 'up' : null) },
  micro: { see: (a, b) => (b.phase === 'show' && a.phase !== 'show' ? (vals(b.res).some((r) => r.ok) ? null : ['near', 6]) : null) },
};
/** 換段時插的短音樂 */
const CUT = {
  night: (a, b) => (b.phase === 'ready' && b.at !== a.at ? 'dusk' : b.phase === 'close' && a.phase !== 'close' ? 'round' : b.phase === 'truth' && a.phase !== 'truth' ? 'reveal' : null),
  blast: (a, b) => (b.phase !== a.phase && ['gap', 'swap'].includes(b.phase) ? 'round' : b.phase === 'show' && a.phase !== 'show' ? 'win' : null),
  slap: (a, b) => (b.phase === 'show' && a.phase !== 'show' ? 'win' : b.phase === 'ready' && b.round !== a.round ? 'round' : null),
  fish: (a, b) => (b.phase === 'land' && a.phase !== 'land' ? (b.won ? 'win' : 'lose') : b.phase === 'run' && b.z !== a.z ? 'round' : null),
  fit: (a, b) => (b.phase === 'end' && a.phase !== 'end' ? 'reveal' : b.phase === 'face' && a.phase !== 'face' ? 'round' : null),
  rumble: (a, b) => (b.st !== a.st && b.phase === 'lake' ? (b.st === 3 ? 'dusk' : 'round') : b.phase === 'last' && a.phase !== 'last' ? 'dusk' : b.phase === 'show' && a.phase !== 'show' ? 'reveal' : null),
  rope: (a, b) => (b.phase === 'end' && a.phase !== 'end' ? 'win' : null),
  hide: (a, b) => (b.phase === 'show' && a.phase !== 'show' ? 'reveal' : b.phase === 'card' && b.st !== a.st ? 'dusk' : null),
  brawl: (a, b) => (b.truck && !a.truck ? 'truck' : b.phase === 'show' && a.phase !== 'show' ? 'win' : b.seg !== a.seg ? (b.seg === 3 ? 'dusk' : 'round') : (b.bi || 0) !== (a.bi || 0) ? 'round' : null),
  stair: (a, b) => (b.phase === a.phase ? null : { rest: 'round', end: 'win' }[b.phase]),
  bomb: (a, b) => (b.phase === a.phase ? null : { run: a.phase === 'sky' ? 'round' : null, last: 'dusk', end: 'win' }[b.phase]),
  train: (a, b) => (b.phase === 'card' && b.i !== a.i ? 'round' : null),
  haul: (a, b) => { if (b.phase === 'end') return a.phase !== 'end' ? 'win' : null; if (a.phase !== 'play' || front(a) === front(b)) return null; return { 3: 'dusk', 5: null }[b.zs[front(b)]] ?? (b.zs[front(b)] === 5 ? null : 'round'); },
  herd: (a, b) => (b.phase === a.phase ? null : { clear: 'reveal', card: 'round', end: 'win' }[b.phase]),
  face: (a, b) => (b.phase === a.phase && a.z === b.z ? null : b.phase === 'card' ? (b.job?.st === 3 ? 'dusk' : 'round') : { show: 'reveal', end: 'win' }[b.phase]),
  draw: (a, b) => (b.phase === 'reveal' && a.phase !== 'reveal' ? 'reveal' : null),
  color: (a, b) => (b.round !== a.round ? 'round' : null),
};
/** 一位指揮。music：music.js 的播放器（測試時換成假的） */
export function conductor(music) {
let old = null, cued = '', done = -1e9, room = '', hotK = '', at = {}, timer = null, get = null;
const songFor = (S) => { if (S.gid !== 'hide') return S.gid; const n = S.opts?.hide?.at; return 'hide:' + (n ? stage({ at: n - 1, st: 0, act: 0 }).n : '柑仔店'); };
/** 結果好不好：大家一起玩輸了才放「可惜」那段 */
const sad = (L) => !!L?.coop && (L.extra?.good === false || L.extra?.alive === false || L.extra?.stars === 0);
const hit = (r, t) => { if (!r) return; const [k, gap] = [].concat(r), g = (gap ?? 3) * 1000; if (t - (at[k] ?? -1e9) < g || t - (at.any ?? -1e9) < 2500) return; at[k] = t; if (k !== 'good') at.any = t; music.sting(k); };
/** 現在這一刻的氣氛，每 0.1 秒算一次 */
function now() {
  const x = get?.(); if (!x) return; const { S, t } = x; let m = { heat: 0.3 }; if (S.phase === 'play' && S.g) { try { m = MOOD[S.gid]?.(S.g, t) || m; } catch { /* 資料還沒到齊，先放平常的 */ } } else if (S.phase === 'intro') m = { soft: true, heat: 0.1 }; else if (S.phase === 'lobby') m = { heat: clamp((S.players.filter((p) => p.on).length - 1) * 0.13) };
  const k = S.phase + S.gid + (m.k ?? ''); if (m.hot) hotK = k; const o = { heat: clamp(m.heat), hot: !!m.hot || (hotK === k && !!m.k), soft: !!m.soft, act: m.act || 0, sp: m.sp || 1, beat: m.beat || 0, wob: m.wob || 0, last: !!m.last, hush: !!m.hush, low: !!m.low }, song = S.phase === 'play' ? m.song || S.gid : null;
  music.mood(o); if (m.cue) { const [id, ms, n] = m.cue, x = t - S.g.t0; if (x >= ms && x < ms + 600 && cued !== id + n) { cued = id + n; hit([n, 1], t); } } if (song && music.id && song !== music.id) music.play(song); return song;
}
return {
  tick: () => now(),
  /** 房間狀態有變。f：拿最新狀態的函式，回傳 { S, t } */
  update(f) {
    get = f; timer ??= setInterval(() => { try { now(); } catch { /* 少一點變化而已，音樂照放 */ } }, 100); const { S, t } = f(), k = S.phase + (S.gid || '') + S.played, was = room, fresh = !music.id; room = k;
    if (S.phase !== 'play') { old = null; lead = -1; const id = { lobby: 'lobby', intro: songFor(S), result: 'result', podium: 'podium' }[S.phase] || 'lobby', jin = fresh || was === k ? null : { intro: 'open', result: t - done < 25000 ? null : sad(S.last) ? 'lose' : 'win', podium: 'crown' }[S.phase]; now(); music.play(id, jin); return; }
    const a = old, b = S.g, id = now() || S.gid; old = b; const jin = was !== k && !fresh ? (S.gid === 'hide' ? 'round' : 'go') : null; if (jin && music.id === id) music.cut(jin); else music.play(id, jin); if (!a || was !== k) return;
    let c = null; try { c = CUT[S.gid]?.(a, b); } catch { /* 沒有短音樂而已 */ } if (c) { if (c === 'win' || c === 'lose') done = t; return music.cut(c); } try { hit(HIT[S.gid]?.see?.(a, b, t), t); } catch { /* 少一聲而已 */ }
  },
  event(m, S, t) { if (S?.phase === 'play' && S.g) try { hit(HIT[S.gid]?.ev?.(m, S.g), t); } catch { /* 少一聲而已 */ } },
  stop() { clearInterval(timer); timer = null; get = null; old = null; room = ''; if (music.id) music.stop(); },
};
}
export { MOOD };
