// Kapalı ekran: dokuyu küreye sarıp döndürür. Çizilemezse arkadaki düz kayan görüntü kalır.
(function () {
  'use strict';
  var me = document.currentScript, sky = document.getElementById('gok'), cv = document.getElementById('dunya'), box = document.getElementById('kure');
  var stars = function () {
    var x = sky.getContext('2d'), w = sky.width = innerWidth, h = sky.height = innerHeight, r = 7;
    for (var i = 0; i < w * h / 5000; i++) { r = (r * 16807) % 2147483647; var a = r / 2147483647; r = (r * 16807) % 2147483647; var b = r / 2147483647; x.fillStyle = 'rgba(255,255,255,' + (0.25 + (i % 7) / 10) + ')'; x.fillRect(a * w, b * h, i % 9 ? 1 : 2, i % 9 ? 1 : 2); }
  };
  stars(); addEventListener('resize', stars);

  var img = new Image();
  img.onload = function () {
    var W = img.width, H = img.height, tex, N = 440;
    try { var t = document.createElement('canvas'); t.width = W; t.height = H; var tx = t.getContext('2d'); tx.drawImage(img, 0, 0); tex = new Uint32Array(tx.getImageData(0, 0, W, H).data.buffer); } catch (e) { return; }
    cv.width = cv.height = N;
    var ctx = cv.getContext('2d'), out = ctx.createImageData(N, N), px = out.data, R = N / 2 - 1, U = [], V = [], L = [], P = [], A = [], tilt = 0.32, ct = Math.cos(tilt), st = Math.sin(tilt);
    // Her piksel için enlem, boylam ve ışık bir kez hesaplanır
    for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) {
      var x = (i + 0.5 - N / 2) / R, y = (N / 2 - j - 0.5) / R, q = x * x + y * y; if (q > 1.01) continue;
      var z = Math.sqrt(Math.max(0, 1 - q)), y2 = y * ct + z * st, z2 = z * ct - y * st;
      P.push((j * N + i) * 4); U.push((Math.atan2(x, z2) / (2 * Math.PI) + 0.5) * W); V.push(Math.min(H - 1, Math.floor((0.5 - Math.asin(Math.max(-1, Math.min(1, y2))) / Math.PI) * H)) * W);
      L.push(Math.max(0.16, Math.min(1.12, 0.3 + 0.9 * (x * -0.45 + y * 0.4 + z * 0.8)))); A.push(Math.max(0, Math.min(1, (1 - Math.sqrt(q)) * R)) * 255);
    }
    var draw = function (turn) {
      for (var k = 0; k < P.length; k++) {
        var c = tex[V[k] + ((U[k] + turn) | 0) % W], l = L[k], p = P[k], rim = (1 - A[k] / 255) * 40;
        px[p] = (c & 255) * l + rim; px[p + 1] = (c >> 8 & 255) * l + rim; px[p + 2] = (c >> 16 & 255) * l + rim + 8; px[p + 3] = A[k];
      }
      ctx.putImageData(out, 0, 0);
    };
    // Boylam 105 (Çin) önde başlar, batıdan doğuya döner
    var base = 105 / 360 * W + W, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    draw(base); box.classList.add('hazir');
    if (!still) requestAnimationFrame(function f(t) { draw(base + W - (t / 24000 % 1) * W); requestAnimationFrame(f); });
  };
  img.src = me.dataset.doku;

  // Sistem açılınca bekleyen ziyaretçinin sayfası kendiliğinden döner
  if (me.dataset.doku[0] === '/') setInterval(function () { fetch('/durum').then(function (r) { return r.json(); }).then(function (d) { if (!d.kapali) location.reload(); }).catch(function () {}); }, 15000);
})();
