import { music } from '../music.js';
import { h, slimeSVG, sound, buzz, loop, confetti, COLORS } from '../ui.js';
import { secs, scoreboard } from './common.js';
import { Ghosts, img, slimeImg, draw, canvas, stick } from '../live.js';
import { SIZE, N, LAPS, KARTS, ITEM, TRACKS, track, point, grid, boxes } from '../engine/games/kart.js';
import { TOP, step, spawn, prog, level, safe, hurt, mobs, wrap } from '../kart-sim.js';

const KC = { even: '#ffd23f', fast: '#ff4f5e', zip: '#3fb6ff', slide: '#a66bff' };
const svg = (s) => `<svg viewBox="0 0 100 100">${s}</svg>`;
const I = {
  jet: '<rect x="30" y="26" width="40" height="62" rx="10" fill="#ff4f5e"/><rect x="30" y="44" width="40" height="22" fill="#fff"/><rect x="38" y="14" width="24" height="14" rx="4" fill="#cfd6e6"/><path d="M50 12C44 4 30 6 26 0M50 12c4-8 18-6 24-12" stroke="#8fe3ff" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M55 46L42 58h9l-5 9 14-12h-9z" fill="#ffb300"/>',
  goo: '<path d="M8 66c0-16 14-14 20-24 6-12 34-14 42 0 6 10 24 8 24 24 0 20-86 20-86 0z" fill="#7d4fd6"/><ellipse cx="38" cy="54" rx="10" ry="5" fill="#cdb2ff"/><circle cx="68" cy="62" r="5" fill="#cdb2ff"/>',
  seek: '<circle cx="50" cy="52" r="34" fill="#ff8427"/><path d="M18 44q32 14 64 0M22 70q28-12 56 0" stroke="#fff" stroke-width="7" fill="none"/><circle cx="38" cy="50" r="8" fill="#fff"/><circle cx="62" cy="50" r="8" fill="#fff"/><circle cx="40" cy="51" r="4" fill="#1c1430"/><circle cx="60" cy="51" r="4" fill="#1c1430"/><path d="M28 38l14 6M72 38l-14 6" stroke="#1c1430" stroke-width="5" stroke-linecap="round"/>',
  bub: '<circle cx="50" cy="50" r="40" fill="#7fe3ff" opacity=".6"/><circle cx="50" cy="50" r="40" fill="none" stroke="#fff" stroke-width="6"/><path d="M26 42q6-16 22-18" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/>',
  tea: '<path d="M26 30h48l-7 60H33z" fill="#e0ae7a"/><path d="M24 24h52v9H24z" fill="#fff"/><path d="M54 26L64 2" stroke="#ff5a8a" stroke-width="8" stroke-linecap="round"/><g fill="#3a1f16"><circle cx="40" cy="80" r="6"/><circle cx="53" cy="82" r="6"/><circle cx="60" cy="72" r="6"/><circle cx="46" cy="70" r="6"/></g>',
  hot: '<path d="M30 26c26-8 48 10 46 34-1 18-14 30-34 32 14-10 18-20 14-32-3-12-14-18-26-20z" fill="#ff2f3f"/><path d="M34 30C26 24 24 14 30 6" stroke="#2fa84f" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M58 40q8 8 8 18" stroke="#ff9aa2" stroke-width="6" fill="none" stroke-linecap="round"/>',
  sneeze: '<circle cx="36" cy="46" r="26" fill="#8fe0a0"/><circle cx="29" cy="40" r="4" fill="#1c1430"/><path d="M40 36l10 6-10 4" stroke="#1c1430" stroke-width="4" fill="none"/><circle cx="50" cy="60" r="6" fill="#1c1430"/><g fill="#8fd6ff"><circle cx="70" cy="62" r="8"/><circle cx="84" cy="74" r="6"/><circle cx="72" cy="82" r="5"/><circle cx="88" cy="56" r="5"/></g>',
  rocket: '<g transform="rotate(35 50 50)"><path d="M50 4c14 12 18 26 18 44v20H32V48C32 30 36 16 50 4z" fill="#ff3b4e"/><rect x="32" y="46" width="36" height="12" fill="#ffd23f"/><path d="M32 54L18 74h14zM68 54l14 20H68z" fill="#c9205f"/><path d="M40 70h20L50 98z" fill="#ffb300"/></g>',
};
I.jet3 = `<g transform="translate(-14 12) scale(.72)">${I.jet}</g><g transform="translate(40 12) scale(.72)">${I.jet}</g><g transform="translate(13 20) scale(.8)">${I.jet}</g>`;
const BAG = '<path d="M26 34C4 52 6 92 50 94s46-42 24-60z" fill="#e8283f"/><path d="M30 34C24 20 34 8 50 16 66 8 76 20 70 34z" fill="#ff5a6c"/><path d="M24 34h52" stroke="#ffd23f" stroke-width="9" stroke-linecap="round"/><circle cx="50" cy="64" r="15" fill="#ffd23f"/><path d="M50 55v18M41 64h18" stroke="#e8283f" stroke-width="5" stroke-linecap="round"/>';
const MOB = [
  '<circle cx="50" cy="52" r="42" fill="#2e9e4b"/><path d="M50 10q-14 42 0 84M26 18q-10 34 2 68M74 18q10 34-2 68" stroke="#17602c" stroke-width="7" fill="none"/>',
  '<ellipse cx="50" cy="62" rx="34" ry="24" fill="#ff5a3c"/><circle cx="16" cy="38" r="13" fill="#ff5a3c"/><circle cx="84" cy="38" r="13" fill="#ff5a3c"/><path d="M16 26v12M84 26v12" stroke="#fff" stroke-width="5"/><path d="M40 42V26M60 42V26" stroke="#ff5a3c" stroke-width="5"/><circle cx="40" cy="24" r="7" fill="#fff"/><circle cx="60" cy="24" r="7" fill="#fff"/><circle cx="40" cy="24" r="3.5" fill="#1c1430"/><circle cx="60" cy="24" r="3.5" fill="#1c1430"/><path d="M42 66q8 7 16 0" stroke="#1c1430" stroke-width="4" fill="none"/>',
  '<circle cx="50" cy="52" r="42" fill="#fff"/><path d="M50 94a42 42 0 0 0 40-54q-8 34-60 48 9 6 20 6z" fill="#b9cfea"/><circle cx="34" cy="38" r="8" fill="#e6f0fb"/>',
  '<path d="M10 74q0-34 40-34t40 34z" fill="#26e0d2"/><rect x="6" y="72" width="88" height="14" rx="7" fill="#0f6f86"/><circle cx="50" cy="58" r="9" fill="#ff3fa4"/><path d="M50 40V18" stroke="#26e0d2" stroke-width="5"/><circle cx="50" cy="15" r="7" fill="#ffd23f"/>',
];
// 每個場景：草地兩色、路面、路緣兩色、天空上下、路邊景物
const TH = [
  { g: ['#24505a', '#2b5c66'], road: '#6d6391', curb: ['#ffd23f', '#ff4f5e'], sky: ['#1b1450', '#ff7f94'], fog: '#574a86', hill: '#4a2a72', win: '#ffd98a', s: [
    '<rect x="46" y="20" width="8" height="80" fill="#5c3b28"/><path d="M20 24h60" stroke="#5c3b28" stroke-width="6"/><ellipse cx="26" cy="42" rx="14" ry="17" fill="#ff3b4e"/><ellipse cx="74" cy="42" rx="14" ry="17" fill="#ff8427"/><path d="M19 42h14M67 42h14" stroke="#ffd23f" stroke-width="4"/>',
    '<rect x="12" y="50" width="76" height="50" fill="#a8623a"/><path d="M4 50L14 24h72l10 26z" fill="#fff"/><path d="M4 50L14 24h12l-4 26zM40 50l2-26h14l2 26zM78 50l-4-26h12l10 26z" fill="#ff4f5e"/><rect x="22" y="62" width="56" height="16" fill="#ffd98a"/>'] },
  { g: ['#ffe2a0', '#ffd88c'], road: '#8e8aa3', curb: ['#ffffff', '#ff7b54'], sky: ['#29a9f5', '#d9f6ff'], fog: '#d9f6ff', hill: '#1f8fd0', win: null, s: [
    '<path d="M48 100q-4-40 6-66" stroke="#96603c" stroke-width="9" fill="none"/><path d="M54 34Q28 14 10 34q24-6 44 0Q40 6 60 2q0 16-6 32Q74 6 94 24 74 22 54 34q26-2 32 22-14-18-32-22z" fill="#2fa84f"/>',
    '<path d="M50 30v70" stroke="#fff" stroke-width="6"/><path d="M6 46Q50-4 94 46z" fill="#ff5a8a"/><path d="M34 46q2-32 16-36 14 4 16 36z" fill="#fff"/>'] },
  { g: ['#f4f9ff', '#e4eefb'], road: '#8aa3c9', curb: ['#ff5563', '#ffffff'], sky: ['#5a9df2', '#e6f3ff'], fog: '#e6f3ff', hill: '#a9c6e8', win: null, s: [
    '<rect x="44" y="80" width="12" height="20" fill="#7a4b2a"/><path d="M50 4L20 44h14L14 82h72L66 44h14z" fill="#2f7d5b"/><path d="M50 4L36 23q14 8 28 0zM34 44l-10 19q26 10 52 0L66 44z" fill="#fff"/>',
    '<circle cx="50" cy="72" r="27" fill="#fff"/><circle cx="50" cy="34" r="18" fill="#fff"/><circle cx="43" cy="31" r="3" fill="#1c1430"/><circle cx="57" cy="31" r="3" fill="#1c1430"/><path d="M50 37l14 4-14 3z" fill="#ff8427"/><path d="M33 48q17 10 34 0" stroke="#ff4f5e" stroke-width="7" fill="none"/>'] },
  { g: ['#171038', '#1f1650'], road: '#40347a', curb: ['#22e6ff', '#ff3fa4'], sky: ['#0a0724', '#c4308c'], fog: '#5b1f6e', hill: '#1c1150', win: '#26e0ff', s: [
    '<rect x="46" y="40" width="8" height="60" fill="#5b4aa0"/><rect x="12" y="6" width="76" height="40" rx="8" fill="#120b30" stroke="#ff3fa4" stroke-width="5"/><path d="M26 28h20l-8-9M74 24H56l8 9" stroke="#22e6ff" stroke-width="6" fill="none"/>',
    '<path d="M30 100V22l20-16 20 16v78z" fill="#2c1f6b"/><g fill="#ffd23f"><rect x="37" y="30" width="10" height="9"/><rect x="53" y="46" width="10" height="9"/><rect x="37" y="62" width="10" height="9"/><rect x="53" y="78" width="10" height="9"/></g><path d="M50 6V-6" stroke="#ff3fa4" stroke-width="4"/>'] },
];
const rgb = (x) => [1, 3, 5].map((i) => (parseInt(x.slice(i, i + 2), 16) / 255).toFixed(3)).join(',');

/** 賽道資料圖：離中線多遠、沿路位置、結冰。放大也不會糊 */
const RES = 768, FAR = 14;
function field(ti) {
  const T = track(ti), D = TRACKS[ti], best = new Float32Array(RES * RES).fill(FAR * FAR), out = new Uint8Array(RES * RES * 4), k = RES / SIZE, period = T.len / Math.round(T.len / 4), R = Math.ceil(FAR * k); for (let i = 0; i < out.length; i += 4) out[i] = 255;
  for (let s = 0; s < N; s++) {
    const a = T.pts[s], b = T.pts[(s + 1) % N], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, ice = (D.ice || []).some(([p, q]) => s / N >= p && s / N < q) ? 255 : 0, cx = Math.round(a[0] * k), cy = Math.round(a[1] * k);
    for (let y = Math.max(0, cy - R); y < Math.min(RES, cy + R); y++) for (let x = Math.max(0, cx - R); x < Math.min(RES, cx + R); x++) {
      const px = (x + 0.5) / k - a[0], py = (y + 0.5) / k - a[1], t = Math.max(0, Math.min(1, (px * dx + py * dy) / L2)), d = (px - dx * t) ** 2 + (py - dy * t) ** 2, o = y * RES + x; if (d >= best[o]) continue; best[o] = d; const ph = (((s + t) / N) * T.len / period) * 2 * Math.PI, q = o * 4; out[q] = (Math.sqrt(d) / FAR) * 255; out[q + 1] = 127.5 + 127 * Math.cos(ph); out[q + 2] = 127.5 + 127 * Math.sin(ph); out[q + 3] = ice; }
  }
  return out;
}
/** 地面：用 WebGL 畫有透視的路，手機很省力 */
function ground3d(el) {
  const cv = document.createElement('canvas'); cv.className = 'live'; el.append(cv); const gl = cv.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return null; let P = null, u = {}, cur = -1;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const tx = gl.createTexture();
  return { cv, set(ti) {
    if (cur === ti) return; cur = ti; const H = TH[ti], w = TRACKS[ti].w.toFixed(2); P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(P, sh(gl.FRAGMENT_SHADER, `precision highp float;uniform sampler2D m;uniform vec4 c;uniform vec4 v;uniform vec2 r;uniform float z;
void main(){vec2 s=vec2(gl_FragCoord.x,r.y-gl_FragCoord.y)/z;float y=s.y-v.x;if(y<.5){gl_FragColor=vec4(mix(vec3(${rgb(H.sky[1])}),vec3(${rgb(H.sky[0])}),clamp(-y/v.x,0.,1.)),1.);return;}
float f=v.z*v.y/y,l=(s.x-v.w)*f/v.y;vec2 d=vec2(cos(c.z),sin(c.z));vec2 q=c.xy+d*f+vec2(-d.y,d.x)*l;vec4 t=texture2D(m,q/${SIZE}.);float D=t.r*${FAR}.,a=max(f/v.y*1.4,.03),e=clamp(f*f/(v.z*v.y)*1.6,.06,1.);
float ck=step(.5,fract((floor(q.x/4.)+floor(q.y/4.))*.5));vec3 g=mix(vec3(${rgb(H.g[0])}),vec3(${rgb(H.g[1])}),mix(ck,.5,smoothstep(.2,1.,e)));
float co=t.g*2.-1.,si=t.b*2.-1.;vec3 o=vec3(${rgb(H.road)});o=mix(o,vec3(.78,.93,1.),t.a*.75);o*=1.+.045*smoothstep(-e,e,co);
o=mix(o,vec3(1.),(1.-smoothstep(.13,.13+a,D))*smoothstep(-e,e,si)*.75);
vec3 k=mix(vec3(${rgb(H.curb[0])}),vec3(${rgb(H.curb[1])}),smoothstep(-e,e,co));o=mix(o,k,smoothstep(${w}-.75-a,${w}-.75+a,D));g=mix(o,g,smoothstep(${w}-a,${w}+a,D));
g=mix(g,g*.86,(1.-smoothstep(${w},${w}+.9,D))*smoothstep(${w}-a,${w}+a,D));gl_FragColor=vec4(mix(g,vec3(${rgb(H.fog)}),smoothstep(40.,120.,f)*.94),1.);}`));
    gl.linkProgram(P); gl.useProgram(P); for (const n of ['m', 'c', 'v', 'r', 'z']) u[n] = gl.getUniformLocation(P, n); const l = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, RES, RES, 0, gl.RGBA, gl.UNSIGNED_BYTE, field(ti)); for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v);
  }, draw(w, hh, C) { const d = Math.min(1.5, devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(hh * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } if (!P) return; gl.viewport(0, 0, W, H); gl.uniform4f(u.c, C.x, C.y, C.a, 0); gl.uniform4f(u.v, C.hor, C.f, C.h, C.cx); gl.uniform2f(u.r, W, H); gl.uniform1f(u.z, d); gl.drawArrays(gl.TRIANGLES, 0, 3); }, stop() { gl.getExtension('WEBGL_lose_context')?.loseContext(); cv.remove(); } };
}

// 天空：太陽、月亮、雲、星星，跟著車頭方向移動
function sky(g, ti, W, H, off, now) {
  const at = (u) => ((((off + u * W) % (W * 2)) + W * 2) % (W * 2)) - W * 0.35;
  if (ti === 0 || ti === 3) { g.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { const x = at(((i * 73) % 100) / 50), y = H * (0.03 + ((i * 37) % 55) / 100), t = 0.35 + 0.5 * Math.abs(Math.sin(now / 900 + i)); g.globalAlpha = t; g.fillRect(x, y, i % 4 ? 2 : 3.4, i % 4 ? 2 : 3.4); } g.globalAlpha = 1; const mx = at(1.1); g.fillStyle = ti ? '#ff7bd5' : '#ffe9a8'; g.beginPath(); g.arc(mx, H * 0.36, H * 0.13, 0, 7); g.fill(); g.fillStyle = '#0002'; for (const [x, y, r] of [[-0.05, -0.03, 0.028], [0.04, 0.03, 0.036], [0.03, -0.07, 0.018]]) { g.beginPath(); g.arc(mx + H * x, H * (0.36 + y), H * r, 0, 7); g.fill(); } return; }
  const sx = at(0.9); g.fillStyle = '#fff6c4'; g.beginPath(); g.arc(sx, H * 0.34, H * 0.12, 0, 7); g.fill(); g.globalAlpha = 0.3; g.beginPath(); g.arc(sx, H * 0.34, H * (0.17 + 0.01 * Math.sin(now / 500)), 0, 7); g.fill(); g.globalAlpha = 0.92; g.fillStyle = '#fff';
  for (let i = 0; i < 5; i++) { const x = at(i * 0.41 + now / 160000), y = H * (0.3 + ((i * 31) % 34) / 100), z = H * (0.09 + (i % 3) * 0.03); g.beginPath(); g.ellipse(x, y, z * 1.9, z * 0.55, 0, 0, 7); g.ellipse(x - z * 0.5, y - z * 0.4, z * 0.75, z * 0.6, 0, 0, 7); g.ellipse(x + z * 0.55, y - z * 0.3, z * 0.6, z * 0.5, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
}
const deco = new Map();
function scenery(ti) { // 路邊景物，避開賽道
  if (deco.has(ti)) return deco.get(ti); const T = track(ti), w = TRACKS[ti].w, o = []; for (let i = 0; i < N; i += 7) { const side = (i / 7) % 2 ? 1 : -1, off = side * (w + 4.6 + ((i * 37) % 11) * 0.28), [x, y, a] = T.pts[i], X = x - Math.sin(a) * off, Y = y + Math.cos(a) * off; if (X < -8 || Y < -8 || X > SIZE + 8 || Y > SIZE + 8) continue; let m = 1e9; for (let j = 0; j < N; j += 2) m = Math.min(m, (T.pts[j][0] - X) ** 2 + (T.pts[j][1] - Y) ** 2); if (m > (w + 3.4) ** 2) o.push([X, Y, ((i * 13) % 5) < 3 ? 0 : 1, 3.4 + ((i * 7) % 5) * 0.35]); } deco.set(ti, o); return o;
}
export function mapSVG(ti, dots = '') { const T = track(ti); return `<svg viewBox="0 0 ${SIZE} ${SIZE}"><path d="M${T.pts.filter((_, i) => i % 6 === 0).map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')}Z" fill="none" stroke="#1c1430" stroke-width="13" stroke-linejoin="round"/><path d="M${T.pts.filter((_, i) => i % 6 === 0).map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')}Z" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><circle cx="${T.pts[0][0]}" cy="${T.pts[0][1]}" r="6" fill="#ff3b4e"/>${dots}</svg>`; }

// 引擎聲：跟著車速變高，甩尾時多一層摩擦聲。每支手機只放自己的，音量壓得很低
function engine() {
  let o = null, g, f, n, ng; const start = () => { const ac = sound.ctx; if (!ac || ac.state !== 'running') return; o = [ac.createOscillator(), ac.createOscillator()]; g = ac.createGain(); f = ac.createBiquadFilter(); g.gain.value = 0; f.type = 'lowpass'; o[0].type = 'sawtooth'; o[1].type = 'square'; o.forEach((x) => { x.connect(f); x.start(); }); f.connect(g).connect(ac.destination);
    const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; n = ac.createBufferSource(); n.buffer = b; n.loop = true; const q = ac.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = 1500; q.Q.value = 2.5; ng = ac.createGain(); ng.gain.value = 0; n.connect(q).connect(ng).connect(ac.destination); n.start(); };
  return { set(v, drift, boost, on) { if (!o) { if (on) start(); if (!o) return; } const t = sound.ctx.currentTime, m = sound.muted || !on ? 0 : 1, hz = 42 + v * 5.2 + (boost ? 26 : 0); o[0].frequency.setTargetAtTime(hz, t, 0.05); o[1].frequency.setTargetAtTime(hz * 0.502, t, 0.05); f.frequency.setTargetAtTime(260 + v * 38 + (boost ? 500 : 0), t, 0.06); g.gain.setTargetAtTime(m * (0.02 + v * 0.0011), t, 0.06); ng.gain.setTargetAtTime(m * (drift ? 0.03 : 0), t, 0.05); },
    stop() { if (o) { o.forEach((x) => x.stop()); n.stop(); o = null; } } };
}

export default function kart(root, c0) {
  let c = c0, phase = '', B = null, me = null, item = null, itemAt = 0, uses = 0, done = null, asked = {}, seen = new Set(), took = {}, parts = [], shake = 0, sentAt = 0, progAt = 0, count = 9, prev = performance.now(), cam = null, splash = 0, startAt = 0, wrong = 0, lap = 0, rk = 1, msgT = 0, evs = [], air = [], dlv = -1; const eng = engine();
  const gh = new Ghosts(120), body = h('div.full.kt'), hud = h('div.hud'); root.append(hud, body);
  const T = () => track(c.g.track), D = () => TRACKS[c.g.track], racer = () => c.in && !c.tv;

  function arena() {
    hud.replaceChildren(); const box = h('div.kbox'), knob = h('div.knob', h('i')), dr = h('button.kbtn.drift', { id: 'drift', 'aria-label': '甩尾' }, '甩尾'), it = h('button.kbtn.item', { id: 'item', 'aria-label': '用道具' }), pos = h('div.kpos'), lp = h('div.klap'), map = h('div.kmap', { svg: mapSVG(c.g.track) }), msg = h('div.kmsg'), warn = h('div.kwarn'), tea = h('canvas.live.tea'); knob.style.display = 'none';
    body.replaceChildren(box); const G = ground3d(box), cv = canvas(box); G?.set(c.g.track); box.append(tea, pos, lp, map, warn, msg); if (racer()) box.append(it, dr, knob); const v = stick(box, knob); const hold = { on: false };
    const down = (e) => { e.preventDefault(); e.stopPropagation(); hold.on = true; dr.classList.add('on'); if (c.g.phase === 'count') startAt = c.now(); }, up = () => { hold.on = false; dr.classList.remove('on'); }; dr.addEventListener('pointerdown', down); for (const x of ['pointerup', 'pointercancel', 'pointerleave']) dr.addEventListener(x, up);
    it.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); use(); });
    B = { box, G, cv, v, hold, dr, it, pos, lp, map, msg, warn, tea, knob, dots: new Map(), box3: boxes(c.g.track) }; const s = B.map.firstChild; for (const id of c.g.ps) { const d = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); d.setAttribute('r', id === c.you ? 9 : 7); d.setAttribute('fill', COLORS[c.pl(id).c]); d.setAttribute('stroke', id === c.you ? '#fff' : '#1c1430'); d.setAttribute('stroke-width', 3); s.append(d); B.dots.set(id, d); }
    window.__live = { B, use, get me() { return me; }, get item() { return item && c.now() > itemAt ? item : null; }, get g() { return c.g; }, get done() { return done; }, now: () => c.now() };
  }
  const say = (t, cls = '') => { B.msg.className = 'kmsg pop ' + cls; B.msg.textContent = t; msgT = performance.now() + 1500; void B.msg.offsetWidth; };
  const where = (id, now) => (id === c.you && me ? [me.x, me.y, me.a, me.v, flags(now), prog(me), me.dr] : gh.at(id, now, 3) || (c.g.slot[id] != null ? [...grid(T(), c.g.slot[id]), 0, 0, -0.02, 0] : null));
  const flags = (now) => (now < me.boost ? 2 : 0) | (now < me.bub ? 4 : 0) | (now < me.spin ? 8 : 0) | (now < me.rocket ? 16 : 0) | (now < me.hot ? 32 : 0);
  function order(now) { const g = c.g, key = (id) => (g.fin[id] != null ? 1e7 - g.fin[id] : id === c.you && me ? prog(me) : where(id, now)?.[5] ?? -9); return g.ps.filter((id) => c.pl(id) && (g.fin[id] != null || c.s.players.find((p) => p.id === id)?.on !== false)).sort((a, b) => key(b) - key(a)); }

  function use() {
    const now = c.now(), g = c.g; if (!item || now < itemAt || g.phase !== 'race' || done || now < me.spin) return; const o = order(now), i = o.indexOf(c.you), ahead = o.slice(0, i).filter((p) => g.fin[p] == null); if (item === 'seek' && !ahead.length) { say('前面沒有人'); return; }
    const to = ahead.at(-1), first = !uses || item !== 'jet3'; if (first) c.act({ k: 'use', x: +(me.x - Math.cos(me.a) * 2).toFixed(2), y: +(me.y - Math.sin(me.a) * 2).toFixed(2), to, a: ahead, d: to ? Math.max(0, (where(to, now)?.[5] || 0) - prog(me)) : 0 });
    if (item === 'jet' || item === 'jet3') { me.boost = Math.max(me.boost, now + 1350); sound.tone(220, 0.5, 'sawtooth', 0.14, 0, 900); } if (item === 'bub') me.bub = now + 9000; if (item === 'hot') { me.hot = now + 6500; sound.go(); } if (item === 'rocket') { me.rocket = now + 4200; me.dr = 0; sound.tone(160, 1.2, 'sawtooth', 0.16, 0, 1200); }
    if (item === 'jet3' && ++uses < 3) { icon(); return; } item = null; uses = 0; icon();
  }
  function icon() { const k = item; B.it.replaceChildren(...(k ? [h('i', { svg: svg(I[k]) }), k === 'jet3' ? h('em.num', 3 - uses) : ''] : [])); B.it.classList.toggle('has', !!k); }

  function drive(dt, now) {
    const g = c.g, tr = T(), o = order(now), lead = o[0], gap = lead && lead !== c.you ? Math.max(0, Math.min(3, (g.fin[lead] != null ? 3 : where(lead, now)?.[5] ?? 0)) - prog(me)) : 0, fin = !!done;
    const cfg = { ti: g.track, top: TOP[g.sp], gap, auto: fin }, inp = { s: Math.sign(B.v.x) * Math.abs(B.v.x) ** 1.25, drift: B.hold.on }; const sub = dt > 0.02 ? 2 : 1; for (let i = 0; i < sub; i++) for (const e of step(me, inp, dt / sub, now, tr, cfg)) evs.push(e);
    if (fin) return;
    for (const [id, x] of [...g.ps.map((p) => [p, where(p, now)])]) { if (id === c.you || !x || g.fin[id] != null) continue; const dx = me.x - x[0], dy = me.y - x[1], d = Math.hypot(dx, dy) || 0.01; if (d < 1.75 && !(x[4] & 16) && now > me.rocket) { const p = (1.75 - d) * 0.5; me.x += (dx / d) * p; me.y += (dy / d) * p; if (x[4] & 32 && !safe(me, now)) hit(id, 'hot'); else if (!asked.bmp) { asked.bmp = 1; setTimeout(() => delete asked.bmp, 400); sound.tone(150, 0.1, 'square', 0.1); shake = 3; } } else if (d < 1.9 && x[4] & 16 && !safe(me, now)) hit(id, 'rocket');
      const f = -(dx * Math.cos(me.a) + dy * Math.sin(me.a)), l = Math.abs(-dx * Math.sin(me.a) + dy * Math.cos(me.a)); if (f > 2 && f < 9 && l < 1.3 && x[3] > 8 && now > me.boost && !me.off) { me.slipOn = now; me.slip += dt; if (me.slip > 1.3) { me.slip = 0; me.boost = now + 900; say('借風加速', 'good'); evs.push('boost1'); } } }
    if (now - (me.slipOn || 0) > 250) me.slip = 0;
    B.box3.forEach(([x, y], i) => { if ((took[i] || 0) > now || (g.box[i] || 0) > now || Math.hypot(me.x - x, me.y - y) > 1.7) return; took[i] = now + 4500; c.act({ k: 'box', i, r: o.indexOf(c.you) }); sound.tone(880, 0.07, 'triangle', 0.2); sound.tone(1320, 0.12, 'triangle', 0.2, 0.06); burst(x, y, 0.8, '#ffd23f', 10); });
    D().pad.forEach(([f, off], i) => { const [x, y] = point(tr, f, off); if (Math.hypot(me.x - x, me.y - y) < 1.9 && !asked['p' + i]) { asked['p' + i] = 1; setTimeout(() => delete asked['p' + i], 900); me.boost = Math.max(me.boost, now + 900); evs.push('boost2'); } });
    for (const q of g.goo) if (!asked['g' + q.id] && Math.hypot(me.x - q.x, me.y - q.y) < 1.35 && now < me.rocket === false) { asked['g' + q.id] = 1; hit(q.by, 'goo', q.id); }
    mobs(g.track, now).forEach(([x, y]) => { if (Math.hypot(me.x - x, me.y - y) < 1.7 && !safe(me, now)) hit(null, 'mob'); });
    for (const s of g.shots) if (s.to === c.you && now >= s.t && !seen.has('s' + s.id)) { seen.add('s' + s.id); if (now - s.t < 3000) hit(s.by, 'seek'); }
    for (const f of g.fx) if (f.to.includes(c.you) && !seen.has('f' + f.id)) { if (f.k === 'sneeze') { if (now < f.t + 700) continue; seen.add('f' + f.id); if (now - f.t < 5000) hit(f.by, 'sneeze'); } else { seen.add('f' + f.id); if (now - f.t < 4000 && !safe(me, now)) { splash = now + 5000; teaPaint(); sound.noise(0.4, 0.3); buzz(60); } } }
    const way = Math.cos(wrap(me.va - tr.pts[me.idx][2])); wrong = way < -0.3 && me.v > 3 ? wrong + dt : 0; if (wrong > 1.6 || (me.v < 1.2 && now > me.spin && now > me.stall && now - g.t0 > 4000 && (wrong += dt * 2) > 5)) { if (wrong > 3.2) { const [x, y, a] = tr.pts[me.idx]; Object.assign(me, { x, y, a, va: a, v: 4 }); wrong = 0; } else if (!asked.wr) { asked.wr = 1; setTimeout(() => delete asked.wr, 1500); say('方向反了！', 'bad'); } }
    if (me.laps + 1 > lap) { lap = me.laps + 1; if (lap > 1 && lap <= LAPS) { say(lap === LAPS ? '最後一圈！' : `第 ${lap} 圈`, lap === LAPS ? 'good big' : ''); sound.go(); if (lap === LAPS) music.speed(1.16); } }
    { const l = me.dr ? level(me) : -1; if (l !== dlv) { dlv = l; B.dr.dataset.l = l; } eng.set(me.v, !!me.dr && !me.ice, now < me.boost || now < me.rocket, true); }
    for (const e of evs) {
      if (e === 'drift') sound.tone(180, 0.15, 'sawtooth', 0.06, 0, 240); if (e.startsWith('lv')) { sound.tone(500 + 220 * +e[2], 0.09, 'triangle', 0.18); buzz(12); } if (e.startsWith('boost')) { sound.tone(240, 0.35, 'sawtooth', 0.1, 0, 760); buzz(20); } if (e === 'wall') { sound.tone(110, 0.15, 'square', 0.12); shake = 5; buzz(25); }
      if (e === 'goal' && !done) { done = Math.round(now - g.t0); c.act({ k: 'fin', ms: done }); item = null; icon(); const r = order(now).indexOf(c.you) + 1; say(`第 ${r} 名！`, 'good big'); msgT = 1e15; sound.win(); buzz([60, 40, 120]); if (r === 1) confetti(60); body.classList.add('fin'); }
    } evs.length = 0;
  }
  function hit(by, w, goo) { const now = c.now(), had = now < me.bub, ok = !hurt(me, now, w === 'sneeze' ? 800 : 1100); if (ok && !had) { if (goo) c.act({ k: 'hit', by, w, goo, ok: 1 }); return; } c.act({ k: 'hit', by, w, goo, ok: ok ? 1 : 0 }); if (ok) { sound.tone(900, 0.2, 'sine', 0.2, 0, 1500); return say('泡泡擋下！', 'good'); } sound.bad(); sound.noise(0.25, 0.25); buzz([70, 40, 70]); shake = 12; burst(me.x, me.y, 0.8, '#fff', 16); const n = by && by !== c.you ? c.pl(by).name : ''; if (w === 'mob') say('撞到了！', 'bad'); else if (by === c.you) say('踩到自己的黏液', 'bad'); else say(`被 ${n} ${{ goo: '的黏液陷害', seek: '的追追球打中', sneeze: '的噴嚏噴到', hot: '辣到', rocket: '撞飛' }[w]}`, 'bad'); }
  function teaPaint() { const t = B.tea, w = (t.width = B.cv.w), hh = (t.height = B.cv.h), g = t.getContext('2d'); g.fillStyle = '#c98d57f2'; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(Math.random() * w, hh * (0.12 + Math.random() * 0.6), 22 + Math.random() * 58, 18 + Math.random() * 46, Math.random() * 3, 0, 7); g.fill(); } g.fillStyle = '#3a1f16'; for (let i = 0; i < 20; i++) { g.beginPath(); g.arc(Math.random() * w, hh * (0.14 + Math.random() * 0.56), 8 + Math.random() * 5, 0, 7); g.fill(); } }
  const burst = (x, y, z, col, n = 8, v = 6) => { for (let i = 0; i < n; i++) parts.push({ x, y, z, vx: (Math.random() - 0.5) * v, vy: (Math.random() - 0.5) * v, vz: 2 + Math.random() * 4, l: 0.35 + Math.random() * 0.35, s: 0.1 + Math.random() * 0.16, c: col }); };

  // ---------- 畫面 ----------
  function paint(now, dt) {
    const { cv } = B, g = cv.g, W = cv.w, H = cv.h, G = c.g, tr = T(), th = TH[G.track]; if (!W) return; let f, mine = me; const o = order(now);
    if (!me) { const x = where(o[0], now); if (!x) return; mine = { x: x[0], y: x[1], va: x[2], a: x[2] }; } // 大螢幕跟著第一名
    const boost = me && (now < me.boost || now < me.rocket), ca = Math.atan2(Math.sin(mine.va) * 0.45 + Math.sin(mine.a) * 0.55, Math.cos(mine.va) * 0.45 + Math.cos(mine.a) * 0.55); if (!cam) cam = { a: ca, f: 1 }; cam.a = wrap(cam.a + wrap(ca - cam.a) * Math.min(1, dt * 7)); cam.f += ((boost ? 0.86 : 1) - cam.f) * Math.min(1, dt * 5);
    const sw = G.phase === 'count' ? Math.max(0, Math.min(1, (G.until - now - 1500) / 3200)) ** 2 : 0; const wide = W > H, S = wide ? H * 0.86 : Math.min(W, H * 0.62); f = S * 0.98 * cam.f; const back = 9.2 + sw * 9, CA = cam.a + sw * 2.1, hor = H * 0.25, ky = H * (wide ? 0.69 : 0.605), ch = ((ky - hor) * back) / f; const C = { x: mine.x - Math.cos(CA) * back, y: mine.y - Math.sin(CA) * back, a: CA, f, h: ch, hor, cx: W / 2 }; const sx = shake > 0.3 ? (Math.random() - 0.5) * shake : 0, sy = shake > 0.3 ? (Math.random() - 0.5) * shake : 0; shake *= 1 - Math.min(1, dt * 7); C.cx += sx; C.hor += sy;
    B.G?.draw(W, H, C); g.clearRect(0, 0, W, H); const cs = Math.cos(C.a), sn = Math.sin(C.a), pr = (x, y, z = 0) => { const dx = x - C.x, dy = y - C.y, d = dx * cs + dy * sn; if (d < 0.6) return null; const k = f / d; return [C.cx + (-dx * sn + dy * cs) * k, C.hor + (ch - z) * k, k, d]; };
    if (!B.G) { g.fillStyle = th.g[0]; g.fillRect(0, C.hor, W, H); g.fillStyle = th.sky[1]; g.fillRect(0, 0, W, C.hor); }
    // 遠景：隨方向移動
    const off = (((C.a / (2 * Math.PI)) * 6 + 60) % 1) * -W; sky(g, G.track, W, C.hor, off, now); g.fillStyle = th.hill; for (let r = 0; r < 3; r++) { const x0 = off + r * W; if (th.win) for (let i = 0; i < 9; i++) { const bw = W / 9, bh = hor * (0.16 + ((i * 47) % 7) * 0.055); g.fillStyle = th.hill; g.fillRect(x0 + i * bw, C.hor - bh, bw * 0.86, bh); g.fillStyle = th.win; for (let q = 0; q < 3; q++) if ((i * 5 + q * 3) % 4) g.fillRect(x0 + i * bw + bw * (0.16 + 0.26 * q), C.hor - bh + 6 + ((i + q) % 3) * 8, 4, 5); } else { g.beginPath(); g.moveTo(x0, C.hor + 1); for (let i = 0; i <= 12; i++) g.lineTo(x0 + (W * i) / 12, C.hor - hor * (G.track === 1 ? 0.05 : 0.1 + ((i * 29) % 12 === 0 ? 0.08 : ((i * 5) % 7) * 0.045))); g.lineTo(x0 + W, C.hor + 1); g.fill(); } }
    const quad = (pts, col) => { const q = pts.map((p) => pr(p[0], p[1])); if (q.some((p) => !p)) return; g.fillStyle = col; g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.fill(); };
    const loc = (x, y, a) => { const s = Math.sin(a), k = Math.cos(a); return (u, v) => [x + k * u - s * v, y + s * u + k * v]; };
    { const L = loc(...tr.pts[0]), w = D().w, n = 10; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = -w + (2 * w * i) / n, b = a + (2 * w) / n; quad([L(j, a), L(j + 1, a), L(j + 1, b), L(j, b)], (i + j) % 2 ? '#1c1430' : '#fff'); } }
    D().pad.forEach(([fr, of]) => { const L = loc(...point(tr, fr, of)); quad([L(-1.7, -1.5), L(1.7, -1.5), L(1.7, 1.5), L(-1.7, 1.5)], '#ff8427'); const p = (now / 260) % 1; for (let i = -1; i < 2; i++) { const u = i + p - 0.5; quad([L(u - 0.4, -1.1), L(u + 0.3, 0), L(u - 0.4, 1.1), L(u, 1.1), L(u + 0.7, 0), L(u, -1.1)], '#fff3b0'); } });
    const list = []; const add = (x, y, fn, bias = 0) => { const p = pr(x, y); if (p && p[3] < 78 && p[0] > -160 && p[0] < W + 160) list.push([p[3] + bias, p, fn]); };
    for (const [x, y, t, s] of scenery(G.track)) add(x, y, (p) => { const z = s * p[2]; g.globalAlpha = Math.min(1, (78 - p[3]) / 14); draw(g, img(th.s[t]), p[0] - z / 2, p[1] - z * 0.98, z); g.globalAlpha = 1; });
    B.box3.forEach(([x, y], i) => { if ((took[i] || 0) > now || (G.box[i] || 0) > now) return; add(x, y, (p) => { const z = 1.75 * p[2], b = Math.sin(now / 240 + i) * 0.14 * p[2]; g.fillStyle = '#0003'; g.beginPath(); g.ellipse(p[0], p[1], z * 0.36, z * 0.36 * (ch / p[3]), 0, 0, 7); g.fill(); g.globalAlpha = Math.min(1, (78 - p[3]) / 14); draw(g, img(BAG), p[0] - z / 2, p[1] - z * 1.12 + b, z); g.globalAlpha = 1; }); });
    for (const q of G.goo) add(q.x, q.y, (p) => { const z = 1.35 * p[2], k = Math.max(0.3, ch / p[3]); g.fillStyle = '#5e34b8'; g.beginPath(); g.ellipse(p[0], p[1], z, z * k, 0, 0, 7); g.fill(); g.fillStyle = '#9d72f0'; g.beginPath(); g.ellipse(p[0] - z * 0.1, p[1] - z * k * 0.18, z * 0.74, z * k * 0.62, 0, 0, 7); g.fill(); });
    mobs(G.track, now).forEach(([x, y]) => add(x, y, (p) => { const z = 2.9 * p[2]; g.fillStyle = '#0003'; g.beginPath(); g.ellipse(p[0], p[1], z * 0.4, z * 0.4 * (ch / p[3]), 0, 0, 7); g.fill(); g.save(); g.translate(p[0], p[1] - z * 0.46); if (G.track === 0 || G.track === 2) g.rotate(Math.sin(((now / D().mob[0][1]) * Math.PI)) * 5); draw(g, img(MOB[G.track]), -z / 2, -z / 2, z); g.restore(); }));
    for (const s of G.shots) { if (now > s.t) continue; const a = where(s.by, now), b = where(s.to, now); if (!a || !b) continue; const k = (now - s.t0) / (s.t - s.t0), pa = a[5] + (b[5] - a[5]) * k, near = k > 0.9 || Math.abs(b[5] - a[5]) < 0.02, u = near ? (k > 0.9 ? (k - 0.9) / 0.1 : k) : 0, base = near && k <= 0.9 ? [a[0], a[1]] : point(tr, pa); const x = base[0] + (b[0] - base[0]) * u, y = base[1] + (b[1] - base[1]) * u; add(x, y, (p) => { const z = 1.7 * p[2]; g.save(); g.translate(p[0], p[1] - z * 0.5); g.rotate(now / 90); draw(g, img(I.seek), -z / 2, -z / 2, z); g.restore(); }); }
    for (const id of G.ps) { const x = where(id, now); if (!x || (c.s.players.find((p) => p.id === id)?.on === false && G.fin[id] == null)) continue; add(x[0], x[1], (p) => { car(id, x, p); g.globalAlpha = 1; }, id === c.you ? -0.05 : 0); }
    list.sort((a, b) => b[0] - a[0]); for (const [, p, fn] of list) fn(p);
    parts = parts.filter((p) => (p.l -= dt) > 0); for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.z = Math.max(0, p.z + p.vz * dt); p.vz -= 14 * dt; const q = pr(p.x, p.y, p.z); if (!q) continue; g.globalAlpha = Math.min(1, p.l * 4); g.fillStyle = p.c; g.beginPath(); g.arc(q[0], q[1], p.s * q[2], 0, 7); g.fill(); } g.globalAlpha = 1;
    if (G.track === 2 || G.track === 0) { const n = G.track ? 34 : 14; while (air.length < n) air.push([Math.random(), Math.random(), 0.4 + Math.random()]); const v = mine.v || 0; g.fillStyle = G.track ? '#fff' : '#ffe27a'; air.forEach((q, i) => { const dx = q[0] - 0.5; q[1] += dt * q[2] * (G.track ? 0.16 + v * 0.02 : 0.02 + v * 0.014); q[0] += dt * (dx * v * 0.05 * q[2] + Math.sin(now / 700 + i) * 0.02); if (q[1] > 1 || Math.abs(q[0] - 0.5) > 0.56) { q[0] = 0.12 + Math.random() * 0.76; q[1] = G.track ? Math.random() * 0.3 : 0.25 + Math.random() * 0.2; } g.globalAlpha = G.track ? 0.85 : 0.35 + 0.4 * Math.abs(Math.sin(now / 400 + i)); g.beginPath(); g.arc(q[0] * W, q[1] * H, q[2] * (1.4 + q[1] * 2), 0, 7); g.fill(); }); g.globalAlpha = 1; }
    if (boost || (me && now < me.hot) || (me && me.slip > 0.3)) { g.strokeStyle = me && now < me.hot && now > me.boost ? '#ff5a3c88' : '#ffffff90'; g.lineWidth = 3; for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28 + Math.random() * 0.4, r = W * (0.5 + Math.random() * 0.2), l = W * 0.22, X = W / 2, Y = H * 0.36; g.beginPath(); g.moveTo(X + Math.cos(a) * r, Y + Math.sin(a) * r * 1.5); g.lineTo(X + Math.cos(a) * (r + l), Y + Math.sin(a) * (r + l) * 1.5); g.stroke(); } }

    function car(id, x, p) {
      const P = c.pl(id), my = id === c.you, k = p[2], fl = x[4] || 0, dr = my ? me.dr : x[6] || 0; let a = x[2] + dr * 0.36; if (!my && p[3] < 8.4) g.globalAlpha = Math.max(0.12, (p[3] - 4.4) / 4.6); if (fl & 8) a += ((now / 1100) * 4 * Math.PI) % (2 * Math.PI); const hop = my && now - me.hop < 220 && me.held ? Math.sin(((now - me.hop) / 220) * Math.PI) * 0.45 : 0, z0 = hop + (fl & 16 ? 0.8 : 0); const L = loc(x[0], x[1], a), q = (u, v, z) => pr(...L(u, v), z + z0);
      g.fillStyle = '#0004'; g.beginPath(); g.ellipse(p[0], p[1], 1.25 * k, 1.25 * k * Math.max(0.25, ch / p[3]), 0, 0, 7); g.fill();
      if (fl & 16) { const z = 3.1 * k; g.save(); g.translate(p[0], p[1] - z * 0.55); g.rotate(-0.61 + Math.sin(now / 60) * 0.05); draw(g, img(I.rocket), -z / 2, -z / 2, z); g.restore(); burst(...L(-1.6, 0), 0.7, '#ffb300', 1, 3); return name(z * 1.05); }
      const bx = (u, v, l, w, a0, a1, col, dark, top) => { const P0 = [[u + l, v - w], [u + l, v + w], [u - l, v + w], [u - l, v - w]], b = P0.map((r) => q(r[0], r[1], a0)), t = P0.map((r) => q(r[0], r[1], a1)); if (b.some((r) => !r) || t.some((r) => !r)) return; g.lineJoin = 'round'; g.lineWidth = Math.max(1, 0.16 * k); const face = (r, cl) => { g.fillStyle = g.strokeStyle = cl; g.beginPath(); r.forEach((s, i) => (i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]))); g.closePath(); g.fill(); g.stroke(); }; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; if ((b[j][0] - b[i][0]) * (t[i][1] - b[i][1]) - (b[j][1] - b[i][1]) * (t[i][0] - b[i][0]) > 0) face([b[i], b[j], t[j], t[i]], i % 2 ? dark : col); } face(t, top || col); };
      const kc = KC[c.g.kart[id] || 'even'], sh = { '#ffd23f': '#d99a00', '#ff4f5e': '#b81f3a', '#3fb6ff': '#1778c4', '#a66bff': '#6a35c4' }[kc]; const ps = [[0.72, -0.82, 'w'], [0.72, 0.82, 'w'], [-0.72, -0.86, 'w'], [-0.72, 0.86, 'w'], [0, 0, 'b'], [1.05, 0, 'n']].map(([u, v, t]) => [pr(...L(u, v))?.[3] ?? 0, u, v, t]).sort((m, n) => n[0] - m[0]); for (const [, u, v, t] of ps) t === 'w' ? bx(u, v, 0.32, 0.17, 0.02, 0.6, '#2c2145', '#1c1430', '#4a3d6b') : t === 'b' ? bx(0, 0, 0.98, 0.56, 0.18, 0.62, kc, sh, kc) : bx(1.12, 0, 0.2, 0.7, 0.14, 0.4, '#fff', '#cfd6e6', '#fff');
      if (fl & 2 || fl & 32) for (const v of [-0.35, 0.35]) { const e = q(-1.1, v, 0.45); if (e) { g.fillStyle = fl & 32 ? '#ff3b2e' : '#ffb300'; g.beginPath(); g.arc(e[0], e[1], k * (0.22 + Math.random() * 0.24), 0, 7); g.fill(); g.fillStyle = '#fff6c9'; g.beginPath(); g.arc(e[0], e[1], k * 0.14, 0, 7); g.fill(); } }
      const back = Math.cos(wrap(a - C.a)) > -0.15, m = q(-0.1, 0, 0.5); if (m) { const z = 1.75 * k, lean = dr * -0.18 + (my ? me.steer * 0.08 : 0); g.save(); g.translate(m[0], m[1]); g.rotate(lean); const im = back ? backImg(P) : slimeImg(P, fl & 8 ? 'panic' : 'happy'); { const b = fl & 2 ? 0.86 : 1 + Math.sin(now / 70 + p[3]) * Math.min(1, (x[3] || 0) / 12) * 0.025, wd = 2 - b; draw(g, im, (-z * wd) / 2, -z * 1.12 * b + z * 0.06, z * wd, z * 1.12 * b); } g.restore(); if (fl & 8) for (let i = 0; i < 4; i++) { const t = now / 190 + i * 1.57; star(m[0] + Math.cos(t) * z * 0.62, m[1] - z * 1.12 + Math.sin(t) * z * 0.16, z * 0.15); } }
      if (my && me.dr) { const l = level(me), col = ['#e8e2ff', '#38c6ff', '#ffab1f', '#e056ff'][l]; for (const v of [-0.86, 0.86]) { const e = L(-1.1, v); if (Math.random() < 0.8) burst(e[0], e[1], 0.1, col, l ? 2 : 1, l ? 5 : 2); } }
      if (fl & 4) { g.strokeStyle = '#d8f8ff'; g.fillStyle = '#7fe3ff45'; g.lineWidth = 3; g.beginPath(); g.arc(p[0], p[1] - 0.95 * k, 1.75 * k, 0, 7); g.fill(); g.stroke(); }
      name(2.55 * k);
      function name(up) { if (my || p[3] > 45 || p[3] < 7) return; g.font = `900 ${Math.max(11, Math.min(17, k * 0.6))}px "Chiron GoRound TC",sans-serif`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#1c1430'; g.fillStyle = '#fff'; g.lineJoin = 'round'; const t = `${o.indexOf(id) + 1} ${P.name}`; g.strokeText(t, p[0], p[1] - up); g.fillText(t, p[0], p[1] - up); }
    }
  }
  function star(x, y, r) { const g = B.cv.g; g.fillStyle = '#ffe04a'; g.strokeStyle = '#1c1430'; g.lineWidth = Math.max(1, r * 0.25); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); g.stroke(); g.fill(); }
  const backImg = (P) => slimeImg(P, 'back');

  const stop = loop(() => {
    const t = performance.now(), dt = Math.min(0.06, (t - prev) / 1000); prev = t; const g = c.g; if (!g || !B || !['count', 'race'].includes(g.phase)) return; const now = c.now();
    if (g.phase === 'race' && me) drive(dt, now); if (me && t - sentAt > (g.phase === 'race' ? 80 : 700)) { sentAt = t; c.fast([Math.round(now), +me.x.toFixed(2), +me.y.toFixed(2), +me.a.toFixed(3), +me.v.toFixed(1), flags(now), +prog(me).toFixed(4), me.dr]); }
    if (me && g.phase === 'race' && !done && t - progAt > 1500) { progAt = t; c.act({ k: 'p', v: +prog(me).toFixed(3) }); } paint(now, dt);
    if (g.phase === 'count') { const n = secs(g.until - now); if (n !== count) { count = n; if (n && n <= 3) { say(n, 'big'); msgT = 1e15; sound.tone(440, 0.14, 'square', 0.1); } } B.warn.textContent = n > 3 ? TRACKS[g.track].name : ''; B.warn.className = 'kwarn trk'; }
    const o = order(now), r = o.indexOf(c.you) + 1; if (me && r && (r !== rk || !B.pos.firstChild)) { const up = rk && r < rk; if (rk && g.phase === 'race' && !done) { if (up) { sound.tone(700, 0.08, 'triangle', 0.14); sound.tone(1050, 0.12, 'triangle', 0.14, 0.07); if (!B.msg.textContent && o[r]) say(`超越 ${c.pl(o[r]).name}！`, 'good'); } else sound.tone(420, 0.16, 'triangle', 0.1, 0, 260); B.pos.classList.remove('up', 'dn'); void B.pos.offsetWidth; B.pos.classList.add(up ? 'up' : 'dn'); } rk = r; B.pos.dataset.r = Math.min(4, r); B.pos.replaceChildren(h('b.num', r), h('small.num', '/' + o.length)); } if (!me && !B.pos.firstChild) B.pos.replaceChildren(h('b', '觀戰'));
    const lt = me ? `${Math.max(1, Math.min(LAPS, me.laps + 1))}/${LAPS} 圈` : '', left = g.endAt && !done ? secs(g.endAt - now) : 0, tx = left ? `剩 ${left} 秒` : lt; if (B.lp.textContent !== tx) B.lp.textContent = tx; B.lp.classList.toggle('hot', !!left);
    for (const [id, d] of B.dots) { const x = where(id, now); if (x) { d.setAttribute('cx', x[0].toFixed(1)); d.setAttribute('cy', x[1].toFixed(1)); } }
    if (g.phase === 'race') { if (t > msgT && B.msg.textContent) { B.msg.textContent = ''; msgT = 1e15; } const inc = me && !done && g.shots.find((s) => s.to === c.you && now < s.t); const w = inc ? '追追球來了！' : done ? `還有 ${o.filter((p) => g.fin[p] == null).length} 人在跑` : ''; if (B.warn.textContent !== w) { B.warn.textContent = w; B.warn.className = 'kwarn' + (inc ? ' red' : ''); if (inc) { sound.alarm(); buzz([40, 40, 40]); } } if (item && now < itemAt) { const ks = Object.keys(ITEM), k = ks[Math.floor(now / 90) % ks.length]; if (B.roll !== k) { B.roll = k; B.it.replaceChildren(h('i', { svg: svg(I[k]) })); } } else if (item && B.roll) { B.roll = null; icon(); sound.ok(); } }
    B.tea.style.opacity = splash > now ? Math.min(1, (splash - now) / 900) : 0;
  });

  const kartPick = () => h('div.karts', Object.entries(KARTS).map(([k, v]) => h('button.kart' + (c.g.kart[c.you] === k ? '.on' : ''), { 'data-kart': k, onclick: () => { sound.ok(); c.act({ k: 'kart', v: k }); } }, h('i', { svg: `<svg viewBox="0 0 100 60"><rect x="12" y="20" width="76" height="24" rx="11" fill="${KC[k]}"/><rect x="80" y="26" width="14" height="14" rx="5" fill="#fff"/><circle cx="28" cy="46" r="12" fill="#2c2145"/><circle cx="74" cy="46" r="12" fill="#2c2145"/><circle cx="28" cy="46" r="5" fill="#cfd6e6"/><circle cx="74" cy="46" r="5" fill="#cfd6e6"/></svg>` }), h('b', v.n), h('small', v.d))));
  function pick() { hud.replaceChildren(h('b.grow', '選車'), (pick.clk = h('b.num'))); body.replaceChildren(h('div.center', { style: { justifyContent: 'flex-start' } }, h('h2', c.in ? '挑一台車' : '等大家選車'), c.in ? kartPick() : '', h('div.panel.ktip', h('p', h('b', '甩尾：'), '轉彎時按住甩尾鍵，火花變色再放開，會往前衝。'), h('p', h('b', '起步：'), '倒數「1」的時候按下甩尾鍵，起跑就加速。'), h('p', h('b', '借風：'), '緊跟在別人正後方一秒多，會自動加速。')), h('p.dim', `${c.g.ps.filter((p) => c.g.kart[p]).length} / ${c.g.ps.length} 人選好了`))); }
  function show() {
    const g = c.g, r = g.res || []; hud.replaceChildren(h('b.grow', `第 ${g.race} / ${g.races} 場`), (pick.clk = h('b.num'))); if (r[0] === c.you) confetti(50); const nx = g.last ? null : 1;
    body.replaceChildren(h('div.center.scroll', { style: { justifyContent: 'flex-start' } }, h('div.podium', r.slice(0, 3).map((id, i) => h('div.pod.p' + i, h('span.av', { svg: slimeSVG(c.pl(id).c, { hat: c.pl(id).hat, face: i ? 'happy' : 'joy' }) }), h('b', c.pl(id).name), h('small.num', g.fin[id] != null ? `${Math.floor(g.fin[id] / 60000)}:${((g.fin[id] % 60000) / 1000).toFixed(2).padStart(5, '0')}` : '沒跑完')))), h('div', { style: { width: '100%' } }, scoreboard(c, g.score, g.gain || {}, 8)), nx && c.in ? h('div', { style: { width: '100%', marginTop: '10px' } }, h('h3', '下一場要換車嗎'), kartPick()) : ''));
  }
  const tick = setInterval(() => { if (c.g && ['pick', 'show'].includes(c.g.phase) && pick.clk) pick.clk.textContent = secs(c.g.until - c.now()); }, 200);
  // 誤觸重新整理時，從原本的位置繼續
  const keep = setInterval(() => { if (me && c.g?.phase === 'race' && !done) try { sessionStorage.setItem('kart-me', JSON.stringify({ r: c.g.race, t0: c.g.t0, x: me.x, y: me.y, a: me.a, i: me.idx, l: me.laps })); } catch { /* 無痕模式 */ } }, 1000);
  const clear = () => { eng.stop(); music.speed(1); B?.cv.stop(); B?.G?.stop(); B = null; body.classList.remove('fin'); };

  return {
    fast(f) { gh.push(f, c.you); },
    event(m, x) {
      c = x; if (m.k === 'item' && B && me && !done) { item = m.it; uses = 0; itemAt = c.now() + 900; B.roll = ''; B.it.classList.add('has'); }
      if (m.k === 'used' && B && m.pid !== c.you) { if (m.it === 'tea' || m.it === 'sneeze') sound.tone(m.it === 'tea' ? 300 : 200, 0.4, 'sawtooth', 0.1, 0, 90); }
      if (m.k === 'bang' && B && m.by === c.you && m.pid !== c.you) { sound.pop(); say(m.ok ? `${c.pl(m.pid).name} 擋下來了` : `打中 ${c.pl(m.pid).name}！`, m.ok ? '' : 'good'); }
      if (m.k === 'goal' && B && m.pid !== c.you && !done && m.n === 1) { say(`${c.pl(m.pid).name} 第一個到終點`); sound.alarm(); }
    },
    update(x) {
      c = x; const g = c.g; if (g.phase === 'pick') { const s = JSON.stringify(g.kart) + g.ps.length; if (phase !== 'pick' || pick.s !== s) { pick.s = s; pick(); } }
      if (['count', 'race'].includes(g.phase) && !['count', 'race'].includes(phase)) {
        clear(); arena(); evs = []; asked = {}; took = {}; parts = []; done = g.fin[c.you] ?? null; count = 9; cam = null; splash = 0; startAt = 0; lap = 0; rk = 0; msgT = 1e15; gh.m.clear(); seen = new Set([...g.shots.map((s) => 's' + s.id), ...g.fx.map((f) => 'f' + f.id)]); me = racer() && g.slot[c.you] != null ? spawn(T(), grid(T(), g.slot[c.you]), g.kart[c.you]) : null; item = me && g.have ? g.have : null; itemAt = 0; uses = 0; icon();
        if (g.phase === 'race' && me) { try { const q = JSON.parse(sessionStorage.getItem('kart-me') || 'null'); if (q && q.r === g.race && q.t0 === g.t0) { me.x = q.x; me.y = q.y; me.a = me.va = q.a; me.idx = q.i; me.laps = q.l; lap = q.l + 1; } } catch { /* 沒有就從頭 */ } }
      }
      if (g.phase === 'race' && phase === 'count') { sound.go(); say('出發！', 'big'); msgT = performance.now() + 900; if (me && startAt) { const d = g.t0 - startAt; if (d < 1000 && d > -50) { me.boost = c.now() + 1500; me.v = 6; say('完美起步！', 'good big'); } else if (d >= 1000 && d < 2600 && B.hold.on) { me.stall = c.now() + 900; say('太早按，熄火了', 'bad'); } } }
      if (g.phase === 'show') { const s = JSON.stringify(g.kart[c.you]); if (phase !== 'show') { clear(); me = null; show(); if (phase) sound.ok(); show.s = s; } else if (show.s !== s) { show.s = s; const e = body.querySelector('.karts'); e?.replaceWith(kartPick()); } }
      phase = g.phase;
    },
    destroy() { stop(); clearInterval(tick); clearInterval(keep); clear(); delete window.__live; },
  };
}
