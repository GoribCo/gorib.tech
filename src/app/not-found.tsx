import type { Metadata } from 'next'
import { getAllPosts, groupTranslations } from '@/lib/content'
import PageHeader from '@/components/PageHeader'
import PostCard from '@/components/PostCard'
import SearchBox from '@/components/SearchBox'
import { T } from '@/components/I18n'

export const metadata: Metadata = { title: 'Page not found' }

/** GitHub Pages shows this page (404.html) for every address that does not exist. */
export default function NotFound() {
  return (
    <div>
      <PageHeader title={<T k="notFound.title" />} intro={<T k="notFound.text" />} />
      <SearchBox />
      <h2 className="mb-5 mt-12 text-2xl font-bold"><T k="home.latest" /></h2>
      <div className="grid gap-x-7 gap-y-6 sm:grid-cols-2 sm:gap-y-10 xl:grid-cols-3">
        {groupTranslations(getAllPosts()).slice(0, 3).map(i => <PostCard key={i.post.url} item={i} compact />)}
      </div>
    </div>
  )
}
