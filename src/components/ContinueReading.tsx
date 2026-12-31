'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import type { RoadmapOutline } from '@/lib/types'
import { pickLang } from '@/lib/pickLang'
import { useRead } from '@/lib/readState'
import { asset } from '@/lib/url'
import { T, useI18n } from './I18n'

/** Home page: the next unread part of the roadmap in which the reader last marked a part as read. Nothing for anyone else. */
export default function ContinueReading() {
  const { locale } = useI18n()
  const { read } = useRead()
  const [roadmaps, setRoadmaps] = useState<RoadmapOutline[]>([])
  const reader = read.size > 0
  useEffect(() => {
    if (reader) fetch(asset('/continue.json')).then(r => (r.ok ? r.json() : [])).then(setRoadmaps).catch(() => {}) // offline: no reminder
  }, [reader])
  for (const key of [...read].reverse()) for (const s of roadmaps) {
    const at = s.parts.findIndex(p => p.key === key)
    if (at < 0) continue
    const open = (p: RoadmapOutline['parts'][number]) => p.posts && !read.has(p.key)
    const next = s.parts.slice(at + 1).find(open) ?? s.parts.find(open)
    if (!next) continue
    const postLang = pickLang(next.posts!, locale)
    const lang = pickLang(s.titles, locale)
    return (
      <Link href={next.posts![postLang].url} className="rise press group mb-6 block rounded-md bg-soft px-5 py-4">
        <span className="block font-bold text-thread"><T k="home.continue" /></span>
        <span lang={postLang} className="mt-1 block text-lg font-bold leading-snug underline-offset-4 group-hover:underline">{next.posts![postLang].title}</span>
        <span className="mt-1 flex flex-wrap gap-x-3 text-dim"><span lang={lang}>{s.titles[lang]}</span><span><T k="roadmap.part" n={next.n} total={s.parts.length} /></span></span>
      </Link>
    )
  }
  return null
}
