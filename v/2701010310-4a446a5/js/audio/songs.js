// 每款遊戲的配樂、大廳、結果和短音樂。躲貓貓十六個場景在 scenes.js。全部原創。
//
// 一首歌：bpm 速度（四分音符）、bar 一小節幾格（一格是八分音符，預設 8）、sw 搖擺、form 段落順序、hot 激戰版的段落順序、hx 激戰版快多少、up 激戰版升幾個半音、
//   amb 環境音 [名稱, 音量]（給陣列就照第幾個時間換）、rv 殘響秒數、wet 殘響多少、g 整首音量、bp 和 tr 照第幾個時間改速度和調。
// P 是聲部：i 樂器（synth.js 的 I，給陣列就照時間換）、v 音量、p 左右、r 殘響、o 高低八度、h 戰況多熱才出現（[從, 到]；超過 1 只在激戰版）、q:1 說明頁和休息時也要、a:'01' 只在第幾個時間出現、on 'first'／'last'／'even' 小節。
//   旋律寫在段落裡：一格一個音，_ 延長、- 休息、逗號把一格平分。arp 分散和弦（數字是第幾個和弦音）、comp 和弦節奏、bass 低音（1 根音 5 五度 3 三度 8 高八度 a 下一個和弦的前導音）、kit 鼓（X 重 x 普通 o 輕）、of 跟著別的聲部（third 低三度合唱、oct 八度、dly 慢幾格當回音）。
// 改完跑 node test/music.mjs，會檢查小節數、跟和弦合不合、音量。
const PUSH = { k: 'X...x...X...x...', s: '....X..o....X.oo', o: '..x...x...x...x.', h: 'xoxoxoxoxoxoxoxo' }, CR = { kit: { cr: 'X.......' }, on: 'first', h: 1.2, v: 0.8 };
const third = (i, v, h, o = {}) => ({ of: 'm', third: 1, i, v, h, p: 0.3, ...o }), echo = (i, v, o = {}) => ({ of: 'm', dly: 3, i, v, p: -0.45, r: 0.6, ...o }), high = (i, v, h = 1.2, o = {}) => ({ of: 'm', o: 1, i, v, h, ...o });

export const SONG = {
  // 大廳：原本的旋律留著，多了第二段和伴奏
  lobby: { bpm: 108, sw: 0.14, form: ['A', 'A', 'B', 'A'], rv: 1, wet: 0.35,
    P: { m: { i: 'chip', v: 0.4, r: 0.2 }, t: third('marim', 0.3, 0.12, { on: 'even' }), a: { i: 'tri', v: 0.2, arp: '03102130', at: 'c5', p: -0.3, q: 1 }, c: { i: 'uke', v: 0.15, comp: '..x...xo', at: 'g3', strum: 0.012, p: 0.25, q: 1 }, bass: { i: 'tri', v: 0.5, bass: '1-..5-..', q: 1 }, d: { v: 0.6, q: 1, kit: { k: 'x...x...', s: '....x...', h: '.x.x.x.x' } }, d2: { v: 0.6, h: 0.25, kit: { sh: 'xoxoxoxoxoxoxoxo', clap: '....x...' } }, f: { v: 0.6, h: 0.38, on: 'last', kit: { tH: '........x.x.....', tM: '............x.x.' } } },
    A: { ch: 'C Am F G C Am Dm G', m: 'g5 - e5 - g5 - a5 _ | g5 _ e5 - c5 _ - - | a5 - f5 - a5 - c6 _ | b5 _ a5 _ g5 _ - - | e6 - d6 - c6 - g5 _ | a5 _ c6 - a5 _ - - | f5 - a5 - d6 - c6 _ | b5 _ g5 _ - - - -' },
    B: { ch: 'F G Em Am Dm G C C', m: 'a5 _ c6 _ a5 g5 f5 _ | g5 _ b5 _ g5 _ d5 _ | g5 _ e5 _ b4 _ e5 _ | a5 _ _ _ c6 _ - - | f5 - a5 - d6 - a5 - | b5 - d6 - g5 _ - - | e5 g5 c6 - e6 - d6 - | c6 _ _ _ - - - -' } },
  // 夜市（煮菜）：客人越多，鑼鼓越忙
  night: { bpm: 126, sw: 0.1, form: ['A', 'A', 'B', 'A'], hot: ['A', 'B'], hx: 1.13, rv: 0.9, wet: 0.3,
    P: { m: { i: 'chip', v: 0.38, r: 0.2 }, y: { of: 'm', i: 'yue', v: 0.34, h: 0.15, p: 0.25 }, hm: third('suona', 0.17, 0.62, { p: -0.3 }), up: high('dizi', 0.2), c: { i: 'vih', v: 0.15, comp: '..x...x.', at: 'a3', strum: 0.01, p: -0.25, q: 1 }, bass: { i: 'sbass', v: 0.5, bass: '1.18.151', h: [0, 1.2], q: 1 }, bh: { i: 'sbass', v: 0.5, bass: '1118118a', h: 1.2 },
      d: { v: 0.6, h: [0, 1.2], q: 1, kit: { k: 'x...x...', s: '..x...xx', h: '.x.x.x.x' } }, d1: { v: 0.6, h: 0.2, kit: { cow: 'x..x..x.', wH: '......xx' } }, d2: { v: 0.6, h: 0.45, kit: { tr: 'x.xxx.xxx.xxx.xx', tb: '..x...x.' } }, d3: { v: 0.55, h: 0.7, kit: { tg: 'X..x..x.X..x.xx.', xg: '....x...........' } }, dh: { v: 0.65, h: 1.2, kit: PUSH }, cr: CR, f: { v: 0.6, h: 0.3, on: 'last', kit: { bo: '........x.x.xxx.' } } },
    A: { ch: 'Am Am F G Am C Dm E', m: 'a5 - c6 d6 e6 - d6 c6 | a5 - g5 - a5 _ - - | c6 - a5 g5 f5 - g5 a5 | g5 - d5 - e5 _ - - | a5 - c6 d6 e6 - g6 e6 | d6 - c6 - e6 _ - - | d6 c6 a5 - d6 c6 a5 - | b5 - g#5 - e5 _ - -' },
    B: { ch: 'F G Am Am F G E E', m: 'a5 _ c6 a5 f5 - a5 - | b5 _ d6 b5 g5 - b5 - | c6 - e6 - d6 c6 a5 - | e5 - a5 - c6 _ - - | f5 a5 c6 - a5 - f5 - | g5 b5 d6 - b5 - g5 - | g#5 - b5 - e6 _ d6 _ | b5 _ g#5 _ e5 _ - -' } },
  // 爆破戰：前兩關越打越多鼓，淹水決戰換激戰版
  blast: { bpm: 140, form: ['A', 'A', 'B'], hot: ['B', 'A'], hx: 1.12, rv: 0.8, wet: 0.28,
    P: { m: { i: 'chip', v: 0.38, r: 0.2 }, hm: third('pulse', 0.2, 0.35), up: high('lead', 0.2), c: { i: 'clav', v: 0.13, comp: '..x..x..', at: 'a3', p: -0.3, h: 0.15 }, pd: { i: 'strg', v: 0.1, comp: 'x-------', at: 'a3', h: 0.55, r: 0.4 }, bass: { i: 'sbass', v: 0.52, bass: '1.81.151', h: [0, 1.2], q: 1 }, bh: { i: 'sbass', v: 0.52, bass: '11811181', h: 1.2 },
      d: { v: 0.62, h: [0, 1.2], q: 1, kit: { k: 'x...x...', s: '..x...x.', h: '.x.x.x.x' } }, d1: { v: 0.6, h: 0.3, kit: { h: 'xoxoxoxoxoxoxoxo', clap: '....x...' } }, d2: { v: 0.6, h: 0.6, kit: { tL: 'x.....x.........', tM: '..........x.....', tH: '............x.x.' } }, dh: { v: 0.66, h: 1.2, kit: PUSH }, cr: CR, f: { v: 0.6, h: 0.1, on: 'last', kit: { s: '........x.x.xxxx' } } },
    A: { ch: 'Dm Dm Bb C Dm F Gm A', m: 'd5 - f5 d5 - a5 - g#5 | a5 - f5 - d5 _ - - | f5 - a#5 f5 - d6 - c6 | c6 - g5 - e5 _ - - | d5 - f5 d5 - a5 - d6 | c6 - a5 - f5 _ - - | g5 a#5 d6 - a#5 g5 - - | a5 - c#6 - e6 _ - -' },
    B: { ch: 'Bb C Dm Dm Bb C A A', m: 'd6 - bb5 - f5 - bb5 - | c6 - g5 - e5 - g5 - | a5 d6 - a5 f5 - a5 - | d6 _ _ _ - - - - | bb5 - d6 bb5 f5 - d5 - | g5 - c6 g5 e5 - g5 - | a5 - c#6 - e6 - c#6 - | a5 - a5 a5 c#6 _ - -' } },
  // 魔王：果凍大王、大魚王、機器人大魔王。血剩一半以下換激戰版
  boss: { bpm: 148, form: ['A', 'B'], hot: ['B', 'A'], hx: 1.1, up: 1, rv: 1.3, wet: 0.4,
    P: { m: { i: 'brass', v: 0.36, r: 0.35 }, hm: third('brass', 0.2, 0.4), up: high('chip', 0.24), st: { i: 'strg', v: 0.13, comp: 'x---x---', at: 'a3', r: 0.5 }, os: { i: 'pizz', v: 0.3, arp: '0102010201020102', at: 'd4', p: 0.35, h: 0.2 }, bass: { i: 'tuba', v: 0.5, bass: '1..1..11', q: 1 }, b2: { i: 'sbass', v: 0.34, bass: '11111111', h: 0.5 },
      d: { v: 0.66, q: 1, kit: { taiko: 'X..x..x.', tg: '......xx' } }, d1: { v: 0.6, h: 0.3, kit: { s: '....X...', h: 'xxxxxxxx' } }, dh: { v: 0.64, h: 1.2, kit: PUSH }, cr: { kit: { cr: 'x.......' }, on: 'first', v: 0.7 }, f: { v: 0.66, on: 'last', kit: { tL: '........xx......', tM: '..........xx....', tH: '............xxxx' } } },
    A: { ch: 'Dm Dm Eb Dm Gm Dm A A', m: 'd5 _ d5 f5 a5 _ g#5 _ | a5 _ _ _ f5 _ d5 _ | eb5 _ eb5 g5 bb5 _ a5 g5 | a5 _ f5 _ d5 _ - - | g5 _ bb5 _ d6 _ c6 bb5 | a5 _ f5 _ d5 _ f5 _ | e5 _ g5 _ c#6 _ e6 _ | c#6 _ _ _ a5 _ - -' },
    B: { ch: 'Bb C Dm Dm Eb Eb A7 A7', m: 'f5 _ bb5 _ d6 _ bb5 _ | e5 _ g5 _ c6 _ g5 _ | f5 _ a5 _ d6 _ _ _ | d6 - d6 - a5 _ f5 _ | g5 _ bb5 _ eb6 _ _ _ | d6 _ bb5 _ g5 _ eb5 _ | e5 _ g5 _ a5 _ c#6 _ | e6 _ _ _ c#6 _ - -' } },
  // 心臟病：躡手躡腳，牌越疊越高越快
  slap: { bpm: 122, form: ['A', 'A', 'B', 'A'], hot: ['B', 'A'], hx: 1.1, hb: 0, rv: 0.9, wet: 0.32,
    P: { m: { i: 'chip', v: 0.48, r: 0.2 }, t: { of: 'm', oct: 1, i: 'pizz', v: 0.4, p: 0.2, q: 1 }, hm: third('clar', 0.26, 0.45), up: { of: 'm', oct: 1, i: 'xylo', v: 0.28, h: 0.75 }, c: { i: 'pizz', v: 0.2, comp: '..x...x.', at: 'a3', p: -0.3 }, bass: { i: 'bass', v: 0.6, bass: '1...5...', h: [0, 0.3], q: 1 }, b2: { i: 'bass', v: 0.6, bass: '1.5.8.5.', h: [0.3, 9] },
      d: { v: 0.62, q: 1, kit: { k: 'x...x.x.', fs: '..x...x.' } }, d1: { v: 0.6, h: 0.25, kit: { br: 'x.xxx.xx' } }, d2: { v: 0.62, h: 0.5, kit: { h: 'xoxoxoxoxoxoxoxo', rim: '...x..x.' } }, d3: { v: 0.6, h: 0.78, kit: { s: '....X...', tL: 'x.x.............' } }, dh: { v: 0.64, h: 1.2, kit: PUSH }, cr: CR },
    A: { ch: 'Am Am Am E F Dm E E', m: 'a4 - - c5 - - e5 - | d#5 - e5 - - - - - | a4 - - c5 - - e5 - | g#5 - e5 - - - - - | f5 - - e5 - - c5 - | d5 - f5 - - - - - | e5 - - d5 - - c5 - | b4 - g#4 - - - - -' },
    B: { ch: 'Am G F E Am G F E', m: 'c5 - - c5 - - e5 - | d5 - - d5 - - g5 - | c5 - f5 - a5 - f5 - | e5 - g#4 - b4 - - - | a5 - - a5 - - e5 - | g5 - - g5 - - d5 - | f5 e5 f5 - a5 - - - | g#5 - b5 - e5 - - -' } },
  // 霓虹牽線隊：電子舞曲，越爬越高，樓上的合成器一層一層打開
  rope: { bpm: 128, form: ['A', 'B', 'A', 'B'], hot: ['B', 'A'], hx: 1.09, rv: 1.1, wet: 0.36,
    P: { m: { i: 'chip', v: 0.34, r: 0.3 }, e: echo('pluk', 0.16), l: { of: 'm', i: 'lead', v: 0.2, h: 0.55 }, hm: third('pluk', 0.24, 0.35), s: { i: 'super', v: 0.095, comp: '.-x-.-x-.-x-.-x-', at: 'a3', h: 0.3, p: 0.15, r: 0.3 }, sh: { i: 'super', v: 0.12, comp: 'x--x--x-', at: 'c4', h: 1.2, r: 0.3 }, a: { i: 'pluk', v: 0.14, arp: '0213021402130215', at: 'a4', p: -0.35, r: 0.4, q: 1 }, bass: { i: 'sbass', v: 0.5, bass: '.1.1.1.1', h: [0.15, 9] }, b0: { i: 'sub', v: 0.5, bass: '1---1-5-', h: [0, 0.15], q: 1 },
      d: { v: 0.62, q: 1, kit: { k: 'x.x.x.x.' } }, d1: { v: 0.6, h: 0.1, kit: { clap: '..x...x.', h: '.x.x.x.x' } }, d2: { v: 0.6, h: 0.4, kit: { h: 'xoxoxoxoxoxoxoxo', rim: '...x..x...x.....' } }, d3: { v: 0.6, h: 0.65, kit: { o: '.x.x.x.x', tH: '..............xx' } }, dh: { v: 0.62, h: 1.2, kit: { s: '....X.......X.xx', sh: 'xxxxxxxxxxxxxxxx' } }, cr: CR, f: { v: 0.6, h: 0.3, on: 'last', kit: { s: 'x...x...x.x.xxxx' } } },
    A: { ch: 'F G Em Am F G C C', m: 'a5 - c6 a5 - g5 a5 - | b5 - d6 b5 - a5 g5 - | g5 - b5 g5 - e5 g5 - | a5 _ e5 - c5 _ - - | a5 - c6 a5 - c6 e6 - | d6 - b5 g5 - b5 d6 - | e6 - d6 c6 - g5 c6 - | c6 _ _ - e6 - g6 -' },
    B: { ch: 'F G Am Am F G C C', m: 'e6 _ d6 _ c6 _ a5 _ | b5 _ d6 _ g5 _ - - | c6 _ b5 _ a5 _ e5 _ | a5 _ _ _ - - e5 a5 | c6 _ a5 _ f5 _ a5 _ | b5 _ g5 _ d5 _ g5 _ | e5 g5 c6 - g5 c6 e6 - | d6 _ c6 _ - - - -' } },
  // 拉大網：船歌，跺腳拍手
  fish: { bpm: 130, sw: 0.18, form: ['A', 'A', 'B', 'A'], hot: ['A', 'B'], hx: 1.12, amb: ['waves', 0.5], rv: 1, wet: 0.3,
    P: { m: { i: 'chip', v: 0.34, r: 0.2 }, ac: { of: 'm', i: 'accor', v: 0.25, p: 0.2, q: 1 }, fd: third('fidd', 0.17, 0.35, { p: -0.3 }), up: high('fidd', 0.16), c: { i: 'nylon', v: 0.18, comp: '..x...x.', at: 'a3', strum: 0.014, p: -0.25, q: 1 }, bass: { i: 'bass', v: 0.62, bass: '1.1.5.5.', h: [0, 1.2], q: 1 }, bh: { i: 'sbass', v: 0.5, bass: '1.8.5.8.', h: 1.2 },
      d: { v: 0.62, q: 1, kit: { kd: 'x...x...', clap: '..x...x.' } }, d1: { v: 0.6, h: 0.2, kit: { tb: '.xx..xx.', wL: '......x.' } }, d2: { v: 0.6, h: 0.45, kit: { taiko: 'X.....x.', h: '.x.x.x.x' } }, d3: { v: 0.6, h: 0.7, kit: { s: '..x...xx', tM: 'x...x.x.' } }, dh: { v: 0.64, h: 1.2, kit: PUSH }, cr: CR },
    A: { ch: 'Dm Dm C C Dm F Gm A', m: 'd5 - d5 f5 a5 - a5 - | f5 - e5 d5 a4 _ - - | c5 - c5 e5 g5 - g5 - | e5 - d5 c5 g4 _ - - | d5 - f5 a5 d6 - c6 a5 | f5 - a5 - c6 _ a5 - | a#5 - a5 g5 d5 - g5 - | e5 - c#5 - a4 _ - -' },
    B: { ch: 'F C Gm Dm F C A A', m: 'a5 - a5 a5 c6 - a5 - | g5 - e5 g5 c6 - g5 - | bb5 - bb5 a5 g5 - d5 - | f5 - a5 - d5 _ - - | f5 - a5 c6 a5 - f5 - | e5 - g5 c6 g5 - e5 - | c#5 - e5 - a5 - g5 - | e5 - c#5 - a4 _ - -' } },
  // 抖抖釣，白天：湖邊吹口哨，悠閒。0 清晨、1 午後
  rumble: { bpm: 106, sw: 0.2, form: ['A', 'B', 'A', 'B'], bp: [0.96, 1.04], amb: [['birds', 0.5], ['waves', 0.35]], rv: 1, wet: 0.34,
    P: { m: { i: ['whis', 'harmo'], v: 0.34, r: 0.35 }, u: { i: 'uke', v: 0.19, comp: 'x.xx.xx.', at: 'g3', strum: 0.016, p: -0.25, q: 1 }, b2: { i: 'banjo', v: 0.17, arp: '0213021302130213', at: 'g4', h: 0.35, p: 0.35, r: 0.15 }, hm: third('whis', 0.14, 0.5), gl: { of: 'm', i: 'glock', v: 0.1, h: 0.2, r: 0.5 }, bass: { i: 'bass', v: 0.62, bass: '1...5..a', q: 1 },
      d: { v: 0.6, q: 1, kit: { kd: 'x...x...', br: '..x...x.' } }, d1: { v: 0.6, h: 0.15, kit: { sh: 'xoxoxoxoxoxoxoxo', wH: '...x..x.' } }, d2: { v: 0.6, h: 0.45, kit: { s: '..x...x.', bH: '.....x.x........' } }, d3: { v: 0.6, h: 0.7, kit: { tL: 'x..x..x.', clap: '..x...x.' } }, dh: { v: 0.6, h: 1.2, kit: PUSH }, cr: CR, w: { v: 0.6, on: 'even', kit: { drop: '.....x..' } } },
    A: { ch: 'G Em7 C D7 G Em7 Am7,D7 G', m: 'd5 _ b4 d5 g5 _ e5 _ | d5 _ b4 _ g4 _ - - | e5 _ c5 e5 a5 _ g5 _ | f#5 _ _ e5 d5 _ - - | d5 _ b4 d5 g5 _ a5 _ | b5 _ g5 _ e5 _ - - | c5 _ e5 _ d5 _ f#5 _ | g5 _ _ _ - - - -' },
    B: { ch: 'C G/B Am7 G C G A7 D7', m: 'g5 _ e5 _ c5 _ e5 _ | d5 _ _ g5 b5 _ g5 _ | c6 _ a5 _ e5 _ a5 _ | b5 _ g5 _ - - - - | e5 _ g5 _ c6 _ b5 a5 | g5 _ d5 _ b4 _ - - | c#5 _ e5 _ a5 _ g5 _ | f#5 _ _ _ d5 _ - -' } },
  // 抖抖釣，晚上：2 雷雨、3 深夜、4 最後一竿
  rumble2: { bpm: 104, form: ['A', 'B'], hot: ['B', 'A'], hx: 1.18, bp: [1, 1, 1.06, 0.92, 0.84], amb: [['rain', 0.3], ['rain', 0.3], ['rain', 0.3], ['cricket', 0.7], ['cricket', 0.4]], rv: 1.5, wet: 0.45,
    P: { m: { i: 'vibes', v: 0.36, r: 0.5 }, cl: { of: 'm', oct: -1, i: 'clar', v: 0.2, h: 0.25 }, up: high('brass', 0.15), a: { i: 'nylon', v: 0.24, arp: '0.2.3.2.', at: 'e3', p: -0.25, q: 1 }, pd: { i: 'strg', v: 0.085, comp: 'x-------', at: 'g3', h: 0.3, r: 0.5 }, t: { i: 'pizz', v: 0.26, arp: '0202030202020302', at: 'e4', h: 0.55, p: 0.35 }, bass: { i: 'bass', v: 0.62, bass: '1.....5.', h: [0, 0.6], q: 1 }, b2: { i: 'bass', v: 0.6, bass: '1.1.1.15', h: 0.6 },
      d: { v: 0.6, q: 1, kit: { kd: 'x.......', rim: '....x...' } }, d1: { v: 0.6, h: 0.3, kit: { br: 'x.xxx.xx', taiko: 'x.....o.' } }, d2: { v: 0.62, h: 0.6, kit: { taiko: 'X..x..x.', tM: '......xx' } }, dh: { v: 0.62, h: 1.2, kit: PUSH }, cr: CR },
    A: { ch: 'Em CM7 G D Em CM7 Am7 B7', m: 'e5 _ g5 _ b5 _ _ _ | g5 _ _ _ e5 _ - - | d5 _ g5 _ b5 _ a5 _ | f#5 _ _ _ d5 _ - - | e5 _ g5 _ b5 _ e6 _ | d6 _ b5 _ g5 _ - - | c6 _ a5 _ e5 _ g5 _ | f#5 _ _ _ d#5 _ - -' },
    B: { ch: 'Am7 Em7 CM7 B7 Am7 Em7 F#m7b5 B7', m: 'a5 _ c6 _ e6 _ c6 _ | b5 _ _ _ g5 _ - - | e5 _ g5 _ b5 _ g5 _ | f#5 _ _ _ a5 _ - - | c6 _ a5 _ e5 _ a5 _ | g5 _ _ _ b5 _ - - | a5 _ c6 _ e6 _ c6 _ | b5 _ a5 _ f#5 _ d#5 _' } },
  // 疊高塔：工地進行曲，旋律一直往上爬。0 城市、1 雲上、2 太空
  fit: { bpm: 116, sw: 0.1, form: ['A', 'A', 'B', 'A'], hot: ['B', 'A'], hx: 1.14, rv: 1, wet: 0.32, amb: [null, ['wind', 0.35], null],
    P: { m: { i: ['xylo', 'flute', 'cele'], v: 0.36, r: 0.25 }, t: { of: 'm', i: 'pizz', v: 0.28, p: 0.25, q: 1 }, hm: third('clar', 0.24, 0.3, { p: -0.3 }), up: high('brass', 0.15), o: { i: 'bsn', v: 0.2, comp: '..x...x.', at: 'c3', stac: 1, gate: 0.5, p: -0.2, q: 1 }, a: { i: ['marim', 'harp', 'glass'], v: 0.17, arp: '0213021302130213', at: 'c5', h: 0.4, p: 0.35, r: 0.4 }, bass: { i: 'tuba', v: 0.5, bass: '1...5...', h: [0, 1.2], q: 1 }, bh: { i: 'tuba', v: 0.5, bass: '1.5.1.5.', h: 1.2 },
      d: { v: 0.62, q: 1, kit: { kd: 'x...x...', wL: '..x...x.' } }, d1: { v: 0.6, h: 0.2, kit: { wH: '.x.x.xxx', cow: 'x.......' } }, d2: { v: 0.6, h: 0.4, kit: { s: '..x...x.', h: '.x.x.x.x' } }, d3: { v: 0.6, h: 0.65, kit: { tM: 'x..x..x.', clap: '..x...x.', rat: '.......x' } }, dh: { v: 0.64, h: 1.2, kit: PUSH }, cr: CR, f: { v: 0.6, on: 'last', h: 0.15, kit: { wH: 'xxxx....', wL: '....xxxx' } } },
    A: { ch: 'C F G C F G C C', m: 'c5 - d5 e5 - e5 f5 g5 | a5 - f5 - c5 _ - - | b4 - c5 d5 - d5 e5 f5 | g5 - e5 - c5 _ - - | f5 - g5 a5 - a5 b5 c6 | b5 - g5 - d5 - g5 - | c6 - g5 - e5 - d5 - | c5 - - - - - - -' },
    B: { ch: 'Am7 Em7 F C Dm7 Em7 F G', m: 'a4 - c5 - e5 - a5 - | g5 - e5 - b4 _ - - | a4 - c5 - f5 - a5 - | g5 - e5 - c5 _ - - | d5 - f5 - a5 - d6 - | b5 - g5 - e5 - g5 - | a5 - c6 - f5 - a5 - | g5 g5 - g5 b5 - - -' } },
  // ---- 小遊戲 ----
  micro: { bpm: 146, form: ['A', 'B'], hot: ['A', 'B'], hx: 1.08, hb: 0.16, rv: 0.7, wet: 0.25,
    P: { m: { i: 'pulse', v: 0.3, r: 0.15 }, x: { of: 'm', i: 'xylo', v: 0.26, h: 0.3 }, hm: third('pulse', 0.15, 0.55), c: { i: 'clav', v: 0.13, comp: '.x.x.x.x', at: 'g3', p: -0.3 }, bass: { i: 'sbass', v: 0.5, bass: '1.8.1.8a', q: 1 }, d: { v: 0.62, q: 1, kit: { k: 'x...x...', s: '..x...x.', h: 'xxxxxxxx' } }, d1: { v: 0.6, h: 0.4, kit: { cow: 'x.x.x.x.', clap: '..x...x.' } }, d2: { v: 0.6, h: 0.7, kit: { h: 'xoxoxoxoxoxoxoxo', tM: '......xx' } }, dh: { v: 0.6, h: 1.2, kit: PUSH } },
    A: { ch: 'C F C G', m: 'c5 e5 g5 - e5 g5 c6 - | a5 c6 a5 - f5 - a5 - | g5 e5 g5 - c6 - e6 - | d6 - b5 - g5 _ - -' }, B: { ch: 'Am F Dm,G C', m: 'a5 - a5 c6 e6 - c6 - | f5 - f5 a5 c6 - a5 - | d5 f5 a5 - b5 g5 b5 - | c6 - g5 - c6 - - -' } },
  // 打爆史萊姆：氣球越大越緊張
  pop: { bpm: 100, form: ['A', 'B'], hb: 0.5, rv: 0.9, wet: 0.3,
    P: { m: { i: 'bsn', v: 0.44, r: 0.2 }, t: { of: 'm', oct: 1, i: 'pizz', v: 0.36, p: 0.25, q: 1 }, cl: { of: 'm', oct: 1, i: 'clar', v: 0.2, h: 0.45 }, tr: { i: 'strg', v: 0.1, comp: 'xxxxxxxxxxxxxxxx', at: 'c4', gate: 0.5, h: 0.6 }, bass: { i: 'bass', v: 0.6, bass: '1...5...', q: 1 }, d: { v: 0.6, q: 1, kit: { wL: 'x...x...', wH: '..x...x.' } }, d1: { v: 0.6, h: 0.3, kit: { tick: 'x.x.x.x.', tock: '.x.x.x.x', kd: 'x...x...' } }, d2: { v: 0.62, h: 0.6, kit: { s: 'oooooooooooooooo', tL: 'x.x.x.x.' } } },
    A: { ch: 'Cm G7 G7 Cm', m: 'c4 - eb4 - g4 - eb4 - | d4 - f4 - b3 - - - | g3 - b3 - d4 - f4 - | eb4 - c4 - - - - -' }, B: { ch: 'Fm Cm D7 G7', m: 'f4 - ab4 - c5 - ab4 - | g4 - eb4 - c4 - - - | f#4 - a4 - c5 - a4 - | g4 - f4 - d4 - b3 -' } },
  // 雞同鴨講廚房：停不下來的波卡
  kitchen: { bpm: 138, form: ['A', 'B'], hot: ['A', 'B'], hx: 1.1, hb: 0.12, rv: 0.7, wet: 0.25,
    P: { m: { i: 'clar', v: 0.38, r: 0.2 }, ac: { of: 'm', i: 'accor', v: 0.18, h: 0.25, p: 0.2 }, hm: third('clar', 0.2, 0.5, { p: -0.3 }), c: { i: 'accor', v: 0.1, comp: '.x.x.x.x', at: 'g3', gate: 0.5, p: -0.25, q: 1 }, bass: { i: 'tuba', v: 0.5, bass: '1.5.1.5.', q: 1 }, d: { v: 0.6, q: 1, kit: { kd: 'x.x.x.x.', br: '.x.x.x.x' } }, d1: { v: 0.6, h: 0.3, kit: { chop: 'x..x..x.', clink: '.......x' } }, d2: { v: 0.6, h: 0.6, kit: { s: '.x.x.x.x', tb: 'xxxxxxxx' } }, dh: { v: 0.6, h: 1.2, kit: PUSH } },
    A: { ch: 'Dm Dm A7 A7 A7 A7 Dm Dm', m: 'd5 f5 a5 f5 d5 f5 a5 - | bb5 a5 g#5 a5 f5 - d5 - | c#5 e5 g5 e5 c#5 e5 g5 - | a5 g5 f#5 g5 e5 - c#5 - | e5 - g5 - a5 - c#6 - | bb5 a5 g5 f5 e5 - a5 - | d6 - a5 - f5 a5 f5 - | d5 - - d5 d5 - - -' },
    B: { ch: 'F C7 C7 F Gm Dm A7 Dm', m: 'a5 - c6 - a5 g5 f5 - | g5 - bb5 - g5 f5 e5 - | e5 g5 bb5 g5 e5 - g5 - | a5 - f5 - c5 _ - - | d5 g5 bb5 g5 d6 - bb5 - | a5 f5 a5 f5 d5 - f5 - | e5 - c#5 - a4 - e5 - | d5 - - d5 d5 - - -' } },
  // 誰在亂畫：偵探小爵士
  draw: { bpm: 96, sw: 0.3, form: ['A', 'A', 'B', 'A'], rv: 1.2, wet: 0.4,
    P: { m: { i: 'vibes', v: 0.36, r: 0.4 }, cl: { of: 'm', oct: -1, i: 'clar', v: 0.2, h: 0.5 }, c: { i: 'ep', v: 0.13, comp: '...x..x.', at: 'a3', p: -0.25 }, bass: { i: 'bass', v: 0.66, bass: '1.3.5.a. 1.5.3.a.', q: 1 }, d: { v: 0.6, q: 1, kit: { ride: 'x.xxx.xx', fs: '..x...x.' } }, d1: { v: 0.6, h: 0.3, kit: { brs: '..x...x.', kd: 'x.......' } }, d2: { v: 0.6, h: 0.6, kit: { tick: 'x.x.x.x.', bL: '.....x.x' } } },
    A: { ch: 'Dm7 Dm7 Gm7 A7', m: 'd5 - f5 a5 - g#5 a5 - | c6 _ a5 - f5 _ - - | bb5 - g5 d5 - f5 g5 - | e5 _ c#5 - a4 _ - -' }, B: { ch: 'Gm7 C7 FM7 A7', m: 'bb5 _ a5 g5 d5 _ - - | e5 - g5 bb5 - a5 g5 - | a5 _ f5 e5 c5 _ - - | c#5 - e5 g5 - e5 c#5 -' } },
  // 史萊姆變色：在屋裡找東西的放克
  color: { bpm: 110, form: ['A', 'B'], hot: ['A', 'B'], hb: 0.08, rv: 0.8, wet: 0.3,
    P: { m: { i: 'marim', v: 0.42, r: 0.25 }, fl: { of: 'm', i: 'flute', v: 0.17, h: 0.35, r: 0.4 }, hm: third('marim', 0.24, 0.5), c: { i: 'clav', v: 0.15, comp: 'x..x..x...x..x..', at: 'a3', p: -0.3, q: 1 }, e: { i: 'ep', v: 0.1, comp: 'x---x---', at: 'g3', p: 0.25 }, bass: { i: 'ebass', v: 0.6, bass: '1..18..5 1..15.a.', q: 1 }, d: { v: 0.62, q: 1, kit: { k: 'x.....x.x.......', s: '....x.......x..o', h: 'x.x.x.x.x.x.x.x.' } }, d1: { v: 0.6, h: 0.3, kit: { sh: 'xoxoxoxoxoxoxoxo', cH: '......x....x....' } }, d2: { v: 0.6, h: 0.6, kit: { clap: '..x...x.', cow: 'x..x..x.' } } },
    A: { ch: 'F6 Dm7 Bb C7', m: 'c5 - f5 a5 - c6 a5 - | d6 - c6 a5 f5 _ - - | d5 - f5 bb5 - d6 bb5 - | c6 - bb5 g5 e5 _ - -' }, B: { ch: 'Bb C Am7 Dm7 Gm7 C7 F F', m: 'd6 _ bb5 - f5 - bb5 - | c6 _ g5 - e5 - g5 - | c6 _ a5 - e5 - g5 - | f5 _ a5 - d5 _ - - | bb5 - g5 - d5 - f5 - | e5 - g5 - bb5 - g5 - | a5 - c6 - f5 - a5 - | f5 _ _ _ - - - -' } },
  // 一二三史萊姆：怪獸睡著時音樂才會響，張開眼睛就停
  red: { bpm: 138, form: ['A', 'B'], hb: 0.1, rv: 0.7, wet: 0.25,
    P: { m: { i: 'reco', v: 0.38, r: 0.25 }, x: { of: 'm', i: 'xylo', v: 0.28 }, hm: third('reco', 0.2, 0.5), c: { i: 'uke', v: 0.17, comp: '.x.x.x.x', at: 'g3', strum: 0.01, p: -0.25 }, bass: { i: 'tuba', v: 0.48, bass: '1.5.1.5.' }, d: { v: 0.62, kit: { k: 'x...x...', s: '..x...x.', wH: 'xoxoxoxo' } }, d1: { v: 0.6, h: 0.4, kit: { s: 'oooooooooooooooo', clap: '..x...x.' } } },
    A: { ch: 'F C7 C7 F', m: 'f5 f5 a5 - c6 - a5 - | g5 g5 bb5 - g5 - e5 - | c5 e5 g5 - bb5 - g5 - | a5 - f5 - c5 - f5 -' }, B: { ch: 'Bb F C7 F', m: 'bb5 - d6 bb5 f5 - d5 - | a5 - c6 a5 f5 - c5 - | e5 g5 c6 g5 bb5 - g5 - | f5 - a5 - f5 _ - -' } },
  // 停用的兩款，旋律不變
  trip: { bpm: 120, sw: 0.14, form: ['A'], P: { m: { i: 'chip', v: 0.4 }, a: { i: 'tri', v: 0.2, arp: '03102130', at: 'g4', q: 1 }, bass: { i: 'tri', v: 0.5, bass: '1-..5-..', q: 1 }, d: { v: 0.6, q: 1, kit: { k: 'x...x...', s: '..x...x.', h: '.x.x.x.x' } } }, A: { ch: 'G G C D Em C Am D', m: 'd5 - g5 - b5 - d6 _ | c6 b5 a5 - b5 _ g5 - | e5 - g5 - c6 - e6 _ | d6 c6 b5 - a5 _ - - | b5 - e6 - d6 - b5 _ | c6 - a5 - g5 _ e5 - | a5 - c6 - e6 - d6 c6 | b5 - a5 - g5 _ - -' } },
  kart: { bpm: 158, form: ['A'], P: { m: { i: 'chip', v: 0.4 }, bass: { i: 'sbass', v: 0.5, bass: '1.1811.8', q: 1 }, c: { i: 'clav', v: 0.13, comp: '..x...x.', at: 'g3' }, d: { v: 0.6, q: 1, kit: { k: 'x..xxx..', s: '..x...x.', h: '.x.x...x' } } }, A: { ch: 'Em Em C D Em G Am B', m: 'e5 e5 - g5 - a5 b5 - | d6 - b5 a5 - g5 a5 - | g5 g5 - c6 - b5 g5 - | a5 - f#5 d5 - e5 f#5 - | e5 e5 - g5 - a5 b5 - | d6 - e6 d6 - b5 g5 - | c6 - b5 a5 - c6 e6 - | d#6 _ _ - b5 _ - -' } },
  // ---- 串場 ----
  // 一款玩完看分數
  result: { bpm: 104, sw: 0.16, form: ['A', 'B'], rv: 1, wet: 0.35,
    P: { m: { i: 'chip', v: 0.3, r: 0.25 }, gl: { of: 'm', i: 'marim', v: 0.3, p: 0.2 }, c: { i: 'ep', v: 0.13, comp: 'x..x..x.', at: 'g3', p: -0.25 }, bass: { i: 'bass', v: 0.6, bass: '1..5..a. 1..5..8.' }, d: { v: 0.6, kit: { k: 'x...x...', clap: '..x...x.', sh: 'xoxoxoxoxoxoxoxo' } } },
    A: { ch: 'C Am7 F G', m: 'e5 _ g5 _ c6 _ g5 _ | a5 _ _ g5 e5 _ - - | f5 _ a5 _ c6 _ a5 _ | g5 _ _ _ d5 _ - -' }, B: { ch: 'F G Em7 Am7 Dm7 G C C', m: 'a5 _ c6 a5 f5 _ a5 _ | b5 _ d6 b5 g5 _ - - | g5 _ b5 g5 e5 _ g5 _ | a5 _ c6 _ a5 _ - - | f5 _ a5 _ d6 _ c6 _ | b5 _ g5 _ d5 _ g5 _ | c6 _ _ g5 e5 _ g5 _ | c6 _ _ _ - - - -' } },
  // 最後頒獎
  podium: { bpm: 124, form: ['A', 'B', 'A'], rv: 1.5, wet: 0.42,
    P: { m: { i: 'brass', v: 0.34, r: 0.35 }, hm: third('brass', 0.22, 0), ch: { of: 'm', i: 'chip', v: 0.2 }, c: { i: 'strg', v: 0.12, comp: 'x---x---', at: 'g3', r: 0.5 }, gl: { i: 'glock', v: 0.13, arp: '0213', at: 'c5', p: 0.35 }, bass: { i: 'tuba', v: 0.5, bass: '1.5.1.5.' }, d: { v: 0.64, kit: { k: 'x...x...', s: '..x...xx', tb: 'xxxxxxxx' } }, cr: { kit: { cr: 'x.......' }, on: 'first', v: 0.8 } },
    A: { ch: 'C F G C F C G C', m: 'g4 c5 e5 _ g5 _ e5 _ | a5 _ _ f5 c5 _ - - | b4 d5 g5 _ b5 _ g5 _ | c6 _ _ _ g5 _ - - | a5 _ c6 a5 f5 _ a5 _ | g5 _ c6 g5 e5 _ g5 _ | d5 _ g5 _ b5 _ d6 _ | c6 _ _ _ - - - -' }, B: { ch: 'Am Em F C Dm Am G G', m: 'c6 _ b5 a5 e5 _ a5 _ | g5 _ _ e5 b4 _ - - | a5 _ g5 f5 c5 _ f5 _ | e5 _ _ g5 c6 _ - - | f5 _ a5 _ d6 _ a5 _ | c6 _ _ a5 e5 _ - - | d5 _ g5 _ b5 _ d6 _ | b5 _ _ _ g5 _ - -' } },
};

/** 短音樂：一兩小節，都寫成 C 調，放的時候會移到下一首的調 */
const J = (bpm, ch, P, parts, o = {}) => ({ bpm, form: ['A'], rv: 1, wet: 0.35, P, A: { ch, ...parts }, ...o });
export const JING = {
  // 選好遊戲
  open: J(126, 'C', { m: { i: 'chip', v: 0.42 }, b: { i: 'brass', v: 0.3, of: 'm', third: 1 }, bass: { i: 'tuba', v: 0.5, bass: '1.1.5.1.' }, d: { v: 0.7, kit: { cr: 'x.......', tM: 'xx.x....', spark: '....x...' } } }, { m: 'g4 c5 e5 g5 - e5 c6 _' }),
  // 開始
  go: J(132, 'G7 C', { m: { i: 'brass', v: 0.4 }, t: { of: 'm', i: 'chip', v: 0.3, oct: 1 }, bass: { i: 'tuba', v: 0.5, bass: '1.1.1.1. 1.......' }, d: { v: 0.72, kit: { s: 'o.o.oooox.x.xxxx ................', cr: '................ X...............', kd: 'x...x...x...x... x...............' } } }, { m: 'g4 - g4 - g4 - b4 d5 | c5 _ _ - - - - -' }),
  // 換關、換場
  round: J(120, 'F,G C', { m: { i: 'glock', v: 0.3, r: 0.5 }, h: { i: 'harp', v: 0.34, of: 'm', oct: -1 }, s: { i: 'strg', v: 0.14, comp: 'x---x--- x-------', at: 'g3' }, bass: { i: 'bass', v: 0.6, bass: '1---1--- 1-------' }, d: { v: 0.6, kit: { spark: 'x....... ........', cr: '........ x.......' } } }, { m: 'f5,a5 c6 - a5 g5,b5 d6 - b5 | c6 _ _ _ - - - -' }),
  // 時間往後走：傍晚、晚上
  dusk: J(92, 'FM7 Em7 Dm7,G7sus4 CM7', { m: { i: 'vibes', v: 0.38, r: 0.6, ring: 1 }, h: { i: 'harp', v: 0.26, arp: '01234567', at: 'c4', ring: 1, r: 0.5 }, s: { i: 'strg', v: 0.11, comp: 'x-------', at: 'g3' }, bass: { i: 'bass', v: 0.5, bass: '1-------' }, d: { v: 0.6, kit: { spark: 'x....... ........' } } }, { m: 'a5 _ _ g5 e5 _ _ _ | g5 _ _ e5 b4 _ _ _ | f5 _ a5 _ g5 _ d5 _ | e5 _ _ _ - - - -' }, { rv: 1.8, wet: 0.5 }),
  // 公布答案
  reveal: J(112, 'C7 F', { h: { i: 'harp', v: 0.34, arp: '0123456789abcdef ................', at: 'c4', ring: 1 }, m: { i: 'brass', v: 0.36 }, d: { v: 0.66, kit: { s: 'oooooooooooooooo ................', cr: '................ X...............', spark: '................ x...............' } } }, { m: '- - - - - - - - | a4,c5 f5 _ _ - - - -' }),
  // 贏了
  win: J(132, 'C F,G C', { m: { i: 'brass', v: 0.4, r: 0.35 }, t: { of: 'm', third: 1, i: 'brass', v: 0.26 }, ch: { of: 'm', i: 'chip', v: 0.26 }, bass: { i: 'tuba', v: 0.5, bass: '1.1.1.5. 1.1.1.1. 1-......' }, d: { v: 0.72, kit: { k: 'x...x... x...x... x.......', s: 'x.xxx.x. x.x.xxxx ........', cr: 'x....... ........ X.......', yay: '........ ........ x.......' } } }, { m: 'g4 c5 c5 c5 e5 _ c5 e5 | f5 _ a5 _ g5 a5 b5 _ | c6 _ _ _ - - - -' }),
  // 可惜
  lose: J(104, 'C F#dim G7 C', { m: { i: 'clar', v: 0.4 }, t: { of: 'm', oct: -1, i: 'bsn', v: 0.3 }, c: { i: 'pizz', v: 0.24, comp: 'x...x...', at: 'g3' }, bass: { i: 'tuba', v: 0.46, bass: '1...5...' }, d: { v: 0.6, kit: { wL: 'x...x... x...x... x...x... x.......', kd: '........ ........ ........ x.......' } } }, { m: 'g5 - f#5 - f5 - e5 - | eb5 _ _ _ c5 _ - - | b4 - d5 - f5 - g5 - | c5 - - c5 - - - -' }),
  // 頒獎：滾小鼓，揭曉
  crown: J(120, 'G7 G7 C F,G C', { m: { i: 'brass', v: 0.42, r: 0.4 }, t: { of: 'm', third: 1, i: 'brass', v: 0.28 }, ch: { of: 'm', i: 'chip', v: 0.24 }, bass: { i: 'tuba', v: 0.5, bass: '1-...... 1------- 1.1.5.5. 1.1.1.1. 1-------' }, d: { v: 0.72, kit: { s: 'oooooooooooooooo ooooooooxxxxxxxx x...x...x.x.x... x...x...xxxxxxxx ................', taiko: 'x....... x...x.x. x.......  x....... X.......', cr: '........ ........ X....... ........ X.......', yay: '........ ........ ........ ........ x.......' } } }, { m: '- - - - - - - - | - - - - g4 g4 g4 g4 | c5 _ e5 _ g5 _ _ e5 | a5 _ f5 a5 b5 _ d6 _ | c6 _ _ _ _ _ - -' }, { rv: 1.6, wet: 0.45 }),
};
