'use client'

import { useId, useState } from 'react'

export type Question = { question: React.ReactNode; options: { right: boolean; text: React.ReactNode }[]; why: React.ReactNode }
/** Text in the language of the post, like the questions. `score` has {n} and {total}. */
export type QuizLabels = { right: string; wrong: string; rightAnswer: string; yourAnswer: string; score: string; again: string }

const MARK = { right: 'm5 12.5 4.5 4.5L19 7.5', wrong: 'M6 6l12 12M18 6 6 18' }

/** Multiple-choice questions. One try each: then the right option, the reader's own and the reason are shown. Nothing is stored. */
export default function Quiz({ questions, labels, lang }: { questions: Question[]; labels: QuizLabels; lang: string }) {
  const id = useId()
  const [picks, setPicks] = useState<Record<number, number>>({})
  const answered = Object.keys(picks).length
  const right = questions.filter((q, i) => q.options[picks[i]]?.right).length
  const num = (n: number) => n.toLocaleString(lang)
  return (
    <div className="quiz">
      {questions.map((q, i) => {
        const pick = picks[i]
        const done = pick !== undefined
        return (
          <div key={i} role="group" aria-labelledby={`${id}${i}`} className="border-t border-line py-5">
            <p id={`${id}${i}`} className="font-bold">{q.question}</p>
            <div className="grid gap-2">
              {q.options.map((o, j) => {
                const mark = !done ? null : o.right ? 'right' : j === pick ? 'wrong' : null
                return (
                  // aria-disabled, not disabled: the keyboard focus stays where the reader was
                  <button key={j} type="button" aria-disabled={done} onClick={() => setPicks(p => (i in p ? p : { ...p, [i]: j }))}
                    className={`flex min-h-11 w-full items-start gap-3 rounded-md border px-4 py-2 text-start ${
                      mark === 'right' ? 'border-leaf bg-soft font-bold' : mark === 'wrong' ? 'border-ink bg-soft' : done ? 'border-line text-dim' : 'border-line hover:border-link'} ${done ? 'cursor-default' : ''}`}>
                    <span className="min-w-0 flex-1">{o.text}</span>
                    {mark && <>
                      <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`mt-1 shrink-0 ${mark === 'right' ? 'text-leaf' : ''}`}><path d={MARK[mark]} /></svg>
                      <span className="sr-only">{mark === 'right' ? labels.rightAnswer : labels.yourAnswer}</span>
                    </>}
                  </button>
                )
              })}
            </div>
            <div role="status">
              {done && <div className="mt-3 [&>p:last-child]:mb-0"><p className="mb-1 font-bold">{q.options[pick].right ? labels.right : labels.wrong}</p>{q.why}</div>}
            </div>
          </div>
        )
      })}
      <div role="status" className="border-t border-line">
        {answered === questions.length && (
          <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <strong>{labels.score.replace('{n}', num(right)).replace('{total}', num(questions.length))}</strong>
            <button type="button" onClick={() => setPicks({})} className="min-h-10 rounded-md border border-line px-4 hover:border-link">{labels.again}</button>
          </p>
        )}
      </div>
    </div>
  )
}
