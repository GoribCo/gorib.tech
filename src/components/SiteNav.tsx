'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import SettingsMenu from './SettingsMenu'
import { TopicIcon } from './TopicCover'
import { useI18n } from './I18n'
import { asset } from '@/lib/url'
import type { Language, Topic } from '@/lib/types'

// Menus are built at build time from the content folders (see layout.tsx);
// these components only pick the current language/topic from the URL.
function useSegments() {
  const [, lang = '', topic = ''] = usePathname().split('/')
  return { lang, topic }
}

const icons = {
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
  posts: <><path d="M5 3h10l4 4v14H5z" /><path d="M9 11h6M9 15h6" /></>,
  series: <><circle cx="6" cy="5" r="2.5" /><circle cx="18" cy="12" r="2.5" /><circle cx="6" cy="19" r="2.5" /><path d="M8.5 5H12a3 3 0 0 1 3 3v1M15 15v1a3 3 0 0 1-3 3H8.5" strokeDasharray="2.5 3.5" /></>,
  topics: <><path d="M12 3 16.5 7.5 12 12 7.5 7.5Z" /><circle cx="7" cy="16.5" r="3.5" /><path d="M14 13.5h6.5v6.5H14z" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  about: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8v.01" /></>,
  contact: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 7 8.5 6 8.5-6" /></>,
  faq: <><path d="M4 4h16v13H10l-5 4v-4H4z" /><path d="M9.8 8.6a2.3 2.3 0 1 1 3 2.2c-.6.2-.8.6-.8 1.2M12 14.2v.01" /></>,
  terms: <><path d="M6 3h12v18H6z" /><path d="M9 8h6M9 12h6M9 16h3" /></>,
  privacy: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7.5a4 4 0 0 1 8 0V11" /></>,
}

const Icon = ({ name, size = 20 }: { name: keyof typeof icons; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
    {icons[name]}
  </svg>
)

export function TopNav({ siteName }: { siteName: string }) {
  const { t } = useI18n()
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-page pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4">
        <Link href="/" className="me-auto flex items-center gap-2.5" aria-label={t('nav.homeAria', { name: siteName })}>
          <img src={asset('/logo.svg')} alt="" width="32" height="32" />
          <span className="text-xl font-bold">{siteName}</span>
        </Link>
        <Link href="/search/" aria-label={t('nav.search')} className="hidden h-10 w-10 items-center justify-center rounded-md hover:bg-soft lg:flex">
          <Icon name="search" />
        </Link>
        <SettingsMenu />
      </div>
    </header>
  )
}

// Fixed site menu (desktop sidebar + mobile "Menu" sheet). Groups are separated by a divider.
const MENU: [string, keyof typeof icons, string][][] = [
  [['/', 'home', 'nav.home'], ['/posts/', 'posts', 'menu.posts'], ['/series/', 'series', 'menu.series'], ['/topics/', 'topics', 'menu.topics']],
  [['/about/', 'about', 'menu.about'], ['/contact/', 'contact', 'menu.contact']],
  [['/faq/', 'faq', 'menu.faq'], ['/terms/', 'terms', 'menu.terms'], ['/privacy/', 'privacy', 'menu.privacy']],
]

// Already in the mobile bottom bar, so left out of the Menu sheet
const IN_BOTTOM_BAR = ['/', '/posts/', '/series/']

/** Posts is the site's main section: /posts/ and every /{lang}/… page. */
function usePostsActive(languages: Language[]) {
  const pathname = usePathname()
  const { lang } = useSegments()
  return pathname.startsWith('/posts/') || languages.some(l => l.code === lang)
}

/** `contact`: false hides the Contact page while site.md has no email or links. `sheet`: the mobile menu. */
type MenuProps = { languages: Language[]; postCount: number; contact: boolean }

function MenuList({ languages, postCount, contact, onPick, sheet }: MenuProps & { onPick?: () => void; sheet?: boolean }) {
  const pathname = usePathname()
  const { t, num } = useI18n()
  const postsActive = usePostsActive(languages)
  const active = (href: string) => (href === '/' ? pathname === '/' : href === '/posts/' ? postsActive : pathname.startsWith(href))
  const groups = MENU.map(g => g.filter(([href]) => (contact || href !== '/contact/') && (!sheet || !IN_BOTTOM_BAR.includes(href)))).filter(g => g.length)

  return groups.map((group, i) => (
    <div key={i} className={`flex flex-col gap-1 ${i ? 'mt-3 border-t border-line pt-3' : ''}`}>
      {group.map(([href, icon, key]) => (
        <Link key={href} href={href} onClick={onPick} aria-current={active(href) ? 'page' : undefined}
          className={`flex min-h-11 items-center gap-3 rounded-md px-3 ${active(href) ? 'bg-soft font-bold' : 'hover:bg-soft'}`}>
          <Icon name={icon} />
          <span className="flex-1 truncate">{t(key)}</span>
          {!sheet && href === '/posts/' && <span className="font-normal text-dim">{num(postCount)}</span>}
        </Link>
      ))}
    </div>
  ))
}

/** Desktop: always-visible left sidebar with the site menu. */
export function SiteMenu(props: MenuProps) {
  const { t } = useI18n()
  return (
    <nav aria-label={t('nav.menu')} className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-56 shrink-0 flex-col overflow-y-auto border-e border-line py-6 pe-3 ps-1 lg:flex">
      <MenuList {...props} />
    </nav>
  )
}

type NavItem = { href: string; label: string; lang?: string; icon?: React.ReactNode; current: boolean }

/** A button with the current choice that opens the list of all of them. The links are always in the HTML, for search engines. */
function NavDropdown({ label, value, lang, items }: { label: string; value: string; lang?: string; items: NavItem[] }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLElement>(null)
  const pathname = usePathname()
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const outside = (e: Event) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      ref.current?.querySelector('button')?.focus()
    }
    document.addEventListener('mousedown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  return (
    <nav ref={ref} aria-label={label} className="min-w-0 sm:relative">
      <button type="button" aria-expanded={open} aria-label={`${label}: ${value}`} onClick={() => setOpen(o => !o)}
        className={`flex min-h-10 max-w-full items-center gap-1.5 rounded-md px-3 hover:bg-soft ${open ? 'bg-soft' : ''}`}>
        <span lang={lang} className="truncate font-bold">{value}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {/* Phones: as wide as the bar. Wider screens: under its button. */}
      <ul hidden={!open} className="absolute inset-x-4 top-full z-30 mt-1 max-h-[60dvh] overflow-y-auto rounded-md border border-line bg-page p-1.5 shadow-lg sm:inset-x-auto sm:start-0 sm:w-64">
        {items.map(i => (
          <li key={i.href}>
            <Link href={i.href} lang={i.lang} aria-current={i.current ? 'true' : undefined} onClick={() => setOpen(false)}
              className={`flex min-h-10 items-center gap-2.5 rounded px-3 hover:bg-soft ${i.current ? 'bg-soft font-bold' : ''}`}>
              {i.icon}{i.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/**
 * Bar above the content on /{lang}/… pages: the reading language and the topic, each a menu, so the bar stays
 * the same size however many there are. Switching the language keeps the topic when the other language has it.
 */
export function TopicBar({ languages, menus }: { languages: Language[]; menus: Record<string, Topic[]> }) {
  const { lang, topic } = useSegments()
  const { t } = useI18n()
  const language = languages.find(l => l.code === lang)
  if (!language) return null
  const topics = menus[lang] ?? []
  const hrefIn = (code: string) => (topic && menus[code]?.some(g => g.slug === topic) ? `/${code}/${topic}/` : `/${code}/`)
  const all = `${t('feed.contentTypes')}: ${t('feed.all')}`
  const current = topics.find(g => g.slug === topic)
  return (
    <div className="relative flex items-center gap-1 border-b border-line px-1 py-1.5 sm:px-3">
      {languages.length > 1 && (
        <NavDropdown label={t('nav.languages')} value={language.nativeName} lang={lang}
          items={languages.map(l => ({ href: hrefIn(l.code), label: l.nativeName, lang: l.code, current: l.code === lang }))} />
      )}
      <NavDropdown label={t('feed.contentTypes')} value={current?.label ?? all} lang={current && lang}
        items={[{ href: `/${lang}/`, label: all, current: !topic },
          ...topics.map(g => ({ href: `/${lang}/${g.slug}/`, label: g.label, lang, icon: <TopicIcon {...g} />, current: g.slug === topic }))]} />
    </div>
  )
}

/** Mobile/tablet bottom bar: Home, Series, Posts (raised centre), Search, Menu (sheet). */
export function BottomNav(props: MenuProps) {
  const pathname = usePathname()
  const { lang } = useSegments()
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])
  const postsActive = usePostsActive(props.languages)
  const { t } = useI18n()
  const tab = (active: boolean) =>
    `flex min-w-0 flex-1 flex-col items-center gap-0.5 pb-1.5 pt-2 text-[13px] leading-tight ${active ? 'font-bold' : 'text-dim'}`

  return (
    <div className="lg:hidden">
      {/* Always mounted so the sheet can slide out as well as in; `inert` keeps it out of reach while closed */}
      <button type="button" aria-label={t('nav.close')} tabIndex={-1} aria-hidden={!open} onClick={() => setOpen(false)}
        className={`fixed inset-0 z-40 bg-black/50 transition-opacity duration-200 ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`} />
      <div role="dialog" aria-label={t('nav.menu')} inert={!open}
        className={`fixed inset-x-0 bottom-0 z-50 max-h-[75dvh] overflow-y-auto rounded-t-lg bg-page p-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] transition-[translate,visibility] duration-200 ease-out ${
          open ? 'translate-y-0' : 'invisible translate-y-full'}`}>
        <MenuList {...props} onPick={() => setOpen(false)} sheet />
      </div>

      <nav aria-label={t('nav.menu')} className="fixed inset-x-0 bottom-0 z-50 flex border-t border-line bg-page pb-[env(safe-area-inset-bottom)]">
        <Link href="/" className={tab(pathname === '/' && !open)}><Icon name="home" size={24} />{t('nav.home')}</Link>
        <Link href="/series/" className={tab(lang === 'series' && !open)}><Icon name="series" size={24} />{t('menu.series')}</Link>
        <Link href="/posts/" aria-current={postsActive ? 'page' : undefined} className={`${tab(postsActive && !open)} !pt-0`}>
          <span className="-mt-4 flex h-12 w-12 items-center justify-center rounded-lg bg-cloth text-white ring-4 ring-page"><Icon name="posts" size={26} /></span>
          {t('menu.posts')}
        </Link>
        <Link href="/search/" className={tab(lang === 'search' && !open)}><Icon name="search" size={24} />{t('nav.search')}</Link>
        <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className={tab(open)}><Icon name="menu" size={24} />{t('nav.menu')}</button>
      </nav>
    </div>
  )
}
