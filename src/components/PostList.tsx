'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import PostCard from './PostCard'
import PostRow from './PostRow'
import Dropdown, { useOtherName } from './Dropdown'
import { TopicIcon } from './TopicCover'
import Ad from './Ad'
import { useI18n } from './I18n'
import { riseIn } from '@/lib/motion'
import { adSpacesOn } from '@/lib/ads'
import { placeSponsors, type Sponsor } from '@/lib/sponsors'
import { factsOf } from '@/lib/facts'
import { asset } from '@/lib/url'
import type { Language, Level, PostFacts, PostItem, Topic } from '@/lib/types'

const LEVELS: Level[] = ['beginner', 'intermediate', 'advanced']
const AD_EVERY = 6 // posts between ad spaces in the list
const PAGE = 10 // posts the home feed shows at first, and adds with "Show more"

/**
 * Every post with topic, level and language filters. They combine and are kept in the address (?topic=&level=&lang=),
 * so a filtered list can be shared or reloaded. Posts show the filtered language, else the visitor's site language.
 * `feed`: one column, a few posts at a time (home page). With `facts`, `items` are only the first posts and `facts` tells
 * the filters about all of them; the others are loaded from /posts.json as soon as the list needs one.
 * Otherwise the newest post large, then a grid with all the others (/posts/).
 */
export default function PostList({ items: first, facts, topics, languages, sponsors, feed = false }: {
  items: PostItem[]; facts?: PostFacts[]; topics: Topic[]; languages: Language[]; sponsors: Sponsor[]; feed?: boolean
}) {
  const [topic, setTopic] = useState('')
  const [lang, setLang] = useState('')
  const [level, setLevel] = useState('')
  const [limit, setLimit] = useState(feed ? PAGE : Infinity)
  const { locale, t, num } = useI18n()
  const otherName = useOtherName()

  const [loaded, setLoaded] = useState<PostItem[]>()
  const [failed, setFailed] = useState(false)
  const items = loaded ?? first
  const all = !loaded && facts ? facts : items.map(factsOf)

  // Filters ⇄ address bar
  const [day, setDay] = useState(0) // own ads take turns by day; 0 until the page has loaded, as in the static HTML
  const [synced, setSynced] = useState(false) // state, so the address is written only after the filters read from it are in place
  useEffect(() => {
    const q = new URLSearchParams(location.search)
    const pick = (v: string | null, ok: (v: string) => boolean) => (v && ok(v) ? v : '')
    setTopic(pick(q.get('topic'), v => topics.some(g => g.slug === v)))
    setLang(pick(q.get('lang'), v => languages.some(l => l.code === v)))
    setLevel(pick(q.get('level'), v => all.some(p => p.level === v)))
    setSynced(true)
    setDay(Math.floor(Date.now() / 864e5))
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

  // Places in the list of all posts
  const match = (g: string, l: string, lv = level) =>
    all.flatMap((p, i) => ((!g || p.topic === g) && (!l || p.langs.includes(l)) && (!lv || p.level === lv) ? [i] : []))
  const shown = match(topic, lang)
  const levels = LEVELS.filter(lv => all.some(p => p.level === lv))
  const rows = shown.slice(0, limit).flatMap(i => items[i] ?? [])
  const waiting = rows.length < Math.min(shown.length, limit)
  useEffect(() => {
    if (!waiting || failed) return
    fetch(asset('/posts.json')).then(r => (r.ok ? r.json() : Promise.reject())).then(setLoaded).catch(() => setFailed(true))
  }, [waiting, failed])

  // The menus stay on screen, so a filter can change far down the list: go back to where the list starts
  const top = useRef<HTMLElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const restart = () => {
    riseIn(list.current)
    if (feed) setLimit(PAGE)
    if (top.current!.getBoundingClientRect().top < 0) top.current!.scrollIntoView({ behavior: 'instant' })
  }
  const choose = (set: (v: string) => void) => (v: string) => { set(v); restart() }

  type Option = { id: string; label: string; n: number; lang?: string; note?: string; icon?: React.ReactNode }
  /** A filter menu. The first option is "All". */
  const menu = (label: string, value: string, set: (v: string) => void, options: Option[], columns: 2 | 3) => {
    const current = options.find(o => o.id === value) ?? options[0]
    return (
      <Dropdown columns={columns} label={label} active={!!value} lang={current.lang} short={value ? current.label : label}
        value={`${value ? current.label : `${label}: ${current.label}`} (${num(current.n)})`}
        items={options.map(o => ({ label: o.label, lang: o.lang, note: o.note, icon: o.icon, count: num(o.n), current: o === current, onSelect: () => choose(set)(o.id) }))} />
    )
  }

  // In the grid the large first post is extra, so that an ad never leaves a row half empty
  const lead = feed ? 0 : 1
  // Own ads follow the topics of the six posts above the space
  const spaces = Array.from({ length: Math.floor((shown.length - lead) / AD_EVERY) }, (_, k) =>
    shown.slice(lead + k * AD_EVERY, lead + (k + 1) * AD_EVERY).map(i => all[i].topic))
  const ads = placeSponsors(sponsors, spaces, day, adSpacesOn)

  const name = (g: Topic) => g.names?.[locale] ?? g.label

  const clear = () => { setTopic(''); setLang(''); setLevel(''); restart() }

  return (
    <section ref={top} className="scroll-mt-[calc(3.5rem+env(safe-area-inset-top))]">
      {/* Menus, not a button for each choice: one row under the top bar, however many there are */}
      <div className={`sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 border-b border-line bg-page py-2.5 ${feed ? '' : 'mb-8'}`}>
        <div className="relative flex gap-2">
          {menu(t('feed.contentTypes'), topic, setTopic, [
            { id: '', label: t('feed.all'), n: match('', lang).length },
            ...topics.map(g => ({ id: g.slug, label: name(g), n: match(g.slug, lang).length, icon: <TopicIcon {...g} /> })),
          ], 3)}
          {levels.length > 1 && menu(t('feed.levels'), level, setLevel, [
            { id: '', label: t('feed.all'), n: match(topic, lang, '').length },
            ...levels.map(lv => ({ id: lv, label: t(`level.${lv}`), n: match(topic, lang, lv).length })),
          ], 2)}
          {languages.length > 1 && menu(t('nav.languages'), lang, setLang, [
            { id: '', label: t('feed.all'), n: match(topic, '').length },
            ...languages.map(l => ({ id: l.code, label: l.nativeName, lang: l.code, note: otherName(l), n: match(topic, l.code).length })),
          ], 3)}
          {(topic || level || lang) && shown.length > 0 && (
            <button type="button" onClick={clear} className="min-h-10 shrink-0 px-2 text-link underline underline-offset-4">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden className="sm:hidden"><path d="M6 6l12 12M18 6 6 18" /></svg>
              <span className="max-sm:sr-only">{t('feed.clear')}</span>
            </button>
          )}
        </div>
      </div>

      <div ref={list} className={feed ? '' : 'grid gap-x-7 gap-y-10 sm:grid-cols-2 xl:grid-cols-3'}>
        {rows.flatMap((i, n, list) => [
          feed ? <PostRow key={i.post.url} item={i} lang={lang || undefined} />
            : <PostCard key={i.post.url} item={i} lang={lang || undefined} description featured={n === 0} />,
          (n + 1 - lead) % AD_EVERY === 0 && n >= AD_EVERY - 1 && n < list.length - 1
            && <Ad key={`ad-${n}`} sponsor={ads[(n + 1 - lead) / AD_EVERY - 1]} lang={lang || locale} className={feed ? 'border-b border-line py-6' : 'col-span-full max-w-3xl'} />,
        ])}
      </div>
      {waiting && failed && <p role="status" className="mt-6">{t('feed.failed')}</p>}
      {(waiting || shown.length > limit) && (
        <button type="button" disabled={waiting && !failed} onClick={() => (failed ? setFailed(false) : setLimit(limit + PAGE))} className="mt-6 min-h-10 w-full rounded-md border border-line px-3 py-1.5 font-bold transition-colors hover:border-link">
          {t(!waiting ? 'feed.more' : failed ? 'feed.retry' : 'feed.loading')}
        </button>
      )}
      {feed && shown.length > 0 && (
        <p className="mt-6"><Link href="/posts/" className="text-link underline underline-offset-4 decoration-1 hover:decoration-2">{t('feed.allPosts')}</Link></p>
      )}
      {!shown.length && (
        <div className={feed ? 'mt-6' : ''}>
          <p className="text-dim">{t('feed.empty')}</p>
          <button type="button" onClick={clear} className="mt-4 rounded-md bg-fill px-5 py-2.5 font-bold text-white">
            {t('feed.clear')}
          </button>
        </div>
      )}
    </section>
  )
}
