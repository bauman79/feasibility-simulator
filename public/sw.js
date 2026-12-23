// 서비스워커: 설치해서 쓰는 앱이 인터넷 없이도 열리게 한다.
// 화면(HTML)은 네트워크 우선이라 새로 배포한 버전이 바로 보인다. 이름에 해시가 붙은 파일은 받아 둔 것을 쓴다.
const CACHE = 'feasibility-v7';
const SHELL = ['/', '/manifest.json', '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png'];

// 지금 배포된 파일 목록(vite.config.js가 만든다)을 읽어 없는 것을 받고, 지난 배포의 파일은 지운다.
async function sync() {
  const res = await fetch('/asset-list.json', { cache: 'no-store' });
  if (!res.ok) return;
  const want = await res.json();
  const cache = await caches.open(CACHE), have = (await cache.keys()).map(r => new URL(r.url).pathname);
  await Promise.all(want.filter(p => !have.includes(p)).map(p => cache.add(p)));
  await Promise.all(have.filter(p => p.startsWith('/assets/') && !want.includes(p)).map(p => cache.delete(p)));
}

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(sync));
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const { request } = event, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(request);
        if (res.ok && (res.headers.get('content-type') || '').includes('text/html')) {
          const copy = res.clone();
          event.waitUntil(caches.open(CACHE).then(c => c.put('/', copy)).then(sync).catch(() => {}));
        }
        return res;
      } catch { return (await caches.match('/')) || Response.error(); }
    })());
    return;
  }
  if (url.pathname.startsWith('/assets/') || SHELL.includes(url.pathname)) event.respondWith(caches.match(request).then(hit => hit || fetch(request)));
});
