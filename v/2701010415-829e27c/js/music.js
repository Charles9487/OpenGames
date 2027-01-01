// 音樂：只從一台放（直播那台，沒有就房主的手機），免得每支手機各放各的。樂譜在 audio/songs.js、audio/scenes.js，演奏在 audio/engine.js。
// 什麼時候放哪一首、多緊張，由 score.js 決定；這裡只負責開始、停止和音量。
import { sound } from './ui.js';
import { Band } from './audio/engine.js';
import { JING, VOL, songOf } from './audio/book.js';

let band = null, cur = null, timer = null, vol = VOL, mult = 1, lost = true, want = {};
const ctx = () => (sound.ctx?.state === 'running' && !sound.muted && !document.hidden ? sound.ctx : null);
function pump() {
  const ac = ctx(); if (!ac) { if (band?.cur) band.stop(sound.ctx.currentTime); lost = true; return; }
  if (!band) { band = new Band(ac, ac.destination, { live: true, vol, rev: !(navigator.deviceMemory < 3) }); Object.assign(band.st, want); lost = true; }
  const S = songOf(cur); if (lost && S) { band.play(S, ac.currentTime); lost = false; } if (band.cur && !band.cur.end && band.cur.at < ac.currentTime) band.cur.at = ac.currentTime + 0.04; band.run(ac.currentTime + 0.3);
}
export const music = {
  /** 換歌。jin：中間先放一段短音樂 */
  play(id, jin) { const k = songOf(id) ? id : null; if (k === cur) return; if (!k) return this.stop(); cur = k; mult = 1; timer ??= setInterval(pump, 80); const ac = ctx(); if (!ac || !band) { lost = true; return; } band.st.heat = want.heat || 0; band.play(songOf(k), ac.currentTime, JING[jin]); lost = false; },
  /** 換關、天黑：插一段短音樂，放完接著原本那首 */
  cut(jin) { const ac = ctx(); if (ac && band && cur && JING[jin]) band.cut(JING[jin], ac.currentTime); },
  /** 關鍵時刻：停半拍，再一聲重擊。k 看 engine.js 的 STING */
  sting(k) { const ac = ctx(); if (ac && band?.cur) band.sting(k, ac.currentTime); },
  /** 現在的氣氛：heat 0 到 1、hot 激戰版、soft 只留伴奏、act 第幾個時間、sp 速度、beat 心跳、wob 搖晃、last 滴答聲、hush 安靜、low 小聲 */
  mood(o) { want = { ...want, ...o, sp: (o.sp || 1) * mult }; band?.set(want); },
  stop() { clearInterval(timer); timer = null; cur = null; if (band && sound.ctx) band.stop(sound.ctx.currentTime); },
  speed(x) { mult = x; }, get id() { return cur; }, get band() { return band; }, get want() { return want; }, set volume(v) { vol = v; if (band) band.vol.gain.value = v; },
};
