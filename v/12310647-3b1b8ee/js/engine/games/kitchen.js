// 雞同鴨講廚房：指令在你手上，廚具常常在別人手上，只能用喊的。
const B = ['切蔥花', '敲雞蛋', '剁蒜頭', '甩麵糰', '翻鍋', '刮魚鱗', '擠檸檬', '撒胡椒', '拍小黃瓜', '搖珍珠', '倒米酒', '撈浮沫', '剝蝦殼', '揉湯圓', '炸雞排', '加辣椒', '磨菜刀', '試味道', '灑香菜', '趕蒼蠅'];
const T = ['抽油煙機', '電鍋', '烤箱燈', '洗碗機', '水龍頭', '冰箱門', '瓦斯桶', '果汁機', '收音機', '保溫燈', '氣炸鍋', '電風扇'];
const S = ['爐火', '鹽巴', '冷氣', '油溫', '勾芡', '攪拌機', '蒸籠', '音響', '醬油', '麵粉'];
const C = [['湯頭', ['清燉', '紅燒', '麻辣']], ['麵條', ['細麵', '寬麵', '冬粉']], ['甜度', ['無糖', '微糖', '全糖']], ['冰塊', ['去冰', '少冰', '正常']],
  ['牛排', ['三分', '七分', '全熟']], ['鍋蓋', ['蓋緊', '半開', '拿掉']], ['圍裙', ['紅色', '藍色', '黃色']], ['客人', ['微笑', '道歉', '裝忙']]];
const LEN = 120000;
const RUSH = ['蟑螂出現了！', '鍋子起火了！', '湯要滿出來了！', '評審突然來了！'], RUSH_AT = [38000, 80000], RUSH_LEN = 6500;

function deal(R, g) {
  const n = g.ps.length;
  const per = n <= 2 ? 6 : n <= 5 ? 5 : n <= 10 ? 4 : 3;
  const all = [
    ...B.map((n) => ({ type: 'b', name: n })),
    ...T.map((n) => ({ type: 't', name: n, v: 0 })),
    ...S.map((n) => ({ type: 's', name: n, v: 0 })),
    ...C.map(([n, o]) => ({ type: 'c', name: n, opts: o, v: 0 })),
  ];
  // 每個人盡量四種都拿到
  const by = { b: [], t: [], s: [], c: [] };
  for (const c of R.shuffle(all)) by[c.type].push(c);
  g.ctl = {}; g.own = {};
  let id = 0;
  const kinds = ['s', 'b', 't', 'c'];
  g.ps.forEach((p, i) => {
    g.own[p] = [];
    for (let k = 0; k < per; k++) {
      let kind = kinds[(k + i) % 4];
      if (!by[kind].length) kind = kinds.find((x) => by[x].length);
      if (!kind) break;
      const c = { id: 'c' + (++id), pid: p, ...by[kind].pop() };
      if (c.type === 't') c.v = R.int(2);
      if (c.type === 's') c.v = R.int(5);
      if (c.type === 'c') c.v = R.int(3);
      g.ctl[c.id] = c; g.own[p].push(c.id);
    }
  });
}

const orderTime = (g) => Math.max(6500, 14500 - g.level * 1300);

function order(R, g, pid) {
  const busy = new Set(Object.values(g.ord).map((o) => o.cid));
  const on = Object.values(g.ctl).filter((c) => !busy.has(c.id) && R.on(c.pid));
  if (!on.length) { delete g.ord[pid]; return; }
  const others = on.filter((c) => c.pid !== pid), mine = on.filter((c) => c.pid === pid);
  const c = R.pick(others.length && (R.rand() < 0.8 || !mine.length) ? others : mine.length ? mine : on);
  let want = 1, text = `${c.name}！`;
  if (c.type === 't') { want = c.v ? 0 : 1; text = `${want ? '打開' : '關掉'}${c.name}`; }
  if (c.type === 's') { want = (c.v + 1 + R.int(4)) % 5; text = `${c.name}調到 ${want}`; }
  if (c.type === 'c') { want = (c.v + 1 + R.int(2)) % 3; text = `${c.name}要「${c.opts[want]}」`; }
  const dur = orderTime(g);
  g.ord[pid] = { cid: c.id, want, text, dur, until: R.now() + dur, n: ++g.on };
}

// 突發事件：全員狂點。期間大家的指令暫停計時。
function rush(R, g, now) {
  g.phase = 'rush'; g.rushes++;
  g.rush = { text: R.pick(RUSH.filter((t) => t !== g.rush?.text)), need: g.ps.filter((p) => R.on(p)).length * 14, got: 0, t: now, until: now + RUSH_LEN };
}
function rushEnd(R, g, now) {
  const ok = g.rush.got >= g.rush.need, gone = now - g.rush.t;
  for (const o of Object.values(g.ord)) o.until += gone;
  g.hp = ok ? Math.min(100, g.hp + 15) : g.hp - 15;
  g.phase = 'cook'; R.event({ k: 'rush', ok });
}

function end(R, g) {
  const n = g.ps.length;
  const alive = g.hp > 0;
  const rate = g.ok / Math.max(1, g.ok + g.miss);
  const stars = !alive ? (R.now() - g.t0 > LEN * 0.6 ? 1 : 0) : rate > 0.85 ? 3 : rate > 0.65 ? 2 : 1;
  const best = (o) => { const e = Object.entries(o).sort((a, b) => b[1] - a[1])[0]; return e && e[1] ? { id: e[0], n: e[1] } : null; };
  const scores = {};
  for (const p of g.ps) { scores[p] = g.ok * 10; R.stat(p, 'shout', g.shout[p] || 0); R.stat(p, 'hands', g.hands[p] || 0); }
  R.finish(scores, { coop: 2 + stars, extra: { alive, stars, ok: g.ok, miss: g.miss, shout: best(g.shout), hands: best(g.hands), n } });
}

export default {
  min: 1,
  start(R, g) {
    Object.assign(g, { hp: 100, ok: 0, miss: 0, level: 0, ord: {}, on: 0, shout: {}, hands: {}, rushes: 0, rush: null });
    deal(R, g);
    g.t0 = R.now() + 3500; g.phase = 'ready'; g.until = g.t0;
  },
  gone(R, g, pid) {
    // 有人離線：他的指令和指到他廚具的指令都換掉
    delete g.ord[pid];
    for (const [p, o] of Object.entries(g.ord)) if (g.ctl[o.cid].pid === pid) order(R, g, p);
  },
  act(R, g, pid, m) {
    if (g.phase === 'rush' && m.k === 'mash' && g.ps.includes(pid)) {
      g.rush.got += Math.max(0, Math.min(10, Math.round(m.n) || 0));
      if (g.rush.got >= g.rush.need) rushEnd(R, g, R.now());
      return;
    }
    if (g.phase !== 'cook' || m.k !== 'set') return;
    const c = g.ctl[m.id];
    if (!c || c.pid !== pid) return;
    const v = Number(m.v);
    if (c.type === 't') c.v = v ? 1 : 0;
    if (c.type === 's') c.v = Math.max(0, Math.min(4, Math.round(v) || 0));
    if (c.type === 'c') c.v = Math.max(0, Math.min(2, Math.round(v) || 0));
    const got = c.type === 'b' ? 1 : c.v;
    for (const [p, o] of Object.entries(g.ord)) {
      if (o.cid !== c.id || o.want !== got) continue;
      g.ok++; g.hp = Math.min(100, g.hp + 1);
      g.shout[p] = (g.shout[p] || 0) + 1;
      g.hands[pid] = (g.hands[pid] || 0) + 1;
      g.level = Math.min(6, Math.floor(g.ok / (3 + g.ps.length)));
      R.event({ k: 'dish', from: p, by: pid });
      order(R, g, p);
    }
  },
  wake(R, g) {
    if (g.phase === 'ready') return g.until;
    if (g.phase === 'rush') return g.rush.until;
    let t = g.t0 + (RUSH_AT[g.rushes] ?? LEN);
    for (const o of Object.values(g.ord)) t = Math.min(t, o.until);
    if (g.phase === 'cook' && g.ps.some((p) => R.on(p) && !g.ord[p])) t = Math.min(t, g.refill || Infinity);
    return t;
  },
  tick(R, g, now) {
    if (g.phase === 'ready') { g.phase = 'cook'; for (const p of g.ps) if (R.on(p)) order(R, g, p); g.refill = now + 1000; return; }
    if (g.phase === 'rush') { rushEnd(R, g, now); if (g.hp <= 0) end(R, g); return; }
    if (now >= g.t0 + (RUSH_AT[g.rushes] ?? Infinity)) return rush(R, g, now);
    for (const [p, o] of Object.entries(g.ord)) {
      if (now < o.until) continue;
      g.miss++;
      g.hp -= Math.max(4, Math.min(12, 40 / g.ps.length));
      R.event({ k: 'miss', from: p });
      order(R, g, p);
    }
    if (now >= g.refill) { for (const p of g.ps) if (R.on(p) && !g.ord[p]) order(R, g, p); g.refill = now + 1000; }
    if (g.hp <= 0 || now >= g.t0 + LEN) end(R, g);
  },
  view(R, g, pid) {
    const o = g.ord[pid];
    return {
      ps: g.ps, phase: g.phase, hp: Math.max(0, Math.round(g.hp)), ok: g.ok, miss: g.miss, level: g.level, t0: g.t0, end: g.t0 + LEN,
      rush: g.phase === 'rush' ? { text: g.rush.text, need: g.rush.need, got: Math.min(g.rush.got, g.rush.need), until: g.rush.until, dur: RUSH_LEN } : null,
      ctl: (g.own[pid] || []).map((id) => { const { pid: _, ...c } = g.ctl[id]; return c; }),
      ord: o ? { text: o.text, dur: o.dur, until: o.until, n: o.n } : null,
    };
  },
};
