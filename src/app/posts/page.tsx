import type { Metadata } from 'next'
import { getAllItems, getAllTopics, getLanguages, getSponsors } from '@/lib/content'
import PostList from '@/components/PostList'
import { factsOf, GRID_PAGE } from '@/lib/facts'
import { ListHeader, markdownPage } from '@/components/MarkdownPage'

export const dynamic = 'force-static'
export const metadata: Metadata = markdownPage('posts').generateMetadata()

export default function PostsPage() {
  const items = getAllItems()
  return (
    <div>
      <ListHeader slug="posts" />
      <PostList items={items.slice(0, GRID_PAGE + 1)} facts={items.map(factsOf)} topics={getAllTopics()} languages={getLanguages()} sponsors={getSponsors()} />
    </div>
  )
}
