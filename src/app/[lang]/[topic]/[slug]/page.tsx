import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getSite, getTopics, getLanguage, getLanguages, getNeighbours, getRelated, getTranslations, getPost, getPosts, getSeriesOf, getSponsors } from '@/lib/content'
import { renderPost } from '@/components/Markdown'
import Toc from '@/components/Toc'
import SeriesBox, { SeriesLines } from '@/components/SeriesBox'
import PostCard from '@/components/PostCard'
import ListenButton from '@/components/ListenButton'
import SaveButton from '@/components/SaveButton'
import ReaderTools from '@/components/ReaderTools'
import Ad from '@/components/Ad'
import { LocaleDate, T } from '@/components/I18n'
import JsonLd from '@/components/JsonLd'
import { adSpacesOn } from '@/lib/ads'
import { placeSponsors } from '@/lib/sponsors'
import { absAsset, absUrl, asset } from '@/lib/url'
import { READING } from '@/components/PageHeader'
import { breadcrumbs } from '@/lib/breadcrumbs'
import { pickLang } from '@/lib/pickLang'

const site = getSite()

export const dynamicParams = false

/** hreflang links, plus x-default: the English version when there is one */
const hreflang = (codes: string[], path: (code: string) => string) =>
  Object.fromEntries([...codes.map(c => [c, path(c)]), ...(codes.length ? [['x-default', path(codes.includes('en') ? 'en' : codes[0])]] : [])])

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
      languages: hreflang(getTranslations(topic, slug).map(l => l.code), code => `/${code}/${topic}/${slug}/`),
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
  // In a series: its previous/next parts. In none: the previous/next post of the topic.
  const places = getSeriesOf(w)
  const { prev, next } = places.length ? {} : getNeighbours(w)
  const related = getRelated(w)
  // Own ads after the introduction and after the text; which one comes first differs from post to post
  const turn = [...slug].reduce((n, c) => n + c.charCodeAt(0), 0)
  const [introAd, endAd] = placeSponsors(getSponsors(), [[topic], [topic]], turn, adSpacesOn)
  const { body, headings } = renderPost(w.content, lang, introAd, `posts/${topic}/${slug}`)
  const toc = headings.length > 1
  // "Report a mistake": a GitHub issue, or an email, with the post filled in. Neither is set: no link.
  const issue = `${encodeURIComponent(w.title)}&body=${encodeURIComponent(`${absUrl(w.url)}\n\n`)}`
  const report = site.repository ? `${site.repository}/issues/new?title=${issue}` : site.email && `mailto:${site.email}?subject=${issue}`

  return (
    <article>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@graph': [{
        '@type': 'TechArticle',
        headline: w.title,
        description: w.description,
        inLanguage: lang,
        articleSection: g?.label ?? topic,
        keywords: w.tags.join(', '),
        datePublished: w.date,
        dateModified: w.updated || w.date,
        // schema.org knows only these two
        ...(w.level === 'beginner' && { proficiencyLevel: 'Beginner' }),
        ...(w.level === 'advanced' && { proficiencyLevel: 'Expert' }),
        url: absUrl(w.url),
        wordCount: w.content.split(/\s+/).length,
        image: w.cover ? absAsset(w.cover) : absUrl(`/og/${lang}/${topic}/${slug}.png`),
        author: { '@type': 'Person', name: w.author, url: absUrl(`/authors/${w.authorSlug}/`) },
        publisher: { '@type': 'Organization', name: site.name, url: absUrl('/') },
        workTranslation: translations.filter(l => l.code !== lang)
          .map(l => ({ '@type': 'CreativeWork', inLanguage: l.code, url: absUrl(`/${l.code}/${topic}/${slug}/`) })),
        ...(places.length && { isPartOf: places.map(pl => ({
          '@type': 'CreativeWorkSeries', name: pl.series.text[pickLang(pl.series.text, lang)].title, url: absUrl(`/series/${pl.series.slug}/`),
        })) }),
      }, breadcrumbs([[language.nativeName, `/${lang}/`], [g?.label ?? topic, `/${lang}/${topic}/`], [w.title, w.url]])],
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
            <SaveButton id={`${topic}/${slug}`} small />
            <ListenButton lang={lang} />
          </p>
          <SeriesLines places={places} lang={lang} />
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

        <div className="no-print mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
          <ReaderTools id={`${topic}/${slug}`} title={w.title} text={w.description} />
          {w.tags.map(t => <Link key={t} href={`/tags/${t}/`} className="text-link underline underline-offset-4">#{t}</Link>)}
        </div>
        {(w.facebook || report) && (
          <p className="no-print mt-4 flex flex-wrap gap-x-5 gap-y-1">
            {w.facebook && <a href={w.facebook} target="_blank" rel="noopener" className="text-link underline underline-offset-4"><T k="post.facebook" /></a>}
            {report && <a href={report} target={site.repository ? '_blank' : undefined} rel="noopener" className="text-link underline underline-offset-4"><T k="post.report" /></a>}
          </p>
        )}

        <Ad sponsor={endAd} lang={lang} className="mt-10 max-w-2xl" />

        {places.length > 0 && <SeriesBox places={places} lang={lang} id={`${topic}/${slug}`} />}

        {(prev || next) && (
          <nav aria-label={g?.label ?? topic} className="no-print mt-10 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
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
        <section className="no-print mt-14">
          <h2 className="mb-5 text-2xl font-bold"><T k="post.readNext" /></h2>
          <div className="grid gap-x-7 gap-y-6 sm:grid-cols-2 sm:gap-y-10 xl:grid-cols-3">
            {related.map(i => <PostCard key={i.post.url} item={i} lang={lang} compact />)}
          </div>
        </section>
      )}
    </article>
  )
}
