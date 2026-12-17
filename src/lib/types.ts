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
  cover: string // optional image (URL or path under public/)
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

/** A part is a post ("{topic}/{slug}") or a title that has no post yet. */
export interface Stage {
  title: string
  parts: ({ post: string } | { planned: string })[]
}

export interface Series {
  slug: string // folder name in contents/series/
  level: Level | ''
  draft: boolean
  cover: string
  text: Localized<{ title: string; description: string; body: string; stages: Stage[] }>
  stages: Stage[] // from the English file (or the first one): decides the order
  items: PostItem[] // the published posts, in order
}
