// Karot: işlem zinciri, sondaj karotu gibi üst üste katmanlar olarak.
'use strict';
const DESEN = {                                                // litoloji simgelerine benzer desenler (24x24)
  temizlik: '<g fill="#000" fill-opacity=".34"><circle cx="4" cy="5" r="1.300"/><circle cx="14" cy="3" r="1"/><circle cx="20" cy="10" r="1.500"/><circle cx="9" cy="12" r="1.200"/><circle cx="3" cy="19" r="1"/><circle cx="16" cy="19" r="1.400"/></g>',
  zaman: '<path d="M1 5h9M14 5h7M5 12h11M20 12h4M0 12h1M1 19h7M12 19h10" stroke="#000" stroke-opacity=".38" stroke-width="1.500"/>',
  frekans: '<path d="M0 6q3-5 6 0t6 0 6 0 6 0M0 18q3-5 6 0t6 0 6 0 6 0" fill="none" stroke="#000" stroke-opacity=".36" stroke-width="1.500"/>',
  yatay: '<path d="M0 .8h24M0 12h24M7 1v11M19 12v12" stroke="#000" stroke-opacity=".34" stroke-width="1.400" fill="none"/>',
  genlik: '<path d="M6 3v6M3 6h6M18 15v6M15 18h6" stroke="#fff" stroke-opacity=".6" stroke-width="1.500"/>',
  geometri: '<path d="M-2 14L14-2M-2 26L26-2M10 26L26 10" stroke="#000" stroke-opacity=".3" stroke-width="1.300"/>',
  migrasyon: '<path d="M2 9l5-6 5 6M12 21l5-6 5 6" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.600"/>',
};
const desenUrl = k => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24">${DESEN[k]}</svg>`)}")`;
const desenStil = k => ({ '--r': KAT[k].renk, '--d': desenUrl(k), '--y': KAT[k].yazi });

class Karot {
  // o: al() -> dizi, tanim, katalog(), degisti(bitti, yapi), acildi(adım|null), ust, alt (kapak yazıları)
  constructor(o) { Object.assign(this, o); this.acik = null; this.hata = null; this.izler = null; this.e = h('div.karot-kutu'); this.ciz(); }
  ciz() {
    const A = this.al(), y = this.e.scrollTop;
    icerik(this.e, 
      h('button.kapak.ust', { onclick: () => this.ac(null), title: cev('Close the layer and show the whole chain') }, h('span.kapak-iz'), h('span', this.ust)),
      ...A.map(a => this.katman(a)),
      h('button.ekle', { onclick: () => this.katalogAc() }, h('span.ekle-iz', IM.arti()), h('span', cev('Add layer'))),
      this.alt && h('div.kapak.alt', h('span.kapak-iz'), h('span', this.alt)));
    this.e.scrollTop = y; this.izKoy();
  }
  katman(a) {
    const t = this.tanim(a.id), ac = this.acik === a.no;
    const oz = h('small', this.ozet(a)), iz = this.izler !== undefined && this.iz ? h('canvas.miniz') : null;
    const e = h('section.katman' + (ac ? '.acik' : '') + (a.acik ? '' : '.kapali'), { style: desenStil(t.kat) },
      h('div.karot', { title: cev('Drag to change the order') }), h('div.govde',
        h('div.bas', h('button.ad', { 'aria-expanded': String(ac), onclick: () => this.ac(ac ? null : a.no) }, h('b', t.ad), oz), iz,
          h('label.anahtar', { title: a.acik ? cev('Turn step off') : cev('Turn step on') }, h('input', { type: 'checkbox', checked: a.acik, 'aria-label': t.ad + cev(' on'), onchange: q => { this.once(); a.acik = q.target.checked; this.degisti(true, true); this.ciz(); } }), h('i'))),
        ac && this.ayarlar(a, t, oz)));
    e._a = a; e._iz = iz; this.surukle(e, bul('.karot', e), a); return e;
  }
  ozet(a) { return a.acik ? ozetPar(a, this.tanim) || '' : cev('Off'); }
  ayarlar(a, t, oz) {
    const k = h('div.ayarlar'), doldur = () => {
      icerik(k, h('p.aciklama', t.aciklama), ...dizi(t.par).filter(p => gorunur(p, a.par)).map(p => p.tur === 'egri' ? this.egri(p, a, oz) : alan(p, a.par[p.k], (v, bitti) => {
        if (bitti && this._ilk !== undefined) { this._ilk = undefined; } else if (this._ilk === undefined) { this.once(); this._ilk = bitti ? undefined : 1; }
        a.par[p.k] = v; oz.textContent = this.ozet(a); if (p.tur.startsWith('secim')) doldur(); this.degisti(bitti, false);
      })), h('div.satir.son', h('code', { title: cev('The MultichannelGPR function that is called') }, t.islev + '.m'), !t.ozgun && h('span.etiket', { title: cev('A function of the program that is not part of the Processing.m chain') }, cev('not in settings.txt')),
        h('button.yalin.tehlike', { onclick: () => { this.once(); const A = this.al(); A.splice(A.indexOf(a), 1); this.acik = null; this.acildi && this.acildi(null); this.degisti(true, true); this.ciz(); } }, cev('Delete layer'))));
    };
    doldur(); return k;
  }
  once() { this.gecmis && this.gecmis(); }
  egri(p, a, oz) {
    const n = h('span', a.par.g.length + cev(' points')), de = f => { this.once(); f(); n.textContent = a.par.g.length + cev(' points'); oz.textContent = this.ozet(a); g.value = a.par.g.join(' '); this.acildi && this.acildi(a); this.degisti(true, false); };
    const g = h('input', { type: 'text', value: a.par.g.join(' '), 'aria-label': cev('Gain points, dB'), onchange: () => { const v = g.value.split(/[\s,;]+/).map(Number).filter(isFinite); if (v.length > 1) de(() => { a.par.g = v; }); else g.value = a.par.g.join(' '); } });
    this.egriKutu = g;
    return h('div.alan.egri', h('span.et.sabit', cev('Points (dB), from the surface down')), h('span.kutu.genis', g), h('div.satir', n, h('button.kucuk', { onclick: () => de(() => { const q = a.par.g; q.push(q[q.length - 1]); }) }, cev('Add point')), h('button.kucuk', { disabled: a.par.g.length < 3, onclick: () => de(() => a.par.g.pop()) }, cev('Remove last point'))), h('small.not', cev('You can also drag the points on the trace to the right of the radargram.')));
  }
  ac(no) { this.acik = no; this.ciz(); this.acildi && this.acildi(this.al().find(a => a.no === no) || null); const e = bul('.katman.acik', this.e); e && e.scrollIntoView({ block: 'nearest' }); }
  tazele(a) { const e = [...this.e.querySelectorAll('.katman')].find(q => q._a === a); if (e) { bul('small', e).textContent = this.ozet(a); const p = bul('.ayarlar', e); if (p) p.replaceWith(this.ayarlar(a, this.tanim(a.id), bul('small', e))); } }
  hataKoy(i, m) {
    this.e.querySelectorAll('.katman').forEach((e, j) => { e.classList.toggle('hatali', j === i); e.classList.toggle('atlandi', i != null && j > i); const s = bul('.hata', e); s && s.remove(); if (j === i) bul('.govde', e).append(h('p.hata', m.replace(/^[^:]+: /, ''))); });
  }
  izKoy(u = this.u ?? .5) {
    this.u = u; if (!this.iz || !this.izler) return; const o = window.devicePixelRatio || 1;
    this.e.querySelectorAll('.katman').forEach((e, i) => { const c = e._iz; if (!c) return; const j = this.sec ? this.sec.indexOf(i) : -1, m = j >= 0 ? this.izler[j + 1] : null; c.style.visibility = m ? 'visible' : 'hidden'; if (!m) return; if (c.width !== Math.round(104 * o)) { c.width = Math.round(104 * o); c.height = Math.round(30 * o); } miniz(c, m.m, u, KAT[this.tanim(e._a.id).kat].renk); });
  }
  surukle(e, tut, a) {
    tut.addEventListener('pointerdown', b => {
      if (b.button) return; b.preventDefault(); const y0 = b.clientY; let oldu = false, basY = 0;
      const git = q => {
        if (!oldu && Math.abs(q.clientY - y0) < 5) return; if (!oldu) { oldu = true; e.classList.add('tasiniyor'); basY = e.offsetTop; }
        const kar = [...this.e.querySelectorAll('.katman')], i = kar.indexOf(e); e.style.transform = '';
        const d = q.clientY - y0 + basY - e.offsetTop, o = e.offsetTop + d + e.offsetHeight / 2;
        if (i > 0 && o < kar[i - 1].offsetTop + kar[i - 1].offsetHeight / 2) kar[i - 1].before(e); else if (i < kar.length - 1 && o > kar[i + 1].offsetTop + kar[i + 1].offsetHeight / 2) kar[i + 1].after(e);
        e.style.transform = `translateY(${q.clientY - y0 + basY - e.offsetTop}px)`;
      };
      const son = () => {
        window.removeEventListener('pointermove', git); window.removeEventListener('pointerup', son); window.removeEventListener('pointercancel', son); e.classList.remove('tasiniyor'); e.style.transform = ''; if (!oldu) { this.ac(this.acik === a.no ? null : a.no); return; }
        const y = [...this.e.querySelectorAll('.katman')].map(q => q._a), A = this.al(); if (y.some((q, i) => q !== A[i])) { this.once(); A.splice(0, A.length, ...y); this.degisti(true, true); } this.ciz(); this.acildi && this.acildi(A.find(q => q.no === this.acik) || null);
      };
      window.addEventListener('pointermove', git); window.addEventListener('pointerup', son); window.addEventListener('pointercancel', son);   // öğe taşınınca yakalama düşer, o yüzden pencere dinlenir
    });
  }
  katalogAc() {
    const ara = h('input.ara', { type: 'search', placeholder: cev('Search steps'), 'aria-label': cev('Search steps') }), L = h('div.katalog-liste'), K = this.katalog();
    const doldur = () => {
      const q = ara.value.toLocaleLowerCase(DIL); L.replaceChildren(); for (const k in KAT) {
        const s = K.filter(a => a.kat === k && (!q || [a.ad, a.aciklama, a.islev].join(' ').toLocaleLowerCase(DIL).includes(q))); if (!s.length) continue;
        L.append(h('h3', cev(KAT[k].ad)), ...s.map(a => h('button.katalog-oge', { style: desenStil(k), onclick: () => { this.once(); const A = this.al(), y = yeniAdim(a.id, this.baslangic ? this.baslangic(a.id) : {}, this.tanim), i = A.findIndex(z => z.no === this.acik); A.splice(i >= 0 ? i + 1 : A.length, 0, y); kapat(); this.degisti(true, true); this.ac(y.no); } }, h('span.numune'), h('span', h('b', a.ad), h('small', a.aciklama)))));
      } if (!L.children.length) L.append(h('p.bos', cev('No step with this name.')));
    };
    const p = h('div.cekmece', { role: 'dialog', 'aria-label': cev('Add layer') }, h('header', h('h2', cev('Add layer')), simgeDugme(IM.kapat, cev('Close'), () => kapat())), ara, L), kapat = () => { p.remove(); document.removeEventListener('keydown', esc); }, esc = e => { if (e.key === 'Escape') kapat(); };
    ara.addEventListener('input', doldur); document.addEventListener('keydown', esc); doldur(); this.e.parentElement.append(p); ara.focus();
  }
}
