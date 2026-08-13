/* عامل الخدمة — v3
   المستند من الشبكة أولاً حتى تصل التحديثات فور رفعها،
   وبقية الموارد من الذاكرة أولاً مع تحديث صامت في الخلفية. */
const CACHE = 'abdulelah-at-v3';
const ASSETS = [
  './', './index.html', './manifest.webmanifest',
  './icons/icon-180.png', './icons/icon-192.png',
  './icons/icon-512.png', './icons/icon-maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.allSettled(ASSETS.map(a => c.add(a))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.url.includes('api.open-meteo.com')) return;   /* الطقس من الشبكة دائماً */

  /* صفحة التطبيق: الشبكة أولاً */
  if (req.mode === 'navigate' || req.destination === 'document') {
    e.respondWith(
      fetch(req)
        .then(res => { const copy = res.clone();
                       caches.open(CACHE).then(c => c.put('./index.html', copy)); return res; })
        .catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  /* الأيقونات ومكتبة التصدير: الذاكرة أولاً */
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        const keep = res && res.status === 200 &&
          (req.url.startsWith(self.registration.scope) || req.url.includes('cdn.jsdelivr.net'));
        if (keep) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
