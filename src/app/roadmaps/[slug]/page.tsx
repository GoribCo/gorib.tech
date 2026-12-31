import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getAllRoadmaps } from '@/lib/content'
import { pickLang } from '@/lib/pickLang'
import { orPlaceholder } from '@/lib/staticParams'
import RoadmapParts, { RoadmapProgress } from '@/components/RoadmapParts'
import JsonLd from '@/components/JsonLd'
import Local from '@/components/Local'
import Markdown from '@/components/Markdown'
import PageHeader, { READING } from '@/components/PageHeader'
import { absUrl } from '@/lib/url'
import { breadcrumbs } from '@/lib/breadcrumbs'
import { pageMetadata } from '@/lib/metadata'

export const dynamicParams = false

type Params = { slug: string }

export function generateStaticParams(): Params[] {
  return orPlaceholder(getAllRoadmaps().map(s => ({ slug: s.slug })), { slug: '_' })
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params
  const s = getAllRoadmaps().find(x => x.slug === slug)
  if (!s) return {}
  const { title, description } = s.text[pickLang(s.text, 'en')]
  return pageMetadata({ title: `${title}: Roadmap`, description, path: `/roadmaps/${slug}/` })
}

export default async function RoadmapPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params
  const s = getAllRoadmaps().find(x => x.slug === slug)
  if (!s) notFound()
  const main = s.text[pickLang(s.text, 'en')]
  const each = (fn: (t: typeof main, lang: string) => React.ReactNode) => Object.fromEntries(Object.entries(s.text).map(([l, t]) => [l, fn(t, l)]))
  return (
    <div>
      <JsonLd data={{ '@context': 'https://schema.org', ...breadcrumbs([['Roadmaps', '/roadmaps/'], [main.title, `/roadmaps/${slug}/`]]) }} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'ItemList', name: main.title, description: main.description,
        numberOfItems: s.items.length,
        url: absUrl(`/roadmaps/${slug}/`),
        itemListElement: s.stages.flatMap(x => x.parts).flatMap(p => p.item
          ? [{ '@type': 'ListItem', position: p.n, name: p.item.post.title, url: absUrl(p.item.post.url) }] : []),
      }} />
      <PageHeader title={<Local v={each(t => t.title)} />} intro={<Local v={each(t => t.description)} />} />
      <RoadmapProgress s={s} />
      <Local as="div" v={each((t, lang) => t.body ? <div className={`prose ${READING} mb-10`}><Markdown lang={lang}>{t.body}</Markdown></div> : null)} />
      <RoadmapParts s={s} />
    </div>
  )
}
