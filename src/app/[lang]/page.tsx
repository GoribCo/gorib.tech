import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getLanguage, getLanguages, getAllItems, getSite, uiText } from '@/lib/content'
import PostGrid from '@/components/PostGrid'
import { GRID_PAGE } from '@/lib/facts'
import PageHeader from '@/components/PageHeader'
import { T } from '@/components/I18n'
import { hreflang, pageMetadata } from '@/lib/metadata'
import { asset } from '@/lib/url'

export const dynamicParams = false

type Params = { lang: string }

export function generateStaticParams(): Params[] {
  return getLanguages().map(l => ({ lang: l.code }))
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { lang } = await params
  return pageMetadata({
    title: uiText(lang, 'lang.title'),
    description: uiText(lang, 'home.intro', { name: getSite().name }),
    path: `/${lang}/`,
    lang,
    languages: hreflang(getLanguages().map(l => l.code), code => `/${code}/`),
  })
}

export default async function LanguagePage({ params }: { params: Promise<Params> }) {
  const { lang } = await params
  const language = getLanguage(lang)
  if (!language) notFound()
  const items = getAllItems().filter(i => i.versions.some(v => v.lang === lang))

  return (
    <div lang={lang} dir={language.dir ?? 'ltr'}>
      <PageHeader title={uiText(lang, 'lang.title')} />
      <p className="-mt-5 mb-8"><a href={asset(`/${lang}/feed.xml`)} type="application/rss+xml" className="text-link underline underline-offset-4"><T k="feed.rss" /></a></p>
      <PostGrid items={items.slice(0, GRID_PAGE)} total={items.length} lang={lang} />
    </div>
  )
}
