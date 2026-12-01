// حلّال — Service Worker
// غيّر رقم الإصدار مع كل تحديث للمكتبات (vendor) علشان الكاش القديم يتمسح
const CACHE = 'hallal-v1.5.0';
const SHELL = [
  './', './index.html', './manifest.json', './icon-192.png', './icon-512.png',
  './js/core.js', './js/algebra.js', './js/calculus.js', './js/science.js', './js/circuit.js', './js/solver.js', './js/graph.js', './js/hand.js', './js/ocr.js', './js/help.js', './js/app.js',
  './vendor/math.js', './vendor/katex/katex.min.js', './vendor/katex/katex.min.css',
  './vendor/fonts/cairo-arabic-400-normal.woff2',   './vendor/fonts/cairo-arabic-600-normal.woff2',   './vendor/fonts/cairo-arabic-700-normal.woff2',   './vendor/fonts/cairo-arabic-800-normal.woff2',   './vendor/fonts/cairo-latin-400-normal.woff2',   './vendor/fonts/cairo-latin-600-normal.woff2',   './vendor/fonts/cairo-latin-700-normal.woff2',   './vendor/fonts/cairo-latin-800-normal.woff2',   './vendor/katex/fonts/KaTeX_AMS-Regular.woff2',   './vendor/katex/fonts/KaTeX_Caligraphic-Bold.woff2',   './vendor/katex/fonts/KaTeX_Caligraphic-Regular.woff2',   './vendor/katex/fonts/KaTeX_Fraktur-Bold.woff2',   './vendor/katex/fonts/KaTeX_Fraktur-Regular.woff2',   './vendor/katex/fonts/KaTeX_Main-Bold.woff2',   './vendor/katex/fonts/KaTeX_Main-BoldItalic.woff2',   './vendor/katex/fonts/KaTeX_Main-Italic.woff2',   './vendor/katex/fonts/KaTeX_Main-Regular.woff2',   './vendor/katex/fonts/KaTeX_Math-BoldItalic.woff2',   './vendor/katex/fonts/KaTeX_Math-Italic.woff2',   './vendor/katex/fonts/KaTeX_SansSerif-Bold.woff2',   './vendor/katex/fonts/KaTeX_SansSerif-Italic.woff2',   './vendor/katex/fonts/KaTeX_SansSerif-Regular.woff2',   './vendor/katex/fonts/KaTeX_Script-Regular.woff2',   './vendor/katex/fonts/KaTeX_Size1-Regular.woff2',   './vendor/katex/fonts/KaTeX_Size2-Regular.woff2',   './vendor/katex/fonts/KaTeX_Size3-Regular.woff2',   './vendor/katex/fonts/KaTeX_Size4-Regular.woff2',   './vendor/katex/fonts/KaTeX_Typewriter-Regular.woff2'
];
// ملفات القراءة بالكاميرا وخط الإيد (كبيرة شوية) — بتتحمل في الخلفية
const OCR = ['./vendor/ocr/tesseract.min.js', './vendor/ocr/worker.min.js', './vendor/ocr/tesseract-core-simd-lstm.wasm.js', './vendor/ocr/tesseract-core-lstm.wasm.js', './vendor/ocr/eng.traineddata.gz'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
    const c = await caches.open(CACHE);
    for (const u of OCR) { try { if (!(await c.match(u))) await c.add(u); } catch (err) { /* هيتحمل لما يتطلب */ } }
  })());
});

const timeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const isCode = req.mode === 'navigate' || /\/(js\/[^/]+\.js|index\.html|manifest\.json)$/.test(url.pathname) || url.pathname.endsWith('/');
  if (isCode) {
    // الكود: من النت الأول (علشان التحديثات توصل)، ولو مفيش نت من الكاش
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try {
        const res = await timeout(fetch(req, { cache: 'no-cache' }), 3500);
        if (res && res.ok) c.put(req.mode === 'navigate' ? './index.html' : req, res.clone());
        return res;
      } catch (err) {
        return (await c.match(req.mode === 'navigate' ? './index.html' : req, { ignoreSearch: true })) || (await c.match('./index.html'));
      }
    })());
    return;
  }
  // المكتبات والخطوط: من الكاش الأول
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
