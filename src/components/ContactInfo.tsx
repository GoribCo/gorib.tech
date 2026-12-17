import { getSite } from '@/lib/content'
import { T } from './I18n'

const site = getSite()

/** Without an email or a link in contents/site.md there is nothing to show: menus and the sitemap then leave Contact out. */
export const hasContact = !!(site.email || Object.keys(site.links).length)

const card = 'rounded-2xl bg-white dark:bg-gray-800/60 p-5 ring-1 ring-gray-200 dark:ring-gray-700 hover:ring-indigo-400'
const label = 'text-sm text-gray-500 dark:text-gray-400'
const value = 'mt-1 break-all font-semibold text-indigo-600 dark:text-indigo-400'

/** Contact page: email and links from contents/site.md. */
export default function ContactInfo() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {site.email && (
        <a href={`mailto:${site.email}`} className={card}>
          <p className={label}><T k="contact.email" /></p>
          <p className={value}>{site.email}</p>
        </a>
      )}
      {Object.entries(site.links).map(([name, href]) => (
        <a key={name} href={href} target="_blank" rel="noopener me" className={card}>
          <p className={label}>{name}</p>
          <p className={value}>{href.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')}</p>
        </a>
      ))}
    </div>
  )
}
