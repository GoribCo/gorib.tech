import { getLanguages, getPost, getPosts } from '@/lib/content'
import { ogImage } from '@/lib/ogImage'

export const dynamic = 'force-static'
export const dynamicParams = false

type Params = { lang: string; topic: string; file: string }

/** /og/{lang}/{topic}/{slug}.png — social preview per post. */
export function generateStaticParams(): Params[] {
  return getLanguages().flatMap(l => getPosts(l.code).map(w => ({ lang: w.lang, topic: w.topic, file: `${w.slug}.png` })))
}

export async function GET(_: Request, { params }: { params: Promise<Params> }) {
  const { lang, topic, file } = await params
  const slug = file.replace(/\.png$/, '')
  const w = getPost(lang, topic, slug)
  if (!w) return new Response('Not found', { status: 404 })
  // English version supplies a Latin title when this one is in another script
  const en = getPost('en', topic, slug)
  const title = en && !/^[\p{Script=Latin}\p{N}\p{P}\p{S}\s]*$/u.test(w.title) ? en.title : w.title
  return ogImage({ kicker: en?.topicLabel ?? w.topicLabel, title, subtitle: `by ${w.author}`, topic })
}
