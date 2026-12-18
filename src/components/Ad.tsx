'use client'

import { useEffect, useRef } from 'react'
import config from '@/config'
import { adSpacesOn } from '@/lib/ads'
import { T } from './I18n'

declare global { interface Window { adsbygoogle?: unknown[] } }

/**
 * One AdSense unit, labelled "Advertisement". Renders nothing until NEXT_PUBLIC_ADSENSE_CLIENT and
 * NEXT_PUBLIC_ADSENSE_SLOT are set, and hides itself when Google has no ad to show (globals.css: .ad).
 */
export default function Ad({ className = '' }: { className?: string }) {
  const ins = useRef<HTMLModElement>(null)
  useEffect(() => {
    // Ask Google to fill this unit once (React may run effects twice in development)
    if (!adSpacesOn || !ins.current || ins.current.dataset.adsbygoogleStatus) return
    try { (window.adsbygoogle = window.adsbygoogle ?? []).push({}) } catch { /* ad blocked: nothing to do */ }
  }, [])
  if (!adSpacesOn) return null
  return (
    <aside className={`ad ${className}`}>
      <p className="mb-2 text-sm text-dim"><T k="ad.label" /></p>
      <ins ref={ins} className="adsbygoogle block" data-ad-client={config.ads.client} data-ad-slot={config.ads.slot}
        data-ad-format="auto" data-full-width-responsive="true" />
    </aside>
  )
}
