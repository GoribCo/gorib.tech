import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import { adBlocks } from './ads'
import { pickLang } from './pickLang'
import { mediaPath } from './url'
import type { Sponsor } from './sponsors'
import type { Author, CardPost, Language, Level, Localized, Post, PostItem, Roadmap, RoadmapPart, RoadmapStage, RoadmapSummary, Topic } from './types'

// Every content item is a folder with one file per language:
//   contents/posts/{topic}/{slug}/{lang}.md, contents/{roadmaps,authors,pages}/{id}/{lang}.md
const contentDir = path.join(process.cwd(), 'contents')
const postsDir = path.join(contentDir, 'posts')
const postFile = (lang: string, topic: string, slug: string) => path.join(postsDir, topic, slug, `${lang}.md`)

/** Drafts (`draft: true`) show up in `npm run dev` only, never in a build. */
const showDrafts = process.env.NODE_ENV !== 'production'

/**
 * Remembers the results of a loader during a build: every page needs all posts, and reading them again for each page
 * took over a minute per page with 400 posts. In `npm run dev` only for two seconds, enough for one page, so a changed
 * file shows on the next reload. Callers get the same arrays and objects, so they must not change them (`toSorted()`, not
 * `sort()`).
 */
function remember<A extends (string | undefined)[], R>(load: (...args: A) => R): (...args: A) => R {
  const results = new Map<string, R>()
  let since = 0
  return (...args) => {
    if (showDrafts && Date.now() - since > 2000) {
      results.clear()
      since = Date.now()
    }
    const key = args.join('\n')
    if (!results.has(key)) results.set(key, load(...args))
    return results.get(key)!
  }
}

const readJson = remember((file: string) => JSON.parse(fs.readFileSync(path.join(contentDir, file), 'utf-8')))
const readMd = (file: string) => matter(fs.readFileSync(file, 'utf-8'))

const subdirs = (dir: string) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name)
    : []

/** "Amara Okafor" → "amara-okafor"; keeps non-Latin letters. */
export const slugify = (name: string) =>
  name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '')

// YAML turns unquoted dates into Date objects
const ymd = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? ''))
const str = (v: unknown) => String(v ?? '')
const levelOf = (v: unknown): Level | '' => (['beginner', 'intermediate', 'advanced'].includes(String(v)) ? (v as Level) : '')
const titleCase = (slug: string) => slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
const strMap = (v: unknown) =>
  Object.fromEntries(Object.entries((v ?? {}) as Record<string, unknown>).filter(([, x]) => x)
    .map(([k, x]) => [k, Array.isArray(x) ? x.join(', ') : ymd(x)]))

const allLanguages = () => readJson('languages.json').languages as Language[]

/** contents/{dir}/{id}/{lang}.md → parsed files by language (known languages only), or null. */
const readItem = remember((dir: string, id: string): Localized<ReturnType<typeof readMd>> | null => {
  const files = allLanguages().map(l => [l.code, path.join(contentDir, dir, id, `${l.code}.md`)]).filter(([, f]) => fs.existsSync(f))
  return files.length ? Object.fromEntries(files.map(([code, f]) => [code, readMd(f)])) : null
})

const mapLang = <A, B>(v: Localized<A>, fn: (a: A) => B): Localized<B> =>
  Object.fromEntries(Object.entries(v).map(([k, a]) => [k, fn(a)]))

// ── Languages and topics ────────────────────────────────────────────────

/** Languages from languages.json that have at least one post, in file order. */
export const getLanguages = remember((): Language[] => {
  return allLanguages().filter(l => getPosts(l.code).length > 0)
})

export function getLanguage(code: string): Language | undefined {
  return getLanguages().find(l => l.code === code)
}

const topicMeta = () => readJson('topics.json') as Record<string, { shape?: string; color?: string; names?: Localized<string>; about?: Localized<string> }>
/** One line about a topic, by language. Not part of `Topic`, which is in the menus of every page. */
export const topicAbout = (slug: string): Localized<string> => topicMeta()[slug]?.about ?? {}
const topicLabel = (slug: string, lang: string) => {
  const m = topicMeta()[slug]
  return m?.names?.[lang] ?? m?.names?.en ?? titleCase(slug)
}

/** Topics that have posts in `lang`, ordered as in topics.json, unknown folders last. */
export const getTopics = remember((lang: string): Topic[] => {
  const meta = topicMeta()
  const order = Object.keys(meta)
  const rank = (slug: string) => (order.includes(slug) ? order.indexOf(slug) : order.length)
  return subdirs(postsDir)
    .map(slug => ({
      slug,
      shape: str(meta[slug]?.shape),
      color: str(meta[slug]?.color),
      label: topicLabel(slug, lang),
      names: meta[slug]?.names,
      count: getPosts(lang, slug).length,
    }))
    .filter(g => g.count > 0)
    .sort((a, b) => rank(a.slug) - rank(b.slug) || a.slug.localeCompare(b.slug))
})

/** Every topic across all languages (English labels); `count` = posts, translations counted once. */
export const getAllTopics = remember((): Topic[] => {
  const items = getAllItems()
  const all = new Map(getLanguages().flatMap(l => getTopics(l.code)).map(t => [t.slug, t]))
  const order = Object.keys(topicMeta())
  return [...all.values()]
    .map(t => ({ ...t, label: topicLabel(t.slug, 'en'), count: items.filter(i => i.post.topic === t.slug).length }))
    .sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug))
})

// ── Posts ───────────────────────────────────────────────────────────────

const FENCED = /^(`{3,}|~{3,}).*\n[\s\S]*?^\1.*$/gm

/** The text of the `##` and `###` headings, without Markdown marks (for search). */
export const headingsOf = (content: string) =>
  [...content.replace(FENCED, '').matchAll(/^#{2,3}\s+(.+)$/gm)].map(m => m[1].replace(/[*_`]|\[([^\]]*)\]\([^)]*\)/g, '$1').trim())
const words = (s: string) => s.split(/\s+/).filter(Boolean).length

/** 200 words a minute. Code is skimmed more than read, so its words count for a third. */
const readingMinutes = (content: string) => {
  const prose = words(content.replace(FENCED, ''))
  return Math.max(1, Math.round((prose + (words(content) - prose) / 3) / 200))
}

const parsePost = remember((lang: string, topic: string, slug: string): Post => {
  const { data, content } = readMd(postFile(lang, topic, slug))
  const authorSlug = slugify(String(data.author ?? 'Anonymous'))
  const author = readItem('authors', authorSlug)
  return {
    lang,
    topic,
    topicLabel: topicLabel(topic, lang),
    shape: str(topicMeta()[topic]?.shape),
    color: str(topicMeta()[topic]?.color),
    slug,
    url: `/${lang}/${topic}/${slug}/`,
    title: String(data.title ?? titleCase(slug)),
    author: str(author?.[pickLang(author, lang)].data.name ?? data.author ?? 'Anonymous'),
    authorSlug,
    date: ymd(data.date),
    level: levelOf(data.level),
    updated: ymd(data.updated),
    draft: !!data.draft,
    description: str(data.description),
    minutes: readingMinutes(content),
    tags: (Array.isArray(data.tags) ? data.tags : []).map((t: unknown) => slugify(String(t))),
    cover: mediaPath(`posts/${topic}/${slug}`, str(data.cover)),
    facebook: str(data.facebook),
    content,
  }
})

/** Posts in a language (optionally one topic), newest first. */
export const getPosts = remember((lang: string, topic?: string): Post[] => {
  return (topic ? [topic] : subdirs(postsDir))
    .flatMap(g => subdirs(path.join(postsDir, g))
      .filter(s => fs.existsSync(postFile(lang, g, s)))
      .map(s => parsePost(lang, g, s)))
    .filter(p => showDrafts || !p.draft)
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title))
})

export const getAllPosts = remember((): Post[] => {
  return getLanguages()
    .flatMap(l => getPosts(l.code))
    .sort((a, b) => b.date.localeCompare(a.date))
})

export function getPost(lang: string, topic: string, slug: string): Post | null {
  if (!fs.existsSync(postFile(lang, topic, slug))) return null
  const post = parsePost(lang, topic, slug)
  return post.draft && !showDrafts ? null : post
}

/** False for the address of a post (/{lang}/{topic}/{slug}/) or roadmap (/roadmaps/{slug}/) that does not exist or is still a draft. */
export function linkExists(href: string): boolean {
  const roadmap = href.match(/^\/roadmaps\/([\w-]+)\/?(?:[?#].*)?$/)?.[1]
  if (roadmap) return getAllRoadmaps().some(s => s.slug === roadmap)
  const [, lang, topic, slug] = href.match(/^\/(\w+)\/([\w-]+)\/([\w-]+)\/?(?:[?#].*)?$/) ?? []
  return !slug || !allLanguages().some(l => l.code === lang) || !!getPost(lang, topic, slug)
}

/** Every language this topic/slug exists in (including the current one). */
export function getTranslations(topic: string, slug: string): Language[] {
  return getLanguages().filter(l => getPost(l.code, topic, slug))
}

const keyOf = (p: { topic: string; slug: string }) => `${p.topic}/${p.slug}`
const toCard = ({ content: _, ...card }: Post): CardPost => card

/** One entry per post, with its language versions. Cards show the reader's language. */
export function groupTranslations(posts: Post[]): PostItem[] {
  const groups = new Map<string, CardPost[]>()
  for (const p of posts) groups.set(keyOf(p), [...(groups.get(keyOf(p)) ?? []), toCard(p)])
  return [...groups.values()].map(versions => ({ post: versions.find(p => p.lang === 'en') ?? versions[0], versions }))
}

/** Every post, translations merged, newest first. */
export const getAllItems = remember(() => groupTranslations(getAllPosts()))

/** Other posts to read next: shared tags first, then same topic. */
export function getRelated(p: Post, limit = 3): PostItem[] {
  const score = (o: CardPost) => o.tags.filter(t => p.tags.includes(t)).length * 2 + (o.topic === p.topic ? 1 : 0)
  return getAllItems()
    .filter(i => keyOf(i.post) !== keyOf(p))
    .map(i => ({ i, s: score(i.post) }))
    .filter(x => x.s > 0)
    .sort((a, b) => b.s - a.s || b.i.post.date.localeCompare(a.i.post.date))
    .slice(0, limit)
    .map(x => x.i)
}

/** Older / newer post in the same language + topic. */
export function getNeighbours(p: Post): { prev?: Post; next?: Post } {
  const list = getPosts(p.lang, p.topic)
  const i = list.findIndex(o => o.slug === p.slug)
  return { next: list[i - 1], prev: list[i + 1] }
}

/** All tags with their posts (translations merged), A–Z. */
export const getTags = remember((): { slug: string; items: PostItem[] }[] => {
  const grouped = getAllItems()
  const slugs = [...new Set(grouped.flatMap(i => i.post.tags))].sort()
  return slugs.map(slug => ({ slug, items: grouped.filter(i => i.post.tags.includes(slug)) }))
})

/** Too few posts to be a useful search result: the tag's page works, but is kept out of search engines and the sitemap. */
export const isThinTag = (t: { items: PostItem[] }) => t.items.length < 3

// ── Authors ─────────────────────────────────────────────────────────────

/** Everyone with a folder in contents/authors/ plus anyone named in a post's `author` without one. */
export const getAuthors = remember((): Author[] => {
  const posts = getAllPosts()
  const slugs = new Set([...subdirs(path.join(contentDir, 'authors')), ...posts.map(p => p.authorSlug)])
  return [...slugs].map(slug => {
    const own = posts.filter(p => p.authorSlug === slug)
    const files = readItem('authors', slug)
    const main = files?.[pickLang(files, 'en')].data ?? {}
    const name = str(main.name ?? own[0]?.author ?? titleCase(slug))
    return {
      slug,
      name,
      photo: str(main.photo),
      links: strMap(main.links),
      text: files
        ? mapLang(files, ({ data, content }) => ({ name: str(data.name ?? name), tagline: str(data.tagline), details: strMap(data.details), about: content.trim() }))
        : { en: { name, tagline: '', details: {}, about: '' } },
      posts: own,
    }
  }).sort((a, b) => a.name.localeCompare(b.name))
})

export function getAuthor(slug: string): Author | undefined {
  return getAuthors().find(a => a.slug === slug)
}

// ── Roadmaps ──────────────────────────────────────────────────────────────

type RawStage = { title?: unknown; parts?: { post?: unknown; planned?: unknown }[] }
const rawStages = (v: unknown): RawStage[] => (Array.isArray(v) ? v : [])
/** Text per language that exists, e.g. the stage titles from every file. */
const texts = (files: Localized<unknown>, get: (lang: string) => unknown): Localized<string> =>
  Object.fromEntries(Object.keys(files).map(l => [l, str(get(l))]).filter(([, t]) => t))

/**
 * Roadmaps A–Z by title. The order of a roadmap lives in its own files (stages → parts), so one post can be in several.
 * The English file decides order, level and draft; other languages bring their own titles and text, with the same
 * stages and parts in the same order (stage titles, planned titles).
 */
export const getAllRoadmaps = remember((): Roadmap[] => {
  const byKey = new Map(getAllItems().map(i => [keyOf(i.post), i]))
  return subdirs(path.join(contentDir, 'roadmaps')).flatMap(slug => {
    const files = readItem('roadmaps', slug)
    if (!files) return []
    const { data } = files[pickLang(files, 'en')]
    if (data.draft && !showDrafts) return []
    const raw = (l: string) => rawStages(files[l].data.stages)
    let n = 0
    const stages: RoadmapStage[] = rawStages(data.stages).map((s, i) => ({
      titles: texts(files, l => raw(l)[i]?.title),
      parts: (Array.isArray(s.parts) ? s.parts : []).map((p, j): RoadmapPart => {
        const key = p.post ? String(p.post) : ''
        const titles = texts(files, l => raw(l)[i]?.parts?.[j]?.planned)
        return { n: ++n, key, item: byKey.get(key), titles: Object.keys(titles).length ? titles : { en: titleCase(key.split('/')[1] ?? '') } }
      }),
    }))
    return [{
      slug,
      level: levelOf(data.level),
      draft: !!data.draft,
      featured: !!data.featured,
      goal: str(data.goal),
      cover: str(data.cover),
      text: mapLang(files, f => ({ title: str(f.data.title ?? titleCase(slug)), description: str(f.data.description), body: f.content.trim() })),
      stages,
      total: n,
      items: stages.flatMap(s => s.parts).flatMap(p => p.item ?? []),
    }]
  }).sort((a, b) => roadmapTitle(a).localeCompare(roadmapTitle(b)))
})

export const summaryOf = (s: Roadmap): RoadmapSummary => ({
  slug: s.slug, level: s.level, goal: s.goal, total: s.total,
  text: mapLang(s.text, ({ title, description }) => ({ title, description })),
  published: s.items.map(i => keyOf(i.post)),
})

export interface RoadmapPlace { roadmap: Roadmap; part: RoadmapPart; prev?: RoadmapPart; next?: RoadmapPart }

/** Every roadmap a post is in, with its part and the nearest published parts before and after (planned ones skipped). */
export function getRoadmapsOf(p: { topic: string; slug: string }): RoadmapPlace[] {
  return getAllRoadmaps().flatMap(roadmap => {
    const parts = roadmap.stages.flatMap(s => s.parts)
    const i = parts.findIndex(x => x.key === keyOf(p))
    if (i < 0) return []
    return [{ roadmap, part: parts[i], prev: parts.slice(0, i).findLast(x => x.item), next: parts.slice(i + 1).find(x => x.item) }]
  })
}

/** What a roadmap is for, in the order of the file (RoadmapFinder). */
export const getGoals = () => readJson('goals.json') as Record<string, Localized<string>>

/** English title, for metadata and lists outside the interface. */
export const roadmapTitle = (s: Roadmap) => s.text[pickLang(s.text, 'en')].title

// ── Site, pages, interface text ─────────────────────────────────────────

/** contents/site.md: site name, description, contact; body = longer "about" text. */
export function getSite() {
  const { data, content } = readMd(path.join(contentDir, 'site.md'))
  const name = String(data.name ?? 'Website')
  return {
    name,
    shortName: String(data.shortName ?? name),
    title: String(data.title ?? name),
    description: str(data.description),
    tagline: str(data.tagline),
    about: content.trim(),
    keywords: (Array.isArray(data.keywords) ? data.keywords : []).map(String),
    email: str(data.email),
    repository: str(data.repository).replace(/\/+$/, ''),
    links: strMap(data.links),
    googleVerification: str(data.googleVerification),
  }
}

/** contents/pages/{slug}/{lang}.md, e.g. the FAQ. */
export function getPage(slug: string): Localized<{ title: string; description: string; body: string }> | null {
  const files = readItem('pages', slug)
  return files && mapLang(files, ({ data, content }) => ({ title: str(data.title ?? titleCase(slug)), description: str(data.description), body: adBlocks(content.trim(), getSponsors().length > 0) }))
}

/** `read:` in contents/pages/glossary/en.md: the address of a term → "{topic}/{slug}" of the post that explains it. */
export const getGlossaryPosts = () => strMap(readItem('pages', 'glossary')?.en?.data.read)

/**
 * The site's own ads, A–Z by folder, without drafts and ads past their last day. The English file decides draft, topics
 * and until; the other languages bring their own title, description, picture and link (or use the English ones).
 */
export function getSponsors(): Sponsor[] {
  const today = new Date().toISOString().slice(0, 10)
  return subdirs(path.join(contentDir, 'sponsors')).sort().flatMap(id => {
    const files = readItem('sponsors', id)
    if (!files) return []
    const { data } = files[pickLang(files, 'en')]
    const until = ymd(data.until)
    if ((data.draft && !showDrafts) || (until && until < today)) return []
    return [{
      id,
      topics: (Array.isArray(data.topics) ? data.topics : []).map(String),
      until,
      text: mapLang(files, f => ({
        title: str(f.data.title), description: str(f.data.description),
        image: mediaPath(`sponsors/${id}`, str(f.data.image ?? data.image)), url: str(f.data.url ?? data.url),
      })),
    }]
  })
}

/** Pictures in contents/ that the site serves (app/media), as paths inside contents/: those beside a post, and those the ads use. */
export function getMedia(): string[] {
  const posts = new Set(getAllPosts().map(p => `posts/${keyOf(p)}`))
  return [...new Set([
    ...[...posts].flatMap(dir => fs.readdirSync(path.join(contentDir, dir)).filter(f => /\.(jpe?g|png|webp|avif|gif|svg)$/i.test(f)).map(f => `${dir}/${f}`)),
    ...getSponsors().flatMap(s => Object.values(s.text).map(t => t.image.replace('/media/', ''))),
  ])]
}

/** `file`: one of getMedia(). */
export const readMedia = (file: string) => fs.readFileSync(path.join(contentDir, file))

type Dict = Record<string, string | Record<string, string>>

/** Interface dictionaries: contents/ui/{code}.json, in the order of languages.json (others after). */
export const getUiDictionaries = remember((): Record<string, Dict> => {
  const dir = path.join(contentDir, 'ui')
  const order = allLanguages().map(l => l.code)
  const rank = (c: string) => (order.includes(c) ? order.indexOf(c) : order.length)
  const codes = fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5))
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
  return Object.fromEntries(codes.map(c => [c, JSON.parse(fs.readFileSync(path.join(dir, `${c}.json`), 'utf-8'))]))
})

/** Interface text in a fixed language, for metadata of /{lang}/… pages. (Pages themselves use <T>.) */
export function uiText(lang: string, key: string, vars: Record<string, string> = {}): string {
  const dicts = getUiDictionaries()
  const entry = dicts[lang]?.[key] ?? dicts.en[key] ?? key
  return (typeof entry === 'string' ? entry : entry.other).replace(/\{(\w+)\}/g, (m, v) => vars[v] ?? m)
}
