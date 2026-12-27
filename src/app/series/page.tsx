import type { Metadata } from 'next'
import { getAllSeries, getGoals, summaryOf } from '@/lib/content'
import SeriesFinder from '@/components/SeriesFinder'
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
      {/* With one or two series, the list below is quicker to read than a question */}
      {series.filter(s => s.goal && s.items.length).length >= 3 && <SeriesFinder series={series.filter(s => s.items.length).map(summaryOf)} goals={getGoals()} />}
      {!series.length && <p><T k="series.empty" /></p>}
      <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">{series.map(s => <SeriesCard key={s.slug} s={summaryOf(s)} />)}</div>
    </div>
  )
}
