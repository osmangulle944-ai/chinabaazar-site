// China Bazaar — minimal UI interactions
(function () {
  'use strict';
  // Product gallery thumbs
  var mainImg = document.getElementById('pdMainImg');
  if (mainImg) {
    document.querySelectorAll('.pd-thumb').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var src = btn.getAttribute('data-img');
        if (src) mainImg.src = src;
        document.querySelectorAll('.pd-thumb').forEach(function (b) { b.classList.remove('on'); });
        btn.classList.add('on');
      });
    });
  }

  // Acil durumda açık duran sayfalar da 15 saniye içinde kapanır
  if (document.body.dataset.page === undefined) setInterval(function () { fetch('/durum').then(function (r) { return r.json(); }).then(function (d) { if (d.kapali) location.reload(); }).catch(function () {}); }, 15000);

  document.querySelectorAll('[data-autosubmit]').forEach(function (s) { s.addEventListener('change', function () { s.form.submit(); }); });

  // Tepe alanı: logolar markanın etrafında eliptik yörüngede döner (öne gelen büyür, arkaya geçen küçülür)
  var orbit = document.getElementById('orbit');
  if (orbit) {
    var stage = orbit.firstElementChild;
    var brand = stage.querySelector('.orbit-brand');
    var chips = [].slice.call(stage.querySelectorAll('.orbit-chip'));
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var W = 0, H = 0, cw = 0, angle = 0.35, last = 0, visible = true;
    var measure = function () { W = stage.clientWidth; H = stage.clientHeight; cw = chips[0].offsetWidth; };
    var draw = function () {
      var rx = Math.min(W / 2 - cw * 0.5 - 8, 470), ry = H * 0.27;
      chips.forEach(function (el, i) {
        var a = angle + i * Math.PI * 2 / chips.length;
        var x = Math.sin(a), z = Math.cos(a);           // z: 1 önde, -1 arkada
        var s = 0.8 + z * 0.2;
        el.style.transform = 'translate(-50%,-50%) translate(' + (x * rx).toFixed(1) + 'px,' + (z * ry + H * 0.03).toFixed(1) +
          'px) perspective(700px) rotateY(' + (x * 38).toFixed(1) + 'deg) scale(' + s.toFixed(3) + ')';
        el.style.zIndex = z > 0 ? 60 + Math.round(z * 30) : 40 + Math.round(z * 30);
      });
      brand.style.transform = 'translate(-50%,-50%) translateY(' + (-H * 0.05).toFixed(1) + 'px) perspective(900px) rotateY(' + (Math.sin(angle * 2) * 16).toFixed(1) + 'deg)';
    };
    var tick = function (t) {
      if (visible) {
        angle -= Math.min(t - last, 60) / 1000 * 0.45;  // bir tur yaklaşık 14 saniye
        draw();
      }
      last = t;
      requestAnimationFrame(tick);
    };
    measure(); draw();
    addEventListener('resize', function () { measure(); draw(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(orbit);
    if (!still) requestAnimationFrame(function (t) { last = t; tick(t); });
  }

  // Özel sipariş formu
  var dlg = document.getElementById('orderDialog');
  if (dlg && dlg.showModal) {
    var val = function (id) { return document.getElementById(id).value.trim(); };
    var send = document.getElementById('orderSend'), err = document.getElementById('orderErr');
    var build = function () {
      var lines = ['Merhaba, özel sipariş oluşturmak istiyorum.', 'Ürün: ' + val('orderProduct')];
      if (val('orderQty')) lines.push('Adet: ' + val('orderQty'));
      if (val('orderNote')) lines.push('Not: ' + val('orderNote'));
      if (val('orderName')) lines.push('Ad: ' + val('orderName'));
      send.href = 'https://wa.me/' + dlg.dataset.wa + '?text=' + encodeURIComponent(lines.join('\n'));
      if (val('orderProduct')) err.hidden = true;
    };
    document.querySelectorAll('[data-order]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); dlg.showModal(); });
    });
    document.getElementById('orderForm').addEventListener('input', build);
    document.getElementById('orderForm').addEventListener('submit', function (e) { e.preventDefault(); send.click(); });
    document.getElementById('orderClose').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    send.addEventListener('click', function (e) {
      if (!val('orderProduct')) { e.preventDefault(); err.hidden = false; document.getElementById('orderProduct').focus(); }
    });
  }
})();
