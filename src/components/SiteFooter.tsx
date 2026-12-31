import Link from 'next/link'
import { T } from './I18n'
import { getSite } from '@/lib/content'
import { hasContact } from './ContactInfo'

const site = getSite()

const links = [
  ['/posts/', 'feed.allPosts'], ['/roadmaps/', 'menu.roadmaps'], ['/about/', 'menu.about'],
  ...(hasContact ? [['/contact/', 'menu.contact']] : []), ['/terms/', 'menu.terms'], ['/privacy/', 'menu.privacy'],
]
const link = 'text-dim hover:text-link'

export default function SiteFooter() {
  return (
    <footer className="no-print border-t border-line pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-8 pt-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
        <div>
          <p className="font-bold text-ink ">{site.name}</p>
          <p className="text-sm text-dim "><T k="site.tagline" /></p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {links.map(([href, key]) => <Link key={href} href={href} prefetch={false} className={link}><T k={key} /></Link>)}
          {Object.entries(site.links).map(([name, href]) => <a key={name} href={href} target="_blank" rel="noopener me" className={link}>{name}</a>)}
        </nav>
      </div>
      <p className="max-w-7xl mx-auto px-4 sm:px-6 mt-6 text-sm text-dim">© {new Date().getFullYear()} <a href="https://goribco.github.io/" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-link">GoribCo</a> · <a href="https://github.com/GoribCo/gorib.tech" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-link">GitHub</a></p>
    </footer>
  )
}
