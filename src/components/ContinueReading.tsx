'use client'

import Link from 'next/link'
import type { Series } from '@/lib/types'
import { pickLang } from '@/lib/pickLang'
import { useRead } from '@/lib/readState'
import { T, useI18n } from './I18n'

/** Home page: the next unread part of the series in which the reader last marked a part as read. Nothing for anyone else. */
export default function ContinueReading({ series }: { series: Series[] }) {
  const { locale } = useI18n()
  const { read } = useRead()
  for (const key of [...read].reverse()) for (const s of series) {
    const parts = s.stages.flatMap(x => x.parts)
    const at = parts.findIndex(p => p.key === key)
    if (at < 0) continue
    const open = (p: (typeof parts)[number]) => p.item && !read.has(p.key)
    const next = parts.slice(at + 1).find(open) ?? parts.find(open)
    if (!next) continue
    const post = next.item!.versions.find(v => v.lang === locale) ?? next.item!.post
    const lang = pickLang(s.text, locale)
    return (
      <Link href={post.url} className="rise press group mb-6 block rounded-md bg-soft px-5 py-4">
        <span className="block font-bold text-thread"><T k="home.continue" /></span>
        <span lang={post.lang} className="mt-1 block text-lg font-bold leading-snug underline-offset-4 group-hover:underline">{post.title}</span>
        <span className="mt-1 flex flex-wrap gap-x-3 text-dim"><span lang={lang}>{s.text[lang].title}</span><span><T k="series.part" n={next.n} total={s.total} /></span></span>
      </Link>
    )
  }
  return null
}
