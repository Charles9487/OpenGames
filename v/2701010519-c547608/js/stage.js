// 舞台：所有畫面都放在 #st 裡。主打遊戲用橫的畫面。
// 手機直拿、或系統鎖住直向時，把整個舞台轉 90 度，玩家把手機轉橫就能玩，不必改系統設定。
// 轉過之後，觸控座標和元素位置都換算回舞台自己的座標，遊戲程式不用知道畫面有沒有轉。
export const layer = document.getElementById('st'), size = { w: 0, h: 0 };
const root = document.documentElement, H = [620, 700, 720, 760], fns = new Set();
let want = 'any', dir = 0, flip = 1, W0 = 0, H0 = 0;
export const onSize = (f) => { fns.add(f); return () => fns.delete(f); };

// 直播畫面（tv、tvland、tvgame）：畫面用固定的邏輯高度排版，再整個放大填滿，電視、筆電、平板看起來都一樣大。最下面留一條給直播字幕（#lv，見 tv.js）
const VH = { tv: 640, tvgame: 500, tvland: 410 }, BAR = 0.085, BARH = 46; let zoom = 1;
/** 舞台放大了幾倍，畫布要跟著提高解析度 */
export const scale = () => zoom;

const rect = Element.prototype.getBoundingClientRect, get = (k) => Object.getOwnPropertyDescriptor(MouseEvent.prototype, k).get, cx = get('clientX'), cy = get('clientY');
Element.prototype.getBoundingClientRect = function () { const b = rect.call(this), z = zoom; return !dir ? (z === 1 ? b : new DOMRect(b.left / z, b.top / z, b.width / z, b.height / z)) : dir > 0 ? new DOMRect(b.top / z, (W0 - b.right) / z, b.height / z, b.width / z) : new DOMRect((H0 - b.bottom) / z, b.left / z, b.height / z, b.width / z); };
Object.defineProperty(MouseEvent.prototype, 'clientX', { configurable: true, get() { return (!dir ? cx.call(this) : dir > 0 ? cy.call(this) : H0 - cy.call(this)) / zoom; } });
Object.defineProperty(MouseEvent.prototype, 'clientY', { configurable: true, get() { return (!dir ? cy.call(this) : dir > 0 ? W0 - cx.call(this) : cx.call(this)) / zoom; } });

function fit() {
  const cast = VH[want], was = zoom; W0 = root.clientWidth; H0 = root.clientHeight; dir = (want === 'land' || cast && matchMedia('(pointer:coarse)').matches) && H0 > W0 ? flip : 0; let w = dir ? H0 : W0, h = dir ? W0 : H0;
  const turn = dir > 0 ? `rotate(90deg) translateY(${-W0}px)` : dir ? `rotate(-90deg) translateX(${-H0}px)` : '', lv = document.getElementById('lv');
  if (cast) { const b = Math.max(30, h * BAR), z = b / BARH; h -= b; if (lv) Object.assign(lv.style, { width: w / z + 'px', height: BARH + 'px', transform: `${turn} translateY(${h}px) scale(${z})` }); }
  zoom = cast ? Math.max(0.2, Math.min(w / (cast * 1.6), h / cast)) : 1; w /= zoom; h /= zoom; const land = w > h && want !== 'tv' && want !== 'tvgame';
  Object.assign(layer.style, dir || cast ? { width: w + 'px', height: h + 'px', transform: `${turn} scale(${zoom})` } : { width: '', height: '', transform: '' });
  root.classList.toggle('rot', !!dir); root.classList.toggle('land', land); for (const q of H) root.classList.toggle('h' + q, !land && !cast && h <= q);
  root.classList.toggle('low', land && h < 330); root.classList.toggle('turn', want === 'port' && land && h < 480);
  root.style.setProperty('--vw', w / 100 + 'px'); root.style.setProperty('--vh', h / 100 + 'px'); if (w !== size.w || h !== size.h || zoom !== was) { size.w = w; size.h = h; for (const f of fns) f(size); }
}
addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250)); fit();
export const rotated = () => !!dir, refit = () => fit();
/** land：橫的；port：直的；any：看手機怎麼拿；tv：直播畫面；tvland：直播橫向的遊戲、教學和結算；tvgame：直播直向的遊戲 */
export function orient(o) { if (o === 'tvland' || o === 'tvgame') { if (o !== want) { want = o; fit(); } return; } if (o !== want) { want = o; if (o !== 'land') { try { screen.orientation?.unlock?.(); } catch { /* 沒鎖過 */ } } fit(); } if (o === 'land') lock(); }

// 直向鎖定又把手機往另一邊轉時，跟著翻過來（Android 不用授權就讀得到重力）
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent); let tilt = 0;
addEventListener('devicemotion', (e) => { if (!dir) return; const g = e.accelerationIncludingGravity, x = (g?.x || 0) * (ios ? -1 : 1), y = g?.y || 0; if (Math.abs(x) < 6 || Math.abs(y) > 5 || Math.sign(x) === flip) { tilt = 0; return; } if (++tilt > 25) { tilt = 0; flip = Math.sign(x); fit(); } });

// Android：全螢幕（藏起網址列）加上鎖定橫向。要由手指點擊觸發，所以掛在「準備好了」這類按鈕上
const android = /Android/.test(navigator.userAgent); let mine = false;
const lock = () => { if (document.fullscreenElement) screen.orientation?.lock?.('landscape').then(fit, () => {}); };
export async function full() { if (!android || !document.fullscreenEnabled || document.fullscreenElement) return want === 'land' ? lock() : null; try { await root.requestFullscreen({ navigationUI: 'hide' }); if (want === 'land') lock(); } catch { /* 瀏覽器不給就算了 */ } }
export const unfull = () => { if (document.fullscreenElement) { mine = true; document.exitFullscreen().catch(() => {}); } };
/** 按返回鍵會先離開全螢幕，這時也當成按了返回 */
export const onBackOut = (f) => document.addEventListener('fullscreenchange', () => { setTimeout(fit, 300); if (document.fullscreenElement) return; const m = mine; mine = false; if (!m && document.visibilityState === 'visible') f(); });
