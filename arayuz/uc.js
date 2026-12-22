// 3B görünüm (WebGL2): hacim, kayan kesitler, profil çiti.
'use strict';
const M4 = {
  carp(a, b) { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; },
  bakis(fov, en, n, f) { const k = 1 / Math.tan(fov / 2); return new Float32Array([k / en, 0, 0, 0, 0, k, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); },
  bak(e, m) {                                                    // yukarı: +z
    const n = (v) => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, x_ = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nk = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const z = n([e[0] - m[0], e[1] - m[1], e[2] - m[2]]), x = n(x_([0, 0, 1], z)), y = x_(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -nk(x, e), -nk(y, e), -nk(z, e), 1]);
  },
};
const GL_ORTAK = `#version 300 es
precision highp float; precision highp sampler3D;`;
const GL_HACIM_V = `${GL_ORTAK} in vec3 a; uniform mat4 M; uniform vec3 boy; out vec3 q; void main(){ q=a; gl_Position=M*vec4((a.x-.5)*boy.x,(a.y-.5)*boy.y,(.5-a.z)*boy.z,1.); }`;
const GL_HACIM_F = `${GL_ORTAK}
in vec3 q; out vec4 r; uniform sampler3D V; uniform sampler2D L; uniform vec3 goz, boy, sinA, sinB; uniform float esik, yogun, adim;
vec2 al(vec3 p){ return texture(V,p.yxz).rg; }
float g(vec3 p){ vec2 s=al(p); return abs(s.r-.50196)*2.*s.g; }
float ras(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec3 d=q-goz, t1=(sinA-goz)/d, t2=(sinB-goz)/d, a=min(t1,t2), b=max(t1,t2);
  float s=max(max(a.x,a.y),max(a.z,0.)), e=min(b.x,min(b.y,b.z)); if(e<=s) discard;
  float uz=length(d*boy)*(e-s); int n=int(clamp(uz/adim,8.,420.)); float h=(e-s)/float(n), dt=uz/float(n);
  vec4 c=vec4(0); float t=s+h*ras(gl_FragCoord.xy); vec3 ip=normalize(d*boy);
  for(int i=0;i<n;i++){ vec3 p=goz+d*t; float v=g(p);
    if(v>esik){ float o=1.-exp(-yogun*dt*(.25+3.*(v-esik)/(1.-esik+.001)));
      vec3 k=vec3(.012); vec3 gr=vec3(g(p+vec3(k.x,0,0))-g(p-vec3(k.x,0,0)),g(p+vec3(0,k.y,0))-g(p-vec3(0,k.y,0)),-(g(p+vec3(0,0,k.z))-g(p-vec3(0,0,k.z))));
      float l=length(gr); vec3 N=l>1e-4?-gr/l:-ip; float is=.55+.45*abs(dot(N,normalize(vec3(.4,-.5,.8)))); 
      vec3 renk=texture(L,vec2(clamp((v-esik*.6)/(1.-esik*.6),0.,1.),.5)).rgb*is; c.rgb+=(1.-c.a)*o*renk; c.a+=(1.-c.a)*o; if(c.a>.985) break; }
    t+=h; }
  if(c.a<.004) discard; r=c; }`;
const GL_KESIT_V = `${GL_ORTAK} in vec3 a; uniform mat4 M; uniform vec3 boy; out vec3 q; void main(){ q=a; gl_Position=M*vec4((a.x-.5)*boy.x,(a.y-.5)*boy.y,(.5-a.z)*boy.z,1.); }`;
const GL_KESIT_F = `${GL_ORTAK} in vec3 q; out vec4 r; uniform sampler3D V; uniform sampler2D L; uniform float kaz, mutlak; void main(){ vec2 s=texture(V,q.yxz).rg; if(s.g<.5) discard; float v=(s.r-.50196)*kaz; v=mutlak>.5?abs(v)*2.:v+.5; r=vec4(texture(L,vec2(clamp(v,0.,1.),.5)).rgb,1.); }`;
const GL_CIT_V = `${GL_ORTAK} in vec3 a; in vec2 u; uniform mat4 M; uniform vec3 boy; out vec2 w; void main(){ w=u; gl_Position=M*vec4((a.x-.5)*boy.x,(a.y-.5)*boy.y,(.5-a.z)*boy.z,1.); }`;
const GL_CIT_F = `${GL_ORTAK} in vec2 w; out vec4 r; uniform sampler2D R, L; uniform float kaz, gizle; void main(){ float s=texture(R,w).r; if(s<.002||abs(s-.50196)*2.*kaz<gizle) discard; r=vec4(texture(L,vec2(clamp((s-.50196)*kaz+.5,0.,1.),.5)).rgb,1.); }`;
const GL_CIZ_F = `${GL_ORTAK} in vec3 q; out vec4 r; uniform vec4 renk; void main(){ r=renk; }`;

class Uc {
  constructor() {
    this.e = h('div.uc'); this.c = h('canvas', { tabindex: 0, 'aria-label': cev('3D view') }); this.et = h('div.etiketler'); this.e.append(this.c, this.et);
    Object.assign(this, { mod: 'hacim', denge: true, az: -.9, yuk: .55, uzk: null, esik: .3, yogun: 26, abarti: null, kesit: [.5, .5, .3], kaz: 1.6, gizle: .3, sinA: [0, 0, 0], sinB: [1, 1, 1], v: .1, renkH: 'kor', renkK: 'gri', kaba: 1, igne: [] });
    const g = this.g = this.c.getContext('webgl2', { antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
    if (!g) { this.e.append(h('p.bos', { style: { padding: '20px' } }, cev('WebGL2 could not be started on this computer; the 3D view is not available.'))); return; }
    const yap = (v, f, ad) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const q = g.createShader(t); g.shaderSource(q, s); g.compileShader(q); if (!g.getShaderParameter(q, g.COMPILE_STATUS)) throw new Error(ad + ': ' + g.getShaderInfoLog(q)); g.attachShader(p, q); } g.bindAttribLocation(p, 0, 'a'); g.bindAttribLocation(p, 1, 'u'); g.linkProgram(p); const U = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name; U[n] = g.getUniformLocation(p, n); } return { p, U }; };
    this.pH = yap(GL_HACIM_V, GL_HACIM_F, 'hacim'); this.pK = yap(GL_KESIT_V, GL_KESIT_F, 'kesit'); this.pC = yap(GL_CIT_V, GL_CIT_F, 'cit'); this.pI = yap(GL_KESIT_V, GL_CIZ_F, 'cizgi');
    this.bK = g.createBuffer(); this.luts = {}; this.cit = [];
    this.olay(); this.goz = new ResizeObserver(() => this.iste()); this.goz.observe(this.e);
  }
  iste() { if (!this.bek && this.g) this.bek = requestAnimationFrame(() => { this.bek = 0; this.ciz(); }); }
  lut(ad) {
    if (this.luts[ad]) return this.luts[ad]; const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, 256, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(lut(ad).buffer)); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b); return this.luts[ad] = t;
  }
  cerceve(x, y, t, birim) { this.x = x; this.y = y; this.t = t; this.birim = birim; }
  blok(b) {
    const g = this.g; if (!g) return; const [ny, nx, nt] = b.n, u = this.denge ? this.dengele(b) : b.v.v, k = new Uint8Array(u.length * 2); let isaretli = false;
    for (let i = 0; i < u.length; i++) { const a = u[i]; k[2 * i] = a || 128; k[2 * i + 1] = a ? 255 : 0; if (a && a < 124) isaretli = true; }
    if (this.tV) g.deleteTexture(this.tV); this.tV = g.createTexture(); g.bindTexture(g.TEXTURE_3D, this.tV); g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
    g.texImage3D(g.TEXTURE_3D, 0, g.RG8, ny, nx, nt, 0, g.RG, g.UNSIGNED_BYTE, k); for (const [a, c] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_R, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_3D, a, c);
    this.mutlak = !isaretli; this.cerceve(b.x, b.y, b.t, b.birim); this.iste();
  }
  dengele(b) {                                                   // yalnız görüntü: her derinliği kendi genlik düzeyine böler
    if (b._den) return b._den; const [ny, nx, nt] = b.n, u = b.v.v, y = new Uint8Array(u.length), n = ny * nx, S = [];
    for (let t = 0; t < nt; t++) { const H = new Uint32Array(128); let s = 0; for (let i = t * n; i < (t + 1) * n; i++) if (u[i]) { H[Math.min(127, Math.abs(u[i] - 128))]++; s++; } let k = s * .02, a = 127; while (a > 0 && (k -= H[a]) > 0) a--; S.push(Math.max(a, 1)); }
    for (let t = 0; t < nt; t++) { let o = 0, c = 0; for (let q = Math.max(0, t - 6); q <= Math.min(nt - 1, t + 6); q++) { o += S[q]; c++; } const k = 100 / Math.max(o / c, 1.5); for (let i = t * n; i < (t + 1) * n; i++) y[i] = u[i] ? sinirla(Math.round(128 + (u[i] - 128) * k), 1, 255) : 0; }
    return b._den = y;
  }
  citKoy(L) {
    const g = this.g; if (!g) return; this.cit.forEach(c => { g.deleteTexture(c.t); g.deleteBuffer(c.b); }); const tum = L.flatMap(q => q.t), t1 = Math.max(...tum), X = L.flatMap(q => q.gx), Y = L.flatMap(q => q.gy), sx = [Math.min(...X), Math.max(...X)], sy = [Math.min(...Y), Math.max(...Y)];
    if (sx[1] - sx[0] < .5) sx[1] += .5; if (sy[1] - sy[0] < .5) sy[1] += .5; this.citC = { x: sx, y: sy, t: [0, t1], birim: L[0].birim };
    this.cit = L.map(q => {
      const t = g.createTexture(), [ns, nx] = q.d.n; g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, g.R8, ns, nx, 0, g.RED, g.UNSIGNED_BYTE, q.d.v); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b);
      const v = []; q.gx.forEach((x, i) => { for (const w of [0, 1]) v.push((x - sx[0]) / (sx[1] - sx[0]), (q.gy[i] - sy[0]) / (sy[1] - sy[0]), (q.t[0] + w * (q.t[1] - q.t[0])) / t1, w, q.u[i]); });
      const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.STATIC_DRAW); return { t, b, n: v.length / 5, ad: q.ad, ac: true };
    }); this.iste();
  }
  der(t) { return this.birimC === 'ns' ? t * this.v / 2 : t; }
  ciz() {
    const g = this.g, r = this.e.getBoundingClientRect(); if (!r.width || !g) return; const C = this.mod === 'cit' ? this.citC : { x: this.x, y: this.y, t: this.t, birim: this.birim }; if (!C || !C.x) return; this.birimC = C.birim;
    const o = (window.devicePixelRatio || 1) * (this.mod === 'hacim' ? this.kaba : 1), W = Math.round(r.width * o), H = Math.round(r.height * o); if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; }
    const Lx = C.x[1] - C.x[0], Ly = C.y[1] - C.y[0], Lz0 = this.der(C.t[1] - C.t[0]); if (!this.abarti) this.abarti = +sinirla(.3 * Math.max(Lx, Ly) / Lz0, 1, 8).toFixed(1); const Lz = Lz0 * this.abarti, S = Math.max(Lx, Ly, Lz, .1), boy = [Lx / S, Ly / S, Lz / S].map(q => Math.max(q, .01)); if (!this.uzk) this.uzk = this.sigdir(boy, W / H);
    const ce = Math.cos(this.yuk), e = [Math.cos(this.az) * ce * this.uzk, Math.sin(this.az) * ce * this.uzk, Math.sin(this.yuk) * this.uzk], M = M4.carp(M4.bakis(.62, W / H, .05, 20), M4.bak(e, [0, 0, 0]));
    g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.enableVertexAttribArray(0);
    const kul = (p) => { g.useProgram(p.p); g.uniformMatrix4fv(p.U.M, false, M); g.uniform3fv(p.U.boy, boy); }, dolu = (V, tip) => { g.disableVertexAttribArray(1); g.bindBuffer(g.ARRAY_BUFFER, this.bK); g.bufferData(g.ARRAY_BUFFER, new Float32Array(V), g.DYNAMIC_DRAW); g.vertexAttribPointer(0, 3, g.FLOAT, false, 0, 0); g.drawArrays(tip, 0, V.length / 3); };
    kul(this.pI); g.uniform4f(this.pI.U.renk, .62, .72, .72, 1); const K = [[0, 0], [1, 0], [1, 1], [0, 1]], cz = []; K.forEach((a, i) => { const b = K[(i + 1) % 4]; for (const z of [0, 1]) cz.push(a[0], a[1], z, b[0], b[1], z); cz.push(a[0], a[1], 0, a[0], a[1], 1); }); dolu(cz, g.LINES);
    if (this.igne.length) { g.uniform4f(this.pI.U.renk, .88, .27, .18, 1); dolu(this.igne.flatMap(q => { const x = (q.x - C.x[0]) / Lx, y = (q.y - C.y[0]) / Ly; return [x, y, -.12 / boy[2] * .5, x, y, 1]; }), g.LINES); }
    if (this.mod === 'cit') { const p = this.pC; kul(p); g.uniform1f(p.U.kaz, this.kaz); g.uniform1f(p.U.gizle, this.gizle); g.uniform1i(p.U.R, 0); g.uniform1i(p.U.L, 1); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.lut(this.renkK)); g.activeTexture(g.TEXTURE0); g.enableVertexAttribArray(1); this.cit.filter(c => c.ac).forEach(c => { g.bindTexture(g.TEXTURE_2D, c.t); g.bindBuffer(g.ARRAY_BUFFER, c.b); g.vertexAttribPointer(0, 3, g.FLOAT, false, 20, 0); g.vertexAttribPointer(1, 2, g.FLOAT, false, 20, 12); g.drawArrays(g.TRIANGLE_STRIP, 0, c.n); }); g.disableVertexAttribArray(1); }
    else if (this.tV) {
      const p = this.mod === 'hacim' ? this.pH : this.pK; kul(p); g.uniform1i(p.U.V, 0); g.uniform1i(p.U.L, 1); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.lut(this.mod === 'hacim' ? this.renkH : this.renkK)); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_3D, this.tV);
      if (this.mod === 'kesit') { g.uniform1f(p.U.kaz, this.kaz); g.uniform1f(p.U.mutlak, this.mutlak ? 1 : 0); const [a, b, c] = this.kesit; const d = (f) => [f(0, 0), f(1, 0), f(1, 1), f(0, 0), f(1, 1), f(0, 1)].flat(); dolu([...d((u, w) => [a, u, w]), ...d((u, w) => [u, b, w]), ...d((u, w) => [u, w, c])], g.TRIANGLES);
        kul(this.pI); g.uniform4f(this.pI.U.renk, .95, .76, .19, 1); const y = f => [f(0, 0), f(1, 0), f(1, 0), f(1, 1), f(1, 1), f(0, 1), f(0, 1), f(0, 0)].flat(); dolu([...y((u, w) => [a, u, w]), ...y((u, w) => [u, b, w]), ...y((u, w) => [u, w, c])], g.LINES); }
      else { const goz = [e[0] / boy[0] + .5, e[1] / boy[1] + .5, .5 - e[2] / boy[2]]; g.uniform3fv(p.U.goz, goz); g.uniform3fv(p.U.sinA, this.sinA); g.uniform3fv(p.U.sinB, this.sinB); g.uniform1f(p.U.esik, this.esik); g.uniform1f(p.U.yogun, this.yogun); g.uniform1f(p.U.adim, this.kaba < 1 ? .011 : .0055); g.disable(g.DEPTH_TEST); dolu(this.kutu(goz), g.TRIANGLES); g.enable(g.DEPTH_TEST); }
    }
    this.etiketle(M, boy, C, r);
  }
  sigdir(boy, en) {                                              // kutunun ekrana sığdığı en yakın uzaklık
    for (let d = .7; d < 6; d *= 1.04) { const c = Math.cos(this.yuk), M = M4.carp(M4.bakis(.62, en, .05, 20), M4.bak([Math.cos(this.az) * c * d, Math.sin(this.az) * c * d, Math.sin(this.yuk) * d], [0, 0, 0])); let ok = true; for (let i = 0; i < 8 && ok; i++) { const p = [i & 1, i >> 1 & 1, i >> 2].map((q, j) => (q - .5) * boy[j]), q = [0, 1, 3].map(k => M[k] * p[0] + M[4 + k] * p[1] + M[8 + k] * p[2] + M[12 + k]); ok = q[2] > .1 && Math.abs(q[0] / q[2]) < .8 && Math.abs(q[1] / q[2]) < .8; } if (ok) return d; } return 6;
  }
  kutu(goz) {                                                    // göze arkası dönük yüzler (her ışın bir kez)
    const f = []; for (let i = 0; i < 3; i++) for (const s of [0, 1]) { const on = s ? goz[i] > 1 : goz[i] < 0; if (on) continue; const j = (i + 1) % 3, k = (i + 2) % 3, P = (a, b) => { const p = [0, 0, 0]; p[i] = s; p[j] = a; p[k] = b; return p; }; f.push(...P(0, 0), ...P(1, 0), ...P(1, 1), ...P(0, 0), ...P(1, 1), ...P(0, 1)); } return f;
  }
  etiketle(M, boy, C, r) {
    const Pr = p => { const x = (p[0] - .5) * boy[0], y = (p[1] - .5) * boy[1], z = (.5 - p[2]) * boy[2], q = [0, 1, 3].map(i => M[i] * x + M[4 + i] * y + M[8 + i] * z + M[12 + i]); return [(q[0] / q[2] + 1) / 2 * r.width, (1 - q[1] / q[2]) / 2 * r.height]; };
    const c = Math.cos(this.az) > 0 ? 1 : 0, s = Math.sin(this.az) > 0 ? 1 : 0, E = []; const Lx = C.x[1] - C.x[0], Ly = C.y[1] - C.y[0], Lz = this.der(C.t[1] - C.t[0]);
    const ek = (i, L, bas, f) => { const uz = Math.hypot(...[0, 1].map(k => Pr(f(1))[k] - Pr(f(0))[k])), a = adimSec(L, Math.max(uz, 40), 34); for (const v of cizgiler(bas, bas + L, a)) E.push([Pr(f((v - bas) / L)), Math.abs(bas) > 1e4 ? String(Math.round(v)).slice(-4) : adimYaz(v, a)]); };
    const d = .05 / boy[1], d2 = .05 / boy[0]; ek(0, Lx, C.x[0], u => [u, s ? 1 + d : -d, 1]); ek(1, Ly, C.y[0], u => [c ? 1 + d2 : -d2, u, 1]); ek(2, Lz, 0, u => [c ? 1 + d2 * .8 : -d2 * .8, s ? -d * .4 : 1 + d * .4, u]);
    E.push([Pr([.5, s ? 1 + 2.4 * d : -2.4 * d, 1]), 'x (m)'], [Pr([c ? 1 + 2.4 * d2 : -2.4 * d2, .5, 1]), 'y (m)']); const dz = Pr([c ? 1 + d2 * .8 : -d2 * .8, s ? -d * .4 : 1 + d * .4, 0]); E.push([[dz[0], dz[1] - 20], cev('Depth (m)')]);
    icerik(this.et, ...E.filter(q => isFinite(q[0][0])).map(([p, m]) => h('span', { style: { left: p[0].toFixed(1) + 'px', top: p[1].toFixed(1) + 'px' } }, m)));
  }
  olay() {
    let s = null; const c = this.c, kabaBit = () => { clearTimeout(this.kz); this.kz = setTimeout(() => { this.kaba = 1; this.iste(); }, 180); };
    c.addEventListener('pointerdown', e => { s = [e.clientX, e.clientY, this.az, this.yuk]; c.setPointerCapture(e.pointerId); c.style.cursor = 'grabbing'; });
    c.addEventListener('pointermove', e => { if (!s) return; this.uzk = this.uzk || 2; this.az = s[2] - (e.clientX - s[0]) * .008; this.yuk = sinirla(s[3] + (e.clientY - s[1]) * .008, -1.45, 1.5); this.kaba = .5; this.iste(); kabaBit(); });
    c.addEventListener('pointerup', () => { s = null; c.style.cursor = 'grab'; });
    c.addEventListener('wheel', e => { e.preventDefault(); this.uzk = sinirla((this.uzk || 2) * Math.exp(e.deltaY * .001), .6, 6); this.kaba = .5; this.iste(); kabaBit(); }, { passive: false });
    c.addEventListener('keydown', e => { const d = { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); this.az += d[0]; this.yuk = sinirla(this.yuk + d[1], -1.45, 1.5); this.iste(); } });
  }
  bakis(ad) { [this.az, this.yuk] = { ust: [-Math.PI / 2, 1.5], on: [-Math.PI / 2, .02], yan: [0, .02], egik: [-.9, .55] }[ad]; this.uzk = null; this.iste(); }
}
