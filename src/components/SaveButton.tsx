'use client'

import { useSaved } from '@/lib/readState'
import { useI18n } from './I18n'

/** "Save for later". The list is on /saved/ and stays on this device. */
export default function SaveButton({ id, small = false }: { id: string; small?: boolean }) {
  const { saved, toggle } = useSaved()
  const { t } = useI18n()
  const on = saved.has(id)
  const look = small ? 'text-link underline-offset-4 hover:underline' : `min-h-10 rounded-md border px-4 hover:border-link ${on ? 'border-link' : 'border-line'}`
  return (
    <button type="button" aria-pressed={on} onClick={() => toggle(id)} className={`no-print inline-flex items-center gap-1.5 ${on ? 'font-bold' : ''} ${look}`}>
      <svg aria-hidden className={on ? 'pop-mark' : ''} width="18" height="18" viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M6 3h12v18l-6-4.5L6 21z" /></svg>
      {t(on ? 'saved.isSaved' : 'saved.save')}
    </button>
  )
}
