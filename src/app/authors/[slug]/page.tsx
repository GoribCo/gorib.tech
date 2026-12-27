import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getAuthor, getAuthors, groupTranslations } from '@/lib/content'
import type { Author } from '@/lib/types'
import { pageMetadata } from '@/lib/metadata'
import { pickLang } from '@/lib/pickLang'
import AuthorAvatar from '@/components/AuthorAvatar'
import PostGrid from '@/components/PostGrid'
import { GRID_PAGE } from '@/lib/facts'
import JsonLd from '@/components/JsonLd'
import Local from '@/components/Local'
import Markdown from '@/components/Markdown'
import { T } from '@/components/I18n'
import { absAsset, absUrl } from '@/lib/url'
import { READING } from '@/components/PageHeader'

export const dynamicParams = false

type Params = { slug: string }

export function generateStaticParams(): Params[] {
  return getAuthors().map(a => ({ slug: a.slug }))
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params
  const a = getAuthor(slug)
  if (!a) return {}
  return pageMetadata({ title: a.name, description: a.text[pickLang(a.text, 'en')].tagline || `Posts by ${a.name}`, path: `/authors/${slug}/` })
}

export default async function AuthorPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params
  const a = getAuthor(slug)
  if (!a) notFound()
  const posts = groupTranslations(a.posts)
  const each = (fn: (t: Author['text'][string], lang: string) => React.ReactNode) => Object.fromEntries(Object.entries(a.text).map(([l, t]) => [l, fn(t, l)]))

  return (
    <div>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'ProfilePage',
        url: absUrl(`/authors/${a.slug}/`),
        mainEntity: {
          '@type': 'Person',
          name: a.name,
          description: a.text[pickLang(a.text, 'en')].tagline || undefined,
          ...(a.photo && { image: absAsset(a.photo) }),
          sameAs: Object.values(a.links),
          url: absUrl(`/authors/${a.slug}/`),
        },
        hasPart: posts.slice(0, GRID_PAGE).map(i => ({ '@type': 'Article', headline: i.post.title, url: absUrl(i.post.url), inLanguage: i.versions.map(v => v.lang) })),
      }} />

      <header className="mb-6 flex items-center gap-5">
        <AuthorAvatar author={a} size={88} />
        <div className="min-w-0">
          <h1 className="text-3xl font-bold leading-tight sm:text-4xl"><Local v={each(t => t.name)} /></h1>
          <p className="mt-1 text-lg text-dim"><Local v={each(t => t.tagline)} /></p>
        </div>
      </header>

      <Local as="div" v={each((t, lang) => <>
        <div className={`prose ${READING}`}><Markdown lang={lang}>{t.about}</Markdown></div>
        {Object.keys(t.details).length > 0 && (
          <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-3">
            {Object.entries(t.details).map(([k, v]) => <div key={k}><dt className="text-dim">{k}</dt><dd>{v}</dd></div>)}
          </dl>
        )}
      </>)} />

      {Object.keys(a.links).length > 0 && (
        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
          {Object.entries(a.links).map(([label, href]) => (
            <a key={label} href={href} target="_blank" rel="noopener noreferrer me" className="text-link underline underline-offset-4">{label}</a>
          ))}
        </p>
      )}

      <section className="mt-12">
        <h2 className="mb-5 text-2xl font-bold"><T k="menu.posts" /></h2>
        {posts.length
          ? <PostGrid items={posts.slice(0, GRID_PAGE)} total={posts.length} author={a.slug} />
          : <p className="text-dim"><T k="author.none" /></p>}
      </section>
    </div>
  )
}
