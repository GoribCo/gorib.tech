export interface Language {
  code: string
  name: string
  nativeName: string
  dir?: 'rtl'
}

/** One value per language code, e.g. { en: …, bn: … }. Pick with `pickLang()`. */
export type Localized<T> = Record<string, T>

export interface Topic {
  slug: string
  label: string
  shape: string // stitched cover shape, see lib/shapes.ts
  color: string // sari colour, see lib/shapes.ts
  count: number
  names?: Localized<string>
}

export type Level = 'beginner' | 'intermediate' | 'advanced'

export interface Post {
  lang: string
  topic: string
  topicLabel: string // in the post's own language
  shape: string
  color: string
  slug: string
  url: string
  title: string
  author: string
  authorSlug: string
  date: string // YYYY-MM-DD
  updated: string // YYYY-MM-DD, '' if never updated
  level: Level | ''
  draft: boolean // only ever true in `npm run dev`
  description: string
  minutes: number // reading time
  tags: string[] // tag slugs
  cover: string // optional image (site path or URL)
  facebook: string // optional link to a Facebook post about it
  content: string
}

/** What a card needs; keeps the text out of the pages' JavaScript data. */
export type CardPost = Omit<Post, 'content'>

/** One post in every language it exists in. `post` = the English version, or the first one. */
export interface PostItem {
  post: CardPost
  versions: CardPost[]
}

export interface Author {
  slug: string // = folder name in contents/authors/
  name: string
  photo: string // URL or path under public/, may be empty
  links: Record<string, string> // label → URL
  text: Localized<{ name: string; tagline: string; details: Record<string, string>; about: string }>
  posts: Post[] // newest first, all languages
}

/**
 * One part of a roadmap, numbered across the whole roadmap. `key` = "{topic}/{slug}" of its post, '' if only planned.
 * `item` is missing while the post is planned or still a draft: then the part shows as "Coming soon" with `titles`.
 */
export interface RoadmapPart {
  n: number
  key: string
  item?: PostItem
  titles: Localized<string>
}

/** What a card of a roadmap needs, without its parts and their posts. */
export type RoadmapSummary = Pick<Roadmap, 'slug' | 'level' | 'goal' | 'total'> & {
  text: Localized<{ title: string; description: string }>
  published: string[] // "{topic}/{slug}" of its published posts
}

/** /continue.json: what "Continue reading" on the home page needs of a roadmap. A part without `posts` is not published. */
export interface RoadmapOutline {
  titles: Localized<string>
  parts: { n: number; key: string; posts?: Localized<{ url: string; title: string }> }[]
}

/** What the filters of the post list need of a post. */
export interface PostFacts { topic: string; level: Level | ''; langs: string[] }

export interface RoadmapStage {
  titles: Localized<string>
  parts: RoadmapPart[]
}

export interface Roadmap {
  slug: string // folder name in contents/roadmaps/
  level: Level | ''
  draft: boolean
  featured: boolean // shown first on the home page
  goal: string // key in contents/goals.json, '' if none
  cover: string
  text: Localized<{ title: string; description: string; body: string }>
  stages: RoadmapStage[] // order from the English file (or the first one)
  total: number // all parts, planned ones included
  items: PostItem[] // the published posts, in order
}

/** /search.json. `text`: the headings of each post, by its address. */
export interface SearchData {
  items: PostItem[]
  text: Record<string, string>
  authors: { slug: string; name: string; photo: string; taglines: Localized<string> }[]
  glossary: Localized<{ term: string; text: string }[]>
}

/** `text`: plain text with `code`, no other Markdown. */
export interface GlossaryTerm { term: string; text: string; post?: { url: string; title: string; lang: string } }
