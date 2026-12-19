'use client'

import { useEffect, useState } from 'react'
import { pickLang } from '@/lib/pickLang'
import { READING } from './PageHeader'
import { useI18n } from './I18n'

type Term = { term: string; text: React.ReactNode }

/** "IP address" → "ip-address". Terms are the same (English) words in every language, so links work in all of them. */
export const idOf = (term: string) => term.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export default function Glossary({ terms }: { terms: Record<string, Term[]> }) {
  const lang = pickLang(terms, useI18n().locale)
  const [target, setTarget] = useState('')
  // The page opens in English and then switches to the reader's language, which moves the term in a link like /glossary/#cache
  useEffect(() => {
    const go = () => {
      const id = location.hash.slice(1)
      setTarget(id)
      if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' })
    }
    go()
    addEventListener('hashchange', go)
    return () => removeEventListener('hashchange', go)
  }, [lang])
  return (
    <dl lang={lang} className={`${READING} divide-y divide-line border-y border-line`}>
      {terms[lang]?.map(({ term, text }) => {
        const id = idOf(term)
        return (
          <div key={id} id={id} className={`scroll-mt-20 py-4 transition-colors duration-500 ${target === id ? '-mx-4 rounded-md bg-soft px-4' : ''}`}>
            <dt className="text-lg font-bold"><a href={`#${id}`} lang="en" className="underline-offset-4 hover:underline">{term}</a></dt>
            <dd className="prose mt-1 [&>p:last-child]:mb-0">{text}</dd>
          </div>
        )
      })}
    </dl>
  )
}
