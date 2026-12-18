'use client'

import { useEffect } from 'react'
import config from '@/config'

/**
 * Loads Google AdSense once, after hydration: the script adds its own tags to <head>, which would not match
 * the server HTML if it ran earlier. A plain tag, because AdSense rejects the extra attributes of next/script.
 */
export default function AdSenseScript() {
  useEffect(() => {
    if (document.getElementById('adsense')) return
    const s = document.createElement('script')
    s.id = 'adsense'
    s.async = true
    s.crossOrigin = 'anonymous'
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${config.ads.client}`
    document.head.append(s)
  }, [])
  return null
}
