import { getAllPosts, getAuthors, getSite, getAllSeries, getLanguages, groupTranslations } from '@/lib/content'
import { absUrl } from '@/lib/url'

const site = getSite()

export const dynamic = 'force-static'

/** llms.txt (llmstxt.org): a plain map of the site for AI tools. */
export function GET() {
  const byCode = Object.fromEntries(getLanguages().map(l => [l.code, l.name]))
  const posts = groupTranslations(getAllPosts())
  const lines = [
    `# ${site.name}`,
    '',
    `> ${site.description}`,
    '',
    site.about,
    '',
    '## Posts',
    '',
    ...posts.map(({ post: w, langs }) =>
      `- [${w.title}](${absUrl(w.url)}): ${w.topicLabel} by ${w.author}, ${w.date}. ${w.description} Languages: ${langs.map(c => byCode[c] ?? c).join(', ')}.`),
    '',
    '## Authors',
    '',
    ...getAuthors().map(a => `- [${a.name}](${absUrl(`/authors/${a.slug}/`)}): ${a.tagline}`),
    '',
    '## Series',
    '',
    ...getAllSeries().map(c => `- [${c.title}](${absUrl(`/series/${c.slug}/`)}): ${c.description}`),
    '',
    '## Optional',
    '',
    ...getLanguages().map(l => `- [Posts in ${l.name}](${absUrl(`/${l.code}/`)})`),
    '',
  ]
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
