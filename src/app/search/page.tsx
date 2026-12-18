import type { Metadata } from 'next'
import { getAllPosts, getAuthors, getPage, groupTranslations, headingsOf } from '@/lib/content'
import SearchClient from './SearchClient'
import { markdownPage, sections } from '@/components/MarkdownPage'

export const dynamic = 'force-static'

export const metadata: Metadata = markdownPage('search').generateMetadata()

export default function SearchPage() {
  const posts = getAllPosts()
  // Besides title, description, tags and topic, only the headings are searched, so the index stays small
  const text = Object.fromEntries(posts.map(p => [p.url, headingsOf(p.content).join(' \n ')]))
  const authors = getAuthors().map(a => ({ slug: a.slug, name: a.name, photo: a.photo, taglines: Object.fromEntries(Object.entries(a.text).map(([l, t]) => [l, t.tagline])) }))
  const glossary = Object.fromEntries(Object.entries(getPage('glossary') ?? {}).map(([l, p]) => [l, sections(p.body).items.map(i => ({ term: i.q, text: i.a.replace(/[`*]/g, '') }))]))
  return <SearchClient glossary={glossary} items={groupTranslations(posts)} text={text} authors={authors} />
}
