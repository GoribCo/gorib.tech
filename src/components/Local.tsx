'use client'

import { useI18n } from './I18n'
import { pickLang } from '@/lib/pickLang'

/**
 * Content that exists in several languages on one address (titles, text pages, author and roadmap text):
 * shows the version in the visitor's site language. `v` = { en: …, bn: … }.
 */
export default function Local({ v, as: Tag = 'span' }: { v: Record<string, React.ReactNode>; as?: 'span' | 'div' }) {
  const lang = pickLang(v, useI18n().locale)
  return <Tag lang={lang}>{v[lang]}</Tag>
}
