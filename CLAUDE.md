# Gorib.tech: project knowledge

Free tech blog ("gorib" = "poor" in Bengali; always write the name with ".tech"). Being built from an older site: `GORIB-TECH-PLAN.md` is the plan and wins where this file is silent.

## Stack

- Next.js 16 App Router, static export (`output: 'export'`, `trailingSlash: true`), GitHub Pages. No server, database, CMS or login.
- React 19, TypeScript, Tailwind v4 (`@import "tailwindcss"`). Dark mode is the `.dark` class on `<html>` through `@variant dark` in `globals.css`.
- gray-matter for frontmatter, react-markdown + remark-gfm + rehype-slug for Markdown.

## Content (`contents/`)

Anything an editor may change lives here, never in `src/config.ts` (URL, analytics and theme colours only).

- `site.md`: name, description, email, links. Empty values are hidden; with no email or links the Contact page is hidden too.
- `topics.json`, `languages.json`: icon and names. Topics and languages without posts stay hidden.
- `posts/{topic}/{slug}/{lang}.md` → `/{lang}/{topic}/{slug}/`. Files in one folder are translations of each other.
- `series/{id}.md` → `/series/{id}/`. The order is in the series file: `stages` → `parts`, each `post: topic/slug` or `planned: "Title"`.
- `authors/{id}.md` → `/authors/{id}/`.
- `pages/{slug}.md`: text pages (about, contact, faq, terms, privacy) and the metadata of list pages.
- `ui/en.json`, `ui/bn.json`: interface text. `<T k="…" />` on the server, `useI18n().t()` in client components.
- `draft: true` on a post or series: visible in `npm run dev`, absent from builds, feeds and the sitemap.

## Code

- `src/lib/content.ts`: all loaders. Use `process.cwd()`, never `__dirname`.
- Routes are data-driven (`generateStaticParams`, `dynamicParams = false`). Wrap params that can be empty in `orPlaceholder()`, because a static export fails on a route without pages.
- Files in `public/` go through `asset()`, absolute URLs through `absUrl()` (`src/lib/url.ts`), so a base path works.
- Static HTML is rendered in English and the interface language switches in the browser.
- `npm run check` runs before every `npm run build`.

The privacy page says the site has no analytics. Update it, and add a consent prompt, before setting `NEXT_PUBLIC_GA_ID`.
