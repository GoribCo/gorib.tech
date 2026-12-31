# Gorib.tech

Free tech blog ("gorib" = "poor" in Bengali; always write the name with ".tech"). Static Next.js site, Markdown content, GitHub Pages. No server, database, CMS or login: keep it that way.

- `README.md`: content formats, adding posts, roadmaps, topics and languages, deployment.
- `contents/WRITING-GUIDE.md`: how posts are written. To write one, use the `write-post` skill.
- `docs/GORIB-TECH-PLAN.md`: the build plan (Phase 7, first content, is still open).

## Rules

- **Five languages, always:** every content item and feature exists in all of `contents/languages.json` (en, bn, es, pt, hi). Each item is a folder with one file per language. Write each language naturally and keep common English tech terms.
- Editors' content lives in `contents/`. `src/config.ts` holds only the URL, analytics, ad ids and theme colours.
- `draft: true` (post or roadmap): visible in `npm run dev`, absent from builds, feeds, sitemap and search.
- `npm run check` (`scripts/check-content.mjs`) runs before every build. Add a rule there when a new content mistake becomes possible.
- No analytics. Before setting `NEXT_PUBLIC_GA_ID`, update the Privacy page in every language and add a consent prompt. Anything new that is stored in the browser also goes on the Privacy page.
- Ads (README → Advertising) come only from `src/components/Ad.tsx`: the site's own (`contents/sponsors/`, placed by `placeSponsors()`) first when the topic matches, otherwise Google AdSense, which is off until `NEXT_PUBLIC_ADSENSE_CLIENT` is set. The Privacy page keeps `<!-- if google ads -->`, `<!-- if own ads -->` and `<!-- if no ads -->` parts in every language.
- Never push to the `origin` of the old project. Commit only when asked.

## Stack

Next.js 16 App Router with `output: 'export'` and `trailingSlash`, React 19, TypeScript, Tailwind v4, gray-matter, react-markdown with remark-gfm and rehype-slug. Shiki highlights code at build time. Mermaid loads in the browser, only on pages with a diagram. HarfBuzz and sharp draw the social images (`next/og` breaks Bangla and Hindi letters).

## Code

- `src/lib/content.ts`: every loader. Use `process.cwd()`, never `__dirname`.
- `src/components/Markdown.tsx`: all Markdown. `renderPost()` also returns the headings for the table of contents.
- `src/lib/metadata.ts`: the metadata of every page except posts goes through `pageMetadata()`; with only a `title`, a shared link shows the home page's title. `scripts/set-html-lang.mjs` corrects `<html lang>` after the build. Tags with fewer than three posts are `noindex` (`isThinTag()`).
- Routes are built from data (`generateStaticParams`, `dynamicParams = false`). Wrap params that can be empty in `orPlaceholder()`: a static export fails on a route with no pages.
- Pictures of posts and own ads lie beside their text in `contents/` and are named there by file name only. `mediaPath()` turns that into `/media/…`, which `src/app/media/` serves from `getMedia()` (no drafts). `public/` is only for icons and the like.
- Paths to files in `public/` go through `asset()`, absolute URLs through `absUrl()` (`src/lib/url.ts`), so the GitHub Pages base path works.
- Posts have one address per language (`/{lang}/{topic}/{slug}/`). Every other page has one address: its HTML is English and the browser switches to the visitor's language. Interface text: `<T k="…" />` or `useI18n().t()`, from `contents/ui/{lang}.json`. Pages hold only the English text; the reader's own language comes from `/ui/{lang}.json` (and `/glossary/{lang}.json`). Content in several languages: `<Local v={{ en, bn, … }} />`.
- The home page is a feed, with no hero: `PostList feed` shows `PostRow`s in one column, 10 at a time. No page holds all posts: lists get the first ones and, for the filters, the `facts` of all; the rest comes from `/posts.json` when needed (`useAllPosts()`), "Continue reading" from `/continue.json` and the search from `/search.json`. Language, tag and author pages use `PostGrid`. Only topic pages list all their posts, so that search engines find every post. Pass client components the `summaryOf()` a roadmap, not the whole `Roadmap`. `/posts/` (in the left menu and the phone's Menu sheet, not in the phone's bottom bar) is the same list as a grid of `PostCard`, 24 at a time, with the newest post large.
- On post pages below `lg`, the top bar hides on scroll down (`ReaderTools.tsx`, `.top-bar` in `globals.css`). Other pages keep it, because the filter row sticks to it.
- Printing shows only the text: give anything else on a post page the class `no-print`.
- Topics and languages keep growing: choose them from a menu (`Dropdown`), never from a row of buttons or links.
- Roadmaps (es Rutas, pt Trilhas) are at `/roadmaps/`, from `contents/roadmaps/`. They were called "series" until December 2026: `scripts/old-addresses.mjs` forwards the old `/series/` addresses after the build. The English file decides stages and parts; `getRoadmapsOf()` gives a post's places. "Mark as read" and "Save for later" are localStorage (`src/lib/readState.ts`). "Download to read offline" (`src/lib/offline.ts`) writes to the service worker's cache; its name is in both files.
- `ListenButton` uses only voices with `localService`, because the others send the text to a company. `Certificate` appears when every part of a roadmap is published and read; `RoadmapFinder` from three published roadmaps with a `goal`.
- No comments: Facebook retired its comment plugin in February 2026. A post can link to a Facebook post (`facebook:`).

## Design

Nakshi kantha (Bengali stitched quilts): the running stitch is the only decoration, and red stitches mean reading progress.

- Colours are tokens in `globals.css` that switch with the theme: `page`, `soft`, `ink`, `dim`, `line`, `link`, `fill`, `cloth`, `thread`, plus `leaf`, `gold`, `plum` for code, callouts and right quiz answers only. No `dark:` classes, no raw Tailwind colours. Red is brand and progress, blue is links and controls.
- Fonts: Hind Siliguri 400/700 (Latin, Bangla) and Hind (Devanagari). Language names in another script use the system font, so they download no web font.
- Motion: short, and only the classes listed under "Motion" in `globals.css` (`rise`, `pop`, `reveal`, `press`, …) or `src/lib/motion.ts`. Always off for "reduce motion" and in print, nothing that loops, and the text of a page that is opened first is there at once.
- No emoji, no card boxes. `TopicCover` draws covers in code; `Stitch` draws progress.
