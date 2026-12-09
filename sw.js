/* FRX OS · offline service worker */
const CACHE = 'frx-os-v3';
const ASSETS = [
  './', './index.html', './manifest.webmanifest', './icon.svg',
  './assets/os.css', './assets/apps.css',
  './assets/icons.js', './assets/core.js', './assets/boot.js', './assets/system.js',
  './assets/launcher.js', './assets/apps.js', './assets/apps2.js', './assets/apps3.js',
  './assets/apps4.js', './assets/apps5.js', './assets/apps6.js', './assets/apps7.js', './assets/apps8.js', './assets/settings.js',
  './assets/os-boot.js'
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).catch(() => {}));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) {
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
    return;
  }
  e.respondWith(
    caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
