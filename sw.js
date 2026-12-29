/* MAIA: service worker.
   Guarda o app pra abrir rápido e offline. Supabase (dados e login) sempre na rede.
   Subir a versão do CACHE a cada mudança de página ou de conta. */

const CACHE = 'maia-v2';
const SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
const LOCAL = [
  './', 'index.html', 'base.css', 'config.js', 'banco.js', 'logica.js', 'ui.js',
  'app.js', 'store.js', 'carteira.js', 'office.js', 'corpo.js', 'relogio.js',
  'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-mask.png', 'apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(LOCAL.map(u => new Request(u, { cache: 'reload' })));
    try { await c.add(SDK); } catch (_) {}
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    // só os caches deste app: os outros três moram no mesmo endereço
    await Promise.all(keys.filter(k => k.startsWith('maia-v') && k !== CACHE).map(k => caches.delete(k)));
    self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.hostname.endsWith('supabase.co')) return;

  // SDK do CDN: cache-first
  if (url.hostname.endsWith('jsdelivr.net')) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return res;
    })));
    return;
  }

  // app e fontes: rede primeiro, cache só sem internet
  // do próprio site, sempre confere com o servidor (sem isso o navegador segura a versão velha por até 10 min)
  const req = url.origin === self.location.origin ? new Request(e.request.url, { cache: 'no-cache' }) : e.request;
  e.respondWith(
    fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request).then(hit => hit || caches.match('index.html')))
  );
});
