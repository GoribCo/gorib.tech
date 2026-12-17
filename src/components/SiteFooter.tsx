import Link from 'next/link'
import { T } from './I18n'
import { getSite } from '@/lib/content'
import { hasContact } from './ContactInfo'

const site = getSite()

const links = [
  ['/posts/', 'menu.posts'], ['/series/', 'menu.series'], ['/about/', 'menu.about'],
  ...(hasContact ? [['/contact/', 'menu.contact']] : []), ['/terms/', 'menu.terms'], ['/privacy/', 'menu.privacy'],
]
const link = 'text-gray-600 dark:text-gray-300 hover:text-indigo-600'

export default function SiteFooter() {
  return (
    <footer className="border-t border-gray-200 dark:border-gray-800 pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-8 pt-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
        <div>
          <p className="font-bold text-gray-900 dark:text-white">{site.name}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400"><T k="site.tagline" /></p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {links.map(([href, key]) => <Link key={href} href={href} className={link}><T k={key} /></Link>)}
          {Object.entries(site.links).map(([name, href]) => <a key={name} href={href} target="_blank" rel="noopener me" className={link}>{name}</a>)}
        </nav>
      </div>
    </footer>
  )
}
