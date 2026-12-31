import type { Metadata, Viewport } from 'next'
import { Hind, Hind_Siliguri } from 'next/font/google'
import NavProgress from '@/components/NavProgress'
import './globals.css'
import ThemeProvider from '@/components/ThemeProvider'
import { TopNav, SiteMenu, TopicBar, BottomNav } from '@/components/SiteNav'
import { getAllPosts, getAllRoadmaps, getAllTopics, getSite, getTopics, getLanguages, getUiDictionaries, groupTranslations } from '@/lib/content'
import { I18nProvider, T } from '@/components/I18n'
import ServiceWorkerRegistrar from '@/components/ServiceWorkerRegistrar'
import GoogleAnalytics from '@/components/GoogleAnalytics'
import AdSenseScript from '@/components/AdSenseScript'
import InstallBanner from '@/components/InstallBanner'
import config from '@/config'
import { adsOn } from '@/lib/ads'
import JsonLd from '@/components/JsonLd'
import SiteFooter from '@/components/SiteFooter'
import { getGlossary } from '@/lib/glossary'
import { hasContact } from '@/components/ContactInfo'
import { absUrl, asset } from '@/lib/url'

const site = getSite()

// Latin and Bangla in one family; Hind (same designer) adds Devanagari for Hindi. Only the Latin file is preloaded:
// browsers fetch the Bangla or Hindi file when a page has those letters.
const hind = Hind_Siliguri({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-hind',
  display: 'swap',
})
const hindDeva = Hind({
  subsets: ['devanagari'],
  weight: ['400', '700'],
  variable: '--font-hind-deva',
  display: 'swap',
  preload: false,
})

export const metadata: Metadata = {
  metadataBase: new URL(config.url.site),
  title: {
    default: site.title,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  keywords: site.keywords,
  authors: [{ name: site.name }],
  creator: site.name,
  openGraph: {
    title: site.title,
    description: site.description,
    siteName: site.name,
    locale: 'en_US',
    type: 'website',
    images: [{ url: '/og/site.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image', // title, description and picture come from each page's openGraph
  },
  alternates: {
    canonical: config.url.site,
  },
  ...(site.googleVerification && { verification: { google: site.googleVerification } }),
  // AdSense finds the site by this tag; the ad script itself loads after the page (see the body)
  ...(adsOn && { other: { 'google-adsense-account': config.ads.client } }),
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover', // lets the bars use the iPhone safe areas
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: config.theme.colorLight },
    { media: '(prefers-color-scheme: dark)', color: config.theme.colorDark },
  ],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const languages = getLanguages()
  const dicts = getUiDictionaries()
  const menus = Object.fromEntries(languages.map(l => [l.code, getTopics(l.code)]))
  const counts = { '/posts/': groupTranslations(getAllPosts()).length, '/roadmaps/': getAllRoadmaps().length, '/topics/': getAllTopics().length, '/glossary/': getGlossary('en').length }
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <link rel="manifest" href={asset('/manifest.json')} />
        {/* One RSS feed per language: /{lang}/feed.xml */}
        {languages.map(l => (
          <link key={l.code} rel="alternate" type="application/rss+xml" hrefLang={l.code} title={`${site.name}: ${l.nativeName}`} href={asset(`/${l.code}/feed.xml`)} />
        ))}

        {/* Apple PWA — enables "Add to Home Screen" via Safari on iOS */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content={site.name} />
        <link rel="apple-touch-icon" href={asset('/apple-touch-icon.png')} />

        {/* Splash screens for common iPhone sizes */}
        <link rel="apple-touch-startup-image" href={asset('/apple-touch-icon.png')} />

        {/* Prevent auto-detection of phone numbers / emails */}
        <meta name="format-detection" content="telephone=no" />


        {/* Before paint: <html lang> = the page's content language (SEO); <html dir> = the visitor's site language.
            Also starts loading the interface text, when that language is not English (I18n.tsx takes it from window.__ui). */}
        <script dangerouslySetInnerHTML={{ __html: `(function(){var c=location.pathname.slice(${JSON.stringify(config.url.basePath.length)}).split('/')[1];if(${JSON.stringify(languages.map(l => l.code))}.indexOf(c)>-1)document.documentElement.lang=c;try{var d=document.documentElement,s=localStorage,t=s.getItem('theme'),f={small:'15px',large:'18px'}[s.getItem('fontSize')];if(['ar','fa','he','ur'].indexOf(s.getItem('uiLang'))>-1)d.dir='rtl';if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))d.classList.add('dark');if(f)d.style.fontSize=f}catch(e){}var u;try{u=localStorage.getItem('uiLang')}catch(e){}var a=${JSON.stringify(Object.keys(dicts))};if(a.indexOf(u)<0)u=(navigator.languages||[]).map(function(l){return l.slice(0,2)}).filter(function(l){return a.indexOf(l)>-1})[0];if(u&&u!=='en')window.__ui=[u,fetch(${JSON.stringify(asset('/ui/'))}+u+'.json').then(function(r){return r.ok?r.json():null}).catch(function(){return null})]})()` }} />
        <JsonLd data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Organization', '@id': absUrl('/#org'), name: site.name, url: absUrl('/'),
              logo: absUrl('/icon-512.png'), description: site.description,
              ...(site.email && { email: site.email }),
              ...(Object.keys(site.links).length && { sameAs: Object.values(site.links) }),
            },
            {
              '@type': 'WebSite', '@id': absUrl('/#site'), name: site.name, url: absUrl('/'),
              publisher: { '@id': absUrl('/#org') }, inLanguage: languages.map(l => l.code),
              potentialAction: { '@type': 'SearchAction', target: absUrl('/search/?q={query}'), 'query-input': 'required name=query' },
            },
          ],
        }} />

      </head>
      <body className={`${hind.variable} ${hindDeva.variable} min-h-dvh bg-page font-sans text-ink antialiased`}>
        <ThemeProvider>
        <I18nProvider english={dicts.en} locales={Object.entries(dicts).map(([code, d]) => ({ code, name: String(d._name ?? code) }))}>
          <GoogleAnalytics />
          {/* Google AdSense, only when NEXT_PUBLIC_ADSENSE_CLIENT is set. Loaded after hydration, because it adds
              its own scripts to <head>. It also brings Google's consent message for Europe, which must be
              switched on in AdSense first (README → Advertising). */}
          {adsOn && <AdSenseScript />}
          <ServiceWorkerRegistrar />
          <a href="#main" className="no-print sr-only rounded-md bg-fill px-4 py-2 font-bold text-white focus:not-sr-only focus:fixed focus:start-4 focus:top-2 focus:z-[70] focus:px-4 focus:py-2"><T k="nav.skip" /></a>
          <NavProgress />
          <TopNav siteName={site.name} />
          {/* Desktop: site menu sidebar left of content. Language and topic bar above content on language pages. */}
          <div className="max-w-7xl mx-auto lg:flex lg:items-start">
            <SiteMenu languages={languages} counts={counts} contact={hasContact} />
            <div className="flex-1 min-w-0">
              <TopicBar languages={languages} menus={menus} />
              <main id="main" tabIndex={-1} className="scroll-mt-20 px-4 sm:px-6 pt-6 pb-12">
                {children}
              </main>
            </div>
          </div>
          <SiteFooter />
          <BottomNav languages={languages} counts={counts} contact={hasContact} />
          <InstallBanner name={site.name} />
        </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
