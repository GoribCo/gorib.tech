const CACHE = 'gorib-tech-v1' // the same name as in src/lib/offline.ts

// Drop caches from older versions.
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
))

// Network-first so newly published posts show up; cache is the offline fallback.
self.addEventListener('fetch', e => {
  // Only this site's own files: ads, fonts and other sites go straight to the network and are never stored
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  e.respondWith(fetch(e.request).then(res => {
    if (res && res.status === 200 && res.type !== 'opaque') {
      const clone = res.clone()
      caches.open(CACHE).then(c => c.put(e.request, clone))
    }
    return res
  }).catch(() => caches.match(e.request)))
})
