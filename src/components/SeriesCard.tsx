'use client'

import Link from 'next/link'
import type { Series } from '@/lib/types'
import { pickLang } from '@/lib/pickLang'
import Stitch from './Stitch'
import { T, useI18n } from './I18n'

export default function SeriesCard({ s }: { s: Series }) {
  const lang = pickLang(s.text, useI18n().locale)
  const { title, description } = s.text[lang]
  return (
    <Link href={`/series/${s.slug}/`} lang={lang} className="group block py-2">
      <h3 className="text-xl font-bold leading-snug underline-offset-4 group-hover:underline">{title}</h3>
      {description && <p className="mt-1 line-clamp-2 text-dim">{description}</p>}
      <p className="mt-1 flex flex-wrap gap-x-4 text-dim">
        {s.level && <span><T k={`level.${s.level}`} /></span>}
        <span><T k="count.parts" n={s.stages.flatMap(x => x.parts).length} /></span>
      </p>
      <Stitch className="mt-3" />
    </Link>
  )
}
