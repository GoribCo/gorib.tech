export interface Language {
  code: string
  name: string
  nativeName: string
  flag: string
  dir?: 'rtl'
}

export interface Topic {
  slug: string
  label: string
  icon: string
  count: number
  names?: Record<string, string> // label per language code (topics.json)
}

export type Level = 'beginner' | 'intermediate' | 'advanced'

export interface Post {
  lang: string
  topic: string
  topicLabel: string // in the post's own language
  topicIcon: string
  slug: string
  url: string
  title: string
  author: string
  authorSlug: string
  date: string // YYYY-MM-DD
  description: string
  minutes: number // reading time
  tags: string[] // tag slugs
  level: Level | ''
  updated: string // YYYY-MM-DD, '' if never updated
  draft: boolean // only ever true in `npm run dev`
  cover: string // optional image (URL or path under public/)
  content: string
}

export interface Author {
  slug: string // = file name in contents/authors/
  name: string
  photo: string // URL or path under public/, may be empty
  tagline: string // one line, e.g. "Backend engineer"
  links: Record<string, string> // label → URL (website, instagram, linkedin, …)
  details: Record<string, string> // free label → value facts (Role, Languages, …)
  about: string // Markdown body of the author file
  posts: Post[] // newest first, all languages
}

/** A part is a post ("{topic}/{slug}") or a title that has no post yet. */
export interface Stage {
  title: string
  parts: ({ post: string } | { planned: string })[]
}

export interface Series {
  slug: string // file name in contents/series/
  title: string
  description: string
  level: Level | ''
  draft: boolean
  cover: string
  body: string // Markdown
  stages: Stage[]
}
