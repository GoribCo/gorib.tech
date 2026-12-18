'use client'

import type { Sponsor } from '@/lib/sponsors'
import { pickLang } from '@/lib/pickLang'
import { asset } from '@/lib/url'
import { T } from './I18n'

/** One of the site's own ads: picture, title and text, all one link to the shop. */
export default function SponsorAd({ sponsor, lang, className = '' }: { sponsor: Sponsor; lang: string; className?: string }) {
  const code = pickLang(sponsor.text, lang)
  const s = sponsor.text[code]
  return (
    <aside className={`no-print ${className}`}>
      <p className="mb-2 flex flex-wrap gap-x-4 text-sm text-dim"><strong><T k="ad.label" /></strong><span><T k="ad.earn" /></span></p>
      {/* rel="sponsored": Google asks for it on paid links. Without "noreferrer", so the shop sees which site sent the reader. */}
      <a href={s.url} target="_blank" rel="sponsored noopener" lang={code} className="group grid items-center gap-x-6 gap-y-3 text-ink no-underline sm:grid-cols-[2fr_3fr]">
        <img src={asset(s.image)} alt="" loading="lazy" className="aspect-video w-full rounded-md border-0 bg-soft object-contain" />
        <span>
          <strong className="block text-xl leading-snug underline-offset-4 group-hover:underline">{s.title}</strong>
          {s.description && <span className="mt-1.5 block">{s.description}</span>}
          <span className="mt-1.5 block text-link underline underline-offset-4" lang="en">{new URL(s.url).hostname.replace(/^www\./, '')}</span>
        </span>
      </a>
    </aside>
  )
}
