import { h, slime, slimeSVG, COLORS, HATS, sound, buzz, toast, confetti, loop } from './ui.js';
import { connect } from './net.js';
import { META, CHEERS } from './meta.js';
import qrcode from './vendor/qrcode.js';
import micro from './games/micro.js';
import pop from './games/pop.js';
import kitchen from './games/kitchen.js';
import draw from './games/draw.js';
import color from './games/color.js';
import red from './games/red.js';
import night from './games/night.js';
import blast from './games/blast.js';
import kart from './games/kart.js';
import trip from './games/trip.js';
import slap from './games/slap.js';

const VIEWS = { night, trip, kart, blast, slap, micro, pop, kitchen, draw, color, red };
const ORDER = Object.keys(META);
const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
const store = {
  get: (k) => { try { return JSON.parse(localStorage.getItem('sp-' + k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem('sp-' + k, JSON.stringify(v)); } catch { /* 無痕模式 */ } },
};
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ'; // 拿掉容易看錯的 I L O
const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => LETTERS[n % LETTERS.length]).join('');
const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('');

let token = store.get('token'); if (!token) { token = newToken(); store.set('token', token); }
const look = { name: '', c: Math.floor(Math.random() * 11), hat: 0, ...(store.get('look') || {}) };
const tv = params.get('tv') === '1';
if (tv) { document.body.classList.add('tv'); token = 'tv' + newToken(); }

let net = null, S = null, screen = null, key = '', code = '', wake = null;

const ICON = {
  on: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9zM17 9q2 3 0 6M19.500 6.500q4 5.500 0 11"/></svg>',
  off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9zM17 9.500l5 5m0-5l-5 5"/></svg>',
  me: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1-5L16 4l4 4L9 19zM13.500 6.500l4 4"/></svg>',
};
const muteBtn = () => { const b = h('button.ico', { 'aria-label': '聲音開關', svg: ICON[sound.muted ? 'off' : 'on'], onclick: () => { b.innerHTML = ICON[sound.toggle() ? 'off' : 'on']; } }); return b; };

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
  const old = net; net = null; old?.close(); S = null; key = ''; screen?.destroy?.(); screen = null; code = '';
  scene('home');
  const u = new URL(location.href); if (u.searchParams.has('r') || u.searchParams.has('tv')) { u.searchParams.delete('r'); u.searchParams.delete('tv'); u.searchParams.delete('openExternalBrowser'); history.replaceState(null, '', u); }
  const inp = h('input.codein', { id: 'code', maxlength: 4, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: '輸入四碼房號', 'aria-label': '房號', oninput: () => { inp.value = inp.value.toUpperCase().replace(/[^A-Z]/g, ''); if (inp.value.length === 4) { inp.blur(); profile(inp.value, false); } } });
  const crowd = [[0, 0, '-6%', '52%', '58%'], [7, 5, '44%', '34%', '40%'], [5, 3, '66%', '58%', '46%'], [2, 6, '26%', '66%', '40%'], [3, 2, '4%', '20%', '30%']];
  show(h('div.home',
    h('h1', '史萊姆派對'),
    h('p', { style: { fontSize: '19px', marginTop: '8px' } }, '手機掃碼就能一起玩，大戰局和快玩都有。'),
    h('div.hero', crowd.map(([c, hat, left, top, width], i) => h('span.av.hop', { style: { left, top, width }, svg: slimeSVG(c, { hat, face: ['joy', 'happy', 'sly', 'happy', 'joy'][i] }) }))),
    h('div.stackv', { style: { position: 'relative' } },
      msg && h('p.panel.mid', { role: 'alert' }, h('b', msg)),
      h('button.btn', { id: 'create', onclick: () => profile(newCode(), true) }, '開新房間'),
      inp,
      h('button.link', { onclick: () => { const c = inp.value; if (c.length === 4) location.search = `?r=${c}&tv=1`; else { toast('先輸入房號，再按這裡'); inp.focus(); } } }, '把這台當大螢幕'))));
}

// ---------- 暱稱與造型 ----------
function editor(onDone, label) {
  const av = h('div.mid', { style: { height: '24vh', maxHeight: '190px' } });
  const paint = () => { av.replaceChildren(h('span.av.hop', { style: { width: 'min(38vw,150px)', marginTop: '10px' }, svg: slimeSVG(look.c, { hat: look.hat, face: 'joy' }) })); sw.forEach((b, i) => b.classList.toggle('on', i === look.c)); ht.forEach((b, i) => { b.classList.toggle('on', i === look.hat); b.replaceChildren(h('span.av', { svg: slimeSVG(look.c, { hat: i }) })); }); };
  const sw = COLORS.map((c, i) => h('button', { style: { backgroundColor: c }, 'aria-label': '顏色 ' + (i + 1), onclick: () => { look.c = i; sound.tap(); paint(); } }));
  const ht = Array.from({ length: HATS }, (_, i) => h('button', { 'aria-label': '造型 ' + (i + 1), onclick: () => { look.hat = i; sound.tap(); paint(); } }));
  const name = h('input.namein', { id: 'name', maxlength: 8, placeholder: '你的暱稱', value: look.name, autocomplete: 'off', enterkeyhint: 'done', 'aria-label': '暱稱', onkeydown: (e) => { if (e.key === 'Enter' && !e.isComposing) done(); } });
  const done = () => { const v = name.value.trim(); if (!v) { name.classList.remove('shake'); void name.offsetWidth; name.classList.add('shake'); name.focus(); return; } look.name = v; store.set('look', look); name.blur(); onDone(); };
  paint();
  return [av, name, h('div.swatches', sw), h('div.hats', ht), h('button.btn', { id: 'enter', onclick: done }, label)];
}

function profile(c, create) {
  scene('home');
  show(h('div.full', { style: { justifyContent: 'center', gap: '14px' } },
    h('p.mid', create ? '先幫自己選一隻史萊姆' : ['加入房間 ', h('b', c)]),
    ...editor(() => enter(c, create), create ? '開房間' : '進房間'),
    h('button.link.mid', { onclick: () => home() }, '回首頁')));
}

// ---------- 連線 ----------
const ERR = { closed: '房主離開，房間關閉了', noroom: '找不到這個房間，再看一次房號', full: '房間滿了，最多 20 人', kicked: '房主把你請出房間了', moved: '你在另一個分頁加入了這個房間', bad: '連線資料有問題，請重新整理' };

function enter(c, create) {
  code = c; net?.close(); key = '';
  show(h('p.boot', '連線中…'));
  net = connect(c, { token, create, tv, ...look }, {
    state(m) { const first = !S; S = m; if (first) { const u = new URL(location.href); u.searchParams.set('r', c); history.replaceState(null, '', u); store.set('room', { c, at: Date.now() }); keepAwake(); history.pushState({ room: c }, ''); } render(); },
    event(m) { if (m.k === 'cheer') cheer(m); else if (m.k === 'poke') poke(m.pid); else screen?.event?.(m, ctx()); },
    fast(f) { screen?.fast?.(f); },
    status(ok, why) { document.querySelector('.net')?.remove(); if (!ok) document.body.append(h('div.net', { role: 'status' }, why === 'host' ? '房主的手機離開遊戲了，等他回來…' : '連線中斷，正在重連…')); },
    links(x) { links = x; const el = document.getElementById('links'); if (el) el.textContent = linkText(); },
    error(e) { document.querySelector('.net')?.remove(); if (e === 'taken') return enter(newCode(), true); store.set('room', null); home(ERR[e] || '連線失敗，請再試一次'); },
  });
}

let links = null;
const linkText = () => (links ? `連線站接通 ${links.n}/${links.all}${links.d ? `，手機直連 ${links.d}` : ''}` : '');
// 手機的返回手勢很容易誤觸，在房間裡先擋下來
addEventListener('popstate', () => { if (!net) return; history.pushState({ room: code }, ''); if (S) toast(S.phase === 'lobby' ? '要離開請按最下面的「離開房間」' : '還在遊戲中，回大廳才能離開'); });
const quitRoom = () => sheet(net?.hosting ? '房間在你的手機上，離開後大家都會斷線。' : '要離開房間嗎？', ['離開房間', '.key', () => { const n = net; net = null; store.set('room', null); n?.leave(); home(); }]);

function poke(pid) {
  const el = document.querySelector(`.crowd [data-p="${pid}"] .av`), p = ctx().pl(pid); if (!el) return;
  sound.pop(); el.innerHTML = slimeSVG(p.c, { hat: p.hat, face: ['panic', 'joy', 'dead', 'worry'][Math.floor(Math.random() * 4)] });
  el.animate([{ transform: 'scale(1.25,.6)' }, { transform: 'translateY(-34px) scale(.85,1.2) rotate(8deg)' }, { transform: 'scale(1.15,.85)' }, { transform: 'none' }], { duration: 480, easing: 'ease-out' });
  clearTimeout(el.back); el.back = setTimeout(() => { el.innerHTML = slimeSVG(p.c, { hat: p.hat }); }, 700);
}
const act = (a) => net?.act(a);
function ctx() {
  const me = S.players.find((p) => p.id === S.you) || null;
  return {
    s: S, g: S.g, me, you: S.you, tv, act, fast: (d) => net?.fast(d), now: net.now, isHost: S.host === S.you,
    in: !!S.g?.ps?.includes(S.you),
    pl: (id) => S.players.find((p) => p.id === id) || { id, name: '離開的玩家', c: 9, hat: 0, on: false, tot: 0 },
  };
}

function render() {
  const k = S.phase === 'play' ? S.gid : S.phase === 'intro' ? 'intro-' + S.gid : S.phase === 'result' ? 'result' + S.played : S.phase;
  const c = ctx();
  if (k !== key) {
    key = k; screen?.destroy?.(); screen = null;
    scene(S.phase === 'play' || S.phase === 'intro' ? S.gid : S.phase === 'result' ? S.last.gid : S.phase);
    app.replaceChildren(); document.querySelectorAll('.confetti').forEach((e) => e.remove());
    if (S.phase !== 'play' && S.phase !== 'intro') color.release();
    const V = S.phase === 'play' ? VIEWS[S.gid] : { lobby, result, podium }[S.phase] || intro;
    screen = V(app, c);
  }
  screen.update?.(c);
  // 房主隨時可以中止這一款
  const hud = S.phase === 'play' && app.querySelector('.hud');
  if (hud) { const q = hud.querySelector('.quit'); if (c.isHost && !q) hud.append(h('button.quit', { id: 'quit', 'aria-label': '結束這款遊戲', onclick: askQuit }, '✕')); else if (!c.isHost) q?.remove(); }
}

function sheet(title, ...btns) {
  const close = () => d.remove();
  const d = h('div', { style: { position: 'fixed', inset: 0, zIndex: 30, background: 'rgba(28,18,48,.6)', display: 'grid', placeItems: 'end center', padding: '16px' }, onclick: (e) => { if (e.target === d) close(); } },
    h('div.panel.stackv', { style: { width: '100%', maxWidth: '520px' } }, h('h3.mid', title), btns.filter(Boolean).map(([t, cls, f]) => h('button.btn' + cls, { onclick: () => { close(); f?.(); } }, t)), h('button.link', { onclick: close }, '取消')));
  document.body.append(d);
}
const askQuit = () => sheet('要結束這款遊戲嗎？這場不計分。', ['結束，回大廳', '.key', () => act({ k: 'lobby' })]);

function cheer(m) {
  const p = ctx().pl(m.pid);
  const el = h('div', { style: { position: 'fixed', zIndex: 45, left: 8 + Math.random() * 64 + '%', bottom: '18%', fontWeight: 900, fontSize: '24px', background: '#fff', color: '#2c2145', borderRadius: '18px', padding: '4px 14px', pointerEvents: 'none' } }, CHEERS[m.e]);
  el.style.border = `4px solid ${COLORS[p.c]}`;
  document.body.append(el);
  el.animate([{ transform: 'translateY(0) scale(.6)', opacity: 0 }, { transform: 'translateY(-40px) scale(1)', opacity: 1, offset: 0.2 }, { transform: 'translateY(-190px)', opacity: 0 }], { duration: 1700, easing: 'ease-out' }).onfinish = () => el.remove();
}

// ---------- 大廳 ----------
function lobby(root) {
  let picking = null, showQR = null, sig = '', poked = 0;
  const top = h('div.bar'), body = h('div.scroll'), foot = h('div.stackv', { style: { paddingTop: '8px' } });
  root.append(top, body, foot);
  const share = async () => {
    const url = joinURL();
    try { if (navigator.share) return await navigator.share({ title: '史萊姆派對', text: `來玩史萊姆派對！房號 ${code}`, url }); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); toast('連結複製好了'); } catch { prompt('複製這個連結', url); }
  };
  const qr = () => { const q = qrcode(0, 'M'); q.addData(joinURL()); q.make(); return h('div.qr', { svg: q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }) }); };
  const edit = () => { const old = { ...look }; const d = h('div', { style: { position: 'fixed', inset: 0, zIndex: 30, background: 'var(--bg)', padding: '20px 20px calc(20px + env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '14px', maxWidth: '560px', margin: '0 auto' } }, ...editor(() => { act({ k: 'look', ...look }); net.rename(look); d.remove(); }, '換好了'), h('button.link.mid', { onclick: () => { Object.assign(look, old); d.remove(); } }, '取消')); document.body.append(d); };

  return {
    destroy() { },
    update(c) {
      const { s } = c, n = s.players.filter((p) => p.on).length;
      if (showQR === null) showQR = c.isHost || tv;
      const now = JSON.stringify([s.players, s.host, picking, showQR, s.played]);
      if (now === sig) return; sig = now;
      const keep = body.scrollTop;
      top.replaceChildren(h('div.grow', h('div.small.dim', '房號'), h('div.code', { id: 'roomcode' }, s.code)), tv ? '' : h('button.ico', { 'aria-label': '改造型', svg: ICON.me, onclick: edit }), muteBtn(), h('button.btn.sm.alt', { onclick: share }, '邀請'));
      const ranked = [...s.players].sort((a, b) => b.tot - a.tot || (a.id < b.id ? -1 : 1));
      const kids = [];
      if (showQR) kids.push(h('div', { style: { marginBottom: '14px' } }, qr(), h('p.mid.small', { style: { marginTop: '8px' } }, '用手機相機掃這個，或輸入房號加入')));
      const people = h('div'); kids.push(people);
      people.append(h('div.row', { style: { margin: '6px 0 4px' } }, h('h3.grow', `已經來了 ${n} 隻史萊姆`), !tv && h('button.link.small', { id: 'qr', onclick: () => { showQR = !showQR; screen.update(ctx()); } }, showQR ? '收起 QR code' : '顯示 QR code')));
      people.append(h('div.crowd', ranked.map((p) => h('div', { 'data-p': p.id, class: p.on ? '' : 'off', onclick: () => { const t = Date.now(); if (p.on && t - poked > 160) { poked = t; act({ k: 'poke', pid: p.id }); } } }, h('span.av' + (p.on ? '.hop' : ''), { svg: slimeSVG(p.c, { hat: p.hat, face: p.on ? 'happy' : 'sleep' }) }), h('span.who', p.name), s.played ? h('span.pts.num', p.tot + ' 分') : null, p.id === s.host && h('span.crown', '房主')))), n > 1 && !tv ? h('p.small.mid.dim', { style: { marginTop: '6px' } }, '等人的時候，戳戳看史萊姆') : '');
      if (c.isHost) {
        kids.push(h('div.row', { style: { margin: '18px 0 8px' } }, h('h2.grow', picking ? '照順序點遊戲' : '選一款開始'), h('button.link', { id: 'party', onclick: () => { picking = picking ? null : []; screen.update(ctx()); } }, picking ? '取消' : '連玩多款')));
        for (const big of [1, 0]) kids.push(h('h3', { style: { margin: big ? '0 0 8px' : '20px 0 8px' } }, big ? '主打，一場五分鐘以上' : '快玩，熱身或中場'), h('div.games', ORDER.filter((id) => !!META[id].big === !!big).map((id) => {
          const m = META[id], at = picking?.indexOf(id) ?? -1, few = n < m.min;
          return h('button.card', { id: 'game-' + id, style: { background: m.bg, color: m.fg, opacity: few ? 0.5 : 1 }, onclick: () => {
            if (few) return toast(`${m.name}至少要 ${m.min} 個人`);
            sound.tap();
            if (picking) { if (at >= 0) picking.splice(at, 1); else picking.push(id); screen.update(ctx()); } else act({ k: 'open', gid: id });
          } }, h('h3', m.name), h('span.small', { style: { marginTop: '4px', maxWidth: '100%' } }, m.type), h('span.tag', m.mins), slime({ c: m.c, hat: m.hat }, { face: m.face }), at >= 0 && h('span.pick', at + 1));
        })));
      }
      kids.push(h('p.small.mid.dim', { id: 'links', style: { marginTop: '18px' } }, linkText()));
      if (c.isHost && !s.played) kids.push(h('p.small.mid.dim', '房間在你的手機上，玩的時候請讓這個畫面一直開著'));
      if (!tv) kids.push(h('div.row', { style: { justifyContent: 'center', gap: '26px' } }, c.isHost && s.players.length > 1 && h('button.link.small', { id: 'manage', onclick: () => sheet('管理玩家', ...S.players.filter((p) => p.id !== S.you).map((p) => [p.name + (p.on ? '' : '（離線）'), '.alt', () => manage(p)])) }, '管理玩家'), h('button.link.small', { id: 'leave', onclick: quitRoom }, '離開房間')));
      body.replaceChildren(...kids); body.scrollTop = keep;
      foot.replaceChildren(...(c.isHost
        ? picking ? [h('button.btn', { disabled: !picking.length, id: 'partygo', onclick: () => act({ k: 'open', list: picking }) }, picking.length ? `開始連玩 ${picking.length} 款` : '點上面的遊戲加進來')] : s.played ? [h('button.btn.alt', { onclick: () => act({ k: 'podium' }) }, '頒獎')] : []
        : [h('p.mid.panel', h('b', `等 ${c.pl(s.host).name} 選遊戲`))]));
    },
  };
}

const manage = (p) => sheet(p.name, p.on && ['把房主交給他', '', () => act({ k: 'host', pid: p.id })], ['請出房間', '.key', () => act({ k: 'kick', pid: p.id })]);

// ---------- 規則頁 ----------
function intro(root, c) {
  const m = META[c.s.gid], V = VIEWS[c.s.gid];
  let ready = false, note = '';
  const status = h('p.mid.small'), who = h('div.readys');
  const btn = h('button.btn.alt', { id: 'ready', onclick: async () => {
    if (ready) return;
    btn.disabled = true;
    note = (await V.prepare?.()) || '';
    ready = true; act({ k: 'ready', on: true }); sound.ok(); screen?.update?.(ctx());
  } }, V.prepareLabel || '準備好了');
  const force = h('button.link.mid', { id: 'force', onclick: () => act({ k: 'go' }) }, '不等了，直接開始');
  const back = h('button.link.mid', { onclick: () => act({ k: 'lobby' }) }, '回大廳');
  const art = h('div.scene', h('span.av.hop', { svg: slimeSVG(m.c, { face: m.face, hat: m.hat }) })), opts = h('div.optrow');
  const paintOpts = (c) => { const j = JSON.stringify([c.s.opt, c.isHost]); if (!m.opts || opts.j === j) return; opts.j = j; opts.replaceChildren(...Object.entries(m.opts).map(([o, x]) => { const cur = c.s.opt?.[o] ?? x.d; return h('div.opt', h('b', x.n), h('div.seg', x.v.map(([v, t]) => h('button' + (v === cur ? '.on' : ''), { 'data-opt': o + v, disabled: !c.isHost, onclick: () => { sound.tap(); act({ k: 'opt', o, v }); } }, t)))); })); };
  root.append(h('div.intro', h('div.row', h('div.grow', h('p.small.dim', `${m.type}，約 ${m.mins}`), h('h1', { style: { fontSize: 'clamp(32px,10vw,46px)' } }, m.name)), muteBtn()), art, h('ul.how', m.how.map((t) => h('li', t))), opts, who, status, tv ? null : btn, h('div.row', { style: { justifyContent: 'center', gap: '26px' } }, force, back)));
  return { update(c) {
    paintOpts(c);
    const on = c.s.players.filter((p) => p.on), k = on.filter((p) => p.ready).length;
    who.replaceChildren(...on.map((p) => h('span.av' + (p.ready ? '' : '.no'), { svg: slimeSVG(p.c, { hat: p.hat, face: p.ready ? 'joy' : 'sleep' }) })));
    status.textContent = note || (on.length < m.min ? `還差 ${m.min - on.length} 個人才能開始` : `${k} / ${on.length} 人準備好了，全員到齊就開始`);
    btn.disabled = ready; btn.textContent = ready ? '等其他人…' : V.prepareLabel || '準備好了';
    force.style.display = c.isHost && on.length >= m.min ? '' : 'none'; back.style.display = c.isHost ? '' : 'none';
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
    title = x.alive ? ['', '勉強出菜了', '廚房順利收工', '完美出菜！'][x.stars] : '鍋子翻了！';
    notes.push(`一起完成 ${x.ok} 道指令，漏掉 ${x.miss} 道`);
    if (x.shout) notes.push(`喊得最有效：${c.pl(x.shout.id).name}（${x.shout.n} 道）`);
    if (x.hands) notes.push(`手腳最快：${c.pl(x.hands.id).name}（${x.hands.n} 道）`);
  }
  if (last.gid === 'draw' && x) { title = { escape: '內鬼逃掉了！', guessed: '內鬼猜中題目翻盤！', caught: '抓到內鬼！' }[x.outcome]; notes.push(`題目是「${x.word}」，內鬼是 ${c.pl(x.fake).name}`); }
  const nm = (t) => t.replace(/\{(p\d+)\}/g, (_, id) => c.pl(id).name); if (x?.title) title = nm(x.title); for (const t of x?.notes || []) notes.push(nm(t));
  const good = last.coop ? x?.alive ?? x?.good : mine?.rank === 1;
  if (good) { confetti(); sound.win(); } else sound.go();
  const foot = h('div.stackv', { style: { paddingTop: '8px' } });
  root.append(h('div.bar', h('h3.grow', m.name), muteBtn()), h('h2', title), notes.length ? h('div', { style: { marginTop: '8px' } }, notes.map((t) => h('p', t))) : '',
    h('div.scroll', h('div.ranks', last.rows.map((r) => { const p = c.pl(r.id); return h('div.rank' + (r.id === c.you ? '.me' : ''), !last.coop && h('span.n.num', r.rank), slime(p, { face: r.rank === 1 || (last.coop && (x?.alive ?? x?.good)) ? 'joy' : r.rank === last.rows.length ? 'dead' : 'happy' }), h('span.nm', p.name), !last.coop && h('span.num', last.unit === '元' ? '$' + r.score : r.score), h('span.up.num', `+${r.pts}`)); })),
      h('p.small.mid.dim', { style: { marginTop: '10px' } }, '+ 後面是派對積分，會一路累積到頒獎')), foot);
  return { update(c) {
    const nx = c.s.queue[0];
    foot.replaceChildren(...(c.isHost
      ? [h('button.btn', { id: 'next', onclick: () => act({ k: nx ? 'next' : 'lobby' }) }, nx ? `下一款：${META[nx].name}` : '選下一款'), h('div.row', h('button.btn.alt.grow', { id: 'again', onclick: () => act({ k: 'again' }) }, '再玩一次'), h('button.btn.alt.grow', { onclick: () => act({ k: nx ? 'lobby' : 'podium' }) }, nx ? '回大廳' : '頒獎'))]
      : [h('p.mid.panel', h('b', nx ? `下一款：${META[nx].name}` : `等 ${c.pl(c.s.host).name} 決定下一步`))]));
  } };
}

// ---------- 頒獎 ----------
function podium(root, c) {
  const r = [...c.s.players].filter((p) => p.tot > 0).sort((a, b) => b.tot - a.tot);
  confetti(110); sound.win();
  const col = (p, i) => h('div.col', p ? [slime(p, { face: ['joy', 'happy', 'worry'][i] }), h('b', { style: { maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' } }, p.name), h('span.title', c.s.awards?.[p.id]), h('div.box', { style: { height: [150, 104, 72][i] + 'px' } }, h('div', ['冠軍', '第二', '第三'][r.findIndex((q) => q.tot === p.tot)]), h('div.small.num', p.tot + ' 分'))] : null);
  const foot = h('div.stackv', { style: { paddingTop: '8px' } });
  root.append(h('div.bar', h('h3.grow', `玩了 ${c.s.played} 場`), muteBtn()), h('h1', !r[0] ? '還沒有人得分' : r[1]?.tot === r[0].tot ? `${r.filter((p) => p.tot === r[0].tot).length} 個人並列第一！` : `${r[0].name} 是派對之王！`),
    h('div.stage', col(r[1], 1), col(r[0], 0), col(r[2], 2)), h('div.scroll', h('div.ranks', r.slice(3).map((p, i) => h('div.rank' + (p.id === c.you ? '.me' : ''), h('span.n.num', i + 4), slime(p), h('span.nm', p.name), h('span.title', c.s.awards?.[p.id]), h('span.num', p.tot))))), foot);
  return { update(c) {
    foot.replaceChildren(...(c.isHost ? [h('button.btn', { onclick: () => act({ k: 'lobby' }) }, '繼續玩'), h('button.link.mid', { id: 'reset', onclick: () => act({ k: 'reset' }) }, '分數歸零，重新開始')] : []));
  } };
}

// ---------- 啟動 ----------
const want = (params.get('r') || '').toUpperCase();
if (/^[A-Z]{4}$/.test(want)) {
  const last = store.get('room');
  if (tv || (look.name && last?.c === want && Date.now() - last.at < 6 * 3600e3)) enter(want, false);
  else profile(want, false);
} else home();
window.__sp = { state: () => S, act }; // 給自動測試用
