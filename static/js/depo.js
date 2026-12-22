// Panel deposu: giriş yapmış yöneticinin anahtarıyla GitHub'daki site dosyalarını tek işlemde günceller.
window.Depo = (function () {
  'use strict';
  var API = 'https://api.github.com/repos/osmangulle944-ai/chinabaazar-site/', DAL = 'gh-pages', BEKLE = 20 * 60000;
  var st = null, tok = null;
  var git = function (u) { document.documentElement.style.visibility = 'hidden'; location.replace(u); };
  var cik = function () { try { sessionStorage.removeItem('cb-o'); } catch (e) { /* yok */ } git('panel.html'); };
  var oturum = function () { try { var o = JSON.parse(sessionStorage.getItem('cb-o')); if (o && Date.now() - o.z < BEKLE) return o.t; } catch (e) { /* yok */ } return null; };
  var tazele = function () { try { sessionStorage.setItem('cb-o', JSON.stringify({ t: tok, z: Date.now() })); } catch (e) { /* yok */ } };
  var api = async function (yol, govde, tur) {
    var r = await fetch(API + yol, { method: tur || (govde ? 'POST' : 'GET'), cache: 'no-store', headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, body: govde ? JSON.stringify(govde) : undefined });
    if (r.status === 401) { cik(); throw new Error('Oturum kapandı.'); }
    if (r.status === 403) throw new Error('GitHub izin vermedi. Erişim anahtarının süresi dolmuş olabilir.');
    if (r.status === 409 || r.status === 422) throw new Error('Site aynı anda başka yerden değişti. Sayfayı yenileyip tekrar dene.');
    if (!r.ok) throw new Error('GitHub yanıt vermedi (' + r.status + '). Tekrar dene.');
    return r.json();
  };
  var coz = function (b) { return new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), function (c) { return c.charCodeAt(0); })); };
  var oku = async function () {
    var ref = await api('git/ref/heads/' + DAL), c = await api('git/commits/' + ref.object.sha), t = await api('git/trees/' + c.tree.sha + '?recursive=1'), d = {};
    t.tree.forEach(function (x) { if (x.type === 'blob') d[x.path] = x.sha; });
    return { bas: ref.object.sha, agac: c.tree.sha, dosya: d };
  };
  var kopya = function (v) { return JSON.parse(JSON.stringify(v)); };
  var ac = async function () {
    tok = oturum(); if (!tok) { cik(); return null; }
    tazele(); setInterval(function () { if (!oturum()) cik(); }, 30000);
    ['click', 'keydown'].forEach(function (o) { addEventListener(o, function () { if (oturum()) tazele(); }); });
    try { st = await oku(); st.veri = JSON.parse(coz((await api('git/blobs/' + st.dosya['data/veri.json'])).content)); }
    catch (e) { var n = document.getElementById('demoNote'); if (n) { n.textContent = e.message; n.className = 'demo-note bad'; } return null; }
    if (st.veri.kilit && document.body.dataset.page !== 'panel-acil') { git('panel-acil.html'); return null; }
    if (!st.veri.kilit && document.body.dataset.page === 'panel-acil') { git('panel-pano.html'); return null; }
    return kopya(st.veri);
  };
  var isle = async function (veri, mesaj, ek) {
    var y = await oku();
    if (y.dosya['data/veri.json'] !== st.dosya['data/veri.json']) throw new Error('Veriler başka yerden değişmiş. Sayfayı yenileyip tekrar dene.');
    var yeni = kopya(veri), liste = [], kullan = {};
    for (var p of yeni.products) for (var i = 0; i < p.images.length; i++) {
      if (p.images[i].indexOf('data:') === 0) {
        var b = await api('git/blobs', { content: p.images[i].split(',')[1], encoding: 'base64' });
        p.images[i] = 'data/img/' + b.sha.slice(0, 20) + '.jpg';
        liste.push({ path: p.images[i], mode: '100644', type: 'blob', sha: b.sha });
      }
      kullan[p.images[i]] = 1;
    }
    Object.keys(y.dosya).forEach(function (f) { if (f.indexOf('data/img/') === 0 && !kullan[f]) liste.push({ path: f, mode: '100644', type: 'blob', sha: null }); });
    if (ek) liste = liste.concat(ek(y, yeni));
    liste.push({ path: 'data/veri.json', mode: '100644', type: 'blob', content: JSON.stringify(yeni, null, 1) });
    var t = await api('git/trees', { base_tree: y.agac, tree: liste }), c = await api('git/commits', { message: mesaj, tree: t.sha, parents: [y.bas] });
    await api('git/refs/heads/' + DAL, { sha: c.sha, force: false }, 'PATCH');
    st = await oku(); st.veri = yeni; tazele();
    return kopya(yeni);
  };
  // Acil durum: vitrindeki bütün sayfaların yerine dönen dünya konur; açınca eski sayfalar geri gelir.
  var vitrin = function (f) { return /^[^/]+\.html$/.test(f) && !/^(panel|kapali|kurulum)/.test(f); };
  var kilitle = function () { return isle(st.veri, 'ACİL DURUM: sistem kapatıldı', function (y, v) { v.kilit = true; v.onceki = {}; return Object.keys(y.dosya).filter(vitrin).map(function (f) { v.onceki[f] = y.dosya[f]; return { path: f, mode: '100644', type: 'blob', sha: y.dosya['kapali.html'] }; }); }).then(function () { try { sessionStorage.removeItem('cb-o'); } catch (e) { /* yok */ } }); };
  var kilitAc = function () { return isle(st.veri, 'Sistem yeniden açıldı', function (y, v) { var o = v.onceki || {}; delete v.onceki; v.kilit = false; return Object.keys(o).map(function (f) { return { path: f, mode: '100644', type: 'blob', sha: o[f] }; }); }); };
  var gunluk = function () { return api('commits?sha=' + DAL + '&per_page=8').then(function (l) { return l.map(function (c) { return { m: c.commit.message.split('\n')[0], t: c.commit.author.date }; }); }); };
  return { ac: ac, yaz: isle, veri: function () { return kopya(st.veri); }, cik: cik, kilitle: kilitle, kilitAc: kilitAc, gunluk: gunluk };
})();
