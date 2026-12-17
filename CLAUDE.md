# Gorib.tech: project knowledge

Free tech blog ("gorib" = "poor" in Bengali; always write the name with ".tech"). Being built from an older site: `GORIB-TECH-PLAN.md` is the plan and wins where this file is silent.

## Stack

- Next.js 16 App Router, static export (`output: 'export'`, `trailingSlash: true`), GitHub Pages. No server, database, CMS or login.
- React 19, TypeScript, Tailwind v4 (`@import "tailwindcss"`). Dark mode is the `.dark` class on `<html>` through `@variant dark` in `globals.css`.
- gray-matter for frontmatter. `src/components/Markdown.tsx` renders all Markdown (react-markdown, remark-gfm, rehype-slug); `renderPost()` also returns the headings.
- Shiki highlights code at build time. Mermaid loads in the browser, only on pages with a diagram.

## Content (`contents/`)

Anything an editor may change lives here, never in `src/config.ts` (URL, analytics and theme colours only).

**Language rule: every content item and feature exists in all languages of `languages.json`: English (en), Bangla (bn), Spanish (es), Portuguese of Brazil (pt) and Hindi (hi).** Each item is a folder with one file per language; `npm run check` warns about a missing one. Write each language naturally, keep common English technical terms, and link to documentation in that language where it exists.

- `site.md`: name, description, email, links. Empty values are hidden; with no email or links the Contact page is hidden too.
- `topics.json` (names, cover `shape` and `color`, see `src/lib/shapes.ts`), `languages.json`. Topics and languages without posts stay hidden.
- `posts/{topic}/{slug}/{lang}.md` → `/{lang}/{topic}/{slug}/`. Files in one folder are translations of each other.
  - Code: ` ```js title="app.js" ` (title optional). Diagrams: ` ```mermaid title="Caption" `.
  - Callouts: `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`. `##` and `###` build the table of contents.
  - `updated: YYYY-MM-DD` shows next to the published date.
- `series/{id}/{lang}.md` → `/series/{id}/`. The English file decides the order: `stages` → `parts`, each `post: topic/slug` or `planned: "Title"`.
  Other languages repeat the same stages and parts in order, with their own `title` and `planned` text (`- {}` for a post part). A part whose post is a draft shows as "Coming soon".
- Readers' "Mark as read" lives in localStorage (`src/lib/readState.ts`, one `topic/slug` key per post). The Privacy page lists it.
- `authors/{id}/{lang}.md` → `/authors/{id}/`.
- `pages/{slug}/{lang}.md`: text pages (about, contact, faq, terms, privacy) and the metadata of list pages.
- `ui/en.json`, `ui/bn.json`: interface text. `<T k="…" />` on the server, `useI18n().t()` in client components.
- `draft: true` on a post or series: visible in `npm run dev`, absent from builds, feeds and the sitemap.

## Design

Nakshi kantha (Bengali stitched quilts). The running stitch is the only decoration, and red stitches mean reading progress.

- Colours are tokens in `globals.css` (`bg-page`, `bg-soft`, `text-ink`, `text-dim`, `border-line`, `text-link`, `bg-fill`, `bg-cloth`, `text-thread`) that switch with the theme. Do not add `dark:` classes or raw Tailwind colours. Red is the brand and progress, blue is links and controls; `leaf`, `gold`, `plum` are for code and callouts only.
- One type design: Hind Siliguri 400/700 for Latin and Bangla, Hind for Devanagari (Hindi). Language names in another script use the system font, so they do not download a web font. No emoji, no card boxes, no entrance animations.
- `TopicCover` draws covers in code. `Stitch` draws progress lines.
- Social images (`src/lib/ogImage.ts`) shape text with HarfBuzz, because `next/og` breaks Bangla and Hindi letters.

## Code

- `src/lib/content.ts`: all loaders. Use `process.cwd()`, never `__dirname`.
- Routes are data-driven (`generateStaticParams`, `dynamicParams = false`). Wrap params that can be empty in `orPlaceholder()`, because a static export fails on a route without pages.
- Files in `public/` go through `asset()`, absolute URLs through `absUrl()` (`src/lib/url.ts`), so a base path works.
- Posts have one address per language. Everything else has one address: static HTML is English, and the browser switches to the visitor's language. Use `<T>` for interface text, `<Local v={{ en, bn }} />` for content; `PostCard` picks the post version itself.
- `npm run check` runs before every `npm run build`.

The privacy page says the site has no analytics. Update it, and add a consent prompt, before setting `NEXT_PUBLIC_GA_ID`.
