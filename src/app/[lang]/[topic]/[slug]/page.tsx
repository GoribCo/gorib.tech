import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeSlug from 'rehype-slug'
import { getSite, getTopics, getLanguage, getLanguages, getNeighbours, getRelated, getTranslations, getPost, getPosts } from '@/lib/content'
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
    title: `${w.title} – ${w.author}`,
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
      publishedTime: w.date, authors: [w.author], tags: w.tags,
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
  const byCode = Object.fromEntries(getLanguages().map(l => [l.code, l]))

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

      <nav className="text-sm text-gray-500 dark:text-gray-400 mb-4" lang={lang} dir={language.dir ?? 'ltr'}>
        <Link href={`/${lang}/`} className="hover:text-indigo-600">{language.nativeName}</Link>
        {' / '}
        <Link href={`/${lang}/${topic}/`} className="hover:text-indigo-600">{g?.label ?? topic}</Link>
      </nav>

      {translations.length > 1 && (
        <div className="stagger-pop flex flex-wrap items-center gap-2 mb-6">
          <span className="text-xs text-gray-400"><T k="post.alsoIn" /></span>
          {translations.map(l => (
            <Link
              key={l.code}
              href={`/${l.code}/${topic}/${slug}/`}
              lang={l.code}
              hrefLang={l.code}
              aria-current={l.code === lang ? 'page' : undefined}
              className={`px-3 py-1 rounded-full text-sm border transition-[color,background-color,border-color,scale] active:scale-95 ${
                l.code === lang
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-indigo-400'
              }`}
            >
              <span aria-hidden>{l.flag}</span> {l.nativeName}
            </Link>
          ))}
        </div>
      )}

      <div lang={lang} dir={language.dir ?? 'ltr'}>
        <header className="stagger mb-6">
          {w.cover && <div className="mb-6 overflow-hidden rounded-3xl"><img src={asset(w.cover)} alt="" className="settle w-full aspect-[2/1] object-cover" /></div>}
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white mb-2">{w.title}</h1>
          <p className="text-indigo-600 dark:text-indigo-400 font-medium">
            <Link href={`/authors/${w.authorSlug}/`} className="hover:underline">{w.author}</Link>
          </p>
          <p className="text-xs text-gray-400 mt-1">
            <LocaleDate date={w.date} /> · <T k="card.min" n={w.minutes} />
          </p>
        </header>

        <div className="mb-6" dir="ltr"><ReaderTools title={w.title} text={w.description} /></div>

        <div className={`prose post reader ${READING}`}>
          <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSlug]}>
            {w.content}
          </ReactMarkdown>
        </div>

        {w.tags.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-2">
            {w.tags.map(t => (
              <Link key={t} href={`/tags/${t}/`} className="rounded-full bg-gray-100 dark:bg-gray-800 px-3 py-1 text-sm text-gray-600 dark:text-gray-300 hover:bg-indigo-100 dark:hover:bg-indigo-950">
                #{t}
              </Link>
            ))}
          </div>
        )}

        {(prev || next) && (
          <nav aria-label={`More ${g?.label ?? topic}`} className="mt-10 grid grid-cols-2 gap-3">
            {prev ? (
              <Link href={prev.url} className="rounded-2xl ring-1 ring-gray-200 dark:ring-gray-700 p-4 hover:ring-indigo-400">
                <span className="block text-xs text-gray-400"><T k="post.previous" /></span>
                <span className="block font-semibold text-gray-900 dark:text-white line-clamp-2">{prev.title}</span>
              </Link>
            ) : <span />}
            {next && (
              <Link href={next.url} className="rounded-2xl ring-1 ring-gray-200 dark:ring-gray-700 p-4 text-end hover:ring-indigo-400">
                <span className="block text-xs text-gray-400"><T k="post.next" /></span>
                <span className="block font-semibold text-gray-900 dark:text-white line-clamp-2">{next.title}</span>
              </Link>
            )}
          </nav>
        )}
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-4 text-xl font-bold text-gray-900 dark:text-white"><T k="post.readNext" /></h2>
          <div className="grid gap-5 sm:grid-cols-2">
            {related.map(r => <PostCard key={r.url} post={r} languages={[byCode[r.lang]]} />)}
          </div>
        </section>
      )}
    </article>
  )
}
