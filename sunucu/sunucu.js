'use strict';
// China Bazaar sunucusu: mağazayı yayınlar, panelde kaydedileni anında mağazaya yazar. Dış pakete ihtiyaç duymaz.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const KOK = path.resolve(process.env.CB_SITE || path.join(__dirname, '..')), VERI = path.resolve(process.env.CB_VERI || '/var/lib/china-bazaar'), PORT = +process.env.PORT || 3100;
const DK = 60000, BOS = 20 * DK, TOPLAM = 8 * 60 * DK, AZAMI = 60 * 1024 * 1024;
const P = (...a) => path.join(VERI, ...a);
global.window = {}; if (!global.crypto) global.crypto = crypto.webcrypto;
require(path.join(KOK, 'static/js/kasa.js')); const Kasa = global.window.Kasa;

for (const d of ['', 'img', 'yedek']) fs.mkdirSync(P(d), { recursive: true, mode: 0o700 });
if (!fs.existsSync(P('kasa.json'))) fs.copyFileSync(path.join(KOK, 'data/kasa.json'), P('kasa.json'));
if (!fs.existsSync(P('veri.json'))) {
  for (const f of fs.readdirSync(path.join(KOK, 'data/img'))) fs.copyFileSync(path.join(KOK, 'data/img', f), P('img', f));
  fs.copyFileSync(path.join(KOK, 'data/veri.json'), P('veri.json'));
}
let veri = JSON.parse(fs.readFileSync(P('veri.json'), 'utf8')); veri.surum = veri.surum || 1;
let gunluk = []; try { gunluk = JSON.parse(fs.readFileSync(P('gunluk.json'), 'utf8')); } catch { /* ilk çalışma */ }
const atomik = (f, s) => { const t = f + '.' + process.pid + '.yeni'; fs.writeFileSync(t, s, { mode: 0o600 }); fs.renameSync(t, f); };
const yazLog = (m) => { gunluk = [{ m: String(m).slice(0, 160), t: Date.now() }, ...gunluk].slice(0, 200); atomik(P('gunluk.json'), JSON.stringify(gunluk)); };
const kaydet = (v, m) => {
  fs.copyFileSync(P('veri.json'), P('yedek', Date.now() + '.json'));
  const y = fs.readdirSync(P('yedek')).sort(); while (y.length > 60) fs.unlinkSync(P('yedek', y.shift()));
  v.surum = veri.surum + 1; atomik(P('veri.json'), JSON.stringify(v)); veri = v; yazLog(m);
};

// Gelen her alan tek tek süzülür; tanınmayan alan kaydedilmez
class Hata extends Error { constructor(k, m) { super(m); this.kod = k; } }
const yazi = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, n);
const sayi = (v) => (v == null || v === '' || !Number.isFinite(+v) || +v < 0 || +v > 1e9 ? null : Math.round(+v * 100) / 100);
const tam = (v, a, u) => { const n = Math.floor(+v); return Number.isFinite(n) ? Math.min(Math.max(n, a), u) : a; };
const resim = (u) => {
  if (typeof u !== 'string') return null;
  if (/^data\/img\/[0-9a-f]{20}\.jpg$/.test(u)) return fs.existsSync(P('img', path.basename(u))) ? u : null;
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(u); if (!m) return null;
  const b = Buffer.from(m[1], 'base64'); if (b.length < 100 || b.length > 3e6 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return null;
  const ad = crypto.createHash('sha1').update(b).digest('hex').slice(0, 20) + '.jpg'; if (!fs.existsSync(P('img', ad))) fs.writeFileSync(P('img', ad), b, { mode: 0o600 }); return 'data/img/' + ad;
};
const suz = (v) => {
  if (!v || !Array.isArray(v.products) || !Array.isArray(v.cats) || v.products.length > 5000 || v.cats.length > 300) throw new Hata(400, 'Gönderilen bilgi okunamadı.');
  const kimlik = new Set(), tek = (x) => { const n = tam(x, 1, 1e9); if (kimlik.has(n)) throw new Hata(400, 'Aynı kayıt iki kez geldi.'); kimlik.add(n); return n; };
  const cats = v.cats.map((c) => ({ id: tek(c.id), name: yazi(c.name, 60) || 'Kategori', slug: yazi(c.slug, 60).replace(/[^a-z0-9-]/g, ''), is_active: c.is_active ? 1 : 0 })); const kats = new Set(cats.map((c) => c.id));
  kimlik.clear();
  const products = v.products.map((p) => ({
    id: tek(p.id), name: yazi(p.name, 160) || 'Adsız ürün', category_id: kats.has(+p.category_id) ? +p.category_id : null, price: sayi(p.price), compare_price: sayi(p.compare_price), wholesale_price: sayi(p.wholesale_price),
    wholesale_min: p.wholesale_min == null ? null : tam(p.wholesale_min, 1, 1e6), min_order: tam(p.min_order, 1, 1e6), unit: yazi(p.unit, 20) || 'adet', stock: tam(p.stock, 0, 1e9), sku: yazi(p.sku, 40), short_desc: yazi(p.short_desc, 300), description: yazi(p.description, 8000),
    images: (Array.isArray(p.images) ? p.images : []).slice(0, 6).map(resim).filter(Boolean), is_active: p.is_active ? 1 : 0, is_featured: p.is_featured ? 1 : 0
  }));
  const settings = {}; for (const k of Object.keys(veri.settings)) settings[k] = yazi(v.settings && k in v.settings ? v.settings[k] : veri.settings[k], 300);
  for (const k of ['primary_color', 'primary_dark']) if (!/^#[0-9a-f]{6}$/i.test(settings[k])) settings[k] = veri.settings[k];
  settings.whatsapp = settings.whatsapp.replace(/\D/g, ''); if (!/^\d{11,15}$/.test(settings.whatsapp)) settings.whatsapp = veri.settings.whatsapp;
  const ust = Math.max(0, ...cats.map((c) => c.id), ...products.map((p) => p.id));
  return { kilit: veri.kilit, next: Math.max(tam(v.next, 1, 1e9), ust + 1), products, cats, settings };
};

// Oturum ve deneme sınırı
const oturumlar = new Map(), dene = new Map();
const ozet = (s) => crypto.createHash('sha256').update(s).digest('hex');
const sinir = (k, n) => { const s = Date.now(), d = dene.get(k); if (!d || d.b < s) { dene.set(k, { n: 1, b: s + 15 * DK }); return true; } return ++d.n <= n; };
setInterval(() => { const s = Date.now(); for (const [k, d] of dene) if (d.b < s) dene.delete(k); for (const [k, o] of oturumlar) if (s - o.son > BOS || s - o.ilk > TOPLAM) oturumlar.delete(k); }, DK).unref();
const cerez = (q) => { const m = /(?:^|;\s*)__Host-cb=([0-9a-f]{64})(?:;|$)/.exec(q.headers.cookie || ''); return m && m[1]; };
const giren = (q) => { const c = cerez(q); if (!c) return false; const o = oturumlar.get(ozet(c)), s = Date.now(); if (!o || s - o.son > BOS || s - o.ilk > TOPLAM) return false; o.son = s; return true; };
const cerezYaz = (v, sn) => `__Host-cb=${v}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${sn}`;
const ipsi = (q) => String(q.headers['x-forwarded-for'] || '').split(',').pop().trim() || q.socket.remoteAddress;

const BAS = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'",
  'Strict-Transport-Security': 'max-age=31536000', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
};
const TUR = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8', xml: 'application/xml; charset=utf-8' };
const ver = (r, k, g, tur, ek) => { r.writeHead(k, { ...BAS, 'Content-Type': TUR[tur], 'Content-Length': Buffer.byteLength(g), 'Cache-Control': 'no-store', ...ek }); r.end(r.req.method === 'HEAD' ? undefined : g); };
const json = (r, k, o, ek) => ver(r, k, JSON.stringify(o), 'json', ek);
const bellek = new Map();
const oku = (ad) => {
  if (bellek.has(ad)) return bellek.get(ad);
  let f = path.join(KOK, ad); if (/^static\/js\/(depo|giris)\.js$/.test(ad)) f = path.join(KOK, 'sunucu', path.basename(ad));
  let g = null; try { g = fs.readFileSync(f); } catch { /* yok */ }
  if (g && /\.(html|js)$/.test(ad)) g = Buffer.from(g.toString('utf8').split('Burada kaydettiklerin yalnız bu tarayıcıda durur, mağazada kendiliğinden görünmez.').join('Kaydettiğin an mağazada görünür.').split(' Yalnız bu tarayıcıda kayıtlı, mağazada henüz görünmüyor.').join(' Mağazada görünüyor.'));
  const c = g && { g, e: '"' + crypto.createHash('sha1').update(g).digest('hex').slice(0, 20) + '"' }; if (c) bellek.set(ad, c); return c;
};
const dosya = (q, r, ad, kod, ek) => {
  const c = oku(ad); if (!c) return ver(r, 404, 'Bulunamadı', 'txt');
  const e = { 'Cache-Control': 'no-cache', ETag: c.e, ...ek }; if ((kod || 200) === 200 && q.headers['if-none-match'] === c.e) { r.writeHead(304, { ...BAS, ...e }); return r.end(); }
  ver(r, kod || 200, c.g, ad.split('.').pop(), e);
};
const govde = (q, azami) => new Promise((ok, no) => { let n = 0; const p = []; q.on('data', (d) => { n += d.length; if (n > azami) { no(new Hata(413, 'Fotoğraflar çok büyük. Daha az ürünle dene.')); q.destroy(); } else p.push(d); }); q.on('end', () => { try { ok(JSON.parse(Buffer.concat(p).toString('utf8'))); } catch { no(new Hata(400, 'Gönderilen bilgi okunamadı.')); } }); q.on('error', no); });

async function api(q, r, yol) {
  if (q.method === 'POST') {
    const o = q.headers.origin; let h = ''; try { h = new URL(o).host; } catch { /* yok */ }
    if (!h || h !== q.headers.host || !/^application\/json/.test(q.headers['content-type'] || '')) throw new Hata(403, 'İstek reddedildi.');
  } else if (q.method !== 'GET') throw new Hata(405, 'İstek reddedildi.');
  if (yol === 'giris' && q.method === 'POST') {
    const b = await govde(q, 4000), ip = ipsi(q);
    if (!sinir('ip' + ip, 8) || !sinir('hepsi', 60)) { throw new Hata(429, 'Çok fazla deneme. 15 dakika sonra tekrar dene.'); }
    const t = await Kasa.ac(JSON.parse(fs.readFileSync(P('kasa.json'), 'utf8')), String(b.no || '').slice(0, 30), String(b.k || '').slice(0, 200));
    if (!t) { yazLog('Hatalı giriş denemesi (' + ip + ')'); throw new Hata(401, 'Hatalı'); }
    dene.delete('ip' + ip); const c = crypto.randomBytes(32).toString('hex'), s = Date.now(); oturumlar.set(ozet(c), { ilk: s, son: s }); yazLog('Panele giriş yapıldı');
    return json(r, 200, { tamam: true }, { 'Set-Cookie': cerezYaz(c, TOPLAM / 1000) });
  }
  if (!giren(q)) throw new Hata(401, 'Oturum kapandı.');
  if (yol === 'veri' && q.method === 'GET') return json(r, 200, veri);
  if (yol === 'gunluk' && q.method === 'GET') return json(r, 200, gunluk.slice(0, 8));
  if (q.method !== 'POST') throw new Hata(404, 'Bulunamadı');
  if (yol === 'cik') { oturumlar.delete(ozet(cerez(q))); return json(r, 200, { tamam: true }, { 'Set-Cookie': cerezYaz('', 0) }); }
  if (yol === 'kaydet') { const b = await govde(q, AZAMI); if (+b.surum !== veri.surum) throw new Hata(409, 'Ürünler başka yerden değişmiş. Sayfayı yenileyip tekrar dene.'); kaydet(suz(b.veri), b.mesaj || 'Değişiklik kaydedildi'); return json(r, 200, veri); }
  if (yol === 'kilit') { const b = await govde(q, 100), d = b.d === true; if (d !== veri.kilit) kaydet({ ...veri, kilit: d }, d ? 'ACİL DURUM: mağaza kapatıldı' : 'Mağaza yeniden açıldı'); if (d) oturumlar.clear(); return json(r, 200, { kilit: veri.kilit }); }
  throw new Hata(404, 'Bulunamadı');
}

const sunucu = http.createServer(async (q, r) => {
  try {
    const yol = decodeURIComponent(q.url.split('?')[0]);
    if (yol.startsWith('/api/')) return await api(q, r, yol.slice(5));
    if (q.method !== 'GET' && q.method !== 'HEAD') return ver(r, 405, 'İstek reddedildi.', 'txt');
    if (yol === '/data/veri.json') return json(r, 200, veri.kilit ? { kilit: true } : { ...veri, products: veri.products.filter((p) => p.is_active) });
    let m = /^\/data\/img\/([0-9a-f]{20}\.jpg)$/.exec(yol);
    if (m) { let g; try { g = await fs.promises.readFile(P('img', m[1])); } catch { return ver(r, 404, 'Bulunamadı', 'txt'); } return ver(r, 200, g, 'jpg', { 'Cache-Control': 'public, max-age=31536000, immutable' }); }
    if (/^\/static\/[a-z]+(\/[a-z]+)?\/[A-Za-z0-9-]+\.(js|css|svg|png|jpg|webp|woff2)$/.test(yol) || /^\/(robots\.txt|sitemap\.xml)$/.test(yol)) return dosya(q, r, yol.slice(1));
    const ad = yol === '/' ? 'index.html' : (/^\/([a-z0-9-]+)(\.html)?$/.exec(yol) || [])[1] + (yol === '/' ? '' : '.html');
    if (/^panel-/.test(ad) && !giren(q)) { r.writeHead(302, { ...BAS, Location: '/panel.html', 'Cache-Control': 'no-store' }); return r.end(); }
    if (veri.kilit && !/^panel/.test(ad)) return dosya(q, r, 'kapali.html', 503, { 'Cache-Control': 'no-store', 'Retry-After': '3600' });
    if (!oku(ad)) return dosya(q, r, '404.html', 404, { 'Cache-Control': 'no-store' });
    return dosya(q, r, ad, 200, /^panel/.test(ad) ? { 'Cache-Control': 'no-store' } : {});
  } catch (e) {
    if (r.headersSent) return r.destroy();
    if (e instanceof Hata) return json(r, e.kod, { hata: e.message }); if (e instanceof URIError) return ver(r, 400, 'İstek reddedildi.', 'txt');
    console.error(e); json(r, 500, { hata: 'Sunucuda bir sorun oldu. Tekrar dene.' });
  }
});
sunucu.requestTimeout = 5 * DK; sunucu.headersTimeout = 20000;
sunucu.listen(PORT, '127.0.0.1', () => console.log('China Bazaar çalışıyor: ' + PORT));
