# Gorib.tech

Rich tech knowledge. Free for everyone.

A free tech blog in English, Bangla, Spanish, Portuguese (Brazil) and Hindi. It is a static site built with Next.js: no database, no accounts, no server. Every post, roadmap and page is a Markdown file in `contents/`.

How to write posts (tone, accuracy, the five languages) is in [contents/WRITING-GUIDE.md](contents/WRITING-GUIDE.md).

## Run it

You need Node.js 24.

```bash
npm install
npm run dev       # local server; shows drafts
npm run check     # checks the content files
npm run build     # checks the content, then builds the site into out/
```

`npm run check` stops the build on errors (for example a missing title or a roadmap that points to a missing post) and prints warnings for things to fix soon (for example a missing translation).

## Add a post

Each post is a folder with one file per language:

```
contents/posts/{topic}/{slug}/en.md
contents/posts/{topic}/{slug}/bn.md
contents/posts/{topic}/{slug}/es.md
contents/posts/{topic}/{slug}/pt.md
contents/posts/{topic}/{slug}/hi.md
```

`{topic}` is a key from `contents/topics.json`, such as `databases`. `{slug}` is the English address, such as `database-indexing`. The files in one folder are translations of each other, and each is published at `/{language}/{topic}/{slug}/`.

```markdown
---
title: "Database Indexing: How It Works and When to Use It"
description: "One or two sentences for lists, search results and link previews."
author: gorib-tech            # a folder in contents/authors/
date: 2026-12-20              # first published
updated: 2027-01-15           # optional: last real change
level: beginner               # beginner | intermediate | advanced
tags: [database, performance]
facebook: https://www.facebook.com/…   # optional: your Facebook post about it, for a "Discuss on Facebook" link
draft: true                   # visible in npm run dev only; remove to publish
---

Text in Markdown.
```

Inside the text you can use:

- Code with a language and an optional file name: ` ```js title="app.js" `. Use ` ```text ` for plain text.
- Diagrams: ` ```mermaid title="Caption" ` ([Mermaid syntax](https://mermaid.js.org/intro/)).
- Callouts: a quote starting with `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` or `[!CAUTION]`.
- Multiple-choice questions, under a `## Check yourself` heading near the end. Mark the right option with `[x]`; the text below the options is shown after the reader answers. Questions that follow each other are shown one at a time, with one score at the end.

  ```markdown
  > [!QUESTION] How should a shop store a price such as 19.99?
  >
  > - [ ] As text
  > - [x] As 1999 cents, a whole number
  >
  > Whole numbers are exact, so no cent is lost.
  ```

  Without options, the question opens its answer on a tap.
- Links to the [glossary](contents/pages/glossary/en.md): `[cache](/glossary/#cache)`.
- Tables, footnotes and task lists (GitHub style).
- `##` and `###` headings, which build the table of contents.
- Links to other pages of the site as `/en/databases/caching/`, with the base path added for you.
  A link to a post or roadmap that is still a draft shows only its text, and becomes a link when that is published.
- Pictures: put the file in the post's folder, beside `en.md`, and write only its name: `![What the picture shows](name.png)`. All languages of the post share the folder, so a picture with text in it can have one file per language, such as `name-bn.png`. `cover: name.jpg` at the top works the same way. `npm run check` stops the build if a picture is missing. Pictures of drafts are not published.

## Add a roadmap

A roadmap puts posts in order, in stages. Create `contents/roadmaps/{id}/en.md`; it is published at `/roadmaps/{id}/`. The old addresses `/series/…` lead there (`scripts/old-addresses.mjs`).

```markdown
---
title: "Become a Junior Frontend Developer"
description: "From your first web page to your first job."
level: beginner
featured: true                # optional: shown first on the home page
goal: websites                # optional: a key of contents/goals.json, for "Where do I start?"
draft: true                   # optional
stages:
  - title: "The basics"
    parts:
      - post: frontend/how-the-web-works     # topic/slug of a post
      - planned: "HTML from zero"            # not written yet: "Coming soon"
  - title: "Your first projects"
    parts:
      - post: frontend/css-layout
---

Optional text shown above the roadmap.
```

The English file decides the order. The other languages (`bn.md`, `es.md`, `pt.md`, `hi.md`) repeat the same stages and parts in the same order, with their own titles. Write `- {}` for a part that is a post, because its title comes from the post:

```markdown
---
title: "জুনিয়র ফ্রন্টএন্ড ডেভেলপার হওয়ার পথ"
description: "প্রথম ওয়েব পেজ থেকে প্রথম চাকরি পর্যন্ত।"
stages:
  - title: "শুরুর কথা"
    parts:
      - {}
      - planned: "একদম শুরু থেকে HTML"
  - title: "প্রথম প্রজেক্ট"
    parts:
      - {}
---
```

A post can be in several roadmaps. A part whose post is still a draft shows as "Coming soon".

## Add a topic

Add an entry to `contents/topics.json`:

```json
"mobile": { "shape": "hexagon", "color": "blue", "names": { "en": "Mobile", "bn": "মোবাইল", "es": "Móvil", "pt": "Mobile", "hi": "मोबाइल" },
  "about": { "en": "Build apps for phones.", "bn": "…", "es": "…", "pt": "…", "hi": "…" } }
```

`about` is one line for the Topics page and the topic's own page.

`shape` and `color` draw the topic's cover. The shapes and colours are listed in `src/lib/shapes.ts`. The order of the file is the order on the site. A topic appears once it has a post.

## Add a language

1. Add it to `contents/languages.json`: `{ "code": "fr", "name": "French", "nativeName": "Français" }`. For a right-to-left language, add `"dir": "rtl"`.
2. Copy `contents/ui/en.json` to `contents/ui/fr.json` and translate the values (not the keys).
3. Add `fr.md` to every folder in `contents/pages/` and `contents/authors/`, and a `"fr"` name and `about` line to every topic in `topics.json`.
4. Translate the posts. `npm run check` lists everything that is still missing.
5. If the language uses a script other than Latin, Bengali or Devanagari, add a font in `src/app/layout.tsx` and in `src/lib/ogImage.ts` (social images).

The language appears on the site once it has a post.

## Other content

- `contents/site.md`: site name, description, email and links. With no email and no links, the Contact page is hidden. Set `repository` (or `email`) to show "Report a mistake" under each post: it opens a GitHub issue (or an email) with the post filled in.
- `contents/pages/{slug}/{lang}.md`: About, Contact, FAQ, Terms, Privacy, and the titles of the list pages.
- `contents/goals.json`: the answers to "What do you want to do?" on the Roadmaps page. The question appears once three published roadmaps have a `goal`.
- `contents/pages/glossary/{lang}.md`: the glossary. Each `## Term` is the same English word, in the same order, in every language; only the explanation is translated, in plain text with `code`. `read:` at the top of `en.md` names the post behind "Read more".
- `contents/authors/{id}/{lang}.md`: author pages.
- `contents/sponsors/{id}/{lang}.md`: your own ads, see [Your own ads](#your-own-ads).

## Deploy

Every push to `main` builds the site and publishes it on GitHub Pages (`.github/workflows/nextjs.yml`). In the repository, set **Settings → Pages → Source** to **GitHub Actions**.

The address comes from the Pages settings, so nothing in the code changes between the two kinds of address:

- **Without a domain:** `https://{owner}.github.io/{repository}/`. The site is built with the base path `/{repository}`.
- **With a custom domain, such as `gorib.tech`:** the site is built at the root, with an empty base path.

### Use a custom domain

1. At your domain registrar, add these DNS records:

   | Type | Name | Value |
   |------|------|-------|
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |
   | AAAA | `@` | `2606:50c0:8000::153` |
   | AAAA | `@` | `2606:50c0:8001::153` |
   | AAAA | `@` | `2606:50c0:8002::153` |
   | AAAA | `@` | `2606:50c0:8003::153` |
   | CNAME | `www` | `{owner}.github.io` |

   Remove any other A, AAAA or CNAME records for `@` and `www`.
2. Recommended: verify the domain in your GitHub account or organization settings (**Pages → Add a domain**), so that no one else can use it with GitHub Pages.
3. In the repository, open **Settings → Pages**, enter `gorib.tech` under **Custom domain** and save. GitHub checks the DNS; this can take up to a day.
4. When the check passes, turn on **Enforce HTTPS**.
5. Run the workflow again (**Actions → Deploy to GitHub Pages → Run workflow**), so the site is rebuilt for the new address. Links, the sitemap and social images then use `https://gorib.tech`.

A `CNAME` file is not needed, because the site is published by GitHub Actions. GitHub's own guide: [Managing a custom domain for your GitHub Pages site](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).

## Search engines and AI tools

The build makes `sitemap.xml`, `robots.txt`, `llms.txt`, one RSS feed per language, and the titles, descriptions and structured data of every page. What you do yourself:

1. **Google Search Console** ([search.google.com/search-console](https://search.google.com/search-console)): add the site's full address as a "URL prefix" property and choose "HTML tag". Put only the code inside `content="…"` into `googleVerification` in `contents/site.md`, deploy, then press Verify. Submit `sitemap.xml` under Sitemaps.
2. **Bing Webmaster Tools** ([bing.com/webmasters](https://www.bing.com/webmasters)): import the site from Search Console.
3. **Changed a post?** Set `updated: YYYY-MM-DD` in it. The sitemap and the post tell search engines that date.

Good to know:

- Crawlers read `robots.txt` only at the root of a domain. Under `goribco.github.io/gorib.tech/` nobody reads it, so submit the sitemap by hand until the site has its own domain.
- The page of a tag with fewer than three posts works, but is kept out of search engines and the sitemap. It is added by itself when the third post is published.
- Keep the `description` of a post under about 160 characters, because search results cut longer ones.

## Analytics

The site has no analytics, and the Privacy page says so. Before setting `NEXT_PUBLIC_GA_ID` (as a repository secret), update the Privacy page in every language and add a consent prompt.

## Advertising

There are two kinds of ads, and they share the same spaces: [your own](#your-own-ads) and [Google's](#google-adsense). In each space, one of your ads comes first if it matches the topic; otherwise Google fills the space.

**Ad spaces:** the post list (home page and `/posts/`) has one after every 6 posts (`AD_EVERY` in `src/components/PostList.tsx`). A post has one after its introduction and one after the text. Other pages have none. Each space is labelled "Advertisement".

### Your own ads

For pictures that link to a shop or an affiliate programme. Create the folder `contents/sponsors/{id}/` with `en.md` and the picture in it (16:9, for example 1200 × 675; other shapes are shown whole, with space around them):

```markdown
---
title: "Learn Python the easy way"
description: "One or two short sentences."
image: picture.jpg            # a file in the same folder
url: https://shop.example/book?ref=your-id
topics: [programming, ai]     # optional, see below
until: 2027-03-31             # optional: the last day
draft: true                   # optional: shown only in npm run dev
---
```

- **Languages:** add `bn.md`, `es.md`, `pt.md` and `hi.md` with their own `title` and `description`. Each can have its own `image` and `url`, for example for a shop in that country; without them it uses the English ones. `topics`, `until` and `draft` count only in `en.md`.
- **With `topics`:** the ad appears only beside those topics, before Google's ads. In the post list, the six posts above the space decide.
- **Without `topics`:** the ad can appear anywhere, but only while Google's ads are off.
- **Several ads for a topic** take turns. An ad appears at most once on a page.
- **To remove an ad,** delete its folder and publish again. After `until` it disappears by itself.

`npm run check` stops the build if a published ad lacks a language, its picture or a full `https://` link.

The link has `rel="sponsored"`, as Google asks for paid links, and each ad says that the site may earn money from it. Read the rules of your affiliate programme too: some allow only their own pictures or require an exact sentence (put it in `description`). Clicks are counted in your affiliate account, not on this site.

`contents/sponsors/example/` is a draft to copy.

### Google AdSense

Ads from Google AdSense are built in and **off**. While `NEXT_PUBLIC_ADSENSE_CLIENT` is empty, no Google code loads, `/ads.txt` names no ad network, and the Privacy page does not mention Google's ads.

AdSense needs two things first: a domain of your own (it does not accept a `github.io` address, and it reads `ads.txt` only at the root of a domain; see [Use a custom domain](#use-a-custom-domain)), and published posts for Google to review.

To switch ads on:

1. Apply at [AdSense](https://adsense.google.com/) with `https://gorib.tech`.
2. In AdSense, open **Privacy & messaging → European regulations** and publish the consent message, with the site's languages. Google requires a certified consent message for visitors in the EEA, the UK and Switzerland, and this one is certified. It loads with the ad code, so the site needs no banner of its own.
3. In **Ads → By ad unit**, create one responsive **Display ad** unit and note its number (`data-ad-slot`).
4. In the repository, open **Settings → Secrets and variables → Actions → Variables** and add:
   - `NEXT_PUBLIC_ADSENSE_CLIENT`: your publisher id, `ca-pub-` and 16 digits.
   - `NEXT_PUBLIC_ADSENSE_SLOT`: the ad unit's number. Without it, only Google's Auto ads can appear (if you turn them on in AdSense).
5. Run the workflow again. Then check that `https://gorib.tech/ads.txt` shows `google.com, pub-…, DIRECT, f08c47fec0942fa0`.

What changes with ads on:

- **Ad spaces:** Google fills those that none of your own ads takes. A space disappears when Google has no ad for it.
- **Privacy page:** the text between `<!-- if google ads -->` and `<!-- end -->` is shown. In the same way, `<!-- if own ads -->` is for your own ads and `<!-- if no ads -->` for a site with neither. Keep all three in every language; `npm run check` fails otherwise.
- **Service worker:** it stores only the site's own files, never ads.

Ads do not fill on `localhost`, so a local test only shows that the spaces and the Google script are in the page.
