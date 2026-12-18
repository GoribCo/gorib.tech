import { getMedia, readMedia } from '@/lib/content'
import { orPlaceholder } from '@/lib/staticParams'

export const dynamic = 'force-static'
export const dynamicParams = false

type Params = { path: string[] }

const TYPES: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', avif: 'image/avif', gif: 'image/gif', svg: 'image/svg+xml' }

/** /media/{path}: pictures that lie beside their text in contents/, such as /media/posts/{topic}/{slug}/{file}. */
export function generateStaticParams(): Params[] {
  return orPlaceholder(getMedia().map(file => ({ path: file.split('/') })), { path: ['none.txt'] })
}

export async function GET(_: Request, { params }: { params: Promise<Params> }) {
  const file = (await params).path.join('/')
  if (!getMedia().includes(file)) return new Response('No pictures\n', { headers: { 'Content-Type': 'text/plain' } }) // the placeholder
  return new Response(new Uint8Array(readMedia(file)), { headers: { 'Content-Type': TYPES[file.split('.').pop()!.toLowerCase()] ?? 'application/octet-stream' } })
}
