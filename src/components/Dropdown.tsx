'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useI18n } from './I18n'
import type { Language } from '@/lib/types'

/** `href`: a link to a page. `onSelect`: a choice on this page. `note`: a second line. */
type Item = { label: string; lang?: string; icon?: React.ReactNode; note?: string; count?: string; current: boolean } &
  ({ href: string; onSelect?: never } | { href?: never; onSelect: () => void })

/** A language's name in the site language, for the `note` below its own name. Left out when both are the same word. */
export function useOtherName() {
  const { languageName } = useI18n()
  return (l: Language) => (languageName(l.code).toLowerCase() === l.nativeName.toLowerCase() ? undefined : languageName(l.code))
}

/**
 * A button with the current choice that opens all of them. Links are always in the HTML, for search engines.
 * `nav`: page links in the bar above the content. Otherwise a filter on this page.
 * `short`: the text of the button on phones.
 * `columns`: a panel with columns (on phones always 2). Without it, a plain list.
 * On small screens the panel is as wide as the nearest `relative` parent; on wider ones it opens under its button.
 */
export default function Dropdown({ label, value, short = value, lang, items, nav = false, columns, active = false }: {
  label: string; value: string; short?: string; lang?: string; items: Item[]; nav?: boolean; columns?: 2 | 3; active?: boolean
}) {
  const { locale } = useI18n()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const pathname = usePathname()
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const outside = (e: Event) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    document.addEventListener('mousedown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const Box = nav ? 'nav' : 'div'
  const look = nav
    ? `px-3 hover:bg-soft ${open ? 'bg-soft' : ''}`
    : `w-full justify-between border bg-page px-2 hover:border-link ${active || open ? 'border-link' : 'border-line'}`
  const place = nav
    ? `inset-x-4 sm:inset-x-auto sm:start-0 ${columns ? 'sm:w-[30rem]' : 'sm:w-64'}`
    : `inset-x-0 xl:inset-x-auto xl:start-0 ${columns === 3 ? 'xl:w-[34rem]' : 'xl:w-80'}`
  return (
    <Box ref={ref} aria-label={nav ? label : undefined} className={`min-w-0 ${nav ? 'sm:relative' : 'flex-1 sm:flex-none xl:relative'}`}>
      <button ref={button} type="button" aria-expanded={open} aria-label={value.startsWith(label) ? value : `${label}: ${value}`} onClick={() => setOpen(o => !o)}
        className={`flex min-h-10 max-w-full items-center gap-1.5 rounded-md ${look}`}>
        <span lang={lang} className={`truncate ${nav || active ? 'font-bold' : ''}`}><span className="sm:hidden">{short}</span><span className="max-sm:hidden">{value}</span></span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}><path d="m6 9 6 6 6-6" /></svg>
      </button>
      <ul hidden={!open} className={`pop absolute z-30 mt-1 max-h-[min(60dvh,100dvh-13rem)] overflow-y-auto rounded-md border border-line bg-page p-1.5 shadow-lg ${place} ${open && columns ? `grid grid-cols-2 gap-1.5 ${columns === 3 ? 'sm:grid-cols-3' : ''}` : ''}`}>
        {items.map(i => {
          const className = `flex w-full items-center gap-2 rounded px-2 text-start sm:gap-2.5 sm:px-3 hover:bg-soft ${columns ? 'h-full min-h-11 border py-1.5 leading-snug' : 'min-h-10'} ${i.current ? 'border-link bg-soft font-bold' : 'border-transparent'}`
          const content = (
            <>
              {i.icon}
              <span>
                {i.label}{i.count && <span className="font-normal text-dim">{'\u00a0'}{i.count}</span>}
                {i.note && <span lang={locale} className="block font-sans font-normal text-dim">{i.note}</span>}
              </span>
            </>
          )
          return (
            <li key={i.href ?? i.label}>
              {i.href !== undefined
                ? <Link href={i.href} lang={i.lang} aria-current={i.current ? 'true' : undefined} onClick={() => setOpen(false)} className={className}>{content}</Link>
                : <button type="button" lang={i.lang} aria-pressed={i.current} onClick={() => { i.onSelect(); setOpen(false); button.current?.focus() }} className={className}>{content}</button>}
            </li>
          )
        })}
      </ul>
    </Box>
  )
}
