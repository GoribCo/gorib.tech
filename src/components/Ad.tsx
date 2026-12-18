'use client'

import { useEffect, useRef, useState } from 'react'
import config from '@/config'
import { adSpacesOn } from '@/lib/ads'
import type { Sponsor } from '@/lib/sponsors'
import SponsorAd from './SponsorAd'
import { T } from './I18n'

declare global { interface Window { adsbygoogle?: unknown[] } }

/** One ad space: the site's own ad if `placeSponsors()` chose one, otherwise Google's. */
export default function Ad({ sponsor, lang, className = '' }: { sponsor?: Sponsor | null; lang: string; className?: string }) {
  // The pages are built once, so the last day of an ad is checked again in the browser
  const [over, setOver] = useState(false)
  useEffect(() => setOver(!!sponsor?.until && new Date().toLocaleDateString('en-CA') > sponsor.until), [sponsor])
  return sponsor && !over ? <SponsorAd sponsor={sponsor} lang={lang} className={className} /> : <GoogleAd className={className} />
}

/**
 * One AdSense unit, labelled "Advertisement". Renders nothing until NEXT_PUBLIC_ADSENSE_CLIENT and
 * NEXT_PUBLIC_ADSENSE_SLOT are set, and hides itself when Google has no ad to show (globals.css: .ad).
 */
function GoogleAd({ className }: { className: string }) {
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
