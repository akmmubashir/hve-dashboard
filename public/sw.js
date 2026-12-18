/* AFFA service worker: the app opens with no signal after the first visit. */
const VERSION = 'affa-v1'

async function precachePage(c, page) {
  const r = await fetch(page, { cache: 'reload' })
  const html = await r.clone().text()
  await c.put(page, r)
  const files = [...new Set(html.match(/\/assets\/[^"'\s)]+/g) || [])]
  await Promise.all(files.map(u => c.add(u).catch(() => {})))
}
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(async c => {
    await Promise.all(['/manifest.webmanifest', '/field.webmanifest', '/icons/icon-192.png'].map(u => c.add(u).catch(() => {})))
    await Promise.all(['/', '/field/'].map(p => precachePage(c, p).catch(() => {})))
  }).then(() => self.skipWaiting()))
})
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting() })

self.addEventListener('fetch', e => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  // Pages: the network first (so a new release shows), the saved copy when there is no signal.
  if (req.mode === 'navigate') {
    const shell = url.pathname.startsWith('/field') ? '/field/' : '/'
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put(shell, c)); return r }).catch(() => caches.match(shell).then(r => r || caches.match('/'))))
    return
  }
  // Built files carry a hash in the name, so a saved copy is always right. Fonts and icons: show saved, refresh quietly.
  const same = url.origin === location.origin
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)
  if (!same && !isFont) return
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(req)
    const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') cache.put(req, r.clone()); return r }).catch(() => hit)
    return url.pathname.startsWith('/assets/') && hit ? hit : hit || net
  }))
})
