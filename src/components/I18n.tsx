'use client'

import { usePathname } from 'next/navigation'
import { asset } from '@/lib/url'
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

// Site (interface) language — separate from the language of a page's content.
// Dictionaries live in contents/ui/{code}.json; missing keys fall back to English.

export type Dict = Record<string, string | Record<string, string>>
type Vars = Record<string, string | number>

const RTL = ['ar', 'fa', 'he', 'ur']
const STORAGE_KEY = 'uiLang'

const Ctx = createContext({
  locale: 'en',
  locales: [] as { code: string; name: string }[],
  setLocale: (_: string) => {},
  t: (key: string, _vars?: Vars) => key,
  num: (n: number) => String(n),
  languageName: (code: string) => code, // in the site language: "Bangla", "ইংরেজি"
})

declare global { interface Window { __ui?: [string, Promise<Dict | null>] } }

const loading: Record<string, Promise<Dict>> = {}
/** Interface text from /ui/{code}.json. The script in <head> has already asked for the visitor's language. */
const load = (code: string) => (loading[code] ??= (async () => {
  const early = window.__ui?.[0] === code ? await window.__ui[1] : null
  if (early) return early
  const res = await fetch(asset(`/ui/${code}.json`))
  if (!res.ok) throw new Error(`${res.status}`)
  return res.json()
})().catch(e => { delete loading[code]; throw e }))

/** `english` is in every page. Another language is loaded, so that nobody downloads all of them. */
export function I18nProvider({ english, locales, children }: { english: Dict; locales: { code: string; name: string }[]; children: React.ReactNode }) {
  // Start in English so the first client render matches the static HTML, then switch
  const [{ locale, dict }, setShown] = useState({ locale: 'en', dict: english })
  const wanted = useRef('en')
  const show = useCallback((code: string) => {
    wanted.current = code
    if (code === 'en') setShown({ locale: code, dict: english })
    else load(code).then(d => wanted.current === code && setShown({ locale: code, dict: d })).catch(() => {}) // offline: stays as it is
  }, [english])

  useEffect(() => {
    const known = (l: string | null) => locales.some(x => x.code === l)
    let saved: string | null = null
    try { saved = localStorage.getItem(STORAGE_KEY) } catch {}
    show((known(saved) ? saved : navigator.languages?.map(l => l.slice(0, 2)).find(known)) ?? 'en')
  }, [locales, show])

  // <html lang> = the content language on /{lang}/… pages, else the site language
  const first = usePathname().split('/')[1]
  useEffect(() => {
    document.documentElement.dir = RTL.includes(locale) ? 'rtl' : 'ltr'
    document.documentElement.lang = locales.some(l => l.code === first) ? first : locale
  }, [locales, locale, first])

  const num = useCallback((n: number) => n.toLocaleString(locale), [locale])

  const setLocale = useCallback((code: string) => {
    show(code)
    try { localStorage.setItem(STORAGE_KEY, code) } catch {}
  }, [show])

  const languageName = useCallback((code: string) => {
    try { return new Intl.DisplayNames([locale], { type: 'language' }).of(code) ?? code } catch { return code }
  }, [locale])

  const t = useCallback((key: string, vars: Vars = {}) => {
    let entry = dict[key] ?? english[key] ?? key
    if (typeof entry === 'object') entry = entry[new Intl.PluralRules(locale).select(Number(vars.n))] ?? entry.other ?? key
    return entry.replace(/\{(\w+)\}/g, (m, v) => (v in vars ? (typeof vars[v] === 'number' ? num(vars[v]) : vars[v]) : m))
  }, [dict, english, locale, num])

  return <Ctx.Provider value={{ locale, locales, setLocale, t, num, languageName }}>{children}</Ctx.Provider>
}

export const useI18n = () => useContext(Ctx)

/** Translated text for server components: <T k="nav.home" /> or <T k="count.posts" n={3} /> */
export function T({ k, ...vars }: { k: string } & Vars) {
  return <>{useI18n().t(k, vars)}</>
}

/** Date in the site language, alone or inside interface text `k` with a {date}. */
export function LocaleDate({ date, k, opts = { day: 'numeric', month: 'short', year: 'numeric' } }:
  { date: string; k?: string; opts?: Intl.DateTimeFormatOptions }) {
  const { locale, t } = useI18n()
  if (!date) return null
  const text = new Date(date + 'T00:00:00').toLocaleDateString(locale, opts)
  return <time dateTime={date}>{k ? t(k, { date: text }) : text}</time>
}
