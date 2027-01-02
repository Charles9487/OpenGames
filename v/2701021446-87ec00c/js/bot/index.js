// 電腦成員：在房主的手機上跟著房間引擎一起跑，讓人少的時候也能玩。
// 每位電腦只做真人做得到的動作（room.act 和即時位置），反應時間和失誤用亂數，強度每隻不同。
import { load } from '../engine/load.js';
import { rnd } from './util.js';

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

// 一款一個檔案，分開載入：哪一款的電腦壞了，別款的照常
const quick = () => import('./quick.js');
const PLAY = {};
export const ready = load(PLAY, {
  night: () => import('./night.js'), blast: () => import('./blast.js'), slap: () => import('./slap.js'), fish: () => import('./fish.js'), fit: () => import('./fit.js'), rumble: () => import('./rumble.js'), rope: () => import('./rope.js'), hide: () => import('./hide.js'), train: () => import('./train.js'), haul: () => import('./haul.js'), stair: () => import('./stair.js'), herd: () => import('./herd.js'), brawl: () => import('./brawl.js'), bomb: () => import('./bomb.js'), face: () => import('./face.js'),
  trip: () => import('./trip.js'), kart: () => import('./kart.js'), micro: quick, pop: quick, kitchen: quick, draw: quick, color: quick, red: quick,
});
