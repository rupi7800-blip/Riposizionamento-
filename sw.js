// Prima la rete (così codice e match nuovi compaiono subito), la cache serve solo senza connessione.
const VERSIONE = 'v5';
const GUSCIO = ['./', 'index.html', 'style.css', 'app.js', 'icona.svg', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(GUSCIO)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n !== VERSIONE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r, { cache: 'no-cache' })
    .then(x => { if (x.ok) { const c = x.clone(); caches.open(VERSIONE).then(k => k.put(r, c)); } return x; })
    .catch(() => caches.match(r).then(x => x || Response.error())));
});
