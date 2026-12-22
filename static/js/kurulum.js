// Tek seferlik kurulum: GitHub erişim anahtarını şifreleyip kasaya koyar.
(function () {
  'use strict';
  if (top !== self) { document.documentElement.innerHTML = ''; return; }
  if (location.protocol === 'http:' && !/^(localhost|127\.)/.test(location.hostname)) { location.replace('https:' + location.href.slice(5)); return; }
  var f = document.getElementById('kur'), n = document.getElementById('sonuc'), E = f.elements;
  var say = function (t, ok) { n.hidden = false; n.textContent = t; n.className = 'demo-note ' + (ok ? 'hit' : 'bad'); };
  // Kutular karışsa da doğru okunur: github_pat_ ile başlayan yazı GitHub anahtarıdır, öteki kök anahtardır.
  var pat = function (v) { var m = /github_pat_[A-Za-z0-9_]{60,}/.exec(v.replace(/\s/g, '')); return m ? m[0] : ''; };
  var bak = function () { var a = E.erisim.value.trim(), b = E.anahtar.value.trim(); return pat(a) ? { pat: pat(a), kok: pat(b) ? '' : b } : pat(b) ? { pat: pat(b), kok: a } : { pat: '', kok: b }; };
  var not = function (i, t, ok) { var d = document.getElementById(i); d.textContent = t; d.style.color = ok ? '#17603a' : '#b42318'; };
  var goster = function () {
    var a = E.erisim.value.trim(), b = E.anahtar.value.trim();
    not('n-erisim', !a ? '' : pat(a) ? '✓ GitHub anahtarı doğru yapıştı.' : a.indexOf('github_pat_') === 0 ? '✗ GitHub anahtarı yarım yapışmış. Kopyalama simgesiyle tekrar kopyala.' : a === b ? '✗ Buraya kök anahtar yapıştı. GitHub anahtarı gerekiyor.' : pat(b) ? '✓ Kutular yer değiştirmiş, sorun değil.' : '✗ Bu, GitHub anahtarı değil. github_pat_ ile başlamalı.', pat(a) || pat(b));
    not('n-anahtar', !b ? '' : pat(b) ? (pat(a) ? '✗ Buraya kök anahtarı yapıştır.' : '✓ GitHub anahtarı burada, sorun değil.') : b.length < 40 ? '✗ Kök anahtar eksik.' : '✓ Uzunluğu tamam.', pat(b) ? !pat(a) : b.length >= 40);
  };
  E.erisim.addEventListener('input', goster); E.anahtar.addEventListener('input', goster);
  f.addEventListener('submit', async function (e) {
    e.preventDefault(); var b = f.querySelector('button'), no = [E.n1.value, E.n2.value].filter(function (x) { return x.trim(); }).map(window.Kasa.numara), o = bak(), k = o.kok, t = o.pat;
    if (!no.length || !no.every(function (x) { return /^90\d{10}$/.test(x); })) return say('Numaraları 05 ile başlayan 11 hane olarak yaz.');
    if (!t) return say('1. kutudaki yazı GitHub anahtarı değil. GitHub sayfasında mavi kutudaki kopyalama simgesine bas, sonra buraya yapıştır.');
    if (k.length < 40) return say('Kök anahtarın tamamını yapıştır. Masaüstündeki dosyada.');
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
