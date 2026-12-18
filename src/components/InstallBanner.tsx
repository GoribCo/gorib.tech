'use client'

import { useEffect, useState } from 'react'
import { useI18n } from './I18n'
import { asset } from '@/lib/url'

export default function InstallBanner({ name }: { name: string }) {
  const { t } = useI18n()
  const [show, setShow] = useState(false)
  const [isIos, setIsIos] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)
  const [deferredPrompt, setDeferredPrompt] = useState<Event | null>(null)

  useEffect(() => {
    // Already installed as PWA
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsStandalone(true)
      return
    }

    // iOS detection (Safari shows "Add to Home Screen" manually)
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
    setIsIos(ios)

    // Android/desktop: listen for Chrome's beforeinstallprompt
    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e)
      if (!sessionStorage.getItem('install_dismissed')) setShow(true)
    }
    window.addEventListener('beforeinstallprompt', handler)

    // Show iOS banner if not dismissed
    if (ios && !sessionStorage.getItem('install_dismissed')) {
      setShow(true)
    }

    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  function handleInstall() {
    if (deferredPrompt) {
      // Android/Chrome: trigger native install prompt
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ;(deferredPrompt as any).prompt()
      setDeferredPrompt(null)
    }
    setShow(false)
  }

  function handleDismiss() {
    sessionStorage.setItem('install_dismissed', '1')
    setShow(false)
  }

  if (!show || isStandalone) return null

  return (
    <div className="install-banner no-print fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-4 left-4 right-4 max-w-sm mx-auto z-40">
      <div className="bg-page rounded-lg shadow-xl border border-line p-4 flex items-start gap-3">
        {/* Icon */}
        <img src={asset('/icon-192.png')} alt="" className="h-10 w-10 shrink-0 rounded-lg" />

        {/* Text */}
        <div className="flex-1 min-w-0">
          <p className="font-bold text-sm text-ink ">{t('install.title', { name })}</p>
          {isIos && !deferredPrompt ? (
            <p className="text-xs text-dim mt-0.5">
              {t('install.ios')}
            </p>
          ) : (
            <p className="text-xs text-dim mt-0.5">
              {t('install.text')}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-1.5 shrink-0">
          {!isIos && deferredPrompt && (
            <button
              onClick={handleInstall}
              className="px-3 py-1.5 bg-fill hover:bg-fill text-white rounded-lg text-xs font-bold transition-colors"
            >
              {t('install.action')}
            </button>
          )}
          <button
            onClick={handleDismiss}
            aria-label={t('nav.close')}
            className="px-3 py-1.5 text-dim hover:text-dim rounded-lg text-xs transition-colors"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  )
}
