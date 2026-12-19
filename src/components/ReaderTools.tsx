'use client'

import { useEffect, useState } from 'react'
import { useI18n } from './I18n'
import SaveButton from './SaveButton'

const BAR = 56 // height of the top bar
const TURN = 24 // how far to scroll before the bar goes or comes back, so a resting thumb does not move it

/** Reading progress bar, share and save, for post pages. On phones it also hides the top bar while the reader scrolls down (.top-bar in globals.css). */
export default function ReaderTools({ id, title, text }: { id: string; title: string; text: string }) {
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

  useEffect(() => {
    const root = document.documentElement
    let hidden = false
    let from = scrollY // the highest point while the bar shows, the lowest while it is hidden
    const onScroll = () => {
      // Without the bounce past either end of the page (iPhone)
      const y = Math.max(0, Math.min(scrollY, root.scrollHeight - innerHeight))
      from = hidden ? Math.max(from, y) : Math.min(from, y)
      const hide = y > BAR && (hidden ? y > from - TURN : y > from + TURN)
      if (hide === hidden) return
      hidden = hide
      from = y
      root.toggleAttribute('data-bar-hidden', hide)
    }
    addEventListener('scroll', onScroll, { passive: true })
    return () => { removeEventListener('scroll', onScroll); root.removeAttribute('data-bar-hidden') }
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
      <div aria-hidden className="bar-line fixed inset-x-0 top-[calc(3.5rem+env(safe-area-inset-top))] z-50">
        <div className="stitch text-thread" style={{ width: `${progress * 100}%` }} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button className={btn} onClick={share}><span key={String(copied)} className={copied ? 'rise inline-block' : ''}>{t(copied ? 'reader.copied' : 'reader.share')}</span></button>
        <SaveButton id={id} />
      </div>
    </>
  )
}
