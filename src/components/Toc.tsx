'use client'

import { useEffect, useState } from 'react'
import { T } from './I18n'
import type { Heading } from './Markdown'

/** Table of contents: beside the text on wide screens, a closed box above it on smaller ones. */
export default function Toc({ headings }: { headings: Heading[] }) {
  const [current, setCurrent] = useState('')

  useEffect(() => {
    const onScroll = () => {
      const passed = headings.filter(h => (document.getElementById(h.id)?.getBoundingClientRect().top ?? Infinity) < 140)
      setCurrent(passed.at(-1)?.id ?? '')
    }
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    return () => removeEventListener('scroll', onScroll)
  }, [headings])

  const list = (
    <ul>
      {headings.map(h => (
        <li key={h.id} className={h.level === 3 ? 'ps-4' : ''}>
          <a href={`#${h.id}`} aria-current={current === h.id ? 'location' : undefined}
            className="block py-1.5 leading-snug text-dim underline-offset-4 transition-colors hover:text-link hover:underline aria-[current]:font-bold aria-[current]:text-ink">
            {h.text}
          </a>
        </li>
      ))}
    </ul>
  )
  return (
    <>
      <details className="no-print accordion group mb-8 max-w-2xl border-y border-line xl:hidden">
        <summary className="flex cursor-pointer list-none items-center gap-3 py-3 font-bold [&::-webkit-details-marker]:hidden">
          <span className="flex-1"><T k="post.contents" /></span>
          <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="shrink-0 text-dim transition-transform group-open:rotate-180"><path d="m6 9 6 6 6-6" /></svg>
        </summary>
        <nav className="pb-3">{list}</nav>
      </details>
      <nav aria-labelledby="toc-title" className="no-print sticky top-20 hidden max-h-[calc(100dvh-6rem)] overflow-y-auto pb-4 xl:order-last xl:block">
        <p id="toc-title" className="mb-2 font-bold"><T k="post.contents" /></p>
        {list}
      </nav>
    </>
  )
}
