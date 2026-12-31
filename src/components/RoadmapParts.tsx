'use client'

import Link from 'next/link'
import type { Roadmap, RoadmapPart } from '@/lib/types'
import { pickLang } from '@/lib/pickLang'
import { useRead } from '@/lib/readState'
import { T, useI18n } from './I18n'
import Certificate from './Certificate'
import DownloadRoadmap from './DownloadRoadmap'
import ReadToggle from './ReadToggle'
import Stitch from './Stitch'

const versionIn = (p: RoadmapPart, lang: string) => p.item && (p.item.versions.find(v => v.lang === lang) ?? p.item.post)

/** Level, size and the reader's progress, with a link to the next unread part. */
export function RoadmapProgress({ s }: { s: Roadmap }) {
  const { locale } = useI18n()
  const { read } = useRead()
  const published = s.stages.flatMap(x => x.parts).filter(p => p.item)
  const done = published.filter(p => read.has(p.key)).length
  const next = published.find(p => !read.has(p.key))
  const minutes = published.reduce((sum, p) => sum + (versionIn(p, locale)?.minutes ?? 0), 0)
  return (
    <div className="mb-8 max-w-2xl">
      <p className="flex flex-wrap gap-x-5 gap-y-1 text-dim">
        {s.level && <span><T k={`level.${s.level}`} /></span>}
        <span><T k="count.parts" n={s.total} /></span>
        {published.length < s.total && <span><T k="roadmap.published" n={published.length} /></span>}
        {minutes > 0 && <span><T k="roadmap.readTime" n={minutes} /></span>}
      </p>
      {published.length > 0 && <>
        <Stitch done={done} total={s.total} className="mt-4" />
        <p className="mt-2 text-dim"><T k="roadmap.progress" done={done} total={s.total} /></p>
        {next
          ? <Link href={versionIn(next, locale)!.url} className="mt-4 inline-flex min-h-11 items-center rounded-md bg-fill px-5 font-bold text-white hover:opacity-90">
              {next.n === 1 ? <T k="roadmap.start" /> : <T k="roadmap.continue" n={next.n} />}
            </Link>
          : <p className="mt-4 font-bold"><T k="roadmap.done" /></p>}
        {/* Only for a whole roadmap: not while parts are still planned */}
        {done === s.total && <Certificate title={s.text[pickLang(s.text, locale)].title} lang={locale} parts={s.total} />}
        <DownloadRoadmap pages={[`/roadmaps/${s.slug}/`, ...published.map(p => versionIn(p, locale)!.url)]} />
      </>}
    </div>
  )
}

/**
 * The parts by stage, numbered. A running stitch joins them; it turns red below each part the reader marked as read.
 * Planned parts (and drafts) show as "Coming soon".
 */
export default function RoadmapParts({ s }: { s: Roadmap }) {
  const { locale, num } = useI18n()
  const { read } = useRead()
  return (
    <div className="max-w-2xl">
      {s.stages.map((stage, i) => {
        const sl = pickLang(stage.titles, locale)
        return (
          <section key={i} className="mt-10 first:mt-0">
            {stage.titles[sl] && <h2 lang={sl} className="mb-5 text-2xl font-bold">{stage.titles[sl]}</h2>}
            <ol>
              {stage.parts.map((p, j) => {
                const v = versionIn(p, locale)
                const done = !!v && read.has(p.key)
                const tl = pickLang(p.titles, locale)
                const id = `part-${p.n}`
                return (
                  <li key={p.n} className="relative grid grid-cols-[2.75rem_1fr] gap-x-4 pb-7 last:pb-0">
                    {j < stage.parts.length - 1 && (
                      <span aria-hidden className="absolute start-[1.25rem] top-12 bottom-1">
                        <span className="stitch-v block h-full text-line" />
                        <span className={`stitch-v sew absolute inset-x-0 top-0 text-thread ${done ? 'h-full' : 'h-0'}`} />
                      </span>
                    )}
                    <span aria-hidden className={`flex size-11 items-center justify-center rounded-full border-2 font-bold transition-colors duration-300
                      ${done ? 'border-thread bg-thread text-page' : v ? 'border-line' : 'border-dashed border-line text-dim'}`}>
                      {num(p.n)}
                    </span>
                    <div className="min-w-0 pt-2">
                      {v ? (
                        <Link id={id} href={v.url} lang={v.lang} className="text-lg font-bold leading-snug underline-offset-4 hover:underline">
                          <span className="sr-only">{num(p.n)}. </span>{v.title}
                        </Link>
                      ) : (
                        <p lang={tl} className="text-lg font-bold leading-snug text-dim"><span className="sr-only">{num(p.n)}. </span>{p.titles[tl]}</p>
                      )}
                      <p className="mt-1 flex flex-wrap items-center gap-x-4 text-dim">
                        {v ? <>
                          {v.level && <span><T k={`level.${v.level}`} /></span>}
                          <span><T k="card.min" n={v.minutes} /></span>
                          <ReadToggle id={p.key} small describedBy={id} />
                        </> : <span><T k="roadmap.comingSoon" /></span>}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ol>
          </section>
        )
      })}
    </div>
  )
}
