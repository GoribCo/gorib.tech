'use client'

import { useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Stitch from './Stitch'

export type Question = { question: React.ReactNode; options: { right: boolean; text: React.ReactNode }[]; why: React.ReactNode }
/** Text in the language of the post, like the questions. `question` and `score` have {n} and {total}. */
export type QuizLabels = { right: string; wrong: string; rightAnswer: string; yourAnswer: string; question: string; score: string; next: string; again: string }

const MARK = { right: 'm5 12.5 4.5 4.5L19 7.5', wrong: 'M6 6l12 12M18 6 6 18' }

/**
 * Multiple-choice questions, one at a time, so that the post does not get longer with each question.
 * One try each: then the right option, the reader's own and the reason are shown. Nothing is stored.
 */
export default function Quiz({ questions, labels, lang }: { questions: Question[]; labels: QuizLabels; lang: string }) {
  const id = useId()
  const [picks, setPicks] = useState<number[]>([]) // the option picked in each question so far
  const [at, setAt] = useState(0)
  const title = useRef<HTMLParagraphElement>(null)
  const { question, options, why } = questions[at]
  const pick = picks[at]
  const done = pick !== undefined
  const last = at === questions.length - 1
  const right = questions.filter((q, i) => q.options[picks[i]]?.right).length
  const fill = (text: string, n: number) => text.replace('{n}', n.toLocaleString(lang)).replace('{total}', questions.length.toLocaleString(lang))
  /** The button that was tapped goes away: continue at the question, which also brings it back on screen. */
  const goTo = (i: number) => {
    flushSync(() => { if (i === 0) setPicks([]); setAt(i) })
    title.current?.focus()
  }
  const button = 'min-h-11 rounded-md px-5 font-bold'
  return (
    <div className="quiz border-y border-line py-5">
      {questions.length > 1 && (
        <div className="mb-4">
          <p className="mb-2! text-dim">{fill(labels.question, at + 1)}</p>
          <Stitch done={picks.length} total={questions.length} />
        </div>
      )}
      {/* The key makes each question a new element, which rises into place */}
      <div key={at} role="group" aria-labelledby={id} className={at || picks.length ? 'rise' : ''}>
        <p ref={title} id={id} tabIndex={-1} className="scroll-mt-24 font-bold">{question}</p>
        <div className="grid gap-2">
          {options.map((o, j) => {
            const mark = !done ? null : o.right ? 'right' : j === pick ? 'wrong' : null
            return (
              // aria-disabled, not disabled: the keyboard focus stays where the reader was
              <button key={`${at} ${j}`} type="button" aria-disabled={done} onClick={() => setPicks(p => (p.length > at ? p : [...p, j]))}
                className={`flex min-h-11 w-full items-start gap-3 rounded-md border px-4 py-2 text-start ${
                  mark === 'right' ? 'border-leaf bg-soft font-bold' : mark === 'wrong' ? 'border-ink bg-soft' : done ? 'border-line text-dim' : 'border-line hover:border-link'} ${done ? 'cursor-default' : ''}`}>
                <span className="min-w-0 flex-1">{o.text}</span>
                {mark && <>
                  <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`draw mt-1 shrink-0 ${mark === 'right' ? 'text-leaf' : ''}`}><path pathLength={1} d={MARK[mark]} /></svg>
                  <span className="sr-only">{mark === 'right' ? labels.rightAnswer : labels.yourAnswer}</span>
                </>}
              </button>
            )
          })}
        </div>
      </div>
      <div role="status">
        {done && <div className="rise mt-3 [&>p:last-child]:mb-0"><p className="mb-1! font-bold">{options[pick].right ? labels.right : labels.wrong}</p>{why}</div>}
        {done && last && questions.length > 1 && <p className="mt-4 mb-0! text-lg font-bold">{fill(labels.score, right)}</p>}
      </div>
      {done && (last
        ? <button type="button" onClick={() => goTo(0)} className={`${button} mt-3 border border-line hover:border-link`}>{labels.again}</button>
        : <button type="button" onClick={() => goTo(at + 1)} className={`${button} mt-4 bg-fill text-white hover:opacity-90`}>{labels.next}</button>)}
    </div>
  )
}
