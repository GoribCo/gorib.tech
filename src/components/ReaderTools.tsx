'use client'

import { useEffect, useState } from 'react'
import { useI18n } from './I18n'

/** Reading progress bar + share, for post pages. */
export default function ReaderTools({ title, text }: { title: string; text: string }) {
  const [progress, setProgress] = useState(0)
  const [copied, setCopied] = useState(false)
  const { t } = useI18n()

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight
      setProgress(max > 0 ? Math.min(1, scrollY / max) : 1)
    }
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    return () => removeEventListener('scroll', onScroll)
  }, [])

  const share = async () => {
    const url = location.href
    if (navigator.share) return navigator.share({ title, text, url }).catch(() => {})
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const btn = 'min-h-10 rounded-md border border-line px-4 hover:border-link'
  return (
    <>
      <div aria-hidden className="fixed inset-x-0 top-[calc(3.5rem+env(safe-area-inset-top))] z-50">
        <div className="stitch text-thread" style={{ width: `${progress * 100}%` }} />
      </div>
      <div className="flex items-center gap-2">
        <button className={btn} onClick={share}>{t(copied ? 'reader.copied' : 'reader.share')}</button>
      </div>
    </>
  )
}
