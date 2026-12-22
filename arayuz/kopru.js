// Sayfa ile MATLAB arasındaki köprü. iste('kesit', {...}) bir söz (Promise) döndürür.
'use strict';
const Kopru = (() => {
  let html = null, no = 0, uzak = false;
  const bekleyen = new Map(), kanal = new Map(), hazir = [];
  const ikili = { i16: Int16Array, u8: Uint8Array, f32: Float32Array };

  function cozB64(s) {
    if (!s) return new ArrayBuffer(0);
    const b = atob(s), u = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return u.buffer;
  }
  // MATLAB'in {tip,o,n,c} tanımlarını yazılı dizilere çevirir. Diziler sütun sıralıdır.
  function ac(j, b) {
    const t = cozB64(b);
    return JSON.parse(j, (k, d) => {
      if (d && typeof d === 'object' && ikili[d.tip] && d.n) {
        const T = ikili[d.tip], u = d.n[0] * d.n[1];
        return { v: new T(t, d.o, u), n: d.n, c: d.c };
      }
      return d;
    });
  }
  function gelen(c) {
    const s = bekleyen.get(c.id); if (!s) return;
    bekleyen.delete(c.id);
    if (c.ok) s.tamam(ac(c.j, c.b));
    else { const h = JSON.parse(c.j), e = new Error(h.mesaj); e.tur = h.tur; s.hata(e); }
  }
  function yolla(ad, v) {
    const id = ++no, k = { id, ad, v: JSON.stringify(v ?? {}) };
    return new Promise((tamam, hata) => {
      bekleyen.set(id, { tamam, hata });
      if (html) html.sendEventToMATLAB('komut', k);
      else if (uzak) fetch('/rpc', { method: 'POST', body: JSON.stringify(k) }).then(r => r.json()).then(gelen).catch(hata);
      else hazir.push(k);
    });
  }
  // Aynı kanaldaki isteklerden yalnız en sonuncusu bekletilir (sürgü sürüklerken yığılma olmaz).
  function iste(ad, v, sec = {}) {
    if (!sec.kanal) return yolla(ad, v);
    const q = kanal.get(sec.kanal) || { surer: false, son: null };
    kanal.set(sec.kanal, q);
    return new Promise((tamam, hata) => {
      if (q.son) q.son.tamam(null);
      q.son = { ad, v, tamam, hata };
      if (!q.surer) dondur(q);
    });
  }
  async function dondur(q) {
    q.surer = true;
    while (q.son) {
      const s = q.son; q.son = null;
      try { s.tamam(await yolla(s.ad, s.v)); } catch (e) { s.hata(e); }
    }
    q.surer = false;
  }
  return {
    iste,
    iptal() { if (html) html.sendEventToMATLAB('komut', { id: 0, ad: 'iptal', v: '{}' }); },
    ilerleme: () => {},
    bagla(h) {
      html = h;
      h.addEventListener('cevap', e => gelen(e.Data));
      h.addEventListener('ilerleme', e => Kopru.ilerleme(e.Data));
      hazir.splice(0).forEach(k => h.sendEventToMATLAB('komut', k));
    },
    uzaktan() { uzak = true; hazir.splice(0).forEach(k => fetch('/rpc', { method: 'POST', body: JSON.stringify(k) }).then(r => r.json()).then(gelen)); },
  };
})();
function setup(h) { Kopru.bagla(h); }                         // uihtml bunu çağırır
if (location.search.includes('uzak')) Kopru.uzaktan();        // tarayıcıda sınama
const iste = Kopru.iste;
