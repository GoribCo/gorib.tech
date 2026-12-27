import { getAllItems, getAllPosts, getAuthors, getPage, headingsOf } from '@/lib/content'
import { sections } from '@/components/MarkdownPage'
import type { SearchData } from '@/lib/types'

export const dynamic = 'force-static'

/** What the Search page searches. It loads this after it has opened. */
export function GET() {
  return Response.json({
    items: getAllItems(),
    // Besides title, description, tags and topic, only the headings are searched, so the index stays small
    text: Object.fromEntries(getAllPosts().map(p => [p.url, headingsOf(p.content).join(' \n ')])),
    authors: getAuthors().map(a => ({ slug: a.slug, name: a.name, photo: a.photo, taglines: Object.fromEntries(Object.entries(a.text).map(([l, t]) => [l, t.tagline])) })),
    glossary: Object.fromEntries(Object.entries(getPage('glossary') ?? {}).map(([l, p]) => [l, sections(p.body).items.map(i => ({ term: i.q, text: i.a.replace(/[`*]/g, '') }))])),
  } satisfies SearchData)
}
