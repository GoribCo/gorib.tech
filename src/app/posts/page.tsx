import type { Metadata } from 'next'
import { getAllGenres, getAllWritings, getLanguages, groupTranslations } from '@/lib/content'
import HomeFeed from '@/components/HomeFeed'
import { T } from '@/components/I18n'
import { markdownPage } from '@/components/MarkdownPage'
import PageHeader from '@/components/PageHeader'

export const dynamic = 'force-static'
export const metadata: Metadata = markdownPage('posts').generateMetadata()

export default function PostsPage() {
  // Drop the body text: the feed is a client component and only needs card fields
  const writings = getAllWritings().map(w => ({ ...w, content: '' }))
  const items = groupTranslations(writings)
  // Every language version on its own (for the Language filter), each still listing all its languages
  const langsOf = Object.fromEntries(items.map(i => [`${i.writing.genre}/${i.writing.slug}`, i.langs]))
  const all = writings.map(w => ({ writing: w, langs: langsOf[`${w.genre}/${w.slug}`] ?? [w.lang] }))
  return (
    <div>
      <PageHeader title={<T k="menu.posts" />} />
      <HomeFeed items={items} genres={getAllGenres()} languages={getLanguages()} filters={{ all }} />
    </div>
  )
}
