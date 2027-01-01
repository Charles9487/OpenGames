// 史萊姆扛水晶：兩人一隊，一人扛一頭，從礦坑最深處一路搬到洞口。幾隊走同一條路，比誰搬得快、水晶撞壞得少。
// 怎麼走、有沒有撞到，由玩家自己的手機算（haul-sim.js、haul-map.js）。這裡只管大家要一致的事：分隊、走到第幾段、水晶剩多少、石牆、小水晶、名次。
import { PLAN, LEVEL, build } from '../../haul-map.js';

export const INTRO = 9000, LAST = 45000, CAP = { 1: 480000, 2: 720000 }, END = 11000, BONUS = [40, 25, 15, 5], GEM = 4, LOW = 10;
/** 撞到掉多少、站不起來多久、多久內不會再被同一種弄掉（毫秒） */
export const HURT = { wall: [2, 0, 900], rush: [3, 250, 900], mole: [3, 800, 1600], cart: [7, 1200, 2200], drop: [5, 900, 1800], chase: [4, 0, 2500], fall: [6, 700, 1500] };

/** 分隊：至少兩隊，不夠的補電腦；真人先跟真人一隊 */
function teams(R, g) {
  const bot = (p) => !!R.s.players[p]?.bot, men = R.shuffle(g.ps.filter((p) => !bot(p))), com = R.shuffle(g.ps.filter(bot)), n = Math.max(2, Math.ceil(g.ps.length / 2)), all = [...men, ...com]; while (all.length < n * 2) all.push(R.addBot({ fill: 1 }));
  const mates = (R.s.haul ??= {}); if (men.length > 2) for (let z = 0; z < 30; z++) { const o = R.shuffle(men); if (o.every((p, i) => i % 2 || !o[i + 1] || mates[p] !== o[i + 1])) { men.splice(0, men.length, ...o); break; } } // 上一場同隊的盡量拆開
  all.splice(0, men.length, ...men); g.ps = all; const T = Array.from({ length: n }, (_, i) => all.slice(i * 2, i * 2 + 2)); for (const [a, b] of T) { mates[a] = b; mates[b] = a; } return T;
}
const mine = (g, pid) => g.T.findIndex((t) => t.m.includes(pid));
/** 兩頭現在由誰控制。隊友離線時，留下來的人兩頭都管 */
export const owners = (R, t) => { const [a, b] = t.m; return R.on(a) || !R.on(b) ? [a, R.on(b) || !R.on(a) ? b : a] : [b, b]; };
/** 水晶值多少：沒搬出來的只算一半，再照走了多少路打折 */
export const worth = (t) => Math.round(t.fin ? t.hp : (t.hp / 2) * Math.min(1, (t.z + t.s) / t.all));
export const score = (t) => worth(t) + t.gem * GEM + (t.fin ? BONUS[Math.min(3, t.rank)] : 0);
/** 現在誰走在前面 */
export const order = (T) => T.map((t, i) => i).sort((a, b) => (T[a].fin ?? 9e15) - (T[b].fin ?? 9e15) || T[b].z - T[a].z || T[b].s - T[a].s || a - b);
/** 結算的名次：看總分，同分看誰先到 */
export const ranking = (T) => T.map((t, i) => i).sort((a, b) => score(T[b]) - score(T[a]) || (T[a].fin ?? 9e15) - (T[b].fin ?? 9e15) || a - b);

function stop(R, g, now) { g.phase = 'end'; g.over = now; g.until = now + END; }
function finish(R, g) {
  const o = ranking(g.T), sc = {}, nm = (t) => t.m.map((p) => `{${p}}`).join('和'), w = g.T[o[0]], notes = []; for (const t of g.T) for (const p of t.m) sc[p] = score(t);
  const f = g.T.find((t) => t.rank === 0); if (f) { const S = Math.round((f.fin - g.go) / 1000); notes.push(`${nm(f)}最快搬出洞口，花了${S >= 60 ? ` ${Math.floor(S / 60)} 分` : ''} ${S % 60} 秒`); }
  const neat = [...g.T].filter((t) => t.fin).sort((a, b) => b.hp - a.hp)[0]; if (neat && neat !== f) notes.push(`${nm(neat)}的水晶最完整，還剩 ${Math.round(neat.hp)}`);
  const top = (k, min, text) => { const t = [...g.T].sort((a, b) => b.n[k] - a.n[k])[0]; if (t.n[k] >= min) notes.push(text(nm(t), t.n[k])); };
  top('cart', 2, (a, n) => `${a}被礦車撞了 ${n} 次`); top('fall', 2, (a, n) => `${a}掉進水裡 ${n} 次`); top('mole', 4, (a, n) => `${a}撞到地鼠 ${n} 次`); if (notes.length < 4) top('heave', 5, (a, n) => `最有默契：${a}一起喊了 ${n} 次嘿咻`);
  R.finish(sc, { extra: { title: `${nm(w)}搬得最漂亮！`, notes: notes.slice(0, 4) } });
}

export default {
  min: 1, opts: { len: [1, 2], lv: [1, 2, 3] },
  start(R, g) {
    const now = R.now(); g.lv = g.opt.lv || 2; g.zs = PLAN[g.opt.len || 2]; g.T = teams(R, g).map((m) => ({ m, all: g.zs.length, z: 0, s: 0, hp: 100, gem: 0, st: 0, up: 0, hv: {}, ep: 0, cp: [0, 0, 0], zt: 0, back: 0, fin: null, rank: null, hurt: {}, n: { cart: 0, fall: 0, mole: 0, heave: 0, wall: 0 } }));
    g.open = []; g.got = {}; g.phase = 'team'; g.until = now + INTRO; g.end = now + CAP[g.opt.len || 2]; g.rush = 0; g.go = 0; g.over = 0;
  },
  /** 中途進來的人接手一位電腦，優先救沒有真人的隊 */
  late(R, g, pid) {
    const bot = (p) => !!R.s.players[p]?.bot, t = g.phase !== 'end' && !g.ps.includes(pid) && g.T.filter((x) => !x.fin && x.m.some(bot)).sort((a, b) => a.m.filter(bot).length - b.m.filter(bot).length)[0]; if (!t) return;
    const out = t.m.find(bot); t.m[t.m.indexOf(out)] = pid; g.ps[g.ps.indexOf(out)] = pid; if (R.s.players[out]?.fill) R.drop(out);
  },
  act(R, g, pid, m) {
    const now = R.now(); this.tick(R, g, now); if (R.s.phase !== 'play') return; const i = mine(g, pid), t = g.T[i]; if (!t) return;
    if (g.phase === 'team') { if (m.k === 'ok') { (g.ok ??= {})[pid] = 1; if (g.ps.every((p) => g.ok[p] || !R.on(p) || R.s.players[p]?.bot)) g.until = Math.min(g.until, now + 300); } return; }
    if (g.phase !== 'play' || t.fin || now < g.go) return; const M = build(g.zs);
    if (m.k === 'at' && m.z === t.z && m.s >= 0 && m.s <= 1) t.s = Math.max(t.s, +m.s || 0); // 走了多少，排名次用
    if (m.k === 'zone' && m.z === t.z + 1 && m.z < g.zs.length && now > t.zt + 4000) { t.z = m.z; t.s = 0; t.zt = now; t.cp = [m.z, 0, 0]; t.back = 0; t.hp = Math.min(100, t.hp + 5); R.event({ k: 'zone', i, z: t.z }); }
    if (m.k === 'heave' && now > (t.hv[pid] || 0) + 250) { // 兩個人差不多同時按才算
      t.hv[pid] = now; const o = owners(R, t), both = o[0] === o[1] || o.every((p) => now - (t.hv[p] || -1e9) < LEVEL[g.lv].sync); if (both && now > t.up + 1100) { t.up = now; t.hv = {}; t.n.heave++; R.event({ k: 'heave', i }); } else R.event({ k: 'hey', i, pid });
    }
    if (m.k === 'break' && M.gates[m.g]?.z === t.z && !g.open.includes(m.g) && now < t.up + 1500) { g.open.push(m.g); R.event({ k: 'break', i, g: m.g }); for (const p of t.m) R.stat(p, 'boom'); }
    if (m.k === 'gem' && M.gems[m.g] && g.got[m.g] === undefined && Math.abs(M.gems[m.g].z - t.z) < 2) { g.got[m.g] = i; t.gem++; R.event({ k: 'gem', i, g: m.g, pid }); }
    if (m.k === 'hit' && Object.hasOwn(HURT, m.w)) {
      const [d, st, gap] = HURT[m.w]; if (now < (t.hurt[m.w] || 0)) return; t.hurt[m.w] = now + gap; const was = t.hp; t.hp = Math.max(LOW, t.hp - d * LEVEL[g.lv].dmg); if (st) t.st = now + st; if (m.w in t.n) t.n[m.w]++;
      if (m.w === 'chase') t.back += 10; if (m.w === 'fall') { t.ep++; t.cp = [t.z, Math.max(0, Math.min(400, m.cp | 0)), m.o ? 1 : 0]; } R.event({ k: 'hit', i, w: m.w, pid, d: Math.round(was - t.hp) });
    }
    if (m.k === 'out' && t.z === g.zs.length - 1 && now > t.zt + 6000) {
      t.fin = now; t.rank = g.T.filter((x) => x.fin && x !== t).length; R.event({ k: 'out', i, rank: t.rank }); for (const p of t.m) if (!t.rank) R.stat(p, 'fast', 3); if (g.T.every((x) => x.fin)) { g.end = now; g.until = now; return stop(R, g, now); } if (!g.rush) { g.rush = 1; g.end = Math.min(g.end, now + LAST); }
    }
  },
  wake(R, g) { return g.phase === 'play' ? g.end : g.until; },
  tick(R, g, now) {
    if (g.phase === 'team' && now >= g.until) { g.phase = 'play'; g.go = now + 3600; g.end = g.go + CAP[g.opt.len || 2]; for (const t of g.T) t.zt = g.go; return; }
    if (g.phase === 'play' && now >= g.end) return stop(R, g, now);
    if (g.phase === 'end' && now >= g.until) finish(R, g);
  },
  view(R, g) { const { ps, phase, until, end, rush, go, over, lv, zs, open, got } = g; return { ps, phase, until, end, rush, go, over, lv, zs, open, got, T: g.T.map((t) => ({ ...t, o: owners(R, t) })) }; },
};
