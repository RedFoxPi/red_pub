// Lets the game start without internet: the newest version when online, the saved one otherwise.
const CACHE = 'rechenrakete', FILES = ['./', 'game.js', 'tasks.js', 'music.js', 'ride.js', 'space.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(answer => {
    if (answer.ok) { const copy = answer.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return answer;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
