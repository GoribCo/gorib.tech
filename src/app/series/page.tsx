import type { Metadata } from 'next'
import { getAllSeries } from '@/lib/content'
import SeriesCard from '@/components/SeriesCard'
import { T } from '@/components/I18n'
import { ListHeader, markdownPage } from '@/components/MarkdownPage'

export const dynamic = 'force-static'
export const metadata: Metadata = markdownPage('series').generateMetadata()

export default function SeriesListPage() {
  const series = getAllSeries()
  return (
    <div>
      <ListHeader slug="series" />
      {!series.length && <p><T k="series.empty" /></p>}
      <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">{series.map(s => <SeriesCard key={s.slug} s={s} />)}</div>
    </div>
  )
}
