import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getLanguage, getLanguages, getPosts, getTopics, groupTranslations, topicAbout, uiText } from '@/lib/content'
import PostCard from '@/components/PostCard'
import PageHeader from '@/components/PageHeader'
import JsonLd from '@/components/JsonLd'
import { breadcrumbs } from '@/lib/breadcrumbs'
import { hreflang, pageMetadata } from '@/lib/metadata'

export const dynamicParams = false

type Params = { lang: string; topic: string }

export function generateStaticParams(): Params[] {
  return getLanguages().flatMap(l => getTopics(l.code).map(g => ({ lang: l.code, topic: g.slug })))
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { lang, topic } = await params
  const g = getTopics(lang).find(x => x.slug === topic)
  if (!g) return {}
  // The newest titles, as many as fit in a search result (about 160 characters), but at least one
  const describe = (titles: string[]) => uiText(lang, 'lang.topicDescription', { topic: g.label, titles: titles.join('; ') })
  const titles = getPosts(lang, topic).map(p => p.title)
  let n = 1
  while (n < titles.length && describe(titles.slice(0, n + 1)).length <= 160) n++
  return pageMetadata({
    title: uiText(lang, 'lang.topicTitle', { topic: g.label }),
    description: describe(titles.slice(0, n)),
    path: `/${lang}/${topic}/`,
    lang,
    languages: hreflang(getLanguages().filter(l => getPosts(l.code, topic).length).map(l => l.code), code => `/${code}/${topic}/`),
  })
}

export default async function TopicPage({ params }: { params: Promise<Params> }) {
  const { lang, topic } = await params
  const language = getLanguage(lang)
  const g = getTopics(lang).find(x => x.slug === topic)
  if (!language || !g) notFound()

  return (
    <div lang={lang} dir={language.dir ?? 'ltr'}>
      <JsonLd data={{ '@context': 'https://schema.org', ...breadcrumbs([[language.nativeName, `/${lang}/`], [g.label, `/${lang}/${topic}/`]]) }} />
      <PageHeader title={g.label} intro={topicAbout(topic)[lang]} />
      <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
        {groupTranslations(getPosts(lang, topic)).map(i => <PostCard key={i.post.url} item={i} lang={lang} />)}
      </div>
    </div>
  )
}
