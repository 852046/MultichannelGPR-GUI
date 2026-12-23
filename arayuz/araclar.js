// Araçlar (özgün betikler) ve Dışa aktar sayfaları.
'use strict';
const TUR = { cihaz: 'Convert instrument data', cok: 'Multichannel systems', iki: '2D processing', grid: '3D grid and slices', hiz: 'Velocity and CMP', goster: 'Viewing', yaz: 'Saving' };
const betikler = () => dizi(D.prog.betikler);

// Betiğin baştaki ayarlarını form olarak verir. d: değişenler (ad -> MATLAB metni)
function betikFormu(b, d) {
  const P_ = dizi(b.par); if (!P_.length) return h('p.bos', cev('This script has no settings at the top.'));
  return h('div', P_.map(p => {
    const v0 = d[p.k] ?? p.v, id = 'p_' + p.k; let g;
    const koy = v => { if (v === p.v) delete d[p.k]; else d[p.k] = v; };
    if (p.tur === 'onay') g = h('label.alan.onay', { style: { margin: 0 } }, h('input', { type: 'checkbox', id, checked: v0 === '1', onchange: e => koy(e.target.checked ? '1' : '0') }), h('span.dugme-iz'));
    else if (p.tur === 'yazi') g = h('span.kutu', h('input', { type: 'text', id, value: v0.slice(1, -1), onchange: e => koy(`'${e.target.value.replace(/'/g, '')}'`) }));
    else g = h('span.kutu', h('input', { type: 'text', id, value: v0, onchange: e => { let v = e.target.value.trim(); if (p.tur === 'sayi') v = v.replace(',', '.'); if (!v || (p.tur === 'sayi' && !isFinite(+v) && !/^[\w\[\]().*\/+\-: ]+$/.test(v))) { e.target.value = d[p.k] ?? p.v; return; } koy(v); } }));
    return h('div.par', h('label', { for: id }, p.k), g, h('p', p.ac));
  }));
}
// Betiği ayrı MATLAB'de başlatır, bitene dek izler. on(durum) her yoklamada çağrılır.
async function betikYurut(b, d, sec, on = () => {}) {
  const y = await iste('betikKos', { dosya: b.dosya, deger: d, klasor: sec.klasor || '', gizli: !!sec.gizli }); on({ durum: 'aciliyor', gunluk: '', no: y.no });
  for (;;) { await new Promise(r => setTimeout(r, 1800)); if (sec.dur && sec.dur()) return null; const s = await iste('betikDurum', { no: y.no }); on({ ...s, no: y.no }); if (s.durum === 'bitti') return s; if (s.durum.startsWith('hata')) { if (sec.matYeter && s.mat) return s; const e = new Error(s.durum.slice(6)); e.gunluk = s.gunluk; throw e; } }
}
const DURUM_AD = d => d === 'aciliyor' ? cev('Starting MATLAB; the first start can take half a minute.') : d === 'calisiyor' ? cev('Running. The script opens its windows in a separate MATLAB.') : d === 'bitti' ? cev('Finished.') : d.startsWith('hata') ? cev('The script stopped: ') + d.slice(6) : '';

function sayfaAraclar() {
  D.arac = D.arac || { sec: betikler()[0].dosya, d: {}, is: {} }; const A = D.arac, ara = h('input.ara', { type: 'search', placeholder: cev('Search tools'), 'aria-label': cev('Search tools') }), L = h('div.kay'), F = h('section.form');
  function liste() {
    const q = ara.value.toLocaleLowerCase(DIL); L.replaceChildren(); for (const t in TUR) { const s = betikler().filter(b => b.tur === t && (!q || (b.ad + b.aciklama + b.dosya).toLocaleLowerCase(DIL).includes(q))); if (s.length) L.append(h('h3.bolum', cev(TUR[t])), ...s.map(b => h('button.arac', { 'aria-current': String(b.dosya === A.sec), onclick: () => { A.sec = b.dosya; liste(); form(); F.scrollTop = 0; } }, h('b', b.ad), h('small', b.dosya.split('/').pop())))); }
    if (!L.children.length) L.append(h('p.bos', cev('No tool with this name.')));
  }
  function form() {
    const b = betikler().find(q => q.dosya === A.sec), d = A.d[b.dosya] = A.d[b.dosya] || {}, durum = h('p', { role: 'status' }), gun = h('pre.gunluk', { hidden: true }); let yer = A.klasor ?? (D.veri && D.veri.klasor ? D.veri.klasor : ''), sor = b.klasorSorar && !yer;
    const yerAd = h('span', { style: { overflowWrap: 'anywhere', flex: 1 } }), yerYaz = () => { yerAd.textContent = sor ? cev('The script will ask when it starts') : yer; }; yerYaz();
    const goster = s => { durum.textContent = DURUM_AD(s.durum); if (s.gunluk && s.gunluk.trim()) { gun.hidden = false; gun.textContent = s.gunluk; gun.scrollTop = gun.scrollHeight; } };
    if (A.is[b.dosya]) goster(A.is[b.dosya]);
    const kos = h('button.dugme.ana', { onclick: async () => {
      kos.disabled = true; try { const s = await betikYurut(b, d, { klasor: b.klasorSorar && !sor ? yer : '' }, q => { A.is[b.dosya] = q; if (A.sec === b.dosya && F.isConnected) { durumAl(q); } }); bildir(cev('{0}: finished.', b.ad), 'iyi', s.mat ? { ad: cev('Open result'), yap: () => veriAc(s.mat, 'mat') } : null); } catch (e) { bildir(`${b.ad}: ${e.message}`, 'hata'); } kos.disabled = false;
    } }, cev('Run')), durumAl = q => { if (F._b === b.dosya) goster(q); };
    F._b = b.dosya;
    icerik(F, h('h1', b.ad), h('p', b.aciklama), h('p', h('code', b.dosya), cev('. The original file is not changed; a copy with your settings runs in a separate MATLAB.')),
      b.klasorSorar && h('div.satir', { style: { margin: '16px 0 4px', maxWidth: '1040px' } }, h('b', cev('Folder')), yerAd, h('button.kucuk', { onclick: async () => { const y = await iste('klasorSec', { bas: yer }).catch(hataGoster); if (y) { yer = A.klasor = y; sor = false; yerYaz(); } } }, cev('Choose')), h('button.kucuk', { onclick: () => { sor = true; yerYaz(); } }, cev('Let the script ask'))),
      h('div.satir', { style: { margin: '16px 0' } }, kos, h('button.dugme', { onclick: () => { A.d[b.dosya] = {}; form(); } }, cev('Reset settings')), b.girdiIster && h('small', cev('This script asks questions in the MATLAB command window; answer there.'))), durum, gun, h('h2.bolum', cev('Settings')), betikFormu(b, d));
  }
  ara.addEventListener('input', liste); liste(); form();
  return h('div.araclar', h('aside.sol', h('header', h('h2', cev('Tools'))), h('div', { style: { padding: '0 18px 10px' } }, ara), L), F);
}

function sayfaAktar() {
  const S = D.akt = D.akt || { kok: '', sec: { radar: true, adim: false, dilim: true, geodilim: true, tablo: true, mat: true, segy: false, geo: false }, dpi: 300, bicim: 'png', prof: P().map(() => true), constoff: 0 }; if (S.prof.length !== P().length) S.prof = P().map(() => true);
  const son = h('div'), yerAd = h('span', { style: { flex: 1, overflowWrap: 'anywhere' } }, S.kok);
  if (!S.kok) iste('aktarYeri', {}).then(y => { S.kok = S.kok || y; yerAd.textContent = S.kok; }).catch(hataGoster);
  const oge = (k, ad, ac) => h('label.sec-oge', h('span', h('input', { type: 'checkbox', checked: S.sec[k], onchange: e => { S.sec[k] = e.target.checked; } }), h('span.dugme-iz', { style: { display: 'block' } })), h('span', h('b', ad), h('small', ac)));
  async function yaz_() {
    if (!Object.values(S.sec).some(Boolean)) { bildir(cev('Choose at least one output first.')); return; } const p = S.prof.map((v, i) => v ? i + 1 : 0).filter(Boolean); if (!p.length) { bildir(cev('Choose at least one profile first.')); return; }
    try {
      if (S.sec.dilim || S.sec.mat || S.sec.segy) await gridSagla().catch(e => { if (e.tur === 'gpr:iptal') throw e; bildir(cev('The grid could not be built, slices will be skipped: ') + e.message, 'hata'); });
      const y = await Is.sur(cev('Writing files'), iste('aktar', { kok: S.kok, sec: S.sec, A: zincir(), profiller: p, dpi: S.dpi, kirp: D.gor.kirp, renk: D.gor.renk, renkDilim: D.gor.renkDilim, bicim: S.bicim, dilim: D.dil, pencereler: D.pen, anomaliler: D.anom, olcumler: D.olcum, v: D.v, constoff: S.constoff })), L = dizi(y.dosyalar), U = dizi(y.uyarilar);
      icerik(son, h('h2.bolum', cev('{0} outputs written', L.length)), ...U.map(u => h('p.uyari', { style: { margin: '4px 0', color: '#8A3F06' } }, u)), h('div.satir', { style: { margin: '10px 0' } }, h('button.dugme.ana', { onclick: () => iste('goster', { yol: y.kok }).catch(hataGoster) }, cev('Open folder'))), h('ul.yazilan', L.map(q => h('li', q)))); son.scrollIntoView({ block: 'nearest' }); bildir(cev('Files written.'), 'iyi');
    } catch (e) { hataGoster(e); }
  }
  return h('section.form', { style: { height: '100vh' } }, h('h1', cev('Export')), h('div.satir', { style: { margin: '18px 0', maxWidth: '1080px' } }, h('b', cev('Folder')), yerAd, h('button.kucuk', { onclick: async () => { const y = await iste('klasorSec', { baslik: cev('Folder for the output') }).catch(hataGoster); if (y) { S.kok = y; yerAd.textContent = y; } } }, cev('Change')), h('button.dugme.ana', { onclick: yaz_ }, cev('Write files'))),
    h('div.ikili', h('div', oge('radar', cev('Radargram figures'), cev('Raw, processed, side by side and spectrum')), oge('adim', cev('Step-by-step figures'), cev('The section after each step of the chain')), oge('dilim', cev('Slice figures'), cev('The windows with your marks, plus the whole series')), oge('geodilim', cev('Georeferenced slices'), cev('PNG and .pgw files that load in place in a GIS')), oge('tablo', cev('Excel tables'), cev('Profiles, processing chain, velocity picks, slice settings, anomalies'))),
      h('div', oge('mat', cev('MultichannelGPR files'), cev('.mat data, settings.txt, 3D_Grid_R1 and Timeslices folders; the program\'s own scripts can open them')), oge('segy', 'SEG-Y', cev('Profiles and, if built, the 3D grid')), oge('geo', 'GeoJSON', cev('Profile lines and anomalies')))),
    h('div.ikili', { style: { marginTop: '22px' } }, h('div', h('h2.bolum', cev('Figures')), secimAlani({ etiket: cev('Format'), secenek: [{ ad: 'PNG', v: 'png' }, { ad: 'PDF', v: 'pdf' }, { ad: 'TIFF', v: 'tif' }] }, S.bicim, v => { S.bicim = v; }), sayiAlani({ etiket: cev('Resolution'), birim: 'dpi', alt: 72, ust: 1200, adim: 50, tam: true }, S.dpi, v => { S.dpi = v; }), h('p', { style: { color: 'var(--soluk)', fontSize: '13px' } }, cev('Colours and contrast as on screen: {0}, slices {1}.', cev(SKALA_AD[D.gor.renk]), cev(SKALA_AD[D.gor.renkDilim])))),
      h('div', h('h2.bolum', cev('Profiles')), h('div.prof-iki', { style: { '--n': Math.ceil(P().length / 2) } }, P().map((p, i) => onayAlani({ etiket: p.ad }, S.prof[i], v => { S.prof[i] = !!v; }))))), son);
}
