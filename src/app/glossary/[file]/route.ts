import { getGlossary, glossaryLanguages } from '@/lib/glossary'

export const dynamic = 'force-static'
export const dynamicParams = false

/** /glossary/{lang}.json: the terms in one language. The page itself has the English ones. */
export const generateStaticParams = () => glossaryLanguages().filter(l => l !== 'en').map(l => ({ file: `${l}.json` }))

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  return Response.json(getGlossary((await params).file.replace(/\.json$/, '')))
}
