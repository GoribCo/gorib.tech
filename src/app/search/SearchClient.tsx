'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import MoreButton from '@/components/MoreButton'
import PostCard from '@/components/PostCard'
import AuthorAvatar from '@/components/AuthorAvatar'
import { idOf } from '@/components/Glossary'
import Local from '@/components/Local'
import PageHeader from '@/components/PageHeader'
import { useI18n } from '@/components/I18n'
import { pickLang } from '@/lib/pickLang'
import { asset } from '@/lib/url'
import type { CardPost, SearchData } from '@/lib/types'

const EMPTY: SearchData = { items: [], text: {}, authors: [], glossary: {} }

/** Lower case, without accents (Latin letters only, so Bangla and Hindi vowel signs stay): "Programación" → "programacion". */
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')

/** Searches every language version. The field works at once; what it searches is loaded after the page. */
export default function SearchClient() {
  const [data, setData] = useState<SearchData>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!failed) fetch(asset('/search.json')).then(r => (r.ok ? r.json() : Promise.reject())).then(setData).catch(() => setFailed(true))
  }, [failed])
  const { items, text, authors, glossary } = data ?? EMPTY
  const [query, setQuery] = useState('')
  const { locale, t } = useI18n()
  // ?q= support (used by the WebSite SearchAction structured data and shareable links)
  useEffect(() => setQuery(new URLSearchParams(location.search).get('q') ?? ''), [])
  const q = fold(query.trim())
  const hit = (p: CardPost) => [p.title, p.author, p.description, p.topic, p.topicLabel, ...p.tags, text[p.url] ?? ''].some(f => fold(f).includes(q))
  // Show the version that matched, the visitor's language first
  const results = q ? items.flatMap(item => {
    const hits = item.versions.filter(hit)
    return hits.length ? [{ item, lang: (hits.find(p => p.lang === locale) ?? hits[0]).lang }] : []
  }) : []
  const authorHits = q ? authors.filter(a => [a.name, ...Object.values(a.taglines)].some(f => fold(f).includes(q))) : []

  // Glossary words by name, two at most, so that the posts stay in view
  const glossaryLang = pickLang(glossary, locale)
  const terms = q ? (glossary[glossaryLang] ?? []).filter(g => fold(g.term).startsWith(q) || q === `${fold(g.term)}s`).slice(0, 2) : []
  const count = results.length + authorHits.length + terms.length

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
      {q && !data && <MoreButton waiting failed={failed} onMore={() => {}} onRetry={() => setFailed(false)} />}
      {q && data && <p role="status" className="mb-5 text-dim">{count ? t('search.results', { n: count }) : t('search.none')}</p>}
      {terms.length > 0 && (
        <dl className="mb-8 max-w-2xl divide-y divide-line border-y border-line">
          {terms.map(g => (
            <div key={g.term} className="py-3">
              <dt className="flex flex-wrap items-baseline gap-x-3">
                <Link href={`/glossary/#${idOf(g.term)}`} lang="en" className="text-lg font-bold text-link underline-offset-4 hover:underline">{g.term}</Link>
                <span className="text-dim">{t('menu.glossary')}</span>
              </dt>
              <dd lang={glossaryLang}>{g.text}</dd>
            </div>
          ))}
        </dl>
      )}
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
