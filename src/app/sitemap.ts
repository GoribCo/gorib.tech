import type { MetadataRoute } from 'next'
import { getAllPosts, getAuthors, getAllRoadmaps, getTopics, getLanguages, getTags, getTranslations, isThinTag } from '@/lib/content'
import { hasContact } from '@/components/ContactInfo'
import config from '@/config'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  const base = config.url.site
  const posts = getAllPosts()
  const changed = (w: { date: string; updated: string }) => w.updated || w.date
  const newest = (ws: { date: string; updated: string }[]) => ws.map(changed).sort().at(-1) || undefined
  const entry = (u: string, lastModified?: string) => ({ url: base + u, lastModified })

  return [
    entry('/', newest(posts)),
    entry('/roadmaps/'),
    entry('/topics/', newest(posts)),
    entry('/posts/', newest(posts)),
    entry('/glossary/'),
    ...['about', ...(hasContact ? ['contact'] : []), 'faq', 'terms', 'privacy'].map(p => entry(`/${p}/`)),
    entry('/search/'),
    ...getLanguages().flatMap(l => [
      entry(`/${l.code}/`, newest(posts.filter(w => w.lang === l.code))),
      ...getTopics(l.code).map(g => entry(`/${l.code}/${g.slug}/`, newest(posts.filter(w => w.lang === l.code && w.topic === g.slug)))),
    ]),
    ...posts.map(w => ({
      ...entry(w.url, changed(w)),
      alternates: { languages: Object.fromEntries(getTranslations(w.topic, w.slug).map(l => [l.code, `${base}/${l.code}/${w.topic}/${w.slug}/`])) },
    })),
    ...getAuthors().map(a => entry(`/authors/${a.slug}/`, newest(a.posts))),
    ...getAllRoadmaps().map(c => entry(`/roadmaps/${c.slug}/`, newest(c.items.map(i => i.post)))),
    ...getTags().filter(t => !isThinTag(t)).map(t => entry(`/tags/${t.slug}/`, newest(t.items.map(i => i.post)))),
  ]
}
