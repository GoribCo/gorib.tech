import Link from 'next/link'
import type { Metadata } from 'next'
import { getAllTopics, getLanguages, getPosts } from '@/lib/content'
import TopicCover from '@/components/TopicCover'
import Local from '@/components/Local'
import JsonLd from '@/components/JsonLd'
import { T } from '@/components/I18n'
import { ListHeader, markdownPage } from '@/components/MarkdownPage'
import { breadcrumbs } from '@/lib/breadcrumbs'

export const dynamic = 'force-static'
export const metadata: Metadata = markdownPage('topics').generateMetadata()

/** Every topic with posts: its cover, the number of posts, and its page in each language that has some. */
export default function TopicsPage() {
  const topics = getAllTopics()
  const languages = getLanguages()
  return (
    <div>
      <ListHeader slug="topics" />
      <JsonLd data={{ '@context': 'https://schema.org', ...breadcrumbs([['Topics', '/topics/']]) }} />
      <ul className="grid gap-x-7 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
        {topics.map(g => {
          const langs = languages.filter(l => getPosts(l.code, g.slug).length)
          return (
            <li key={g.slug} className="reveal press group relative">
              <div className="aspect-[3/1] overflow-hidden rounded-md"><TopicCover shape={g.shape} color={g.color} /></div>
              <h2 className="mt-3 text-xl font-bold underline-offset-4 group-hover:underline">
                {/* Stretched link: the whole item opens the topic's posts */}
                <Link href={`/posts/?topic=${g.slug}`} className="after:absolute after:inset-0 after:content-['']">
                  <Local v={g.names ?? { en: g.label }} />
                </Link>
              </h2>
              <p className="mt-1 text-dim"><T k="count.posts" n={g.count} /></p>
              <p className="relative z-10 mt-1 flex flex-wrap gap-x-3">
                <span className="text-dim"><T k="topics.languages" /></span>
                {langs.map(l => (
                  <Link key={l.code} href={`/${l.code}/${g.slug}/`} lang={l.code} className="text-link underline underline-offset-4">{l.nativeName}</Link>
                ))}
              </p>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
