// Yönetici girişi: numara ve kök anahtar kasayı açarsa panele geçer.
(function () {
  'use strict';
  if (top !== self) { document.documentElement.innerHTML = ''; return; }
  if (location.protocol === 'http:' && !/^(localhost|127\.)/.test(location.hostname)) { location.replace('https:' + location.href.slice(5)); return; }
  try { var o = JSON.parse(sessionStorage.getItem('cb-o')); if (o && o.t && Date.now() - o.z < 20 * 60000) { location.replace('panel-pano.html'); return; } } catch (e) { /* yok */ }
  var $ = function (i) { return document.getElementById(i); }, forms = [].slice.call(document.querySelectorAll('[data-stage]')), lis = document.querySelectorAll('.steps li'), no = '', hata = 0;
  var show = function (n) { forms.forEach(function (f, i) { f.hidden = i !== n; }); $('again').hidden = n === 0; $('siteye').hidden = n > 0; lis.forEach(function (l, i) { l.className = i < n ? 'done' : i === n ? 'on' : ''; }); $('key').value = ''; if (n) $('key').focus({ preventScroll: true }); };
  var fail = function (f, t) { var e = f.querySelector('.login-error'); e.textContent = t; e.hidden = !t; };
  forms[0].addEventListener('submit', function (e) {
    e.preventDefault(); no = window.Kasa.numara($('phone').value);
    if (!/^\d{11,15}$/.test(no)) return fail(forms[0], '手机号码格式不正确。');
    fail(forms[0], ''); fail(forms[1], ''); $('phone').value = ''; show(1);
  });
  forms[1].addEventListener('submit', async function (e) {
    e.preventDefault(); var b = forms[1].querySelector('button'), k = $('key').value; if (!k) return; $('key').value = ''; b.disabled = true; fail(forms[1], '');
    try {
      var r = await fetch('data/kasa.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return fail(forms[1], '系统设置完成之前无法登录。');
      var t = await window.Kasa.ac(await r.json(), no, k);
      if (!t) { hata++; await new Promise(function (s) { setTimeout(s, Math.min(hata, 8) * 1000); }); if (hata % 5 === 0) show(0); return fail(forms[hata % 5 === 0 ? 0 : 1], '号码或密钥错误。'); }
      sessionStorage.setItem('cb-o', JSON.stringify({ t: t, z: Date.now() })); location.href = 'panel-pano.html';
    } catch (x) { fail(forms[1], '请求未完成，请重试。'); } finally { b.disabled = false; }
  });
  $('again').addEventListener('click', function () { show(0); });
})();
