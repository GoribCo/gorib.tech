import type { Metadata } from 'next'
import { getAllPosts, getAuthors, groupTranslations } from '@/lib/content'
import SearchClient from './SearchClient'
import { markdownPage } from '@/components/MarkdownPage'

export const dynamic = 'force-static'

export const metadata: Metadata = markdownPage('search').generateMetadata()

export default function SearchPage() {
  const posts = getAllPosts()
  // Only the opening text is searched, so the page stays small
  const text = Object.fromEntries(posts.map(p => [p.url, p.content.slice(0, 2000)]))
  const authors = getAuthors().map(a => ({ slug: a.slug, name: a.name, photo: a.photo, taglines: Object.fromEntries(Object.entries(a.text).map(([l, t]) => [l, t.tagline])) }))
  return <SearchClient items={groupTranslations(posts)} text={text} authors={authors} />
}
