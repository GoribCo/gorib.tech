import { getUiDictionaries } from '@/lib/content'

export const dynamic = 'force-static'
export const dynamicParams = false

/** /ui/{lang}.json: interface text in one language. English is in every page, so only the others are loaded. */
export const generateStaticParams = () => Object.keys(getUiDictionaries()).filter(l => l !== 'en').map(l => ({ file: `${l}.json` }))

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  return Response.json(getUiDictionaries()[(await params).file.replace(/\.json$/, '')])
}
