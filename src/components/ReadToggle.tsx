'use client'

import { useRead } from '@/lib/readState'
import { useI18n } from './I18n'

/** "Mark as read" for a part of a roadmap. Saved on this device only. */
export default function ReadToggle({ id, small = false, describedBy }: { id: string; small?: boolean; describedBy?: string }) {
  const { read, toggle } = useRead()
  const { t } = useI18n()
  const on = read.has(id)
  const look = small
    ? `min-h-10 underline-offset-4 hover:underline ${on ? 'font-bold text-thread' : 'text-link'}`
    : `min-h-10 rounded-md border px-4 ${on ? 'border-thread font-bold text-thread' : 'border-line hover:border-link'}`
  return (
    <button aria-pressed={on} aria-describedby={describedBy} onClick={() => toggle(id)} className={`inline-flex items-center gap-2 ${look}`}>
      {on && <svg aria-hidden className="draw" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path pathLength={1} d="m5 12.5 4.5 4.5L19 7.5" /></svg>}
      {t(on ? 'roadmap.isRead' : 'roadmap.markRead')}
    </button>
  )
}
