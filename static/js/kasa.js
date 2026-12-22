// Kasa: GitHub erişim anahtarı, "numara + kök anahtar" ile şifrelenmiş durur. İkisi birlikte bilinmeden açılamaz.
// Numara, kök anahtar veya bunların özeti hiçbir dosyada yazmaz.
window.Kasa = (function () {
  'use strict';
  var TUR = 600000, e = new TextEncoder();
  var b64 = function (a) { return btoa(String.fromCharCode.apply(null, new Uint8Array(a))); }, un = function (s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); };
  var numara = function (v) { var d = String(v).replace(/\D/g, ''); if (d.indexOf('00') === 0) d = d.slice(2); return d.length === 10 ? '90' + d : d.length === 11 && d[0] === '0' ? '9' + d : d; };
  var turet = async function (n, k, tuz) { var m = await crypto.subtle.importKey('raw', e.encode(numara(n) + '|' + k.trim()), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: tuz, iterations: TUR }, m, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); };
  var kilitle = async function (numaralar, k, gizli) {
    var tuz = crypto.getRandomValues(new Uint8Array(16)), l = [];
    for (var n of numaralar) { var iv = crypto.getRandomValues(new Uint8Array(12)); l.push({ iv: b64(iv), v: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, await turet(n, k, tuz), e.encode(gizli))) }); }
    return { tuz: b64(tuz), kilitler: l };
  };
  var ac = async function (kasa, n, k) { var key = await turet(n, k, un(kasa.tuz)); for (var x of kasa.kilitler) { try { return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(x.iv) }, key, un(x.v))); } catch (h) { /* sıradaki */ } } return null; };
  return { numara: numara, kilitle: kilitle, ac: ac };
})();
