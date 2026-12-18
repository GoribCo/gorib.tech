'use client'

import { asset } from '@/lib/url'
import { useI18n } from './I18n'

/** A search field that opens the Search page with its results. */
export default function SearchBox() {
  const { t } = useI18n()
  return (
    <form action={asset('/search/')} role="search" className="flex max-w-2xl gap-2">
      <input type="search" name="q" required placeholder={t('search.placeholder')} aria-label={t('search.title')}
        className="min-w-0 flex-1 rounded-md border border-dim bg-page px-4 py-2.5 placeholder:text-dim" />
      <button className="rounded-md bg-fill px-5 font-bold text-white hover:opacity-90">{t('nav.search')}</button>
    </form>
  )
}
