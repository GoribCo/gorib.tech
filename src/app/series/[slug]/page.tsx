import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { getAllSeries } from '@/lib/content'
import { pickLang } from '@/lib/pickLang'
import { orPlaceholder } from '@/lib/staticParams'
import PostCard from '@/components/PostCard'
import JsonLd from '@/components/JsonLd'
import Local from '@/components/Local'
import PageHeader, { READING } from '@/components/PageHeader'
import { absUrl } from '@/lib/url'

export const dynamicParams = false

type Params = { slug: string }

export function generateStaticParams(): Params[] {
  return orPlaceholder(getAllSeries().map(s => ({ slug: s.slug })), { slug: '_' })
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params
  const s = getAllSeries().find(x => x.slug === slug)
  if (!s) return {}
  const { title, description } = s.text[pickLang(s.text, 'en')]
  return { title, description, alternates: { canonical: `/series/${slug}/` } }
}

export default async function SeriesPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params
  const s = getAllSeries().find(x => x.slug === slug)
  if (!s) notFound()
  const main = s.text[pickLang(s.text, 'en')]
  const each = (fn: (t: typeof main) => React.ReactNode) => Object.fromEntries(Object.entries(s.text).map(([l, t]) => [l, fn(t)]))
  return (
    <div>
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'ItemList', name: main.title, description: main.description,
        url: absUrl(`/series/${slug}/`),
        itemListElement: s.items.map((i, n) => ({ '@type': 'ListItem', position: n + 1, name: i.post.title, url: absUrl(i.post.url) })),
      }} />
      <PageHeader title={<Local v={each(t => t.title)} />} intro={<Local v={each(t => t.description)} />} />
      <Local as="div" v={each(t => <div className={`prose ${READING} mb-8`}><ReactMarkdown remarkPlugins={[remarkGfm]}>{t.body}</ReactMarkdown></div>)} />
      <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
        {s.items.map(i => <PostCard key={i.post.url} item={i} />)}
      </div>
    </div>
  )
}
