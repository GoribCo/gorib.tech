'use client'

import Link from 'next/link'
import type { PostItem } from '@/lib/types'
import TopicCover from './TopicCover'
import { asset } from '@/lib/url'
import { T, useI18n } from './I18n'

/**
 * A post in a list. Shows the version in `lang` if given (pages and filters for one language),
 * otherwise in the visitor's site language. `description`: two lines of it under the title.
 * `featured`: large, across the whole grid. `compact`: on phones a row, with a small cover beside the title.
 */
export default function PostCard({ item, lang, description = false, featured = false, compact = false }: { item: PostItem; lang?: string; description?: boolean; featured?: boolean; compact?: boolean }) {
  const { locale, languageName } = useI18n()
  const p = item.versions.find(v => v.lang === (lang ?? locale)) ?? item.post
  const others = item.versions.filter(v => v.lang !== p.lang)
  return (
    <article lang={p.lang} className={`reveal press group relative ${featured ? 'col-span-full grid items-center gap-x-8 md:grid-cols-2' : ''} ${compact ? 'max-sm:grid max-sm:grid-cols-[6.5rem_minmax(0,1fr)] max-sm:items-start max-sm:gap-x-4' : ''}`}>
      <div className={`aspect-video overflow-hidden rounded-md ${compact ? 'max-sm:mt-1' : ''}`}>
        {p.cover
          ? <img src={asset(p.cover)} alt="" loading="lazy" className="h-full w-full object-cover" />
          : <TopicCover shape={p.shape} color={p.color} />}
      </div>
      <div>
        <h3 className={`font-bold leading-snug underline-offset-4 group-hover:underline ${featured ? 'mt-3.5 text-2xl sm:text-3xl md:mt-0' : compact ? 'text-lg sm:mt-3.5 sm:text-xl' : 'mt-3.5 text-xl'}`}>
          {/* Stretched link: the whole card opens the post */}
          <Link href={p.url} className="after:absolute after:inset-0 after:content-['']">{p.title}</Link>
        </h3>
        {(featured || description) && p.description && <p className={featured ? 'mt-2 line-clamp-3' : 'mt-1.5 line-clamp-2'}>{p.description}</p>}
        <p className={`flex flex-wrap gap-x-4 text-dim ${compact ? 'mt-1 sm:mt-1.5' : 'mt-1.5'}`}>
          {p.draft && <strong className="text-thread"><T k="card.draft" /></strong>}
          <span>{p.topicLabel}</span>
          {p.level && <span><T k={`level.${p.level}`} /></span>}
          <span><T k="card.min" n={p.minutes} /></span>
          {others.length === 1 && <span><T k="card.alsoIn" lang={languageName(others[0].lang)} /></span>}
          {others.length > 1 && <span><T k="card.inLanguages" n={item.versions.length} /></span>}
        </p>
      </div>
    </article>
  )
}
