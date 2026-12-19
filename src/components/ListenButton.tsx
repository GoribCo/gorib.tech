'use client'

import { useEffect, useRef, useState } from 'react'
import { useI18n } from './I18n'

type Chunk = { el: Element; text: string }

/** What is read: headings, paragraphs, lists and callouts. Not code, tables, diagrams, ads or the questions. */
function chunksOf(root: Element): Chunk[] {
  const blocks = [...root.children].flatMap(el => {
    if (el.matches('.wide, .code, pre, figure, .quiz, .question, .ad, .no-print, hr') || el.nextElementSibling?.matches('.quiz, .question') && el.matches('h2')) return []
    if (el.matches('ul, ol')) return [...el.children]
    if (el.matches('blockquote, .callout')) return [...el.children].flatMap(c => (c.matches('ul, ol') ? [...c.children] : c.matches('p') ? [c] : []))
    return el.matches('h2, h3, p') ? [el] : []
  })
  // Some browsers stop in the middle of a long text, so it goes to the voice in pieces of a few sentences
  return blocks.flatMap(el => {
    const pieces: string[] = []
    for (const s of (el.textContent ?? '').trim().split(/(?<=[.!?।:])\s+/)) {
      const last = pieces.at(-1)
      if (last && last.length + s.length < 220) pieces[pieces.length - 1] = `${last} ${s}`
      else if (s) pieces.push(s)
    }
    return pieces.map(text => ({ el, text }))
  })
}

/** A voice on the device itself. Others send the text to a company's servers, which the Privacy page rules out. */
const voiceFor = (lang: string) => {
  const own = speechSynthesis.getVoices().filter(v => v.localService && v.lang.toLowerCase().replace('_', '-').split('-')[0] === lang)
  const region = { pt: 'br', en: 'us' }[lang]
  return own.find(v => v.default) ?? own.find(v => region && v.lang.toLowerCase().endsWith(region)) ?? own[0]
}

const RATES = [1, 1.25, 0.75]
const onScreen = (el: Element) => { const r = el.getBoundingClientRect(); return r.bottom > 80 && r.top < innerHeight - 160 }

/** Reads the post aloud with the voices of the device. Without a voice for the language there is no button. */
export default function ListenButton({ lang }: { lang: string }) {
  const { t, locale } = useI18n()
  const [available, setAvailable] = useState(false)
  const [state, setState] = useState<'off' | 'playing' | 'paused'>('off')
  const [rate, setRate] = useState(1)
  // `run` tells the events of a stopped reading from those of the current one; `u` keeps the utterance alive (Chrome drops it otherwise)
  const now = useRef<{ run: number; at: number; chunks: Chunk[]; u?: SpeechSynthesisUtterance }>({ run: 0, at: 0, chunks: [] })

  const mark = (el?: Element) => {
    document.querySelectorAll('[data-speaking]').forEach(e => e !== el && e.removeAttribute('data-speaking'))
    el?.setAttribute('data-speaking', '')
  }
  const silence = () => { now.current.run++; speechSynthesis.cancel() }

  useEffect(() => {
    if (!('speechSynthesis' in window)) return
    const check = () => setAvailable(!!voiceFor(lang))
    check()
    speechSynthesis.addEventListener?.('voiceschanged', check) // many browsers load the list later
    addEventListener('pagehide', silence)
    return () => {
      speechSynthesis.removeEventListener?.('voiceschanged', check)
      removeEventListener('pagehide', silence)
      silence()
      mark()
    }
  }, [lang])

  const stop = () => { silence(); mark(); now.current.at = 0; setState('off') }

  const speak = (speed: number) => {
    const n = now.current
    const run = ++n.run
    const next = () => {
      const chunk = n.chunks[n.at]
      const voice = voiceFor(lang)
      if (!chunk || !voice) return stop()
      // Follow the voice down the page, unless the reader has scrolled away from it
      const before = document.querySelector('[data-speaking]')
      if (chunk.el !== before) {
        if (!onScreen(chunk.el) && (!before || onScreen(before))) chunk.el.scrollIntoView({ block: 'center' })
        mark(chunk.el)
      }
      const u = (n.u = new SpeechSynthesisUtterance(chunk.text))
      u.voice = voice
      u.lang = voice.lang
      u.rate = speed
      u.onend = () => { if (run === n.run) { n.at++; next() } }
      u.onerror = () => { if (run === n.run) stop() }
      speechSynthesis.speak(u)
    }
    next()
  }

  const play = () => {
    const root = document.querySelector('.reader')
    if (!root) return
    if (state === 'off') { now.current.chunks = chunksOf(root); now.current.at = 0 }
    speechSynthesis.cancel()
    setState('playing')
    speak(rate)
  }
  // speechSynthesis.pause() does not work on Android: stop, and later start this piece again
  const pause = () => { silence(); setState('paused') }
  const changeRate = () => {
    const r = RATES[(RATES.indexOf(rate) + 1) % RATES.length]
    setRate(r)
    if (state === 'playing') { speechSynthesis.cancel(); speak(r) }
  }

  if (!available) return null
  const button = 'min-h-10 rounded-md border border-line px-3 hover:border-link'
  return (
    <>
      <button type="button" onClick={state === 'off' ? play : stop} className="no-print inline-flex items-center gap-1.5 text-link underline-offset-4 hover:underline">
        <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /></svg>
        {t(state === 'off' ? 'listen.start' : 'listen.stop')}
      </button>
      {state !== 'off' && (
        <div role="region" aria-label={t('listen.start')} lang={locale}
          className="listen-bar slide-up no-print fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-sm items-center gap-2 rounded-lg border border-line bg-page p-2 shadow-xl lg:bottom-4">
          <button type="button" onClick={state === 'playing' ? pause : play} className="min-h-10 flex-1 rounded-md bg-fill px-3 font-bold text-white">{t(state === 'playing' ? 'listen.pause' : 'listen.resume')}</button>
          <button type="button" onClick={changeRate} aria-label={`${t('listen.speed')}: ${rate}×`} className={button}>{rate.toLocaleString(locale)}×</button>
          <button type="button" onClick={stop} className={button}>{t('listen.stop')}</button>
        </div>
      )}
    </>
  )
}
