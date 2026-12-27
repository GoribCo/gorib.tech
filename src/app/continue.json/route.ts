import { getAllSeries } from '@/lib/content'
import type { SeriesOutline } from '@/lib/types'

export const dynamic = 'force-static'

/** The parts of every series. The home page loads it only for readers who have marked a part as read. */
export const GET = () => Response.json(getAllSeries().filter(s => s.items.length > 0).map((s): SeriesOutline => ({
  titles: Object.fromEntries(Object.entries(s.text).map(([l, t]) => [l, t.title])),
  parts: s.stages.flatMap(x => x.parts).map(p => ({
    n: p.n, key: p.key,
    ...(p.item && { posts: Object.fromEntries(p.item.versions.map(v => [v.lang, { url: v.url, title: v.title }])) }),
  })),
})))
