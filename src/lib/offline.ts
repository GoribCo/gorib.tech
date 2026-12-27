// Pages stored for reading without a connection. The service worker (public/sw.js) stores every page a reader opens in the
// same cache, and answers from it when the network fails.

/** The same name as in public/sw.js. */
export const CACHE = 'gorib-tech-v1'

const ownFile = (url: string) => new URL(url, location.href).origin === location.origin

/** Puts a page and everything it needs into the cache: scripts, styles, pictures and the parts of the diagram library. */
export async function storePage(url: string) {
  const cache = await caches.open(CACHE)
  const get = async (u: string) => {
    const res = await fetch(u)
    if (!res.ok) throw new Error(`${res.status} ${u}`)
    await cache.put(u, res.clone())
    return res
  }
  const html = await (await get(url)).text()
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const files = new Set<string>()
  doc.querySelectorAll('script[src], img[src]').forEach(e => files.add(e.getAttribute('src')!))
  doc.querySelectorAll('link[rel="stylesheet"], link[rel="preload"]').forEach(e => e.getAttribute('href') && files.add(e.getAttribute('href')!))

  // Drawing a diagram once loads the parts of the library for its kind. They are then in the list of loaded files below.
  const diagrams = [...doc.querySelectorAll('.diagram pre code')].map(e => e.textContent ?? '')
  if (diagrams.length) {
    const { default: mermaid } = await import('mermaid')
    mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', suppressErrorRendering: true })
    for (const [i, source] of diagrams.entries()) await mermaid.render(`offline${i}`, source).catch(() => {})
  }
  // Scripts, fonts and interface text that this visit has loaded
  performance.getEntriesByType('resource').forEach(e => /\/_next\/static\/|\/ui\/\w+\.json$/.test(e.name) && files.add(e.name))

  const missing = [...files].filter(ownFile)
  await Promise.all(missing.map(async f => (await cache.match(f)) ?? get(f)))
}
