import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPage } from '@/lib/content'
import { pageMetadata } from '@/lib/metadata'
import { pickLang } from '@/lib/pickLang'
import JsonLd from './JsonLd'
import Local from './Local'
import Markdown from './Markdown'
import PageHeader, { READING } from './PageHeader'

/** Split Markdown at its `## ` headings: the text before the first one, then one {q, a} per heading. */
export function sections(body: string) {
  const [intro, ...rest] = body.split(/^## /m)
  return { intro, items: rest.map(s => { const [q, ...a] = s.split('\n'); return { q: q.trim(), a: a.join('\n').trim() } }) }
}

function Accordion({ body, lang }: { body: string; lang: string }) {
  const { intro, items } = sections(body)
  return <>
    {intro.trim() && <div className={`prose ${READING} mb-6`}><Markdown lang={lang}>{intro}</Markdown></div>}
    <div className={`${READING} divide-y divide-line border-y border-line`}>
      {items.map(i => (
        <details key={i.q} className="accordion group">
          <summary className="flex cursor-pointer list-none items-center gap-3 py-4 text-lg font-bold [&::-webkit-details-marker]:hidden">
            <span className="flex-1">{i.q}</span>
            <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="shrink-0 text-dim transition-transform group-open:rotate-180"><path d="m6 9 6 6 6-6" /></svg>
          </summary>
          <div className="prose pb-1"><Markdown lang={lang}>{i.a}</Markdown></div>
        </details>
      ))}
    </div>
  </>
}

/**
 * Page + metadata for contents/pages/{slug}/{lang}.md, served at /{slug}/ in the visitor's site language.
 * Metadata is English (one address, one set of metadata). `Extra` renders below the text.
 * `accordion`: each `## Heading` section becomes a collapsible item, also emitted as FAQPage structured data.
 */
export function markdownPage(slug: string, Extra?: (() => React.ReactNode) | null, { accordion = false } = {}) {
  return {
    generateMetadata(): Metadata {
      const versions = getPage(slug)
      const p = versions?.[pickLang(versions, 'en')]
      return pageMetadata({ title: p?.title, description: p?.description, path: `/${slug}/` })
    },
    Page() {
      const versions = getPage(slug)
      if (!versions) notFound()
      const each = (fn: (p: NonNullable<ReturnType<typeof getPage>>[string], lang: string) => React.ReactNode) =>
        Object.fromEntries(Object.entries(versions).map(([lang, p]) => [lang, fn(p, lang)]))
      return (
        <div>
          <PageHeader title={<Local v={each(p => p.title)} />} intro={<Local v={each(p => p.description)} />} />
          {accordion && <JsonLd data={{
            '@context': 'https://schema.org', '@type': 'FAQPage',
            mainEntity: sections(versions[pickLang(versions, 'en')].body).items
              .map(i => ({ '@type': 'Question', name: i.q, acceptedAnswer: { '@type': 'Answer', text: i.a } })),
          }} />}
          <Local as="div" v={each((p, lang) => accordion ? <Accordion body={p.body} lang={lang} /> : <div className={`prose ${READING}`}><Markdown lang={lang}>{p.body}</Markdown></div>)} />
          {Extra && <div className="mt-10"><Extra /></div>}
        </div>
      )
    },
  }
}

/** Title + intro of a list page (/posts/, /roadmaps/, /search/) from contents/pages/{slug}/{lang}.md. */
export function ListHeader({ slug }: { slug: string }) {
  const versions = getPage(slug) ?? {}
  const pick = (k: 'title' | 'description') => Object.fromEntries(Object.entries(versions).map(([l, p]) => [l, p[k]]))
  return <PageHeader title={<Local v={pick('title')} />} intro={<Local v={pick('description')} />} />
}
