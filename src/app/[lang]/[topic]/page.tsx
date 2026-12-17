import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getTopics, getLanguage, getLanguages, getPosts } from '@/lib/content'
import PostCard from '@/components/PostCard'
import PageHeader from '@/components/PageHeader'

export const dynamicParams = false

type Params = { lang: string; topic: string }

export function generateStaticParams(): Params[] {
  return getLanguages().flatMap(l => getTopics(l.code).map(g => ({ lang: l.code, topic: g.slug })))
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { lang, topic } = await params
  const g = getTopics(lang).find(x => x.slug === topic)
  return g ? { title: `${g.label} · ${getLanguage(lang)?.nativeName}`, alternates: { canonical: `/${lang}/${topic}/` } } : {}
}

export default async function TopicPage({ params }: { params: Promise<Params> }) {
  const { lang, topic } = await params
  const language = getLanguage(lang)
  const g = getTopics(lang).find(x => x.slug === topic)
  if (!language || !g) notFound()

  return (
    <div lang={lang} dir={language.dir ?? 'ltr'}>
      <PageHeader kicker={<><span aria-hidden>{language.flag}</span> {language.nativeName}</>} title={<><span aria-hidden>{g.icon}</span> {g.label}</>} />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {getPosts(lang, topic).map(w => <PostCard key={w.url} post={w} />)}
      </div>
    </div>
  )
}
