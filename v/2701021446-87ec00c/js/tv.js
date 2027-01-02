// 直播員的畫面：最下面一條直播字幕（現在在玩什麼、剛剛發生什麼事）和控制鈕。遊戲畫面本身由 stage.js 放大。
// 字幕規則在 TALK：line 是平常那句說明，ev 是一次性事件，see 比較前後兩份狀態。玩家也看得到這台螢幕，所以祕密（道具卡、內鬼、還沒釣起來的魚多大）不能寫進來。
import { h, slimeSVG, COLORS, sound } from './ui.js';
import { META } from './meta.js';
import { DISH, EV, MIS } from './engine/games/night.js';
import { SEG } from './engine/games/blast.js';
import { STAGE } from './engine/games/slap.js';
import { stage as spotOf, hidden, HINT } from './engine/games/hide.js';
import { LEGS } from './engine/games/fish-sea.js';
import { DAY, LAST } from './engine/games/rumble.js';
import { EV as FITEV, ZONE } from './engine/games/fit.js';
import { trip, words } from './engine/games/train-sim.js';
import { beat } from './engine/games/train.js';
import { ZONE as MINE } from './haul-map.js';
import { STAGE as CRANE, KIND as PIECE } from './face-sim.js';
import { SEG as FIGHT, crew as gangN } from './engine/games/brawl.js';
import { BOSSES } from './brawl-sim.js';

const names = (a) => a.slice(0, 3).map((p) => `{${p}}`).join('、') + (a.length > 3 ? `等 ${a.length} 人` : ''), top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]);
const turns = (c, ...t) => t[Math.floor(c.now() / 9000) % t.length]; // 幾句話輪流講
const STALL = ['紅攤', '藍攤'], crewOf = (g, i) => g.T?.[i]?.m || [];
/** 末班車：數完了才說誰猜中，不然字幕會先洩漏答案 */
const shown = (g, c) => { if (!g.res || c.now() - g.t0 < beat(g.res.ans).done) return '一隻一隻數給大家看'; const w = Object.entries(g.res.row).filter(([, r]) => r.v === g.res.ans).map(([p]) => p); return w.length ? `${names(w)}完全猜中！` : '這一段沒有人猜中'; };
/** 字幕：回傳 [文字, 重要程度 1 到 3]。文字裡的 {p1} 會換成那位玩家的頭像和名字 */
const TALK = {
  blast: {
    line: (g) => ({ pick: '每個人先選一個能力，各有好處和壞處', ready: SEG[g.seg]?.n + '，準備開始', gap: `下一關：${SEG[g.seg]?.n}`, swap: '金果凍換成命，每 10 顆多一條命', show: '決戰結束！' }[g.phase] || ['炸開箱子撿道具，搶金果凍', '輸送帶一直送新箱子來，傳送門可以瞬間移動', '果凍大王會追金果凍最多的人，炸中牠就有金果凍', '水從外圍淹進來，撐到最後的人贏'][g.seg]),
    ev: (m) => ({
      out: () => [(m.by && m.by !== 'boss' && m.by !== m.pid ? `{${m.by}}碰到被困住的{${m.pid}}` : m.by === 'boss' ? `{${m.pid}}被果凍大王抓到了` : `{${m.pid}}被炸到了`) + (m.left === 0 ? '，出局！' : m.left ? `，剩 ${m.left} 條命` : m.gold ? `，掉了 ${m.gold} 顆金果凍` : ''), m.left === 0 ? 3 : 2],
      stuck: () => [`{${m.pid}}被困在果凍裡，快去碰他！`, 1], king: () => ['果凍大王從天上掉下來了！', 3], kingdown: () => [`{${m.pid}}打倒了果凍大王！`, 3], kingpop: () => ['果凍大王爆開了，金果凍掉滿地！', 3],
      back: () => [`{${m.pid}}炸到{${m.of}}，重新回到場上！`, 3], bet: () => [`{${m.pid}}押{${m.on}}會拿冠軍`, 1], free: () => (m.by && m.by !== m.pid ? [`{${m.by}}救了{${m.pid}}`, 1] : null),
    })[m.k]?.(),
    see: (a, b) => { const f = (g) => { const o = top(Object.fromEntries(Object.entries(g.P).map(([p, q]) => [p, q.gold]))); return o[0]?.[1] > (o[1]?.[1] ?? 0) ? o[0] : null; }, x = f(a), y = f(b); return b.phase === 'play' && b.seg < 3 && y && y[1] >= 5 && y[0] !== x?.[0] ? [`{${y[0]}}領先，有 ${y[1]} 顆金果凍`, 1] : null; },
  },
  slap: {
    line: (g) => (g.phase === 'rule' ? `{${g.who}}正在選新規則` : g.phase === 'act' ? '動作牌來了，做最慢的人收牌' : g.phase === 'show' ? '這一局結束' : g.sudden ? '最後一拍！拍贏的人直接贏這局' : g.phase === 'ready' ? STAGE[g.stage]?.n : '翻出來的牌跟數到的數字一樣就搶拍，最慢的人收走整疊牌'),
    ev: (m) => ({ oops: () => [`{${m.pid}}拍錯了，多拿 2 張`, 2], king: () => [`{${m.pid}}搶到王冠，變成新國王`, 3], listen: () => [`{${m.pid}}的牌出完了，再拍贏一次就贏`, 2] })[m.k]?.(),
    see: (a, b) => {
      if (b.phase === 'res' && b.sr && a.phase !== 'res') { const lose = Object.entries(b.sr.take || {}), t = b.sr.mode === 'slap' && b.sr.rows.find(([p]) => p === b.sr.fast); return lose.length || t ? [(t ? `{${t[0]}}最快，只花 ${(t[1] / 1000).toFixed(2)} 秒` : '') + (t && lose.length ? '，' : '') + (lose.length ? `${names(lose.map(([p]) => p))}收走 ${lose.reduce((n, [, v]) => n + v, 0)} 張牌` : ''), 2] : null; }
      return b.phase === 'show' && a.phase !== 'show' && b.top ? [`{${b.top}}贏了這一局！`, 3] : null;
    },
  },
  night: {
    line: (g) => ({ ready: '開店前先看菜單，等一下就要開始出餐', close: '打烊了，看看今晚賺多少', bet: '大家在決定要不要加碼', shop: '大家在投票選升級', ghost: '大家在投票，抓出今晚搞鬼的人', truth: '公布今晚是誰在搞鬼' }[g.phase] || (g.over ? '打烊加碼，每道菜價錢加倍' : (g.two ? `現在看${STALL[g.team]}，` : '') + '照左邊的訂單做菜，做好送去出餐')) + (g.two && g.foe && !['truth', 'ghost'].includes(g.phase) ? `（${STALL[g.team]} $${g.money}，${STALL[1 - g.team]} $${g.foe.money}）` : ''),
    see: (a, b) => {
      if (a.team !== b.team || a.at !== b.at) return null; if (b.ev && !b.ev.on && (!a.ev || a.ev.k !== b.ev.k)) return [`${EV[b.ev.k].n}！${EV[b.ev.k].w.replace('{p}', b.ev.who ? `{${b.ev.who}}` : '一個人')}`, 3];
      if (b.pay && b.pay[0] !== a.pay?.[0]) return [`{${b.pay[3]}}送出${DISH[b.pay[2]].n}，賺 $${b.pay[1]}${b.combo > 2 ? `，連續 ${b.combo} 單！` : ''}`, 1]; if (b.lost && b.lost[0] !== a.lost?.[0]) return [`${DISH[b.lost[1]].n}等太久，客人走了`, 2];
      return b.phase === 'truth' && a.phase !== 'truth' && b.truth ? (() => { const x = b.truth.find((q) => MIS[q.k].p > 1 && q.ok); return x ? [`{${x.p}}今晚偷偷「${MIS[x.k].n}」${x.got ? '，被大家抓到了' : '，沒人發現'}`, 3] : ['今晚沒有人搞鬼成功', 2]; })() : null;
    },
  },
  fish: {
    line: (g) => ({ fork: '前面有岔路，大家正在投票', turn: g.next ? `決定了，往${LEGS[g.next].n}走` : '', land: g.won ? '大魚王抓到了！' : '上岸，看看撈到多少' }[g.phase] ?? (g.phase === 'king' ? (g.king?.st === 'fight' ? '跟著節奏一起拉，把大魚王拉上來' : '先用網子圍住大魚王，再一起拉') : `${LEGS[g.leg]?.n}：每人拉網子的一角，要同時拉才撈得到魚`)),
    ev: (m) => {
      if (m.k === 'haul') { const t = m.tags; if (m.king) return ['網住大魚王了，大家一起拉！', 3]; if (t.torn) return [`網子被${t.torn === 'lg' ? '漂流木' : '河豚'}弄破了，大家快補！`, 3]; if (t.shock) return [`{${t.shock}}被水母電到了`, 2]; if (t.ink) return [`{${t.ink}}被小卷噴了一臉墨`, 2]; if (m.miss.length) return [`${names(m.miss)}沒拉到，魚跑掉了`, 2]; return m.gain ? [`${m.q === 'perfect' ? '大家同時拉，超有默契！' : ''}撈到 ${m.got.length} 條，賺 $${m.gain}`, m.q === 'perfect' ? 2 : 1] : null; }
      return { dive: () => ['大魚王掙脫了，再圍一次！', 3], sewn: () => ['網子補好了，繼續撈', 1], bit: () => (m.ok ? [`{${m.pid}}閃過鯊魚！`, 2] : [`{${m.pid}}被鯊魚咬到了`, 3]) }[m.k]?.();
    },
  },
  herd: {
    line: (g, c) => ({ clear: g.inn >= g.need ? '全員到齊！' : `${g.inn} 隻進門了，沒趕上的會晚一點追上來`, pick: '大家正在選技能，用到最後', end: '大家都到家了，看看帶回幾隻' }[g.phase] || (g.phase === 'brat' ? '最後一隻皮蛋跑得比史萊姆還快，要大家一起圍住牠' : turns(c, ...[['小企鵝看到史萊姆會往反方向跑，所以要從後面趕', '每一隻都趕進右邊的雪屋，就能提早去下一個地方'], ['冰上很滑，別把企鵝趕進水裡', '睡著的企鵝要大叫才會醒'], ['浮冰靠岸時，把企鵝趕上去才能過河', '愛心企鵝會一直跟著人走'], ['踩一下圓形開關，冰門會打開 12 秒'], ['海豹會叼走企鵝，靠近牠大叫才會放開', '大隻的走很慢，要多找幾個人一起趕'], ['紅圍巾走上面，藍帽子走下面，走錯門會被丟回來']][g.st] || ['']))),
    ev: (m) => ({ all: () => ['全員到齊，一隻都沒少！', 3], grab: () => ['海豹叼走一隻企鵝了，快去大叫！', 2], save: () => [`{${m.pid}}從海豹嘴裡救回一隻！`, 2], brat: () => ['還有一隻皮蛋在外面亂跑！', 3], got: () => [m.by ? `{${m.by}}把皮蛋趕進家門了！` : '皮蛋進門了！', 3] })[m.k]?.(),
    see: (a, b) => (b.phase === 'run' && b.need - b.inn <= 3 && a.need - a.inn > 3 && b.need > 6 ? [`只剩 ${b.need - b.inn} 隻就全員到齊了！`, 2] : null),
  },
  fit: {
    line: (g, c) => ({ team: '兩個人一隊，比哪一隊的塔疊得最高', ev: g.ev ? `${FITEV[g.ev.k].n}${{ wind: '塔往哪邊歪，就要按住哪一邊扶好', bird: '要一直點畫面，不然最上面那塊會被搬走', rock: '快點掉石頭，別讓它撞到塔', storm: '撐過這陣風，還站著的樓層才算' }[g.ev.k]}` : '', end: '從地面開始量，看誰的塔最高' }[g.phase] || turns(c, '兩個人各轉半塊，對準了要同時按「合體」', '按得越同步，方塊黏得越牢。金框的就是黏超牢', '放得越準，塔越直')),
    ev: (m, g) => { const T = g.T?.[m.T]; if (!T) return null; return { fit: () => (m.glue ? [`${T.name}超同步，只差 ${(m.d / 1000).toFixed(2)} 秒！`, 2] : null), bounce: () => [m.d < 0 ? `${T.name}沒有一起按，彈開了！` : `${T.name}差了 ${(m.d / 1000).toFixed(2)} 秒，彈開了！`, 2], land: () => (m.q === 'perfect' ? [`{${m.pid}}放得超準！`, 1] : m.q === 'miss' ? [`{${m.pid}}沒疊到，方塊掉下去了`, 2] : null), fall: () => [`${T.name}的塔倒了 ${m.B.length} 塊！`, 3], zone: () => (m.first ? [`${T.name}${ZONE[m.z][1]}！`, 3] : null), steal: () => [`${T.name}被夜鷺搬走一塊`, 2], bump: () => [`${T.name}被隕石撞到了`, 2] }[m.k]?.(); },
  },
  rumble: {
    line: (g) => ({ feel: '大家正在測試手機震動', pull: '一起往上甩！', show: '最後一竿，看誰的魚最長' }[g.phase] || (g.phase === 'last' ? `${LAST.n}：${LAST.tip}` : `${DAY[g.st]?.n}：${['魚都長得一樣大，只有手機的震動知道多大', '魚開始游走了，還混了藍白拖和電鰻', '看不到影子，打雷時才看得到魚真正的大小', '魚王快出現了，大家可以一起拉'][g.st] ?? ''}`)),
    ev: (m) => ({ catch: () => [m.rob ? `{${m.pid}}搶走{${m.rob}}的魚，${m.cm} 公分！` : `{${m.pid}}釣到 ${m.cm} 公分的魚`, m.rob || m.cm > 80 ? 3 : 1], rob: () => [`{${m.pid}}來搶${m.own ? `{${m.own}}` : '別人'}的魚了！`, 2], shoe: () => [`{${m.pid}}釣到一隻藍白拖`, 2], zap: () => [`{${m.pid}}釣到電鰻，被電到不能動`, 2], snap: () => [`{${m.pid}}的線斷了`, 1], kinghook: () => (m.n > 1 ? [`{${m.pid}}來幫忙拉魚王`, 2] : [`{${m.pid}}釣到魚王，大家快去幫忙拉！`, 3]), 'king!': () => ['魚王拉上來了，出力越多分越多', 3], kingoff: () => ['魚王跑掉了…', 3] })[m.k]?.(),
  },
  stair: {
    line: (g, c) => ({ ready: '電梯壞了，大家要從 30 樓走樓梯下班', rest: '大家在樓梯口喘口氣，體力補 4 格', end: '撐到最後的人準時下班！' }[g.phase] || (g.phase === 'last' ? turns(c, '每個人只有兩條命，掉兩次就出局', '出局的人在天花板上丟公文，砸還在跑的人') : turns(c, ...['走出邊緣就往下掉，太慢會被天花板的加班怪咬到', '踩到樓梯補血，踩到圖釘扣血', '把別人撞下去，可以搶走他的 5 萬年終'], ['', '手扶梯會把人往旁邊送，彈簧床會把人彈高', '吊籃會左右晃，工地隨時可能停電', '風扇會把人吹走，天花板還會掉公文'][g.z] || '踩到別人頭上，也會搶到一點錢'))),
    ev: (m) => ({ out: () => (m.lf === 0 ? [(m.by ? `{${m.by}}把{${m.pid}}推下去，` : `{${m.pid}}`) + `${m.by ? `{${m.pid}}` : ''}出局！${m.left > 1 ? `剩 ${m.left} 個人` : ''}`, 3] : m.by ? [`{${m.by}}把{${m.pid}}推下去${m.m ? `，搶走 ${m.m} 萬` : ''}`, 2] : [`{${m.pid}}${m.why === 'life' ? '體力用完' : '掉下去'}，被抓回去加班`, 1]), rain: () => ['週年慶！紅包從天上掉下來，大家快搶！', 3], dark: () => ['停電了！只看得到史萊姆身邊', 3], paper: () => [`{${m.by}}的公文砸中{${m.pid}}！`, 2] })[m.k]?.(),
    see: (a, b) => { const f = (g) => { const o = top(Object.fromEntries(Object.entries(g.P).map(([p, q]) => [p, q.m]))); return o[0]?.[1] > (o[1]?.[1] ?? 0) ? o[0] : null; }, x = f(a), y = f(b); return ['run', 'last'].includes(b.phase) && y && y[1] >= 8 && y[0] !== x?.[0] ? [`{${y[0]}}的年終最多，有 ${y[1]} 萬`, 1] : null; },
  },
  bomb: {
    line: (g, c) => ({ ready: '炸彈會從頂樓一路炸到地下室，最後錢最多的人贏', rest: '整層樓塌了！', sky: '掉下去的路上，空中也有錢可以撿', end: '天亮了，看看誰的錢最多' }[g.phase] || (g.phase === 'last' ? turns(c, '每個人兩條命，爆兩次就出局', '出局的人變成小幽靈，會潑水讓人變慢') : turns(c, `再爆 ${g.need - g.ex} 次，這層樓就塌了`, '拿著炸彈會賺錢，越紅賺越快，但是隨時會爆', ['躲在床單後面，就丟不到', '金色炸彈爆在誰手上，誰就拿 100 元', '舞台會轉，站上去小心方向', '紫色炸彈每傳一次就胖一圈'][g.z] || '炸彈飛過來時，看準了可以打回去'))),
    ev: (m) => ({ boom: () => (m.b === 'g' ? (m.pid ? [`{${m.pid}}抱著金炸彈，拿到 ${m.m} 元！`, 3] : ['沒有人撿，金炸彈變成滿地的錢', 2]) : m.out ? [`{${m.pid}}出局！${m.left > 1 ? `剩 ${m.left} 個人` : ''}`, 3] : [m.by && m.by !== m.pid ? `{${m.by}}丟的炸彈爆在{${m.pid}}手上，噴了 ${m.m} 元！` : `炸彈爆在{${m.pid}}手上，噴了 ${m.m} 元！`, 2]), bat: () => (m.n > 1 ? [`{${m.pid}}和{${m.by}}互打第 ${m.n} 下！`, 2] : null), ram: () => (m.b === 'g' ? [`{${m.to}}把金炸彈撞走了！`, 2] : m.b && m.by !== m.to ? [`{${m.by}}撞過去，炸彈換到{${m.to}}手上`, 1] : null), take: () => [`{${m.pid}}搶到金炸彈，快去撞他！`, 2], hole: () => [`{${m.pid}}掉進洞裡了`, 1], wet: () => [`{${m.by}}潑了{${m.pid}}一身水`, 1] })[m.k]?.(),
    see: (a, b) => { const f = (g) => { const o = top(Object.fromEntries(Object.entries(g.P).map(([p, q]) => [p, q.m]))); return o[0]?.[1] > (o[1]?.[1] ?? 0) ? o[0] : null; }, x = f(a), y = f(b); return ['run', 'last'].includes(b.phase) && y && y[1] >= 80 && y[0] !== x?.[0] ? [`{${y[0]}}的錢最多，有 ${y[1]} 元，大家快丟他`, 1] : null; },
  },
  rope: {
    line: (g) => ({ team: '兩個人一隊，拉同一條繩子', end: '看看哪一隊爬得比較高' }[g.phase] || (g.rush ? '有一隊到頂樓了，另一隊快追！' : '讓繩子繞過釘子，繞出下面的圖案，再一起站上插座就能上樓')),
    ev: (m, g) => { const w = names(crewOf(g, m.i)); return { up: () => (m.f < g.fl.length ? [`${w}上到${g.fl[m.f].no}了`, 2] : null), fin: () => [`${w}到頂樓，點亮跨年燈！`, 3], cut: () => (m.w === 'hot' ? [`${w}的繩子碰到紅釘子，斷了`, 2] : null) }[m.k]?.(); },
  },
  haul: {
    line: (g) => { const z = Math.max(0, ...(g.T || []).map((t) => t.z)); return { team: '兩個人一隊，一人扛一頭，把水晶搬出礦坑', end: '看看哪一隊的水晶最完整' }[g.phase] || (g.rush ? '有一隊搬出洞口了，其他隊只剩幾秒，快！' : `${MINE[g.zs?.[z]]?.n}：${MINE[g.zs?.[z]]?.say}`); },
    ev: (m, g) => { const w = names(crewOf(g, m.i)), T = g.T || []; return { zone: () => (T.every((t, i) => i === m.i || t.z < m.z) ? [`${w}搶先到${MINE[g.zs[m.z]].n}`, 2] : null), break: () => [`${w}撞開石牆了！`, 1], out: () => [m.rank ? `${w}也搬出洞口了` : `${w}第一個搬出洞口！`, 3], hit: () => ({ cart: [`${w}被礦車撞到了！`, 3], fall: [`${w}掉進湖裡了！`, 3], chase: [`${w}快被落石追上了！`, 2] })[m.w] || null }[m.k]?.(); },
  },
  face: {
    line: (g, c) => ({ pick: '每個人選一張照片，等一下大家要把它拼回去', team: '兩人一隊開吊臂，一人管左右，一人管前後', card: `第 ${g.z + 1} 張，${CRANE[g.job?.st]?.n}：${CRANE[g.job?.st]?.[g.job?.q ? 'alt' : 'tip']}`, show: '公布成品，看誰拼得最像', vote: '哪一張最好笑？點自己手機上的圖投票', end: '看看誰拼得最像' }[g.phase] || [turns(c, '看地上的影子對位置，零件會晃', '兩個人都按「放」才會放下去'), g.job?.q ? '輸送帶上混了別張照片的拼圖，要挑對' : '輸送帶上混了別人的五官，要挑對', g.job?.q ? '照片一直在轉，拼圖要轉正才能放' : '臉一直在轉，零件要轉正才能放', '照片收走了，只能憑記憶拼', g.job?.q ? '好幾張照片混在一起，拼完分數兩倍' : '五官是不同人的，拼完分數兩倍'][g.job?.st ?? 0]),
    ev: (m, g) => (m.k === 'put' && m.out ? [`${names(crewOf(g, m.i))}把${PIECE[m.h]}丟到外面去了`, 2] : m.k === 'soon' ? ['大家都拼完了，再 10 秒就結束', 2] : null),
    see: (a, b, c) => { if (b.phase !== 'end' || a.phase === 'end' || !b.fun?.length) return null; return [`大家覺得${names(crewOf(b, b.art[b.fun[0]].t))}拼的那張最好笑！`, 3]; },
  },
  hide: {
    line: (g, c) => ({ card: `第 ${g.st + 1} 回合：${spotOf(g).n}，${spotOf(g).when}`, hide: turns(c, '大家正在找地方黏上去，把自己塗成背景的樣子', '當鬼的人先逛一圈，記住東西的位置'), go: '鬼要出發了', show: '公布答案，看看大家躲在哪裡' }[g.phase] || (g.until - c.now() < HINT ? '最後 20 秒，還沒被找到的人會自己發出聲音' : turns(c, '哪裡看起來怪怪的？丟水球打中就算找到', '被找到的人可以到處走，看還有誰沒被找到', '鬼看到了卻沒認出來，躲的人就一直加分'))),
    ev: (m, g) => ({ splat: () => (m.hit ? [`{${m.pid}}找到{${m.hit}}了，還剩 ${hidden(g).filter((p) => p !== m.hit).length} 個`, 3] : null), whistle: () => [`{${m.pid}}在吹口哨`, 2], run: () => [`{${m.pid}}換地方了，快看！`, 2] })[m.k]?.(),
    see: (a, b) => { if (b.phase !== 'show' || a.phase === 'show') return null; const w = hidden(b); return w.length ? [`${names(w)}躲到最後都沒被找到！`, 3] : ['所有人都被找到了！', 3]; },
  },
  train: { // 答案和大家填了幾隻，公布以前都不能說
    line: (g, c) => { const L = trip(g.seed, g.len, g.lv)[g.i]; return { card: `下一站${L.to}：${L.tip}`, lock: '車停了，每個人自己填看到幾隻', show: shown(g, c) }[g.phase] || turns(c, L.many ? '三種都要數，到站才知道考哪一種' : `大家在數「${words(L.q[0])}」的乘客，直播看不清楚，只能靠自己跑`, '變成超大隻可以擋路，喊出來的數字不一定是真的'); },
    ev: (m) => (m.k === 'puff' ? [`{${m.pid}}變成超大隻擋路，大喊「我數到 ${m.n} 隻」`, 2] : null),
  },
  brawl: {
    line: (g, c) => ({ pick: '每個人先選一個角色，每個角色有三招', ready: g.co ? `大家同一隊，第一隻是${BOSSES[0].n}` : g.free ? `大亂鬥，在${FIGHT[g.map || 0].n}打！` : `${FIGHT[g.seg]?.n}：${FIGHT[g.seg]?.t}`, gap: g.co ? `下一隻：${BOSSES[g.bi || 0].n}` : `下一關：${FIGHT[g.seg]?.n || ''}`, show: g.co ? (g.won ? '三隻魔王都打倒了！' : '被魔王打敗了') : '分出勝負了！' }[g.phase] || (g.co ? (g.boss?.a === 'dizzy' ? `${BOSSES[g.boss.kind || 0].n}頭暈了，快打！` : turns(c, BOSSES[g.bi || 0].d, `大家一共還有 ${g.life || 0} 條命`, '地上變紅就是魔王要打那裡，快閃開')) : g.free ? turns(c, '每個人六條命，命用完就變成對方的小弟', '連打三下會頭暈，頭暈的人可以抓起來丟', '看準時機按「打」，可以把飛過來的招打回去') : [turns(c, '把人打倒，他的小弟會跑掉一半', '連打三下會頭暈，頭暈的人可以抓起來丟'), '抱著炸雞桶的人，小弟會一直增加', g.boss?.a === 'dizzy' ? '里長頭暈了，快打！' : '打里長打得越多，小弟越多', turns(c, '小弟跑光又被打倒，就變成對方的小弟', '變成小弟也能拿第二名，幫老大打倒最多人就行')][g.seg])),
    ev: (m, g) => ({
      ko: () => (g.co ? [`{${m.pid}}被打倒了，大家還有 ${m.left || 0} 條命`, m.left ? 1 : 3] : m.by && m.by !== m.pid ? (g.free ? [`{${m.by}}打倒{${m.pid}}${m.left === 0 ? '，只剩最後一條命！' : m.left ? `，還有 ${m.left + 1} 條命` : ''}`, m.left === 0 ? 3 : 2] : [`{${m.by}}打倒{${m.pid}}${m.n ? `，跑掉 ${m.n} 個小弟` : ''}${m.left === 0 ? '，一個都不剩了！' : ''}`, m.left === 0 ? 3 : 2]) : [`{${m.pid}}自己倒了${m.n && !g.free ? `，跑掉 ${m.n} 個小弟` : ''}`, 1]),
      join: () => [g.team ? `{${m.pid}}輸了，換到對面那一隊！` : `{${m.pid}}輸了，變成{${m.to}}的小弟！`, 3], toss: () => (m.of ? [`{${m.pid}}把{${m.of}}丟出去了！`, 2] : null),
      truck: () => ['垃圾車來了，快閃開！', 3], boss: () => [m.i ? `${BOSSES[m.i].n}出現了！` : '里長出來罵人了！', 3], bossko: () => [`${BOSSES[m.i || 0].n}倒了！${m.pid ? `{${m.pid}}出力最多` : ''}`, 3], win: () => [g.co ? (g.won ? '三隻魔王全部打倒！' : '魔王贏了！') : g.team ? '最後一戰結束！' : `{${m.pid}}是最大的老大！`, 3], bucket: () => [`{${m.pid}}搶到炸雞桶了`, 2], bowl: () => [`{${m.pid}}丟人過去，撞倒{${m.of}}了！`, 2],
    })[m.k]?.(),
    see: (a, b) => { const f = (g) => { const o = top(Object.fromEntries([...new Set(Object.values(g.side || {}))].map((s) => [s, gangN(g, s)]))); return o[0]?.[1] > (o[1]?.[1] ?? 0) ? o[0] : null; }, x = f(a), y = f(b); return !b.team && !b.free && !b.co && b.phase === 'play' && y && y[1] >= 6 && y[0] !== x?.[0] ? [`{${y[0]}}這邊人最多，有 ${y[1]} 個人`, 1] : null; },
  },
  micro: { line: () => '每一關只有幾秒，越快完成分數越高', see: (a, b) => { if (b.phase !== 'show' || a.phase === 'show' || !b.res) return null; const o = Object.entries(b.res).filter(([, r]) => r.ok).sort((x, y) => y[1].pts - x[1].pts)[0]; return o ? [`{${o[0]}}這關最快，拿到 ${o[1].pts} 分`, 2] : ['這關沒有人成功！', 2]; } },
  pop: { line: () => '輪流打氣，打越多下分數越高，打爆就扣 40 分', ev: (m) => ({ boom: () => [`{${m.pid}}打爆了，扣 40 分！`, 3], bank: () => [`{${m.pid}}見好就收，拿到 ${m.pts} 分`, 2], pump: () => (m.n > 6 ? [`已經打了 ${m.n} 下，越來越危險`, 1] : null) })[m.k]?.() },
  kitchen: { line: () => '每個人的指令都在別人手上，要用喊的，聽到就快按', ev: (m) => ({ dish: () => (m.by !== m.from ? [`{${m.by}}聽到{${m.from}}喊的，完成一道`, 1] : null), miss: () => [`{${m.from}}喊的沒人做到`, 2], rush: () => [m.ok ? '突發狀況解決了！' : '突發狀況沒處理好', 2] })[m.k]?.() },
  draw: { line: (g) => ({ draw: '一人一筆接力畫，有一個人不知道題目。你看得出是誰嗎？', vote: '大家正在投票，選出最可疑的人', guess: '內鬼被抓到了，猜中題目還能翻盤', reveal: '答案揭曉！' }[g.phase] || '大家正在看題目，其中一個人不知道是什麼') },
  color: { line: () => '大家在屋裡找最接近的顏色，拍下來比誰最像', see: (a, b) => { const n = b.locked.find((p) => !a.locked.includes(p)); return b.phase === a.phase && n ? [`{${n}}選好照片了`, 1] : null; } },
  red: { line: () => '怪獸睡著時搖手機往前衝，睜眼時還在動就會被抓', ev: (m) => ({ caught: () => [`{${m.pid}}還在動，被抓到了！`, 2], goal: () => [m.n > 1 ? `{${m.pid}}第 ${m.n} 個到終點` : `{${m.pid}}第一個到終點！`, 3] })[m.k]?.() },
};

const SVG = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = { on: SVG('<path d="M4 9v6h4l5 4V5L8 9zM17 9q2 3 0 6M19.500 6.500q4 5.500 0 11"/>'), off: SVG('<path d="M4 9v6h4l5 4V5L8 9zM17 9.500l5 5m0-5l-5 5"/>'), big: SVG('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'), small: SVG('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>') };

/** 直播字幕條。x：{ S() 房間狀態, ctx() 畫面資料, leave(), play(), hosting() } */
export function liveBar(x) {
  const cap = h('div.lv-cap'), code = h('b.lv-code'), mute = h('button', { 'aria-label': '聲音開關', onclick: () => { sound.unlock(); sound.toggle(); btns(); } }), wide = h('button', { id: 'lvfull', 'aria-label': '全螢幕', onclick: () => { const d = document; if (d.fullscreenElement) d.exitFullscreen().catch(() => {}); else d.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } }), play = h('button.t', { id: 'lvplay', onclick: x.play }, '我也要玩');
  const tools = h('div.lv-tools', mute, wide, play, h('button.t', { id: 'lvquit', onclick: x.leave }, '結束直播')), tap = h('button.lv-tap', { onclick: () => sound.unlock() }, '點一下，開啟聲音'), el = h('div', { id: 'lv' }, h('b.lv-on', h('i'), '直播中'), cap, tap, tools, code); wide.style.display = document.fullscreenEnabled ? '' : 'none';
  document.body.append(el);
  let shown = '', last = 0, hold = 0, q = [], old = null, oldK = '', gone = false;
  const btns = () => { mute.innerHTML = ICON[sound.muted ? 'off' : 'on']; wide.innerHTML = ICON[document.fullscreenElement ? 'small' : 'big']; }; btns(); document.addEventListener('fullscreenchange', btns);
  // 平常只顯示房號；滑鼠動一下或點一下才出現控制鈕，免得擋在投影畫面上
  let idle = 0; const wake = () => { el.classList.add('hot'); document.body.classList.remove('lv-still'); clearTimeout(idle); idle = setTimeout(() => { el.classList.remove('hot'); document.body.classList.add('lv-still'); }, 3500); }; for (const t of ['pointermove', 'pointerdown', 'keydown']) addEventListener(t, wake); wake();

  const put = (text, news) => {
    if (text === shown) return; shown = text; const c = text.includes('{') ? x.ctx() : null, kids = text.split(/(\{p\d+\})/).filter(Boolean).map((s) => { const id = /^\{(p\d+)\}$/.exec(s)?.[1]; if (!id) return s; const p = c.pl(id), b = h('b.lv-p', h('i', { svg: slimeSVG(p.c, { hat: p.hat }) }), p.name); b.style.setProperty('--c', COLORS[p.c]); return b; });
    cap.replaceChildren(h('span', ...kids)); cap.classList.toggle('news', !!news); cap.firstChild.animate([{ transform: 'translateY(70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' }); const s = cap.firstChild, k = Math.min(1, cap.clientWidth / Math.max(1, s.offsetWidth)); s.style.zoom = k < 1 ? Math.max(0.62, k) : '';
  };
  const say = (r, now = performance.now()) => { if (!r?.[0]) return; q = q.filter((o) => o.r[1] >= r[1] && now - o.at < 5000); q.push({ r, at: now }); if (q.length > 3) q.shift(); step(); };
  /** 平常那句 */
  const line = () => {
    const S = x.S(); if (!S) return '連線中…'; const c = x.ctx(), host = S.host ? `{${S.host}}` : '';
    if (S.phase === 'lobby') return !S.players.some((p) => p.on) ? '用手機掃 QR code 加入，第一個進來的人負責選遊戲' : host ? `等${host}選遊戲，還沒加入的人可以掃 QR code` : '用手機掃 QR code 加入';
    if (S.phase === 'intro') return META[S.gid].line; if (S.phase === 'podium') return '派對頒獎'; if (S.phase === 'result') return S.queue[0] ? `下一款：${META[S.queue[0]].name}` : `等${host || '房主'}決定下一款`;
    try { return TALK[S.gid]?.line?.(S.g, c) || META[S.gid].line; } catch { return META[S.gid].line; }
  };
  function step() { const now = performance.now(); if (now < hold && !(q[0]?.r[1] > last && now > hold - 1800)) return; const o = q.shift(); if (o && now - o.at < 5000) { last = o.r[1]; hold = now + [0, 2200, 3000, 3800][last]; put(o.r[0], true); } else if (!q.length) { last = 0; put(line(), false); } }
  const timer = setInterval(() => { if (gone) return; const s = sound.ctx?.state; tap.style.display = sound.muted || s === 'running' ? 'none' : ''; step(); }, 250);
  return {
    update() {
      const S = x.S(); code.textContent = S?.code ? '房號 ' + S.code : ''; play.style.display = S && !x.hosting() ? '' : 'none'; if (!S) return; const k = S.phase + S.gid; if (k !== oldK) { oldK = k; old = null; q = []; hold = 0; last = 0; }
      if (S.phase === 'play' && S.g) { try { if (old) say(TALK[S.gid]?.see?.(old, S.g)); } catch { /* 少一句字幕而已 */ } old = S.g; } step();
    },
    event(m) { const S = x.S(); if (S?.phase !== 'play' || !S.g) return; try { say(TALK[S.gid]?.ev?.(m, S.g)); } catch { /* 少一句字幕而已 */ } },
    stop() { gone = true; clearInterval(timer); clearTimeout(idle); for (const t of ['pointermove', 'pointerdown', 'keydown']) removeEventListener(t, wake); document.removeEventListener('fullscreenchange', btns); document.body.classList.remove('lv-still'); el.remove(); },
  };
}
export { TALK };
