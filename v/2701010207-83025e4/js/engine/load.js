// 一款遊戲一個檔案，分開載入：哪一款讀不到或寫壞了，只有那一款不能玩，大廳和別款照常。

/** 把錯誤丟到主控台，不打斷現在的流程。同一句只報一次 */
const told = new Set();
export function report(e) { const k = String(e?.stack || e).slice(0, 300); if (told.has(k)) return; told.add(k); setTimeout(() => { throw e; }); }

/**
 * load(out, { 代號: () => import(…) })：全部讀完，或等了 12 秒就先開始，晚到的自己補進 out。
 * 沒有用最外層的 await，因為舊版 iPhone 遇到會出錯，所以用的人要先等這個回傳值。
 */
export function load(out, files) {
  let t; const all = Object.entries(files).map(([k, f]) => { out[k] = null; return Promise.resolve().then(f).then((m) => { out[k] = m[k] || m.default; }).catch(report); });
  return Promise.race([Promise.all(all), new Promise((r) => { t = setTimeout(r, 12000); })]).then(() => { clearTimeout(t); return out; });
}
