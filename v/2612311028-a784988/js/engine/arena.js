// 環島尋寶兩款即時小遊戲的場地，畫面和電腦玩家共用
/** 搶鏡：f 是四次拍照的框 [中心x, 中心y, 半寬, 半高] */
export const SHOT = { w: 15, h: 9.4, f: [[7.5, 5, 3.6, 2.5], [3.8, 3.7, 2.7, 2], [11, 6, 2.6, 1.9], [7.5, 5, 1.9, 1.5]], at: (i, n) => { const a = (i / n) * 6.283; return { x: 7.5 + Math.cos(a) * 6, y: 4.9 + Math.sin(a) * 3.6 }; }, keep(q) { q.x = Math.max(0.6, Math.min(14.4, q.x)); q.y = Math.max(0.9, Math.min(8.8, q.y)); } };
/** 滾球擂台：橢圓形，k 是寬高比。r(t) 是當下的半高，out 回傳離中心多遠（跟 r 比） */
export const RING = { w: 16.4, h: 9.6, x: 8.2, y: 4.55, k: 1.7, r: (t) => 4.25 - Math.max(0, Math.min(1, (t - 6000) / 30000)) * 2, out: (q) => Math.hypot((q.x - 8.2) / 1.7, q.y - 4.55), at: (i, n) => { const a = (i / n) * 6.283; return { x: 8.2 + Math.cos(a) * 4.6, y: 4.55 + Math.sin(a) * 2.7 }; } };
