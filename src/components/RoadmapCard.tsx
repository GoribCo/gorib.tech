'use client'

import Link from 'next/link'
import type { RoadmapSummary } from '@/lib/types'
import { pickLang } from '@/lib/pickLang'
import Stitch from './Stitch'
import { useRead } from '@/lib/readState'
import { T, useI18n } from './I18n'

export default function RoadmapCard({ s }: { s: RoadmapSummary }) {
  const lang = pickLang(s.text, useI18n().locale)
  const { title, description } = s.text[lang]
  const { read } = useRead()
  const done = s.published.filter(key => read.has(key)).length
  return (
    <Link href={`/roadmaps/${s.slug}/`} lang={lang} className="press group block py-2">
      <h3 className="text-xl font-bold leading-snug underline-offset-4 group-hover:underline">{title}</h3>
      {description && <p className="mt-1 line-clamp-2 text-dim">{description}</p>}
      <p className="mt-1 flex flex-wrap gap-x-4 text-dim">
        {s.level && <span><T k={`level.${s.level}`} /></span>}
        <span><T k="count.parts" n={s.total} /></span>
        {s.published.length < s.total && <span><T k="roadmap.published" n={s.published.length} /></span>}
        {done > 0 && <span className="text-thread"><T k="roadmap.progress" done={done} total={s.total} /></span>}
      </p>
      <Stitch done={done} total={s.total} className="mt-3" />
    </Link>
  )
}
