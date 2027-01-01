// 在另一個執行緒算聲音，主畫面才不會卡。synth.js 會送名稱過來，這裡算好一個送回一個。
import { make } from './synth.js';
let todo = [], busy = false;
const next = () => { const k = todo.shift(); if (k == null) { busy = false; return; } const o = make(k); postMessage({ k, ...o }, o.x.map((x) => x.buffer)); setTimeout(next, 0); };
onmessage = (e) => { todo = (e.data.fresh ? [] : todo).concat(e.data.l); if (!busy) { busy = true; next(); } };
