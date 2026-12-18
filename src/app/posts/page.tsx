import type { Metadata } from 'next'
import { getAllPosts, getAllTopics, getLanguages, getSponsors, groupTranslations } from '@/lib/content'
import PostList from '@/components/PostList'
import { ListHeader, markdownPage } from '@/components/MarkdownPage'

export const dynamic = 'force-static'
export const metadata: Metadata = markdownPage('posts').generateMetadata()

export default function PostsPage() {
  return (
    <div>
      <ListHeader slug="posts" />
      <PostList items={groupTranslations(getAllPosts())} topics={getAllTopics()} languages={getLanguages()} sponsors={getSponsors()} />
    </div>
  )
}
