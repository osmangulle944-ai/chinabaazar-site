// Panel deposu: değişiklikler bu tarayıcıda taslak olarak durur.
window.Depo = (function () {
  'use strict';
  var BEKLE = 20 * 60000, st = null;
  var git = function (u) { document.documentElement.style.visibility = 'hidden'; location.replace(u); };
  var cik = function () { try { sessionStorage.removeItem('cb-o'); } catch (e) { /* yok */ } git('panel.html'); };
  var oturum = function () { try { var o = JSON.parse(sessionStorage.getItem('cb-o')); return !!(o && o.t && Date.now() - o.z < BEKLE); } catch (e) { return false; } };
  var tazele = function () { try { sessionStorage.setItem('cb-o', JSON.stringify({ t: 'panel', z: Date.now() })); } catch (e) { /* yok */ } };
  var kopya = function (v) { return JSON.parse(JSON.stringify(v)); };
  var db = function (is, v) {
    return new Promise(function (ok, no) {
      var a = indexedDB.open('china-bazaar', 1); a.onupgradeneeded = function () { a.result.createObjectStore('k'); }; a.onerror = function () { no(a.error); };
      a.onsuccess = function () { var t = a.result.transaction('k', is === 'oku' ? 'readonly' : 'readwrite'), s = t.objectStore('k'), r = is === 'oku' ? s.get('taslak') : is === 'sil' ? s.delete('taslak') : s.put(v, 'taslak'); t.oncomplete = function () { a.result.close(); ok(r.result); }; t.onerror = t.onabort = function () { a.result.close(); no(t.error); }; };
    });
  };
  var ac = async function () {
    if (!oturum()) { cik(); return null; }
    tazele(); setInterval(function () { if (!oturum()) cik(); }, 30000);
    ['click', 'keydown'].forEach(function (o) { addEventListener(o, function () { if (oturum()) tazele(); }); });
    try {
      var r = await fetch('data/veri.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw 0;
      var canli = await r.json(), t = await db('oku');
      if (t && canli.yayin && canli.yayin >= t.zaman) { await db('sil'); t = null; }
      st = t || { veri: canli, log: [], zaman: 0 }; st.veri.kilit = canli.kilit;
    } catch (e) { var n = document.getElementById('demoNote'); if (n) { n.hidden = false; n.textContent = 'Ürünler açılamadı. İnternetini kontrol edip sayfayı yenile.'; n.className = 'demo-note bad'; } return null; }
    var p = document.body.dataset.page;
    if (st.veri.kilit && p !== 'panel-acil') { git('panel-acil.html'); return null; }
    if (!st.veri.kilit && p === 'panel-acil') { git('panel-pano.html'); return null; }
    return kopya(st.veri);
  };
  var yaz = async function (veri, mesaj) {
    var y = { veri: kopya(veri), log: [{ m: mesaj, t: Date.now() }].concat(st.log).slice(0, 200), zaman: Date.now() };
    try { await db('yaz', y); } catch (e) { throw new Error('Kaydedilemedi. Tarayıcıda yer kalmamış olabilir. Gizli pencere kullanıyorsan normal pencerede aç.'); }
    st = y; tazele(); return kopya(y.veri);
  };
  var acil = function (t) { return function () { return Promise.reject(new Error(t)); }; };
  return { ac: ac, yaz: yaz, veri: function () { return kopya(st.veri); }, cik: cik, kilitle: acil('Siteyi kapatmak için Claude sohbetine “siteyi kapat” yaz.'), kilitAc: acil('Siteyi açmak için Claude sohbetine “siteyi aç” yaz.'), gunluk: function () { return Promise.resolve(st.log.slice(0, 8)); } };
})();
