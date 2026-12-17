import Link from 'next/link'
import { getAllPosts, getAllSeries, getAllTopics, getLanguages, getPosts, getSite, groupTranslations } from '@/lib/content'
import SeriesCard from '@/components/SeriesCard'
import PostCard from '@/components/PostCard'
import TopicLinks from '@/components/TopicLinks'
import { T } from '@/components/I18n'
import { asset } from '@/lib/url'

const site = getSite()

export const dynamic = 'force-static'

const h2 = 'text-2xl font-bold'
const more = 'text-link underline underline-offset-4 decoration-1 hover:decoration-2'

export default function HomePage() {
  const posts = groupTranslations(getAllPosts()).slice(0, 6)
  // Series marked `featured: true` first, then the others with published parts
  const series = getAllSeries().filter(s => s.items.length > 0).sort((a, b) => Number(b.featured) - Number(a.featured))
  return (
    <div className="space-y-14">
      <section className="-mx-4 -mt-6 overflow-hidden bg-cloth text-white sm:-mx-6 lg:me-0 lg:ms-0 lg:mt-0 lg:rounded-lg">
        <div className="grid items-center md:min-h-96 md:grid-cols-2">
          <div className="px-4 pt-10 sm:px-6 md:py-10 lg:ps-10">
            <h1 className="text-4xl font-bold leading-[1.15] sm:text-5xl"><T k="site.tagline" /></h1>
            <p className="mt-4 max-w-sm text-lg"><T k="home.intro" name={site.name} /></p>
            <Link href="/posts/" className="mt-6 inline-block rounded-md bg-white px-6 py-3 font-bold text-[#8f1b30] hover:underline focus-visible:outline-white">
              <T k="home.startReading" />
            </Link>
          </div>
          <div aria-hidden className="relative h-60 md:h-full">
            <img src={asset('/hero.svg')} alt="" width="640" height="640"
              className="absolute left-1/2 top-[56%] w-[22rem] max-w-none -translate-x-1/2 -translate-y-1/2 md:left-0 md:top-1/2 md:w-[38rem] md:translate-x-0" />
          </div>
        </div>
      </section>

      {series.length > 0 && (
        <section>
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <h2 className={h2}><T k="menu.series" /></h2>
            <Link href="/series/" className={more}><T k="home.seeAll" /></Link>
          </div>
          <div className="grid gap-x-12 gap-y-4 md:grid-cols-2">{series.slice(0, 4).map(s => <SeriesCard key={s.slug} s={s} />)}</div>
        </section>
      )}

      <section>
        <div className="mb-5 flex items-baseline justify-between gap-4">
          <h2 className={h2}><T k="home.latest" /></h2>
          <Link href="/posts/" className={more}><T k="home.seeAll" /></Link>
        </div>
        {/* A single post gets the wide layout, so the row has no holes */}
        {posts.length === 1
          ? <PostCard item={posts[0]} featured />
          : <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">{posts.map(i => <PostCard key={i.post.url} item={i} />)}</div>}
      </section>

      <section>
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 className={h2}><T k="home.topics" /></h2>
          <Link href="/topics/" className={more}><T k="home.seeAll" /></Link>
        </div>
        <TopicLinks topics={getAllTopics()} />
      </section>

      <section>
        <h2 className={`${h2} mb-4`}><T k="home.readInYourLanguage" /></h2>
        <ul className="flex flex-wrap gap-x-8 gap-y-2">
          {getLanguages().map(l => (
            <li key={l.code}>
              <Link href={`/${l.code}/`} lang={l.code} className={more}>{l.nativeName}</Link>{' '}
              <span className="text-dim"><T k="count.posts" n={getPosts(l.code).length} /></span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
