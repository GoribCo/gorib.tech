import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getLanguage, getLanguages, getPosts, getTopics, groupTranslations, uiText } from '@/lib/content'
import PostCard from '@/components/PostCard'
import PageHeader from '@/components/PageHeader'
import JsonLd from '@/components/JsonLd'
import { breadcrumbs } from '@/lib/breadcrumbs'

export const dynamicParams = false

type Params = { lang: string; topic: string }

export function generateStaticParams(): Params[] {
  return getLanguages().flatMap(l => getTopics(l.code).map(g => ({ lang: l.code, topic: g.slug })))
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { lang, topic } = await params
  const g = getTopics(lang).find(x => x.slug === topic)
  if (!g) return {}
  return {
    title: uiText(lang, 'lang.topicTitle', { topic: g.label }),
    alternates: {
      canonical: `/${lang}/${topic}/`,
      languages: Object.fromEntries(getLanguages().filter(l => getPosts(l.code, topic).length).map(l => [l.code, `/${l.code}/${topic}/`])),
    },
  }
}

export default async function TopicPage({ params }: { params: Promise<Params> }) {
  const { lang, topic } = await params
  const language = getLanguage(lang)
  const g = getTopics(lang).find(x => x.slug === topic)
  if (!language || !g) notFound()

  return (
    <div lang={lang} dir={language.dir ?? 'ltr'}>
      <JsonLd data={{ '@context': 'https://schema.org', ...breadcrumbs([[language.nativeName, `/${lang}/`], [g.label, `/${lang}/${topic}/`]]) }} />
      <PageHeader title={g.label} />
      <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
        {groupTranslations(getPosts(lang, topic)).map(i => <PostCard key={i.post.url} item={i} lang={lang} />)}
      </div>
    </div>
  )
}
