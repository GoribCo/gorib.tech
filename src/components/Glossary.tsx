'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { idOf } from '@/lib/idOf'
import type { GlossaryTerm } from '@/lib/types'
import { asset } from '@/lib/url'
import { READING } from './PageHeader'
import { useI18n } from './I18n'

/** Every term, with a field to find one. The page has the English terms; those of another language are loaded. */
export default function Glossary({ english, languages }: { english: GlossaryTerm[]; languages: string[] }) {
  const { locale, t } = useI18n()
  const [{ lang, terms }, setShown] = useState({ lang: 'en', terms: english })
  const [query, setQuery] = useState('')
  const [target, setTarget] = useState('')

  useEffect(() => {
    let current = true
    if (locale === 'en' || !languages.includes(locale)) setShown({ lang: 'en', terms: english })
    else fetch(asset(`/glossary/${locale}.json`)).then(r => (r.ok ? r.json() : Promise.reject()))
      .then(loaded => current && setShown({ lang: locale, terms: loaded })).catch(() => {}) // offline: stays in English
    return () => { current = false }
  }, [locale, languages, english])

  // The page opens in English and then switches to the reader's language, which moves the term in a link like /glossary/#cache
  useEffect(() => {
    let current = true
    const go = () => {
      const id = current ? location.hash.slice(1) : ''
      if (!id) return
      setTarget(id)
      document.getElementById(id)?.scrollIntoView({ behavior: 'instant' })
    }
    go()
    // The letters of another script load now and change the height of the lines above
    requestAnimationFrame(() => document.fonts.ready.then(go))
    addEventListener('hashchange', go)
    return () => { current = false; removeEventListener('hashchange', go) }
  }, [lang])

  const q = query.trim().toLowerCase()
  const found = terms.filter(i => !q || `${i.term} ${i.text}`.toLowerCase().includes(q))
    // Terms whose name begins with the words come first
    .sort((a, b) => (q ? Number(b.term.toLowerCase().startsWith(q)) - Number(a.term.toLowerCase().startsWith(q)) : 0))
  return <>
    <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={t('glossary.find')} aria-label={t('glossary.find')}
      className={`${READING} no-print mb-6 w-full rounded-md border border-dim bg-page px-4 py-2.5 placeholder:text-dim`} />
    <p role="status" className="text-dim">{!found.length && t('glossary.none')}</p>
    {found.length > 0 && (
      <dl lang={lang} className={`${READING} divide-y divide-line border-y border-line`}>
        {found.map(({ term, text, post }) => {
          const id = idOf(term)
          return (
            <div key={id} id={id} className={`scroll-mt-20 py-4 transition-colors duration-500 ${target === id ? '-mx-4 rounded-md bg-soft px-4' : ''}`}>
              <dt className="text-lg font-bold"><a href={`#${id}`} lang="en" className="underline-offset-4 hover:underline">{term}</a></dt>
              <dd className="prose mt-1">{text.split('`').map((part, n) => (n % 2 ? <code key={n}>{part}</code> : part))}</dd>
              {post && (
                <dd className="mt-1 text-dim">
                  {t('glossary.read')}{' '}
                  <Link href={post.url} lang={post.lang} prefetch={false} className="text-link underline underline-offset-4">{post.title}</Link>
                </dd>
              )}
            </div>
          )
        })}
      </dl>
    )}
  </>
}
