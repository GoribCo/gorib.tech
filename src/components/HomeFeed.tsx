'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import PostCard from './PostCard'
import { useI18n } from './I18n'
import type { Topic, Language, Post } from '@/lib/types'

type Item = { post: Post; langs: string[] }

/**
 * Topic menu (All / Databases / Networking …) + filtered feed. Featured = newest of the selection.
 * With `filters` (the /posts/ page) there is also a Language filter; both combine
 * and are kept in the address (?topic=&lang=) so a filtered list can be shared or reloaded.
 * `filters.all` = every language version (one item per file): a language filter shows that language's version.
 */
export default function HomeFeed({ items, topics, languages, filters }: {
  items: Item[]; topics: Topic[]; languages: Language[]
  filters?: { all: Item[] }
}) {
  const [topic, setTopic] = useState('')
  const [lang, setLang] = useState('')
  const { locale, t } = useI18n()
  const byCode = Object.fromEntries(languages.map(l => [l.code, l]))

  // Filters ⇄ address bar (only on the page that has filters)
  const synced = useRef(false)
  useEffect(() => {
    if (!filters) return
    const q = new URLSearchParams(location.search)
    const pick = (v: string | null, ok: (v: string) => boolean) => (v && ok(v) ? v : '')
    setTopic(pick(q.get('topic'), v => topics.some(g => g.slug === v)))
    setLang(pick(q.get('lang'), v => languages.some(l => l.code === v)))
    synced.current = true
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- read once on arrival
  useEffect(() => {
    if (!filters || !synced.current) return
    const q = new URLSearchParams()
    if (topic) q.set('topic', topic)
    if (lang) q.set('lang', lang)
    const url = location.pathname + (q.size ? `?${q}` : '')
    if (url !== location.pathname + location.search) history.replaceState(history.state, '', url)
  }, [filters, topic, lang])

  // A language filter switches to that language's versions; otherwise one card per post
  const pool = (code = lang) => (code && filters ? filters.all.filter(i => i.post.lang === code) : items)
  const fits = (i: Item, g = topic) => !g || i.post.topic === g
  const shown = pool().filter(i => fits(i))
  const [first, ...rest] = shown
  const active = !!(topic || lang)

  // Each count answers "how many would I see if I picked this", given the other filters
  const tabs = [{ slug: '', label: t('feed.all'), icon: '✨', count: pool().filter(i => fits(i, '')).length },
    ...topics.map(g => ({ ...g, label: g.names?.[locale] ?? g.label, count: pool().filter(i => fits(i, g.slug)).length }))]

  // Sliding pill behind the active tab. Until measured (server HTML, first paint) the active tab paints its own background.
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null)
  useLayoutEffect(() => {
    const measure = () => {
      const el = tabRefs.current[topic]
      if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth })
    }
    measure()
    addEventListener('resize', measure)
    return () => removeEventListener('resize', measure)
  }, [topic, locale, lang]) // counts change the tab widths

  // On the filter page, a card's flags set the language filter (and bring the list top into view)
  const top = useRef<HTMLElement>(null)
  const refilter = (set: () => void) => { set(); top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
  const card = (i: Item, featured = false) => (
    <PostCard key={i.post.url} post={i.post} featured={featured}
      languages={i.langs.map(c => byCode[c]).filter(Boolean)}
      onLanguage={filters ? code => refilter(() => setLang(code)) : undefined} />
  )
  // `none`: picking it would show nothing (given the other filters), so it is dimmed
  const chip = (on: boolean, none = false) =>
    `flex items-center gap-1.5 rounded-full px-3 py-1 transition-[color,background-color,box-shadow,scale] duration-200 active:scale-95 ${
      on
        ? 'bg-indigo-600 text-white ring-1 ring-indigo-600 shadow-md shadow-indigo-600/25'
        : `ring-1 ring-gray-200 dark:ring-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 ${none ? 'opacity-40' : ''}`
    }`
  const count = (n: number, on: boolean) => <span className={`text-xs ${on ? 'opacity-75' : 'text-gray-400'}`}>{n}</span>

  return (
    <section ref={top} aria-labelledby="feed-title" className="scroll-mt-20">
      {filters && (
        <div className="mb-6 space-y-3 text-sm">
          <div role="group" aria-label={t('nav.languages')} className="flex flex-wrap items-center gap-2">
            <span className="text-gray-500 dark:text-gray-400">{t('nav.languages')}:</span>
            <button aria-pressed={!lang} onClick={() => setLang('')} className={chip(!lang)}>{t('feed.all')}</button>
            {languages.map(l => {
              const n = pool(l.code).filter(i => fits(i)).length
              return (
                <button key={l.code} lang={l.code} aria-pressed={lang === l.code} onClick={() => setLang(lang === l.code ? '' : l.code)} className={chip(lang === l.code, n === 0)}>
                  <span aria-hidden>{l.flag}</span>{l.nativeName}{count(n, lang === l.code)}
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-30 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 mb-6 bg-gray-50/90 dark:bg-slate-900/90 backdrop-blur-md">
        <h2 id="feed-title" className="sr-only">{t('feed.title')}</h2>
        <div role="tablist" aria-label={t('feed.contentTypes')} className="relative flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {pill && (
            <span aria-hidden style={{ left: pill.left, width: pill.width }}
              className="absolute inset-y-0 rounded-full bg-gray-900 dark:bg-white shadow-md transition-[left,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]" />
          )}
          {tabs.map(t => (
            <button
              key={t.slug}
              ref={el => { tabRefs.current[t.slug] = el }}
              role="tab"
              aria-selected={topic === t.slug}
              onClick={() => setTopic(t.slug)}
              className={`relative shrink-0 flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                topic === t.slug
                  ? `text-white dark:text-gray-900 ${pill ? '' : 'bg-gray-900 dark:bg-white shadow-md'}`
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 ring-1 ring-gray-200 dark:ring-gray-700 hover:ring-gray-400'
              }`}
            >
              <span aria-hidden>{t.icon}</span>{t.label}
              <span className={`text-xs ${topic === t.slug ? 'opacity-70' : 'text-gray-400'}`}>{t.count}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Keyed by the filters: any change re-mounts the feed, which fades it in */}
      <div key={`${topic}|${lang}`} className="page-enter">
        {first && <div className="mb-6">{card(first, true)}</div>}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{rest.map(i => card(i))}</div>
        {!first && (
          <div className="rounded-3xl border-2 border-dashed border-gray-200 dark:border-gray-700 px-6 py-12 text-center">
            <p className="text-gray-500 dark:text-gray-400">{t('feed.empty')}</p>
            {active && (
              <button onClick={() => { setTopic(''); setLang('') }}
                className="mt-4 rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 active:scale-95 transition">
                {t('feed.clear')}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
