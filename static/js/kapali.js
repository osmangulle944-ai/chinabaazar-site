// Sistem açılınca bekleyen ziyaretçinin sayfası kendiliğinden döner
(function () {
  if (location.hash === '#goster') return; // yalnız önizleme, site açık kalır
  var bak = function () { fetch('data/veri.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (v) { if (v.kilit) return; if (/kapali/.test(location.pathname)) location.replace('./'); else location.reload(); }).catch(function () {}); };
  setTimeout(bak, 4000); setInterval(bak, 15000);
})();
