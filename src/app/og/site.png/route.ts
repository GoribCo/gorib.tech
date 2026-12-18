import { siteImage } from '@/lib/ogImage'
import { getLanguages, uiText } from '@/lib/content'

export const dynamic = 'force-static'

// Plain route (not opengraph-image.tsx) so the file ends in .png for GitHub Pages and the URL respects basePath
export function GET() {
  return siteImage(uiText('en', 'site.tagline'), getLanguages().filter(l => l.code !== 'en').map(l => l.nativeName))
}
