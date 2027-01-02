// 房間引擎：純邏輯、不碰網路也不碰畫面，所以同一份程式可以跑在
// Cloudflare Durable Object、本機測試伺服器，或（備案）房主的瀏覽器裡。
// 整個狀態都是 JSON，隨時可以存檔再還原。
import { load } from './load.js';

export const GAMES = {};
/** 規則都讀進來了。開房間之前要先等它 */
export const ready = load(GAMES, {
  night: () => import('./games/night.js'), trip: () => import('./games/trip.js'), kart: () => import('./games/kart.js'), blast: () => import('./games/blast.js'), slap: () => import('./games/slap.js'),
  micro: () => import('./games/micro.js'), pop: () => import('./games/pop.js'), kitchen: () => import('./games/kitchen.js'), draw: () => import('./games/draw.js'), color: () => import('./games/color.js'), red: () => import('./games/red.js'),
  fish: () => import('./games/fish.js'), fit: () => import('./games/fit.js'), rumble: () => import('./games/rumble.js'), rope: () => import('./games/rope.js'),
  hide: () => import('./games/hide.js'), train: () => import('./games/train.js'), haul: () => import('./games/haul.js'), face: () => import('./games/face.js'),
  stair: () => import('./games/stair.js'),
  herd: () => import('./games/herd.js'),
  brawl: () => import('./games/brawl.js'),
  bomb: () => import('./games/bomb.js'),
});

const MAX_PLAYERS = 20;
const COLORS = 12;
const LOOKS = 8; // 小帽子有幾種，跟 js/chars.js 的 HATS 一致
const HOST_GRACE = 12000;       // 房主斷線多久後換人
const FORGET_AFTER = 20 * 60000; // 離線多久後從名單移除
const BOT_NAMES = ['豆花', '貢丸', '滷蛋', '珍奶', '米血', '仙草', '芋圓', '蔥油餅', '雞排', '鳳梨酥', '太陽餅', '麻糬'];
const PARTY_POINTS = [5, 4, 3, 2, 2];

// 頒獎稱號：[統計項目, 稱號, 至少要多少]。照順序找最高的人，一人一個。
const TITLES = [['escape', '最會演的內鬼', 1], ['boom', '爆破專家', 1], ['ko', '最會打架', 5], ['shout', '大聲公', 3], ['color', '找顏色達人', 60], ['hunter', '名偵探', 1], ['guts', '膽子最大', 45], ['hands', '手腳最快', 3], ['caught', '最常被怪獸抓到', 1], ['count', '人肉計數器', 2], ['fast', '手速怪物', 5], ['first', '常勝軍', 1], ['flop', '越挫越勇', 3]];

const int = (v, max) => (Number.isInteger(v) && v >= 0 && v < max ? v : 0);

export function cleanName(v) {
  const s = String(v ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim();
  return [...s].slice(0, 8).join('') || '神秘史萊姆';
}

export class Room {
  /** env: { now():ms, send(pid,obj), changed(), random():0..1, fault(e) }。沒給 fault 時，規則出錯會直接丟出來（測試用） */
  constructor(code, env, snapshot) {
    this.env = env; this.faults = 0;
    this.s = snapshot || {
      code, phase: 'lobby', host: null, seq: 0,
      players: {}, tokens: {},
      gid: null, g: null, queue: [], last: null, played: 0,
    };
  }

  // ---- 給遊戲模組用的工具 ----
  now() { return this.env.now(); }
  rand() { return this.env.random(); }
  int(n) { return Math.floor(this.rand() * n); }
  pick(a) { return a[this.int(a.length)]; }
  shuffle(a) {
    const b = [...a];
    for (let i = b.length - 1; i > 0; i--) { const j = this.int(i + 1); [b[i], b[j]] = [b[j], b[i]]; }
    return b;
  }
  on(pid) { return !!this.s.players[pid]?.on; }
  online() { return Object.values(this.s.players).filter((p) => p.on && !p.tv).map((p) => p.id); }
  /** 在線的真人 */
  humans() { return this.online().filter((id) => !this.s.players[id].bot); }
  event(obj, except) {
    for (const p of Object.values(this.s.players)) if (p.on && p.id !== except) this.env.send(p.id, { t: 'e', ...obj });
  }

  /** 記下頒獎用的統計。max：只留最高值，否則累加 */
  stat(pid, key, n = 1, max = false) {
    const p = this.s.players[pid]; if (!p) return;
    p.st ??= {}; p.st[key] = max ? Math.max(p.st[key] || 0, n) : (p.st[key] || 0) + n;
  }
  award() {
    const out = {}, left = new Set(Object.values(this.s.players).filter((p) => p.tot > 0).map((p) => p.id));
    for (const [k, title, min] of TITLES) {
      const best = [...left].map((id) => [id, this.s.players[id].st?.[k] || 0]).sort((a, b) => b[1] - a[1])[0];
      if (best && best[1] >= min) { out[best[0]] = title; left.delete(best[0]); }
    }
    for (const id of left) out[id] = '氣氛擔當';
    this.s.awards = out;
  }

  /** 遊戲結束。scores: {pid: 分數}；coop: 全隊同分時給的派對分 */
  /** bonus：個人另外拿到的派對分 {pid: 分} */
  finish(scores, { coop = null, extra = null, unit = '分', bonus = {} } = {}) {
    const rows = Object.entries(scores)
      .filter(([id]) => this.s.players[id])
      .map(([id, score]) => ({ id, score: Math.round(score) }))
      .sort((a, b) => b.score - a.score);
    let rank = 0;
    rows.forEach((r, i) => {
      if (i === 0 || r.score !== rows[i - 1].score) rank = i;
      r.rank = rank + 1;
      r.pts = (coop ?? (r.score > 0 || rank < 3 ? PARTY_POINTS[rank] ?? 1 : 1)) + (bonus[r.id] || 0);
      this.s.players[r.id].tot += r.pts;
      if (coop === null && r.rank === 1) this.stat(r.id, 'first');
    });
    this.s.last = { gid: this.s.gid, rows, extra, unit, coop: coop !== null };
    this.s.phase = 'result';
    this.s.g = null;
    this.s.played++;
  }

  // ---- 連線 ----
  /** 回傳 {pid} 或 {err} */
  join({ token, name, c, hat, tv }) {
    token = String(token || '').slice(0, 64);
    if (token.length < 8) return { err: 'bad' };
    let pid = this.s.tokens[token];
    if (pid && this.s.players[pid]) {
      const p = this.s.players[pid];
      p.on = true; p.off = 0; p.name = cleanName(name ?? p.name); if (!p.tv) this.setLook(pid, { c, hat });
    } else {
      if (Object.values(this.s.players).filter((p) => !p.tv).length >= MAX_PLAYERS && !tv) return { err: 'full' };
      pid = 'p' + (++this.s.seq);
      this.s.tokens[token] = pid;
      this.s.players[pid] = {
        id: pid, name: tv ? '直播員' : cleanName(name), c: 0, hat: int(hat, LOOKS),
        on: true, off: 0, tot: 0, ready: false, tv: !!tv,
      };
      this.setColor(pid, int(c, COLORS));
      if (this.s.phase === 'play' && !tv) this.game('late', pid);
    }
    if (!this.s.host || !this.s.players[this.s.host]) if (!tv) this.s.host = pid;
    this.dirty();
    return { pid };
  }

  usedColors(pid) { return new Set(Object.values(this.s.players).filter((p) => p.id !== pid && !p.tv).map((p) => p.c)); }

  /** 換帽子和顏色。顏色先選先贏，已經有人用就維持原本的；全部用完才可以重複。遊戲進行中不換顏色 */
  setLook(pid, { c, hat }) {
    const p = this.s.players[pid];
    if (Number.isInteger(hat)) p.hat = int(hat, LOOKS);
    if (!Number.isInteger(c) || c < 0 || c >= COLORS || this.s.phase === 'play') return;
    const used = this.usedColors(pid);
    if (!used.has(c) || used.size >= COLORS) p.c = c;
  }

  /** 剛進房間：想要的顏色有人用了，就給下一個空的 */
  setColor(pid, want) {
    const used = this.usedColors(pid);
    let c = want;
    for (let i = 0; i < COLORS && used.has(c); i++) c = (c + 1) % COLORS;
    this.s.players[pid].c = c;
  }

  leave(pid) {
    const p = this.s.players[pid];
    if (!p || !p.on) return;
    p.on = false; p.off = this.now(); p.ready = false;
    if (this.s.phase === 'play' && !p.tv) this.game('gone', pid);
    if (this.s.phase === 'intro') this.checkReady();
    this.dirty();
  }

  /** 在房間裡改當直播員，或從直播員改成下場玩。直播員不佔名額、不計分，也不能當房主 */
  role(pid, m) {
    const p = this.s.players[pid], tv = !!m.tv; if (p.tv === tv) return;
    if (tv) {
      if (this.s.phase === 'play' && this.s.g?.ps?.includes(pid)) return;
      p.tv = true; p.ready = false; if (this.s.host === pid) this.s.host = this.humans()[0] || null; if (this.s.phase === 'intro') this.checkReady();
    } else {
      if (Object.values(this.s.players).filter((q) => !q.tv).length >= MAX_PLAYERS) return;
      p.tv = false; p.name = cleanName(m.name); p.hat = int(m.hat, LOOKS); this.setColor(pid, int(m.c, COLORS)); this.s.host ||= pid; if (this.s.phase === 'play') this.game('late', pid);
    }
  }

  drop(pid) {
    delete this.s.players[pid];
    for (const [t, id] of Object.entries(this.s.tokens)) if (id === pid) delete this.s.tokens[t];
    if (this.s.host === pid) this.s.host = this.humans()[0] || null;
  }

  // ---- 玩家動作 ----
  act(pid, m) {
    const p = this.s.players[pid];
    if (!p || !m || typeof m !== 'object') return;
    const host = pid === this.s.host;
    switch (m.k) {
      case 'look':
        this.setLook(pid, m);
        if (typeof m.name === 'string') p.name = cleanName(m.name);
        break;
      case 'role': this.role(pid, m); break;
      case 'ready':
        if (this.s.phase !== 'intro') return;
        p.ready = !!m.on; this.checkReady();
        break;
      case 'kick':
        if (!host || m.pid === pid || !this.s.players[m.pid]) return;
        this.env.send(m.pid, { t: 'err', code: 'kicked' });
        if (this.s.phase === 'play' && !this.s.players[m.pid].tv) { this.s.players[m.pid].on = false; this.game('gone', m.pid); }
        this.drop(m.pid);
        break;
      case 'bot': { // 加入一位電腦成員（由房主的手機操作）
        if (!host || this.s.phase === 'play' || this.online().length >= 8) return;
        this.addBot(); break;
      }
      case 'host':
        if (host && this.on(m.pid) && !this.s.players[m.pid].tv && !this.s.players[m.pid].bot) this.s.host = m.pid;
        break;
      case 'open': // 選好遊戲，先看規則
        if (!host || this.s.phase === 'play') return;
        this.s.queue = (Array.isArray(m.list) ? m.list : [m.gid]).filter((x) => GAMES[x]).slice(0, 12);
        this.next();
        break;
      case 'next':
        if (!host || this.s.phase !== 'result') return;
        this.next();
        break;
      case 'again':
        if (!host || this.s.phase !== 'result' || !this.s.last) return;
        this.s.queue.unshift(this.s.last.gid);
        this.next();
        break;
      case 'opt': { // 規則頁的選項，例如長度
        const o = GAMES[this.s.gid]?.opts?.[m.o]; if (!host || this.s.phase !== 'intro' || !o?.includes(m.v)) return;
        this.s.opts ??= {}; (this.s.opts[this.s.gid] ??= {})[m.o] = m.v;
        break;
      }
      case 'go':
        if (host && this.s.phase === 'intro') this.begin();
        break;
      case 'lobby':
        if (!host) return;
        this.clearFill(); Object.assign(this.s, { phase: 'lobby', g: null, gid: null, queue: [], last: null });
        break;
      case 'podium':
        if (host && this.s.phase !== 'play') { this.clearFill(); this.s.phase = 'podium'; this.s.queue = []; this.award(); }
        break;
      case 'reset':
        if (!host || this.s.phase === 'play') return;
        for (const q of Object.values(this.s.players)) { q.tot = 0; q.st = {}; }
        Object.assign(this.s, { phase: 'lobby', g: null, gid: null, queue: [], last: null, played: 0 });
        break;
      case 'poke':
        if (this.s.phase === 'lobby' && this.on(m.pid)) this.event({ k: 'poke', pid: m.pid });
        return;
      case 'cheer':
        if (typeof m.e === 'number') this.event({ k: 'cheer', pid, e: int(m.e, 6) });
        return;
      default:
        if (this.s.phase === 'play' && !p.tv) this.game('act', pid, m);
    }
    this.dirty();
  }

  /** 加一位電腦成員。fill：這場人數不夠才補的，換下一款或回大廳就離開 */
  addBot(extra = {}) {
    const all = Object.values(this.s.players), free = BOT_NAMES.filter((n) => !all.some((q) => q.name === n)), id = 'p' + (++this.s.seq);
    this.s.players[id] = { id, name: free.length ? this.pick(free) : '電腦' + this.s.seq, c: 0, hat: this.int(LOOKS), on: true, off: 0, tot: 0, ready: true, tv: false, bot: 1, ...extra };
    this.setColor(id, this.int(COLORS)); return id;
  }
  clearFill() { for (const p of Object.values(this.s.players)) if (p.fill) this.drop(p.id); }

  next() {
    this.clearFill();
    const gid = this.s.queue.shift();
    if (!gid) { this.s.phase = 'podium'; this.award(); return; }
    this.s.gid = gid; this.s.g = null; this.s.last = null; this.s.phase = 'intro';
    for (const p of Object.values(this.s.players)) p.ready = !!p.bot;
  }

  checkReady() {
    const on = this.online();
    if (on.length >= (GAMES[this.s.gid]?.min ?? 1) && on.every((id) => this.s.players[id].ready)) this.begin();
  }

  begin() {
    const ps = this.online();
    if (ps.length < (GAMES[this.s.gid]?.min ?? 1)) return;
    this.s.phase = 'play'; this.faults = 0; if (this.s.down) delete this.s.down[this.s.gid];
    this.s.g = { ps, opt: { ...this.s.opts?.[this.s.gid] } };
    this.game('start');
  }

  /** 呼叫這款遊戲的規則。規則出錯只影響這一款：先當作這一步沒發生，一直出錯就收掉這款，房間和分數都還在 */
  game(k, ...a) {
    const id = this.s.gid;
    try { return GAMES[id][k]?.(this, this.s.g, ...a); } catch (e) {
      if (!this.env.fault) throw e; this.env.fault(e); if (this.s.gid !== id || this.s.phase !== 'play') return;
      if ((this.faults += k === 'act' ? 0.1 : 1) > 5 || k === 'start' || k === 'view') this.crash(id);
    }
  }
  crash(gid) {
    (this.s.down ??= {})[gid] = 1; this.event({ k: 'crash', gid }); this.clearFill();
    if (this.s.queue.length) this.next(); else Object.assign(this.s, { phase: 'lobby', g: null, gid: null, last: null });
    this.dirty();
  }

  // ---- 時間 ----
  wakeAt() {
    let t = Infinity;
    if (this.s.phase === 'play' && this.s.g) t = this.game('wake') ?? this.s.g?.until ?? Infinity;
    const h = this.s.players[this.s.host];
    if (h && !h.on && this.humans().length) t = Math.min(t, h.off + HOST_GRACE);
    return t;
  }

  wake() {
    const now = this.now();
    const h = this.s.players[this.s.host];
    if ((!h || !h.on) && this.humans().length && (!h || now >= h.off + HOST_GRACE)) this.s.host = this.humans()[0];
    for (const p of Object.values(this.s.players)) if (!p.on && now - p.off > FORGET_AFTER) this.drop(p.id);
    if (this.s.phase === 'play' && this.s.g) {
      const g = this.s.g;
      const at = this.game('wake') ?? g.until ?? Infinity;
      if (now >= at && this.s.g === g) this.game('tick', now);
    }
    this.dirty();
  }

  dirty() { this.env.changed(); }

  // ---- 每位玩家看到的畫面資料 ----
  view(pid) {
    const s = this.s, g = s.phase === 'play' && s.g ? this.game('view', pid) : null; // 先算，出錯會改掉 phase
    return {
      t: 's', now: this.now(), code: s.code, phase: s.phase, host: s.host, you: pid,
      players: Object.values(s.players).filter((p) => !p.tv).map((p) => ({ id: p.id, name: p.name, c: p.c, hat: p.hat, on: p.on, tot: p.tot, ready: p.ready, ...(p.bot ? { bot: 1 } : {}) })),
      tvs: Object.values(s.players).filter((p) => p.tv).map((p) => ({ id: p.id, name: p.name, on: p.on })), home: s.home || null,
      gid: s.gid, opt: s.opts?.[s.gid] || {}, queue: s.queue, last: s.last, played: s.played, awards: s.phase === 'podium' ? s.awards : null,
      down: s.down || null, g: s.phase === 'play' ? g ?? null : null,
    };
  }
}
