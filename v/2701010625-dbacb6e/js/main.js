import { layer, size, orient, full, unfull, onBackOut, refit } from './stage.js';
import { h, slime, slimeSVG, COLORS, sound, buzz, toast, confetti, loop } from './ui.js';
import { COLOR_NAMES } from './chars.js';
import { picker, randomLook } from './pick.js';
import { connect } from './net.js';
import { savedRoom } from './relay.js';
import { VER, ROOT } from './config.js';
import { load, report } from './engine/load.js';
import { GAMES, ready as rules } from './engine/room.js';
import { ready as bots } from './bot/index.js';
import { META, CHEERS } from './meta.js';
import { music } from './music.js';
import { conductor } from './score.js';
import { cast, stand, idling } from './cast.js';
import { liveBar } from './tv.js';
import { scene as cardArt, POSE } from './scenes.js';
import qrcode from './vendor/qrcode.js';

const VIEWS = {}, V = (id) => () => import(`./games/${id}.js`);
const loaded = Promise.all([rules, bots, load(VIEWS, Object.fromEntries(Object.keys(META).map((id) => [id, V(id)])))]);
/** 這款現在能不能選。升級中但還能玩的不算鎖住（meta.js 的 up：1 標示、2 標示加鎖住） */
const locked = (id) => META[id].up === 2 || !VIEWS[id] || !GAMES[id];
const score = conductor(music);
const ORDER = Object.keys(META).filter((k) => !META[k].off);
const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
const store = {
  get: (k) => { try { return JSON.parse(localStorage.getItem('sp-' + k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem('sp-' + k, JSON.stringify(v)); } catch { /* 無痕模式 */ } },
};
const LETTERS = 'BCDGHJKMNPQRSTWXYZ'; // 拿掉容易看錯的 I L O，也不用母音和 F V：房號會投影出來，免得剛好拼成髒話
const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => LETTERS[n % LETTERS.length]).join('');
const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('');

let token = store.get('token'); if (!token) { token = newToken(); store.set('token', token); }
const look = { name: '', ...randomLook(), ...(store.get('look') || {}) };
const mem = { get: (k) => { try { return JSON.parse(sessionStorage.getItem('sp-' + k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem('sp-' + k, JSON.stringify(v)); } catch { /* 無痕模式 */ } } };
// 直播員：這台只負責投影，不下場玩。身分記在網址的 tv=1，重新整理、換版本都還是直播員；同一台電腦另開一頁可以同時當玩家
let tv = false, live = null; const own = token;
function setTV(on, tok) {
  tv = on; if (on) { token = tok || mem.get('tvt') || 'tv' + newToken(); mem.set('tvt', token); } else { token = tok || own; if (tok) store.set('token', tok); mem.set('tvt', null); }
  document.body.classList.toggle('tv', on); if (on && !live) live = liveBar({ leave: () => quitRoom(), play: () => sheet('換你下場玩？這台就不再投影了。', ['下場玩', '.key', () => role(false)]), S: () => S, ctx, hosting: () => !!net?.hosting }); if (!on && live) { live.stop(); live = null; } refit();
}
if (params.get('tv') === '1') setTV(true);

let net = null, S = null, screen = null, key = '', code = '', wake = null;

const ICON = {
  on: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9zM17 9q2 3 0 6M19.500 6.500q4 5.500 0 11"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9zM17 9.500l5 5m0-5l-5 5"/></svg>',
};
const muteBtn = () => { if (tv) return ''; const b = h('button.ico', { 'aria-label': '聲音開關', svg: ICON[sound.muted ? 'off' : 'on'], onclick: () => { b.innerHTML = ICON[sound.toggle() ? 'off' : 'on']; } }); return b; };

onBackOut(() => { if (net && !tv) goBack(); });
const scene = (n) => { document.body.dataset.scene = n; document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.body).getPropertyValue('--bg').trim() || '#ffc930'; };
const show = (...kids) => app.replaceChildren(...kids);

// iPhone 要等手指放開才算使用者操作，所以三種都聽
for (const t of ['pointerdown', 'pointerup', 'click']) addEventListener(t, () => sound.unlock(), { capture: true, passive: true });
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('dblclick', (e) => e.preventDefault());
addEventListener('gesturestart', (e) => e.preventDefault());

async function keepAwake() { try { if (!wake || wake.released) wake = await navigator.wakeLock?.request('screen'); } catch { /* 省電模式會拒絕 */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && net) keepAwake(); });

const joinURL = () => { const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('r', code); u.searchParams.set('openExternalBrowser', '1'); for (const k of ['net', 'server', 'brokers']) if (params.get(k)) u.searchParams.set(k, params.get(k)); return u.href; };

// ---------- 首頁 ----------
function home(msg) {
  if (tv) setTV(false); orient('any'); app.dataset.v = 'home'; const old = net; net = null; old?.close(); S = null; score.stop(); key = ''; screen?.destroy?.(); screen = null; code = '';
  if (/\/v\//.test(location.pathname) && VER !== 'dev') { mem.set('msg', msg || ''); const to = new URL(ROOT); for (const k of ['net', 'server', 'brokers']) if (params.get(k)) to.searchParams.set(k, params.get(k)); return location.replace(to); } // 離開房間就回到最新版
  scene('home'); document.getElementById('quit')?.remove(); closeSheet();
  const u = new URL(location.href); if (u.searchParams.has('r') || u.searchParams.has('tv')) { u.searchParams.delete('r'); u.searchParams.delete('tv'); u.searchParams.delete('openExternalBrowser'); history.replaceState(null, '', u); }
  const inp = h('input.codein', { id: 'code', maxlength: 4, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: '輸入四碼房號', 'aria-label': '房號', oninput: () => { inp.value = inp.value.toUpperCase().replace(/[^A-Z]/g, ''); if (inp.value.length === 4) { inp.blur(); profile(inp.value, false); } } });
  const show1 = [[7, 7, [0.2, 0.62, 0.86]], [1, 4, [0.8, 0.62, 0.86]], [2, 5, [0.5, 0.57, 0.92]], [4, 6, [0.15, 0.96, 1]], [5, 3, [0.85, 0.96, 1]], [0, 1, [0.5, 0.97, 1.16]]].map(([c, hat, at], i) => ({ p: { c, hat }, at, act: (t) => (Math.floor(t / 2600) % 3 === 1 ? 'win' : 'idle') }));
  show(h('div.home',
    h('h1', '史萊姆派對'),
    h('p', { style: { fontSize: '19px', marginTop: '8px' } }, '用手機掃 QR code 就能一起玩，不用下載。'),
    h('div.hero', cast(show1, { cls: '.home-cast' }).el),
    h('div.stackv', { style: { position: 'relative' } },
      msg && h('p.panel.mid', { role: 'alert' }, h('b', msg)),
      h('button.btn', { id: 'create', onclick: () => profile(newCode(), true) }, '開新房間'),
      inp,
      h('button.link', { id: 'aslive', onclick: () => liveHome() }, '當直播員，投影給大家看'))));
}

// ---------- 直播員 ----------
const LIVE = '<svg viewBox="0 0 120 84" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="108" height="62" rx="11" fill="#1c1430" stroke="#2c2145" stroke-width="6"/><rect x="14" y="14" width="92" height="46" rx="5" fill="#8fe0ff"/><path d="M14 48q23-12 46 0t46 0v7a5 5 0 01-5 5H19a5 5 0 01-5-5z" fill="#58c878"/><path d="M40 79h40" stroke="#2c2145" stroke-width="8"/><rect x="19" y="19" width="30" height="13" rx="6.500" fill="#ff3850"/><circle cx="27" cy="25.500" r="3" fill="#fff"/><path d="M34 25.500h9" stroke="#fff" stroke-width="3.500"/></svg>';
const livePanel = (...kids) => h('div.lv-box', h('div.lv-pic', { svg: LIVE }), h('div.panel.lv-say', h('h3', '這台負責投影，不下場玩'), h('ul', h('li', '接上電視或投影機，沒玩的人也能一起看'), h('li', '不佔玩家名額、不計分，遊戲玩到一半也能進來'), h('li', '音樂和音效會改從這台播放'))), ...kids);
const goLive = (c, create) => { setTV(true); if (document.fullscreenEnabled) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); enter(c, create); };
/** 首頁進來的：輸入房號就開始投影，沒有房間也可以用這台開 */
function liveHome() {
  scene('home'); app.dataset.v = 'pick'; const go = h('button.btn.key', { id: 'golive', disabled: true, onclick: () => goLive(inp.value, false) }, '開始直播');
  const inp = h('input.codein', { id: 'code', maxlength: 4, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: '輸入四碼房號', 'aria-label': '房號', oninput: () => { inp.value = inp.value.toUpperCase().replace(/[^A-Z]/g, ''); go.disabled = inp.value.length < 4; }, onkeydown: (e) => { if (e.key === 'Enter' && !go.disabled) go.click(); } });
  show(h('div.pkv', h('div.row', h('h2.grow', '當直播員'), h('button.link', { id: 'home', onclick: () => home() }, '回首頁')), livePanel(inp, go, h('button.link', { id: 'liveroom', onclick: () => goLive(newCode(), true) }, '還沒有房間？用這台開一間')))); history.pushState({ pick: 1 }, '');
}
/** 已經在房間裡：玩家改當直播員，或直播員改成下場玩 */
function role(on) { if (on && document.fullscreenEnabled) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); if (!on) unfull(); act({ k: 'role', tv: on, name: look.name, c: look.c, hat: look.hat }); }

// ---------- 暱稱與造型 ----------
function profile(c, create) {
  scene('home'); app.dataset.v = 'pick';
  const pk = picker(look, { label: create ? '開房間' : '進房間', onDone: () => { store.set('look', look); enter(c, create); } });
  const head = h('div.row', h('h2.grow', create ? '選造型，開房間' : `加入房間 ${c}`), h('button.link', { id: 'home', onclick: () => home() }, '回首頁')), v = h('div.pkv');
  const tab = (on) => { v.replaceChildren(head, h('div.seg.lv-tab', h('button' + (on ? '' : '.on'), { id: 'asplay', onclick: () => tab(false) }, '我要玩'), h('button' + (on ? '.on' : ''), { id: 'ascast', onclick: () => tab(true) }, '當直播員')), ...(on ? [livePanel(h('button.btn.key', { id: 'golive', onclick: () => goLive(c, create) }, '開始直播'))] : pk.els)); };
  tab(false); show(v); history.pushState({ pick: 1 }, '');
}

// ---------- 連線 ----------
const ERR = { closed: '房主離開，房間關閉了', noroom: '找不到這個房間，再看一次房號', full: '房間滿了，最多 20 人', kicked: '房主把你請出房間了', moved: '你在另一個分頁加入了這個房間', bad: '連線資料有問題，請重新整理' };

async function enter(c, create) {
  code = c; net?.close(); net = null; key = '';
  show(h('p.boot', '連線中…')); await loaded; if (code !== c || net) return;
  net = connect(c, { token, create, tv, ...look }, {
    state(m) { const first = !S, cast = m.tvs ? m.tvs.some((p) => p.id === m.you) : tv; S = m; if (cast !== tv) { setTV(cast, token); key = ''; } if (first || key === '') { if (!tv) keepLook(m); const u = new URL(location.href); u.searchParams.set('r', c); if (tv) u.searchParams.set('tv', '1'); else u.searchParams.delete('tv'); history.replaceState(null, '', u); if (!tv) store.set('room', { c, at: Date.now() }); keepAwake(); if (first) history.pushState({ room: c }, ''); } render(); },
    event(m) { if (m.k === 'cheer') cheer(m); else if (m.k === 'poke') poke(m.pid); else if (m.k === 'botsay') bubble(m.pid, m.text, 3400); else if (live?.event(m), S && dj(S.you) && score.event(m, S, net.now()), m.k === 'crash') toast(`「${META[m.gid].name}」出了問題，先玩別款`); else try { screen?.event?.(m, ctx()); } catch (e) { report(e); } },
    fast(f) { try { screen?.fast?.(f); } catch (e) { report(e); } },
    status(ok, why) { document.querySelector('.net')?.remove(); if (!ok) layer.append(h('div.net', { role: 'status' }, why === 'host' ? (S?.tvs?.some((p) => p.id === S.home) ? '直播那台離開了，遊戲先暫停，等它回來…' : '房主的手機離開了，遊戲先暫停，等他回來…') : '連線中斷，正在重連…')); },
    paused(ms) { if (S?.phase === 'play') toast(`剛剛暫停了 ${Math.round(ms / 1000)} 秒，遊戲接著繼續`); },
    links(x) { links = x; const el = document.getElementById('links'); if (el) { el.textContent = linkText(); el.dataset.d = x.d; } },
    error(e, v) { document.querySelector('.net')?.remove(); if (e === 'taken') return enter(newCode(), true); if (e === 'ver') return swap(v); store.set('room', null); home(ERR[e] || '連線失敗，請再試一次'); },
  });
}

// ---------- 版本 ----------
// 每一版都留在自己的網址 v/<版本>/。房間裡大家要用同一版，跟房主不同就自動換過去；房主只在大廳換新版，玩到一半不會換。
async function swap(v, fail = () => home('大家的遊戲版本不一樣，請每個人都重新整理，再進來一次')) {
  const c = code, to = new URL(v === 'dev' ? './' : `v/${v}/`, ROOT), last = mem.get('swap');
  score.stop(); screen?.destroy?.(); screen = null; net?.close(); net = null; S = null; key = ''; document.getElementById('quit')?.remove(); closeSheet(); show(h('p.boot', '正在換成跟大家一樣的版本…'));
  const ok = !(last?.v === v && Date.now() - last.at < 20000) && await fetch(new URL('index.html', to), { method: 'HEAD', cache: 'no-store' }).then((r) => r.ok, () => false);
  if (code !== c) return; if (!ok) return fail();
  mem.set('swap', { v, at: Date.now() }); store.set('room', { c, at: Date.now() });
  to.search = location.search; to.searchParams.set('r', c); if (tv) to.searchParams.set('tv', '1'); location.replace(to); // 直播員換版本後還是直播員
}
/** 房主在大廳時，每兩分鐘看一次有沒有新版本 */
let fresh = '', freshAt = 0;
async function checkNew() {
  if (VER === 'dev' || fresh || Date.now() - freshAt < 120000) return; freshAt = Date.now();
  const v = await fetch(ROOT, { cache: 'no-store' }).then((r) => r.text()).then((t) => /v\/([\w-]+)\/js\/main\.js/.exec(t)?.[1], () => ''); if (v > VER) { fresh = v; if (S?.phase === 'lobby') render(); }
}

// 想要的顏色可能已經有人選了，房間會給另一個顏色。跟著改，並說明原因
function keepLook(m) {
  const me = m.players.find((p) => p.id === m.you); if (!me || me.c === look.c) return;
  const o = m.players.find((p) => p.c === look.c); if (o) toast(`${COLOR_NAMES[look.c]}被${o.name}選走了，先幫你換成${COLOR_NAMES[me.c]}`);
  look.c = me.c; queueMicrotask(() => net?.rename(look));
}

let links = null;
const linkText = () => (links ? (links.n + links.d ? '連線正常' : '連線中…') : '');
// 返回：手機的返回鍵和畫面上的返回、離開按鈕都走這裡。先關掉開著的視窗，再依照現在在哪裡決定退到哪
addEventListener('popstate', () => { if (!net) return void (document.querySelector('.pkv') && home()); history.pushState({ room: code }, ''); goBack(); });
function goBack() {
  if (closeSheet()) return; if (document.querySelector('.pkv.over')) return screen?.destroy?.();
  if (!S || S.phase === 'lobby' || tv) return quitRoom();
  const host = S.host === S.you, lob = () => act({ k: 'lobby' });
  if (host && S.phase !== 'play') return lob();
  if (host) return sheet('要結束這款遊戲嗎？這場不計分。', ['結束，回大廳', '.key', lob], ['離開房間，大家都會斷線', '.alt', leaveRoom]);
  sheet(S.phase === 'play' ? '遊戲還在進行。離開後掃 QR code 或輸入房號可以再回來。' : '要離開房間嗎？', ['離開房間', '.key', leaveRoom]);
}
const leaveRoom = () => { unfull(); const n = net; net = null; store.set('room', null); n?.leave(); home(); };
const backBtn = () => (tv ? '' : h('button.ico', { id: 'back', 'aria-label': '返回', svg: ICON.back, onclick: goBack }));
const quitRoom = () => sheet(net?.hosting ? (tv ? '房間開在這台，離開後大家都會斷線。' : '房間在你的手機上，離開後大家都會斷線。') : tv ? '要結束直播、離開房間嗎？' : '要離開房間嗎？', ['離開房間', '.key', leaveRoom]);

function poke(pid) {
  const el = document.querySelector(`.crowd [data-p="${pid}"] .av`); if (!el) return;
  sound.pop(); el.play?.(['win', 'lose', 'stuck', 'joy'][Math.floor(Math.random() * 4)], 1800);
  el.animate([{ transform: 'scale(1.25,.6)' }, { transform: 'translateY(-34px) scale(.85,1.2) rotate(8deg)' }, { transform: 'scale(1.15,.85)' }, { transform: 'none' }], { duration: 480, easing: 'ease-out' });
}
const act = (a) => net?.act(a);
function ctx() {
  const me = S.players.find((p) => p.id === S.you) || null;
  return {
    s: S, g: S.g, me, you: S.you, tv, act, fast: (d) => net?.fast(d), seal: async (s) => (net?.seal ? net.seal(s) : s), open: async (s) => (net?.open ? net.open(s) : s), now: net.now, isHost: S.host === S.you, dj: dj(S.you),
    in: !!S.g?.ps?.includes(S.you),
    pl: (id) => S.players.find((p) => p.id === id) || { id, name: '離開的玩家', c: 9, hat: 0, on: false, tot: 0 },
  };
}

let fails = 0;
function oops(c) {
  const host = c.isHost; app.replaceChildren(h('div.oops', h('h2', '這支手機的畫面出了問題'), h('p', '重新整理就會回到房間，分數都還在。'),
    h('button.btn', { id: 'reload', onclick: () => location.reload() }, '重新整理'), host && c.s.phase !== 'lobby' && h('button.btn.alt', { onclick: () => act({ k: 'lobby' }) }, '結束這款，回大廳')));
  return {};
}

/** 誰負責放音樂和報數：有直播員就是直播那台，沒有就是房主 */
const dj = (id) => (S.tvs?.find((p) => p.on)?.id ?? S.host) === id;
function render() {
  const k = S.phase === 'play' ? S.gid : S.phase === 'intro' ? 'intro-' + S.gid : S.phase === 'result' ? 'result' + S.played : S.phase;
  const c = ctx();
  if (k !== key) {
    key = k; screen?.destroy?.(); screen = null;
    scene(S.phase === 'play' || S.phase === 'intro' ? S.gid : S.phase === 'result' ? S.last.gid : S.phase);
    const gid = { play: S.gid, intro: S.gid, result: S.last?.gid }[S.phase]; orient(tv ? (!gid ? 'tv' : META[gid].land || S.phase !== 'play' ? 'tvland' : 'tvgame') : !gid ? 'any' : META[gid].land ? 'land' : 'port'); app.dataset.v = S.phase;
    app.replaceChildren(); document.querySelectorAll('.confetti').forEach((e) => e.remove());
    if (S.phase !== 'play' && S.phase !== 'intro') VIEWS.color?.release?.();
    const V = S.phase === 'play' ? VIEWS[S.gid] : { lobby, result, podium }[S.phase] || intro; fails = 2; // 一打開就畫不出來，馬上提示；開始之後連錯三次才提示
    try { screen = V(app, c); } catch (e) { report(e); screen = oops(c); }
  }
  // 畫面出錯只影響這支手機的這一頁：偶爾一次就略過，連著錯就換成「重新整理」的提示
  try { screen.update?.(c); fails = 0; } catch (e) { report(e); if (++fails > 2) { try { screen.destroy?.(); } catch { /* 已經壞了 */ } screen = oops(c); } }
  // 音樂只從一台放，不然每支手機會各放各的：有直播員就由直播那台放，沒有就房主的手機放
  try { if (c.dj) score.update(() => S && net && { S, t: net.now() }); else score.stop(); } catch (e) { console.error('配樂', e); } live?.update(); // 配樂壞掉不能影響遊戲
  // 遊戲中右上角固定有離開鈕，每個人都有
  const q = document.getElementById('quit'); if (S.phase === 'play' && !tv) { if (!q) layer.append(h('button.quit', { id: 'quit', 'aria-label': '離開', onclick: goBack }, '✕')); } else q?.remove();
}

const closeSheet = () => { const d = document.querySelector('.sheet-bg'); d?.remove(); return !!d; };
function sheet(title, ...btns) {
  closeSheet(); const close = () => d.remove();
  const d = h('div.sheet-bg', { style: { position: 'fixed', inset: 0, zIndex: 30, background: 'rgba(28,18,48,.6)', display: 'grid', placeItems: 'end center', padding: '16px' }, onclick: (e) => { if (e.target === d) close(); } },
    h('div.panel.stackv', { style: { width: '100%', maxWidth: '520px' } }, h('h3.mid', title), btns.filter(Boolean).map(([t, cls, f]) => h('button.btn' + cls, { onclick: () => { close(); f?.(); } }, t)), h('button.link', { onclick: close }, '取消')));
  layer.append(d);
}

/** 選場景：有圖片的選項（meta.js 的 pics）。o 是哪個選項，x 是它的內容，cur 是現在選的 */
const pic = (x, v) => new URL(`../place/${x.pics}-${v}.jpg`, import.meta.url).href;
function places(o, x, cur) {
  closeSheet(); const d = h('div.sheet-bg.places', { onclick: (e) => { if (e.target === d) d.remove(); } }, h('div.panel', h('div.row', h('h3.grow', `選${x.n}`, x.v.length > 8 && h('small', '往下滑還有更多')), h('button.link', { onclick: () => d.remove() }, '取消')),
    h('div.pgrid', x.v.map(([v, t]) => h('button.pcard' + (v === cur ? '.on' : ''), { 'data-opt': o + v, onclick: () => { sound.tap(); act({ k: 'opt', o, v }); d.remove(); } }, v ? h('img', { src: pic(x, v), alt: '', loading: 'lazy' }) : h('i', '?'), h('b', t))))));
  layer.append(d); if (cur) d.querySelector('.pcard.on')?.scrollIntoView({ block: 'center' });
}

const cheer = (m) => bubble(m.pid, CHEERS[m.e], 1700);
function bubble(pid, text, ms) {
  const p = ctx().pl(pid);
  const el = h('div', { style: { position: 'fixed', zIndex: 45, left: 8 + Math.random() * 64 + '%', bottom: '18%', fontWeight: 900, fontSize: '24px', background: '#fff', color: '#2c2145', borderRadius: '18px', padding: '4px 14px', pointerEvents: 'none' } }, text);
  el.style.border = `4px solid ${COLORS[p.c]}`;
  layer.append(el);
  el.animate([{ transform: 'translateY(0) scale(.6)', opacity: 0 }, { transform: 'translateY(-40px) scale(1)', opacity: 1, offset: 0.2 }, { transform: 'translateY(-190px)', opacity: 0 }], { duration: ms, easing: 'ease-out' }).onfinish = () => el.remove();
}

// ---------- 大廳 ----------
function lobby(root) {
  let picking = null, showQR = null, sig = '', poked = 0, seen = null;
  const top = h('div.bar'), body = h('div.scroll'), foot = h('div.stackv', { style: { paddingTop: '8px' } });
  root.append(top, body, foot);
  const share = async () => {
    const url = joinURL();
    try { if (navigator.share) return await navigator.share({ title: '史萊姆派對', text: `來玩史萊姆派對！房號 ${code}`, url }); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); toast('連結複製好了'); } catch { prompt('複製這個連結', url); }
  };
  const qr = () => { const q = qrcode(0, 'M'); q.addData(joinURL()); q.make(); return h('div.qr', { svg: q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }) }); };
  // 選角：每換一次大家馬上看得到，顏色先選先贏
  let pk = null;
  const send = () => { act({ k: 'look', c: look.c, hat: look.hat, name: look.name }); net.rename(look); };
  const closePick = () => { pk?.el.remove(); pk = null; };
  const edit = () => {
    if (pk) return; const me = ctx().me; if (me) Object.assign(look, { c: me.c, hat: me.hat });
    pk = picker(look, { label: '選好了', onPick: send, onDone: () => { store.set('look', look); send(); closePick(); } });
    pk.crowd = h('div.pk-crowd'); pk.el = h('div.pkv.over', h('div.row', h('h2.grow', '換造型'), pk.crowd), ...pk.els); layer.append(pk.el); syncPick();
  };
  const syncPick = () => { const o = S.players.filter((p) => p.id !== S.you), k = JSON.stringify(o.map((p) => [p.id, p.c, p.hat, p.on])); if (!pk || pk.k === k) return; pk.k = k; pk.sync(o); pk.crowd.replaceChildren(...o.filter((p) => p.on).slice(0, 5).map((p) => slime(p))); };

  const looks = (p) => [p.c, p.hat, p.name].join();
  const bounce = (el) => el?.animate([{ transform: 'scale(.4,.3)' }, { transform: 'scale(1.18,1.25) translateY(-8%)' }, { transform: 'scale(1.1,.88)' }, { transform: 'none' }], { duration: 460, easing: 'ease-out' });
  const patch = (c) => {
    for (const p of c.s.players) {
      const el = body.querySelector(`[data-p="${p.id}"]`); if (!el || el.looks === looks(p)) continue; el.looks = looks(p);
      const av = el.querySelector('.av'); av.look(p); av.play('win', 1600); el.querySelector('.who').textContent = p.name;
      if (p.id === c.you) top.querySelector('#edit .av').innerHTML = slimeSVG(p.c, { hat: p.hat }); else sound.pop(); bounce(av);
    }
  };

  return {
    destroy: closePick,
    update(c) {
      syncPick();
      const { s } = c, n = s.players.filter((p) => p.on).length;
      if (showQR === null) showQR = c.isHost || tv;
      // 只是有人換造型：原地換圖就好，不重畫整頁
      const now = JSON.stringify([s.players.map((p) => [p.id, p.on, p.tot, p.id === s.host && p.name]), s.host, picking, showQR, s.played, s.down, fresh, s.tvs]);
      if (now === sig) return patch(c); sig = now;
      const old = body.querySelector('.lb-b'), keep = body.scrollTop, keepB = old?.scrollTop || 0;
      top.replaceChildren(h('div.grow', h('div.small.dim', '房號'), h('div.code', { id: 'roomcode' }, s.code)), ...(tv ? [] : [h('button.ico', { id: 'edit', 'aria-label': '換造型', onclick: edit }, slime(c.me)), muteBtn(), h('button.btn.sm.alt', { onclick: share }, '邀請')]));
      const ranked = [...s.players].sort((a, b) => b.tot - a.tot || (a.id < b.id ? -1 : 1));
      const kids = [];
      const a = h('div.lb-a'), b = h('div.lb-b'); kids.push(a, b); if (showQR) a.append(h('div', { style: { marginBottom: '14px' } }, qr(), h('p.mid.small', { style: { marginTop: '8px' } }, '用手機相機掃這個，或輸入房號加入')));
      const people = h('div'); a.append(people);
      people.append(h('div.row', { style: { margin: '6px 0 4px' } }, h('h3.grow', `已經來了 ${n} 位`), !tv && h('button.link.small', { id: 'qr', onclick: () => { showQR = !showQR; screen.update(ctx()); } }, showQR ? '收起 QR code' : '顯示 QR code')));
      people.append(h('div.crowd', ranked.map((p) => h('div', { 'data-p': p.id, class: p.on ? '' : 'off', onclick: () => { if (p.id === s.you) return edit(); if (p.bot && c.isHost) return sheet(`${p.name}是電腦成員`, ['請出房間', '.key', () => act({ k: 'kick', pid: p.id })]); const t = Date.now(); if (p.on && t - poked > 160) { poked = t; act({ k: 'poke', pid: p.id }); } } }, stand(p, { act: p.on ? idling : 'idle' }), h('span.who', p.name), p.id === s.you && !tv ? h('span.chg', '換造型') : null, s.played ? h('span.pts.num', p.tot + ' 分') : null, p.id === s.host && h('span.crown', '房主'), p.bot && h('span.crown.bot', '電腦'))),
        c.isHost && net.bots && n < 8 && h('button.addbot', { id: 'addbot', onclick: () => { sound.tap(); act({ k: 'bot' }); } }, h('span.plus', '+'), h('span.who', '加電腦'))), c.isHost && net.bots && n === 1 ? h('button.btn.sm.alt', { id: 'addbots', style: { marginTop: '10px' }, onclick: () => { sound.tap(); for (let i = 0; i < 3; i++) act({ k: 'bot' }); } }, '一個人玩？加 3 位電腦') : n > 1 && !tv ? h('p.small.mid.dim', { style: { marginTop: '6px' } }, '等人的時候，戳戳看其他人') : '');
      if (c.isHost) {
        b.append(h('div.row.lb-h', { style: { margin: '18px 0 8px' } }, h('h2.grow', picking ? '照想玩的順序點' : '選一款開始'), h('button.link', { id: 'party', onclick: () => { picking = picking ? null : []; screen.update(ctx()); } }, picking ? '取消' : '一次選好幾款')));
        if (fresh) b.append(h('button.btn.sm.key', { id: 'update', style: { marginBottom: '10px' }, onclick: () => swap(fresh) }, '有新版本，點這裡更新（大家會自動跟著換）'));
        if (ORDER.some((id) => META[id].up === 1)) b.append(h('p.small.dim', { style: { margin: '-4px 0 8px' } }, '標「升級中」的遊戲還在加強畫面，現在就可以玩。'));
        checkNew();
        for (const big of [1, 0]) b.append(h('h3', { style: { margin: big ? '0 0 8px' : '20px 0 8px' } }, big ? '大型遊戲，一場 5 分鐘以上' : '小遊戲，一場 1 到 5 分鐘'), h('div.games', ORDER.filter((id) => !!META[id].big === !!big).map((id) => {
          const m = META[id], at = picking?.indexOf(id) ?? -1, few = n < m.min, lock = locked(id), sick = s.down?.[id], tag = lock ? (m.up ? '升級中，先玩別款' : '讀取失敗') : sick ? '剛剛出過問題' : m.up ? '升級中' : '';
          return h('button.card' + (lock ? '.lock' : ''), { id: 'game-' + id, style: { background: m.bg, color: m.fg, opacity: few || lock ? 0.5 : 1, '--ts': m.fg === '#fff' ? '#1c1430a0' : '#ffffff90', '--cb': m.bg + 'd8', '--c0': m.bg + '00' }, onclick: () => {
            if (lock) return toast(m.up ? `${m.name}正在升級，先玩別款吧` : `${m.name}沒有讀取成功，重新整理就能再試一次`);
            if (few) return toast(`${m.name}至少要 ${m.min} 個人，可以加電腦湊人數`);
            sound.tap();
            if (picking) { if (at >= 0) picking.splice(at, 1); else picking.push(id); screen.update(ctx()); } else if (sick) sheet(`${m.name}剛剛出過問題，要再試一次嗎？`, ['再試一次', '.key', () => act({ k: 'open', gid: id })]); else act({ k: 'open', gid: id });
          } }, h('span.cart', { svg: cardArt(id, m.fg !== '#fff') }), h('h3', m.name), h('span.small', { style: { marginTop: '4px', maxWidth: '100%' } }, m.type), h('span.tag', m.mins), stand({ c: m.c, hat: m.hat || 0 }, { still: true, face: m.face, ...POSE[id] }), tag && h('span.upg', tag), at >= 0 && h('span.pick', at + 1));
        })));
      }
      a.append(h('p.small.mid.dim', { id: 'links', 'data-d': links?.d || 0, style: { marginTop: '18px' } }, linkText()));
      if (net.hosting && !s.played) a.append(h('p.small.mid.dim', tv ? '房間開在這台，玩的時候請不要關掉或切到別的畫面' : '房間在你的手機上，玩的時候請讓這個畫面一直開著'));
      const on = s.tvs?.filter((p) => p.on) || []; if (!tv && on.length) a.append(h('p.small.mid.lv-now', h('i'), '直播中，沒玩的人可以看投影的畫面'));
      if (!tv) a.append(h('div.row', { style: { justifyContent: 'center', gap: '26px' } }, n > 1 && h('button.link.small', { id: 'tolive', onclick: () => sheet('這台改成投影畫面，你就不下場玩。要改嗎？', ['改當直播員', '.key', () => role(true)]) }, '改當直播員'), c.isHost && s.players.length + on.length > 1 && h('button.link.small', { id: 'manage', onclick: () => sheet('管理玩家', ...[...S.players, ...(S.tvs || []).filter((p) => p.on).map((p) => ({ ...p, tv: 1 }))].filter((p) => p.id !== S.you).map((p) => [p.name + (p.tv && p.name !== '直播員' ? '（直播員）' : '') + (p.on ? '' : '（離線）'), '.alt', () => manage(p)])) }, '管理玩家'), h('button.link.small', { id: 'leave', onclick: quitRoom }, '離開房間')));
      body.replaceChildren(...kids); body.scrollTop = keep; b.scrollTop = keepB; b.style.display = b.firstChild ? '' : 'none';
      for (const p of s.players) { const el = body.querySelector(`[data-p="${p.id}"]`); el.looks = looks(p); if (seen && !seen.has(p.id)) { sound.pop(); bounce(el.querySelector('.av')); } }
      seen = new Set(s.players.map((p) => p.id));
      foot.replaceChildren(...(c.isHost
        ? picking ? [h('button.btn', { disabled: !picking.length, id: 'partygo', onclick: () => act({ k: 'open', list: picking }) }, picking.length ? `開始玩這 ${picking.length} 款` : '點上面的遊戲加進來')] : s.played ? [h('button.btn.alt', { onclick: () => act({ k: 'podium' }) }, '頒獎')] : []
        : tv ? [] : [h('p.mid.panel', h('b', `等 ${c.pl(s.host).name} 選遊戲`))]));
    },
  };
}

const manage = (p) => sheet(p.name, p.on && !p.bot && !p.tv && ['把房主交給他', '', () => act({ k: 'host', pid: p.id })], ['請出房間', '.key', () => act({ k: 'kick', pid: p.id })]);

// ---------- 規則頁 ----------
/** 開頭教學：幾段真實畫面的短片配一句話，自動往下播。點右半邊下一段、左半邊上一段 */
function lesson(m, gid, onEnd) {
  const vid = h('video', { muted: true, playsinline: '', preload: 'auto', 'aria-hidden': 'true' }), pic = h('span.av.hop', { svg: slimeSVG(m.c, { face: m.face, hat: m.hat }) }), segs = h('div.tut-seg', m.how.map(() => h('i', h('b')))), t = h('h2'), d = h('p');
  let i = -1, bad = false, t0 = 0, done = false; vid.muted = true; const src = (k) => new URL(`../howto/${gid}-${k + 1}.mp4`, import.meta.url).href, N = m.how.length;
  const go = (k) => { i = (k + N) % N; bad = false; t0 = performance.now(); el.classList.remove('bad'); vid.loop = i === N - 1; vid.src = src(i); vid.play().catch(() => {}); t.textContent = m.how[i][0]; d.textContent = m.how[i][1]; el.dataset.i = i; if (i + 1 < N) fetch(src(i + 1)).catch(() => {}); if (i === N - 1 && !done) { done = true; onEnd(); } };
  const next = () => { if (i < N - 1) go(i + 1); };
  const el = h('div.tut', segs, h('div.tut-v', { onclick: (e) => { const b = e.currentTarget.getBoundingClientRect(); sound.tap(); if (e.clientX < b.left + b.width * 0.35) go(Math.max(0, i - 1)); else if (i < N - 1) next(); else go(0); } }, vid, pic), h('div.tut-t', t, d));
  vid.addEventListener('ended', next); vid.addEventListener('error', () => { bad = true; el.classList.add('bad'); });
  const stop = loop(() => { const k = bad || !vid.duration ? Math.min(1, (performance.now() - t0) / 5000) : vid.currentTime / vid.duration; [...segs.children].forEach((x, n) => { x.firstChild.style.transform = `scaleX(${n < i ? 1 : n > i ? 0 : k})`; }); if (bad && k >= 1) next(); });
  return { el, start: () => go(0), next, get last() { return i === N - 1; }, stop() { stop(); vid.pause(); vid.removeAttribute('src'); vid.load(); } };
}

function intro(root, c) {
  const gid = c.s.gid, m = META[gid], V = VIEWS[gid], seen = store.get('seen') || {};
  let ready = false, note = '', read = !!seen[gid];
  const status = h('p.small.grow'), who = h('div.readys');
  const L = lesson(m, gid, () => { read = true; paint(); });
  const btn = h('button.btn', { id: 'ready', onclick: async () => {
    if (ready) return;
    btn.disabled = true; full();
    note = (await V.prepare?.()) || '';
    ready = true; store.set('seen', { ...store.get('seen'), [gid]: 1 }); act({ k: 'ready', on: true }); sound.ok(); screen?.update?.(ctx());
  } });
  const nxt = h('button.btn.key', { id: 'tut-next', onclick: () => { sound.tap(); L.next(); } }, '下一步');
  const force = h('button.btn.sm.alt', { id: 'force', onclick: () => { full(); act({ k: 'go' }); } }, '直接開始');
  // 沒看完：可以跳過；看完或以前看過：直接準備好了
  const paint = () => { btn.disabled = ready; btn.textContent = ready ? '等其他人…' : read ? V.prepareLabel || '準備好了' : '跳過教學'; btn.classList.toggle('alt', !read || ready); btn.classList.toggle('key', read && !ready); nxt.style.display = read || ready ? 'none' : ''; };
  const opts = h('div.optrow' + (m.optw ? '.' + m.optw : '')), two = (t) => { const q = /^(.+)（(.+)）$/.exec(t); return q ? [q[1], h('small', q[2])] : [t]; }; // 「短（約 4 分鐘）」排成兩行，小手機才放得下
  const paintOpts = (c) => { const j = JSON.stringify([c.s.opt, c.isHost]); if (!m.opts || opts.j === j) return; opts.j = j; opts.replaceChildren(...Object.entries(m.opts).filter(([, x]) => !x.if || x.if(c.s.opt || {})).map(([o, x]) => { const cur = c.s.opt?.[o] ?? x.d; if (x.pics) return h('div.opt.optbig', h('b', x.n), h('button.optpic', { 'data-pick': o, disabled: !c.isHost, style: cur ? { backgroundImage: `linear-gradient(#1c143000 35%,#1c1430d0),url(${pic(x, cur)})` } : {}, onclick: () => { sound.tap(); places(o, x, cur); } }, h('span', x.v.find(([v]) => v === cur)?.[1]), c.isHost && h('small', '換' + x.n))); return h('div.opt', h('b', x.n), h('div.seg', x.v.map(([v, t]) => h('button' + (v === cur ? '.on' : ''), { 'data-opt': o + v, disabled: !c.isHost, onclick: () => { sound.tap(); act({ k: 'opt', o, v }); } }, ...two(t))))); })); };
  root.append(h('div.bar', backBtn(), h('div.grow', h('h1.tut-h', m.name), h('p.small.dim', `${m.type}，約 ${m.mins}`)), muteBtn()),
    h('div.scroll.intro', L.el, opts), h('div.tut-f', h('div.row', who, status, force), tv ? null : h('div.row.tut-b', btn, nxt)));
  L.start(); paint();
  return { destroy() { L.stop(); }, update(c) {
    paintOpts(c);
    const on = c.s.players.filter((p) => p.on), k = on.filter((p) => p.ready).length;
    who.replaceChildren(...on.map((p) => h('span.av' + (p.ready ? '' : '.no'), { svg: slimeSVG(p.c, { hat: p.hat, face: p.ready ? 'joy' : 'sleep' }) })));
    status.textContent = note || (on.length < m.min ? `還差 ${m.min - on.length} 個人才能開始` : `${k} / ${on.length} 人好了` + (size.w > size.h ? '' : '，到齊就開始'));
    paint();
    force.style.display = c.isHost && on.length >= m.min ? '' : 'none';
  } };
}

// ---------- 結算 ----------
function result(root, c) {
  const { last } = c.s, m = META[last.gid], mine = last.rows.find((r) => r.id === c.you);
  const x = last.extra;
  let title = last.rows.length ? `${c.pl(last.rows[0].id).name} 拿下第一！` : '沒有人得分';
  const ties = last.rows.filter((r) => r.rank === 1);
  if (ties.length > 1) title = ties.length === last.rows.length ? '大家平手！' : `${ties.length} 個人並列第一！`;
  const notes = [];
  if (last.gid === 'kitchen' && x) {
    title = x.alive ? ['', '驚險過關', '順利完成', '完美出菜！'][x.stars] : '失敗了，鍋子翻了！';
    notes.push(`一起完成 ${x.ok} 道指令，漏掉 ${x.miss} 道`);
    if (x.shout) notes.push(`喊得最清楚：${c.pl(x.shout.id).name}（${x.shout.n} 道）`);
    if (x.hands) notes.push(`手腳最快：${c.pl(x.hands.id).name}（${x.hands.n} 道）`);
  }
  if (last.gid === 'draw' && x) { title = { escape: '內鬼逃掉了！', guessed: '內鬼猜中題目，反敗為勝！', caught: '抓到內鬼！' }[x.outcome]; notes.push(`題目是「${x.word}」，內鬼是 ${c.pl(x.fake).name}`); }
  const nm = (t) => t.replace(/\{(p\d+)\}/g, (_, id) => c.pl(id).name); if (x?.title) title = nm(x.title); for (const t of x?.notes || []) notes.push(nm(t));
  const good = last.coop ? x?.alive ?? x?.good : mine?.rank === 1;
  if (good) { confetti(); sound.win(); } else sound.go();
  const foot = h('div.stackv', { style: { paddingTop: '8px' } }), low = last.rows.length > 1 ? last.rows.at(-1).rank : 0, act2 = (r) => (last.coop ? (good ? 'win' : 'lose') : r.rank === 1 ? 'win' : r.rank === low ? 'lose' : 'idle');
  const C = cast(last.rows.slice(0, 8).map((r) => ({ p: c.pl(r.id), act: act2(r), big: !last.coop && r.rank === 1 })));
  root.append(h('div.bar', backBtn(), h('h3.grow', m.name), muteBtn()), h('h2', title), notes.length ? h('div.rnotes', { style: { marginTop: '8px' } }, notes.map((t) => h('p', t))) : '', C.el,
    h('div.scroll', h('div.ranks', last.rows.map((r) => { const p = c.pl(r.id); return h('div.rank' + (r.id === c.you ? '.me' : ''), !last.coop && h('span.n.num', r.rank), slime(p, { face: r.rank === 1 || (last.coop && (x?.alive ?? x?.good)) ? 'joy' : r.rank === last.rows.length ? 'dead' : 'happy' }), h('span.nm', p.name), !last.coop && h('span.num', last.unit === '元' ? '$' + r.score : r.score), h('span.up.num', `+${r.pts}`)); })),
      h('p.small.mid.dim', { style: { marginTop: '10px' } }, '+ 後面的分數會一場一場加起來，最後頒獎')), foot);
  return { destroy() { C.stop(); }, update(c) {
    const nx = c.s.queue[0];
    foot.replaceChildren(...(c.isHost
      ? [h('button.btn', { id: 'next', onclick: () => act({ k: nx ? 'next' : 'lobby' }) }, nx ? `下一款：${META[nx].name}` : '選下一款'), h('div.row', h('button.btn.alt.grow', { id: 'again', onclick: () => { full(); act({ k: 'again' }); } }, '再玩一次'), h('button.btn.alt.grow', { onclick: () => act({ k: nx ? 'lobby' : 'podium' }) }, nx ? '回大廳' : '頒獎'))]
      : tv ? [] : [h('p.mid.panel', h('b', nx ? `下一款：${META[nx].name}` : `等 ${c.pl(c.s.host).name} 決定下一步`))]));
  } };
}

// ---------- 頒獎 ----------
function podium(root, c) {
  const r = [...c.s.players].filter((p) => p.tot > 0).sort((a, b) => b.tot - a.tot);
  confetti(110); sound.win();
  const acts = [], col = (p, i) => h('div.col', p ? [(() => { const q = cast([{ p, act: ['win', 'joy', 'idle'][i], big: !i }], { cls: '.pcast', fill: 0.88 }); acts.push(q); return q.el; })(), h('b', { style: { maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' } }, p.name), h('span.title', c.s.awards?.[p.id]), h('div.box', { style: { height: [150, 104, 72][i] + 'px' } }, h('div', ['冠軍', '第二', '第三'][r.findIndex((q) => q.tot === p.tot)]), h('div.small.num', p.tot + ' 分'))] : null);
  const foot = h('div.stackv', { style: { paddingTop: '8px' } });
  root.append(h('div.bar', backBtn(), h('h3.grow', `玩了 ${c.s.played} 場`), muteBtn()), h('h1', !r[0] ? '還沒有人得分' : r[1]?.tot === r[0].tot ? `${r.filter((p) => p.tot === r[0].tot).length} 個人並列第一！` : `${r[0].name} 是派對之王！`),
    h('div.stage', col(r[1], 1), col(r[0], 0), col(r[2], 2)), h('div.scroll', h('div.ranks', r.slice(3).map((p, i) => h('div.rank' + (p.id === c.you ? '.me' : ''), h('span.n.num', i + 4), slime(p), h('span.nm', p.name), h('span.title', c.s.awards?.[p.id]), h('span.num', p.tot))))), foot);
  return { destroy() { acts.forEach((q) => q.stop()); }, update(c) {
    foot.replaceChildren(...(c.isHost ? [h('button.btn', { onclick: () => act({ k: 'lobby' }) }, '繼續玩'), h('button.link.mid', { id: 'reset', onclick: () => act({ k: 'reset' }) }, '分數歸零，重新開始')] : []));
  } };
}

// ---------- 啟動 ----------
const want = (params.get('r') || '').toUpperCase();
if (/^[A-Z]{4}$/.test(want)) {
  const last = store.get('room'), mine = savedRoom(want, token, tv);
  if (mine && mine.v !== VER && mine.phase !== 'lobby') { code = want; swap(mine.v, () => enter(want, false)); } // 玩到一半重新整理，還是用原來那一版
  else if (tv || (look.name && last?.c === want && Date.now() - last.at < 6 * 3600e3)) enter(want, false);
  else profile(want, false);
} else { const msg = mem.get('msg'); mem.set('msg', ''); home(msg || undefined); }
window.__sp = { state: () => S, act, now: () => net?.now(), music, room: () => net?.room }; // 給自動測試用
