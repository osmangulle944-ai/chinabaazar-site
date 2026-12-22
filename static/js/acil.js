(async function () {
  var f = document.querySelectorAll('form'), n = document.getElementById('demoNote');
  f[0].addEventListener('submit', async function (e) { e.preventDefault(); var b = f[0].querySelector('button'); b.disabled = true; try { await window.Depo.kilitAc(); location.replace('panel-pano.html'); } catch (x) { n.hidden = false; n.textContent = '请求未完成，请重试。'; b.disabled = false; } });
  f[1].addEventListener('submit', function (e) { e.preventDefault(); try { sessionStorage.removeItem('cb-o'); } catch (x) { /* yok */ } location.replace('kapali.html'); });
  await window.Depo.ac();
})();
