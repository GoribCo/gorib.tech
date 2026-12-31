# Build Gorib.tech from this codebase

You are converting an existing Next.js site into **Gorib.tech**, a tech blog. The current code and content belong to an older project, "BTU Writer's Club". Reuse its structure and replace its identity, content and club-only features.

`CLAUDE.md` still describes the old project. Use it to understand the code, but where it conflicts with this plan, this plan wins. You will rewrite it in Phase 6.

## How to work

1. Read `CLAUDE.md`, `src/lib/content.ts`, `src/lib/types.ts`, `scripts/check-content.mjs`, `src/components/SiteNav.tsx` and the post page before editing.
2. Ask me the questions in "Ask me first", all at once. Use the stated default for anything I skip.
3. Work through the phases in order. Finish each with its check, then give me a short summary and wait for my OK.
4. Create a branch `gorib-tech` for the work. Commit only when I ask.
5. **Never push to the current `origin`.** It points to the old `GoribCo/writers-club` repository, and a push to its `main` deploys over the old site. I will give you a new repository URL.
6. Do not add a database, CMS, login or server. The site stays a static export with Markdown content.

## Ask me first

- New GitHub repository URL? (Default: leave the remote alone and do not push.)
- Is `gorib.tech` registered? (Default: assume not; keep the URL configurable.)
- Author name, short bio and links for my profile? (Default: an author called "Gorib.tech" with no invented personal details.)
- Public contact email and social links? (Default: leave empty and hide them.)
- Launch languages? (Default: English posts; Bangla posts can be added later. Interface in English and Bangla.)

## The product

- **Name:** Gorib.tech (always written with ".tech"; `gorib.com` and `goribtech.com` belong to others)
- **Meaning:** "gorib" (গরিব) is Bengali for "poor". The mission is free, high-quality tech knowledge for everyone, whatever their income. Treat the name with pride, never as a joke about poor people.
- **Tagline:** "Rich tech knowledge. Free for everyone."
- **Scope:** everything about tech and computers.
- **Readers:** from beginners to senior engineers, many on phones with slow connections. Keep pages light.

There are two kinds of content:

1. **Posts**: standalone explanations, such as Database Indexing, Caching, Rate Limiting, API Gateway or Circuit Breaker.
2. **Roadmaps**: ordered career paths made of posts, such as Become a Junior Frontend Developer, Senior Data Engineer, SRE or DevOps Engineer.

## Content model

### Posts

Keep the file layout and URL shape: `contents/posts/{topic}/{slug}/{lang}.md` becomes `/{lang}/{topic}/{slug}/`.

```yaml
---
title: "Database Indexing: How It Works and When to Use It"
description: "One or two sentences for search results."
author: gorib-tech
date: 2026-12-20
updated: 2026-12-20        # optional
level: beginner            # beginner | intermediate | advanced
tags: [database, performance]
cover: ""                  # optional
draft: true                # optional; hidden from production builds
---
```

Drop `country`, `translator` and `collection`.

### Topics (formerly genres)

`contents/topics.json` replaces `genres.json`, with the same shape (icon, translated names). Start with: `system-design`, `databases`, `programming`, `frontend`, `backend`, `networking`, `operating-systems`, `cloud-devops`, `data-engineering`, `ai`, `security`, `hardware`, `career`. Topics without posts stay hidden, as genres do now.

### Roadmaps (formerly collections, then series)

The order lives in the roadmap file, not in the post, because one post can belong to several roadmaps. For example, Database Indexing fits both a backend path and a data engineering path.

`contents/roadmaps/{id}.md`:

```yaml
---
title: "Become a Junior Frontend Developer"
description: "..."
level: beginner
cover: ""
stages:
  - title: "Web basics"
    parts:
      - post: networking/how-the-web-works
      - post: frontend/html-fundamentals
      - planned: "CSS layout: Flexbox and Grid"   # no post yet; shown as "Coming soon", not linked
---

Introduction: who it is for, what you need to know first, what you can do at the end.
```

## Phase 1: Remove the old project

- Delete the old posts, authors, collections, events, gallery and magazine content, plus their files in `public/gallery/` and `public/magazine/`.
- Remove these features completely, including routes, components, loaders, types, checks, menu items, sitemap and `llms.txt` entries, and unused UI strings: events, gallery, magazine, countries, submit, meeting place and map, university fields, poem-only styling.
- Check `init`, `docs/` and `.continue/` and tell me what they are before deleting any of them.
- Remove `.DS_Store` files from git and add `.DS_Store` and `tsconfig.tsbuildinfo` to `.gitignore`.
- Add one short real post so that the build has content.

**Check:** `npm run build` passes and no references to removed features remain.

## Phase 2: Rename and rebrand

- Rename in code: Writing → Post, Genre → Topic, Collection → Roadmap (called "Series" until December 2026), with files, routes (`/collections/` → `/roadmaps/`) and UI keys to match. No redirects are needed.
- Rewrite `contents/site.md` and everything in `contents/pages/`. Add an About page that tells the story of the name. Keep About, Contact, FAQ, Terms and Privacy; remove Help and Social if they no longer add anything.
- Privacy and Terms must describe what the site really does (localStorage, the service worker, analytics if enabled). Tell me to review them; do not present them as legal advice.
- Reduce `contents/ui/` to `en.json` and `bn.json`, and `languages.json` to English and Bangla. Keep right-to-left support in the code.
- Rename the package in `package.json`. Change the service worker cache name in `public/sw.js`.
- Replace the favicon, app icons, theme colours, topic gradients and social preview images. Use the `frontend-design` skill if it is available. I want something clean, technical and readable, not a generic template. Show me the direction before applying it everywhere.

**Check:** searching the repository, excluding this plan, finds no "BTU", "Cottbus", "writers club", poem or story branding.

## Phase 3: Features for technical posts

- **Paragraphs:** `.writing p` uses `white-space: pre-line` for poems. Remove it so wrapped Markdown lines flow normally.
- **Code blocks:** syntax highlighting at build time, readable in light and dark themes, with a language label, optional file name, copy button and horizontal scrolling on phones.
- **Diagrams:** Mermaid code blocks. Load Mermaid only on pages that use it, follow the theme, and show the source if rendering fails.
- **Callouts:** GitHub style (`> [!NOTE]`, `[!TIP]`, `[!WARNING]`).
- **Tables:** scroll sideways on small screens.
- **Table of contents:** from `##` and `###` headings; sticky on wide screens, collapsible on phones; headings have anchor links that work with Bangla text.
- **Post header:** topic, level, reading time, published and updated dates. Do not count code blocks at full weight in the reading time.
- Keep the body at a comfortable reading width, but let code, tables and diagrams go wider.

**Check:** a temporary draft post using every feature works in light and dark themes, at phone and desktop widths.

## Phase 4: Roadmaps

- `/roadmaps/` lists all roadmaps with level, number of parts and how many are published.
- `/roadmaps/{id}/` shows a roadmap: stages, numbered parts, level, reading time and "Coming soon" items.
- A post in a roadmap shows "Part 3 of 12" with previous and next links that skip planned parts. If it belongs to several roadmaps, show a compact box for each. A post in no roadmap keeps the normal previous/next by topic.
- Let readers mark a part as read. Store it in localStorage and show progress on the roadmap page. No accounts.

**Check:** test a post in two roadmaps, one in none, the first and last parts, and a planned part.

## Phase 5: Navigation, search and SEO

- **Home page:** mission and tagline, featured roadmaps, latest posts, topics.
- **Sidebar:** Home, Posts, Roadmaps, Topics · About, Contact · FAQ, Terms, Privacy.
- **Mobile bottom bar:** Home, Roadmaps, Posts (centre), Search, Menu.
- **Filters on `/posts/`:** topic, level and language, kept in the address as today.
- **Search:** title, description, tags, topic and headings. Keep the index small.
- **RSS** feed for each language that has posts.
- **JSON-LD:** `TechArticle` for posts (with `dateModified`), `ItemList` for roadmaps, breadcrumbs. Keep canonical links, hreflang, sitemap, social images and `llms.txt` working, and exclude drafts from all of them.

**Check:** build, then crawl `out/` for broken internal links and validate the JSON-LD and RSS.

## Phase 6: Checks, deployment and documentation

- Update `scripts/check-content.mjs`. Errors: missing title, author or date; unknown language or level; a roadmap pointing to a missing post; the same post twice in one roadmap. Warnings: missing description, topic not in `topics.json`, code block without a language, a published roadmap linking to a draft.
- The GitHub workflow runs `next build` directly, which skips the `prebuild` check. Make it run `npm run build`, and confirm the Pages base path still works.
- Support the custom domain at the root with an empty base path, and give me the DNS and GitHub Pages steps. Do not change any external settings yourself.
- Rewrite `README.md` (how to add a post, roadmap, topic or language) and `CLAUDE.md` (the new project only, concise).
- Add `contents/WRITING-GUIDE.md` containing the rules below, and a project skill at `.claude/skills/write-post/SKILL.md` that follows it, so I can ask for a new post in one line.

**Check:** a clean `npm ci && npm run build` passes, and each rule in the content check has been seen to fail on bad input.

## Phase 7: First content

Show me the outline of each item before writing it. Write everything with `draft: true`; I review and publish.

1. Five posts: Database Indexing, Caching, Rate Limiting, API Gateway, Circuit Breaker.
2. The full roadmap for Become a Junior Frontend Developer, with its first three posts written and the rest `planned`.
3. Roadmaps only for Senior Data Engineer, SRE and DevOps Engineer. Keep them as drafts until each has at least three posts. (Add `draft` support to roadmaps.)

## Writing rules

I create content with AI and review it, so accuracy matters more than volume.

- Start with the problem the reader has, then the idea in simple words, then how it works, then the details.
- Use clear, simple English. Many readers are not native speakers. Explain each technical term the first time.
- Include what helps that subject: a diagram, runnable code, a real example, trade-offs, common mistakes, and when **not** to use it. Do not force every post into the same headings.
- Run code examples before including them where possible. Tell me which ones you did not run.
- Check version-specific facts, limits and prices against official documentation and link to it. Never invent benchmarks, quotes, sources, company stories or personal experience.
- Do not copy or closely paraphrase other sites.
- End with a short summary and a useful next post.
- Length follows the subject. No filler.
- Write Bangla posts as natural Bangla, keeping common English technical terms, rather than translating word for word.
- The About page says honestly that posts are written with AI help and reviewed by a person.

## Done when

- `npm run build` passes with no errors, and every phase check has passed.
- No trace of the old project remains, except in git history and this file.
- The site works on phones, by keyboard, and in light and dark themes.
- I can add a post by creating one Markdown file, and a roadmap by creating another.

Start now: read the files, give me a short summary of what you found, including anything in this plan that does not match the code, and ask your questions.
