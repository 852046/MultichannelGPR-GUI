// Veri, İşleme ve Hız sayfaları.
'use strict';
const P = () => D.veri.profiller, hatlar = () => P().map(p => ({ x: dizi(p.yx), y: dizi(p.yy) }));
function alanSinir(pay = 0) { const x = P().flatMap(p => dizi(p.yx)), y = P().flatMap(p => dizi(p.yy)); return [[Math.min(...x) - pay, Math.max(...x) + pay], [Math.min(...y) - pay, Math.max(...y) + pay]]; }

// --- radargram verisi: önbellekli istek
const kesitOnb = new Map();
async function kesitAl(k, A, asama, izler, kanal) {
  const an = anahtar(k, A, asama), tamAn = anahtar(k, A, A.length), v = kesitOnb.get(an);
  if (v && (!izler || D._izAn === tamAn)) { kesitOnb.delete(an); kesitOnb.set(an, v); return v; }
  const y = await iste('kesit', { k: k + 1, A: zincir(A), asama, izler }, { kanal });
  if (!y) return null;
  y.x = dizi(y.x); y.t = dizi(y.t); if (y.hata) y.hata.adim = +y.hata.adim;
  if (izler) { D._izAn = tamAn; D.izler = dizi(y.izler); D.izSec = dizi(y.sec); D.zincirHata = y.hata || null; if (y.hata) D._izAn = null; }
  if (!y.hata) { kesitOnb.set(an, y); if (kesitOnb.size > 26) kesitOnb.delete(kesitOnb.keys().next().value); }
  return y;
}

function profilSec(degisti) {
  const s = h('select', { 'aria-label': cev('Profile'), onchange: () => git(s.selectedIndex) }, P().map((p, i) => h('option', { selected: i === D.k }, p.ad)));
  const git = i => { D.k = sinirla(i, 0, P().length - 1); s.selectedIndex = D.k; a.disabled = D.k === 0; b.disabled = D.k === P().length - 1; degisti(); };
  const a = simgeDugme(IM.sol, cev('Previous profile'), () => git(D.k - 1), { disabled: D.k === 0 }), b = simgeDugme(IM.sag, cev('Next profile'), () => git(D.k + 1), { disabled: D.k === P().length - 1 });
  const e = h('div.profil-sec', a, s, b); e.git = git; return e;
}
function gorunumAlani(ciz) {                                    // renk, kontrast, derinleri dengele
  const im = h('span.skala', { style: { background: skalaCss(D.gor.renk) } });
  return [
    h('label.alan', { title: cev('Colour scale') }, im, h('span.kutu', h('select', { 'aria-label': cev('Colour scale'), onchange: e => { D.gor.renk = e.target.value; im.style.background = skalaCss(D.gor.renk); ciz(); } }, ['gri', 'griters', 'toprak', 'kirmizimavi', 'turbo'].map(k => h('option', { value: k, selected: k === D.gor.renk }, cev(SKALA_AD[k])))))),
    h('label.alan', { title: cev('This percentage of the strongest amplitudes is clipped to the end of the colour scale') }, cev('Contrast'), h('input', { type: 'range', min: 0, max: 100, value: Math.round(Math.log(D.gor.kirp / .1) / Math.log(200) * 100), oninput: e => { D.gor.kirp = .1 * 200 ** (e.target.value / 100); ciz(); } })),
    h('label.alan.onay', { title: cev('Display only: divides each depth by its own amplitude level. Not used in calculations.') }, h('input', { type: 'checkbox', checked: D.gor.dengele, onchange: e => { D.gor.dengele = e.target.checked; ciz(); } }), h('span.dugme-iz'), cev('Balance depths')),
  ];
}
const OKU_AD = { zaman: 'time', derinlik: 'depth', kot: 'elevation', genlik: 'amplitude', profil: 'profile' };
const okumaYaz = (e, o) => icerik(e, ...Object.entries(o).map(([k, v]) => h('span', cev(OKU_AD[k] || k) + ' ', h('b', v))));
function kesitOkuma(kes, e) {
  return (x, t) => {
    const s = kes.ana(); if (x == null || t == null || !s) { okumaYaz(e, {}); e.append(cev('Wheel to zoom, drag to pan, double-click to show the whole section.')); return; }
    const o = { x: x.toFixed(2) + ' m' }; if (s.birim === 'ns') { o.zaman = t.toFixed(2) + ' ns'; o.derinlik = (t * D.v / 2).toFixed(2) + ' m'; } else if (s.kot != null) o.kot = (s.kot - t).toFixed(2) + ' m'; else o.derinlik = t.toFixed(2) + ' m';
    const a = kes.genlik(kes.mod === 'perde' && kes.X(x) < kes.x0 + kes.perde * (kes.x1 - kes.x0) ? { ...kes.A } : s, x, t); if (a != null) o.genlik = Math.abs(a) >= 1000 ? Math.round(a) : yaz(a, 3); okumaYaz(e, o);
  };
}

// ================================================================= İşleme
function sayfaIsleme() {
  const kes = new Kesit({ izGen: 150 }), spek = new Spektrum(), oku = h('div.okuma');
  kes.perde = D.gor.perde; kes.perdeOldu = v => { D.gor.perde = v; }; const okur = kesitOkuma(kes, oku);
  kes.oku = (x, t) => { okur(x, t); if (x != null) { const s = kes.B || kes.A; if (s) { D.imlecX = (x - s.x[0]) / ((s.x[1] - s.x[0]) || 1); kar.izKoy(sinirla(D.imlecX, 0, 1)); } } };
  let acik = null, oncekiMod = null, sira = 0;
  const kar = new Karot({
    al: () => D.A, tanim, katalog: () => D.prog.adimlar, iz: true, ust: cev('Surface: raw data'), alt: cev('Result'), gecmis: () => { gecmiseYaz(); dugmeler(); }, baslangic: id => baslangicPar(id),
    degisti: (bitti, yapi) => { if (yapi) tutamaklar(); hesapla(); olay('zincir'); dugmeler(); },
    acildi: a => { const elle = q => q && ['t0shift', 't0correction', 'cutTWT'].includes(q.id); if (elle(a) && !elle(acik)) { oncekiMod = oncekiMod || D.gor.mod; mod('ham'); } else if (!elle(a) && oncekiMod) { mod(oncekiMod); oncekiMod = null; } acik = a; basliklar(); tutamaklar(); hesapla(); },
  });
  const sira_ = () => acik ? D.A.indexOf(acik) : -1;
  const modKutu = h('span'); function mod(m) { D.gor.mod = m; kes.mod = m; basliklar(); kes.veri(kes.A, kes.B); }
  function basliklar() {
    kes.adA = acik ? cev('Before') : cev('Raw'); kes.adB = acik ? cev('After') : cev('Result');
    icerik(modKutu, parcali([{ ad: kes.adB, v: 'sonuc' }, { ad: kes.adA, v: 'ham' }, { ad: cev('Compare'), v: 'perde', not: cev('Drag the divider in the middle to compare before and after') }], D.gor.mod, v => { oncekiMod = null; mod(v); }, cev('View')));
  }
  function tutamaklar() {                                       // açık adımın doğrudan sürüklenen denetimleri
    kes.tutamak = []; kes.egri = null; spek.bant = null; const a = acik, son = (yaz_) => (q, bitti) => { yaz_(q); kar.tazele(a); hesapla(); if (bitti) olay('zincir'); };
    if (a) {
      const ilk = f => { let b = false; return (q, bitti) => { if (!b) { gecmiseYaz(); dugmeler(); b = true; } son(f)(q, bitti); if (bitti) b = false; }; };
      if (a.id === 't0shift' || a.id === 't0correction') { const k = a.id === 't0shift' ? 't0s' : 't0'; if (kes.mod === 'ham') kes.tutamak.push({ tip: 'cizgi', t: a.par[k], renk: '#C75F12', golge: 'ust', etiket: t => `t0 = ${t.toFixed(2)} ns`, on: ilk(q => { a.par[k] = +q.t.toFixed(2); }) }); }
      if (a.id === 'cutTWT' && kes.mod === 'ham') kes.tutamak.push({ tip: 'cizgi', t: a.par.cutT, renk: '#C75F12', golge: 'alt', etiket: t => cev('End {0} {1}', t.toFixed(1), kes.ana()?.birim || 'ns'), on: ilk(q => { a.par.cutT = +q.t.toFixed(1); }) });
      if (a.id === 'applyGain') kes.egri = { g: a.par.g, on: ilk(g => { a.par.g = g; }) };
    }
    const f = a && ['bandpass', 'spectralWhitening'].includes(a.id) ? a : D.A.find(q => q.acik && q.id === 'bandpass');
    if (f) { const [m, n] = f.id === 'bandpass' ? ['fstart', 'fend'] : ['fmin', 'fmax']; let b = false; spek.bant = { a: f.par[m], b: f.par[n], on: (q, bitti) => { if (!b) { gecmiseYaz(); dugmeler(); b = true; } if (bitti) b = false; f.par[m] = q.a; f.par[n] = q.b; kar.tazele(f); hesapla(); if (bitti) olay('zincir'); } }; }
    kes.iste(); spek.iste();
  }
  async function hesapla(sifirla) {
    const no = ++sira, k = D.k, i = sira_(), a = i < 0 ? 0 : i, b = i < 0 ? D.A.length : i + 1;
    try {
      const [B, A] = await Promise.all([kesitAl(k, D.A, b, true, 'sonra'), kesitAl(k, D.A, a, false, 'once')]);
      if (no !== sira || !A || !B || !kes.e.isConnected) return;
      kar.izler = D.izler; kar.sec = D.izSec; kar.hataKoy(D.zincirHata ? D.zincirHata.adim : null, D.zincirHata ? D.zincirHata.mesaj : ''); kar.izKoy();
      const A2 = { ...A, kayma: t0Toplam(D.A, a, b) }; kes.veri(A2, B, sifirla === true); spek.veri(A.spek || null, B.spek || null); if (kes.tutamak.length) kes.iste();
    } catch (e) { if (no === sira) hataGoster(e); }
  }
  const sec = profilSec(() => { kesHepsi(); }), kesHepsi = () => { hesapla(true); olay('profil'); };
  const geri = simgeDugme(IM.geri, cev('Undo (Ctrl Z)'), () => gez(-1)), ileri = simgeDugme(IM.ileri, cev('Redo (Ctrl Y)'), () => gez(1));
  function gez(y) { const a = y < 0 ? D.gecmis : D.ileri, b = y < 0 ? D.ileri : D.gecmis; if (!a.length) return; b.push(JSON.stringify(D.A)); D.A = JSON.parse(a.pop()); kar.acik = null; acik = null; if (oncekiMod) { mod(oncekiMod); oncekiMod = null; } kar.ciz(); basliklar(); tutamaklar(); hesapla(); olay('zincir'); dugmeler(); }
  function dugmeler() { geri.disabled = !D.gecmis.length; ileri.disabled = !D.ileri.length; }
  const sayfa = h('div.duzen', h('aside.sol', h('header', h('h2', cev('Processing chain')), geri, ileri), h('div.karot-sar', kar.e)),
    h('section.orta', h('div.cubuk', sec, modKutu, h('span.esnek'), ...gorunumAlani(() => kes.iste())), oku, kes.e, h('div.satir', h('h3', cev('Amplitude spectrum')), h('small', cev('Grey: before. Dark line: after. Green area: band-pass.'))), spek.e));
  kes.mod = D.gor.mod; basliklar(); tutamaklar(); dugmeler(); okur(null);
  Is.sur(cev('Calculating the chain'), hesapla(true));
  sayfa._tus = e => { if (e.ctrlKey && e.key.toLowerCase() === 'z') { gez(-1); return true; } if (e.ctrlKey && e.key.toLowerCase() === 'y') { gez(1); return true; } if (e.key === 'ArrowLeft') { sec.git(D.k - 1); return true; } if (e.key === 'ArrowRight') { sec.git(D.k + 1); return true; } };
  sayfa._kes = kes; sayfa._kar = kar; return sayfa;
}
function baslangicPar(id) {                                    // yeni eklenen adıma veriden başlangıç değeri
  const p = P()[D.k], o = Object.fromEntries(D.veri.oneri.map(a => [a.id, a.par])), t = p.tson;
  if (id === 'bandpass' && o.bandpass) return o.bandpass; if (id === 'spectralWhitening' && o.bandpass) return { fmin: o.bandpass.fstart, fmax: o.bandpass.fend };
  if (id === 't0shift' && o.t0shift) return o.t0shift; if (id === 't0correction' && o.t0shift) return { t0: Math.max(.2, o.t0shift.t0s) };
  if (id === 'cutTWT') return { cutT: Math.round(t / 2) }; if (id === 'constTraceDist') return { dist: Math.max(.005, +p.dx.toFixed(2)) };
  if (id === 'migration') return { v: D.v, v_kaynak: D.olcum.length ? 2 : 1 }; if (id === 'topomigration') { const z = P().flatMap(q => dizi(q.z)).filter(isFinite); return { v: D.v, zmax: Math.ceil(Math.max(0, ...z)), zmin: Math.floor(Math.min(...z, 0) - t * D.v / 2) }; }
  return o[id] || {};
}

// ================================================================= Veri
function sayfaVeri() {
  const har = new Harita({ pay: [48, 12, 14, 26] }), ust = h('div.plan'); ust.style.display = 'flex'; ust.append(har.e);
  const L = h('div.seritler'), kun = h('div'), kes = [];
  const sec = i => { D.k = i; har.secili = i; har.iste(); [...L.children].forEach((e, j) => e.setAttribute('aria-current', String(i === j))); kunye(); };
  har.hatlar = hatlar(); har.sinir(...alanSinir(.15)); har.tikla = (x, y, k) => { sec(k); L.children[k].scrollIntoView({ block: 'nearest' }); }; har.uzerinde = (x, y, k) => { har.vurgu = k; }; har.uzak = () => { har.vurgu = null; };
  P().forEach((p, i) => {
    const c = dokuKucuk(p.kucuk), not = []; if (dizi(p.olu).length) not.push(dizi(p.olu).length + cev(' empty traces')); if (p.sivri > 0) not.push(cev('spikes')); if (p.cevrildi) not.push(cev('direction reversed'));
    L.append(h('button.serit', { onclick: () => sec(i), ondblclick: () => sayfayaGit('isleme'), onpointerenter: () => { har.vurgu = i; har.iste(); }, onpointerleave: () => { har.vurgu = null; har.iste(); } },
      h('span', h('b', p.ad), h('small', cev('{0} m, {1} traces', p.L.toFixed(1), p.nx))), c, h('small' + (not.length && !(not.length === 1 && p.cevrildi) ? '.uyari' : ''), not.join(', ') || cev('No problems found'))));
  });
  function kunye() {
    const p = P()[D.k], T = P(), b = p.baslik || {}, birim = D.veri.birim, y = T.map(q => (dizi(q.yy)[0] + dizi(q.yy).slice(-1)[0]) / 2);
    const s = (k, v) => v == null || v === '' ? null : [h('dt', k), h('dd', String(v))];
    icerik(kun, h('h3.bolum', cev('Data set')), h('dl.kunye', s(cev('Source'), D.veri.klasor ? D.veri.klasor.split(/[\\/]/).slice(-2).join(' / ') : cev('Synthetic example')), s(cev('Profiles'), T.length), s(cev('Total length'), T.reduce((a, q) => a + q.L, 0).toFixed(1) + ' m'), s(cev('Empty traces'), T.reduce((a, q) => a + dizi(q.olu).length, 0)), s(cev('Suggested t0'), D.veri.oneri.find(a => a.id === 't0shift') ? D.veri.oneri.find(a => a.id === 't0shift').par.t0s + ' ns' : null)),
      h('h3.bolum', p.ad), h('dl.kunye', s(cev('Length'), p.L.toFixed(2) + ' m'), s(cev('Traces'), p.nx), s(cev('Trace spacing'), p.dx.toFixed(4) + ' m'), s(cev('Samples'), p.ns), s(cev('Sampling interval'), yaz(p.dt, 4) + ' ' + birim), s(cev('Time window'), yaz(p.dt * p.ns, 1) + ' ' + birim), s(cev('Nyquist frequency'), birim === 'ns' ? Math.round(500 / p.dt) + ' MHz' : null), s(cev('Start'), `${dizi(p.yx)[0].toFixed(2)}, ${dizi(p.yy)[0].toFixed(2)}`), s(cev('End'), `${dizi(p.yx).slice(-1)[0].toFixed(2)}, ${dizi(p.yy).slice(-1)[0].toFixed(2)}`), s(cev('Antenna'), b.ANTENNAS || null), s(cev('Stacking'), b.STACKS || null), s(cev('Empty trace numbers'), dizi(p.olu).length ? dizi(p.olu).slice(0, 8).join(', ') + (dizi(p.olu).length > 8 ? ' …' : '') : null)));
  }
  const say = h('div.duzen', h('aside.sol', h('header', h('h2', cev('Data'))), h('div.kay', kun, h('div', { style: { display: 'grid', gap: '8px' } }, h('button.dugme.ana', { onclick: () => sayfayaGit('isleme') }, cev('Go to processing')), h('button.dugme', { onclick: () => koordinatPenceresi() }, cev('Edit coordinates')), h('button.dugme', { onclick: veriSec }, cev('Open another folder')), h('button.dugme', { onclick: oturumAc }, cev('Open session')), h('button.dugme', { onclick: veriKapat }, cev('Close data'))))),
    h('section.orta', h('div.cubuk', h('h2', cev('Line plan')), h('small', cev('The circle marks the start. Units are metres.'))), ust, h('div.cubuk', h('h2', cev('Profiles')), h('small', cev('Click to select, double-click to process.'))), L));
  sec(D.k); return say;
}

// ================================================================= Hız
function sayfaHiz() {
  const kes = new Kesit({ izGen: 0 }), oku = h('div.okuma'), okur = kesitOkuma(kes, oku), panel = h('div'), tablo = h('div'); kes.oku = okur; let hip = null, sira = 0;
  const t = (H, x) => 2 * Math.sqrt((H.t0 / 2) ** 2 + ((x - H.x0) / H.v) ** 2);
  const egri = (g, H, renk, kal, kesik) => { const y = H.yari || 1; g.strokeStyle = '#fff'; g.lineWidth = kal + 2.5; g.setLineDash([]); const yol = () => { g.beginPath(); for (let i = 0; i <= 60; i++) { const x = H.x0 - y + 2 * y * i / 60, p = [kes.X(x), kes.T(t(H, x))]; i ? g.lineTo(...p) : g.moveTo(...p); } }; yol(); if (!kesik) g.stroke(); g.strokeStyle = renk; g.lineWidth = kal; if (kesik) g.setLineDash([6, 4]); yol(); g.stroke(); g.setLineDash([]); };
  kes.ustune = [(g) => { D.olcum.filter(m => m.profil === P()[D.k].ad).forEach(m => egri(g, m, '#1C5A66', 2.2)); if (hip) egri(g, hip, RENK.kor, 3); }];
  const tepe = { tip: 'nokta', renk: RENK.kor, on: q => { hip.x0 = q.x; hip.t0 = q.t; hip.uyum = null; kanat(); goster(); } }, kol = { tip: 'nokta', renk: RENK.kor, on: q => { const dx = Math.abs(q.x - hip.x0), dt = Math.sqrt(Math.max((q.t / 2) ** 2 - (hip.t0 / 2) ** 2, 1e-6)); hip.yari = sinirla(dx, .15, 6); hip.v = sinirla(dx / dt, .03, .3); hip.uyum = null; goster(); } };
  const kanat = () => { tepe.x = hip.x0; tepe.t = hip.t0; kol.x = hip.x0 + hip.yari; kol.t = t(hip, kol.x); };
  kes.tikla = (x, z) => { hip = { x0: x, t0: Math.max(z, .5), v: hip ? hip.v : D.v, yari: hip ? hip.yari : 1 }; kanat(); kes.tutamak = [tepe, kol]; goster(); };
  function goster() {
    kes.iste(); if (!hip) { icerik(panel, h('p.aciklama', { style: { color: 'var(--soluk)' } }, cev('Click on the apex of a hyperbola. Then fit the apex with the middle point and the opening with the side point, or use automatic fitting.'))); return; }
    kanat(); const eps = (.299792458 / hip.v) ** 2;
    icerik(panel, h('div.buyuk-okuma', h('b', hip.v.toFixed(3)), 'm/ns'), h('dl.kunye', h('dt', cev('Relative permittivity')), h('dd', eps.toFixed(2)), h('dt', cev('Apex depth')), h('dd', (hip.t0 * hip.v / 2).toFixed(2) + ' m'), h('dt', cev('Apex')), h('dd', `x = ${hip.x0.toFixed(2)} m, t0 = ${hip.t0.toFixed(2)} ns`), hip.uyum != null && h('dt', cev('Semblance')), hip.uyum != null && h('dd', hip.uyum.toFixed(2)), hip.aralik && hip.uyum != null && h('dt', cev('Likely range')), hip.aralik && hip.uyum != null && h('dd', dizi(hip.aralik).map(q => q.toFixed(3)).join(' - '))),
      sayiAlani({ etiket: cev('Velocity'), birim: 'm/ns', alt: .03, ust: .3, adim: .001 }, hip.v, v => { hip.v = v; hip.uyum = null; goster(); }), sayiAlani({ etiket: cev('Half width'), birim: 'm', alt: .15, ust: 6, adim: .05 }, +hip.yari.toFixed(2), v => { hip.yari = v; goster(); }),
      h('div.satir', { style: { margin: '10px 0' } }, h('button.dugme', { onclick: oturt }, cev('Fit automatically')), h('button.dugme.ana', { onclick: () => { D.olcum.push({ profil: P()[D.k].ad, x0: +hip.x0.toFixed(3), t0: +hip.t0.toFixed(3), v: +hip.v.toFixed(4), yari: hip.yari }); hip = null; kes.tutamak = []; goster(); liste(); olay('zincir'); } }, cev('Add pick'))));
  }
  async function oturt() { try { const y = await Is.sur(cev('Fitting the hyperbola'), iste('hiz', { k: D.k + 1, A: zincir(), x0: hip.x0, t0: hip.t0, yari: hip.yari })); Object.assign(hip, { x0: y.x0, t0: y.t0, v: y.v, uyum: y.uyum, aralik: y.aralik }); goster(); if (y.sinirda) bildir(cev('The best fit is at the edge of the search range; this hyperbola may not be reliable.')); } catch (e) { hataGoster(e); } }
  function liste() {
    const m = D.olcum, ort = m.length ? m.reduce((a, q) => a + q.v, 0) / m.length : null;
    icerik(tablo, h('h3.bolum', cev('Picks')), m.length ? h('table', h('tr', h('th', cev('Profile')), h('th.s', 'x (m)'), h('th.s', 'z (m)'), h('th.s', 'v'), h('th')), m.map((q, i) => h('tr', h('td', h('button.yalin', { onclick: () => { const k = P().findIndex(p => p.ad === q.profil); if (k >= 0) sec.git(k); } }, q.profil)), h('td.s', q.x0.toFixed(2)), h('td.s', (q.v * q.t0 / 2).toFixed(2)), h('td.s', q.v.toFixed(3)), h('td.s', simgeDugme(IM.sil, cev('Delete pick'), () => { m.splice(i, 1); liste(); kes.iste(); olay('zincir'); }))))) : h('p.bos', cev('No picks yet.')),
      ort && h('div', { style: { marginTop: '14px' } }, h('p', cev('Mean {0} m/ns', ort.toFixed(3))), h('div.satir', { style: { marginTop: '8px' } }, h('button.dugme', { onclick: () => { D.v = +ort.toFixed(4); vAlan.koy(D.v); kes.iste(); bildir(cev('The depth axis now uses {0} m/ns.', D.v), 'iyi'); olay('zincir'); } }, cev('Use this for depth'))), h('p.not', { style: { marginTop: '8px', color: 'var(--soluk)', fontSize: '13px' } }, cev('If you choose “From my picks” as the velocity in the migration layer, this table becomes a time-dependent velocity model.'))));
  }
  const vAlan = sayiAlani({ etiket: cev('Velocity for the depth axis'), birim: 'm/ns', alt: .03, ust: .3, adim: .005 }, D.v, v => { D.v = v; kes.iste(); olay('zincir'); });
  async function yukle(s) { const no = ++sira; try { const y = await Is.sur(cev('Preparing the section'), kesitAl(D.k, zamandaki(), zamandaki().length, false, 'hiz')); if (y && no === sira) kes.veri(y, y, s); } catch (e) { hataGoster(e); } }
  const sec = profilSec(() => { hip = null; kes.tutamak = []; goster(); yukle(true); });
  const e = h('div.duzen', h('aside.sol', h('header', h('h2', cev('Velocity'))), h('div.kay', panel, tablo, h('h3.bolum', cev('Depth')), vAlan, h('p', { style: { color: 'var(--soluk)', fontSize: '13px', marginTop: '10px' } }, cev('CMP analysis, the 1D velocity function and the program\'s own velocity window are under Tools.')))),
    h('section.orta', h('div.cubuk', sec, h('span.esnek'), ...gorunumAlani(() => kes.iste())), oku, kes.e));
  e._kes = kes; okur(null); goster(); liste(); yukle(true); return e;
}
const zamandaki = () => { const i = D.A.findIndex(a => a.acik && ['migration', 'topomigration'].includes(a.id)); return i < 0 ? D.A : D.A.slice(0, i); };
