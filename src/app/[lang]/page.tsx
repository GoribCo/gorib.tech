import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getLanguage, getLanguages, getPosts } from '@/lib/content'
import PostCard from '@/components/PostCard'
import PageHeader from '@/components/PageHeader'

export const dynamicParams = false

type Params = { lang: string }

export function generateStaticParams(): Params[] {
  return getLanguages().map(l => ({ lang: l.code }))
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { lang } = await params
  const l = getLanguage(lang)
  return l ? { title: `Posts in ${l.name}`, alternates: { canonical: `/${lang}/` } } : {}
}

export default async function LanguagePage({ params }: { params: Promise<Params> }) {
  const { lang } = await params
  const language = getLanguage(lang)
  if (!language) notFound()

  return (
    <div lang={lang} dir={language.dir ?? 'ltr'}>
      <PageHeader title={<><span aria-hidden>{language.flag}</span> {language.nativeName}</>} />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {getPosts(lang).map(w => <PostCard key={w.url} post={w} />)}
      </div>
    </div>
  )
}
