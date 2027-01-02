// 房主模式。房主的手機執行 engine/room.js，其他手機透過公共轉接站跟它溝通。
// 訊息用房號推導出的金鑰加密，別人在轉接站上只看得到亂碼。照片這種私人的東西另外再加一層，見 seal.js。
import { Room } from './engine/room.js';
import { Mqtt } from './mqtt.js';
import { BROKERS, VER, OLD } from './config.js';
import { report } from './engine/load.js';
import { Bots } from './bot/index.js';
import { Vault } from './seal.js';

const enc = new TextEncoder(), dec = new TextDecoder();
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const brokers = () => (local && new URLSearchParams(location.search).get('brokers')?.split(',')) || BROKERS;
// 測試用：?lag=150 模擬網路延遲，?nortc=1 關掉手機直連
const Q = new URLSearchParams(location.search), LAG = local ? Number(Q.get('lag')) || 0 : 0, RTC = !!window.RTCPeerConnection && !(local && Q.get('nortc'));
const later = (f) => (LAG ? setTimeout(f, LAG * (0.6 + Math.random() * 0.8)) : f());
const rid = (n = 8) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, '0')).join('');

async function derive(code) {
  const k = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
  const b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('slime-party/1'), iterations: 60000 }, k, 384));
  return { topic: 'slimeparty/1/' + Array.from(b.subarray(32), (x) => x.toString(16).padStart(2, '0')).join(''), key: await crypto.subtle.importKey('raw', b.subarray(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']) };
}

/** 手機對手機的直接通道（WebRTC）。先靠轉接站交換一次連線資料，接通後就算轉接站全掛也能繼續玩。 */
class Direct {
  constructor(signal, onData, onState) {
    this.up = false; this.onState = onState;
    const pc = (this.pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }));
    this.signal = signal; this.onData = onData;
    pc.ondatachannel = (e) => this.use(e.channel);
    pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) this.close(); };
  }
  use(ch) {
    if (ch.label === 'f') { this.f = ch; ch.binaryType = 'arraybuffer'; ch.onmessage = (e) => this.onData(new Uint8Array(e.data)); return; }
    this.ch = ch; ch.binaryType = 'arraybuffer';
    ch.onopen = () => { this.up = true; this.onState(); };
    ch.onclose = () => this.close();
    ch.onmessage = (e) => this.onData(new Uint8Array(e.data));
  }
  async gather() {
    await new Promise((r) => { if (this.pc.iceGatheringState === 'complete') return r(); this.pc.addEventListener('icegatheringstatechange', () => this.pc.iceGatheringState === 'complete' && r()); setTimeout(r, 1500); });
    this.signal({ type: this.pc.localDescription.type, sdp: this.pc.localDescription.sdp });
  }
  async offer() { this.use(this.pc.createDataChannel('g')); this.use(this.pc.createDataChannel('f', { ordered: false, maxRetransmits: 0 })); await this.pc.setLocalDescription(await this.pc.createOffer()); await this.gather(); }
  async answer(o) { await this.pc.setRemoteDescription(o); await this.pc.setLocalDescription(await this.pc.createAnswer()); await this.gather(); }
  accept(a) { return this.pc.setRemoteDescription(a); }
  send(b) { if (this.ch?.readyState === 'open') try { this.ch.send(b); } catch { /* 緩衝滿了，轉接站那份會到 */ } }
  /** 位置這種「只要最新的」資料，掉了就算了，不重送 */
  fast(b) { const c = this.f?.readyState === 'open' ? this.f : this.ch; if (c?.readyState === 'open' && c.bufferedAmount < 20000) try { c.send(b); return true; } catch { /* 下一筆會補上 */ } return false; }
  close() { if (this.gone) return; this.gone = true; this.up = false; this.pc.close(); this.onState(); }
}

/** 同時接好幾個轉接站：每則訊息都送，收到重複的就丟掉。 */
class Bus {
  constructor(sub, onMsg, onStatus) {
    Object.assign(this, { sub, onMsg, onStatus, links: [], direct: new Map(), seen: new Set(), out: Promise.resolve(), inn: Promise.resolve(), dead: false });
  }
  async start(code) {
    const { topic, key } = await derive(code);
    if (this.dead) return;
    this.topic = topic; this.key = key;
    this.links = brokers().map((u) => new Mqtt(u, [`${topic}/${this.sub}`], (_, b) => this.recv(b), () => this.status()));
  }
  status() {
    const n = this.links.filter((l) => l.up).length, d = [...this.direct.values()].filter((x) => x.up).length;
    if (!this.dead) this.onStatus(n + d, { n, all: this.links.length, d });
  }
  addDirect(tag, signal) {
    this.direct.get(tag)?.close();
    const d = new Direct(signal, (b) => this.recv(b), () => { if (d.gone && this.direct.get(tag) === d) this.direct.delete(tag); this.status(); });
    this.direct.set(tag, d); return d;
  }
  dropDirect(tag) { this.direct.get(tag)?.close(); }
  recv(b) {
    this.inn = this.inn.then(async () => {
      const id = Array.from(b.subarray(0, 12)).join(); // 加密用的亂數，剛好也能當訊息編號
      if (this.seen.has(id)) return; this.seen.add(id);
      if (this.seen.size > 3000) this.seen = new Set([...this.seen].slice(-1500));
      let m; try { m = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, this.key, b.subarray(12)))); } catch { return; }
      if (!this.dead) try { this.onMsg(m); } catch (e) { report(e); } // 一則壞訊息不能讓後面的都收不到
    });
  }
  send(to, m) {
    if (!this.key) return;
    this.out = this.out.then(async () => {
      const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, enc.encode(JSON.stringify(m))));
      const all = new Uint8Array(12 + c.length); all.set(iv); all.set(c, 12);
      later(() => {
        for (const [tag, d] of this.direct) if (!m.to || m.to === tag) d.send(all);
        for (const l of this.links) l.publish(`${this.topic}/${to}`, all);
      });
    });
  }
  /** 即時位置。每一位都有直連就只走直連；不然轉接站也送，但放慢到每秒七次，免得被公共轉接站限流 */
  fast(to, m, need) {
    if (!this.key || this.busy) return; this.busy = true;
    this.out = this.out.then(async () => {
      const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, enc.encode(JSON.stringify(m))));
      const all = new Uint8Array(12 + c.length); all.set(iv); all.set(c, 12); this.busy = false;
      later(() => {
        let ok = 0; for (const d of this.direct.values()) if (d.up && d.fast(all)) ok++;
        const now = Date.now(); if (ok >= need || now - (this.fastAt || 0) < 140) return; this.fastAt = now;
        for (const l of this.links) l.publish(`${this.topic}/${to}`, all);
      });
    });
  }
  /** 手機切走再回來時呼叫。離開太久的連線多半已經死掉，直接重開比等逾時快。 */
  wake() {
    if (document.visibilityState !== 'visible') { this.hid = Date.now(); return false; }
    const long = this.hid && Date.now() - this.hid > 4000; this.hid = 0;
    this.links.forEach((l) => (long ? l.restart() : l.nudge())); return true;
  }
  close() { this.dead = true; this.direct.forEach((d) => d.close()); this.links.forEach((l) => l.close()); }
}

// view 攤平成一層，只傳有變的欄位
const flat = (v) => { const { g, now, t, ...rest } = v, o = {}; for (const [k, x] of Object.entries(rest)) o[k] = JSON.stringify(x ?? null); o['*'] = g ? '1' : '0'; if (g) for (const [k, x] of Object.entries(g)) o['g.' + k] = JSON.stringify(x ?? null); return o; };
const unflat = (o) => { const v = { t: 's', g: o['*'] === '1' ? {} : null }; for (const [k, x] of Object.entries(o)) { if (k === '*') continue; if (k.startsWith('g.')) { if (v.g) v.g[k.slice(2)] = JSON.parse(x); } else v[k] = JSON.parse(x); } return v; };

const SAVE = 'sp-hosting';
/** 這台之前開的房間。同一台電腦可能一頁當直播員、一頁當玩家，所以要認是哪一頁開的 */
export function savedRoom(code, token, tv) { try { const s = JSON.parse(localStorage.getItem(SAVE)); return s && s.code === code && (s.tk ? s.tk === token : !tv) && Date.now() - s.at < 6 * 3600e3 ? Object.assign(s.snap, { v: s.v || OLD }) : null; } catch { return null; } }

/** 房主端 */
export function host(code, hello, on) {
  const snap = savedRoom(code, hello.token, hello.tv), id = rid(4);
  let seq = 0, timer, flushing = false, dead = false, saving = null;
  // 遊戲時鐘。房主接電話、鎖螢幕、重新整理時程式會整個停住，這段時間不算數，遊戲就像按了暫停
  let off = snap?.clk ? Date.now() - snap.clk : 0, tickAt = Date.now();
  const clock = () => { const t = Date.now(), gap = t - tickAt; tickAt = t; if (gap > 3500) { off += gap - 100; on.paused?.(gap); } return t - off; };
  const pulse = setInterval(clock, 500);
  const vault = new Vault(), last = new Map(), peers = new Map(); // peers: tag → {pid, at, n}
  if (snap) for (const p of Object.values(snap.players)) if (p.on && !p.bot) { p.on = false; p.off = snap.clk || Date.now(); }
  const events = [];
  const env = {
    now: clock, random: Math.random, fault: report,
    send(pid, m) {
      if (pid === me) return void setTimeout(() => (m.t === 'e' ? on.event(m) : on.error(m.code)));
      if (m.t === 'err') { for (const [tag, p] of peers) if (p.pid === pid) { bus.send('a', { h: id, to: tag, err: m.code }); peers.delete(tag); } last.delete(pid); return; }
      const same = events.find((e) => e.m === m || JSON.stringify(e.m) === JSON.stringify(m)); if (same) same.to.push(pid); else events.push({ m, to: [pid] });
      room.dirty();
    },
    spot: (pid) => spots[pid], // 規則偶爾要知道人在哪裡（果凍大王追人）
    cast: (k, d) => setSpot(k, d), // 規則自己在動的東西（一大群企鵝），跟大家的位置走同一條即時通道，代號用 '#' 開頭
    changed() { if (!flushing && !dead) { flushing = true; setTimeout(flush, 40); } },
  };
  const room = new Room(code, env, snap);
  let me = null;

  function flush() {
    flushing = false; if (dead) return;
    try { on.state(JSON.parse(JSON.stringify(room.view(me)))); } catch (e) { report(e); } // 複製一份，畫面才不會碰到引擎裡的資料；自己的畫面出錯也要繼續傳給大家
    const pids = [...new Set([...peers.values()].map((p) => p.pid))].filter((p) => room.s.players[p]);
    const all = {}, p = {}, F = pids.map((x) => flat(room.view(x)));
    const keys = new Set(F.flatMap((f) => Object.keys(f)));
    for (const k of keys) {
      const ch = pids.map((x, i) => last.get(x)?.[k] !== F[i][k]);
      if (pids.length > 1 && ch.every(Boolean) && F.every((f) => f[k] === F[0][k])) all[k] = F[0][k];
      else pids.forEach((x, i) => { if (ch[i] && F[i][k] !== undefined) (p[x] ??= {})[k] = F[i][k]; });
    }
    pids.forEach((x, i) => last.set(x, F[i]));
    const ev = events.splice(0);
    if (Object.keys(all).length || Object.keys(p).length || ev.length) bus.send('a', { h: id, n: ++seq, z: off, now: clock(), all, p, ev: ev.map((e) => [e.m, e.to.length >= pids.length ? 0 : e.to]) });
    clearTimeout(timer);
    const at = room.wakeAt(); if (at !== Infinity) timer = setTimeout(() => room.wake(), Math.max(5, at - clock()));
    if (!saving) saving = setTimeout(save, 400);
  }
  function save() {
    clearTimeout(saving); saving = null; if (dead) return;
    try { localStorage.setItem(SAVE, JSON.stringify({ code, v: VER, tk: hello.token, at: Date.now(), snap: { ...room.s, clk: clock() } })); } catch { /* 無痕模式 */ }
  }
  addEventListener('pagehide', save);
  const full = (tag, pid) => { const f = flat(room.view(pid)); last.set(pid, f); bus.send('a', { h: id, to: tag, n: seq, z: off, now: clock(), v: VER, full: f }); };

  // 即時位置：收集每個人最新的一筆，每 66 毫秒一起轉給大家
  const spots = {}; let moved = false;
  const setSpot = (pid, d) => { if (pid && room.s.phase === 'play') { spots[pid] = d; moved = true; } };
  const relayFast = setInterval(() => { if (room.s.phase !== 'play') { for (const k of Object.keys(spots)) delete spots[k]; return; } if (!moved || dead) return; moved = false; on.fast?.({ ...spots }); bus.fast('a', { h: id, f: spots }, peers.size); }, 66);

  // 電腦成員跟著房間一起在房主的手機上跑
  const bots = new Bots(room, spots, setSpot), botTick = setInterval(() => { if (!dead) bots.tick(clock()); }, 55);

  const bus = new Bus('h', (m) => {
    if (!m.tag) return;
    const peer = peers.get(m.tag);
    if (peer) peer.at = clock();
    if (m.t === 'f') return void (peer && setSpot(peer.pid, m.d));
    if (m.t === 'ping') bus.send('a', { h: id, to: m.tag, pong: m.c, z: off, now: clock(), known: !!peer });
    if (m.t === 'join') {
      if (m.v !== VER) return bus.send('a', { h: id, to: m.tag, err: m.v ? 'ver' : 'bad', v: VER }); // 版本不同，請對方換到這一版；很舊的版本只會顯示「請重新整理」
      if (peer && room.s.players[peer.pid]?.on) return full(m.tag, peer.pid); // 重送的加入訊息
      const r = room.join(m);
      if (r.err) return bus.send('a', { h: id, to: m.tag, err: r.err });
      for (const [tag, x] of peers) if (x.pid === r.pid && tag !== m.tag) { bus.send('a', { h: id, to: tag, err: 'moved' }); peers.delete(tag); }
      peers.set(m.tag, { pid: r.pid, at: clock() });
      full(m.tag, r.pid);
    }
    if (!peer) return;
    if (m.t === 'rtc' && RTC) bus.addDirect(m.tag, (sdp) => bus.send('a', { h: id, to: m.tag, rtc: sdp })).answer(m.sdp).catch(() => {});
    if (m.t === 'sync') full(m.tag, peer.pid);
    if (m.t === 'key' && typeof m.p === 'string') vault.give(m.p).then((key) => bus.send('a', { h: id, to: m.tag, key })).catch(() => {});
    if (m.t === 'bye') { room.leave(peer.pid); peers.delete(m.tag); bus.dropDirect(m.tag); }
    if (m.t === 'act') room.act(peer.pid, m.a);
  }, (n, x) => { on.links?.(x); on.status(n > 0, 'relay'); });
  bus.start(code);
  me = room.s.home = room.join({ ...hello }).pid;

  const beat = setInterval(() => {
    bus.send('a', { h: id, n: seq, z: off, hb: 1 });
    for (const [tag, p] of peers) if (clock() - p.at > 14000) { peers.delete(tag); last.delete(p.pid); room.leave(p.pid); bus.dropDirect(tag); }
  }, 2000);
  const back = () => { if (!bus.wake()) save(); else { for (const p of peers.values()) p.at = clock(); room.wake(); } };
  document.addEventListener('visibilitychange', back);
  return {
    act: (a) => room.act(me, a), fast: (d) => setSpot(me, d), now: () => Date.now() - off, rename: () => {}, hosting: true, bots: true, room, seal: (s) => vault.seal(s), open: (s) => vault.open(s),
    /** 房主離開：通知大家，並且不再保留這個房間 */
    leave() { bus.send('a', { h: id, closed: 1 }); this.close(); localStorage.removeItem(SAVE); },
    close() { save(); dead = true; removeEventListener('pagehide', save); clearInterval(beat); clearInterval(pulse); clearInterval(relayFast); clearInterval(botTick); clearTimeout(timer); document.removeEventListener('visibilitychange', back); setTimeout(() => bus.close(), 300); },
  };
}

/** 其他玩家端 */
export function guest(code, hello, on) {
  const tag = rid(6); let F = null, n = -1, hostId = null, offset = 0, best = Infinity, heard = 0, dead = false, wait = new Map(), gap = null, lost = false, joinAt = 0, z = null;
  const t0 = Date.now();
  const say = (m) => bus.send('h', { tag, ...m });
  const vault = new Vault(() => vault.pub().then((p) => !dead && F && say({ t: 'key', p })).catch(() => {}));
  const join = () => { joinAt = Date.now(); say({ t: 'join', ...hello, create: undefined, v: VER }); };
  const fail = (e, v) => { if (!dead) { api.close(); on.error(e, v); } };
  const emit = () => on.state({ ...unflat(F), now: api.now() });
  function apply(m) {
    n = m.n; if (!F) return;
    const you = JSON.parse(F.you), mine = m.p?.[you];
    // 換遊戲時把上一款的欄位清掉
    const next = { ...F, ...m.all, ...mine };
    if (next.gid !== F.gid || next['*'] !== F['*']) for (const k of Object.keys(F)) if (k.startsWith('g.') && !(k in (m.all || {})) && !(k in (mine || {}))) delete next[k];
    const changed = Object.keys(m.all || {}).length || mine; F = next;
    if (changed) emit();
    for (const [e, to] of m.ev || []) if (!to || to.includes(you)) on.event(e);
  }
  const bus = new Bus('a', (m) => {
    if (dead) return; // 已經離開房間了，還在路上的訊息不要理
    if (m.closed) return fail('closed');
    if (hostId && m.h !== hostId && !m.full && !m.err) { if (F && !m.to && Date.now() - joinAt > 2000) join(); return; } // 房主重新整理過
    heard = Date.now(); if (m.z != null && m.z !== z) { if (z != null) offset -= m.z - z; z = m.z; best = Infinity; } // 房主剛剛暫停過，時鐘跟著調
    if (lost) { lost = false; rtcTry = 0; on.status(true); }
    if (m.to) {
      if (m.to !== tag) return;
      if (m.err) return fail(m.err, m.v);
      if (m.full && m.v !== VER) return fail('ver', m.v || OLD);
      if (m.key) vault.take(m.key).catch(() => {});
      if (m.full) { const moved = hostId && hostId !== m.h; hostId = m.h; if (moved) queueMicrotask(() => vault.reset()); F = m.full; n = m.n; wait.clear(); emit(); }
      if (m.rtc) bus.direct.get('host')?.accept(m.rtc).catch(() => {});
      if (m.pong) { const now = Date.now(), rtt = now - m.pong; if (rtt <= best) { best = rtt; offset = m.now + rtt / 2 - now; } if (!m.known && F && now - joinAt > 2000) join(); }
      return;
    }
    if (!F) return;
    if (m.f) return void on.fast?.(m.f);
    if (m.hb) { if (m.n > n && !gap) gap = setTimeout(resync, 400); return; }
    if (m.n <= n) return;
    wait.set(m.n, m);
    while (wait.has(n + 1)) { const x = wait.get(n + 1); wait.delete(n + 1); apply(x); }
    if (wait.size && !gap) gap = setTimeout(resync, 400);
  }, (k, x) => { on.links?.(x); if (k > 0) { if (!F) join(); else say({ t: 'ping', c: Date.now() }); } else if (F) { lost = true; on.status(false, 'relay'); } });
  // 進房後試著跟房主的手機直接相連；不通就過一陣子再試，次數有限
  let rtcTry = 0, rtcAt = 0;
  const direct = () => {
    if (bus.direct.get('host')?.up) { rtcTry = 0; return; }
    if (!RTC || rtcTry >= 6 || Date.now() - rtcAt < 7000 * (rtcTry + 1)) return;
    rtcTry++; rtcAt = Date.now();
    bus.addDirect('host', (sdp) => say({ t: 'rtc', sdp })).offer().catch(() => {});
  };
  const resync = () => { gap = null; if (wait.size && !wait.has(n + 1)) say({ t: 'sync' }); else if (!wait.size) say({ t: 'sync' }); };
  bus.start(code);

  const beat = setInterval(() => {
    const now = Date.now();
    if (!F) { if (now - t0 > 15000) return fail('noroom'); join(); return; }
    if (now - heard > 6500 && !lost) { lost = true; on.status(false, 'host'); }
    if (now - heard > 9000) bus.dropDirect('host'); else direct();
    say({ t: 'ping', c: now }); if (vault.want && !vault.key) vault.ask();
  }, 2500);
  const refresh = setInterval(() => { best = best === Infinity ? best : best * 1.5; }, 60000);
  for (let i = 1; i < 5; i++) setTimeout(() => F && say({ t: 'ping', c: Date.now() }), 1200 * i);
  const back = () => { if (bus.wake()) { rtcTry = 0; if (F) { say({ t: 'ping', c: Date.now() }); say({ t: 'sync' }); } } };
  document.addEventListener('visibilitychange', back);
  addEventListener('online', back);
  const api = {
    bots: true,
    act: (a) => say({ t: 'act', a }), fast: (d) => bus.fast('h', { tag, t: 'f', d }, 1), now: () => Date.now() + offset, rename: (x) => Object.assign(hello, x), seal: (s) => vault.seal(s), open: (s) => vault.open(s),
    leave() { this.close(); },
    close() { if (dead) return; dead = true; say({ t: 'bye' }); clearInterval(beat); clearInterval(refresh); clearTimeout(gap); document.removeEventListener('visibilitychange', back); removeEventListener('online', back); setTimeout(() => bus.close(), 300); },
  };
  return api;
}
