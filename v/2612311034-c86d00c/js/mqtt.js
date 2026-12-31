// 最小的 MQTT 3.1.1 客戶端：只有 QoS 0 的訂閱與發布，剛好夠用。
const enc = new TextEncoder(), dec = new TextDecoder();
const str = (s) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function packet(type, ...parts) {
  let n = parts.reduce((a, p) => a + p.length, 0); const head = [type];
  do { let b = n % 128; n = Math.floor(n / 128); if (n) b |= 128; head.push(b); } while (n);
  const out = new Uint8Array(head.length + parts.reduce((a, p) => a + p.length, 0)); out.set(head); let o = head.length;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

export class Mqtt {
  constructor(url, topics, onMessage, onStatus) {
    Object.assign(this, { url, topics, onMessage, onStatus, up: false, dead: false, tries: 0, buf: new Uint8Array(0) });
    this.open();
  }
  open() {
    if (this.dead) return;
    let ws; try { ws = new WebSocket(this.url, 'mqtt'); } catch { return; }
    this.ws = ws; ws.binaryType = 'arraybuffer'; this.buf = new Uint8Array(0);
    const slow = setTimeout(() => { if (!this.up || this.ws !== ws) ws.close(); }, 9000);
    ws.onopen = () => {
      const id = 'sp' + Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(36)).join('').slice(0, 18);
      ws.send(packet(0x10, str('MQTT'), [4, 2, 0, 30], str(id)));
    };
    ws.onmessage = (e) => { if (this.ws === ws) this.feed(new Uint8Array(e.data)); };
    ws.onclose = () => {
      clearTimeout(slow); if (this.ws !== ws) return;
      clearInterval(this.beat); this.set(false);
      if (!this.dead) clearTimeout(this.timer), this.timer = setTimeout(() => this.open(), this.tries > 7 ? 45000 : Math.min(8000, 500 * 2 ** this.tries++));
    };
  }
  set(v) { if (this.up !== v) { this.up = v; this.onStatus(v); } }
  feed(d) {
    if (this.buf.length) { const b = new Uint8Array(this.buf.length + d.length); b.set(this.buf); b.set(d, this.buf.length); d = b; }
    let o = 0;
    for (;;) {
      let n = 0, k = 1, i = o + 1, ok = false;
      while (i < d.length && i < o + 5) { n += (d[i] & 127) * k; k *= 128; if (!(d[i++] & 128)) { ok = true; break; } }
      if (!ok || d.length < i + n) break;
      this.handle(d[o] >> 4, d.subarray(i, i + n)); o = i + n;
    }
    this.buf = d.slice(o);
  }
  handle(type, b) {
    this.seen = Date.now();
    if (type === 2) {
      if (b[1] !== 0) return this.ws.close();
      this.ws.send(packet(0x82, [0, 1], ...this.topics.map((t) => [...str(t), 0])));
    } else if (type === 9) {
      this.tries = 0; this.set(true);
      clearInterval(this.beat);
      this.beat = setInterval(() => { if (Date.now() - this.seen > 45000) this.ws.close(); else this.raw(new Uint8Array([0xc0, 0])); }, 15000);
    } else if (type === 3) {
      const n = (b[0] << 8) | b[1]; this.onMessage(dec.decode(b.subarray(2, 2 + n)), b.slice(2 + n));
    }
  }
  raw(x) { if (this.ws?.readyState === 1) this.ws.send(x); }
  publish(topic, bytes) { if (this.up) this.raw(packet(0x30, str(topic), bytes)); }
  nudge() { if (!this.up && !this.dead && this.ws?.readyState !== 0) { clearTimeout(this.timer); this.tries = 0; this.open(); } }
  restart() { if (this.dead) return; const old = this.ws; this.ws = null; clearTimeout(this.timer); clearInterval(this.beat); this.tries = 0; this.set(false); try { old?.close(); } catch { /* 已關 */ } this.open(); }
  close() { this.dead = true; clearTimeout(this.timer); clearInterval(this.beat); this.ws?.close(); }
}
