import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTags, isThinTag } from '@/lib/content'
import { pageMetadata } from '@/lib/metadata'
import { orPlaceholder } from '@/lib/staticParams'
import PostGrid from '@/components/PostGrid'
import { GRID_PAGE } from '@/lib/facts'
import PageHeader from '@/components/PageHeader'

export const dynamicParams = false

type Params = { tag: string }

export function generateStaticParams(): Params[] {
  return orPlaceholder(getTags().map(t => ({ tag: t.slug })), { tag: '_' })
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { tag } = await params
  const t = getTags().find(x => x.slug === tag)
  return pageMetadata({ title: `#${tag}`, description: `Posts about ${tag.replace(/-/g, ' ')}`, path: `/tags/${tag}/`, index: !!t && !isThinTag(t) })
}

export default async function TagPage({ params }: { params: Promise<Params> }) {
  const { tag } = await params
  const t = getTags().find(x => x.slug === tag)
  if (!t) notFound()
  return (
    <div>
      <PageHeader title={`#${tag}`} />
      <PostGrid items={t.items.slice(0, GRID_PAGE)} total={t.items.length} tag={tag} />
    </div>
  )
}
