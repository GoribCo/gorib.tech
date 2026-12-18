'use client'

import { useEffect, useState } from 'react'
import PostCard from './PostCard'
import FeedPost from './FeedPost'
import Ad from './Ad'
import { TopicIcon } from './TopicCover'
import { useI18n } from './I18n'
import type { Language, Level, PostItem, Topic } from '@/lib/types'

const LEVELS: Level[] = ['beginner', 'intermediate', 'advanced']
const AD_EVERY = 6 // posts between ad spaces in the list
const PAGE = 10 // posts the home feed shows at first, and adds with "Show more"

export const chip = (on: boolean) =>
  `inline-flex min-h-10 shrink-0 items-center gap-2 rounded-md border px-3 py-1.5 transition-colors ${
    on ? 'border-fill bg-fill text-white' : 'border-line hover:border-link'}`

/**
 * Every post with topic, level and language filters. They combine and are kept in the address (?topic=&level=&lang=),
 * so a filtered list can be shared or reloaded. Posts show the filtered language, else the visitor's site language.
 * `feed`: one column, a few posts at a time (home page). Otherwise a grid with all of them (/posts/).
 */
export default function PostFeed({ items, topics, languages, feed = false }: { items: PostItem[]; topics: Topic[]; languages: Language[]; feed?: boolean }) {
  const [topic, setTopic] = useState('')
  const [lang, setLang] = useState('')
  const [level, setLevel] = useState('')
  const [limit, setLimit] = useState(feed ? PAGE : Infinity)
  const { locale, t, num } = useI18n()

  // Filters ⇄ address bar
  const [synced, setSynced] = useState(false) // state, so the address is written only after the filters read from it are in place
  useEffect(() => {
    const q = new URLSearchParams(location.search)
    const pick = (v: string | null, ok: (v: string) => boolean) => (v && ok(v) ? v : '')
    setTopic(pick(q.get('topic'), v => topics.some(g => g.slug === v)))
    setLang(pick(q.get('lang'), v => languages.some(l => l.code === v)))
    setLevel(pick(q.get('level'), v => items.some(i => i.post.level === v)))
    setSynced(true)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- read once on arrival
  useEffect(() => {
    if (!synced) return
    const q = new URLSearchParams()
    if (topic) q.set('topic', topic)
    if (level) q.set('level', level)
    if (lang) q.set('lang', lang)
    const url = location.pathname + (q.size ? `?${q}` : '')
    if (url !== location.pathname + location.search) history.replaceState(history.state, '', url)
  }, [synced, topic, lang, level])

  const match = (g: string, l: string, lv = level) =>
    items.filter(i => (!g || i.post.topic === g) && (!l || i.versions.some(v => v.lang === l)) && (!lv || i.post.level === lv))
  const shown = match(topic, lang)
  const levels = LEVELS.filter(lv => items.some(i => i.post.level === lv))

  // A new filter starts at the top of its own list
  const choose = (set: (v: string) => void) => (v: string) => { set(v); if (feed) setLimit(PAGE) }

  const select = (label: string, value: string, set: (v: string) => void, options: { id: string; label: string; n: number; lang?: string }[]) => (
    <select aria-label={label} value={value} onChange={e => choose(set)(e.target.value)} className="min-h-10 min-w-0 rounded-md border border-line bg-page px-2 hover:border-link">
      {options.map(o => <option key={o.id} value={o.id} lang={o.lang}>{o.id ? o.label : `${label}: ${o.label}`} ({num(o.n)})</option>)}
    </select>
  )

  return (
    <section>
      <div className={feed ? 'border-b border-line pb-5' : 'mb-8'}>
        {/* Topics: one line to swipe on phones, wrapped on wider screens */}
        <div role="group" aria-label={t('feed.contentTypes')} className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          {[{ slug: '', label: t('feed.all'), icon: null as React.ReactNode }, ...topics.map(g => ({ slug: g.slug, label: g.names?.[locale] ?? g.label, icon: <TopicIcon {...g} /> }))].map(g => (
            <button key={g.slug} type="button" aria-pressed={topic === g.slug} onClick={() => choose(setTopic)(g.slug)} className={chip(topic === g.slug)}>
              {g.icon}{g.label}<span className={topic === g.slug ? '' : 'text-dim'}>{num(match(g.slug, lang).length)}</span>
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {levels.length > 1 && select(t('feed.levels'), level, setLevel, [
            { id: '', label: t('feed.all'), n: match(topic, lang, '').length },
            ...levels.map(lv => ({ id: lv, label: t(`level.${lv}`), n: match(topic, lang, lv).length })),
          ])}
          {languages.length > 1 && select(t('nav.languages'), lang, setLang, [
            { id: '', label: t('feed.all'), n: match(topic, '').length },
            ...languages.map(l => ({ id: l.code, label: l.nativeName, lang: l.code, n: match(topic, l.code).length })),
          ])}
        </div>
      </div>

      <div className={feed ? '' : 'grid gap-x-7 gap-y-10 sm:grid-cols-2 xl:grid-cols-3'}>
        {shown.slice(0, limit).flatMap((i, n, list) => [
          feed ? <FeedPost key={i.post.url} item={i} lang={lang || undefined} /> : <PostCard key={i.post.url} item={i} lang={lang || undefined} />,
          (n + 1) % AD_EVERY === 0 && n < list.length - 1 && <Ad key={`ad-${n}`} className={feed ? 'border-b border-line py-6' : 'col-span-full'} />,
        ])}
      </div>
      {shown.length > limit && (
        <button type="button" onClick={() => setLimit(limit + PAGE)} className={`${chip(false)} mt-6 w-full justify-center font-bold`}>
          {t('feed.more')}
        </button>
      )}
      {!shown.length && (
        <div className={feed ? 'mt-6' : ''}>
          <p className="text-dim">{t('feed.empty')}</p>
          <button type="button" onClick={() => { setTopic(''); setLang(''); setLevel('') }} className="mt-4 rounded-md bg-fill px-5 py-2.5 font-bold text-white">
            {t('feed.clear')}
          </button>
        </div>
      )}
    </section>
  )
}
