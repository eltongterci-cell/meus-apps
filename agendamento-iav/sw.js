/* Agendamento Veículo IAV — cache do app; dados sempre pela rede */
const V = 'agiav-v1';
const CASCA = ['./', './index.html', './manifest.webmanifest', './capa.jpg',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
const LIBS = ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'cdn.tailwindcss.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V + '-casca').then((c) => c.addAll(CASCA))
    .then(() => self.skipWaiting()).catch(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(
    ks.filter((k) => !k.startsWith(V)).map((k) => caches.delete(k))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url; try { url = new URL(req.url); } catch (_) { return; }
  if (url.hostname.endsWith('supabase.co')) return; // dados vivos, nunca em cache
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => {
      const copia = r.clone();
      caches.open(V + '-casca').then((c) => c.put('./index.html', copia)).catch(() => {});
      return r;
    }).catch(() => caches.match('./index.html').then((r) => r || caches.match('./'))));
    return;
  }
  if (LIBS.some((h) => url.hostname.endsWith(h)) || url.origin === self.location.origin) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => {
      if (r && (r.ok || r.type === 'opaque')) {
        const copia = r.clone();
        caches.open(V + '-libs').then((c) => c.put(req, copia)).catch(() => {});
      }
      return r;
    }).catch(() => hit)));
  }
});
