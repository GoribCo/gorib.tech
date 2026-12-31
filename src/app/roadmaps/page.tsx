import type { Metadata } from 'next'
import { getAllRoadmaps, getGoals, summaryOf } from '@/lib/content'
import RoadmapFinder from '@/components/RoadmapFinder'
import RoadmapCard from '@/components/RoadmapCard'
import { T } from '@/components/I18n'
import { ListHeader, markdownPage } from '@/components/MarkdownPage'

export const dynamic = 'force-static'
export const metadata: Metadata = markdownPage('roadmaps').generateMetadata()

export default function RoadmapListPage() {
  const roadmaps = getAllRoadmaps()
  return (
    <div>
      <ListHeader slug="roadmaps" />
      {/* With one or two roadmaps, the list below is quicker to read than a question */}
      {roadmaps.filter(s => s.goal && s.items.length).length >= 3 && <RoadmapFinder roadmaps={roadmaps.filter(s => s.items.length).map(summaryOf)} goals={getGoals()} />}
      {!roadmaps.length && <p><T k="roadmap.empty" /></p>}
      <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">{roadmaps.map(s => <RoadmapCard key={s.slug} s={summaryOf(s)} />)}</div>
    </div>
  )
}
