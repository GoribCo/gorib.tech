import Link from 'next/link'
import type { SeriesPart } from '@/lib/types'
import type { SeriesPlace } from '@/lib/content'
import { pickLang } from '@/lib/pickLang'
import { T } from './I18n'
import ReadToggle from './ReadToggle'

const versionIn = (p: SeriesPart, lang: string) => p.item!.versions.find(v => v.lang === lang) ?? p.item!.post
const title = (pl: SeriesPlace, lang: string) => {
  const l = pickLang(pl.series.text, lang)
  return <Link href={`/series/${pl.series.slug}/`} lang={l} className="font-bold text-link underline underline-offset-4">{pl.series.text[l].title}</Link>
}

/** Under the post title: "Part 3 of 12" and the series, once for each series the post is in. */
export function SeriesLines({ places, lang }: { places: SeriesPlace[]; lang: string }) {
  return places.map(pl => (
    <p key={pl.series.slug} className="mt-2 flex flex-wrap gap-x-3">
      <span className="text-dim"><T k="series.part" n={pl.part.n} total={pl.series.total} /></span>
      {title(pl, lang)}
    </p>
  ))
}

function Neighbour({ part, lang, dir }: { part?: SeriesPart; lang: string; dir: 'previous' | 'next' }) {
  if (!part) return <span />
  const v = versionIn(part, lang)
  return (
    <Link href={v.url} className={`group ${dir === 'next' ? 'sm:text-end' : ''}`}>
      <span className={`flex gap-x-3 text-dim ${dir === 'next' ? 'sm:justify-end' : ''}`}><span><T k={`post.${dir}`} /></span><span><T k="series.partN" n={part.n} /></span></span>
      <span lang={v.lang} className="block text-lg font-bold underline-offset-4 group-hover:underline">{v.title}</span>
    </Link>
  )
}

/**
 * End of a post in a series: mark it as read, then the previous and next published parts (planned ones are skipped).
 * In several series, one compact block for each.
 */
export default function SeriesBox({ places, lang, id }: { places: SeriesPlace[]; lang: string; id: string }) {
  return (
    <section aria-label={places.map(p => p.series.text[pickLang(p.series.text, lang)].title).join(', ')} className="no-print mt-10 border-t border-line pt-5">
      <ReadToggle id={id} />
      {places.map(pl => (
        <div key={pl.series.slug} className="mt-6">
          <p className="flex flex-wrap gap-x-3">
            <span className="text-dim"><T k="series.part" n={pl.part.n} total={pl.series.total} /></span>
            {title(pl, lang)}
          </p>
          {(pl.prev || pl.next) && (
            <nav aria-label={pl.series.text[pickLang(pl.series.text, lang)].title}
              className={`mt-3 grid gap-4 sm:grid-cols-2 ${places.length > 1 ? 'text-[0.95em]' : ''}`}>
              <Neighbour part={pl.prev} lang={lang} dir="previous" />
              <Neighbour part={pl.next} lang={lang} dir="next" />
            </nav>
          )}
        </div>
      ))}
    </section>
  )
}
