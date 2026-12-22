// Panel deposu (sunucu): kaydedilen değişiklik anında mağazaya yazılır.
window.Depo = (function () {
  'use strict';
  var BEKLE = 20 * 60000, st = null;
  var git = function (u) { document.documentElement.style.visibility = 'hidden'; location.replace(u); };
  var unut = function () { try { sessionStorage.removeItem('cb-o'); } catch (e) { /* yok */ } };
  var tazele = function () { try { sessionStorage.setItem('cb-o', JSON.stringify({ t: 'panel', z: Date.now() })); } catch (e) { /* yok */ } };
  var api = async function (yol, govde) {
    var r = await fetch('/api/' + yol, { method: govde ? 'POST' : 'GET', cache: 'no-store', headers: govde ? { 'Content-Type': 'application/json' } : {}, body: govde ? JSON.stringify(govde) : undefined });
    if (r.status === 401) { unut(); git('/panel.html'); throw new Error('Oturum kapandı.'); }
    var j = {}; try { j = await r.json(); } catch (e) { /* yok */ }
    if (!r.ok) throw new Error(j.hata || 'Kaydedilemedi. Tekrar dene.'); tazele(); return j;
  };
  var kopya = function (v) { return JSON.parse(JSON.stringify(v)); };
  var cik = async function () { try { await api('cik', {}); } catch (e) { /* yine de çık */ } unut(); git('/panel.html'); };
  var ac = async function () {
    var son = Date.now(); ['click', 'keydown'].forEach(function (o) { addEventListener(o, function () { son = Date.now(); }); });
    setInterval(function () { if (Date.now() - son > BEKLE) cik(); }, 30000);
    try { st = await api('veri'); } catch (e) { var n = document.getElementById('demoNote'); if (n) { n.hidden = false; n.textContent = 'Ürünler açılamadı. İnternetini kontrol edip sayfayı yenile.'; n.className = 'demo-note bad'; } return null; }
    var p = document.body.dataset.page;
    if (st.kilit && p !== 'panel-acil') { git('/panel-acil.html'); return null; }
    if (!st.kilit && p === 'panel-acil') { git('/panel-pano.html'); return null; }
    return kopya(st);
  };
  return {
    ac: ac, cik: cik, veri: function () { return kopya(st); }, gunluk: function () { return api('gunluk'); },
    yaz: async function (v, m) { st = await api('kaydet', { veri: v, mesaj: m, surum: st.surum }); return kopya(st); },
    kilitle: async function () { await api('kilit', { d: true }); unut(); }, kilitAc: function () { return api('kilit', { d: false }); }
  };
})();
