'use client'

import { useState } from 'react'
import type { Level, Localized, RoadmapSummary } from '@/lib/types'
import { pickLang } from '@/lib/pickLang'
import { T, useI18n } from './I18n'
import RoadmapCard from './RoadmapCard'

const LEVELS: Level[] = ['beginner', 'intermediate', 'advanced']

/**
 * "Where do I start?": the reader's goal, then (only if several roadmaps fit) how much they know → the roadmap that fits best.
 * Goals are in contents/goals.json; a roadmap names its own with `goal:`. Only goals that have a roadmap are offered.
 */
export default function RoadmapFinder({ roadmaps, goals }: { roadmaps: RoadmapSummary[]; goals: Record<string, Localized<string>> }) {
  const { locale } = useI18n()
  const [goal, setGoal] = useState('')
  const [level, setLevel] = useState<Level | ''>('')
  const fitting = roadmaps.filter(s => s.goal === goal)
  const levels = LEVELS.filter(l => fitting.some(s => s.level === l))
  const ask = levels.length > 1
  const found = fitting.length > 0 && (!ask || level) ? fitting.filter(s => !ask || s.level === level) : []
  const option = (on: boolean) => `min-h-11 rounded-md border px-4 py-2 text-start ${on ? 'border-link bg-soft font-bold' : 'border-line hover:border-link'}`
  return (
    <section aria-labelledby="finder" className="mb-12 max-w-2xl border-b border-line pb-8">
      <h2 id="finder" className="text-2xl font-bold"><T k="finder.title" /></h2>
      <p id="finder-goal" className="mb-3 mt-2"><T k="finder.goal" /></p>
      <div role="group" aria-labelledby="finder-goal" className="grid gap-2 sm:grid-cols-2">
        {Object.entries(goals).filter(([id]) => roadmaps.some(s => s.goal === id)).map(([id, names]) => (
          <button key={id} type="button" lang={pickLang(names, locale)} aria-pressed={goal === id} onClick={() => { setGoal(id); setLevel('') }} className={option(goal === id)}>{names[pickLang(names, locale)]}</button>
        ))}
      </div>
      {ask && <div key={goal} className="rise">
        <p id="finder-level" className="mb-3 mt-6"><T k="finder.level" /></p>
        <div role="group" aria-labelledby="finder-level" className="grid gap-2 sm:grid-cols-3">
          {levels.map(l => <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(l)} className={option(level === l)}><T k={`finder.${l}`} /></button>)}
        </div>
      </div>}
      <div role="status">
        {found.length > 0 && <div key={`${goal} ${level}`} className="rise">
          <p className="mb-2 mt-6 font-bold text-thread"><T k="finder.result" /></p>
          {found.map(s => <RoadmapCard key={s.slug} s={s} />)}
        </div>}
      </div>
    </section>
  )
}
