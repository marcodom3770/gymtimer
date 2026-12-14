/* ══════════════════════════════════════════════════════════════════
   Marcodom GYM — Service Worker
   - Página (HTML): rede primeiro, cache como reserva (atualiza na hora, funciona offline)
   - Arquivos estáticos do app: cache + atualização em segundo plano
   - Requisições externas (IA, rádios, APIs) e não-GET: NUNCA passam pelo cache
     (a versão antiga tentava cachear POST da IA e streams de rádio, quebrando ambos)
══════════════════════════════════════════════════════════════════ */
const VERSAO = '5.1.0';
const CACHE_NAME = 'marcodom-gym-v' + VERSAO;

const ARQUIVOS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './v4.css',
  './ia.js',
  './demos.js',
  './nutri.js',
  './assistente.js',
  './treino-pro.js',
  './conta.js',
  './config.js'
];

self.addEventListener('install', (evt) => {
  evt.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ARQUIVOS.map((u) => new Request(u, { cache: 'reload' }))))
      .catch((e) => console.warn('[SW] Pré-cache parcial:', e))
  );
  // Na 1ª instalação ativa direto; em atualizações espera o usuário tocar em "ATUALIZAR"
  if (!self.registration.active) self.skipWaiting();
});

self.addEventListener('activate', (evt) => {
  evt.waitUntil(
    caches.keys()
      .then((chaves) => Promise.all(chaves.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (evt) => {
  if (evt.data && evt.data.tipo === 'ATUALIZAR') self.skipWaiting();
});

self.addEventListener('fetch', (evt) => {
  const req = evt.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;           // externos: rede direto
  if (url.pathname === '/health') return;
  if (req.headers.get('range')) return;                       // mídia parcial: rede direto

  // Navegação / HTML → rede primeiro
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    evt.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) { const copia = res.clone(); caches.open(CACHE_NAME).then((c) => c.put('./index.html', copia)); }
          return res;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  // Estáticos → cache primeiro, atualiza em segundo plano
  evt.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(req).then((emCache) => {
        const rede = fetch(req)
          .then((res) => { if (res && res.ok && res.type === 'basic') cache.put(req, res.clone()); return res; })
          .catch(() => emCache);
        return emCache || rede;
      })
    )
  );
});

// Toque na notificação → volta para o app
self.addEventListener('notificationclick', (evt) => {
  evt.notification.close();
  evt.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((lista) => {
      for (const c of lista) { if ('focus' in c) return c.focus(); }
      return self.clients.openWindow ? self.clients.openWindow('./') : null;
    })
  );
});
