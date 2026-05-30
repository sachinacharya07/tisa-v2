// TISA v2 — Service Worker
const CACHE = 'tisa-v2-v1';
const PRECACHE = [
  '/',
  '/index.html',
  '/css/tisa.css',
  '/js/tisa.js',
  '/pages/quiz.html',
  '/pages/schedule.html',
  '/pages/mistakes.html',
  '/pages/explainer.html',
  '/pages/flashcards.html',
  '/pages/analytics.html',
  '/pages/goals.html',
  '/pages/tools.html',
  'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=Playfair+Display:wght@400;700&family=Space+Mono:wght@400;700&display=swap'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE.filter(u => !u.startsWith('http')))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (!e.request.url.startsWith('http')) return;
  // Network first for API calls, cache first for assets
  const isAPI = e.request.url.includes('googleapis.com/v1beta') || e.request.url.includes('firestore.googleapis.com');
  if (isAPI) { e.respondWith(fetch(e.request).catch(() => new Response('{"error":"offline"}', { headers: { 'Content-Type': 'application/json' } }))); return; }
  e.respondWith(
    caches.match(e.request).then(cached => {
      const network = fetch(e.request).then(resp => {
        if (resp.ok && e.request.method === 'GET') {
          const clone = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return resp;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
