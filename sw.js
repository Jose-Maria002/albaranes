// Service worker de la app de albaranes: permite instalarla y abrirla sin conexión.
// Al publicar cambios en la app, sube el número de VERSION para que los móviles se actualicen.
const VERSION = 'albjmls-v4';
const BASE = ['./', 'index.html', 'config.js', 'manifest.webmanifest',
  'icons/logo-horizontal.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('albjmls-v') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // los datos (Google) van siempre por la red
  if (req.mode === 'navigate' || /\/(index\.html|config\.js)?$/.test(url.pathname)) {
    // Página y configuración: primero la red (para recibir cambios), si no hay conexión la copia guardada
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(req.mode === 'navigate' ? 'index.html' : req, c)); return r; })
      .catch(() => caches.match(req.mode === 'navigate' ? 'index.html' : req, { ignoreSearch: true })));
    return;
  }
  // Resto (iconos, visor de PDF…): la copia guardada y, si no está, la red
  e.respondWith(caches.match(req).then(m => m || fetch(req).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); }
    return r;
  })));
});
