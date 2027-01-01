/* lifeOS: service worker.
   Guarda o app pra abrir rápido e offline. Supabase (dados e login) sempre na rede.
   Subir a versão do CACHE a cada mudança de página ou de conta. */

const CACHE = 'maia-v39';
const SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
const LOCAL = [
  './', 'index.html', 'base.css', 'novo.css', 'ceu.css', 'ceu.js', 'config.js', 'banco.js', 'logica.js', 'ui.js', 'campo.js',
  'app.js', 'store.js', 'carteira.js', 'office.js', 'tarefas.js', 'corpo.js', 'relogio.js', 'saude.js', 'meusdias.js', 'avisos.js',
  'ceu-nuvens.webp', 'ceu-tarde.webp', 'ceu-estrelas.webp', 'ceu-lua.webp', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-mask.png', 'apple-touch-icon.png',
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

/* Avisos do robô: mostra a notificação e põe o número de troféus novos no ícone */
self.addEventListener('push', e => {
  const d = e.data ? e.data.json() : {};
  e.waitUntil((async () => {
    if (typeof d.badge === 'number' && self.navigator.setAppBadge) {
      try { d.badge ? await self.navigator.setAppBadge(d.badge) : await self.navigator.clearAppBadge(); } catch (_) {}
    }
    await self.registration.showNotification(d.title || 'lifeOS', { body: d.body || '', tag: d.tag, icon: 'icon-192.png?v=2', data: { aba: d.aba || 'inicio' } });
  })());
});

/* Tocou no aviso: abre o app na aba dele (se já estiver aberto, só troca a aba) */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const aba = (e.notification.data && e.notification.data.aba) || 'inicio';
  e.waitUntil((async () => {
    const cs = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => c.url.startsWith(self.registration.scope));
    if (cs.length) { await cs[0].focus(); cs[0].postMessage({ aba }); return; }
    await self.clients.openWindow('./?aba=' + aba);
  })());
});
