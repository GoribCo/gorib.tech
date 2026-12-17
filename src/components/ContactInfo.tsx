import { getSite } from '@/lib/content'
import { T } from './I18n'

const card = 'rounded-2xl bg-white dark:bg-gray-800/60 p-5 ring-1 ring-gray-200 dark:ring-gray-700 hover:ring-indigo-400'
const label = 'text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400'

/** Contact page: email and Instagram from contents/site.md; empty ones are left out. */
export default function ContactInfo() {
  const { email, instagram, instagramHandle } = getSite()
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {email && (
        <a href={`mailto:${email}`} className={card}>
          <p className={label}>✉️ <T k="contact.email" /></p>
          <p className="mt-1 break-all font-semibold text-indigo-600 dark:text-indigo-400">{email}</p>
        </a>
      )}
      {instagram && (
        <a href={instagram} target="_blank" rel="noopener" className={card}>
          <p className={label}>📸 Instagram</p>
          <p className="mt-1 font-semibold text-indigo-600 dark:text-indigo-400">{instagramHandle}</p>
        </a>
      )}
    </div>
  )
}
