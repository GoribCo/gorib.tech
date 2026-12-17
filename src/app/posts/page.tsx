import type { Metadata } from 'next'
import { getAllTopics, getAllPosts, getLanguages, groupTranslations } from '@/lib/content'
import HomeFeed from '@/components/HomeFeed'
import { T } from '@/components/I18n'
import { markdownPage } from '@/components/MarkdownPage'
import PageHeader from '@/components/PageHeader'

export const dynamic = 'force-static'
export const metadata: Metadata = markdownPage('posts').generateMetadata()

export default function PostsPage() {
  // Drop the body text: the feed is a client component and only needs card fields
  const posts = getAllPosts().map(w => ({ ...w, content: '' }))
  const items = groupTranslations(posts)
  // Every language version on its own (for the Language filter), each still listing all its languages
  const langsOf = Object.fromEntries(items.map(i => [`${i.post.topic}/${i.post.slug}`, i.langs]))
  const all = posts.map(w => ({ post: w, langs: langsOf[`${w.topic}/${w.slug}`] ?? [w.lang] }))
  return (
    <div>
      <PageHeader title={<T k="menu.posts" />} />
      <HomeFeed items={items} topics={getAllTopics()} languages={getLanguages()} filters={{ all }} />
    </div>
  )
}
