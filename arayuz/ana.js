// Sayfa geçişleri, veri açma, oturum.
'use strict';
const SAYFA = { veri: ['Data', sayfaVeri], isleme: ['Processing', sayfaIsleme], dilimler: ['Slices', sayfaDilimler], uc: ['3D', sayfaUc], hiz: ['Velocity', sayfaHiz], araclar: ['Tools', sayfaAraclar], aktar: ['Export', sayfaAktar] };
let sayfaE = null;
const DIL_AD = { en: 'English', tr: 'Türkçe' };
function dilSec() {
  const e = h('select.dil', { 'aria-label': 'Language', title: 'Language', onchange: async () => { try { dilKoy(await iste('dil', { dil: e.value })); sayfayaGit(D.sayfa); } catch (x) { hataGoster(x); } } }, dizi(D.prog.diller).map(k => h('option', { value: k, selected: k === DIL }, DIL_AD[k] || k)));
  return e;
}
function sayfayaGit(ad) {
  if (!D.veri && ad !== 'araclar') ad = 'acilis'; D.sayfa = ad; const c = bul('#cetvel'); c.hidden = ad === 'acilis';
  const dg = (k, m, on) => h('button', { 'aria-current': k === ad ? 'page' : null, onclick: on || (() => sayfayaGit(k)) }, m);
  icerik(c, ...(D.veri ? Object.entries(SAYFA).map(([k, [m]]) => dg(k, cev(m))) : [dg('acilis', cev('Start')), dg('araclar', cev('Tools'))]), dilSec(), D.veri && h('button.son', { onclick: oturumYaz }, cev('Save session')));
  icerik(bul('main'), sayfaE = ad === 'acilis' ? sayfaAcilis() : SAYFA[ad][1]());
}
document.addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && !(e.ctrlKey && e.target.type === 'range')) return; if (sayfaE && sayfaE._tus && sayfaE._tus(e)) e.preventDefault(); });

// --- veri
async function veriSec() {
  try {
    const k = await iste('klasorSec', { baslik: cev('Choose the folder that contains the GPR data') }); if (!k) return; const y = await Is.sur(cev('Checking the folder'), iste('tani', { klasor: k })), L = dizi(y.bicimler);
    if (L.length === 1 && !dizi(L[0].betik).length) return veriAc(L[0].klasor || k, L[0].bicim === 'altmat' ? 'mat' : L[0].bicim); bicimSec(k, L);
  } catch (e) { hataGoster(e); }
}
function pencereAc(baslik, ...ic) {
  const kapat = () => { d.remove(); document.removeEventListener('keydown', esc); }, esc = e => { if (e.key === 'Escape') kapat(); }, g = h('div'), d = h('div.pencere-dis', h('div.kutu-pencere', { role: 'dialog', 'aria-modal': 'true', 'aria-label': baslik }, h('header', h('h2', baslik), simgeDugme(IM.kapat, cev('Close'), () => { kapat(); d.kapandi = true; })), g)); g.append(...ic); document.addEventListener('keydown', esc); document.body.append(d); const b = bul('button.bicim, button.dugme', g); (b || bul('button', d)).focus(); return { kapat, g, d };
}
function bicimSec(k, L) {
  if (!L.length) { const p = pencereAc(cev('No recognised GPR data in this folder'), h('p', cev('Recognised files: MALA (.rad, .rd3, .rd7), GSSI (.DZT), Sensors & Software (.HD, .DT1), ImpulseRadar (.iprb), Radarteam and Proceq (.sgy), MultichannelGPR (radargrams.mat). Choose the folder that directly contains the files.')), h('div.satir', { style: { marginTop: '16px' } }, h('button.dugme.ana', { onclick: () => { p.kapat(); veriSec(); } }, cev('Choose another folder')))); return; }
  const p = pencereAc(L.length > 1 ? cev('Which data should be opened?') : L[0].ad); const sec = b => { const S = dizi(b.betik); if (!S.length) { p.kapat(); veriAc(b.klasor || k, b.bicim === 'altmat' ? 'mat' : b.bicim); } else donustur(p, k, b, S); };
  if (L.length === 1) sec(L[0]); else p.g.append(...L.map(b => h('button.bicim', { onclick: () => sec(b) }, h('b', b.ad), h('small', `${b.sayi} ${b.birim}. ${b.aciklama}`))));
}
function donustur(p, k, b, S) {
  let i = 0; const d = {}, kap = h('div'), durum = h('p', { role: 'status', style: { margin: '10px 0' } }), gun = h('pre.gunluk', { hidden: true }), al = () => betikler().find(q => q.dosya === S[i]);
  const ciz = () => { if (!d[i]) { d[i] = { ...b.ayar }; for (const q of dizi(al().par)) { if (q.k === 'export2mat' || q.k === 'rad') d[i][q.k] = '1'; if (q.k === 'userawdata') d[i][q.k] = '0'; } } icerik(kap, betikFormu(al(), d[i])); };   // .mat olmadan veri açılamaz
  const bas = h('button.dugme.ana', { onclick: async () => { bas.disabled = true; try { const B = al(), kos = () => betikYurut(B, d[i], { klasor: k, gizli: !B.girdiIster, matYeter: true, dur: () => !p.d.isConnected }, q => { durum.textContent = DURUM_AD(q.durum); if (q.gunluk.trim()) { gun.hidden = false; gun.textContent = q.gunluk; gun.scrollTop = gun.scrollHeight; } }); let ham = false, s = await kos(); if (s && !s.mat && /Creating default file[\s\S]*start script again/.test(s.gunluk)) { await iste('adimsiz', { klasor: k, dosya: (d[i].settings || "'settings.txt'").slice(1, -1) }); s = await kos(); ham = true; } if (!s) return; if (!s.mat) throw new Error(cev('The script finished but no radargrams.mat was found. Check the output below.')); p.kapat(); if (!await veriAc(s.mat, 'mat')) return; if (ham) bildir(cev('The data was opened without processing. Build the chain on the Processing page.')); if (s.durum.startsWith('hata')) bildir(cev('The script stopped after writing radargrams.mat: {0}. Check that all profiles are there.', s.durum.slice(6).replace(/\.$/, ''))); } catch (e) { durum.textContent = cev('Could not convert: ') + e.message; } bas.disabled = false; } }, cev('Convert and open'));
  icerik(p.g, h('p', cev('Found {0} {1}. {2} The output is written into the data folder.', b.sayi, b.birim, b.aciklama)), S.length > 1 && secimAlani({ etiket: cev('Script'), secenek: S.map((q, j) => ({ ad: (betikler().find(z => z.dosya === q) || { ad: q }).ad, v: j })) }, 0, v => { i = v; ciz(); }), h('div.satir', { style: { margin: '14px 0' } }, bas), durum, gun, kap); ciz();
}
async function veriAc(klasor, bicim) { try { yukle(await Is.sur(cev('Reading data'), iste('ac', { klasor, bicim })), bicim); return true; } catch (e) { hataGoster(e); return false; } }
async function ornekAc() { try { yukle(await Is.sur(cev('Creating the synthetic example'), iste('ornek', {})), 'ornek'); return true; } catch (e) { hataGoster(e); return false; } }
function yukle(y, bicim) {
  y.profiller = dizi(y.profiller); y.oneri = dizi(y.oneri); y.bicim = bicim; kesitOnb.clear(); Object.assign(D, { veri: y, k: 0, K: null, grid: null, blok: null, citV: null, akt: null, anom: [], olcum: [], gecmis: [], ileri: [], izler: null, _izAn: null, zincirHata: null, v: .1, ucAyar: null, filmI: 0 });
  D.A = y.oneri.map(a => Object.assign(yeniAdim(a.id, a.par || {}), { acik: a.acik !== false })); dilimBaslangic(); D.A3 = [yeniAdim('idw', { r: Math.max(.5, +(D.araHat * 1.1).toFixed(1)) }, tanim3), yeniAdim('zarf', {}, tanim3)]; sayfayaGit('veri'); sakla();
  if (y.profiller.some(p => p.konumsuz)) koordinatPenceresi(true);
}
// Hat uçlarını elle girme; Excel'den dört sütun yapıştırılabilir.
function koordinatPenceresi(yeni) {
  const T = P(), K = T.map(p => { const x = dizi(p.yx), y = dizi(p.yy); return [x[0], y[0], x[x.length - 1], y[y.length - 1]].map(v => +v.toFixed(3)); }), G = [];
  const sat = T.map((p, i) => h('tr', h('td', p.ad), K[i].map((v, j) => { const g = h('input', { type: 'text', value: yaz(v, 3), 'aria-label': `${p.ad}, ${[cev('x start'), cev('y start'), cev('x end'), cev('y end')][j]}` }); (G[i] = G[i] || []).push(g); return h('td', h('span.kutu', g)); })));
  const w = pencereAc(cev('Line coordinates'), h('p', (yeni ? cev('This data has no positions; the profiles were placed 1 m apart for now. ') : '') + cev('Enter the start and end of each line in metres. You can copy four columns from Excel and paste them into the first box.')), h('table', { style: { margin: '14px 0' } }, h('tr', [cev('Profile'), cev('x start'), cev('y start'), cev('x end'), cev('y end')].map(m => h('th', m))), sat),
    h('div.satir', h('button.dugme.ana', { onclick: async () => { const V = G.map(s => s.map(g => parseFloat(g.value.replace(',', '.')))); try { const y = await Is.sur(cev('Applying coordinates'), iste('koordinat', { K: V })); w.kapat(); const A = D.A, b = D.veri.bicim; D.K = V; yukle(y, b); D.A = A; D.K = V; bildir(cev('Coordinates updated.'), 'iyi'); } catch (e) { hataGoster(e); } } }, cev('Apply coordinates')), h('button.dugme', { onclick: () => w.kapat() }, cev('Cancel'))));
  w.g.addEventListener('paste', e => { const m = e.clipboardData.getData('text'); if (!/[\t\n]/.test(m.trim())) return; e.preventDefault(); const R = m.trim().split(/\r?\n/).map(s => s.split(/\t|;| +/)), i0 = Math.max(0, G.findIndex(s => s.includes(e.target))), j0 = Math.max(0, G[i0].indexOf(e.target)); R.forEach((s, i) => s.forEach((v, j) => { if (G[i0 + i] && G[i0 + i][j0 + j]) G[i0 + i][j0 + j].value = v.trim(); })); });
}
async function veriKapat() { try { await iste('kapat', {}); D.veri = null; kesitOnb.clear(); const p = await iste('baslat', {}); D.prog.sonlar = p.sonlar; D.prog.oturum = p.oturum; sayfayaGit('acilis'); } catch (e) { hataGoster(e); } }

// --- oturum
function oturumIcerik() { const s = { surum: 2, ozet: { ad: D.veri.klasor ? D.veri.klasor.split(/[\\/]/).slice(-2).join(' / ') : cev('Synthetic example'), n: P().length, tarih: new Date().toLocaleDateString(cev('en-GB')) + ' ' + new Date().toLocaleTimeString(cev('en-GB'), { hour: '2-digit', minute: '2-digit' }) }, veri: { klasor: D.veri.klasor, bicim: D.veri.bicim, K: D.K } }; for (const k of ['A', 'A3', 'v', 'olcum', 'pen', 'penBirim', 'anom', 'dil', 'gor', 'ucAyar']) s[k] = D[k]; return JSON.stringify(s); }
let sakZ = null; function sakla() { clearTimeout(sakZ); sakZ = setTimeout(() => { if (D.veri) iste('otosakla', { icerik: oturumIcerik() }, { kanal: 'sakla' }).catch(() => {}); }, 2500); }
document.addEventListener('zincir', sakla);
async function oturumYaz() { try { const y = await iste('oturumYaz', { icerik: oturumIcerik() }); if (y) bildir(cev('Session saved.'), 'iyi'); } catch (e) { hataGoster(e); } }
async function oturumAc(hangi) {
  try {
    const m = await iste('oturumOku', hangi === 'son' ? { dosya: 'son' } : {}); if (!m) return; const s = JSON.parse(m); if (!s.veri || !s.A) throw new Error(cev('This file is not a GPR session.')); const ok = s.veri.bicim === 'ornek' ? await ornekAc() : await veriAc(s.veri.klasor, s.veri.bicim); if (!ok) return; if (s.veri.K) { const w = bul('.pencere-dis'); w && w.remove(); yukle(await iste('koordinat', { K: s.veri.K }), s.veri.bicim); D.K = s.veri.K; }
    const say = (L, T) => dizi(L).filter(a => T(a.id)).map(a => Object.assign(yeniAdim(a.id, a.par, T), { acik: a.acik })); D.A = say(s.A, tanim); D.A3 = say(s.A3, tanim3); for (const k of ['v', 'penBirim', 'ucAyar']) if (s[k] != null) D[k] = s[k]; for (const k of ['olcum', 'anom', 'pen']) if (s[k]) D[k] = dizi(s[k]); Object.assign(D.dil, s.dil); D.dil.proc = 0; Object.assign(D.gor, s.gor); sayfayaGit('isleme'); sakla();
  } catch (e) { hataGoster(e); }
}
window.addEventListener('error', e => bildir(cev('Interface error: ') + e.message, 'hata')); window.addEventListener('unhandledrejection', e => bildir(cev('Interface error: ') + (e.reason && e.reason.message || e.reason), 'hata'));
document.fonts.load('600 20px Bahnschrift').catch(() => {}).then(() => iste('baslat', {})).then(p => { dilKoy(p); sayfayaGit('acilis'); }).catch(hataGoster);
