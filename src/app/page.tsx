import Link from 'next/link'
import { getAllItems, getAllSeries, getAllTopics, getLanguages, getSite, getSponsors, summaryOf } from '@/lib/content'
import SeriesCard from '@/components/SeriesCard'
import ContinueReading from '@/components/ContinueReading'
import PostList from '@/components/PostList'
import { T } from '@/components/I18n'
import { factsOf } from '@/lib/facts'

const site = getSite()
const FIRST = 10 // posts in the page itself; the others come from /posts.json when a reader wants them

export const dynamic = 'force-static'

/** The home page is the feed: every post, newest first, with its filters. It stays small however many posts there are. Series stand beside it on wide screens, below on small ones. */
export default function HomePage() {
  // Series marked `featured: true` first, then the others with published parts
  const series = getAllSeries().filter(s => s.items.length > 0).sort((a, b) => Number(b.featured) - Number(a.featured))
  const items = getAllItems()
  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,42rem)_minmax(0,1fr)] xl:gap-12">
      <div className="max-w-2xl">
        <header className="mb-5">
          <h1 className="text-2xl font-bold leading-tight"><T k="site.tagline" /></h1>
          <p className="mt-1 text-dim"><T k="home.intro" name={site.name} /></p>
        </header>
        <ContinueReading />
        <h2 className="sr-only"><T k="home.latest" /></h2>
        <PostList feed items={items.slice(0, FIRST)} facts={items.map(factsOf)} topics={getAllTopics()} languages={getLanguages()} sponsors={getSponsors()} />
      </div>

      {series.length > 0 && (
        <aside className="mt-12 max-w-2xl xl:mt-0">
          <div className="mb-2 flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-bold"><T k="menu.series" /></h2>
            <Link href="/series/" className="text-link underline underline-offset-4 decoration-1 hover:decoration-2"><T k="home.seeAll" /></Link>
          </div>
          {series.slice(0, 3).map(s => <SeriesCard key={s.slug} s={summaryOf(s)} />)}
        </aside>
      )}
    </div>
  )
}
