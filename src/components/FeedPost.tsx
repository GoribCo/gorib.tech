'use client'

import Link from 'next/link'
import type { PostItem } from '@/lib/types'
import { asset } from '@/lib/url'
import { TopicIcon } from './TopicCover'
import { LocaleDate, T, useI18n } from './I18n'

/** A post in the home feed: one entry of the timeline, under the one before it. Lists elsewhere use PostCard. */
export default function FeedPost({ item, lang }: { item: PostItem; lang?: string }) {
  const { locale, languageName } = useI18n()
  const p = item.versions.find(v => v.lang === (lang ?? locale)) ?? item.post
  const others = item.versions.filter(v => v.lang !== p.lang)
  return (
    <article lang={p.lang} className="group relative border-b border-line py-6">
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-dim">
        <span className="flex items-center gap-2 font-bold text-ink"><TopicIcon shape={p.shape} color={p.color} />{p.topicLabel}</span>
        <LocaleDate date={p.date} />
        {p.draft && <strong className="text-thread"><T k="card.draft" /></strong>}
      </p>
      <h3 className="mt-2 text-xl font-bold leading-snug underline-offset-4 group-hover:underline sm:text-2xl">
        {/* Stretched link: the whole entry opens the post. The tags below lie above it. */}
        <Link href={p.url} className="after:absolute after:inset-0 after:content-['']">{p.title}</Link>
      </h3>
      {p.description && <p className="mt-2">{p.description}</p>}
      {p.cover && <img src={asset(p.cover)} alt="" loading="lazy" className="mt-4 aspect-[2/1] w-full rounded-md object-cover" />}
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-dim">
        {p.level && <span><T k={`level.${p.level}`} /></span>}
        <span><T k="card.min" n={p.minutes} /></span>
        {others.length === 1 && <span><T k="card.alsoIn" lang={languageName(others[0].lang)} /></span>}
        {others.length > 1 && <span><T k="card.inLanguages" n={item.versions.length} /></span>}
        {p.tags.map(t => <Link key={t} href={`/tags/${t}/`} className="relative z-10 text-link underline-offset-4 hover:underline">#{t}</Link>)}
      </p>
    </article>
  )
}
