import { getLanguages, getPosts, getSite, uiText } from '@/lib/content'
import { absUrl } from '@/lib/url'

export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams() {
  return getLanguages().map(l => ({ lang: l.code }))
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const rfc822 = (ymd: string) => new Date(`${ymd}T00:00:00Z`).toUTCString()

/** RSS 2.0 feed of the posts in one language, newest first (drafts are never in a build). */
export async function GET(_: Request, { params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const site = getSite()
  const posts = getPosts(lang)
  const self = absUrl(`/${lang}/feed.xml`)
  const items = posts.map(p => `
    <item>
      <title>${esc(p.title)}</title>
      <link>${esc(absUrl(p.url))}</link>
      <guid isPermaLink="true">${esc(absUrl(p.url))}</guid>
      <pubDate>${rfc822(p.date)}</pubDate>
      <description>${esc(p.description)}</description>
      <category>${esc(p.topicLabel)}</category>
      <dc:creator>${esc(p.author)}</dc:creator>
    </item>`).join('')
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${esc(`${uiText(lang, 'lang.title')} | ${site.name}`)}</title>
    <link>${esc(absUrl(`/${lang}/`))}</link>
    <description>${esc(uiText(lang, 'home.intro', { name: site.name }))}</description>
    <language>${lang}</language>
    <atom:link href="${esc(self)}" rel="self" type="application/rss+xml" />
    ${posts.length ? `<lastBuildDate>${rfc822(posts.map(p => p.updated || p.date).sort().at(-1)!)}</lastBuildDate>` : ''}${items}
  </channel>
</rss>
`
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } })
}
