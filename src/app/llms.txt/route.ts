import { getAllPosts, getAuthors, getTopics, topicAbout, getSite, getAllRoadmaps, getLanguages, groupTranslations, roadmapTitle } from '@/lib/content'
import { pickLang } from '@/lib/pickLang'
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
    ...posts.map(({ post: w, versions }) =>
      `- [${w.title}](${absUrl(w.url)}): ${w.topicLabel} by ${w.author}, ${w.date}. ${w.description} Languages: ${versions.map(v => byCode[v.lang] ?? v.lang).join(', ')}.`),
    '',
    '## Authors',
    '',
    ...getAuthors().map(a => `- [${a.name}](${absUrl(`/authors/${a.slug}/`)}): ${a.text[pickLang(a.text, 'en')].tagline}`),
    '',
    '## Roadmaps',
    '',
    ...getAllRoadmaps().map(s => `- [${roadmapTitle(s)}](${absUrl(`/roadmaps/${s.slug}/`)}): ${s.text[pickLang(s.text, 'en')].description}`),
    '',
    '## Topics',
    '',
    ...getTopics('en').map(t => `- [${t.label}](${absUrl(`/en/${t.slug}/`)}): ${topicAbout(t.slug).en ?? ''} ${t.count} ${t.count === 1 ? 'post' : 'posts'}.`),
    '',
    '## Optional',
    '',
    ...getLanguages().map(l => `- [Posts in ${l.name}](${absUrl(`/${l.code}/`)}), [RSS feed](${absUrl(`/${l.code}/feed.xml`)})`),
    '',
  ]
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
