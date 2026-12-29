// Service Worker pour Batpro Sénégal PWA (Offline-First pour Assets Locaux)
const CACHE_NAME = 'batpro-senegal-v13';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './assets/icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/workers/w1.jpg',
  './assets/workers/w2.jpg',
  './assets/workers/w3.jpg',
  './assets/workers/w4.jpg',
  './assets/workers/w5.jpg',
  './assets/workers/w6.jpg',
  './assets/workers/w7.jpg',
  './assets/workers/w8.jpg',
  './js/cloud-config.js',
  './js/config.js',
  './js/storage-sync.js',
  './js/app-workers.js',
  './js/app-chantiers.js',
  './js/app-services.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) return caches.delete(key);
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Ne jamais cacher les appels API Cloud Supabase, Gemini, Stripe ou PayDunya
  if (
    url.hostname.includes('supabase.co') ||
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('stripe.com') ||
    url.hostname.includes('paydunya.com')
  ) {
    return;
  }

  // Pages HTML: Network-First avec fallback cache hors-ligne
  if (req.mode === 'navigate' || url.pathname.endsWith('index.html')) {
    event.respondWith(
      fetch(req)
        .then((networkRes) => {
          const copy = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          return networkRes;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Assets statiques locaux + CDN CSS/FontAwesome: Stale-While-Revalidate
  event.respondWith(
    caches.match(req).then((cachedResponse) => {
      const fetchPromise = fetch(req)
        .then((networkRes) => {
          if (networkRes && (networkRes.status === 200 || networkRes.type === 'opaque')) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return networkRes;
        })
        .catch(() => cachedResponse);

      return cachedResponse || fetchPromise;
    })
  );
});
