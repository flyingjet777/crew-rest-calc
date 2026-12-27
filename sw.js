// CREW REST: 앱 파일을 기기에 저장해 인터넷 없이 열리게 한다.
// 인터넷이 있으면 새 버전을 먼저 받고(최대 2.5초), 없거나 느리면 저장된 앱을 바로 연다.
const PREFIX = 'crew-rest-', CACHE = PREFIX + 'v1';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
async function page() {
  const c = await caches.open(CACHE), saved = await c.match('./');
  if (saved && !self.navigator.onLine) return saved; // 인터넷이 꺼져 있으면 연결을 시도하지 않음
  const fresh = fetch('./', { cache: 'no-cache', signal: AbortSignal.timeout?.(10000) }).then(async (r) => {
    if (!r.ok || r.redirected || !(await r.clone().text()).includes('<title>CREW REST</title>')) throw new Error('bad page'); // 기내 Wi-Fi 로그인 화면 등은 저장하지 않음
    await c.put('./', r.clone());
    return r;
  });
  if (!saved) return fresh;
  fresh.catch(() => {});
  return Promise.race([fresh, new Promise((ok) => setTimeout(ok, 2500, saved))]).catch(() => saved);
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (e.request.mode === 'navigate') return e.respondWith(page());
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
