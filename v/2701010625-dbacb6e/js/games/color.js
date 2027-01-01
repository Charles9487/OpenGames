import { h, slimeSVG, sound, buzz, loop } from '../ui.js';
import { bar, crowd, timerBar, secs, scoreboard } from './common.js';

let stream = null; // 規則頁先要好鏡頭權限，遊戲開始就能直接用
async function openCam() {
  if (stream?.active) return stream;
  stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } } });
  return stream;
}
const closeCam = () => { stream?.getTracks().forEach((t) => t.stop()); stream = null; };

/** 圓圈內的代表色：去掉最亮和最暗的部分再平均，避開反光和陰影 */
export function average(data) {
  const px = []; for (let i = 0; i < data.length; i += 4) px.push([data[i], data[i + 1], data[i + 2], data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11]);
  px.sort((a, b) => a[3] - b[3]);
  const cut = px.slice(Math.floor(px.length * 0.2), Math.ceil(px.length * 0.85)), s = [0, 0, 0];
  for (const p of cut) for (let i = 0; i < 3; i++) s[i] += p[i];
  return '#' + s.map((v) => Math.round(v / cut.length).toString(16).padStart(2, '0')).join('');
}
const pad = document.createElement('canvas'); pad.width = pad.height = 24;
function sample(src, w, hgt, r) {
  const x = pad.getContext('2d', { willReadFrequently: true });
  x.drawImage(src, w / 2 - r, hgt / 2 - r, r * 2, r * 2, 0, 0, 24, 24);
  return average(x.getImageData(0, 0, 24, 24).data);
}

export default function color(root, c0) {
  let c = c0, team = null, key = '', cam = false, now = '#888888', tickAt = 0;
  const label = h('span'), tb = timerBar(), clock = h('span.num', { style: { width: '32px', textAlign: 'right' } });
  const stage = h('div.full', { style: { gap: '10px' } });
  root.append(h('div.hud', label, tb, clock), stage);
  const video = h('video', { muted: true, playsinline: '', autoplay: true }), ring = h('div.ring');
  const want = h('div'), got = h('div', '目前瞄準'), duo = h('div.duo', want, got), note = h('p.mid', { style: { minHeight: '26px', fontWeight: 900 } });
  const file = h('input', { type: 'file', accept: 'image/*', capture: 'environment', id: 'file', style: { display: 'none' }, onchange: async () => {
    const f = file.files[0]; file.value = ''; if (!f) return;
    const img = new Image(); img.src = URL.createObjectURL(f);
    try { await img.decode(); shot(sample(img, img.naturalWidth, img.naturalHeight, Math.min(img.naturalWidth, img.naturalHeight) * 0.1)); } finally { URL.revokeObjectURL(img.src); }
  } });
  const view = h('div.cam', video, ring);
  const snap = h('button.btn.key.grow', { id: 'snap', style: { minHeight: '72px', fontSize: '22px' }, onclick: () => (cam ? shot(now) : file.click()) }, '拍！');
  const lock = h('button.btn.alt', { id: 'lock', style: { width: '40%', minHeight: '72px' }, onclick: () => { c.act({ k: 'lock' }); sound.tap(); } }, '就這個');
  const shot = (hex) => { sound.pop(); buzz(40); view.animate([{ opacity: 0.2 }, { opacity: 1 }], 220); c.act({ k: 'shot', hex }); };

  const start = async () => {
    if (!c.in || c.tv) return;
    try { video.srcObject = await openCam(); await video.play().catch(() => {}); cam = true; } catch { cam = false; }
    snap.textContent = cam ? '拍！' : '開相機拍'; if (!cam) view.replaceChildren(h('div.center', { style: { height: '100%', color: '#fff', padding: '16px' } }, h('p', '這支手機的即時鏡頭打不開，改用相機拍照也可以玩。讓東西填滿畫面正中央。')));
  };
  start();

  const stop = loop(() => {
    const g = c.g; if (!g) return; const n = c.now(), t = g.until - n;
    bar(tb, t / (g.phase === 'find' ? 35000 : 8000)); clock.textContent = secs(Math.min(t, 35000));
    if (g.phase === 'find' && t < 5200 && t > 0 && secs(t) !== tickAt) { tickAt = secs(t); sound.tick(); }
    if (cam && g.phase === 'find' && video.videoWidth) {
      const b = view.getBoundingClientRect(), k = Math.max(b.width / video.videoWidth, b.height / video.videoHeight) || 1;
      now = sample(video, video.videoWidth, video.videoHeight, 34 / k); got.style.background = now;
    }
  });

  return {
    destroy() { stop(); closeCam(); },
    update(x) {
      c = x; const g = c.g, k = g.round + g.phase;
      label.textContent = `第 ${g.round}/${g.total} 題`;
      if (k !== key) {
        key = k;
        if (g.phase === 'find') {
          sound.go(); buzz(80); want.style.background = g.target.hex; want.textContent = g.target.name; want.style.color = got.style.color = '#fff'; want.style.textShadow = got.style.textShadow = '0 1px 5px #000a'; got.style.background = '#444'; got.textContent = cam ? '目前瞄準' : '你拍到的';
          stage.replaceChildren(...(c.in && !c.tv ? [h('h2.mid.pop', `找出「${g.target.name}」！`), duo, view, note, h('div.row', snap, lock), file] : [h('div.center', h('h2', `找出「${g.target.name}」！`), h('span.av.hop', { style: { width: 'min(calc(60*var(--vw)),calc(40*var(--vh)))' }, svg: slimeSVG(0, { color: g.target.hex, face: 'joy' }) }), c.tv ? '' : h('p.spec', '大家正在滿屋子找'))])); if (c.tv) stage.firstChild.append(team = h('div'));
          if (cam) video.play().catch(() => {});
        } else {
          const rows = g.ps.map((p) => [p, g.shots[p]]).sort((a, b) => (b[1]?.pts ?? -1) - (a[1]?.pts ?? -1));
          rows[0]?.[1] && rows[0][0] === c.you ? sound.win() : sound.ok();
          stage.replaceChildren(h('div.scroll.stackv', { style: { paddingTop: 0 } }, h('div', { style: { background: g.target.hex, borderRadius: '22px', padding: '14px', textAlign: 'center', textShadow: '0 1px 5px #000a' } }, h('h2', g.target.name)),
            h('div.shots', rows.map(([id, s], i) => { const p = c.pl(id); return h('div', h('span.av', { svg: slimeSVG(p.c, { hat: p.hat, color: s ? s.hex : '#77747f', face: !s ? 'sleep' : i === 0 ? 'joy' : s.pts < 30 ? 'dead' : 'happy' }) }), h('div', { style: { fontWeight: 900, fontSize: '15px' } }, p.name), h('div.num', { style: { fontWeight: 900 } }, s ? s.pts : '沒拍')); }))));
        }
      }
      if (g.phase === 'find') {
        if (c.tv) team.replaceChildren(crowd(c, g.ps, (p) => (g.locked.includes(p) ? [1, '選好了'] : [0, '還在找', 'happy'])));
        const m = g.mine; lock.disabled = !m || !!m.lock; snap.disabled = !!m?.lock;
        if (m && !cam) { got.style.background = m.last.hex; }
        note.textContent = m?.lock ? `你拿到 ${m.pts} 分，等其他人（${g.locked.length}/${g.ps.length}）` : m ? `這張 ${m.last.pts} 分，最高 ${m.pts} 分，還可以再拍` : cam ? '把圓圈對準東西再拍' : ' ';
      }
    },
  };
}
color.prepareLabel = '開啟鏡頭，準備好了';
color.prepare = async () => { try { await openCam(); return ''; } catch { return '鏡頭沒開成功，等等會改用相機拍照'; } };
color.release = closeCam;
