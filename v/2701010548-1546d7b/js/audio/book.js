// 曲目表：所有曲子的代號，和「不播放、直接算成聲音」（檢查、試聽檔、demo 影片用）。這裡不碰畫面。
import { Band } from './engine.js';
import { SONG, JING } from './songs.js';
import { SCENE, sceneSong } from './scenes.js';
import { GAIN } from './gain.js';
export { SONG, JING, SCENE };

/** 所有曲子：遊戲用代號，躲貓貓用「hide:場景名稱」，短音樂用「jing:名稱」 */
export const ALL = { ...SONG, ...Object.fromEntries(Object.entries(SCENE).map(([k, v]) => ['hide:' + k, v])), ...Object.fromEntries(Object.entries(JING).map(([k, v]) => ['jing:' + k, v])) };
for (const [k, S] of Object.entries(ALL)) S.g = GAIN[k] ?? 0.55; // 每首調成差不多大聲，數字由 test/music.mjs 算出來
export const songOf = (id) => (id?.startsWith('hide:') ? sceneSong(id.slice(5)) : ALL[id]);

/** 音樂整體多大聲 */
export const VOL = 0.62;
/** 不播放，直接算成聲音。plan：[[第幾秒, 氣氛], …]，也可以是 [秒, { jin }]、[秒, { sting }] */
export async function render(id, sec, plan, sr = 44100) {
  const ac = new OfflineAudioContext(2, Math.ceil(sec * sr), sr), b = new Band(ac, ac.destination, { vol: VOL }), S = songOf(id), once = id.startsWith('jing:'), P = plan || [[0, { heat: 0.15, hot: false }], [sec * 0.33, { heat: 0.75 }], [sec * 0.62, { hot: true }]];
  Object.assign(b.st, { heat: P[0]?.[1].heat || 0, act: P[0]?.[1].act || 0 }); if (once) b.play(null, 0, S); else b.play(S, 0); P.forEach(([t, o], i) => { b.run(t); const { jin, sting, ...m } = o; if (jin) b.cut(JING[jin], t); if (sting) b.sting(sting, t); b.set(m, t); if (P[i + 1]) return; b.run(sec); }); return ac.startRendering();
}
