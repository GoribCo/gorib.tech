'use client'

import { useEffect, useState } from 'react'
import { CACHE, storePage } from '@/lib/offline'
import { asset } from '@/lib/url'
import { T } from './I18n'

type State = 'none' | 'idle' | 'busy' | 'done' | 'failed'

/** Stores all published parts of a roadmap, so they open without a connection. `pages`: their addresses, and the roadmap page itself. */
export default function DownloadRoadmap({ pages }: { pages: string[] }) {
  const [state, setState] = useState<State>('none') // hidden until we know that the browser can store pages
  const [n, setN] = useState(0)
  const list = pages.join(' ')
  useEffect(() => {
    let current = true
    if (!('caches' in window) || !('serviceWorker' in navigator)) return
    caches.open(CACHE).then(c => Promise.all(list.split(' ').map(p => c.match(asset(p)))))
      .then(found => current && setState(found.every(Boolean) ? 'done' : 'idle')).catch(() => {})
    return () => { current = false }
  }, [list])

  const download = async () => {
    setState('busy')
    setN(0)
    try {
      for (const p of pages) {
        await storePage(asset(p))
        setN(k => k + 1)
      }
      setState('done')
    } catch { setState('failed') }
  }

  if (state === 'none') return null
  return (
    <p role="status" className="mt-4">
      {state === 'done' ? <span className="text-dim"><T k="offline.done" /></span>
        : state === 'busy' ? <span className="text-dim"><T k="offline.busy" n={n} total={pages.length} /></span>
          : <>
            {state === 'failed' && <span className="me-3"><T k="offline.failed" /></span>}
            <button type="button" onClick={download} className="min-h-10 rounded-md border border-line px-4 hover:border-link"><T k="offline.download" /></button>
          </>}
    </p>
  )
}
