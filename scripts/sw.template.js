/* Offline-Start. Dateiliste und Cache-Name werden beim Build eingesetzt. */
const CACHE = __CACHE__
const FILES = __FILES__

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('bjj-keller-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

const timeout = (ms) => new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))

self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return
  if (request.mode === 'navigate') {
    // Startseite: erst Netz, damit neue Versionen sofort ankommen, sonst Cache
    e.respondWith(
      Promise.race([fetch(request), timeout(2500)])
        .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r })
        .catch(() => caches.match('./', { ignoreSearch: true, ignoreVary: true }).then((r) => r ?? Response.error())),
    )
    return
  }
  e.respondWith(caches.match(request, { ignoreSearch: true, ignoreVary: true }).then((r) => r ?? fetch(request)))
})
