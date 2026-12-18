import type { Metadata } from 'next'
import { getPage } from '@/lib/content'
import { absUrl } from '@/lib/url'
import Glossary from '@/components/Glossary'
import JsonLd from '@/components/JsonLd'
import Markdown from '@/components/Markdown'
import { ListHeader, markdownPage, sections } from '@/components/MarkdownPage'

export const dynamic = 'force-static'
export const metadata: Metadata = markdownPage('glossary').generateMetadata()

/** Short explanations of common words. Each `## Term` in contents/pages/glossary/ has the address /glossary/#term in every language. */
export default function GlossaryPage() {
  const pages = getPage('glossary') ?? {}
  const terms = Object.fromEntries(Object.entries(pages).map(([lang, p]) => [lang, sections(p.body).items.map(i => ({ term: i.q, text: <Markdown lang={lang}>{i.a}</Markdown> }))]))
  return (
    <div>
      <ListHeader slug="glossary" />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'DefinedTermSet', name: pages.en?.title, url: absUrl('/glossary/'),
        hasDefinedTerm: sections(pages.en?.body ?? '').items.map(i => ({ '@type': 'DefinedTerm', name: i.q, description: i.a })),
      }} />
      <Glossary terms={terms} />
    </div>
  )
}
