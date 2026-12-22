// Ortak parçalar: durum, öğe üretimi, alanlar.
'use strict';
const KAT = {                                                  // işlem türleri: ad, renk, desen
  temizlik:  { ad: 'Cleaning',   renk: '#F2C230', yazi: '#6B5200' },
  zaman:     { ad: 'Time axis', renk: '#F08A3C', yazi: '#8A3F06' },
  frekans:   { ad: 'Frequency',    renk: '#6FB84A', yazi: '#2F6415' },
  yatay:     { ad: 'Horizontal filtering', renk: '#2FA9C4', yazi: '#0B5C6E' },
  genlik:    { ad: 'Amplitude',     renk: '#8E4A9E', yazi: '#6A2F79' },
  geometri:  { ad: 'Geometry',   renk: '#8FB9A3', yazi: '#33604A' },
  migrasyon: { ad: 'Migration',  renk: '#E0452F', yazi: '#9C2413' },
};
const PEN_RENK = ['#F08A3C', '#2FA9C4', '#8E4A9E', '#6FB84A', '#E0452F', '#C79A00'];

const D = {                                                    // bütün arayüz durumu
  prog: null, veri: null, sayfa: 'acilis', k: 0,
  A: [], acik: null, gor: { mod: 'sonuc', perde: .5, kirp: 2, renk: 'gri', dengele: false, renkDilim: 'gley', kirpDilim: 2 },
  v: .1, olcum: [], pen: [], anom: [], A3: [], blokVar: false,
  dil: { dx: .2, dondur: 0, kenar: 0, dx_tsl: .1, thick: 2, overlap: 0, t_start: 0, t_end: 60, method: 1, nn_radius: 1, griding: 2, radius: 4, power: 2, normTsl: 0, followTopo: 0, proc: 0, kk: { acik: false, aci: 0, acilim: 20 } },
  gecmis: [], ileri: [],
};
// --- dil: metinlerin kaynağı İngilizcedir; cev() seçilen dile çevirir, {0} {1} yerlerini doldurur
let DIL = 'en', SOZLUK = new Map();
const cev = (m, ...d) => { const s = SOZLUK.get(m) ?? m; return d.length ? s.replace(/\{(\d)\}/g, (_, i) => d[i]) : s; };
function dilKoy(p) {                                           // MATLAB'den gelen başlangıç paketi
  DIL = p.dil || 'en'; SOZLUK = new Map(dizi(p.sozluk)); delete p.sozluk; document.documentElement.lang = DIL;
  bul('#cetvel').setAttribute('aria-label', cev('Main menu')); bul('#is button').textContent = cev('Stop');
  p.adimlar = dizi(p.adimlar); p.adimlar3 = dizi(p.adimlar3); D.prog = p;
}
const dizi = x => x == null || x === '' ? [] : Array.isArray(x) ? x : [x];
const kopya = x => JSON.parse(JSON.stringify(x));
const sinirla = (v, a, b) => Math.min(b, Math.max(a, v));
const bul = (s, e = document) => e.querySelector(s);
function yaz(v, n) {                                           // sayıyı gereksiz sıfırsız yazar
  if (v == null || !isFinite(v)) return '';
  if (n == null) n = Math.abs(v) >= 100 ? 1 : Math.abs(v) >= 1 ? 2 : 4;
  return String(+v.toFixed(n));
}
function h(tag, oz, ...ic) {
  const [t, ...s] = tag.split('.'), e = document.createElement(t || 'div');
  if (s.length) e.className = s.join(' ');
  if (oz && (typeof oz !== 'object' || oz instanceof Node || Array.isArray(oz))) { ic.unshift(oz); oz = null; }
  for (const k in oz || {}) {
    const d = oz[k];
    if (d == null || d === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), d);
    else if (k === 'style' && typeof d === 'object') { for (const p in d) if (d[p] != null) p.includes('-') ? e.style.setProperty(p, d[p]) : (e.style[p] = d[p]); }
    else if (k === 'html') e.innerHTML = d;
    else if (k in e && k !== 'list' && typeof d !== 'string') e[k] = d;
    else e.setAttribute(k, d === true ? '' : d);
  }
  ic.flat(9).forEach(c => c != null && c !== false && e.append(c));
  return e;
}
const icerik = (e, ...ic) => e.replaceChildren(...ic.flat(9).filter(c => c != null && c !== false));
function svg(ic, w = 20, y = 20) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  e.setAttribute('viewBox', `0 0 ${w} ${y}`); e.setAttribute('width', w); e.setAttribute('height', y); e.setAttribute('aria-hidden', 'true');
  e.innerHTML = ic; return e;
}
const IM = {                                                   // tek çizgi simgeler
  kapat: () => svg('<path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="1.6" fill="none"/>'),
  arti: () => svg('<path d="M10 4v12M4 10h12" stroke="currentColor" stroke-width="1.8" fill="none"/>'),
  sol: () => svg('<path d="M12.5 4.5L7 10l5.5 5.5" stroke="currentColor" stroke-width="1.8" fill="none"/>'),
  sag: () => svg('<path d="M7.500 4.5L13 10l-5.500 5.500" stroke="currentColor" stroke-width="1.8" fill="none"/>'),
  sil: () => svg('<path d="M4 6h12M8 6V4h4v2M6 6l.7 10h6.600L14 6" stroke="currentColor" stroke-width="1.400" fill="none"/>'),
  oynat: () => svg('<path d="M6 4l10 6-10 6z" fill="currentColor"/>'),
  dur: () => svg('<path d="M6 4h3v12H6zM11 4h3v12h-3z" fill="currentColor"/>'),
  geri: () => svg('<path d="M8 5L4 9l4 4M4 9h7a4 4 0 010 8H9" stroke="currentColor" stroke-width="1.6" fill="none"/>'),
  ileri: () => svg('<path d="M12 5l4 4-4 4M16 9H9a4 4 0 000 8h2" stroke="currentColor" stroke-width="1.6" fill="none"/>'),
};
const simgeDugme = (im, ad, on, oz = {}) => h('button.simge', { title: ad, 'aria-label': ad, onclick: on, ...oz }, im());

function bildir(metin, tur = 'bilgi', eylem) {
  const e = h('div.bildirim.' + tur, h('span', metin), eylem && h('button.yalin', { onclick: () => { eylem.yap(); e.remove(); } }, eylem.ad),
    simgeDugme(IM.kapat, cev('Close'), () => e.remove()));
  const k = bul('#bildirimler'); while (k.children.length > 2) k.firstChild.remove();
  k.append(e); if (tur !== 'hata') setTimeout(() => e.remove(), eylem ? 12000 : 5000);
}
const hataGoster = e => { if (e.tur === 'gpr:iptal') bildir(cev('Stopped.')); else bildir(e.message || String(e), 'hata'); };

// --- uzun iş göstergesi
const Is = {
  sayac: 0, zaman: null,
  async sur(metin, soz) {
    Is.sayac++; clearTimeout(Is.zaman);
    Is.zaman = setTimeout(() => Is.goster(0, metin), 350);
    try { return await soz; } finally { if (--Is.sayac === 0) { clearTimeout(Is.zaman); bul('#is').hidden = true; } }
  },
  goster(o, m) { const e = bul('#is'); e.hidden = false; bul('.dolu', e).style.width = 100 * sinirla(o, 0, 1) + '%'; bul('.metin', e).textContent = m; },
};
Kopru.ilerleme = d => { if (Is.sayac) Is.goster(d.oran, d.metin); };

// --- alanlar. Hepsi: alan(tanım, değer, degisince(yeni, bitti))
function sayiAlani(p, v, on) {
  const g = h('input', { type: 'text', inputmode: 'decimal', value: yaz(v, 6), 'aria-label': p.etiket + (p.birim ? ', ' + p.birim : '') });
  const uygula = (y, bitti = true) => {
    if (!isFinite(y)) { g.value = yaz(v, 6); return; }
    y = sinirla(y, p.alt ?? -Infinity, p.ust ?? Infinity);
    if (p.tur === 'tek') y = Math.round((y - 1) / 2) * 2 + 1;
    if (p.tam) y = Math.round(y);
    y = +y.toFixed(6); g.value = yaz(y, 6); if (y !== v || bitti) { const ayni = y === v; v = y; if (!ayni || bitti === 'zorla') on(y, bitti); }
  };
  const oku = () => parseFloat(g.value.replace(',', '.'));
  g.addEventListener('change', () => uygula(oku()));
  g.addEventListener('keydown', e => {
    if (e.key === 'Enter') { uygula(oku()); g.select(); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); uygula(oku() + (e.key === 'ArrowUp' ? 1 : -1) * p.adim * (e.shiftKey ? 5 : 1)); }
  });
  const et = h('span.et', { title: cev('Drag left or right to change') }, p.etiket);
  et.addEventListener('pointerdown', e => {
    const x0 = e.clientX, v0 = v; et.setPointerCapture(e.pointerId); let oldu = false;
    const git = q => { const n = Math.round((q.clientX - x0) / 6); if (n || oldu) { oldu = true; uygula(v0 + n * p.adim, false); } };
    const son = () => { et.removeEventListener('pointermove', git); if (oldu) on(v, true); };
    et.addEventListener('pointermove', git); et.addEventListener('pointerup', son, { once: true }); et.addEventListener('pointercancel', son, { once: true });
  });
  const e = h('label.alan.sayi', { title: p.not || null }, et, h('span.kutu', g, p.birim && h('span.birim', p.birim)));
  e.koy = y => { v = y; if (document.activeElement !== g) g.value = yaz(y, 6); };
  return e;
}
function secimAlani(p, v, on) {
  const s = p.secenek || p.tur.slice(6).split('|').map((ad, i) => ({ ad, v: i + 1 }));
  if (s.length <= 3 && s.reduce((a, q) => a + q.ad.length, 0) < 34) {
    const k = h('div.parcali', { role: 'radiogroup', 'aria-label': p.etiket });
    s.forEach(q => k.append(h('button', { role: 'radio', 'aria-checked': String(q.v === v), onclick: () => { v = q.v; [...k.children].forEach((b, i) => b.setAttribute('aria-checked', String(s[i].v === v))); on(v, true); } }, q.ad)));
    return h('div.alan.secim', p.etiket && h('span.et.sabit', p.etiket), k);
  }
  const e = h('select', { onchange: () => on(s[e.selectedIndex].v, true) }, s.map(q => h('option', { selected: q.v === v }, q.ad)));
  return h('label.alan.secim', h('span.et.sabit', p.etiket), h('span.kutu.genis', e));
}
function onayAlani(p, v, on) {
  const g = h('input', { type: 'checkbox', checked: !!v, onchange: () => on(g.checked ? 1 : 0, true) });
  return h('label.alan.onay', { title: p.not || null }, g, h('span.dugme-iz'), h('span.et.sabit', p.etiket, p.alt_metin && h('small', p.alt_metin)));
}
function dosyaAlani(p, v, on) {
  const ad = h('span.dosya-ad', v ? v.split(/[\\/]/).pop() : cev('Not chosen'));
  return h('div.alan.dosya', { title: p.not || null }, h('span.et.sabit', p.etiket), ad, h('button.kucuk', { onclick: async () => {
    const y = await iste('dosyaSec', { filtre: p.tur.slice(6), baslik: p.etiket }).catch(hataGoster); if (y) { v = y; ad.textContent = y.split(/[\\/]/).pop(); on(y, true); }
  } }, cev('Choose')), p.not && h('small.not', p.not));
}
function alan(p, v, on) {
  if (p.tur.startsWith('secim')) return secimAlani(p, v, on);
  if (p.tur === 'onay') return onayAlani(p, v, on);
  if (p.tur.startsWith('dosya')) return dosyaAlani(p, v, on);
  return sayiAlani(p, v, on);
}
function parcali(sec, v, on, etiket) { return secimAlani({ etiket: '', secenek: sec }, v, on).querySelector('.parcali') || (() => {
  const k = h('div.parcali', { role: 'radiogroup', 'aria-label': etiket || null });
  sec.forEach(q => k.append(h('button', { role: 'radio', 'aria-checked': String(q.v === v), title: q.not || null, onclick: () => { v = q.v; [...k.children].forEach((b, i) => b.setAttribute('aria-checked', String(sec[i].v === v))); on(v); } }, q.ad)));
  return k; })(); }

// --- işlem zinciri yardımcıları
const tanim = id => D.prog.adimlar.find(a => a.id === id);
const tanim3 = id => D.prog.adimlar3.find(a => a.id === id);
let kno = 0;
function yeniAdim(id, par = {}, T = tanim) {
  const t = T(id), p = {}; dizi(t.par).forEach(q => { const v = par[q.k] ?? q.v; p[q.k] = q.tur === 'egri' ? dizi(v) : v; });
  return { no: ++kno, id, acik: true, par: p };
}
function zincir(A = D.A) {                                     // MATLAB'e giden sade hal
  return A.map(a => {
    const par = { ...a.par };
    if (par.v_kaynak === 2) { par.t1d = D.olcum.map(m => m.t0); par.v1d = D.olcum.map(m => m.v); }
    return { id: a.id, acik: a.acik, par };
  });
}
const anahtar = (k, A, n) => k + '|' + JSON.stringify(zincir(A.slice(0, n)).filter(a => a.acik).map(a => [a.id, a.par]));
function gecmiseYaz() { D.gecmis.push(JSON.stringify(D.A)); if (D.gecmis.length > 60) D.gecmis.shift(); D.ileri = []; }
function olay(ad, d) { document.dispatchEvent(new CustomEvent(ad, { detail: d })); }
const t0Toplam = (A, a, b) => A.slice(a, b).filter(q => q.acik).reduce((s, q) => s + (q.id === 't0shift' ? q.par.t0s : q.id === 't0correction' ? q.par.t0 : 0), 0);
function ozetPar(a, T = tanim) {                               // katman başlığındaki kısa ayar yazısı
  const t = T(a.id);
  return dizi(t.par).filter(p => gorunur(p, a.par)).slice(0, 3).map(p => {
    const v = a.par[p.k];
    if (p.tur.startsWith('secim')) return p.tur.slice(6).split('|')[v - 1];
    if (p.tur === 'egri') return `${yaz(v[0], 1)} … ${yaz(v[v.length - 1], 1)} dB`;
    if (p.tur === 'onay') return v ? p.etiket : null;
    if (p.tur.startsWith('dosya')) return v ? v.split(/[\\/]/).pop() : cev('no file chosen');
    const sf = v === 0 && /\(0: (.+)\)/.exec(p.etiket); if (sf) return sf[1];
    return yaz(v, 4) + (p.birim ? ' ' + p.birim : '');
  }).filter(Boolean).join(', ');
}
const gorunur = (p, par) => { if (!p.gorun) return true; const [k, v] = p.gorun.split('='); return par[k] === +v; };
