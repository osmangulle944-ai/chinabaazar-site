// Giriş yapmış yöneticiye mağazada "Panele dön" düğmesi gösterir. Müşteri görmez.
(function () {
  'use strict';
  try { var o = JSON.parse(sessionStorage.getItem('cb-o')); if (!o || !o.t || Date.now() - o.z > 20 * 60000) return; } catch (e) { return; }
  var a = document.createElement('a'); a.className = 'panele'; a.href = 'panel-pano.html'; a.textContent = 'Panele dön'; document.body.append(a);
})();
