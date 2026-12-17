'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import PostCard from '@/components/PostCard'
import AuthorAvatar from '@/components/AuthorAvatar'
import Local from '@/components/Local'
import PageHeader from '@/components/PageHeader'
import { useI18n } from '@/components/I18n'
import type { CardPost, PostItem } from '@/lib/types'

type AuthorHit = { slug: string; name: string; photo: string; taglines: Record<string, string> }

/** Searches every language version; `text` = opening text by post address. */
export default function SearchClient({ items, text, authors }: { items: PostItem[]; text: Record<string, string>; authors: AuthorHit[] }) {
  const [query, setQuery] = useState('')
  const { locale, t } = useI18n()
  // ?q= support (used by the WebSite SearchAction structured data and shareable links)
  useEffect(() => setQuery(new URLSearchParams(location.search).get('q') ?? ''), [])
  const q = query.trim().toLowerCase()
  const hit = (p: CardPost) => [p.title, p.author, p.description, p.topic, p.topicLabel, ...p.tags, text[p.url]].some(f => f.toLowerCase().includes(q))
  // Show the version that matched, the visitor's language first
  const results = q ? items.flatMap(item => {
    const hits = item.versions.filter(hit)
    return hits.length ? [{ item, lang: (hits.find(p => p.lang === locale) ?? hits[0]).lang }] : []
  }) : []
  const authorHits = q ? authors.filter(a => [a.name, ...Object.values(a.taglines)].some(f => f.toLowerCase().includes(q))) : []

  return (
    <div>
      <PageHeader title={t('search.title')} />
      <input
        type="search"
        value={query}
        onChange={e => setQuery(e.target.value)}
        placeholder={t('search.placeholder')}
        aria-label={t('search.title')}
        autoFocus
        className="mb-6 w-full max-w-2xl rounded-md border border-dim bg-page px-4 py-3 text-lg placeholder:text-dim"
      />
      {q && <p role="status" className="mb-5 text-dim">{t('search.results', { n: results.length })}</p>}
      <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
        {results.map(r => <PostCard key={r.item.post.url} item={r.item} lang={r.lang} />)}
      </div>
      {authorHits.length > 0 && (
        <div className="mt-10 flex flex-wrap gap-6">
          {authorHits.map(a => (
            <Link key={a.slug} href={`/authors/${a.slug}/`} className="group flex items-center gap-3">
              <AuthorAvatar author={a} size={44} />
              <span>
                <span className="block font-bold underline-offset-4 group-hover:underline">{a.name}</span>
                <span className="block text-dim"><Local v={a.taglines} /></span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
