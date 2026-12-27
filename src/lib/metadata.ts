import type { Metadata } from 'next'

/** hreflang links, plus x-default: the English version when there is one */
export const hreflang = (codes: string[], path: (code: string) => string) =>
  Object.fromEntries([...codes.map(c => [c, path(c)]), ...(codes.length ? [['x-default', path(codes.includes('en') ? 'en' : codes[0])]] : [])])

/**
 * Metadata of every page except posts. Next.js does not mix a page's metadata with the layout's `openGraph`, it takes
 * one or the other, so a page that sets only a title is shared with the home page's title. The X (Twitter) tags are
 * filled from `openGraph`. `index: false`: search engines leave the page out, but follow its links.
 */
export function pageMetadata({ title, description, path, lang = 'en', languages, index = true }:
  { title?: string; description?: string; path: string; lang?: string; languages?: Record<string, string>; index?: boolean }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path, ...(languages && { languages }) },
    openGraph: { title, description, url: path, type: 'website', locale: lang === 'en' ? 'en_US' : lang, images: [{ url: '/og/site.png', width: 1200, height: 630 }] },
    ...(!index && { robots: { index: false, follow: true } }),
  }
}
