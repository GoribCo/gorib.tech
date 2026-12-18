'use client'

import { usePathname } from 'next/navigation'
import { createContext, useCallback, useContext, useEffect, useState } from 'react'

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

export function I18nProvider({ dicts, children }: { dicts: Record<string, Dict>; children: React.ReactNode }) {
  // Start in English so the first client render matches the static HTML, then switch
  const [locale, setLocaleState] = useState('en')

  useEffect(() => {
    let saved: string | null = null
    try { saved = localStorage.getItem(STORAGE_KEY) } catch {}
    const browser = navigator.languages?.map(l => l.slice(0, 2)).find(l => dicts[l])
    setLocaleState(saved && dicts[saved] ? saved : browser ?? 'en')
  }, [dicts])

  // <html lang> = the content language on /{lang}/… pages, else the site language
  const first = usePathname().split('/')[1]
  useEffect(() => {
    document.documentElement.dir = RTL.includes(locale) ? 'rtl' : 'ltr'
    document.documentElement.lang = dicts[first] ? first : locale
  }, [dicts, locale, first])

  const num = useCallback((n: number) => n.toLocaleString(locale), [locale])

  const setLocale = useCallback((code: string) => {
    setLocaleState(code)
    try { localStorage.setItem(STORAGE_KEY, code) } catch {}
  }, [])

  const languageName = useCallback((code: string) => {
    try { return new Intl.DisplayNames([locale], { type: 'language' }).of(code) ?? code } catch { return code }
  }, [locale])

  const t = useCallback((key: string, vars: Vars = {}) => {
    let entry = dicts[locale]?.[key] ?? dicts.en?.[key] ?? key
    if (typeof entry === 'object') entry = entry[new Intl.PluralRules(locale).select(Number(vars.n))] ?? entry.other ?? key
    return entry.replace(/\{(\w+)\}/g, (m, v) => (v in vars ? (typeof vars[v] === 'number' ? num(vars[v]) : vars[v]) : m))
  }, [dicts, locale, num])

  const locales = Object.entries(dicts).map(([code, d]) => ({ code, name: String(d._name ?? code) }))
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
