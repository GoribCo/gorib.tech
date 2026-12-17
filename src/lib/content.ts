import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import type { Author, Language, Level, Post, Series, Stage, Topic } from './types'

// Layout: contents/posts/{topic}/{slug}/{lang}.md — every {lang}.md in one {slug} folder
// is a translation of the same post.
const contentDir = path.join(process.cwd(), 'contents')
const postsDir = path.join(contentDir, 'posts')
const postFile = (lang: string, topic: string, slug: string) => path.join(postsDir, topic, slug, `${lang}.md`)

const readJson = (file: string) => JSON.parse(fs.readFileSync(path.join(contentDir, file), 'utf-8'))

const subdirs = (dir: string) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name)
    : []

/** "Amara Okafor" → "amara-okafor"; keeps non-Latin letters. */
export const slugify = (name: string) =>
  name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '')

// YAML turns unquoted dates into Date objects
const ymd = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? ''))

/** Every content/{dir}/*.md parsed, file name as slug. */
const readMdDir = (dir: string) => {
  const full = path.join(contentDir, dir)
  if (!fs.existsSync(full)) return []
  return fs.readdirSync(full).filter(f => f.endsWith('.md'))
    .map(f => ({ slug: f.slice(0, -3), ...matter(fs.readFileSync(path.join(full, f), 'utf-8')) }))
}

/** Drafts (`draft: true`) show up in `npm run dev` only, never in a build. */
const showDrafts = process.env.NODE_ENV !== 'production'

const levelOf = (v: unknown): Level | '' => (['beginner', 'intermediate', 'advanced'].includes(String(v)) ? (v as Level) : '')

const titleCase = (slug: string) => slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())

/** Languages from languages.json that have at least one post, in file order. */
export function getLanguages(): Language[] {
  const all = readJson('languages.json').languages as Language[]
  return all.filter(l => getPosts(l.code).length > 0)
}

export function getLanguage(code: string): Language | undefined {
  return getLanguages().find(l => l.code === code)
}

/** Topics that have posts in `lang`, ordered as in topics.json, unknown folders last. */
const topicMeta = () => readJson('topics.json') as Record<string, { icon?: string; names?: Record<string, string> }>
const topicLabel = (slug: string, lang: string) => {
  const m = topicMeta()[slug]
  return m?.names?.[lang] ?? m?.names?.en ?? titleCase(slug)
}

export function getTopics(lang: string): Topic[] {
  const meta = topicMeta()
  const order = Object.keys(meta)
  const rank = (slug: string) => (order.includes(slug) ? order.indexOf(slug) : order.length)
  return subdirs(postsDir)
    .map(slug => ({
      slug,
      icon: meta[slug]?.icon ?? '📄',
      label: topicLabel(slug, lang),
      count: getPosts(lang, slug).length,
    }))
    .filter(g => g.count > 0)
    .sort((a, b) => rank(a.slug) - rank(b.slug) || a.slug.localeCompare(b.slug))
}

function parsePost(lang: string, topic: string, slug: string): Post {
  const { data, content } = matter(fs.readFileSync(postFile(lang, topic, slug), 'utf-8'))
  const date = ymd(data.date)
  const authorSlug = slugify(String(data.author ?? 'Anonymous'))
  const authorFile = readAuthorFile(authorSlug)
  return {
    lang,
    topic,
    topicLabel: topicLabel(topic, lang),
    topicIcon: topicMeta()[topic]?.icon ?? '📄',
    slug,
    url: `/${lang}/${topic}/${slug}/`,
    title: String(data.title ?? titleCase(slug)),
    author: authorFile?.name ?? String(data.author ?? 'Anonymous'),
    authorSlug,
    date,
    description: String(data.description ?? ''),
    minutes: Math.max(1, Math.round(content.split(/\s+/).length / 200)),
    tags: (Array.isArray(data.tags) ? data.tags : []).map((t: unknown) => slugify(String(t))),
    level: levelOf(data.level),
    updated: ymd(data.updated),
    draft: !!data.draft,
    cover: String(data.cover ?? ''),
    content,
  }
}

/** Posts in a language (optionally one topic), newest first. */
export function getPosts(lang: string, topic?: string): Post[] {
  return (topic ? [topic] : subdirs(postsDir))
    .flatMap(g => subdirs(path.join(postsDir, g))
      .filter(s => fs.existsSync(postFile(lang, g, s)))
      .map(s => parsePost(lang, g, s)))
    .filter(p => showDrafts || !p.draft)
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title))
}

export function getAllPosts(): Post[] {
  return getLanguages()
    .flatMap(l => getPosts(l.code))
    .sort((a, b) => b.date.localeCompare(a.date))
}

/** Every topic across all languages (English labels), with total counts, in topics.json order. */
export function getAllTopics(): Topic[] {
  const all = new Map<string, Topic>()
  for (const l of getLanguages())
    for (const g of getTopics(l.code)) {
      const cur = all.get(g.slug)
      all.set(g.slug, { ...g, label: topicLabel(g.slug, 'en'), names: topicMeta()[g.slug]?.names, count: (cur?.count ?? 0) + g.count })
    }
  return [...all.values()]
}

export function getPost(lang: string, topic: string, slug: string): Post | null {
  if (!fs.existsSync(postFile(lang, topic, slug))) return null
  const post = parsePost(lang, topic, slug)
  return post.draft && !showDrafts ? null : post
}

/** Every language this topic/slug exists in (including the current one). */
export function getTranslations(topic: string, slug: string): Language[] {
  return getLanguages().filter(l => getPost(l.code, topic, slug))
}

const authorsDir = path.join(contentDir, 'authors')

/** Reads content/authors/{slug}.md (posts only; no `posts` list). */
function readAuthorFile(slug: string): Omit<Author, 'posts'> | null {
  const file = path.join(authorsDir, `${slug}.md`)
  if (!fs.existsSync(file)) return null
  const { data, content } = matter(fs.readFileSync(file, 'utf-8'))
  const strMap = (v: unknown) =>
    Object.fromEntries(Object.entries((v ?? {}) as Record<string, unknown>)
      .map(([k, x]) => [k, Array.isArray(x) ? x.join(', ') : ymd(x)]))
  return {
    slug,
    name: String(data.name ?? titleCase(slug)),
    photo: String(data.photo ?? ''),
    tagline: String(data.tagline ?? ''),
    links: strMap(data.links),
    details: strMap(data.details),
    about: content.trim(),
  }
}

/**
 * Authors A–Z: everyone with a file in content/authors/ plus anyone named in a post's `author`
 * without one. A post's `author` may be the id ("amara-okafor") or the full name ("Amara Okafor").
 */
export function getAuthors(): Author[] {
  const posts = getAllPosts()
  const fileSlugs = fs.existsSync(authorsDir)
    ? fs.readdirSync(authorsDir).filter(f => f.endsWith('.md')).map(f => f.slice(0, -3))
    : []
  const slugs = new Set([...fileSlugs, ...posts.map(w => w.authorSlug)])
  return [...slugs].map(slug => {
    const own = posts.filter(w => w.authorSlug === slug)
    const ref = own.find(w => w.lang === 'en') ?? own[0]
    const file = readAuthorFile(slug)
    return {
      ...(file ?? { slug, name: ref.author, photo: '', tagline: '', links: {}, details: {}, about: '' }),
      posts: own,
    }
  }).sort((a, b) => a.name.localeCompare(b.name))
}

export function getAuthor(slug: string): Author | undefined {
  return getAuthors().find(a => a.slug === slug)
}

/** One entry per post (translations merged), preferring the English version; `langs` = every language it exists in. */
export function groupTranslations(posts: Post[]): { post: Post; langs: string[] }[] {
  const groups = new Map<string, Post[]>()
  for (const w of posts) groups.set(`${w.topic}/${w.slug}`, [...(groups.get(`${w.topic}/${w.slug}`) ?? []), w])
  return [...groups.values()].map(ws => ({
    post: ws.find(w => w.lang === 'en') ?? ws[0],
    langs: ws.map(w => w.lang),
  }))
}

/** Other posts to read next: same author or shared tags first, then same topic. One per translation group, `lang` version preferred. */
export function getRelated(w: Post, limit = 3): Post[] {
  const score = (o: Post) =>
    (o.authorSlug === w.authorSlug ? 3 : 0) + o.tags.filter(t => w.tags.includes(t)).length * 2 + (o.topic === w.topic ? 1 : 0)
  const groups = new Map<string, Post[]>()
  for (const o of getAllPosts())
    if (`${o.topic}/${o.slug}` !== `${w.topic}/${w.slug}`) groups.set(`${o.topic}/${o.slug}`, [...(groups.get(`${o.topic}/${o.slug}`) ?? []), o])
  return [...groups.values()]
    .map(ws => ws.find(o => o.lang === w.lang) ?? ws.find(o => o.lang === 'en') ?? ws[0])
    .map(o => ({ o, s: score(o) }))
    .filter(x => x.s > 0)
    .sort((a, b) => b.s - a.s || b.o.date.localeCompare(a.o.date))
    .slice(0, limit)
    .map(x => x.o)
}

/** Older / newer post in the same language + topic. */
export function getNeighbours(w: Post): { prev?: Post; next?: Post } {
  const list = getPosts(w.lang, w.topic)
  const i = list.findIndex(o => o.slug === w.slug)
  return { next: list[i - 1], prev: list[i + 1] }
}

/** All tags with their posts (translations merged), A–Z. */
export function getTags(): { slug: string; items: ReturnType<typeof groupTranslations> }[] {
  const grouped = groupTranslations(getAllPosts())
  const slugs = [...new Set(grouped.flatMap(i => i.post.tags))].sort()
  return slugs.map(slug => ({ slug, items: grouped.filter(i => i.post.tags.includes(slug)) }))
}

/**
 * Series from contents/series/{id}.md, A–Z by title. The order of a series lives in its file (stages → parts),
 * so one post can be in several series. `items` = the published posts, in order.
 */
export function getAllSeries(): (Series & { items: ReturnType<typeof groupTranslations> })[] {
  const byId = new Map(groupTranslations(getAllPosts()).map(i => [`${i.post.topic}/${i.post.slug}`, i]))
  return readMdDir('series').filter(({ data }) => showDrafts || !data.draft).map(({ slug, data, content }) => {
    const stages: Stage[] = (Array.isArray(data.stages) ? data.stages : []).map(s => ({
      title: String(s.title ?? ''),
      parts: (Array.isArray(s.parts) ? s.parts : []).map((p: Record<string, unknown>) =>
        p.post ? { post: String(p.post) } : { planned: String(p.planned ?? '') }),
    }))
    return {
      slug,
      title: String(data.title ?? titleCase(slug)),
      description: String(data.description ?? ''),
      level: levelOf(data.level),
      draft: !!data.draft,
      cover: String(data.cover ?? ''),
      body: content.trim(),
      stages,
      items: stages.flatMap(s => s.parts).flatMap(p => ('post' in p && byId.get(p.post)) || []),
    }
  }).sort((a, b) => a.title.localeCompare(b.title))
}

/** contents/site.md: site name, description, contact; body = longer "about" text. */
export function getSite() {
  const { data, content } = matter(fs.readFileSync(path.join(contentDir, 'site.md'), 'utf-8'))
  const name = String(data.name ?? 'Website')
  return {
    name,
    shortName: String(data.shortName ?? name),
    title: String(data.title ?? name),
    description: String(data.description ?? ''),
    tagline: String(data.tagline ?? ''),
    about: content.trim(),
    keywords: (Array.isArray(data.keywords) ? data.keywords : []).map(String),
    email: String(data.email ?? ''),
    links: Object.fromEntries(Object.entries(data.links ?? {}).filter(([, v]) => v).map(([k, v]) => [k, String(v)])) as Record<string, string>,
  }
}

/** content/pages/{slug}.md, e.g. the FAQ. */
export function getPage(slug: string): { title: string; description: string; body: string } | null {
  const p = readMdDir('pages').find(x => x.slug === slug)
  return p ? { title: String(p.data.title ?? titleCase(slug)), description: String(p.data.description ?? ''), body: p.content.trim() } : null
}

/** Interface dictionaries: content/ui/{code}.json (English first). */
export function getUiDictionaries(): Record<string, Record<string, string | Record<string, string>>> {
  const dir = path.join(contentDir, 'ui')
  const codes = fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5))
    .sort((a, b) => (a === 'en' ? -1 : b === 'en' ? 1 : a.localeCompare(b)))
  return Object.fromEntries(codes.map(c => [c, JSON.parse(fs.readFileSync(path.join(dir, `${c}.json`), 'utf-8'))]))
}
