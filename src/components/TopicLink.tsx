'use client'

import Link from 'next/link'
import { pickLang } from '@/lib/pickLang'
import { useI18n } from './I18n'

/** A topic's name, linked to its page in the reader's language, or in English when that language has no posts yet. */
export default function TopicLink({ slug, names, languages, className }: { slug: string; names: Record<string, string>; languages: string[]; className?: string }) {
  const { locale } = useI18n()
  const lang = languages.includes(locale) ? locale : languages.includes('en') ? 'en' : languages[0]
  const shown = pickLang(names, locale)
  return <Link href={`/${lang}/${slug}/`} lang={shown} prefetch={false} className={className}>{names[shown]}</Link>
}
