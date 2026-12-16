// Cache para funcionar offline. Aumente a versão a cada atualização do app.
const CACHE = 'glowup2027-v9';
const FILES = ['./', 'index.html', 'css/styles.css', 'icon.svg', 'manifest.webmanifest',
  'js/ui.js', 'js/store.js', 'js/logic.js', 'js/actions.js', 'js/charts.js', 'js/health.js', 'js/career.js', 'js/mandarin.js', 'js/gamification.js', 'js/app.js',
  'js/pages/week.js', 'js/pages/dashboard.js', 'js/pages/vision.js', 'js/pages/goals.js', 'js/pages/habits.js', 'js/pages/agenda.js', 'js/pages/more.js',
  'js/pages/body.js', 'js/pages/food.js', 'js/pages/move.js', 'js/pages/health.js',
  'js/pages/jobs.js', 'js/pages/studies.js', 'js/pages/portfolio.js', 'js/pages/finance.js', 'js/pages/career.js',
  'js/pages/mandarin.js', 'js/pages/achievements.js', 'js/pages/reset.js', 'js/pages/retro.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
// Rede primeiro (pega atualizações), cache como reserva quando offline.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const same = new URL(e.request.url).origin === location.origin;
  // 'no-cache' revalida com o servidor: atualizações do app chegam na hora, sem ficar presas no cache HTTP.
  e.respondWith(fetch(e.request, same ? { cache: 'no-cache' } : {}).then(r => {
    if (r.ok && new URL(e.request.url).origin === location.origin) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request).then(m => m || caches.match('index.html'))));
});
