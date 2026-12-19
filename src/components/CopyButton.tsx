'use client'

import { useState } from 'react'
import { useI18n } from './I18n'

/** Copies the code of the <figure> it sits in. */
export default function CopyButton() {
  const [copied, setCopied] = useState(false)
  const { t } = useI18n()
  const copy = async (e: React.MouseEvent<HTMLButtonElement>) => {
    const code = e.currentTarget.closest('figure')?.querySelector('pre')?.textContent ?? ''
    try { await navigator.clipboard.writeText(code) } catch { return }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button onClick={copy} className="ms-auto min-h-10 shrink-0 px-4 text-link underline-offset-4 hover:underline">
      <span aria-live="polite"><span key={String(copied)} className={copied ? 'rise inline-block' : ''}>{t(copied ? 'code.copied' : 'code.copy')}</span></span>
    </button>
  )
}
