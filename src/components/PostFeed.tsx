'use client'

import { useEffect, useRef, useState } from 'react'
import PostCard from './PostCard'
import Ad from './Ad'
import { TopicIcon } from './TopicCover'
import { useI18n } from './I18n'
import type { Language, Level, PostItem, Topic } from '@/lib/types'

const LEVELS: Level[] = ['beginner', 'intermediate', 'advanced']
const AD_EVERY = 6 // posts between ad spaces in the list

export const chip = (on: boolean) =>
  `inline-flex min-h-10 shrink-0 items-center gap-2 rounded-md border px-3 py-1.5 transition-colors ${
    on ? 'border-fill bg-fill text-white' : 'border-line hover:border-link'}`

/**
 * The /posts/ list with topic, level and language filters. They combine and are kept in the address (?topic=&level=&lang=),
 * so a filtered list can be shared or reloaded. Cards show the filtered language, else the visitor's site language.
 */
export default function PostFeed({ items, topics, languages }: { items: PostItem[]; topics: Topic[]; languages: Language[] }) {
  const [topic, setTopic] = useState('')
  const [lang, setLang] = useState('')
  const [level, setLevel] = useState('')
  const { locale, t, num } = useI18n()

  // Filters ⇄ address bar
  const synced = useRef(false)
  useEffect(() => {
    const q = new URLSearchParams(location.search)
    const pick = (v: string | null, ok: (v: string) => boolean) => (v && ok(v) ? v : '')
    setTopic(pick(q.get('topic'), v => topics.some(g => g.slug === v)))
    setLang(pick(q.get('lang'), v => languages.some(l => l.code === v)))
    setLevel(pick(q.get('level'), v => (LEVELS as string[]).includes(v)))
    synced.current = true
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- read once on arrival
  useEffect(() => {
    if (!synced.current) return
    const q = new URLSearchParams()
    if (topic) q.set('topic', topic)
    if (level) q.set('level', level)
    if (lang) q.set('lang', lang)
    const url = location.pathname + (q.size ? `?${q}` : '')
    if (url !== location.pathname + location.search) history.replaceState(history.state, '', url)
  }, [topic, lang, level])

  const match = (g: string, l: string, lv = level) =>
    items.filter(i => (!g || i.post.topic === g) && (!l || i.versions.some(v => v.lang === l)) && (!lv || i.post.level === lv))
  const shown = match(topic, lang)
  const levels = LEVELS.filter(lv => items.some(i => i.post.level === lv))

  const filter = (label: string, value: string, set: (v: string) => void, options: { id: string; label: React.ReactNode; n: number; lang?: string }[]) => (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(o => (
        <button key={o.id} type="button" lang={o.lang} aria-pressed={value === o.id} onClick={() => set(o.id)} className={chip(value === o.id)}>
          {o.label}<span className={value === o.id ? '' : 'text-dim'}>{num(o.n)}</span>
        </button>
      ))}
    </div>
  )

  return (
    <section>
      <div className="mb-8 space-y-3">
        {filter(t('feed.contentTypes'), topic, setTopic, [
          { id: '', label: t('feed.all'), n: match('', lang).length },
          ...topics.map(g => ({ id: g.slug, label: <><TopicIcon {...g} />{g.names?.[locale] ?? g.label}</>, n: match(g.slug, lang).length })),
        ])}
        {levels.length > 1 && filter(t('feed.levels'), level, setLevel, [
          { id: '', label: t('feed.all'), n: match(topic, lang, '').length },
          ...levels.map(lv => ({ id: lv, label: t(`level.${lv}`), n: match(topic, lang, lv).length })),
        ])}
        {languages.length > 1 && filter(t('nav.languages'), lang, setLang, [
          { id: '', label: t('feed.all'), n: match(topic, '').length },
          ...languages.map(l => ({ id: l.code, label: l.nativeName, lang: l.code, n: match(topic, l.code).length })),
        ])}
      </div>

      <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
        {shown.flatMap((i, n) => [
          <PostCard key={i.post.url} item={i} lang={lang || undefined} />,
          (n + 1) % AD_EVERY === 0 && n < shown.length - 1 && <Ad key={`ad-${n}`} className="col-span-full" />,
        ])}
      </div>
      {!shown.length && (
        <div>
          <p className="text-dim">{t('feed.empty')}</p>
          <button type="button" onClick={() => { setTopic(''); setLang(''); setLevel('') }} className="mt-4 rounded-md bg-fill px-5 py-2.5 font-bold text-white">
            {t('feed.clear')}
          </button>
        </div>
      )}
    </section>
  )
}
