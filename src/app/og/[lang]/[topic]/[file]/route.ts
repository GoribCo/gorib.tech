import { getLanguages, getPost, getPosts } from '@/lib/content'
import { postImage } from '@/lib/ogImage'

export const dynamic = 'force-static'
export const dynamicParams = false

type Params = { lang: string; topic: string; file: string }

/** /og/{lang}/{topic}/{slug}.png: social preview per post, in the post's language. */
export function generateStaticParams(): Params[] {
  return getLanguages().flatMap(l => getPosts(l.code).map(p => ({ lang: p.lang, topic: p.topic, file: `${p.slug}.png` })))
}

export async function GET(_: Request, { params }: { params: Promise<Params> }) {
  const { lang, topic, file } = await params
  const p = getPost(lang, topic, file.replace(/\.png$/, ''))
  return p ? postImage({ heading: p.title, topic: p.topicLabel, shape: p.shape, color: p.color }) : new Response('Not found', { status: 404 })
}
