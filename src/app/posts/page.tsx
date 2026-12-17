import type { Metadata } from 'next'
import { getAllPosts, getAllTopics, getLanguages, groupTranslations } from '@/lib/content'
import PostFeed from '@/components/PostFeed'
import { ListHeader, markdownPage } from '@/components/MarkdownPage'

export const dynamic = 'force-static'
export const metadata: Metadata = markdownPage('posts').generateMetadata()

export default function PostsPage() {
  return (
    <div>
      <ListHeader slug="posts" />
      <PostFeed items={groupTranslations(getAllPosts())} topics={getAllTopics()} languages={getLanguages()} />
    </div>
  )
}
