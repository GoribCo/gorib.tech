import type { Metadata } from 'next'
import { getPage } from '@/lib/content'
import { getGlossary, glossaryLanguages } from '@/lib/glossary'
import { absUrl } from '@/lib/url'
import Glossary from '@/components/Glossary'
import JsonLd from '@/components/JsonLd'
import { ListHeader, markdownPage } from '@/components/MarkdownPage'
import { idOf } from '@/lib/idOf'

export const dynamic = 'force-static'
export const metadata: Metadata = markdownPage('glossary').generateMetadata()

/** Short explanations of common words. Each `## Term` in contents/pages/glossary/ has the address /glossary/#term in every language. */
export default function GlossaryPage() {
  const terms = getGlossary('en')
  return (
    <div>
      <ListHeader slug="glossary" />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'DefinedTermSet', name: getPage('glossary')?.en?.title, url: absUrl('/glossary/'),
        hasDefinedTerm: terms.map(i => ({ '@type': 'DefinedTerm', name: i.term, description: i.text.replaceAll('`', ''), url: absUrl(`/glossary/#${idOf(i.term)}`) })),
      }} />
      <Glossary english={terms} languages={glossaryLanguages()} />
    </div>
  )
}
