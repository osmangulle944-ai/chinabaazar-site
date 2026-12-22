// China Bazaar: vitrin ve yönetim paneli. Veriler data/veri.json dosyasında durur; panel bu dosyayı GitHub üzerinden günceller.
(async function () {
  'use strict';
  var S = window.CB, page = document.body.dataset.page, slugOf = document.body.dataset.slug, data;
  var $ = function (q, r) { return (r || document).querySelector(q); }, $$ = function (q, r) { return [].slice.call((r || document).querySelectorAll(q)); };
  var panel = page.indexOf('panel') === 0;
  var veri = function () { return fetch('data/veri.json?t=' + Date.now(), { cache: 'no-store' }).then(function (x) { if (!x.ok) throw 0; return x.json(); }); };
  if (location.protocol === 'http:' && !/^(localhost|127\.)/.test(location.hostname)) return location.replace('https:' + location.href.slice(5));
  if (panel && top !== self) { document.documentElement.innerHTML = ''; return; }
  if (panel) { data = await window.Depo.ac(); if (!data) return; }
  else {
    try { data = await veri(); } catch (e) { var yk = $('.yakinda'); if (yk) { $('h2', yk) && ($('h2', yk).textContent = 'Ürünler şu an yüklenemedi'); yk.closest('section').hidden = false; } return; }
    if (data.kilit) return location.replace('kapali.html');
    setInterval(function () { if (!document.hidden) veri().then(function (v) { if (v.kilit) location.reload(); }).catch(function () {}); }, 30000);
  }
  var changed = true;
  // Adresteki soru işaretli parametreler yok sayılır ve silinir
  if (location.search) try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* yok */ }
  // Kayıttan gelen değerler kullanılmadan önce süzülür
  var temiz = function (d) {
    var t = d.settings; ['primary_color', 'primary_dark'].forEach(function (k, i) { if (!/^#[0-9a-f]{6}$/i.test(t[k])) t[k] = ['#ff7a1a', '#e6480a'][i]; }); t.whatsapp = String(t.whatsapp || '').replace(/\D/g, '');
    d.cats.forEach(function (c) { c.slug = String(c.slug).replace(/[^a-z0-9-]/g, ''); });
    d.products.forEach(function (p) { p.images = (p.images || []).filter(function (u) { return /^data\/img\/[0-9a-f]{20}\.jpg$/.test(u) || /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(u); }); });
    return d;
  };
  temiz(data);
  setTimeout(function () { var c = $('.catnav-scroll'), a = c && $('.on', c); if (a) c.scrollLeft = a.offsetLeft - c.offsetLeft - 16; }, 0);
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var svg = function (n, s) { return '<svg class="ico" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (S.icons[n] || S.icons.grid) + '</svg>'; };
  var vis = function (name) { var l = String(name || '').toLocaleLowerCase('tr-TR'); var r = S.rules.find(function (x) { return x[0].some(function (k) { return l.includes(k); }); }); return r ? { i: r[1], b: r[2], f: r[3] } : { i: 'grid', b: '#f3f4f6', f: '#374151' }; };
  var price = function (n) { return n == null ? 'Fiyat sor' : Number(n).toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' ₺'; };
  var cat = function (id) { return data.cats.find(function (c) { return c.id === id; }); };
  var hashId = function () { var m = /^#[uk](\d+)$/.exec(location.hash); return m ? +m[1] : null; };
  var off = function (p) { return p.price != null && p.compare_price > p.price ? Math.round((1 - p.price / p.compare_price) * 100) : 0; };
  var pic = function (p, cls, s) { var c = cat(p.category_id), v = vis(c && c.name); return p.images.length ? '<img src="' + esc(p.images[0]) + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async">' : '<span class="' + cls + '" style="--b:' + v.b + ';--f:' + v.f + '">' + svg(v.i, s) + '</span>'; };
  var card = function (p) {
    return '<a class="pcard" href="urun.html#u' + p.id + '"><div class="pcard-img">' + pic(p, 'pcard-ph', 48) + (off(p) ? '<span class="pcard-off">%' + off(p) + '</span>' : '') + '</div><div class="pcard-body"><h3 class="pcard-name">' + esc(p.name) +
      '</h3><div class="pcard-meta">Min. ' + p.min_order + ' ' + esc(p.unit) + '</div><div class="pcard-price"><span class="now">' + price(p.price) + '</span>' + (off(p) ? '<span class="was">' + price(p.compare_price) + '</span>' : '') + '</div>' + (p.wholesale_price != null ? '<div class="pcard-ws">Toptan <b>' + price(p.wholesale_price) + '</b> <span>' + (p.wholesale_min || 1) + '+ ' + esc(p.unit) + '</span></div>' : '<div class="pcard-ws">Toptan fiyat için bize ulaşın</div>') + '</div></a>';
  };
  var live = function () { return data.products.filter(function (p) { return p.is_active; }); };
  var newest = function (a) { return a.slice().sort(function (x, y) { return y.id - x.id; }); };

  /* ---------- VİTRİN ---------- */
  if (!panel) {
    var st = data.settings, shown = data.cats.filter(function (c) { return c.is_active; });
    var catHref = function (c) { return S.cats.some(function (x) { return x.slug === c.slug; }) ? 'kategori-' + c.slug + '.html' : 'kategori.html#k' + c.id; };
    if (changed) {
      document.documentElement.style.setProperty('--primary', st.primary_color); document.documentElement.style.setProperty('--primary-dark', st.primary_dark);
      $$('.brand-name').forEach(function (e) { e.textContent = st.brand_name; }); $$('.brand-sub').forEach(function (e) { e.textContent = st.brand_sub; });
      $$('a[href*="wa.me/"]').forEach(function (a) { a.href = a.href.replace(/wa\.me\/\d+/, 'wa.me/' + st.whatsapp); }); var od = $('#orderDialog'); if (od) od.dataset.wa = st.whatsapp; $$('.wa-float,.foot-col a[href*="wa.me/"]').forEach(function (a) { a.href = 'https://wa.me/' + st.whatsapp + '?text=' + encodeURIComponent('Merhaba, ürünleriniz hakkında bilgi almak istiyorum.'); });
      if (st.email) { var ma = document.createElement('a'); ma.href = 'mailto:' + st.email; ma.textContent = st.email; $$('.foot-col')[1].append(ma); }
      {
        var ts = st.announcement.split('·').map(function (t) { return t.trim(); }).filter(Boolean);
        var sec = function (t) { var l = t.toLocaleLowerCase('tr-TR'), n = /yılbaşı|yeni yıl/.test(l) ? 'tree' : /kış/.test(l) ? 'snow' : /teslimat|kargo/.test(l) ? 'truck' : /fiyat|indirim|avantaj/.test(l) ? 'tag' : /destek|whatsapp/.test(l) ? 'chat' : 'gift'; return '<svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">' + S.renkli[n] + '</svg>'; }; $$('.ticker ul').forEach(function (u) { u.innerHTML = ts.concat(ts, ts, ts).map(function (t) { return '<li><span>' + sec(t) + esc(t) + '</span></li>'; }).join(''); }); if (!ts.length) $('.ticker').hidden = true;
      }
      var cs = $('.catnav-scroll'); if (cs) cs.innerHTML = shown.map(function (c) { return '<a href="' + catHref(c) + '" class="' + (c.slug === slugOf ? 'on' : '') + '">' + esc(c.name) + '</a>'; }).join('');
      var cr = $('.cat-row'); if (cr) cr.innerHTML = shown.map(function (c) { var v = vis(c.name); return '<a href="' + catHref(c) + '"><span class="cat-ic" style="--b:' + v.b + ';--f:' + v.f + '">' + svg(v.i, 28) + '</span>' + esc(c.name) + '</a>'; }).join('');
      var cg = $('.cat-grid'); if (cg) cg.innerHTML = shown.map(function (c) { var v = vis(c.name); return '<a class="cat-tile" href="' + catHref(c) + '"><span class="cat-ic" style="--b:' + v.b + ';--f:' + v.f + '">' + svg(v.i, 30) + '</span><span class="cat-nm">' + esc(c.name) + '</span><span class="cat-ct">' + live().filter(function (p) { return p.category_id === c.id; }).length + ' ürün</span></a>'; }).join('');
    }
    var list = function (items) {
      var w = $('.list-count').closest('.wrap'), box = $('.prod-grid', w) || $('.empty', w); $('.list-count').textContent = items.length + ' ürün';
      var d = document.createElement('div'); d.className = items.length ? 'prod-grid' : 'empty'; d.innerHTML = items.length ? items.map(card).join('') : svg('store', 40) + '<p>Ürün bulunamadı.</p>';
      if (box) box.replaceWith(d); else w.append(d);
    };
    if (page === 'ana') { var g = $$('.prod-grid'), fe = live().filter(function (p) { return p.is_featured; }).length, al = live().length; g[0].closest('section').hidden = !fe; g[1].closest('section').hidden = !al; $('.yakinda').closest('section').hidden = !!al; g[0].innerHTML = newest(live().filter(function (p) { return p.is_featured; })).slice(0, 8).map(card).join(''); g[1].innerHTML = newest(live()).slice(0, 12).map(card).join(''); }
    if (page === 'kategori') {
      var c0 = slugOf ? data.cats.find(function (c) { return c.slug === slugOf; }) : cat(hashId());
      if (c0) { $('.list-title').textContent = c0.name; $('.crumb span').textContent = c0.name; document.title = c0.name + ' · ' + st.brand_name; }
      var draw = function () { var a = newest(live().filter(function (p) { return c0 && p.category_id === c0.id; })), s = $('.sortbar select').value; var n = function (v) { return v == null ? 1e12 : v; }; if (s === 'price_asc') a.sort(function (x, y) { return n(x.price) - n(y.price); }); if (s === 'price_desc') a.sort(function (x, y) { return (y.price || 0) - (x.price || 0); }); list(a); };
      $('.sortbar select').addEventListener('change', draw); draw();
    }
    if (page === 'ara') { var q = ''; try { q = sessionStorage.getItem('cb-ara') || ''; } catch (e) { /* yok */ } $('.list-title').textContent = '“' + q + '” için sonuçlar'; $('.search input').value = q; var lq = q.toLocaleLowerCase('tr-TR'); list(live().filter(function (p) { return lq && (p.name + ' ' + p.sku + ' ' + p.short_desc).toLocaleLowerCase('tr-TR').includes(lq); })); }
    if (page === 'urun') {
      var showP = function () {
        var p = live().find(function (x) { return x.id === hashId(); }); if (!p) return location.replace('kategoriler.html'); var c = cat(p.category_id);
        document.title = p.name + ' · ' + st.brand_name; $('.pd-title').textContent = p.name; var cl = $$('.crumb a')[1]; if (cl && c) { cl.textContent = c.name; cl.href = catHref(c); } if (cl && !c) { cl.textContent = 'Kategoriler'; cl.href = 'kategoriler.html'; } $('.crumb span').textContent = p.name;
        $('.pd-main').innerHTML = pic(p, 'pd-ph', 90) + (off(p) ? '<span class="pd-off">%' + off(p) + ' indirim</span>' : '');
        var t = $('.pd-thumbs'); if (t) t.remove(); if (p.images.length > 1) { t = document.createElement('div'); t.className = 'pd-thumbs'; t.innerHTML = p.images.map(function (s, i) { return '<button type="button" class="pd-thumb' + (i ? '' : ' on') + '"><img src="' + esc(s) + '" alt=""></button>'; }).join(''); $('.pd-gallery').append(t); $$('.pd-thumb').forEach(function (b, i) { b.onclick = function () { $('.pd-main img').src = p.images[i]; $$('.pd-thumb').forEach(function (x) { x.classList.toggle('on', x === b); }); }; }); }
        var pc = $('.pd-cat'); if (pc) { pc.textContent = c ? c.name : ''; if (c) pc.href = catHref(c); } $('.pd-sku').innerHTML = p.sku ? 'Stok Kodu: <b>' + esc(p.sku) + '</b>' : '';
        $('.pd-price').innerHTML = '<span class="pd-now">' + price(p.price) + '</span>' + (off(p) ? '<span class="pd-was">' + price(p.compare_price) + '</span>' : '') + (p.price != null ? '<span class="pd-unit">/ ' + esc(p.unit) + '</span>' : '');
        var ws = $('.pd-ws'); if (ws) ws.remove(); if (p.wholesale_price != null) $('.pd-price').insertAdjacentHTML('afterend', '<div class="pd-ws"><span>Toptan fiyat</span><b>' + price(p.wholesale_price) + '</b><small>' + (p.wholesale_min || 1) + ' ' + esc(p.unit) + ' ve üzeri alımlarda, ' + esc(p.unit) + ' başına</small></div>'); else $('.pd-price').insertAdjacentHTML('afterend', '<div class="pd-ws"><span>Toptan fiyat için bize ulaşın</span></div>');
        var f = $$('.pd-fact b'); f[0].textContent = p.min_order + ' ' + p.unit; f[1].textContent = p.stock > 0 ? p.stock + ' ' + p.unit : 'Sipariş üzerine';
        $('.pd-short').textContent = p.short_desc; $('.pd-desc p').textContent = p.description; $('.pd-desc').hidden = !p.description;
        var wm = 'https://wa.me/' + st.whatsapp + '?text=' + encodeURIComponent('Merhaba, sitenizde gördüğüm bu ürünü almak istiyorum:\n\n*' + p.name + '*\n' + (p.sku ? 'Ürün kodu: ' + p.sku + '\n' : '') + (p.price != null ? 'Fiyat: ' + price(p.price) + ' / ' + p.unit + '\n' : '') + 'https://chinabaazar.com/urun.html#u' + p.id + '\n\nToptan fiyat ve teslimat bilgisi alabilir miyim?');
        [$('.pd-actions .btn-wa'), $('.wa-float')].forEach(function (w) { if (w) w.href = wm; });
        var rel = live().filter(function (x) { return x.id !== p.id && x.category_id === p.category_id; }).slice(0, 4), rg = $('.section .prod-grid'); rg.innerHTML = rel.map(card).join(''); rg.parentNode.hidden = !rel.length;
      };
      showP(); $('.product-detail').hidden = false; addEventListener('hashchange', function () { showP(); scrollTo(0, 0); });
    }
    $('.search').addEventListener('submit', function (e) { e.preventDefault(); var v = $('.search input').value.trim(); if (!v) return; try { sessionStorage.setItem('cb-ara', v); } catch (x) { /* yok */ } location.href = 'ara.html'; });
    return;
  }

  /* ---------- PANEL ---------- */
  var note = $('#demoNote');
  var say = function (t, bad) { note.textContent = t; note.className = 'demo-note ' + (bad ? 'bad' : 'hit'); note.scrollIntoView({ block: 'center' }); };
  var busy = function (on) { document.body.classList.toggle('mesgul', on); $$('main button').forEach(function (b) { b.disabled = on; }); };
  var save = async function (msg) { busy(true); note.className = 'demo-note'; note.textContent = 'Kaydediliyor…'; try { data = await window.Depo.yaz(data, msg); return true; } catch (e) { say(e.message || 'Kaydedilemedi. İnternetini kontrol edip tekrar dene.', true); return false; } finally { busy(false); } };
  var LIVE = ' Siteye çıkması için “Yayına gönder” düğmesine bas.';
  var commit = async function (t) { if (await save(t)) { say(t + LIVE); return true; } data = window.Depo.veri(); return false; };
  try { var fl = sessionStorage.getItem('cb-not'); if (fl) { sessionStorage.removeItem('cb-not'); say(fl); } } catch (e) { /* yok */ }
  var go = function (u, t) { try { sessionStorage.setItem('cb-not', t); } catch (e) { /* yok */ } location.href = u; };
  // Silme: ikinci basışta siler
  var sure = function (b, fn) { b.addEventListener('click', function () { if (b.dataset.arm) return fn(); b.dataset.arm = 1; var h = b.innerHTML; b.textContent = 'Emin misin?'; setTimeout(function () { delete b.dataset.arm; b.innerHTML = h; }, 3000); }); };
  var chip = function (on, a, b) { return '<span class="chip ' + (on ? 'ok">' + a : 'off">' + b) + '</span>'; };
  var thumb = function (p) { var c = cat(p.category_id), v = vis(c && c.name); return p.images.length ? '<img class="t-img" src="' + esc(p.images[0]) + '" alt="">' : '<span class="cat-mini" style="--b:' + v.b + ';--f:' + v.f + '">' + svg(v.i, 18) + '</span>'; };
  $('.admin-logout').addEventListener('submit', function (e) { e.preventDefault(); window.Depo.cik(); });

  // Acil durum tuşu
  var sf = $('#sosForm'), sd = $('#sosDialog');
  sf.addEventListener('submit', function (e) { e.preventDefault(); sd.showModal(); });
  $('#sosNo').onclick = function () { sd.close(); };
  $('#sosYes').onclick = async function () { this.disabled = true; this.textContent = 'Kapatılıyor…'; try { await window.Depo.kilitle(); location.replace('kapali.html'); } catch (e) { sd.close(); say(e.message, true); } this.disabled = false; this.textContent = 'Evet, sistemi kapat'; };

  if (page === 'panel-pano') {
    var n = $$('.stat-card b'); n[0].textContent = data.products.length; n[1].textContent = live().length; n[2].textContent = data.cats.length;
    window.Depo.gunluk().then(function (l) { $$('.atable tbody')[1].innerHTML = l.map(function (x) { return '<tr><td data-l="İşlem">' + esc(x.m) + '</td><td data-l="Zaman">' + esc(new Date(x.t).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })) + '</td></tr>'; }).join(''); }).catch(function () {});
    $('.atable tbody').innerHTML = newest(data.products).slice(0, 8).map(function (p) { var c = cat(p.category_id); return '<tr><td><div class="t-name">' + thumb(p) + esc(p.name) + '</div></td><td data-l="Kategori">' + esc(c ? c.name : '—') + '</td><td data-l="Fiyat">' + price(p.price) + '</td><td data-l="Durum">' + chip(p.is_active, 'Yayında', 'Pasif') + '</td><td><a class="btn btn-sm" href="panel-urun-yeni.html#u' + p.id + '">Düzenle</a></td></tr>'; }).join('');
  }
  if (page === 'panel-urunler') {
    var inp = $('.admin-search input');
    var rows = function () {
      var lq = inp.value.trim().toLocaleLowerCase('tr-TR'), a = newest(data.products).filter(function (p) { return p.name.toLocaleLowerCase('tr-TR').includes(lq); });
      $('.atable tbody').innerHTML = a.map(function (p) { var c = cat(p.category_id); return '<tr><td><div class="t-name">' + thumb(p) + esc(p.name) + (p.is_featured ? ' <span class="chip feat">Öne çıkan</span>' : '') + '</div></td><td data-l="Kategori">' + esc(c ? c.name : '—') + '</td><td data-l="Satış" class="nw">' + price(p.price) + '</td><td data-l="Toptan" class="nw">' + (p.wholesale_price != null ? price(p.wholesale_price) : '—') + '</td><td data-l="Stok">' + p.stock + '</td><td data-l="Durum">' + chip(p.is_active, 'Yayında', 'Pasif') + '</td><td><div class="t-actions"><a class="btn btn-sm" href="panel-urun-yeni.html#u' + p.id + '">Düzenle</a><button type="button" class="btn btn-sm btn-danger" data-del="' + p.id + '">Sil</button></div></td></tr>'; }).join('') || '<tr><td colspan="7" class="t-empty">Ürün bulunamadı.</td></tr>';
      $$('[data-del]').forEach(function (b) { sure(b, async function () { data.products = data.products.filter(function (p) { return p.id !== +b.dataset.del; }); await commit('Ürün silindi.'); rows(); }); });
    };
    inp.addEventListener('input', rows); $('.admin-search').addEventListener('submit', function (e) { e.preventDefault(); rows(); }); rows();
  }
  if (page === 'panel-urun-yeni') {
    var f = $('.pform'), E = f.elements, cur = data.products.find(function (p) { return p.id === hashId(); }), imgs = cur ? cur.images.slice() : [];
    E.category_id.innerHTML = '<option value="">Kategori seç</option>' + data.cats.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('');
    var box = document.createElement('div'); box.className = 'img-existing'; E.images.before(box);
    var drawI = function () { box.innerHTML = imgs.map(function (s, i) { return '<div class="img-keep"><img src="' + esc(s) + '" alt=""><button type="button" class="btn btn-sm btn-danger" data-i="' + i + '">Kaldır</button></div>'; }).join(''); $$('[data-i]', box).forEach(function (b) { b.onclick = function () { imgs.splice(+b.dataset.i, 1); drawI(); }; }); };
    if (cur) {
      $('.admin-head h1').textContent = 'Ürünü Düzenle'; $('.pform-footer .btn-primary').lastChild.textContent = ' Değişiklikleri Kaydet';
      ['name', 'short_desc', 'description', 'price', 'compare_price', 'wholesale_price', 'wholesale_min', 'min_order', 'unit', 'stock', 'sku', 'category_id'].forEach(function (k) { E[k].value = cur[k] == null ? '' : cur[k]; });
      E.is_active.checked = !!cur.is_active; E.is_featured.checked = !!cur.is_featured;
    }
    drawI();
    E.images.addEventListener('change', async function () {
      for (const file of [].slice.call(E.images.files, 0, Math.max(0, 6 - imgs.length))) {
        try { var b = await createImageBitmap(file), k = Math.min(1, 720 / Math.max(b.width, b.height)), cv = document.createElement('canvas'); cv.width = Math.round(b.width * k); cv.height = Math.round(b.height * k); var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(b, 0, 0, cv.width, cv.height); imgs.push(cv.toDataURL('image/jpeg', 0.8)); }
        catch (e) { say('“' + file.name + '” açılamadı. JPG, PNG veya WEBP seç.', true); }
      }
      E.images.value = ''; drawI();
    });
    f.addEventListener('submit', async function (e) {
      e.preventDefault(); var num = function (k) { var v = E[k].value.trim(); return v === '' || !(+v >= 0) ? null : +v; }, name = E.name.value.trim(); if (!name) return say('Ürün adını yaz.', true);
      var wp = num('wholesale_price'); if (wp != null && num('price') != null && wp >= num('price')) return say('Toptan fiyat, satış fiyatından düşük olmalı.', true);
      var p = { id: cur ? cur.id : data.next++, name: name, category_id: +E.category_id.value || null, price: num('price'), compare_price: num('compare_price'), wholesale_price: wp, wholesale_min: wp == null ? null : Math.max(1, num('wholesale_min') || 1), min_order: Math.max(1, num('min_order') || 1), unit: E.unit.value.trim() || 'adet', stock: num('stock') || 0, sku: E.sku.value.trim(), short_desc: E.short_desc.value.trim(), description: E.description.value.trim(), images: imgs, is_active: E.is_active.checked ? 1 : 0, is_featured: E.is_featured.checked ? 1 : 0 };
      var old = data.products; data.products = cur ? old.map(function (o) { return o.id === p.id ? p : o; }) : old.concat(p);
      if (await save((cur ? 'Ürün güncellendi: ' : 'Ürün eklendi: ') + name)) go('panel-urunler.html', '“' + name + '” kaydedildi.' + LIVE); else data.products = old;
    });
  }
  if (page === 'panel-toplu') {
    var tl = $('#tpList'), tk = $('#tpCat'), tf = $('#tpFile'), ts2 = $('#tpSave'), satir = [], AZAMI = 40;
    var opts = '<option value="">Kategori seç</option>' + data.cats.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('');
    tk.innerHTML = opts;
    var say2 = function () { ts2.textContent = satir.length ? satir.length + ' ürünü kaydet' : 'Önce fotoğraf seç'; ts2.disabled = !satir.length; };
    var ekle = function (img) {
      var d = document.createElement('div'); d.className = 'card tp-row';
      d.innerHTML = '<img alt=""><div class="tp-in"><label class="tp-ad">Ürün adı<input class="fi" type="text" data-k="ad" autocomplete="off"></label><label>Satış fiyatı (₺)<input class="fi" type="text" inputmode="decimal" data-k="fiyat" autocomplete="off"></label><label>Toptan fiyat (₺)<input class="fi" type="text" inputmode="decimal" data-k="toptan" placeholder="Boş kalabilir" autocomplete="off"></label><label class="tp-ad">Kategori<select class="fi" data-k="kat">' + opts + '</select></label><button type="button" class="btn btn-danger">Çıkar</button></div>';
      $('img', d).src = img; $('[data-k=kat]', d).value = tk.value;
      var r = { img: img, el: d }; satir.push(r); tl.append(d);
      $('button', d).onclick = function () { satir.splice(satir.indexOf(r), 1); d.remove(); say2(); };
      d.addEventListener('input', function (e) { e.target.classList.remove('hata'); });
    };
    // 1.700 ve 1700 ve 1700,50 aynı şekilde okunur
    var para = function (v) { v = v.replace(/[₺\s]|tl/gi, ''); if (!v) return null; if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(v)) v = v.replace(/\./g, ''); v = v.replace(',', '.'); return /^\d+(\.\d{1,2})?$/.test(v) ? +v : NaN; };
    tk.addEventListener('change', function () { satir.forEach(function (r) { $('[data-k=kat]', r.el).value = tk.value; }); });
    tf.addEventListener('change', async function () {
      var l = [].slice.call(tf.files), kotu = 0, sigan = Math.max(0, AZAMI - satir.length); ts2.disabled = true; ts2.textContent = 'Fotoğraflar hazırlanıyor…';
      for (const file of l.slice(0, sigan)) {
        try { var b = await createImageBitmap(file), k = Math.min(1, 720 / Math.max(b.width, b.height)), cv = document.createElement('canvas'); cv.width = Math.round(b.width * k); cv.height = Math.round(b.height * k); var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(b, 0, 0, cv.width, cv.height); b.close(); ekle(cv.toDataURL('image/jpeg', 0.8)); }
        catch (e) { kotu++; }
      }
      tf.value = ''; say2();
      if (kotu) say(kotu + ' fotoğraf açılamadı. JPG, PNG veya WEBP seç.', true); else if (l.length > sigan) say('Bir seferde en fazla ' + AZAMI + ' ürün eklenir. Kalanları kaydettikten sonra ekle.', true);
    });
    ts2.addEventListener('click', async function () {
      var ilk = null, neden = '', yeni = [];
      var hata = function (i, t) { i.classList.add('hata'); if (!ilk) { ilk = i; neden = t; } };
      satir.forEach(function (r) {
        var al = function (k) { return $('[data-k=' + k + ']', r.el); }, ad = al('ad').value.trim(), f = para(al('fiyat').value), t = para(al('toptan').value);
        if (!ad) hata(al('ad'), 'Ürün adını yaz.');
        if (f !== f) hata(al('fiyat'), 'Fiyatı rakamla yaz. Örnek: 1700');
        if (t !== t) hata(al('toptan'), 'Fiyatı rakamla yaz. Örnek: 1700');
        if (f != null && t != null && t >= f) hata(al('toptan'), 'Toptan fiyat, satış fiyatından düşük olmalı.');
        yeni.push({ name: ad, category_id: +al('kat').value || null, price: f, compare_price: null, wholesale_price: t, wholesale_min: t == null ? null : 1, min_order: 1, unit: 'adet', stock: 0, sku: '', short_desc: '', description: '', images: [r.img], is_active: 1, is_featured: 0 });
      });
      if (ilk) { say(neden, true); ilk.focus(); return; }
      var eski = data.products, sayac = data.next;
      yeni.slice().reverse().forEach(function (p) { p.id = data.next++; }); data.products = eski.concat(yeni);
      if (await save(yeni.length + ' ürün topluca eklendi')) go('panel-urunler.html', yeni.length + ' ürün eklendi.' + LIVE); else { data.products = eski; data.next = sayac; }
    });
    say2();
  }
  if (page === 'panel-kategoriler') {
    var ct = function () {
      $('.atable tbody').innerHTML = data.cats.map(function (c) { var v = vis(c.name); return '<tr><td><form class="cat-edit" data-id="' + c.id + '"><span class="cat-mini" style="--b:' + v.b + ';--f:' + v.f + '">' + svg(v.i, 18) + '</span><input type="text" name="name" aria-label="Kategori adı" value="' + esc(c.name) + '"><label class="mini-switch"><input type="checkbox" name="on"' + (c.is_active ? ' checked' : '') + '> aktif</label><button class="btn btn-sm">Kaydet</button></form></td><td data-l="Ürün">' + data.products.filter(function (p) { return p.category_id === c.id; }).length + '</td><td data-l="Durum">' + chip(c.is_active, 'Aktif', 'Gizli') + '</td><td><button type="button" class="btn btn-sm btn-danger" data-del="' + c.id + '">Sil</button></td></tr>'; }).join('');
      $$('.cat-edit').forEach(function (x) { x.addEventListener('submit', async function (e) { e.preventDefault(); var c = cat(+x.dataset.id); c.name = x.elements.name.value.trim() || c.name; c.is_active = x.elements.on.checked ? 1 : 0; await commit('Kategori kaydedildi.'); ct(); }); });
      $$('[data-del]').forEach(function (b) { sure(b, async function () { var id = +b.dataset.del; data.cats = data.cats.filter(function (c) { return c.id !== id; }); data.products.forEach(function (p) { if (p.category_id === id) p.category_id = null; }); await commit('Kategori silindi. İçindeki ürünler kategorisiz kaldı.'); ct(); }); });
    };
    ct(); var nf = $('.card form'); nf.addEventListener('submit', async function (e) { e.preventDefault(); var v = nf.elements.name.value.trim(); if (!v) return; var id = data.next++; data.cats.push({ id: id, name: v, slug: 'yeni' + id, is_active: 1 }); nf.reset(); await commit('“' + v + '” kategorisi eklendi.'); ct(); });
  }
  if (page === 'panel-gorunum') {
    var gf = $('.pform'); Object.keys(data.settings).forEach(function (k) { if (gf.elements[k]) gf.elements[k].value = data.settings[k]; });
    gf.addEventListener('submit', function (e) { e.preventDefault(); Object.keys(data.settings).forEach(function (k) { if (gf.elements[k]) { var v = gf.elements[k].value.trim(); if (k === 'whatsapp') { v = v.replace(/\D/g, ''); if (!/^\d{11,15}$/.test(v)) return; } data.settings[k] = v; } }); commit('Ayarlar kaydedildi.'); });
  }
})();
