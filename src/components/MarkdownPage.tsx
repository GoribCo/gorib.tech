import Link from 'next/link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { getPage } from '@/lib/content'
import { pickLang } from '@/lib/pickLang'
import JsonLd from './JsonLd'
import Local from './Local'
import PageHeader, { READING } from './PageHeader'

/** Split Markdown at its `## ` headings: the text before the first one, then one {q, a} per heading. */
function sections(body: string) {
  const [intro, ...rest] = body.split(/^## /m)
  return { intro, items: rest.map(s => { const [q, ...a] = s.split('\n'); return { q: q.trim(), a: a.join('\n').trim() } }) }
}

const md = (text: string) => (
  <ReactMarkdown remarkPlugins={[remarkGfm]}
    // internal links through next/link so they get the basePath
    components={{ a: ({ href = '', children }) => href.startsWith('/') ? <Link href={href}>{children}</Link> : <a href={href}>{children}</a> }}>
    {text}
  </ReactMarkdown>
)

function Accordion({ body }: { body: string }) {
  const { intro, items } = sections(body)
  return <>
    {intro.trim() && <div className={`prose ${READING} mb-6`}>{md(intro)}</div>}
    <div className={`${READING} divide-y divide-line border-y border-line`}>
      {items.map(i => (
        <details key={i.q} className="accordion group">
          <summary className="flex cursor-pointer list-none items-center gap-3 py-4 text-lg font-bold [&::-webkit-details-marker]:hidden">
            <span className="flex-1">{i.q}</span>
            <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="shrink-0 text-dim transition-transform group-open:rotate-180"><path d="m6 9 6 6 6-6" /></svg>
          </summary>
          <div className="prose pb-1">{md(i.a)}</div>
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
      return { title: p?.title, description: p?.description, alternates: { canonical: `/${slug}/` } }
    },
    Page() {
      const versions = getPage(slug)
      if (!versions) notFound()
      const each = (fn: (p: NonNullable<ReturnType<typeof getPage>>[string]) => React.ReactNode) =>
        Object.fromEntries(Object.entries(versions).map(([lang, p]) => [lang, fn(p)]))
      return (
        <div>
          <PageHeader title={<Local v={each(p => p.title)} />} intro={<Local v={each(p => p.description)} />} />
          {accordion && <JsonLd data={{
            '@context': 'https://schema.org', '@type': 'FAQPage',
            mainEntity: sections(versions[pickLang(versions, 'en')].body).items
              .map(i => ({ '@type': 'Question', name: i.q, acceptedAnswer: { '@type': 'Answer', text: i.a } })),
          }} />}
          <Local as="div" v={each(p => accordion ? <Accordion body={p.body} /> : <div className={`prose ${READING}`}>{md(p.body)}</div>)} />
          {Extra && <div className="mt-10"><Extra /></div>}
        </div>
      )
    },
  }
}

/** Title + intro of a list page (/posts/, /series/, /search/) from contents/pages/{slug}/{lang}.md. */
export function ListHeader({ slug }: { slug: string }) {
  const versions = getPage(slug) ?? {}
  const pick = (k: 'title' | 'description') => Object.fromEntries(Object.entries(versions).map(([l, p]) => [l, p[k]]))
  return <PageHeader title={<Local v={pick('title')} />} intro={<Local v={pick('description')} />} />
}
