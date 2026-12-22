// Tek seferlik kurulum: GitHub erişim anahtarını şifreleyip kasaya koyar.
(function () {
  'use strict';
  if (top !== self) { document.documentElement.innerHTML = ''; return; }
  if (location.protocol === 'http:' && !/^(localhost|127\.)/.test(location.hostname)) { location.replace('https:' + location.href.slice(5)); return; }
  var f = document.getElementById('kur'), n = document.getElementById('sonuc'), E = f.elements;
  var say = function (t, ok) { n.hidden = false; n.textContent = t; n.className = 'demo-note ' + (ok ? 'hit' : 'bad'); };
  f.addEventListener('submit', async function (e) {
    e.preventDefault(); var b = f.querySelector('button'), no = [E.n1.value, E.n2.value].filter(function (x) { return x.trim(); }).map(window.Kasa.numara), k = E.anahtar.value.trim(), t = E.erisim.value.trim();
    if (!no.length || !no.every(function (x) { return /^90\d{10}$/.test(x); })) return say('Numaraları 05 ile başlayan 11 hane olarak yaz.');
    if (k.length < 40) return say('Kök anahtarın tamamını yapıştır. Masaüstündeki dosyada.');
    if (!/^github_pat_\w+$/.test(t)) return say('GitHub erişim anahtarı github_pat_ ile başlamalı.');
    b.disabled = true; say('Kuruluyor…', true);
    try {
      var U = 'https://api.github.com/repos/osmangulle944-ai/chinabaazar-site/contents/data/kasa.json', H = { Authorization: 'Bearer ' + t, Accept: 'application/vnd.github+json' };
      var v = await fetch(U + '?ref=gh-pages', { headers: H, cache: 'no-store' }), eski = v.ok ? (await v.json()).sha : undefined;
      if (v.status === 401) return say('GitHub bu erişim anahtarını tanımadı. Tekrar kopyala.');
      var g = { message: 'Panel kasası kuruldu', branch: 'gh-pages', content: btoa(JSON.stringify(await window.Kasa.kilitle(no, k, t))) }; if (eski) g.sha = eski;
      var r = await fetch(U, { method: 'PUT', headers: H, body: JSON.stringify(g) });
      if (!r.ok) return say('GitHub yazma izni vermedi. Depo olarak chinabaazar-site seçili ve Contents izni "Read and write" olmalı.');
      f.reset(); f.hidden = true; say('Kurulum tamam. 1 dakika sonra sitedeki insan simgesinden giriş yapabilirsin.', true);
    } catch (x) { say('Kurulamadı. İnternetini kontrol edip tekrar dene.'); } finally { b.disabled = false; }
  });
})();
