'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { riseIn } from '@/lib/motion'

/**
 * Thin bar at the very top while the next page loads (the App Router has no navigation events):
 * starts on a click on an internal link to another page, finishes when the pathname changes.
 * It only becomes visible after ~150 ms, so instant (prefetched) navigations don't flash it.
 * The new page then rises into place. Not the first one: its text should be there at once. Nor one opened at a #heading.
 */
export default function NavProgress() {
  const pathname = usePathname()
  const [state, setState] = useState<'idle' | 'loading' | 'done'>('idle')
  const started = useRef(0)
  const shown = useRef(pathname)
  useLayoutEffect(() => {
    if (shown.current === pathname) return
    shown.current = pathname
    if (!location.hash) riseIn(document.getElementById('main'))
  }, [pathname])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element).closest?.('a')
      if (!a || !a.href || (a.target && a.target !== '_self') || a.hasAttribute('download')) return
      const url = new URL(a.href)
      if (url.origin !== location.origin || url.pathname === location.pathname) return // other site, or same page / #hash
      started.current = performance.now()
      setState('loading')
    }
    // Capture phase: next/link calls preventDefault() on its clicks, so a normal listener can't tell them apart
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])

  // New page arrived: run the bar to the end and fade it, or just drop it if it never became visible
  useEffect(() => {
    setState(s => (s !== 'loading' ? s : performance.now() - started.current < 150 ? 'idle' : 'done'))
  }, [pathname])
  useEffect(() => {
    if (state !== 'done') return
    const t = setTimeout(() => setState('idle'), 400)
    return () => clearTimeout(t)
  }, [state])

  if (state === 'idle') return null
  return (
    <div aria-hidden className="no-print pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px]">
      <div className={`nav-progress h-full bg-thread ${state}`} />
    </div>
  )
}
