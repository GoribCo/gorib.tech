import Link from 'next/link'
import { getAllPosts, getAllSeries, getAllTopics, getLanguages, getSite, groupTranslations } from '@/lib/content'
import SeriesCard from '@/components/SeriesCard'
import PostFeed from '@/components/PostFeed'
import { T } from '@/components/I18n'

const site = getSite()

export const dynamic = 'force-static'

const h2 = 'text-2xl font-bold'
const more = 'text-link underline underline-offset-4 decoration-1 hover:decoration-2'

/** The home page is the feed: a short introduction, the featured series, then every post with its filters. */
export default function HomePage() {
  // Series marked `featured: true` first, then the others with published parts
  const series = getAllSeries().filter(s => s.items.length > 0).sort((a, b) => Number(b.featured) - Number(a.featured))
  return (
    <div>
      <header className="mb-10">
        <h1 className="text-3xl font-bold leading-tight sm:text-4xl"><T k="site.tagline" /></h1>
        <p className="mt-3 max-w-2xl text-lg text-dim"><T k="home.intro" name={site.name} /></p>
      </header>

      {series.length > 0 && (
        <section className="mb-12">
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <h2 className={h2}><T k="menu.series" /></h2>
            <Link href="/series/" className={more}><T k="home.seeAll" /></Link>
          </div>
          <div className="grid gap-x-12 gap-y-4 md:grid-cols-2">{series.slice(0, 2).map(s => <SeriesCard key={s.slug} s={s} />)}</div>
        </section>
      )}

      <h2 className={`${h2} mb-5`}><T k="home.latest" /></h2>
      <PostFeed items={groupTranslations(getAllPosts())} topics={getAllTopics()} languages={getLanguages()} />
    </div>
  )
}
