'use client'

import { useEffect, useRef, useState } from 'react'
import { useSelectedLayoutSegments } from 'next/navigation'
import { useI18n } from './I18n'
import { asset } from '@/lib/url'

const DISMISSED = 'install_dismissed'
const POSTS = 2 // posts to open before the message appears
const wasDismissed = () => { try { return !!localStorage.getItem(DISMISSED) } catch { return false } }

/**
 * "Install Gorib.tech", for readers who have opened two posts in this visit, and never on a post itself, where it would
 * cover the text. Closing it is remembered.
 */
export default function InstallBanner({ name }: { name: string }) {
  const { t } = useI18n()
  const [possible, setPossible] = useState(false)
  const [ready, setReady] = useState(false)
  const [isIos, setIsIos] = useState(false)
  const [deferredPrompt, setDeferredPrompt] = useState<Event | null>(null)
  const segments = useSelectedLayoutSegments()
  const post = segments.length === 3 ? segments.join('/') : '' // {lang}/{topic}/{slug}
  const opened = useRef(new Set<string>())

  useEffect(() => {
    if (post) opened.current.add(post)
    setReady(!post && opened.current.size >= POSTS)
  }, [post, segments.length])

  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches) return // already installed

    // On iPhones there is no event and no button: the message explains the Share menu
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
    setIsIos(ios)
    if (ios) setPossible(!wasDismissed())

    // Android/desktop: Chrome's beforeinstallprompt
    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e)
      setPossible(!wasDismissed())
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  function handleInstall() {
    if (deferredPrompt) {
      // Android/Chrome: trigger native install prompt
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ;(deferredPrompt as any).prompt()
      setDeferredPrompt(null)
    }
    setPossible(false)
  }

  function handleDismiss() {
    try { localStorage.setItem(DISMISSED, '1') } catch {}
    setPossible(false)
  }

  if (!possible || !ready) return null

  return (
    <div className="install-banner slide-up no-print fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-4 left-4 right-4 max-w-sm mx-auto z-40">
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
            className="flex min-h-10 items-center justify-center rounded-md text-dim hover:bg-soft"
          >
            <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
      </div>
    </div>
  )
}
