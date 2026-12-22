// Dilimler ve 3B sayfaları.
'use strict';
let gridIs = null;
async function gridSagla(sessiz) {                               // grid güncel değilse MATLAB'de kurar
  const an = JSON.stringify([zincir().filter(a => a.acik), D.dil.dx, D.dil.dondur, D.dil.kenar]);
  if (D.grid && D.grid.an === an) return D.grid;
  if (gridIs && gridIs.an === an) return gridIs.soz;
  const soz = (async () => {
    const g = await Is.sur(cev('Building the grid'), iste('grid', { A: zincir(), dx: D.dil.dx, dondur: D.dil.dondur, kenar: D.dil.kenar }));
    g.an = an; D.grid = g; D.blok = null; D.dil.proc = 0; birimUydur(g.birim); return g;
  })();
  gridIs = { an, soz }; try { return await soz; } finally { gridIs = null; }
}
function birimUydur(b) {                                          // zaman <-> derinlik geçişinde pencereleri çevirir
  const once = D.penBirim || 'ns'; if (once === b) return; const k = b === 'm' ? D.v / 2 : 2 / D.v, y = v => +(v * k).toFixed(b === 'm' ? 2 : 1);
  D.pen.forEach(p => { p.bas = y(p.bas); p.son = y(p.son); }); for (const q of ['t_start', 't_end', 'thick', 'overlap']) D.dil[q] = y(D.dil[q]); D.dil.thick = Math.max(D.dil.thick, b === 'm' ? .05 : .5); D.penBirim = b;
}
function dilimBaslangic() {                                       // veriye göre ilk dilim ayarları
  const T = D.veri.oneri.find(a => a.id === 'cutTWT'), t = T ? T.par.cutT : P()[0].tson, y = v => +(v * t / 50).toFixed(1), M = P().map(p => { const x = dizi(p.yx), q = dizi(p.yy), n = x.length - 1, L = Math.hypot(x[n] - x[0], q[n] - q[0]) || 1; return { x: (x[0] + x[n]) / 2, y: (q[0] + q[n]) / 2, nx: -(q[n] - q[0]) / L, ny: (x[n] - x[0]) / L }; });
  D.pen = [[cev('Early'), 4, 8], [cev('Middle'), 10, 14], [cev('Late'), 18, 24]].map(([ad, a, b]) => ({ ad, bas: y(a), son: y(b) })); D.penBirim = D.veri.birim;
  const d = M.slice(1).map((m, i) => Math.abs((m.x - M[i].x) * M[0].nx + (m.y - M[i].y) * M[0].ny)).filter(q => q > .02).sort((a, b) => a - b), ara = d.length ? d[d.length >> 1] : .5, [sx, sy] = alanSinir(), en = Math.max(sx[1] - sx[0], sy[1] - sy[0]);
  const dx = en > 120 ? +(en / 400).toFixed(1) : .2; Object.assign(D.dil, { dx, dx_tsl: +(dx / 2).toFixed(3), t_start: 0, t_end: t, thick: Math.max(.5, y(2)), overlap: 0, nn_radius: Math.max(1, Math.ceil(ara / dx / 2 - 1e-6)), radius: Math.max(4, Math.ceil(2 * ara)), proc: 0 }); D.dil.kk.acik = false; D.araHat = ara;
}
function renkSec(ad, on, hangi = Object.keys(SKALA)) { const im = h('span.skala', { style: { background: skalaCss(ad) } }); return h('label.alan', h('span.et.sabit', cev('Colour')), im, h('span.kutu', h('select', { 'aria-label': cev('Colour scale'), onchange: e => { im.style.background = skalaCss(e.target.value); on(e.target.value); } }, hangi.map(k => h('option', { value: k, selected: k === ad }, cev(SKALA_AD[k])))))); }

function sayfaDilimler() {
  const q = D.dil, orta = h('div', { style: { display: 'contents' } }), oku = h('div.okuma'), panel = h('div.kay'), an = h('aside.anomaliler'); let mod = D.dilMod || 'pencere', no = 0, kno_ = 0, haritalar = [], film = null, aday = null, zaman = null, oynar = null;
  const kes = new Kesit({ izGen: 0 }), kesAd = h('h3'); const [sx, sy] = alanSinir(), genis = (sx[1] - sx[0]) / Math.max(sy[1] - sy[0], 1) > 1.35;
  const kos = (ms = 0) => { clearTimeout(zaman); zaman = setTimeout(cal, ms); };
  const s = (k, p, sonra) => { const a = alan({ alt: 0, ust: 1e4, adim: 1, tur: 'sayi', birim: '', not: '', ...p }, k.includes('.') ? q.kk[k.slice(3)] : q[k], (v, bitti) => { if (k.includes('.')) q.kk[k.slice(3)] = v; else q[k] = v; if (sonra) sonra(v); if (bitti) { olay('zincir'); kos(120); } }); return a; };
  function ayarlar() {
    const b = D.penBirim, ac = [...panel.querySelectorAll('details')].map(e => e.open), g = (ad, i, ...ic) => h('details.grup', { open: ac.length ? ac[i] : i < 2 }, h('summary', ad), ...ic), derin = b === 'm', topo = D.grid && dizi(D.grid.topo).some(z => Math.abs(z) > .01);
    icerik(panel, 
      g(cev('Slice'), 0, s('method', { etiket: cev('Amplitude measure'), tur: 'secim:' + cev('Absolute sum|RMS|Single sample|Single sample, absolute') }),
        mod === 'film' && [s('thick', { etiket: cev('Slice thickness'), birim: b, alt: .01, adim: derin ? .05 : .5 }), s('overlap', { etiket: cev('Overlap'), birim: b, adim: derin ? .05 : .5, not: cev('At most half the thickness') }), s('t_start', { etiket: cev('Start'), birim: b, adim: derin ? .1 : 1 }), s('t_end', { etiket: cev('End'), birim: b, adim: derin ? .1 : 1 })],
        D.blok && s('proc', { etiket: cev('Use the processed 3D block'), tur: 'onay' }), derin && topo && s('followTopo', { etiket: cev('Slice parallel to the surface'), tur: 'onay' }), s('normTsl', { etiket: cev('Scale to 0-1'), tur: 'onay' })),
      g(cev('Interpolation'), 1, s('griding', { etiket: cev('Method'), tur: 'secim:' + cev('Linear|Inverse distance') }, ayarlar), s('dx_tsl', { etiket: cev('Slice cell'), birim: 'm', alt: .01, ust: q.dx, adim: .05, not: cev('Cannot be larger than the grid cell') }), q.griding === 2 && [s('radius', { etiket: cev('Search radius'), birim: 'm', alt: .1, ust: 100, adim: .5 }), s('power', { etiket: cev('Distance power'), alt: .5, ust: 10, adim: .5 })], s('nn_radius', { etiket: cev('Max. distance from a profile'), birim: cev('cells'), alt: 0, ust: 200, adim: 1, not: cev('Places farther away than this are left empty (nn_radius)') })),
      g('Grid', 2, s('dx', { etiket: cev('Cell'), birim: 'm', alt: .01, ust: 20, adim: .05 }, v => { if (q.dx_tsl > v) q.dx_tsl = v; }), s('kenar', { etiket: cev('Margin'), birim: 'm', ust: 100, adim: .5 }), s('dondur', { etiket: cev('Rotate the area to the smallest rectangle'), tur: 'onay' }), D.grid && h('p.not', { style: { color: 'var(--soluk)', fontSize: '13px' } }, cev('{0} × {1} cells, {2}% filled', D.grid.nx, D.grid.ny, Math.round(D.grid.dolu * 100)) + (D.grid.aci ? cev(', rotated by {0}°', D.grid.aci) : '') + cev('. Line spacing about {0} m.', yaz(D.araHat, 2)))),
      g(cev('Stripe filter'), 3, h('p', { style: { color: 'var(--soluk)', fontSize: '13px' } }, cev('Removes lines of one direction in the wavenumber domain (kk_pieslicefilter).')), s('kk.acik', { etiket: cev('On'), tur: 'onay' }, ayarlar), q.kk.acik && [s('kk.aci', { etiket: cev('Direction'), birim: '°', alt: -180, ust: 180, adim: 5 }), s('kk.acilim', { etiket: cev('Opening'), birim: '°', alt: 1, ust: 90, adim: 1 })]),
      g(cev('View'), 4, renkSec(D.gor.renkDilim, v => { D.gor.renkDilim = v; renkle(); }), sayiAlani({ etiket: cev('Clip extremes'), birim: '%', alt: 0, ust: 20, adim: .5 }, D.gor.kirpDilim, v => { D.gor.kirpDilim = v; renkle(); })));
  }
  const renkle = () => haritalar.forEach(H => H.m && H.dilim(H.m, ...H.mx));
  function harYap(oz) {
    const H = new Harita({ isaret: () => D.anom, ...oz }); H.hatlar = hatlar(); H.sinir(...(D.grid ? [D.grid.x, D.grid.y] : alanSinir()));
    H.uzerinde = (x, y, k) => { haritalar.forEach(z => { z.nokta = [x, y]; z.vurgu = k; if (z !== H) z.iste(); }); const o = { x: x.toFixed(2), y: y.toFixed(2), profil: P()[k].ad }, a = H.deger(x, y); if (a != null) o.genlik = yaz(a, 3); okumaYaz(oku, o); if (k === D.k && kes.ana()) { kes.imlec = [uzaklik(k, x, y), null]; kes.iste(); } };
    H.uzak = () => { haritalar.forEach(z => { z.nokta = aday ? [aday.x, aday.y] : null; z.vurgu = null; z.iste(); }); okumaYaz(oku, {}); };
    H.tikla = (x, y, k) => { aday = { x: +x.toFixed(2), y: +y.toFixed(2), profil: P()[k].ad }; D.k = k; haritalar.forEach(z => { z.secili = k; z.iste(); }); anomaliYaz(); kesitYukle(uzaklik(k, x, y)); }; H.secili = D.k; return H;
  }
  function uzaklik(k, x, y) { const p = P()[k], X = dizi(p.yx), Y = dizi(p.yy); let en = 1e9, i = 0; X.forEach((a, j) => { const d = Math.hypot(a - x, Y[j] - y); if (d < en) { en = d; i = j; } }); return p.L * i / Math.max(X.length - 1, 1); }
  function kur() {
    clearInterval(oynar); oynar = null; haritalar = []; film = null; D.dilMod = mod; const b = D.penBirim; let ic;
    if (mod === 'pencere') {
      ic = h('div.haritalar', { style: { flexDirection: genis ? 'column' : 'row' } }, D.pen.map((p, i) => { const H = harYap({}), r = PEN_RENK[i % 6], bas = sayiAlani({ etiket: cev('From'), birim: b, alt: 0, adim: b === 'm' ? .05 : .5 }, p.bas, (v, t) => { p.bas = Math.min(v, p.son - .01); bantlar(); if (t) { olay('zincir'); kos(80); } }), son = sayiAlani({ etiket: cev('To'), birim: b, alt: 0, adim: b === 'm' ? .05 : .5 }, p.son, (v, t) => { p.son = Math.max(v, p.bas + .01); bantlar(); if (t) { olay('zincir'); kos(80); } }); p._koy = () => { bas.koy(+p.bas.toFixed(2)); son.koy(+p.son.toFixed(2)); der.textContent = derYaz(p); }; const der = h('small', derYaz(p)); haritalar.push(H);
        return h('div.pencere', { style: { '--r': r, gridTemplateColumns: genis ? null : '1fr', 'grid-template-rows': genis ? null : 'auto 1fr' } }, h('div.bilgi', h('div.satir', h('input.ad', { value: p.ad, 'aria-label': cev('Window name'), onchange: e => { p.ad = e.target.value || p.ad; bantlar(); olay('zincir'); } }), D.pen.length > 1 && simgeDugme(IM.sil, cev('Delete window'), () => { D.pen.splice(i, 1); kur(); bantlar(); olay('zincir'); kos(); })), bas, son, der), H.e); }));
    } else if (mod === 'film') {
      const H = harYap({ ortala: true }), ad = h('b'), enr = new Tuval('enerji'), kay = h('input', { type: 'range', min: 0, max: 1, value: 0, 'aria-label': cev('Slice'), style: { flex: 1, width: 'auto' }, oninput: () => film.git(+kay.value) }), oy = simgeDugme(IM.oynat, cev('Play'), () => { if (oynar) { clearInterval(oynar); oynar = null; icerik(oy, IM.oynat()); } else { icerik(oy, IM.dur()); oynar = setInterval(() => { if (!sayfa.isConnected) { clearInterval(oynar); return; } film.git((film.i + 1) % Math.max(film.n, 1)); }, 380); } }); haritalar.push(H);
      film = { i: D.filmI || 0, n: 0, git(i) { film.i = D.filmI = i; kay.value = i; const y = film.y; if (!y) return; H.dilim(y.dilim[i], y.x, y.y); const a = dizi(y.aralik[i]); ad.textContent = a[0] === a[1] ? `${yaz(a[0], 2)} ${y.birim}` : `${yaz(a[0], 2)} - ${yaz(a[1], 2)} ${y.birim}` + (y.birim === 'ns' ? cev(', about {0} - {1} m', (a[0] * D.v / 2).toFixed(2), (a[1] * D.v / 2).toFixed(2)) : ''); enr.iste(); bantlar(); }, kay };
      enr.cizim = g => { const G = D.grid; if (!G) return; const v = G.enerji.v, n = v.length, W = enr.w, Y = enr.y, X = t => 8 + t / G.t[1] * (W - 16); let en = 0; for (const a of v) if (a > en) en = a; g.fillStyle = '#F3F6F5'; g.fillRect(0, 0, W, Y); D.pen.forEach((p, i) => { g.fillStyle = PEN_RENK[i % 6] + '44'; g.fillRect(X(p.bas), 0, X(p.son) - X(p.bas), Y); }); g.beginPath(); g.moveTo(X(0), Y); for (let i = 0; i < n; i++) g.lineTo(X(G.t[0] + (G.t[1] - G.t[0]) * i / (n - 1)), Y - 4 - (v[i] / en) ** .5 * (Y - 12)); g.lineTo(X(G.t[1]), Y); g.fillStyle = 'rgba(15,61,70,.75)'; g.fill(); if (film.y) { const a = dizi(film.y.aralik[film.i]); g.fillStyle = RENK.kor; g.fillRect(X(a[0]), 0, Math.max(2, X(a[1]) - X(a[0])), 4); g.fillRect(X((a[0] + a[1]) / 2) - 1, 0, 2, Y); } };
      const tut = e => { if (!film.y || !(e.buttons & 1)) return; const t = (enr.yer(e)[0] - 8) / (enr.w - 16) * D.grid.t[1], A = film.y.aralik; let i = A.findIndex(a => t < dizi(a)[1]); film.git(i < 0 ? A.length - 1 : i); }; enr.c.addEventListener('pointerdown', tut); enr.c.addEventListener('pointermove', tut); enr.c.title = cev('Mean amplitude against time. Click to go to that slice.');
      ic = h('div.film', h('div.satir', oy, ad, kay, h('button.kucuk', { onclick: () => { if (!film.y) return; const a = dizi(film.y.aralik[film.i]); D.pen.push({ ad: cev('Window {0}', D.pen.length + 1), bas: a[0], son: a[1] === a[0] ? a[0] + .5 : a[1] }); bildir(cev('The slice was added to the windows.'), 'iyi'); olay('zincir'); bantlar(); } }, cev('Keep as window'))), H.e, enr.e); film.enr = enr;
    } else { const H = harYap({ ortala: true, yumusak: false, gor: () => ({ renkDilim: 'viridis', kirpDilim: 0 }) }); haritalar.push(H); ic = h('div.film', h('p', { style: { color: 'var(--soluk)' } }, cev('Number of traces in each cell. Empty cells are filled by interpolation.')), H.e); }
    if (mod === 'pencere') ic.style.flex = '1'; icerik(orta, h('div.dilim-orta', { style: { flex: genis && mod !== 'pencere' ? '.62' : null } }, ic, an)); ayarlar(); if (haritalar[0]) renkle();
  }
  const derYaz = p => D.penBirim === 'ns' ? cev('About {0} - {1} m', (p.bas * D.v / 2).toFixed(2), (p.son * D.v / 2).toFixed(2)) : cev('{0} m thick', (p.son - p.bas).toFixed(2));
  function bantlar() {
    if (film && film.enr) film.enr.iste(); if (mod === 'film' && film && film.y) { const a = dizi(film.y.aralik[film.i]); kes.tutamak = [{ tip: 'bant', bas: a[0], son: Math.max(a[1], a[0] + .01), renk: RENK.kor, ad: cev('Slice'), enAz: .01, on: (b, bitti) => { const m = (b.bas + b.son) / 2, i = film.y.aralik.findIndex(z => m < dizi(z)[1]); if (i >= 0 && i !== film.i) film.git(i); else if (bitti) bantlar(); } }]; }
    else kes.tutamak = D.pen.map((p, i) => ({ tip: 'bant', bas: p.bas, son: p.son, renk: PEN_RENK[i % 6], ad: p.ad, enAz: D.penBirim === 'm' ? .02 : .2, on: (b, bitti) => { p.bas = +b.bas.toFixed(2); p.son = +b.son.toFixed(2); p._koy && p._koy(); if (bitti) { olay('zincir'); kos(30); } } })); kes.iste();
  }
  async function cal() {
    const n = ++no; try {
      const onceB = D.penBirim, G = await gridSagla(); if (n !== no || !sayfa.isConnected) return; if (onceB !== D.penBirim) { kur(); } haritalar.forEach(H => H.sinir(G.x, G.y));
      if (mod === 'grid') { const u = G.say.v, m = { v: new Int16Array(u.length), n: G.say.n, c: 1 }; for (let i = 0; i < u.length; i++) m.v[i] = u[i] || -32768; haritalar[0].dilim(m, G.x, G.y); ayarlar(); bantlar(); return; }
      const o = { ...q, normTsl: q.normTsl ? 1 : 0 }; if (mod === 'pencere') o.pencere = D.pen.map(p => [p.bas, p.son]);
      const y = await Is.sur(cev('Calculating slices'), iste('dilim', o, { kanal: 'dilim' })); if (!y || n !== no) return; y.dilim = dizi(y.dilim); y.aralik = dizi(y.aralik); if (y.aralik.length && typeof y.aralik[0] === 'number') y.aralik = [y.aralik];
      if (mod === 'pencere') y.dilim.forEach((m, i) => haritalar[i] && haritalar[i].dilim(m, y.x, y.y)); else { film.y = y; film.n = y.dilim.length; film.kay.max = film.n - 1; film.git(Math.min(film.i, film.n - 1)); }
      ayarlar(); bantlar();
    } catch (e) { hataGoster(e); }
  }
  async function kesitYukle(x) {
    const n = ++kno_, k = D.k; try { const y = await iste('kesitler', { k: k + 1, A: zincir() }, { kanal: 'kesitler' }); if (!y || n !== kno_) return; y.x = dizi(y.x); y.t = dizi(y.t); kesAd.textContent = cev('Processed section, ') + P()[k].ad; if (x != null) kes.imlec = [x, null]; kes.veri(y, y, true); bantlar(); } catch (e) { hataGoster(e); }
  }
  function anomaliYaz() {
    icerik(an, h('h2', cev('Anomalies')), aday ? h('div', { style: { padding: '8px 0' } }, h('small', `x = ${aday.x.toFixed(2)}, y = ${aday.y.toFixed(2)}, ${aday.profil}`), h('button.dugme.ana', { style: { marginTop: '6px' }, onclick: () => { D.anom.push({ ...aday, not: '' }); aday = null; anomaliYaz(); haritalar.forEach(H => { H.nokta = null; H.iste(); }); olay('zincir'); const g = an.querySelectorAll('.anomali input'); g[g.length - 1] && g[g.length - 1].focus(); } }, cev('Place a mark here'))) : h('p', { style: { color: 'var(--soluk)', fontSize: '13px', padding: '6px 0' } }, cev('Click on the map: the nearest profile opens below, and you can place a mark.')),
      ...D.anom.map((a, i) => h('div.anomali', h('b', i + 1), h('div', h('input', { value: a.not || '', placeholder: cev('Write a note'), 'aria-label': cev('Note for anomaly {0}', i + 1), onchange: e => { a.not = e.target.value; olay('zincir'); } }), h('small', `${a.x.toFixed(2)}, ${a.y.toFixed(2)}  ${a.profil}`)), simgeDugme(IM.sil, cev('Delete mark'), () => { D.anom.splice(i, 1); anomaliYaz(); haritalar.forEach(H => H.iste()); olay('zincir'); }))));
  }
  kes.oku = (x, t) => { if (x == null || t == null) { okumaYaz(oku, {}); return; } const p = P()[D.k], X = dizi(p.yx), u = x / p.L * (X.length - 1), i = sinirla(Math.round(u), 0, X.length - 1), pt = [X[i], dizi(p.yy)[i]]; haritalar.forEach(H => { H.nokta = pt; H.iste(); }); okumaYaz(oku, { x: pt[0].toFixed(2), y: pt[1].toFixed(2), [kes.ana().birim === 'ns' ? 'zaman' : 'derinlik']: yaz(t, 2) + ' ' + kes.ana().birim }); };
  const sayfa = h('div.duzen', h('aside.sol', h('header', h('h2', cev('Slices'))), panel), h('section.orta', h('div.cubuk', parcali([{ ad: cev('Windows'), v: 'pencere' }, { ad: 'Film', v: 'film' }, { ad: cev('Grid coverage'), v: 'grid' }], mod, v => { mod = v; kur(); cal(); }), h('button.kucuk', { onclick: () => { const s_ = D.pen[D.pen.length - 1]; D.pen.push({ ad: cev('Window {0}', D.pen.length + 1), bas: s_.son, son: +(s_.son + (s_.son - s_.bas)).toFixed(2) }); mod = 'pencere'; olay('zincir'); sayfayaGit('dilimler'); } }, cev('Add window')), h('span.esnek'), oku), orta, h('div.kes-alt', kesAd, kes.e)));
  anomaliYaz(); kur(); cal().then(() => kesitYukle()); sayfa._kes = kes; sayfa._har = () => haritalar; sayfa._film = () => film; return sayfa;
}

function sayfaUc() {
  const uc = new Uc(); uc.v = D.v; let mod = D.ucMod || 'hacim', kirli = !D.blok; const yan = h('div', { style: { padding: '18px 18px 18px' } }), dug = h('button.dugme.ana', { onclick: () => hesapla() }, cev('Calculate block')), bilgi = h('small');
  uc.igne = D.anom; Object.assign(uc, D.ucAyar || {});
  const kar = new Karot({ al: () => D.A3, tanim: tanim3, katalog: () => D.prog.adimlar3, ust: cev('Gridded data'), alt: cev('3D block'), degisti: () => { kirli = true; dugme(); olay('zincir'); }, baslangic: id => id === 'mig3' ? { v: D.v } : id === 'idw' ? { r: Math.max(.5, +(D.araHat * 1.1).toFixed(1)) } : id === 'dogrusal' ? { radius: Math.max(.5, +(D.araHat * 1.1).toFixed(1)) } : {} });
  const dugme = () => { dug.textContent = kirli ? cev('Calculate block') : cev('Block is up to date'); dug.disabled = !kirli; };
  const sr = (ad, al, koy, a, b, ad_ = .01, yz = v => v.toFixed(2)) => { const d = h('b', yz(al())); return h('label.alan', h('span.et.sabit', ad), h('input', { type: 'range', min: a, max: b, step: ad_, value: al(), oninput: e => { koy(+e.target.value); d.textContent = yz(al()); uc.kaba = .5; uc.iste(); clearTimeout(uc.kz); uc.kz = setTimeout(() => { uc.kaba = 1; uc.iste(); }, 160); sakla(); } }), h('span', { style: { minWidth: '52px', textAlign: 'right' } }, d)); };
  const sakla = () => { const { denge, gizle, esik, yogun, abarti, kesit, kaz, sinA, sinB, renkH, renkK, az, yuk, uzk } = uc; D.ucAyar = { denge, gizle, esik, yogun, abarti, kesit, kaz, sinA, sinB, renkH, renkK, az, yuk, uzk }; };
  function denetim() {
    const b = D.blok, m = i => { const e = [b && b.x, b && b.y, b && b.t][i]; return u => !e ? '' : i < 2 ? (e[0] + u * (e[1] - e[0])).toFixed(1) + ' m' : ((e[0] + u * (e[1] - e[0])) * (b.birim === 'ns' ? D.v / 2 : 1)).toFixed(2) + ' m'; };
    icerik(yan, h('h3.bolum', cev('View')), sr(cev('Vertical exaggeration'), () => uc.abarti || 2, v => { uc.abarti = v; }, .5, 8, .1, v => v.toFixed(1) + ' ×'),
      mod !== 'cit' && onayAlani({ etiket: cev('Balance depths'), not: cev('Display only: divides each depth by its own amplitude level. Not used in calculations.') }, uc.denge, v => { uc.denge = !!v; if (D.blok) uc.blok(D.blok); sakla(); }),
      mod === 'hacim' ? [sr(cev('Threshold'), () => uc.esik, v => { uc.esik = v; }, .02, .95), sr(cev('Density'), () => uc.yogun, v => { uc.yogun = v; }, 1, 60, 1, v => v.toFixed(0)), sr(cev('Cut from top'), () => uc.sinA[2], v => { uc.sinA = [uc.sinA[0], uc.sinA[1], Math.min(v, uc.sinB[2] - .02)]; }, 0, .98, .01, m(2)), sr(cev('Cut from bottom'), () => uc.sinB[2], v => { uc.sinB = [1, uc.sinB[1], Math.max(v, uc.sinA[2] + .02)]; }, .02, 1, .01, m(2)), sr(cev('Cut from front'), () => uc.sinA[1], v => { uc.sinA = [0, Math.min(v, .97), uc.sinA[2]]; }, 0, .97, .01, m(1)), renkSec(uc.renkH, v => { uc.renkH = v; uc.iste(); sakla(); }, ['kor', 'gley', 'viridis', 'turbo', 'gri'])]
        : [mod === 'kesit' && [0, 1, 2].map(i => sr([cev('x section'), cev('y section'), cev('Horizontal slice')][i], () => uc.kesit[i], v => { uc.kesit = uc.kesit.map((q, j) => j === i ? v : q); }, 0, 1, .005, m(i))), sr(cev('Contrast'), () => uc.kaz, v => { uc.kaz = v; }, .5, 6, .1, v => v.toFixed(1)), mod === 'cit' && sr(cev('Hide weak values'), () => uc.gizle, v => { uc.gizle = v; }, 0, .95), renkSec(uc.renkK, v => { uc.renkK = v; uc.iste(); sakla(); })],
      mod === 'cit' && [h('h3.bolum', cev('Profiles')), h('div', uc.cit.map(c => onayAlani({ etiket: c.ad }, c.ac, v => { c.ac = !!v; uc.iste(); })))],
      h('div.satir', { style: { flexWrap: 'wrap', gap: '6px', marginTop: '10px' } }, [[cev('Oblique'), 'egik'], [cev('Top'), 'ust'], [cev('Front'), 'on'], [cev('Side'), 'yan']].map(([a, k]) => h('button.kucuk', { onclick: () => { uc.bakis(k); sakla(); } }, a)), h('button.kucuk', { onclick: async () => { uc.ciz(); const y = await iste('resim', { ad: 'gpr_3b.png', b: uc.c.toDataURL('image/png').split(',')[1] }).catch(hataGoster); if (y) bildir(cev('Picture saved.'), 'iyi'); } }, cev('Save picture'))));
  }
  // Benzerlik yumuşatması yavaştır ve sürerken durdurulamaz: süreyi önceden söyle. (Ölçüm: 0.5 milyon hücre, 4 eğim, 6 dakika)
  function uzunMu() {
    const a = zincir(D.A3).find(q => q.acik && q.id === 'semb'); if (!a) return Promise.resolve(true);
    const q = a.par, eg = Math.max(1, Math.floor((q.dtmax - q.dtmin) / q.dtinc) + 1), dk = D.grid.nx * D.grid.ny * D.grid.nt * eg * (q.sembwin / 5) ** 2 * 1.8e-4 / 60; if (dk < 1) return Promise.resolve(true);
    return new Promise(ol => { const w = pencereAc(cev('This calculation takes long'), h('p', cev('Semblance smoothing takes about {0} on this grid. During that time the window does not respond and the calculation cannot be stopped. To shorten it, use a larger grid cell or a narrower dip range.', dk < 90 ? cev('{0} minutes', Math.round(dk)) : cev('{0} hours', (dk / 60).toFixed(1)))), h('div.satir', { style: { marginTop: '18px' } }, h('button.dugme.ana', { onclick: () => { w.kapat(); ol(true); } }, cev('Start calculation')), h('button.dugme', { onclick: () => { w.kapat(); ol(false); } }, cev('Cancel')))); });
  }
  async function hesapla() {
    try { await gridSagla(); if (!D.blok || kirli) { if (!(await uzunMu())) { dugme(); return; } const y = await Is.sur(cev('Calculating the 3D block'), iste('blok', { A3: zincir(D.A3).filter(a => a.acik) })); y.n = dizi(y.n); D.blok = y; kirli = false; } uc.blok(D.blok); uc.ciz(); bilgi.textContent = cev('{0} × {1} × {2} cells', dizi(D.blok.tam)[1], dizi(D.blok.tam)[0], dizi(D.blok.tam)[2]); dugme(); denetim(); kar.hataKoy(null); }
    catch (e) { hataGoster(e); dugme(); }
  }
  async function cit() { try { const an = JSON.stringify(zincir()); if (!D.citV || D.citAn !== an) { D.citV = dizi(await Is.sur(cev('Preparing profiles'), iste('cit', { A: zincir() }))); D.citAn = an; } uc.citKoy(D.citV.map(q => ({ ...q, gx: dizi(q.gx), gy: dizi(q.gy), u: dizi(q.u), t: dizi(q.t) }))); uc.ciz(); denetim(); } catch (e) { hataGoster(e); } }
  const ac = v => { mod = D.ucMod = uc.mod = v; sol.hidden = v === 'cit'; denetim(); if (v === 'cit') cit(); else hesapla(); }, sol = h('div', h('div.karot-sar', kar.e), h('div', { style: { padding: '6px 18px 0' } }, h('div.satir', dug, bilgi)));
  const sayfa = h('div.duzen', h('aside.sol', h('header', h('h2', cev('3D block'))), h('div.kay', { style: { padding: 0 } }, sol, yan)), h('section.orta', h('div.cubuk', parcali([{ ad: cev('Volume'), v: 'hacim' }, { ad: cev('Sections'), v: 'kesit' }, { ad: cev('Profile fence'), v: 'cit' }], mod, ac), h('small', cev('Drag to rotate, use the wheel to zoom.'))), uc.e));
  const ilk = D.blok && D.grid && D.grid.an === JSON.stringify([zincir().filter(a => a.acik), D.dil.dx, D.dil.dondur, D.dil.kenar]); if (!ilk) { D.blok = null; kirli = true; } dugme(); sayfa._uc = uc; ac(mod); return sayfa;
}
