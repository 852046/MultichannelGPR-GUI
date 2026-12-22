// Açılış: boş ekran. Sağda canlı bir kesit; anten fareyi izler, gömülü nesneler sürüklenir.
'use strict';
class Sahne {
  constructor() {
    this.e = h('div.sahne'); this.c = h('canvas', { 'aria-hidden': 'true' }); this.e.append(this.c); this.g = this.c.getContext('2d');
    this.G = 7; this.Z = 2.2; this.T = 44; this.N = 210; this.S = 200; this.v = .1; this.a = 0; this.gorulen = new Uint8Array(this.N); this.kol = new Float32Array(this.N * this.S);
    this.nes = [{ x: 1.9, z: .75, r: .15, tur: 'boru', g: 1 }, { x: 4.1, z: 1.2, r: .27, tur: 'bosluk', g: 1.25 }, { x: 5.9, z: .55, r: .11, tur: 'tas', g: .7 }];
    this.im = document.createElement('canvas'); this.im.width = this.N; this.im.height = this.S; this.hepsi(); this.olay(); new ResizeObserver(() => this.boyut()).observe(this.e);
    this.azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches; if (this.azHareket) { this.gorulen.fill(1); this.a = 3.2; } else { this.t0 = performance.now(); this.sur = true; requestAnimationFrame(t => this.kare(t)); }
  }
  tabaka(x) { return 1.62 + .09 * Math.sin(x * 1.1 + .5) + .05 * Math.sin(x * 2.7); }
  hepsi() {
    const { N, S } = this, dt = this.T / S, rk = t => { const u = (Math.PI * .42 * t) ** 2; return (1 - 2 * u) * Math.exp(-u); }; this.kol.fill(0);
    for (let i = 0; i < N; i++) { const x = i / (N - 1) * this.G, ek = (t0, a) => { const b = Math.max(0, Math.floor((t0 - 4) / dt)), s = Math.min(S, Math.ceil((t0 + 4) / dt)); for (let k = b; k < s; k++) this.kol[i * S + k] += a * rk(k * dt - t0); }; ek(2.2, 1.5); ek(2.2 + 2 * this.tabaka(x) / this.v, .32); for (const n of this.nes) { const r = Math.hypot(x - n.x, n.z) - n.r; ek(2.2 + 2 * r / this.v, .85 * n.g * (n.z / (r + n.r)) ** 1.4 / Math.sqrt(1 + r)); if (n.tur === 'bosluk') ek(2.2 + 2 * r / this.v + 3.4, -.5 * n.g * (n.z / (r + n.r)) ** 1.4 / Math.sqrt(1 + r)); } }
    let s = 7; for (let i = 0; i < N * S; i++) { s = (s * 16807) % 2147483647; this.kol[i] += (s / 2147483647 - .5) * .07; } this.boya();
  }
  boya() { const { N, S } = this, g = this.im.getContext('2d'), d = g.createImageData(N, S), P_ = new Uint32Array(d.data.buffer), L = lut('toprak'); for (let i = 0; i < N; i++) if (this.gorulen[i]) for (let k = 0; k < S; k++) P_[k * N + i] = L[sinirla(127 + this.kol[i * S + k] * 175 * (1 + k / S * .8), 0, 255) | 0]; g.putImageData(d, 0, 0); }
  boyut() { const r = this.e.getBoundingClientRect(), o = devicePixelRatio || 1; if (!r.width) return; this.w = r.width; this.y = r.height; this.o = o; this.c.width = r.width * o; this.c.height = r.height * o; this.ciz(); }
  kare(t) { if (!this.e.isConnected && t - this.t0 > 500) return; if (!this.sur) return; const u = Math.min(1, (t - this.t0) / 4200); this.git((1 - (1 - u) ** 2) * this.G * .985); if (u < 1) requestAnimationFrame(q => this.kare(q)); else this.sur = false; }
  git(x) { const f = q => Math.round(sinirla(q / this.G, 0, 1) * (this.N - 1)), a = f(this.a), b = f(x); this.a = x; let y = false; for (let i = Math.min(a, b); i <= Math.max(a, b); i++) if (!this.gorulen[i]) { this.gorulen[i] = 1; y = true; } if (y) this.boya(); this.ciz(); }
  X(x) { return x / this.G * this.w; }
  ciz() {
    if (!this.w) return; const g = this.g, { w, y } = this, yz = this.yz = y * .17, alt = this.alt = y * .54, k = this.k = (alt - yz) / this.Z, Z = z => yz + z * k, X = x => this.X(x); g.setTransform(this.o, 0, 0, this.o, 0, 0);
    g.fillStyle = '#E9EFEC'; g.fillRect(0, 0, w, yz); g.fillStyle = '#C9B58F'; g.fillRect(0, yz, w, alt - yz);
    const tab = (f, renk) => { g.fillStyle = renk; g.beginPath(); g.moveTo(0, alt); for (let p = 0; p <= w; p += 8) g.lineTo(p, Z(f(p / w * this.G))); g.lineTo(w, alt); g.fill(); }; tab(x => .3 + .03 * Math.sin(x * 1.7), '#B79A6B'); tab(x => this.tabaka(x), '#8C6F4A');
    g.save(); g.beginPath(); g.rect(0, yz, w, alt - yz); g.clip(); let s = 11; const r_ = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = 'rgba(60,40,18,.20)'; for (let i = 0; i < 520; i++) { const px = r_() * w, z = r_() * this.Z, q = .7 + r_() * 1.7; g.beginPath(); g.arc(px, Z(z), q, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(60,40,18,.33)'; g.lineWidth = 1.4; for (let i = 0; i < 70; i++) { const px = r_() * w, x = px / w * this.G, z = this.tabaka(x) + .1 + r_() * .45; g.beginPath(); g.moveTo(px, Z(z)); g.lineTo(px + 16, Z(z)); g.stroke(); }
    const ax = X(this.a); for (let i = 1; i < 9; i++) { g.strokeStyle = `rgba(15,61,70,${.42 - i * .042})`; g.lineWidth = 1.6; g.beginPath(); g.arc(ax, yz, i * k * .24, .22, Math.PI - .22); g.stroke(); }
    for (const n of this.nes) { const px = X(n.x), pz = Z(n.z), r = n.r * k, d = Math.hypot(this.a - n.x, n.z) - n.r, p = 1 - sinirla(d / 2, 0, 1); g.beginPath(); if (n.tur === 'tas') { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, q = r * (1 + .16 * Math.sin(i * 2.4)); i ? g.lineTo(px + q * Math.cos(a), pz + q * .8 * Math.sin(a)) : g.moveTo(px + q * Math.cos(a), pz + q * .8 * Math.sin(a)); } g.closePath(); } else g.arc(px, pz, r, 0, 7);
      g.fillStyle = { boru: '#5E7377', bosluk: '#20292B', tas: '#6E6458' }[n.tur]; g.fill(); if (n.tur === 'boru') { g.beginPath(); g.arc(px, pz, r * .62, 0, 7); g.fillStyle = '#DCE6E4'; g.fill(); } if (p > 0) { g.strokeStyle = `rgba(224,69,47,${p})`; g.lineWidth = 2.5; g.beginPath(); g.arc(px, pz, r + 3, 0, 7); g.stroke(); } if (this.tutulan === n || this.ust === n) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(px, pz, r + 7, 0, 7); g.stroke(); } }
    g.restore(); g.strokeStyle = '#4E6B3C'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, yz); g.lineTo(w, yz); g.stroke();
    const b = Math.max(46, w * .055); g.fillStyle = '#E0452F'; g.beginPath(); g.roundRect(ax - b / 2, yz - 24, b, 22, 4); g.fill(); g.fillStyle = '#18282B'; for (const q of [-1, 1]) { g.beginPath(); g.arc(ax + q * b * .34, yz - 4, 5, 0, 7); g.fill(); } g.strokeStyle = '#18282B'; g.lineWidth = 3; g.beginPath(); g.moveTo(ax - b * .3, yz - 24); g.lineTo(ax - b * .85, yz - 74); g.lineTo(ax - b * 1.12, yz - 74); g.stroke();
    g.fillStyle = '#EEF2F0'; g.fillRect(0, alt, w, y - alt); g.imageSmoothingQuality = 'high'; g.drawImage(this.im, 0, alt, w, y - alt);
    g.fillStyle = 'rgba(224,69,47,.85)'; g.fillRect(ax - .75, alt, 1.5, y - alt); g.fillStyle = '#18282B'; g.fillRect(0, alt - 1, w, 2);
    const dt = 10, H = y - alt; g.font = YAZI(13); g.textBaseline = 'middle'; g.textAlign = 'right'; for (let t = dt; t < this.T; t += dt) { const p = alt + (t + 2.2) / this.T * H; if (p > y - 8) break; g.fillStyle = 'rgba(243,246,245,.8)'; g.fillRect(w - 48, p - 9, 48, 18); g.fillStyle = '#18282B'; g.fillText(t + ' ns', w - 8, p); }
    for (let z = .5; z < this.Z; z += .5) { g.fillStyle = 'rgba(24,40,43,.8)'; g.fillText(z.toFixed(1) + ' m', w - 8, Z(z)); }
  }
  olay() {
    const bul_ = e => { const r = this.c.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top; return [px, py, this.nes.find(n => Math.hypot(this.X(n.x) - px, this.yz + n.z * this.k - py) < n.r * this.k + 12)]; };
    this.c.addEventListener('pointermove', e => { const [px, py, n] = bul_(e); if (this.tutulan) { const t = this.tutulan; t.x = sinirla(px / this.w * this.G, .2, this.G - .2); t.z = sinirla((py - this.yz) / this.k, t.r + .12, this.Z - t.r); this.gorulen.fill(1); this.hepsi(); this.ciz(); return; } this.ust = n; this.c.style.cursor = n ? 'grab' : 'default'; this.sur = false; this.git(sinirla(px / this.w * this.G, 0, this.G)); });
    this.c.addEventListener('pointerdown', e => { const n = bul_(e)[2]; if (n) { this.tutulan = n; this.c.setPointerCapture(e.pointerId); this.c.style.cursor = 'grabbing'; } }); this.c.addEventListener('pointerup', () => { this.tutulan = null; this.ciz(); });
  }
}
function sayfaAcilis() {
  const s = new Sahne(), L = dizi(D.prog.sonlar), o = D.prog.oturum;
  return h('div.acilis', h('div.giris', dilSec(), h('h1', cev('Open ground-penetrating radar data')), h('p', cev('From raw records to processed sections, time slices and a 3D view. All calculations are done by MultichannelGPR.')),
    h('div.dugmeler', h('button.dugme.ana', { onclick: veriSec }, cev('Choose data folder')), h('button.dugme', { onclick: ornekAc }, cev('Try the synthetic example')), h('button.dugme', { onclick: oturumAc }, cev('Open session'))),
    o && o.ad && h('div', h('h3', cev('Last session')), h('button.liste-dugme', { onclick: () => oturumAc('son') }, h('b', cev('Continue where you left off')), h('small', cev('{0}, {1} profiles, {2}', o.ad, o.n, o.tarih)))),
    L.length > 0 && h('div', h('h3', cev('Recent folders')), L.slice(0, 4).map(q => h('button.liste-dugme', { title: q.klasor, onclick: () => veriAc(q.klasor, q.bicim) }, h('b', q.klasor.split(/[\\/]/).slice(-2).join(' / ')), h('small', cev('{0} profiles', q.n))))),
    h('p.alt', cev('To run any of the program\'s own scripts, go to '), h('button.yalin', { onclick: () => sayfayaGit('araclar') }, cev('Tools')), cev('.'))), s.e);
}
