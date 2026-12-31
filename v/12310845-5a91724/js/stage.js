// 舞台：所有畫面都放在 #st 裡。主打遊戲用橫的畫面。
// 手機直拿、或系統鎖住直向時，把整個舞台轉 90 度，玩家把手機轉橫就能玩，不必改系統設定。
// 轉過之後，觸控座標和元素位置都換算回舞台自己的座標，遊戲程式不用知道畫面有沒有轉。
export const layer = document.getElementById('st'), size = { w: 0, h: 0 };
const root = document.documentElement, H = [620, 700, 720, 760], fns = new Set();
let want = 'any', dir = 0, flip = 1, W0 = 0, H0 = 0;
export const onSize = (f) => { fns.add(f); return () => fns.delete(f); };

const rect = Element.prototype.getBoundingClientRect, get = (k) => Object.getOwnPropertyDescriptor(MouseEvent.prototype, k).get, cx = get('clientX'), cy = get('clientY');
Element.prototype.getBoundingClientRect = function () { const b = rect.call(this); return !dir ? b : dir > 0 ? new DOMRect(b.top, W0 - b.right, b.height, b.width) : new DOMRect(H0 - b.bottom, b.left, b.height, b.width); };
Object.defineProperty(MouseEvent.prototype, 'clientX', { configurable: true, get() { return !dir ? cx.call(this) : dir > 0 ? cy.call(this) : H0 - cy.call(this); } });
Object.defineProperty(MouseEvent.prototype, 'clientY', { configurable: true, get() { return !dir ? cy.call(this) : dir > 0 ? W0 - cx.call(this) : cx.call(this); } });

function fit() {
  W0 = root.clientWidth; H0 = root.clientHeight; dir = want === 'land' && H0 > W0 ? flip : 0; const w = dir ? H0 : W0, h = dir ? W0 : H0, land = w > h && want !== 'tv';
  Object.assign(layer.style, dir ? { width: w + 'px', height: h + 'px', transform: dir > 0 ? 'rotate(90deg) translateY(-100%)' : 'rotate(-90deg) translateX(-100%)' } : { width: '', height: '', transform: '' });
  root.classList.toggle('rot', !!dir); root.classList.toggle('land', land); for (const q of H) root.classList.toggle('h' + q, !land && h <= q);
  root.classList.toggle('low', land && h < 330); root.classList.toggle('turn', want === 'port' && land && h < 480);
  root.style.setProperty('--vw', w / 100 + 'px'); root.style.setProperty('--vh', h / 100 + 'px'); if (w !== size.w || h !== size.h) { size.w = w; size.h = h; for (const f of fns) f(size); }
}
addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250)); fit();
export const rotated = () => !!dir;
/** land：橫的；port：直的；any：看手機怎麼拿；tv：大螢幕 */
export function orient(o) { if (o !== want) { want = o; if (o !== 'land') { try { screen.orientation?.unlock?.(); } catch { /* 沒鎖過 */ } } fit(); } if (o === 'land') lock(); }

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
