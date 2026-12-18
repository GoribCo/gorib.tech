import type { Metadata } from 'next'
import { getAllPosts, groupTranslations } from '@/lib/content'
import SavedPosts from '@/components/SavedPosts'
import { ListHeader, markdownPage } from '@/components/MarkdownPage'

export const dynamic = 'force-static'
// Different for every reader, so there is nothing for search engines
export const metadata: Metadata = { ...markdownPage('saved').generateMetadata(), robots: { index: false } }

export default function SavedPage() {
  return (
    <div>
      <ListHeader slug="saved" />
      <SavedPosts items={groupTranslations(getAllPosts())} />
    </div>
  )
}
