import { NET, ROOM_SERVER } from './config.js';
import { host, guest, savedRoom } from './relay.js';

const base = () => {
  const o = new URLSearchParams(location.search).get('server') || ROOM_SERVER || location.origin;
  return o.replace(/^http/, 'ws').replace(/\/$/, '');
};

const mode = () => { const m = new URLSearchParams(location.search).get('net'); return m === 'server' || m === 'relay' ? m : NET; };

/** 連進房間，自動重連。on: {state, event, error, status} */
export function connect(code, hello, on) {
  if (mode() === 'server') return server(code, hello, on);
  return hello.create || savedRoom(code, hello.token, hello.tv) ? host(code, hello, on) : guest(code, hello, on);
}

function server(code, hello, on) {
  let ws, dead = false, tries = 0, offset = 0, best = Infinity, pingAt = 0, lastMsg = 0, timer, opened = false, resetAt = 0;
  const raw = (m) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
  const ping = () => { pingAt = Date.now(); raw({ t: 'ping', c: pingAt }); };

  function open() {
    if (dead) return;
    const me = (ws = new WebSocket(`${base()}/room/${code}`));
    const giveUp = setTimeout(() => { if (me.readyState !== 1) me.close(); }, 7000);
    me.onopen = () => {
      clearTimeout(giveUp); tries = 0; lastMsg = Date.now(); best = Infinity;
      raw({ t: 'join', ...hello, create: hello.create && !opened });
      for (let i = 0; i < 4; i++) setTimeout(ping, i * 250);
    };
    me.onmessage = (e) => {
      if (me !== ws) return;
      lastMsg = Date.now();
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'pong') {
        const now = Date.now(), rtt = now - m.c;
        if (now > resetAt) { best = Infinity; resetAt = now + 120000; }
        if (rtt <= best) { best = rtt; offset = m.now + rtt / 2 - now; }
      } else if (m.t === 's') { opened = true; on.status(true); on.state(m); }
      else if (m.t === 'f') on.fast?.(m.f);
      else if (m.t === 'e') on.event(m);
      else if (m.t === 'err') { if (m.code !== 'full' || !opened) dead = true; on.error(m.code); me.close(); }
    };
    me.onclose = () => {
      clearTimeout(giveUp);
      if (dead || me !== ws) return;
      on.status(false);
      clearTimeout(timer); timer = setTimeout(open, Math.min(3000, 250 * 2 ** tries++));
    };
  }

  const beat = setInterval(() => {
    if (dead) return;
    if (ws?.readyState === 1 && Date.now() - lastMsg > 15000) { const old = ws; ws = null; old.close(); on.status(false); open(); return; }
    ping();
  }, 5000);
  // 手機切回來時馬上確認連線，不等逾時
  const back = () => {
    if (document.visibilityState !== 'visible' || dead) return;
    const seen = Date.now(); ping();
    setTimeout(() => { if (!dead && lastMsg < seen) { const old = ws; ws = null; old?.close(); clearTimeout(timer); tries = 0; open(); } }, 1500);
  };
  document.addEventListener('visibilitychange', back);
  window.addEventListener('online', back);
  open();
  return {
    act: (a) => raw({ t: 'act', a }), fast: (d) => raw({ t: 'f', d }),
    now: () => Date.now() + offset,
    rename: (x) => Object.assign(hello, x),
    leave() { this.close(); },
    close() { dead = true; clearInterval(beat); clearTimeout(timer); document.removeEventListener('visibilitychange', back); window.removeEventListener('online', back); ws?.close(); },
  };
}
