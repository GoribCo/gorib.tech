import { getAllRoadmaps } from '@/lib/content'
import type { RoadmapOutline } from '@/lib/types'

export const dynamic = 'force-static'

/** The parts of every roadmap. The home page loads it only for readers who have marked a part as read. */
export const GET = () => Response.json(getAllRoadmaps().filter(s => s.items.length > 0).map((s): RoadmapOutline => ({
  titles: Object.fromEntries(Object.entries(s.text).map(([l, t]) => [l, t.title])),
  parts: s.stages.flatMap(x => x.parts).map(p => ({
    n: p.n, key: p.key,
    ...(p.item && { posts: Object.fromEntries(p.item.versions.map(v => [v.lang, { url: v.url, title: v.title }])) }),
  })),
})))
