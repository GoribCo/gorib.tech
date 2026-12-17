# Gorib.tech

Rich tech knowledge. Free for everyone.

A static tech blog built with Next.js. There is no database: every post is a Markdown file.

## Add a post

Create `contents/posts/{topic}/{slug}/{language}.md`, for example `contents/posts/databases/database-indexing/en.md`:

```markdown
---
title: "Database Indexing: How It Works and When to Use It"
description: "One or two sentences for lists and search results."
author: gorib-tech
date: 2026-12-20
level: beginner            # beginner | intermediate | advanced
tags: [database, performance]
draft: true                # optional: visible in npm run dev, left out of builds
---

Text in Markdown.
```

It is published at `/{language}/{topic}/{slug}/`. Add `bn.md` next to `en.md` for the Bangla version: everything on this site should exist in both languages, and `npm run check` warns when one is missing.

## Run

```bash
npm install
npm run dev       # development server, shows drafts
npm run check     # checks the content files
npm run build     # static site in out/
```
