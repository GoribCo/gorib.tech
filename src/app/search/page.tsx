import type { Metadata } from 'next'
import { getAllPosts, getAuthors, groupTranslations, headingsOf } from '@/lib/content'
import SearchClient from './SearchClient'
import { markdownPage } from '@/components/MarkdownPage'

export const dynamic = 'force-static'

export const metadata: Metadata = markdownPage('search').generateMetadata()

export default function SearchPage() {
  const posts = getAllPosts()
  // Besides title, description, tags and topic, only the headings are searched, so the index stays small
  const text = Object.fromEntries(posts.map(p => [p.url, headingsOf(p.content).join(' \n ')]))
  const authors = getAuthors().map(a => ({ slug: a.slug, name: a.name, photo: a.photo, taglines: Object.fromEntries(Object.entries(a.text).map(([l, t]) => [l, t.tagline])) }))
  return <SearchClient items={groupTranslations(posts)} text={text} authors={authors} />
}
