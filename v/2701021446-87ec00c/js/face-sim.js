// 史萊姆吊臂拼臉：規則、畫面、電腦成員共用的算法。吊臂怎麼動、怎麼晃，輸送帶、轉盤現在在哪裡，放得準不準。
// 座標：臉是一塊 2×2 的板子，中心 (0, 0)，左上 (-1, -1)，右下 (1, 1)。板子後面（y 比 -1 小）是輸送帶。
const { abs, min, max, exp, hypot, sin, cos, PI, sign } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v));

export const KIND = { eyeL: '左眼', eyeR: '右眼', nose: '鼻子', mouth: '嘴巴', glasses: '眼鏡', stache: '鬍子', bow: '蝴蝶結', crown: '皇冠', band: 'OK 繃', p1: '拼圖', p2: '拼圖', p3: '拼圖', p4: '拼圖' };
export const PARTS = ['eyeL', 'eyeR', 'nose', 'mouth'];
/** 照片不是人臉的時候，不拆五官，改成切下四塊拼圖。CUT 是一塊的邊長，EDGE 是中心最多離照片中間多遠（再過去凸出來的地方會超出照片） */
export const CUTS = ['p1', 'p2', 'p3', 'p4'], CUT = 0.5, EDGE = 0.63;
/** tip 是人臉的說明，alt 是拼圖的說明。mode：line 一個一個送來；belt 自己從輸送帶挑。sec：一個零件（或整段）幾秒。tilt：要自己轉正。peek：照片先看幾毫秒 */
export const STAGE = [
  { id: 'start', n: '開工', tip: '照左上角的照片，把五官放回臉上', alt: '照左上角的照片，把切下來的四塊放回去', mode: 'line', sec: 12 },
  { id: 'belt', n: '輸送帶', tip: '自己去後面的輸送帶挑，小心拿到別人的五官', alt: '自己去後面的輸送帶挑，小心拿到別張照片的拼圖', mode: 'belt', sec: 75 },
  { id: 'spin', n: '轉盤', tip: '臉會一直轉。兩個人各有一顆按鈕，把零件轉正再放', alt: '照片會一直轉。兩個人各有一顆按鈕，把拼圖轉正再放', mode: 'line', sec: 14, tilt: 1, spin: 1 },
  { id: 'dark', n: '停電', tip: '先記住這張臉，等一下照片會收走，燈也會暗掉', alt: '先記住這張照片，等一下會收走，燈也會暗掉', mode: 'line', sec: 12, dark: 1, peek: 8000 },
  { id: 'mix', n: '最後一張：四不像', tip: '這張臉是大家拼起來的。自己挑、自己轉正，分數兩倍', alt: '這張是好幾張照片拼起來的。自己挑、自己轉正，分數兩倍', mode: 'belt', sec: 100, tilt: 1, dbl: 2 },
];
export const PLAN = { 1: [0, 1, 4], 2: [0, 1, 2, 3, 4] };
/** time 時間多幾成、damp 多快停下來不晃、spin 轉盤一秒幾度、belt 輸送帶速度、ok 差多少以內都算滿分 */
export const LEVEL = { 1: { time: 1.35, damp: 3.4, spin: 4.5, belt: 0.34, ok: 0.05 }, 2: { time: 1, damp: 1.7, spin: 7, belt: 0.42, ok: 0.03 }, 3: { time: 0.8, damp: 1.15, spin: 10, belt: 0.5, ok: 0.018 } };
export const SPAN = [[-1.34, 1.34], [-1.62, 1.16]], BELT = -1.5, GAP = 0.72, REACH = 0.17, TURN = 75;
/** 新的零件從輸送帶上的哪裡吊起來：左右輪流，離中間一段距離，管左右的人才有事做 */
export const home = (n, z) => [(n + z) % 2 ? 0.7 + ((n * 5 + z * 3) % 4) * 0.17 : -0.7 - ((n * 3 + z * 5) % 4) * 0.17, BELT];
/** 手機把時間到的位置送出來之後，房主最多再等幾毫秒 */
export const GRACE = 700;

/** 畫好的臉：名字和五官的位置、大小。圖在 games/face-art.js，改位置兩邊會一起動 */
const face = (n, e, ew, eh, nose, mouth) => ({ n, p: { eyeL: [-e[0], e[1], ew, eh], eyeR: [e[0], e[1], ew, eh], nose: [0, ...nose], mouth: [0, ...mouth] } });
export const BUILT = [
  face('廠長', [0.3, -0.12], 0.44, 0.36, [0.17, 0.36, 0.34], [0.5, 0.74, 0.34]),
  face('阿嬤', [0.31, -0.06], 0.42, 0.34, [0.2, 0.24, 0.24], [0.49, 0.42, 0.26]),
  face('橘貓', [0.36, -0.06], 0.38, 0.42, [0.24, 0.24, 0.18], [0.44, 1, 0.34]),
  face('京劇臉譜', [0.34, -0.14], 0.54, 0.5, [0.12, 0.34, 0.42], [0.52, 0.56, 0.3]),
  face('外星人', [0.37, 0], 0.52, 0.52, [0.33, 0.28, 0.22], [0.58, 0.4, 0.22]),
  face('機器人', [0.34, -0.12], 0.42, 0.42, [0.17, 0.2, 0.26], [0.52, 0.84, 0.28]),
  face('柴犬', [0.33, -0.1], 0.32, 0.36, [0.25, 0.32, 0.24], [0.5, 0.62, 0.4]),
  face('搖滾歌手', [0.32, -0.08], 0.56, 0.6, [0.2, 0.22, 0.26], [0.55, 0.52, 0.48]),
];
/** 不是臉的圖：名字和四塊拼圖切在哪裡。圖在 games/face-pics.js，順序要一樣 */
const scene = (n, ...q) => ({ n, p: Object.fromEntries(CUTS.map((k, i) => [k, [...q[i], CUT, CUT]])) });
export const SCENES = [
  scene('便當', [-0.43, -0.42], [0.5, -0.45], [-0.42, 0.42], [0.46, 0.44]),
  scene('機車', [-0.46, -0.42], [0.61, -0.37], [-0.56, 0.52], [0.56, 0.52]),
  scene('珍奶和雞排', [-0.42, -0.45], [0.5, -0.5], [-0.44, 0.55], [0.5, 0.46]),
  scene('101 夜景', [-0.6, -0.5], [0.62, -0.58], [-0.6, 0.6], [0.56, 0.6]),
  scene('海邊燈塔', [-0.58, -0.56], [0.53, -0.6], [-0.45, 0.45], [0.5, 0.4]),
  scene('生日蛋糕', [-0.6, -0.6], [0.02, -0.2], [-0.36, 0.46], [0.63, 0.5]),
];
/** 這張圖是切拼圖的，不是拼五官的。上傳的照片由玩家的手機判斷（F[f].q） */
export const jig = (F, f) => f?.[0] === 's' || !!F?.[f]?.q;
/** 剛上傳、還沒對準的照片，先假設五官在這裡 */
export const GUESS = { eyeL: [-0.3, -0.16, 0.48, 0.36], eyeR: [0.3, -0.16, 0.48, 0.36], nose: [0, 0.16, 0.42, 0.44], mouth: [0, 0.52, 0.66, 0.36] };
/** 某張臉的五官位置。F：上傳的照片 { 代號: { p, q } }；b0 到 b7 是畫好的臉，s0 到 s5 是畫好的圖 */
export const shape = (F, f) => (f?.[0] === 'b' ? BUILT[+f.slice(1)]?.p : f?.[0] === 's' ? SCENES[+f.slice(1)]?.p : F?.[f]?.p) || GUESS;
/** 拼圖那種的貼紙放在哪裡、多大：離四塊拼圖和其他貼紙最遠的空位 */
export function gap(k, taken) {
  const [w, h] = { bow: [0.52, 0.36], crown: [0.72, 0.42], band: [0.4, 0.2] }[k]; let best = null, far = -1;
  for (let y = -0.72; y < 0.73; y += 0.12) for (let x = -0.6; x < 0.61; x += 0.12) { const d = min(...taken.map((q) => hypot(x - q[0], y - q[1]))); if (d > far + 1e-9) { far = d; best = [x, y]; } } return [...best, w, h];
}
/** 配件放在哪裡、多大，照底下那張臉的五官算 */
export function extra(k, P) {
  const mx = (P.eyeL[0] + P.eyeR[0]) / 2, my = (P.eyeL[1] + P.eyeR[1]) / 2, d = abs(P.eyeR[0] - P.eyeL[0]);
  return { glasses: [mx, my + 0.02, d + 0.62, 0.48], stache: [P.nose[0], min((P.nose[1] + P.mouth[1]) / 2 + 0.06, P.mouth[1] - 0.06), 0.72, 0.26], bow: [cl(P.eyeR[0] + 0.22, -0.7, 0.7), max(-0.78, my - 0.58), 0.52, 0.36], crown: [mx, max(-0.78, my - 0.66), 0.72, 0.42], band: [cl(P.eyeL[0] - 0.08, -0.7, 0.7), (my + P.mouth[1]) / 2 + 0.06, 0.4, 0.2] }[k];
}

/** 一個方向的吊臂：c 是台車的位置，o 是零件晃出去多少，p 是零件（影子）真正的位置。a 是方向：0 左右、1 前後 */
export class Axis {
  constructor(a, c = a ? BELT : 0) { [this.lo, this.hi] = SPAN[a]; this.c = c; this.v = this.o = this.w = 0; this.lock = null; }
  get p() { return this.c + this.o; }
  step(x, dt, lv = 2) {
    for (let t = min(0.25, dt); t > 1e-6; t -= 1 / 60) { const d = min(t, 1 / 60);
      if (this.lock !== null) { this.c += (this.lock - this.c) * (1 - exp(-d * 8)); this.v = this.w = 0; this.o = this.lock - this.c; continue; } // 按了「放」：零件停在原地，台車滑到正上方
      const i = cl(x, -1, 1), want = sign(i) * abs(i) ** 1.5 * 1.2; let a = cl((want - this.v) / d, -4.2, 4.2), v = this.v + a * d, c = this.c + v * d;
      if (c < this.lo || c > this.hi) { c = cl(c, this.lo, this.hi); a = -this.v * 4; v = 0; } this.v = v; this.c = c; this.w += (-16 * this.o - LEVEL[lv].damp * this.w - a * 0.85) * d; this.o = cl(this.o + this.w * d, -0.5, 0.5); }
    return this.p;
  }
}

/** 輸送帶上第 i 個零件現在的左右位置。ms 是這一段開始後幾毫秒；在 -2 到 2 之外就是還沒轉出來 */
export function beltAt(i, n, ms, lv) { const L = n * GAP, x = (((i * GAP + (LEVEL[lv].belt * ms) / 1000) % L) + L) % L; return x - L / 2; }
/** 轉盤現在轉了幾度 */
export const angle = (job, ms, lv) => (STAGE[job.st].spin ? job.dir * LEVEL[lv].spin * max(0, ms) / 1000 : 0);
/** 把場上的位置換算成臉上的位置（轉盤轉過幾度，就轉回來） */
export const onBoard = (x, y, deg) => { const r = (-deg * PI) / 180; return [x * cos(r) - y * sin(r), x * sin(r) + y * cos(r)]; };
export const off = (x, y) => abs(x) > 1.06 || abs(y) > 1.06;
export const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
/** 放得多準，0 到 100。t 是正確答案 { x, y, f }，r 是歪了幾度 */
export function rate(t, x, y, r, f, lv = 2) { const ok = LEVEL[lv].ok, d = hypot(x - t.x, y - t.y), a = abs(wrap(r)), pos = cl(1 - max(0, d - ok) / 0.46), rot = 0.3 + 0.7 * cl(1 - max(0, a - 5) / 60); return Math.round(100 * pos * rot * (f === t.f ? 1 : 0.5)); }
