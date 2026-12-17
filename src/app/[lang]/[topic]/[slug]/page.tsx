import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getSite, getTopics, getLanguage, getLanguages, getNeighbours, getRelated, getTranslations, getPost, getPosts } from '@/lib/content'
import { renderPost } from '@/components/Markdown'
import Toc from '@/components/Toc'
import PostCard from '@/components/PostCard'
import ReaderTools from '@/components/ReaderTools'
import { LocaleDate, T } from '@/components/I18n'
import JsonLd from '@/components/JsonLd'
import { absAsset, absUrl, asset } from '@/lib/url'
import { READING } from '@/components/PageHeader'

const site = getSite()

export const dynamicParams = false

type Params = { lang: string; topic: string; slug: string }

export function generateStaticParams(): Params[] {
  return getLanguages().flatMap(l => getPosts(l.code).map(w => ({ lang: w.lang, topic: w.topic, slug: w.slug })))
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { lang, topic, slug } = await params
  const w = getPost(lang, topic, slug)
  if (!w) return {}
  return {
    title: w.title,
    description: w.description,
    authors: [{ name: w.author, url: absUrl(`/authors/${w.authorSlug}/`) }],
    keywords: [w.topicLabel, ...w.tags],
    // hreflang links between translations of the same post
    alternates: {
      canonical: w.url,
      languages: Object.fromEntries(getTranslations(topic, slug).map(l => [l.code, `/${l.code}/${topic}/${slug}/`])),
    },
    openGraph: {
      title: w.title, description: w.description, type: 'article', locale: lang, url: w.url,
      publishedTime: w.date, ...(w.updated && { modifiedTime: w.updated }), authors: [w.author], tags: w.tags,
      images: [w.cover ? absAsset(w.cover) : { url: `/og/${lang}/${topic}/${slug}.png`, width: 1200, height: 630 }],
    },
  }
}

export default async function PostPage({ params }: { params: Promise<Params> }) {
  const { lang, topic, slug } = await params
  const w = getPost(lang, topic, slug)
  const language = getLanguage(lang)
  if (!w || !language) notFound()
  const g = getTopics(lang).find(x => x.slug === topic)
  const translations = getTranslations(topic, slug)
  const { prev, next } = getNeighbours(w)
  const related = getRelated(w)
  const { body, headings } = renderPost(w.content, lang)
  const toc = headings.length > 1

  return (
    <article>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: w.title,
        description: w.description,
        inLanguage: lang,
        articleSection: g?.label ?? topic,
        keywords: w.tags.join(', '),
        datePublished: w.date,
        url: absUrl(w.url),
        wordCount: w.content.split(/\s+/).length,
        image: w.cover ? absAsset(w.cover) : absUrl(`/og/${lang}/${topic}/${slug}.png`),
        author: { '@type': 'Person', name: w.author, url: absUrl(`/authors/${w.authorSlug}/`) },
        publisher: { '@type': 'Organization', name: site.name, url: absUrl('/') },
        workTranslation: translations.filter(l => l.code !== lang)
          .map(l => ({ '@type': 'CreativeWork', inLanguage: l.code, url: absUrl(`/${l.code}/${topic}/${slug}/`) })),
      }} />

      <div lang={lang} dir={language.dir ?? 'ltr'}>
        <header className="mb-8">
          <h1 className={`${READING} text-3xl font-bold leading-tight sm:text-[2.6rem]`}>{w.title}</h1>
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-dim">
            <Link href={`/${lang}/${topic}/`} className="text-link underline underline-offset-4">{g?.label ?? topic}</Link>
            {w.draft && <strong className="text-thread"><T k="card.draft" /></strong>}
            {w.level && <span><T k={`level.${w.level}`} /></span>}
            <span><T k="card.min" n={w.minutes} /></span>
            <LocaleDate date={w.date} k="post.published" />
            {w.updated && w.updated !== w.date && <LocaleDate date={w.updated} k="post.updated" />}
            <Link href={`/authors/${w.authorSlug}/`} className="text-link underline underline-offset-4">{w.author}</Link>
          </p>
          {translations.length > 1 && (
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              <span className="text-dim"><T k="post.otherLanguages" /></span>
              {translations.filter(l => l.code !== lang).map(l => (
                <Link key={l.code} href={`/${l.code}/${topic}/${slug}/`} lang={l.code} hrefLang={l.code} className="text-link underline underline-offset-4">
                  {l.nativeName}
                </Link>
              ))}
            </p>
          )}
          {w.cover && <img src={asset(w.cover)} alt="" className="mt-6 aspect-[2/1] w-full rounded-md object-cover" />}
        </header>

        <div className={toc ? 'xl:grid xl:grid-cols-[minmax(0,1fr)_13rem] xl:items-start xl:gap-10' : ''}>
          {toc && <Toc headings={headings} />}
          <div className="prose reader">{body}</div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
          <ReaderTools title={w.title} text={w.description} />
          {w.tags.map(t => <Link key={t} href={`/tags/${t}/`} className="text-link underline underline-offset-4">#{t}</Link>)}
        </div>

        {(prev || next) && (
          <nav aria-label={g?.label ?? topic} className="mt-10 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
            {prev ? (
              <Link href={prev.url} className="group">
                <span className="block text-dim"><T k="post.previous" /></span>
                <span className="block text-lg font-bold underline-offset-4 group-hover:underline">{prev.title}</span>
              </Link>
            ) : <span />}
            {next && (
              <Link href={next.url} className="group sm:text-end">
                <span className="block text-dim"><T k="post.next" /></span>
                <span className="block text-lg font-bold underline-offset-4 group-hover:underline">{next.title}</span>
              </Link>
            )}
          </nav>
        )}
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 text-2xl font-bold"><T k="post.readNext" /></h2>
          <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
            {related.map(i => <PostCard key={i.post.url} item={i} lang={lang} />)}
          </div>
        </section>
      )}
    </article>
  )
}
