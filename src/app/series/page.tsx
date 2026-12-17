import type { Metadata } from 'next'
import { getAllSeries } from '@/lib/content'
import SeriesCard from '@/components/SeriesCard'
import { T } from '@/components/I18n'
import { markdownPage } from '@/components/MarkdownPage'
import PageHeader from '@/components/PageHeader'

export const dynamic = 'force-static'
export const metadata: Metadata = markdownPage('series').generateMetadata()

export default function SeriesListPage() {
  return (
    <div>
      <PageHeader title={<T k="menu.series" />} />
      <div className="grid gap-5 sm:grid-cols-2">
        {getAllSeries().map(c => <SeriesCard key={c.slug} c={c} />)}
      </div>
    </div>
  )
}

