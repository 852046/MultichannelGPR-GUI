// Çizim: renk skalaları, radargram (Kesit), spektrum, harita.
'use strict';
const SKALA = {                                                // +gpr/renk.m ile aynı duraklar
  gri: ['000000', 'ffffff'], griters: ['ffffff', '000000'],
  toprak: ['0f3d46', '5f9aa3', 'f3f1ea', 'c98b4e', '6b2f14'], kirmizimavi: ['17417f', '7fa8d0', 'f7f7f5', 'e58f6c', '99141f'],
  gley: ['f2f0e4', 'c9d8c5', '7fb0a4', '2c7f86', '0f4651', '07191f'], kor: ['10181a', '43324a', '8f3a4f', 'd95a34', 'f5b23c', 'fdf5cf'],
  viridis: ['440154', '3b528b', '21918c', '5ec962', 'fde725'], turbo: ['30123b', '4669e0', '28bbec', '32f197', 'a3fd3d', 'fdbb2c', 'f0650b', 'a81301', '7a0403'],
};
const SKALA_AD = { gri: 'Grey', griters: 'Grey, inverted', toprak: 'Earth', kirmizimavi: 'Red blue', gley: 'Gley', kor: 'Ember', viridis: 'Viridis', turbo: 'Turbo' };
const _lut = {};
function lut(ad) {
  if (_lut[ad]) return _lut[ad];
  const d = SKALA[ad].map(q => [0, 2, 4].map(i => parseInt(q.substr(i, 2), 16))), L = new Uint32Array(256), n = d.length - 1;
  for (let i = 0; i < 256; i++) {
    const u = i / 255 * n, a = Math.min(n - 1, Math.floor(u)), f = u - a, c = d[a].map((q, j) => Math.round(q + f * (d[a + 1][j] - q)));
    L[i] = (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0];
  }
  return _lut[ad] = L;
}
const skalaCss = ad => `linear-gradient(90deg,${SKALA[ad].map(q => '#' + q).join(',')})`;
const RENK = { murekkep: '#18282B', soluk: '#5B6F71', cizgi: '#A9B8B6', petrol: '#0F3D46', zemin: '#F3F6F5', kor: '#E0452F' };
const YAZI = (p, k = 400, g = 87) => `${k} ${p}px Bahnschrift, "Segoe UI", sans-serif`;

function adimSec(aralik, px, enAz = 60) {                       // eksen adımı: 1, 2, 5 x 10^n
  const h0 = aralik * enAz / Math.max(px, 1), b = 10 ** Math.floor(Math.log10(h0));
  return [1, 2, 5, 10].map(q => q * b).find(q => q >= h0) || 10 * b;
}
function* cizgiler(a, b, adim) { for (let v = Math.ceil(a / adim - 1e-9) * adim; v <= b + 1e-9; v += adim) yield Math.abs(v) < 1e-12 ? 0 : v; }
const adimYaz = (v, adim) => v.toFixed(Math.max(0, -Math.floor(Math.log10(adim) + 1e-9)));

// |genlik| dağılımından kırpma düzeyi
function kirpDuzeyi(m, yuzde) {
  if (!m._h) {
    let en = 0; const v = m.v, n = v.length, NAN = m.v instanceof Int16Array ? -32768 : null; let say = 0;
    for (let i = 0; i < n; i++) { const a = v[i]; if (a === NAN || a !== a) continue; const b = a < 0 ? -a : a; if (b > en) en = b; }
    const H = new Uint32Array(4096), c = en > 0 ? 4095 / en : 0;
    for (let i = 0; i < n; i++) { const a = v[i]; if (a === NAN || a !== a) continue; H[(a < 0 ? -a : a) * c | 0]++; say++; }
    m._h = { H, en, say };
  }
  const { H, en, say } = m._h; let kalan = say * yuzde / 100;
  for (let i = 4095; i >= 0; i--) { kalan -= H[i]; if (kalan < 0) return Math.max(en * (i + 1) / 4096, 1e-9); }
  return en || 1;
}
// Yalnız görüntü: her zaman örneğini kendi RMS düzeyine böler.
function satirDengesi(m) {
  if (m._d) return m._d;
  const [ns, nx] = m.n, r = new Float32Array(ns), v = m.v; let en = 0;
  for (let j = 0; j < nx; j++) for (let i = 0, p = j * ns; i < ns; i++, p++) if (v[p] !== -32768) r[i] += v[p] * v[p];
  const y = new Float32Array(ns);
  for (let i = 0; i < ns; i++) { let s = 0, n = 0; for (let q = Math.max(0, i - 7); q <= Math.min(ns - 1, i + 7); q++) { s += Math.sqrt(r[q] / nx); n++; } y[i] = s / n; en = Math.max(en, y[i]); }
  for (let i = 0; i < ns; i++) y[i] = 1 / Math.max(y[i], en * 1e-6 + 1e-9);
  return m._d = y;
}
function doku(m, ad, kirp, dengele) {                            // matris -> tuval (sütun = iz)
  const [ns, nx] = m.n, c = document.createElement('canvas'); c.width = nx; c.height = ns;
  const g = c.getContext('2d'), im = g.createImageData(nx, ns), P = new Uint32Array(im.data.buffer), L = lut(ad), v = m.v;
  const k = dengele ? satirDengesi(m) : null;
  let s = k ? 127.5 / 2.6 * (2 / Math.max(kirp, .5)) ** -.35 : 127.5 / kirpDuzeyi(m, kirp);
  for (let j = 0; j < nx; j++) for (let i = 0, p = j * ns, q = j; i < ns; i++, p++, q += nx) {
    const a = v[p]; if (a === -32768) continue;
    let r = 127.5 + a * s * (k ? k[i] : 1); P[q] = L[r < 0 ? 0 : r > 255 ? 255 : r | 0];
  }
  g.putImageData(im, 0, 0); return c;
}
function dokuKucuk(m, ad = 'gri') {                              // u8 (128 = sıfır)
  const [ns, nx] = m.n, c = document.createElement('canvas'); c.width = nx; c.height = ns;
  const g = c.getContext('2d'), im = g.createImageData(nx, ns), P = new Uint32Array(im.data.buffer), L = lut(ad);
  for (let j = 0; j < nx; j++) for (let i = 0; i < ns; i++) { const a = m.v[j * ns + i]; if (a) P[i * nx + j] = L[a]; }
  g.putImageData(im, 0, 0); return c;
}
function dokuHarita(m, ad, kirp) {                               // dilim matrisi (satır = y, alttan yukarı)
  const [ny, nx] = m.n, v = m.v, s = []; for (let i = 0; i < v.length; i++) if (v[i] !== -32768) s.push(v[i]);
  s.sort((a, b) => a - b); const q = p => s.length ? s[sinirla(Math.round(p / 100 * (s.length - 1)), 0, s.length - 1)] : 0;
  const a = q(kirp), b = Math.max(q(100 - kirp), a + 1e-9), c = document.createElement('canvas'); c.width = nx; c.height = ny;
  const g = c.getContext('2d'), im = g.createImageData(nx, ny), P = new Uint32Array(im.data.buffer), L = lut(ad);
  for (let j = 0; j < nx; j++) for (let i = 0; i < ny; i++) { const d = v[j * ny + i]; if (d === -32768) continue; P[(ny - 1 - i) * nx + j] = L[sinirla((d - a) / (b - a) * 255, 0, 255) | 0]; }
  g.putImageData(im, 0, 0); return { c, a: a * m.c, b: b * m.c };
}

// Boyutu izleyen tuval tabanı
class Tuval {
  constructor(sinif) {
    this.e = h('div.tuval' + (sinif ? '.' + sinif : '')); this.c = h('canvas', { tabindex: 0 }); this.e.append(this.c); this.g = this.c.getContext('2d'); this.w = this.y = 0;
    this.bek = 0; new ResizeObserver(() => this.boyut()).observe(this.e);
  }
  boyut() {
    const r = this.e.getBoundingClientRect(), o = window.devicePixelRatio || 1; if (!r.width || !r.height) return;
    this.w = r.width; this.y = r.height; this.o = o; this.c.width = Math.round(r.width * o); this.c.height = Math.round(r.height * o); this.ciz(true);
  }
  iste() { if (!this.bek) this.bek = requestAnimationFrame(() => { this.bek = 0; this.ciz(); }); }
  ciz(hemen) { if (!this.w) return; const g = this.g; g.setTransform(this.o, 0, 0, this.o, 0, 0); g.clearRect(0, 0, this.w, this.y); this.cizim(g); }
  yer(e) { const r = this.c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
}

class Kesit extends Tuval {
  // Radargram: yakınlaştırma, öncesi/sonrası perdesi, sürüklenen çizgiler, yanında imlecin izi.
  constructor(o = {}) {
    super('kesit'); Object.assign(this, { izGen: 0, ust: 30, alt: 10, sol: 50, sag: 52, A: null, B: null, gor: D.gor, mod: 'sonuc', perde: .5, tutamak: [], ustune: [], imlec: null, v: () => D.v }, o);
    this.gr = null; this.sur = null; this.olay();
  }
  get x0() { return this.sol; } get x1() { return this.w - this.sag - this.izGen; }
  get y0() { return this.ust; } get y1() { return this.y - this.alt; }
  veri(A, B, sifirla) {
    this.A = A; this.B = B; const s = this.ana(); if (!s) { this.gr = null; this.iste(); return; }
    const tam = this.tam(), g = this.gr;
    const imza = [tam.x0, tam.x1, tam.t1, s.birim].map(q => typeof q === 'number' ? q.toFixed(2) : q).join();
    if (sifirla || !g || this.imza !== imza) { this.gr = { ...tam }; this.imza = imza; }
    this.iste();
  }
  ana() { return this.mod === 'ham' ? this.A : this.B || this.A; }
  tam() { const s = this.ana(); return { x0: s.x[0], x1: s.x[1], t0: 0, t1: s.t[1] }; }
  // t ekseni ana verinin birimindedir; öteki veri gerekirse hızla çevrilir ve t0 kadar kaydırılır
  olcek(s) { const a = this.ana(); return s.birim === a.birim ? 1 : s.birim === 'ns' ? this.v() / 2 : 2 / this.v(); }
  X(x) { return this.x0 + (x - this.gr.x0) / (this.gr.x1 - this.gr.x0) * (this.x1 - this.x0); }
  T(t) { return this.y0 + (t - this.gr.t0) / (this.gr.t1 - this.gr.t0) * (this.y1 - this.y0); }
  xX(p) { return this.gr.x0 + (p - this.x0) / (this.x1 - this.x0) * (this.gr.x1 - this.gr.x0); }
  tT(p) { return this.gr.t0 + (p - this.y0) / (this.y1 - this.y0) * (this.gr.t1 - this.gr.t0); }
  kay(s) { return s === this.ana() ? 0 : (s.kayma || 0) * this.olcek(s); }
  dokuAl(s) {
    const m = s.d, a = [this.gor.renk, this.gor.kirp, this.gor.dengele].join(); if (m._a !== a) { m._doku = doku(m, this.gor.renk, this.gor.kirp, this.gor.dengele); m._a = a; } return m._doku;
  }
  resim(g, s, a, b) {                                            // s verisini [a,b] piksel aralığına çizer
    const c = this.dokuAl(s), k = this.olcek(s), kay = this.kay(s), nx = s.d.n[1], dx = (s.x[1] - s.x[0]) / Math.max(nx - 1, 1), dt = (s.t[1] - s.t[0]) / Math.max(s.d.n[0] - 1, 1);
    g.save(); g.beginPath(); g.rect(a, this.y0, b - a, this.y1 - this.y0); g.clip(); g.imageSmoothingQuality = 'high';
    const X0 = this.X(s.x[0] - dx / 2), X1 = this.X(s.x[1] + dx / 2), T0 = this.T((s.t[0] - dt / 2) * k - kay), T1 = this.T((s.t[1] + dt / 2) * k - kay);
    g.drawImage(c, X0, T0, X1 - X0, T1 - T0); g.restore();
  }
  izAl(s, x) { const nx = s.d.n[1], j = sinirla(Math.round((x - s.x[0]) / ((s.x[1] - s.x[0]) || 1) * (nx - 1)), 0, nx - 1), ns = s.d.n[0]; return s.d.v.subarray(j * ns, (j + 1) * ns); }
  genlik(s, x, t) { const iz = this.izAl(s, x), k = this.olcek(s), ns = s.d.n[0], i = Math.round(((t + this.kay(s)) / k - s.t[0]) / ((s.t[1] - s.t[0]) || 1) * (ns - 1)); const a = iz[i]; return a == null || a === -32768 ? null : a * s.d.c; }
  cizim(g) {
    const { x0, x1, y0, y1 } = this, s = this.gr && this.ana();
    g.fillStyle = '#E8EDEB'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (!s) return;
    const A = this.A, B = this.B || A, pp = x0 + this.perde * (x1 - x0);
    if (this.mod === 'perde' && A && B && A !== B) { this.resim(g, A, x0, pp); this.resim(g, B, pp, x1); }
    else this.resim(g, s, x0, x1);
    this.eksen(g, s);
    g.save(); g.beginPath(); g.rect(x0, y0 - 1, x1 - x0, y1 - y0 + 2); g.clip(); this.ustune.forEach(f => f(g, this)); g.restore();
    this.tutamak.forEach(q => this.tutCiz(g, q));
    if (this.mod === 'perde' && A && B && A !== B) {
      g.fillStyle = RENK.petrol; g.fillRect(pp - 1, y0, 2, y1 - y0);
      g.beginPath(); g.roundRect(pp - 13, (y0 + y1) / 2 - 15, 26, 30, 5); g.fill(); g.fillStyle = '#fff';
      for (const q of [-4, 0, 4]) g.fillRect(pp + q - .75, (y0 + y1) / 2 - 6, 1.5, 12);
      this.rozet(g, this.adA || cev('Raw'), pp - 12, y1 - 22, 'right'); this.rozet(g, this.adB || cev('Result'), pp + 12, y1 - 22, 'left');
    }
    if (this.imlec && !this.sur) {
      const [x, t] = this.imlec; g.strokeStyle = 'rgba(224,69,47,.75)'; g.lineWidth = 1; g.beginPath();
      g.moveTo(this.X(x), y0); g.lineTo(this.X(x), y1); if (t != null) { g.moveTo(x0, this.T(t)); g.lineTo(x1 + (this.izGen ? this.sag + this.izGen - 8 : 0), this.T(t)); } g.stroke();
    }
    if (this.izGen) this.izCiz(g);
  }
  rozet(g, m, x, y, hiza) { g.font = YAZI(12, 600); const w = g.measureText(m).width + 14; g.fillStyle = 'rgba(15,61,70,.9)'; g.beginPath(); g.roundRect(hiza === 'right' ? x - w : x, y - 11, w, 22, 4); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(m, (hiza === 'right' ? x - w : x) + 7, y + 1); }
  eksen(g, s) {
    const { x0, x1, y0, y1, gr } = this; g.strokeStyle = RENK.murekkep; g.fillStyle = RENK.murekkep; g.lineWidth = 1; g.font = YAZI(12); g.textBaseline = 'middle';
    const ax = adimSec(gr.x1 - gr.x0, x1 - x0, 70), at = adimSec(gr.t1 - gr.t0, y1 - y0, 42); g.beginPath();
    g.textAlign = 'center'; for (const v of cizgiler(gr.x0, gr.x1, ax)) { const p = Math.round(this.X(v)) + .5; g.moveTo(p, y0 - 6); g.lineTo(p, y0); g.fillText(adimYaz(v, ax), p, y0 - 15); }
    g.textAlign = 'right'; for (const v of cizgiler(gr.t0, gr.t1, at)) { const p = Math.round(this.T(v)) + .5; g.moveTo(x0 - 6, p); g.lineTo(x0, p); g.fillText(isFinite(s.kot) && s.kot != null ? yaz(s.kot - v, 2) : adimYaz(v, at), x0 - 9, p); }
    const ns = s.birim === 'ns', k = ns ? this.v() / 2 : 2 / this.v(), a2 = adimSec((gr.t1 - gr.t0) * k, y1 - y0, 42);   // sağda derinlik (ya da zaman)
    g.textAlign = 'left'; for (const v of cizgiler(gr.t0 * k, gr.t1 * k, a2)) { const p = Math.round(this.T(v / k)) + .5; if (p < y0 - 1 || p > y1 + 1) continue; g.moveTo(x1, p); g.lineTo(x1 + 6, p); g.fillText(adimYaz(v, a2), x1 + 9, p); }
    g.stroke(); g.fillStyle = RENK.soluk; g.textAlign = 'right'; g.fillText(ns ? 'ns' : isFinite(s.kot) && s.kot != null ? cev('elev.') : 'm', x0 - 9, y0 - 15); g.textAlign = 'left'; g.fillText(ns ? 'm' : 'ns', x1 + 9, y0 - 15);
  }
  izCiz(g) {                                                     // imlecin izi, zaman ekseniyle hizalı
    const a = this.x1 + this.sag + 4, b = this.w - 8, o = (a + b) / 2, yr = (b - a) / 2, { y0, y1 } = this, x = this.imlec ? this.imlec[0] : (this.gr.x0 + this.gr.x1) / 2;
    g.fillStyle = '#fff'; g.fillRect(a, y0, b - a, y1 - y0); g.strokeStyle = RENK.cizgi; g.beginPath(); g.moveTo(o, y0); g.lineTo(o, y1); g.stroke();
    g.save(); g.beginPath(); g.rect(a, y0, b - a, y1 - y0); g.clip();
    const ciz = (s, renk, kal, dolgu) => {
      const iz = this.izAl(s, x), k = this.olcek(s), ns = iz.length, kay = this.kay(s); let en = 0;
      const T = i => (s.t[0] + (s.t[1] - s.t[0]) * i / (ns - 1)) * k - kay;
      for (let i = 0; i < ns; i++) { const t = T(i); if (t >= this.gr.t0 && t <= this.gr.t1 && iz[i] !== -32768) en = Math.max(en, Math.abs(iz[i])); } if (!en) return;
      const P = []; for (let i = 0; i < ns; i++) if (iz[i] !== -32768) P.push([o + iz[i] / en * yr * .94, this.T(T(i))]);
      if (dolgu) { g.fillStyle = dolgu; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(Math.max(o, p[0]), p[1]) : g.moveTo(o, p[1])); if (P.length) g.lineTo(o, P[P.length - 1][1]); g.fill(); }
      g.strokeStyle = renk; g.lineWidth = kal; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
    };
    if (this.mod !== 'ham' && this.A && this.B && this.A !== this.B) ciz(this.A, 'rgba(91,111,113,.55)', 1); ciz(this.ana(), RENK.petrol, 1.3, 'rgba(15,61,70,.85)');
    g.restore(); g.fillStyle = RENK.soluk; g.font = YAZI(12); g.textAlign = 'center'; g.fillText(this.imlec ? `x = ${x.toFixed(2)} m` : cev('Middle trace'), o, y0 - 15);
    if (this.egri) this.egriCiz(g, a, b);
  }
  // --- kazanç eğrisi: noktalar izin üstünde yatay sürüklenir (dB)
  egriYer(a, b) { const n = this.egri.g.length, s = this.ana(), t1 = Math.max(s.t[1], s.tTam || 0), en = Math.max(60, ...this.egri.g.map(Math.abs)) * 1.12, en0 = Math.min(0, ...this.egri.g) * 1.12; this.egri.X = v => a + 6 + (v - en0) / (en - en0) * (b - a - 12); this.egri.V = p => en0 + (p - a - 6) / (b - a - 12) * (en - en0); return this.egri.g.map((v, i) => [this.egri.X(v), Math.min(this.T(t1 * i / (n - 1)), Math.max(this.y1 - 3, this.T(s.t[1])))]); }
  egriCiz(g, a, b) {
    const P = this.egri.P = this.egriYer(a, b); g.strokeStyle = KAT.genlik.renk; g.lineWidth = 2.5; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke();
    P.forEach((p, i) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(p[0], p[1], 6, 0, 7); g.fill(); g.stroke(); g.font = YAZI(12, 600); g.fillStyle = KAT.genlik.yazi; g.textAlign = p[0] > (a + b) / 2 ? 'right' : 'left'; g.fillText(yaz(this.egri.g[i], 0), p[0] + (p[0] > (a + b) / 2 ? -11 : 11), sinirla(p[1], this.y0 + 9, this.y1 - 9)); });
  }
  tutCiz(g, q) {
    if (q.tip === 'cizgi') {
      const p = this.T(q.t); if (p < this.y0 - 2 || p > this.y1 + 2) return;
      g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(this.x0, p); g.lineTo(this.x1, p); g.stroke(); g.strokeStyle = q.renk; g.lineWidth = 2; g.stroke();
      if (q.golge) { g.fillStyle = 'rgba(232,237,235,.62)'; q.golge === 'ust' ? g.fillRect(this.x0, this.y0, this.x1 - this.x0, Math.max(0, p - this.y0 - 1)) : g.fillRect(this.x0, p + 1, this.x1 - this.x0, Math.max(0, this.y1 - p - 1)); }
      g.font = YAZI(13, 600); const m = q.etiket(q.t), w = g.measureText(m).width + 16; g.fillStyle = q.renk; g.beginPath(); g.roundRect(this.x0 + 10, p - 12, w, 24, 4); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(m, this.x0 + 18, p + 1);
    } else if (q.tip === 'bant') {
      const a = this.T(q.bas), b = this.T(q.son); g.save(); g.beginPath(); g.rect(this.x0, this.y0, this.x1 - this.x0, this.y1 - this.y0); g.clip();
      g.fillStyle = q.renk + '38'; g.fillRect(this.x0, a, this.x1 - this.x0, b - a); g.strokeStyle = q.renk; g.lineWidth = 2; g.beginPath(); g.moveTo(this.x0, a); g.lineTo(this.x1, a); g.moveTo(this.x0, b); g.lineTo(this.x1, b); g.stroke();
      g.font = YAZI(12, 600); const m = q.ad, w = g.measureText(m).width + 14; g.fillStyle = q.renk; g.beginPath(); g.roundRect(this.x0 + 8, (a + b) / 2 - 10, w, 20, 4); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(m, this.x0 + 15, (a + b) / 2 + 1); g.restore();
    } else if (q.tip === 'nokta') {
      const p = [this.X(q.x), this.T(q.t)]; g.fillStyle = '#fff'; g.strokeStyle = q.renk; g.lineWidth = 3; g.beginPath(); g.arc(p[0], p[1], 7, 0, 7); g.fill(); g.stroke();
    }
  }
  tutBul(px, py) {
    if (this.egri && this.egri.P) { const i = this.egri.P.findIndex(p => Math.hypot(p[0] - px, p[1] - py) < 13); if (i >= 0) return { tip: 'egri', i }; }
    if (px > this.x1 + 4) return null;
    if (this.mod === 'perde' && this.A !== this.B && Math.abs(px - this.x0 - this.perde * (this.x1 - this.x0)) < 13) return { tip: 'perde' };
    for (const q of [...this.tutamak].reverse()) {
      if (q.tip === 'nokta' && Math.hypot(this.X(q.x) - px, this.T(q.t) - py) < 13) return { tip: 'nokta', q };
      if (q.tip === 'cizgi' && Math.abs(this.T(q.t) - py) < 11) return { tip: 'cizgi', q };
      if (q.tip === 'bant') { const a = this.T(q.bas), b = this.T(q.son); if (Math.abs(py - a) < 6) return { tip: 'bant', q, uc: 'bas' }; if (Math.abs(py - b) < 6) return { tip: 'bant', q, uc: 'son' }; if (py > a && py < b && px < this.x0 + 130) return { tip: 'bant', q, uc: 'hep', d: this.tT(py) - q.bas }; }
    }
    return null;
  }
  olay() {
    const c = this.c;
    c.addEventListener('pointermove', e => {
      if (!this.gr) return; const [px, py] = this.yer(e);
      if (this.sur) { this.surukle(px, py, e); return; }
      const t = this.tutBul(px, py); c.style.cursor = !t ? 'crosshair' : { perde: 'ew-resize', egri: 'ew-resize', cizgi: 'ns-resize', bant: t.uc === 'hep' ? 'grab' : 'ns-resize', nokta: 'grab' }[t.tip];
      if (px >= this.x0 && px <= this.w && py >= this.y0 && py <= this.y1) { this.imlec = [sinirla(this.xX(Math.min(px, this.x1)), this.gr.x0, this.gr.x1), this.tT(py)]; if (px > this.x1) this.imlec[0] = this.sonX ?? this.imlec[0]; this.sonX = this.imlec[0]; this.oku && this.oku(this.imlec[0], this.imlec[1]); this.iste(); }
    });
    c.addEventListener('pointerleave', () => { if (!this.sur) { this.oku && this.oku(null); if (this.imlec) { this.imlec = [this.imlec[0], null]; this.iste(); } } });
    c.addEventListener('pointerdown', e => {
      if (!this.gr || e.button) return; const [px, py] = this.yer(e), t = this.tutBul(px, py); c.setPointerCapture(e.pointerId); this.sur = t || { tip: 'kaydir', px, py, g: { ...this.gr }, oldu: false }; e.preventDefault(); c.focus({ preventScroll: true });
    });
    const birak = e => {
      const s = this.sur; if (!s) return; this.sur = null; const [px, py] = this.yer(e);
      if (s.tip === 'kaydir' && !s.oldu) { if (px >= this.x0 && px <= this.x1 && this.tikla) this.tikla(this.xX(px), this.tT(py)); }
      else if (s.tip === 'egri') this.egri.on(this.egri.g, true); else if (s.q && s.q.on) s.q.on(s.q, true); this.iste();
    };
    c.addEventListener('pointerup', birak); c.addEventListener('pointercancel', () => { this.sur = null; });
    c.addEventListener('wheel', e => { if (!this.gr) return; e.preventDefault(); const [px, py] = this.yer(e), k = Math.exp(sinirla(e.deltaY, -120, 120) * .0022), g = this.gr, m = this.tam(); if (!e.altKey) this.eksenYak(g, 'x0', 'x1', this.xX(sinirla(px, this.x0, this.x1)), k, m); if (!e.shiftKey) this.eksenYak(g, 't0', 't1', this.tT(sinirla(py, this.y0, this.y1)), k, m); this.iste(); }, { passive: false });
    c.addEventListener('dblclick', e => { const [px, py] = this.yer(e); if (this.gr && !this.tutBul(px, py)) { this.gr = this.tam(); this.iste(); } });
  }
  eksenYak(g, a, b, o, k, m) { const en = Math.min((g[b] - g[a]) * k, m[b] - m[a]), az = (m[b] - m[a]) / 200, w = Math.max(en, az), r = (o - g[a]) / (g[b] - g[a]); g[a] = sinirla(o - r * w, m[a], m[b] - w); g[b] = g[a] + w; }
  surukle(px, py) {
    const s = this.sur, t = sinirla(this.tT(py), 0, this.tam().t1);
    if (s.tip === 'perde') this.perde = sinirla((px - this.x0) / (this.x1 - this.x0), .02, .98), this.perdeOldu && this.perdeOldu(this.perde);
    else if (s.tip === 'cizgi') { s.q.t = t; s.q.on(s.q, false); }
    else if (s.tip === 'nokta') { s.q.x = this.xX(sinirla(px, this.x0, this.x1)); s.q.t = Math.max(t, .1); s.q.on(s.q, false); }
    else if (s.tip === 'bant') { const q = s.q, en = q.enAz || .2; if (s.uc === 'bas') q.bas = Math.min(t, q.son - en); else if (s.uc === 'son') q.son = Math.max(t, q.bas + en); else { const w = q.son - q.bas; q.bas = sinirla(t - s.d, 0, this.tam().t1 - w); q.son = q.bas + w; } q.on(q, false); }
    else if (s.tip === 'egri') { this.egri.g[s.i] = Math.round(sinirla(this.egri.V(px), -100, 150)); this.egri.on(this.egri.g, false); }
    else { const g = s.g, m = this.tam(), dx = -(px - s.px) / (this.x1 - this.x0) * (g.x1 - g.x0), dt = -(py - s.py) / (this.y1 - this.y0) * (g.t1 - g.t0); if (Math.hypot(px - s.px, py - s.py) > 4) s.oldu = true; if (s.oldu) { const w = g.x1 - g.x0, y = g.t1 - g.t0; this.gr.x0 = sinirla(g.x0 + dx, m.x0, m.x1 - w); this.gr.x1 = this.gr.x0 + w; this.gr.t0 = sinirla(g.t0 + dt, m.t0, m.t1 - y); this.gr.t1 = this.gr.t0 + y; } }
    this.iste();
  }
}

class Spektrum extends Tuval {
  // Genlik spektrumu; bant sınırları sürüklenir.
  constructor() { super('spektrum'); this.A = this.B = null; this.bant = null; this.sur = null; this.olay(); }
  get x0() { return 14; } get x1() { return this.w - 14; }
  X(f) { return this.x0 + f / this.fm * (this.x1 - this.x0); }
  veri(A, B) { this.A = A && A.f ? A : null; this.B = B && B.f ? B : null; this.iste(); }
  cizim(g) {
    const s = this.A || this.B; if (!s) { g.fillStyle = RENK.soluk; g.font = YAZI(13); g.textAlign = 'center'; g.fillText(cev('No frequency spectrum on a depth axis.'), this.w / 2, this.y / 2); return; }
    const y0 = 8, y1 = this.y - 22; let fm = 0; for (const q of [this.A, this.B]) if (q) { const en = Math.max(...q.g.v); q.en = en; for (let i = q.f.v.length - 1; i >= 0; i--) if (q.g.v[i] > en * .06) { fm = Math.max(fm, q.f.v[i]); break; } }
    if (this.bant) fm = Math.max(fm, this.bant.b * 1.5); if (!this.sur) this.fm = Math.min(Math.max(fm * 1.08, 50), s.f.v[s.f.v.length - 1]);
    const ciz = (q, dolgu, cizgi) => { g.beginPath(); g.moveTo(this.x0, y1); for (let i = 0; i < q.f.v.length && q.f.v[i] <= this.fm; i++) g.lineTo(this.X(q.f.v[i]), y1 - q.g.v[i] / q.en * (y1 - y0)); if (dolgu) { g.lineTo(this.x1, y1); g.fillStyle = dolgu; g.fill(); } if (cizgi) { g.strokeStyle = cizgi; g.lineWidth = 1.800; g.stroke(); } };
    if (this.bant) { g.fillStyle = 'rgba(111,184,74,.20)'; g.fillRect(this.X(this.bant.a), y0, this.X(this.bant.b) - this.X(this.bant.a), y1 - y0); }
    if (this.A) ciz(this.A, '#C3CFCD'); if (this.B && this.B !== this.A) ciz(this.B, null, RENK.petrol);
    g.strokeStyle = RENK.murekkep; g.fillStyle = RENK.murekkep; g.lineWidth = 1; g.font = YAZI(12); g.textAlign = 'center'; g.textBaseline = 'middle'; g.beginPath(); g.moveTo(this.x0, y1 + .5); g.lineTo(this.x1, y1 + .5); const a = adimSec(this.fm, this.x1 - this.x0, 62);
    for (const v of cizgiler(0, this.fm, a)) { const p = Math.round(this.X(v)) + .5; g.moveTo(p, y1); g.lineTo(p, y1 + 5); g.fillText(v + a > this.fm ? v + ' MHz' : v, Math.min(p, this.x1 - 18), y1 + 14); } g.stroke();
    if (this.bant) for (const k of ['a', 'b']) { const p = this.X(this.bant[k]); g.fillStyle = KAT.frekans.yazi; g.fillRect(p - 1, y0, 2, y1 - y0); g.beginPath(); g.roundRect(p - 5, y0 + 6, 10, 22, 3); g.fill(); g.font = YAZI(12, 600); g.textAlign = k === 'a' ? 'right' : 'left'; g.fillText(yaz(this.bant[k], 0), p + (k === 'a' ? -9 : 9), y0 + 17); }
  }
  olay() {
    const uc = e => { const [x, y] = this.yer(e); return this.bant && y < this.y - 18 ? ['a', 'b'].find(k => Math.abs(this.X(this.bant[k]) - x) < 11) : null; };
    this.c.addEventListener('pointermove', e => { if (this.sur) { const [x] = this.yer(e), f = Math.round((x - this.x0) / (this.x1 - this.x0) * this.fm / 5) * 5; this.bant[this.sur] = this.sur === 'a' ? sinirla(f, 5, this.bant.b - 10) : Math.max(f, this.bant.a + 10); this.bant.on(this.bant, false); this.iste(); } else this.c.style.cursor = uc(e) ? 'ew-resize' : 'default'; });
    this.c.addEventListener('pointerdown', e => { this.sur = uc(e); if (this.sur) this.c.setPointerCapture(e.pointerId); });
    this.c.addEventListener('pointerup', () => { if (this.sur) { this.sur = null; this.bant.on(this.bant, true); this.iste(); } });
  }
}

class Harita extends Tuval {
  // Yatay düzlem: dilim görüntüsü, profil hatları, işaretler. Eşit ölçek.
  constructor(o = {}) { super('harita'); Object.assign(this, { pay: [44, 10, 12, 28], res: null, hatlar: null, secili: null, isaret: null, imlecX: null, altYazi: null }, o); this.olay(); }
  sinir(x, y) { this.sx = x; this.sy = y; this.iste(); }
  dilim(m, x, y) { this.m = m; this.res = m ? dokuHarita(m, this.gor().renkDilim, this.gor().kirpDilim) : null; if (m) this.mx = [x, y]; this.iste(); }
  gor() { return D.gor; }
  olcek() { const [l, u, r, a] = this.pay, W = this.w - l - r, H = this.y - u - a, X = Math.max(this.sx[1] - this.sx[0], .5), Y = Math.max(this.sy[1] - this.sy[0], .5), k = Math.min(W / X, H / Y); return { k, x: l + (this.ortala ? (W - k * X) / 2 : 0), y: u + (H - k * Y) / 2 + k * Y }; }
  P(x, y) { return [this.o_.x + (x - this.sx[0]) * this.o_.k, this.o_.y - (y - this.sy[0]) * this.o_.k]; }
  G(px, py) { return [this.sx[0] + (px - this.o_.x) / this.o_.k, this.sy[0] + (this.o_.y - py) / this.o_.k]; }
  cizim(g) {
    if (!this.sx) return; this.o_ = this.olcek(); const [ax, ay] = this.P(this.sx[0], this.sy[1]), [bx, by] = this.P(this.sx[1], this.sy[0]);
    g.fillStyle = '#E8EDEB'; g.fillRect(ax, ay, bx - ax, by - ay);
    if (this.res) { const [x, y] = this.mx, [nx, ny] = [this.m.n[1], this.m.n[0]], dx = (x[1] - x[0]) / Math.max(nx - 1, 1) / 2, dy = (y[1] - y[0]) / Math.max(ny - 1, 1) / 2, a = this.P(x[0] - dx, y[1] + dy), b = this.P(x[1] + dx, y[0] - dy); g.save(); g.beginPath(); g.rect(ax, ay, bx - ax, by - ay); g.clip(); g.imageSmoothingEnabled = this.yumusak !== false; g.imageSmoothingQuality = 'high'; g.drawImage(this.res.c, a[0], a[1], b[0] - a[0], b[1] - a[1]); g.restore(); }
    g.font = YAZI(12); g.fillStyle = g.strokeStyle = RENK.murekkep; g.lineWidth = 1; g.textBaseline = 'middle'; g.beginPath();
    const s = adimSec(this.sx[1] - this.sx[0], bx - ax, 60), sy = adimSec(this.sy[1] - this.sy[0], by - ay, 26); g.textAlign = 'center'; const buyuk = Math.abs(this.sx[0]) > 1e4;
    for (const v of cizgiler(this.sx[0], this.sx[1], s)) { const p = Math.round(this.P(v, 0)[0]) + .5; g.moveTo(p, by); g.lineTo(p, by + 5); g.fillText(buyuk ? v.toFixed(0).slice(-5) : adimYaz(v, s), p, by + 14); }
    g.textAlign = 'right'; for (const v of cizgiler(this.sy[0], this.sy[1], sy)) { const p = Math.round(this.P(0, v)[1]) + .5; g.moveTo(ax - 5, p); g.lineTo(ax, p); g.fillText(Math.abs(this.sy[0]) > 1e4 ? v.toFixed(0).slice(-5) : adimYaz(v, sy), ax - 8, p); } g.stroke();
    if (this.hatlar) this.hatlar.forEach((L, i) => { const b = this.vurgu === i, c = this.secili === i; if (this.res && !b && !c) return; g.strokeStyle = c ? RENK.kor : b ? RENK.petrol : 'rgba(15,61,70,.55)'; g.lineWidth = c ? 2.5 : b ? 2.5 : 1.4; g.beginPath(); L.x.forEach((x, j) => { const p = this.P(x, L.y[j]); j ? g.lineTo(...p) : g.moveTo(...p); }); g.stroke();
      if (!this.res) { const p = this.P(L.x[0], L.y[0]); g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(p[0], p[1], c ? 4.5 : 3, 0, 7); g.fill(); } });
    if (this.isaret) this.isaret().forEach((q, i) => { const p = this.P(q.x, q.y); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(p[0], p[1], 9, 0, 7); g.stroke(); g.strokeStyle = RENK.kor; g.lineWidth = 2.2; g.stroke(); g.font = YAZI(13, 700); g.textAlign = 'left'; g.lineWidth = 3.5; g.strokeStyle = '#fff'; g.strokeText(i + 1, p[0] + 13, p[1] + 1); g.fillStyle = '#B4301D'; g.fillText(i + 1, p[0] + 13, p[1] + 1); });
    if (this.nokta) { const p = this.P(...this.nokta); g.strokeStyle = 'rgba(224,69,47,.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(p[0], ay); g.lineTo(p[0], by); g.moveTo(ax, p[1]); g.lineTo(bx, p[1]); g.stroke(); }
  }
  deger(x, y) { if (!this.m) return null; const [X, Y] = this.mx, [ny, nx] = this.m.n, j = Math.round((x - X[0]) / (X[1] - X[0]) * (nx - 1)), i = Math.round((y - Y[0]) / (Y[1] - Y[0]) * (ny - 1)); if (i < 0 || j < 0 || i >= ny || j >= nx) return null; const a = this.m.v[j * ny + i]; return a === -32768 ? null : a * this.m.c; }
  icinde(x, y) { return x >= this.sx[0] - .3 && x <= this.sx[1] + .3 && y >= this.sy[0] - .3 && y <= this.sy[1] + .3; }
  hatBul(x, y) { let en = 1e9, k = -1; (this.hatlar || []).forEach((L, i) => { for (let j = 0; j < L.x.length; j++) { const j2 = Math.min(j + 1, L.x.length - 1), dx = L.x[j2] - L.x[j], dy = L.y[j2] - L.y[j], u = sinirla(((x - L.x[j]) * dx + (y - L.y[j]) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(L.x[j] + u * dx - x, L.y[j] + u * dy - y); if (d < en) { en = d; k = i; } } }); return k; }
  olay() {
    this.c.addEventListener('pointermove', e => { if (!this.o_) return; const [x, y] = this.G(...this.yer(e)); if (!this.icinde(x, y)) { this.uzak && this.uzak(); return; } this.uzerinde && this.uzerinde(x, y, this.hatBul(x, y)); this.iste(); });
    this.c.addEventListener('pointerleave', () => { this.uzak && this.uzak(); this.iste(); });
    this.c.addEventListener('click', e => { if (!this.o_) return; const [x, y] = this.G(...this.yer(e)); if (this.icinde(x, y) && this.tikla) this.tikla(x, y, this.hatBul(x, y)); });
  }
}
function izCizgisi(m, j, renk, w = 116, y = 30) {                // karot katmanının yanındaki küçük iz
  const c = h('canvas.miniz'), o = window.devicePixelRatio || 1; c.width = w * o; c.height = y * o; c.style.width = w + 'px'; c.style.height = y + 'px'; miniz(c, m, j, renk); return c;
}
function miniz(c, m, u, renk) {
  const g = c.getContext('2d'), o = window.devicePixelRatio || 1, w = c.width / o, y = c.height / o; g.setTransform(o, 0, 0, o, 0, 0); g.clearRect(0, 0, w, y); if (!m) return;
  const [ns, nx] = m.n, j = sinirla(Math.round(u * (nx - 1)), 0, nx - 1), P = []; for (let i = 0; i < ns; i++) P.push([i / (ns - 1) * w, y / 2 - (m.v[j * ns + i] - 128) / 127 * (y / 2 - 1)]);
  g.fillStyle = renk; g.globalAlpha = .55; g.beginPath(); g.moveTo(0, y / 2); P.forEach(p => g.lineTo(p[0], Math.min(p[1], y / 2))); g.lineTo(w, y / 2); g.fill(); g.globalAlpha = 1;
  g.strokeStyle = RENK.murekkep; g.lineWidth = 1; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke();
}
