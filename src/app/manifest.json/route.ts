import { getSite } from '@/lib/content'
import config from '@/config'

export const dynamic = 'force-static'

/** Web app manifest; name/description come from contents/site.md. Icon paths are relative to this file (basePath-safe). */
export function GET() {
  const site = getSite()
  const icon = (src: string, size: number, purpose: string) => ({ src, sizes: `${size}x${size}`, type: 'image/png', purpose })
  return Response.json({
    name: site.title,
    short_name: site.shortName,
    description: site.description,
    start_url: './',
    scope: './',
    display: 'standalone',
    orientation: 'any',
    background_color: config.theme.colorLight,
    theme_color: config.theme.primary,
    categories: ['education'],
    lang: 'en',
    icons: [icon('./icon-192.png', 192, 'any'), icon('./icon-512.png', 512, 'any'), icon('./icon-maskable.png', 512, 'maskable')],
  })
}
