import { siteImage } from '@/lib/ogImage'
import { getUiDictionaries, uiText } from '@/lib/content'

export const dynamic = 'force-static'

// Plain route (not opengraph-image.tsx) so the file ends in .png for GitHub Pages and the URL respects basePath
export function GET() {
  return siteImage(Object.keys(getUiDictionaries()).map(l => uiText(l, 'site.tagline')))
}
