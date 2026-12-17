'use client'

import Link from 'next/link'
import type { PostItem } from '@/lib/types'
import TopicCover from './TopicCover'
import { asset } from '@/lib/url'
import { T, useI18n } from './I18n'

/**
 * A post in a list. Shows the version in `lang` if given (pages and filters for one language),
 * otherwise in the visitor's site language. `featured`: wide layout.
 */
export default function PostCard({ item, lang, featured = false }: { item: PostItem; lang?: string; featured?: boolean }) {
  const { locale, languageName } = useI18n()
  const p = item.versions.find(v => v.lang === (lang ?? locale)) ?? item.post
  const others = item.versions.filter(v => v.lang !== p.lang)
  return (
    <article lang={p.lang} className={`group relative ${featured ? 'grid items-center gap-x-8 md:grid-cols-2' : ''}`}>
      <div className="aspect-video overflow-hidden rounded-md">
        {p.cover
          ? <img src={asset(p.cover)} alt="" loading="lazy" className="h-full w-full object-cover" />
          : <TopicCover shape={p.shape} color={p.color} />}
      </div>
      <div>
        <h3 className={`mt-3.5 font-bold leading-snug underline-offset-4 group-hover:underline ${featured ? 'text-2xl sm:text-3xl' : 'text-xl'}`}>
          {/* Stretched link: the whole card opens the post */}
          <Link href={p.url} className="after:absolute after:inset-0 after:content-['']">{p.title}</Link>
        </h3>
        {featured && <p className="mt-2 line-clamp-3 text-dim">{p.description}</p>}
        <p className="mt-1.5 flex flex-wrap gap-x-4 text-dim">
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
