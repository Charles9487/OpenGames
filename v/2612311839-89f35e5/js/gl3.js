// 小型 3D 引擎（WebGL 1）：方塊積木、描邊、貼圖。沒有外部套件。合體機甲用的。
// 所有東西都畫在同一張滿版畫布上，用 lens() 指定要畫在哪個矩形裡，超出矩形也不會被切掉，零件才能飛來飛去。
const VS = `attribute vec3 p,n,c;attribute vec4 e;attribute vec2 u;uniform mat4 V,M;varying vec3 N,C;varying vec4 E;varying vec2 U;varying vec3 W;void main(){vec4 w=M*vec4(p,1.);W=w.xyz;gl_Position=V*w;N=mat3(M[0].xyz,M[1].xyz,M[2].xyz)*n;C=c;E=e;U=u;}`;
const FS = `precision highp float;varying vec3 N,C,W;varying vec4 E;varying vec2 U;uniform sampler2D T;uniform vec4 G;uniform float K,Y,A,Q;
void main(){if(Q>1.5){float a=texture2D(T,U).a;gl_FragColor=vec4(C*a,E.x*a);return;}
vec3 b=C;if(U.x>=0.){vec4 t=texture2D(T,U);if(Q>.5&&t.a<.5)discard;b=mix(C,mix(vec3(.91,.90,.98),t.rgb,Y),t.a);}
vec3 n=normalize(N);float l=Q>.5?1.:.60+.40*max(0.,dot(n,normalize(vec3(-.3,.8,.65))))+.09*n.z;
float sh=Q>.5?0.:pow(max(0.,dot(n,normalize(vec3(-.25,.75,1.15)-W*.12))),22.)*.30;float d=min(min(E.x,E.y),min(E.z,E.w))/K;vec3 o=b*l;o=mix(o,vec3(1.),.34*smoothstep(.13,.085,d)*step(.02,d)*l);o+=sh;o=mix(vec3(.13,.09,.23),o,smoothstep(.028,.044,d));o=mix(o,G.rgb,G.a);gl_FragColor=vec4(o*A,A);}`;

export const hex = (h, k = 0) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return k >= 0 ? v + (1 - v) * k : v * (1 + k); }); };
export const mm = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3]; return o; };
/** 位置、方向、縮放 → 矩陣 */
export const trs = ([x, y, z], [a, b, c, d], s = 1) => { const [i, j, k] = Array.isArray(s) ? s : [s, s, s]; return new Float32Array([(1 - 2 * (b * b + c * c)) * i, 2 * (a * b + c * d) * i, 2 * (a * c - b * d) * i, 0, 2 * (a * b - c * d) * j, (1 - 2 * (a * a + c * c)) * j, 2 * (b * c + a * d) * j, 0, 2 * (a * c + b * d) * k, 2 * (b * c - a * d) * k, (1 - 2 * (a * a + b * b)) * k, 0, x, y, z, 1]); };

/** 積木 → 頂點。occ(i, j, k) 有沒有這一格；X、Y、Z 是每一格的邊界；paint(軸, 正負, 中心) 回傳 { col, uv? } */
export function voxels(occ, X, Y, Z, paint, out = []) {
  const B = [X, Y, Z], N = B.map((b) => b.length - 1), has = (c) => c.every((v, a) => v >= 0 && v < N[a]) && occ(...c);
  for (let i = 0; i < N[0]; i++) for (let j = 0; j < N[1]; j++) for (let k = 0; k < N[2]; k++) {
    const c = [i, j, k]; if (!has(c)) continue;
    for (let a = 0; a < 3; a++) for (const s of [1, -1]) {
      const f = [...c]; f[a] += s; if (has(f)) continue; const b = (a + 1) % 3, d = (a + 2) % 3, lo = c.map((v, q) => B[q][v]), hi = c.map((v, q) => B[q][v + 1]), lb = hi[b] - lo[b], ld = hi[d] - lo[d];
      const hard = (q, t) => { const m = [...c]; m[q] += t; if (!has(m)) return 1; m[a] += s; return has(m) ? 1 : 0; }, H = [hard(b, -1), hard(b, 1), hard(d, -1), hard(d, 1)], P = paint(a, s, c), n = [0, 0, 0]; n[a] = s;
      const V = (u, v) => { const p = []; p[a] = s > 0 ? hi[a] : lo[a]; p[b] = u ? hi[b] : lo[b]; p[d] = v ? hi[d] : lo[d]; const w = P.uv ? P.uv(p) : [-1, -1]; return [...p, ...n, ...P.col, H[0] ? u * lb : 9, H[1] ? (1 - u) * lb : 9, H[2] ? v * ld : 9, H[3] ? (1 - v) * ld : 9, ...w]; };
      const q = [V(0, 0), V(1, 0), V(1, 1), V(0, 1)]; for (const z of [0, 1, 2, 0, 2, 3]) out.push(...q[z]);
    }
  }
  return out;
}

const QUAD = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]], ID = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
export class GL3 {
  /** atlas：貼圖畫布（寬高要是 2 的次方） */
  constructor(cv, atlas) { this.cv = cv; this.atlas = atlas; this.make(); cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.g = null; }); cv.addEventListener('webglcontextrestored', () => this.make()); }
  make() { this.cur = null;
    const g = (this.g = this.cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' })); this.gen = (this.gen || 0) + 1; if (!g) return;
    const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(x)); g.attachShader(p, x); }
    ['p', 'n', 'c', 'e', 'u'].forEach((n, i) => g.bindAttribLocation(p, i, n)); g.linkProgram(p); g.useProgram(p); this.u = Object.fromEntries(['V', 'M', 'T', 'G', 'K', 'Y', 'A', 'Q'].map((n) => [n, g.getUniformLocation(p, n)])); for (let i = 0; i < 5; i++) g.enableVertexAttribArray(i);
    g.enable(g.DEPTH_TEST); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, this.atlas); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
  }
  size(w, h, d = Math.min(2, devicePixelRatio || 1)) { this.w = w; this.h = h; this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d); }
  clear() { const g = this.g; if (!g || g.isContextLost()) return false; g.viewport(0, 0, this.cv.width, this.cv.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); return true; }
  depth() { this.g.clear(this.g.DEPTH_BUFFER_BIT); }
  /** 設定鏡頭：畫面上的矩形 r，看得到寬 vw、高 vh 的範圍。回傳 1 單位是幾像素 */
  lens(r, vw, vh, up = 0.13, fov = 0.24) {
    const T = Math.tan(fov), as = r.w / r.h, D = Math.max(vh / 2 / T, vw / 2 / (T * as)), n = D - 8 > 0.5 ? D - 8 : 0.5, f = D + 12, c = Math.cos(up), s = Math.sin(up);
    const P = new Float32Array([1 / (T * as), 0, 0, 0, 0, 1 / T, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]), W = new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, -D, 1]), M = mm(P, W), kx = r.w / this.w, ky = r.h / this.h, ox = (2 * (r.x + r.w / 2)) / this.w - 1, oy = 1 - (2 * (r.y + r.h / 2)) / this.h;
    for (let q = 0; q < 4; q++) { M[q * 4] = M[q * 4] * kx + M[q * 4 + 3] * ox; M[q * 4 + 1] = M[q * 4 + 1] * ky + M[q * 4 + 3] * oy; } this.g.uniformMatrix4fv(this.u.V, false, M); return r.h / 2 / (D * T);
  }
  /** 之後的座標改用畫面像素：x 向右、y 向下、z 朝玩家（給碎片和特效用） */
  pix() { this.g.uniformMatrix4fv(this.u.V, false, new Float32Array([2 / this.w, 0, 0, 0, 0, -2 / this.h, 0, 0, 0, 0, -0.001, 0, -1, 1, 0, 1])); }
  /** 一次畫完所有小貼片（火花、煙、光暈）。每個：{ x, y, s 半徑, r 角度, sx、sy 拉長或壓扁, t 貼圖格 [欄, 列], c [r,g,b], a 濃度, add 是不是發光 } */
  sprites(L) {
    if (!L.length) return; const g = this.g, n = Math.min(L.length, 160), D = (this.sd ??= new Float32Array(160 * 90)); if (this.sg !== this.gen) { this.sg = this.gen; this.sb = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.sb); g.bufferData(g.ARRAY_BUFFER, D.byteLength, g.DYNAMIC_DRAW); } let o = 0;
    for (let i = 0; i < n; i++) { const p = L[i], cs = Math.cos(p.r || 0), sn = Math.sin(p.r || 0), X = p.s * (p.sx || 1), Y = p.s * (p.sy || 1), u = p.t[0] / 4, v = 1 - (p.t[1] + 1) / 4, a = p.a; for (const q of QUAD) { const x = q[0] * X, y = q[1] * Y; D[o] = p.x + x * cs - y * sn; D[o + 1] = p.y + x * sn + y * cs; D[o + 2] = 900; D[o + 3] = 0; D[o + 4] = 0; D[o + 5] = 1; D[o + 6] = p.c[0] * a; D[o + 7] = p.c[1] * a; D[o + 8] = p.c[2] * a; D[o + 9] = p.add ? 0 : a; D[o + 10] = D[o + 11] = D[o + 12] = 9; D[o + 13] = u + 0.002 + (q[0] + 1) * 0.123; D[o + 14] = v + 0.002 + (1 - q[1]) * 0.123; o += 15; } }
    this.pix(); g.disable(g.DEPTH_TEST); g.bindBuffer(g.ARRAY_BUFFER, this.sb); g.bufferSubData(g.ARRAY_BUFFER, 0, D.subarray(0, o)); this.cur = null; this.draw({ b: this.sb, n: n * 6 }, ID, { flat: 2 }); g.enable(g.DEPTH_TEST);
  }
  mesh(data) { const g = this.g, b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(data), g.STATIC_DRAW); return { b, n: data.length / 15 }; }
  free(m) { this.g?.deleteBuffer(m.b); }
  /** glow：[r, g, b, 強度]；k：線條粗細（物體縮小時跟著縮小才不會太細）；sym：圖案濃度 */
  draw(m, M, { glow, k = 1, sym = 1, a = 1, flat = 0 } = {}) {
    const g = this.g, u = this.u; if (this.cur !== m.b) { this.cur = m.b; g.bindBuffer(g.ARRAY_BUFFER, m.b); [[3, 0], [3, 12], [3, 24], [4, 36], [2, 52]].forEach(([n, o], i) => g.vertexAttribPointer(i, n, g.FLOAT, false, 60, o)); }
    g.uniformMatrix4fv(u.M, false, M); g.uniform4fv(u.G, glow || [0, 0, 0, 0]); g.uniform1f(u.K, k); g.uniform1f(u.Y, sym); g.uniform1f(u.A, a); g.uniform1f(u.Q, flat); g.drawArrays(g.TRIANGLES, 0, m.n);
  }
  close() { this.g?.getExtension('WEBGL_lose_context')?.loseContext(); this.g = null; }
}
/** 一張貼圖小方片，面向玩家 */
export const card = (u0, v0, u1, v1) => { const V = (x, y, u, v) => [x, y, 0, 0, 0, 1, 1, 1, 1, 9, 9, 9, 9, u, v], q = [V(-1, -1, u0, v0), V(1, -1, u1, v0), V(1, 1, u1, v1), V(-1, 1, u0, v1)]; return [0, 1, 2, 0, 2, 3].flatMap((i) => q[i]); };
