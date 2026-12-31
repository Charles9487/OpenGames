// 誰在亂畫：大家輪流在同一張畫布各畫一筆，其中一個人不知道題目。
const WORDS = {
  食物: ['珍珠奶茶', '火鍋', '小籠包', '雞排', '壽司', '漢堡', '西瓜', '粽子', '蛋塔', '烤香腸', '鳳梨', '冰淇淋', '拉麵', '荷包蛋', '甜甜圈', '草莓'],
  動物: ['長頸鹿', '章魚', '企鵝', '蝸牛', '大象', '貓頭鷹', '螃蟹', '恐龍', '刺蝟', '鯨魚', '蝴蝶', '烏龜', '公雞', '鱷魚', '兔子', '孔雀'],
  生活用品: ['馬桶', '電風扇', '雨傘', '吹風機', '牙刷', '眼鏡', '剪刀', '時鐘', '檯燈', '行李箱', '洗衣機', '枕頭', '鑰匙', '衛生紙', '梳子', '拖鞋'],
  交通與地點: ['摩托車', '高鐵', '摩天輪', '便利商店', '台北 101', '游泳池', '夜市', '飛機', '直升機', '電梯', '廟', '加油站', '火山', '沙灘', '帆船', '熱氣球'],
  職業與人物: ['消防員', '聖誕老人', '魔術師', '廚師', '太空人', '忍者', '海盜', '醫生', '新娘', '殭屍', '棒球選手', '畫家', '美人魚', '警察', '木乃伊', '吸血鬼'],
};
const TURN = 20000, VOTE = 60000, GUESS = 25000;

function nextTurn(R, g) {
  const n = g.order.length;
  while (g.i < n * g.laps && !R.on(g.order[g.i % n])) g.i++;
  if (g.i >= n * g.laps) {
    g.phase = 'vote'; g.votes = {}; g.until = R.now() + VOTE;
    return;
  }
  g.until = R.now() + TURN;
}

function tally(R, g) {
  const count = {};
  for (const v of Object.values(g.votes)) count[v] = (count[v] || 0) + 1;
  const top = Math.max(0, ...Object.values(count));
  const who = Object.keys(count).filter((p) => count[p] === top);
  g.count = count;
  g.caught = who.length === 1 && who[0] === g.fake;
  if (g.caught && R.on(g.fake)) { g.phase = 'guess'; g.until = R.now() + GUESS; }
  else reveal(R, g, null);
}

function reveal(R, g, guess) {
  g.guess = guess;
  const right = guess === g.word;
  const s = {};
  for (const p of g.order) s[p] = 0;
  const hit = Object.entries(g.votes).filter(([, v]) => v === g.fake).map(([p]) => p);
  if (!g.caught) { s[g.fake] = 100; for (const p of hit) s[p] = 40; }
  else if (right) { s[g.fake] = 80; for (const p of hit) s[p] = 40; }
  else { for (const p of g.order) if (p !== g.fake) s[p] = 50; for (const p of hit) s[p] += 30; }
  g.scores = s;
  for (const p of hit) R.stat(p, 'hunter');
  if (g.outcome === undefined && (!g.caught || right)) R.stat(g.fake, 'escape');
  g.outcome = !g.caught ? 'escape' : right ? 'guessed' : 'caught';
  g.phase = 'reveal'; g.until = R.now() + 12000;
}

const cleanPts = (a) => {
  if (!Array.isArray(a)) return [];
  return a.slice(0, 400).map((n) => Math.max(0, Math.min(1000, Math.round(Number(n) || 0)))).slice(0, a.length - (a.length % 2));
};

export default {
  min: 3,
  start(R, g) {
    g.order = R.shuffle(g.ps);
    g.cat = R.pick(Object.keys(WORDS));
    // 同一晚盡量不重複題目
    R.s.used = R.s.used || [];
    let pool = WORDS[g.cat].filter((w) => !R.s.used.includes(w));
    if (!pool.length) pool = WORDS[g.cat];
    g.word = R.pick(pool);
    R.s.used.push(g.word);
    g.opts = R.shuffle([g.word, ...R.shuffle(WORDS[g.cat].filter((w) => w !== g.word)).slice(0, 7)]);
    g.fake = R.pick(g.order);
    g.laps = 2; g.i = 0; g.lines = [];
    g.phase = 'peek'; g.until = R.now() + 7000;
  },
  gone(R, g, pid) {
    if (g.phase === 'draw' && g.order[g.i % g.order.length] === pid) { g.i++; nextTurn(R, g); }
    if (g.phase === 'vote') this.checkVotes(R, g);
    if (g.phase === 'guess' && pid === g.fake) reveal(R, g, null);
  },
  checkVotes(R, g) {
    const on = g.order.filter((p) => R.on(p));
    if (on.length && on.every((p) => g.votes[p])) tally(R, g);
  },
  act(R, g, pid, m) {
    const cur = g.order[g.i % g.order.length];
    if (g.phase === 'draw' && pid === cur) {
      if (m.k === 'live') R.event({ k: 'live', pid, pts: cleanPts(m.pts) }, pid);
      if (m.k === 'line') {
        const pts = cleanPts(m.pts);
        if (pts.length >= 2) g.lines.push({ pid, pts });
        g.i++; nextTurn(R, g);
      }
    }
    if (g.phase === 'vote' && m.k === 'vote' && g.order.includes(pid) && g.order.includes(m.pid) && m.pid !== pid) {
      g.votes[pid] = m.pid; this.checkVotes(R, g);
    }
    if (g.phase === 'guess' && m.k === 'guess' && pid === g.fake && g.opts.includes(m.w)) reveal(R, g, m.w);
  },
  tick(R, g) {
    if (g.phase === 'peek') { g.phase = 'draw'; nextTurn(R, g); }
    else if (g.phase === 'draw') { g.i++; nextTurn(R, g); }
    else if (g.phase === 'vote') tally(R, g);
    else if (g.phase === 'guess') reveal(R, g, null);
    else R.finish(g.scores, { extra: { word: g.word, fake: g.fake, outcome: g.outcome } });
  },
  view(R, g, pid) {
    const n = g.order.length;
    const open = g.phase === 'reveal';
    const isFake = pid === g.fake, inGame = g.order.includes(pid);
    return {
      ps: g.order, phase: g.phase, until: g.until, cat: g.cat, lines: g.lines, lap: Math.min(g.laps, Math.floor(g.i / n) + 1), laps: g.laps,
      who: g.phase === 'draw' ? g.order[g.i % n] : null,
      upcoming: g.phase === 'draw' && g.i + 1 < n * g.laps ? g.order[(g.i + 1) % n] : null,
      fake: open || g.phase === 'guess' ? g.fake : isFake ? pid : null,
      word: open || (inGame && !isFake) ? g.word : null,
      voted: g.votes ? Object.keys(g.votes) : [], myVote: g.votes?.[pid] || null,
      votes: open || g.phase === 'guess' ? g.votes : null,
      opts: g.phase === 'guess' && isFake ? g.opts : null,
      outcome: open ? g.outcome : null, guess: open ? g.guess : null, scores: open ? g.scores : null,
    };
  },
};
