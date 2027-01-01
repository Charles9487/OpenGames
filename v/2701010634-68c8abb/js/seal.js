// 第二層加密，給臉部照片這種私人的東西用。
// 平常的訊息只用房號加密，房號才四個字母，有人錄下轉接站的流量就能慢慢試出來。這裡另外用一把每場隨機的鑰匙：
// 房主產生鑰匙，用 ECDH 分別交給每支手機，光看流量算不出來。沒有人用到 seal、open 就什麼都不做。
const S = globalThis.crypto?.subtle, EC = { name: 'ECDH', namedCurve: 'P-256' }, LABEL = new TextEncoder().encode('slime-party/seal');
const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const aes = (raw) => S.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
const lock = async (key, u) => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, key, u)), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return o; };
const unlock = async (key, u) => new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, key, u.subarray(12)));

export class Vault {
  /** ask：跟房主要鑰匙。房主自己不用給 */
  constructor(ask) { this.ask = ask; this.reset(); }
  /** 換了房主（例如他重新整理過），舊的鑰匙就不能用了 */
  reset() { if (this.key || !this.got) this.got = new Promise((r) => { this.ok = r; }); this.key = null; if (this.want) this.ask?.(); }
  pair() { return (this.kp ??= S.generateKey(EC, false, ['deriveBits'])); }
  async pub() { return b64(new Uint8Array(await S.exportKey('raw', (await this.pair()).publicKey))); }
  async shared(p) { const bits = new Uint8Array(await S.deriveBits({ name: 'ECDH', public: await S.importKey('raw', un64(p), EC, false, []) }, (await this.pair()).privateKey, 256)), all = new Uint8Array(bits.length + LABEL.length); all.set(bits); all.set(LABEL, bits.length); return aes(await S.digest('SHA-256', all)); }
  /** 房主：這一場的鑰匙，第一次用到才產生 */
  async mine() { this.raw ??= crypto.getRandomValues(new Uint8Array(32)); this.key ??= await aes(this.raw); this.ok(); return this.key; }
  /** 房主：把鑰匙包給某一支手機 */
  async give(p) { await this.mine(); return { p: await this.pub(), w: b64(await lock(await this.shared(p), this.raw)) }; }
  /** 其他手機：拆開房主給的鑰匙 */
  async take({ p, w }) { const key = await aes(await unlock(await this.shared(p), un64(w))); this.key = key; this.ok(); }
  async ready() { if (!this.ask) return this.mine(); this.want = true; if (this.key) return this.key; this.ask(); await Promise.race([this.got, new Promise((_, no) => setTimeout(() => no(new Error('沒有拿到鑰匙')), 8000))]); return this.key; }
  /** 加密、解密。進出都是 base64 字串 */
  async seal(s) { return b64(await lock(await this.ready(), un64(s))); }
  async open(s) { return b64(await unlock(await this.ready(), un64(s))); }
}
