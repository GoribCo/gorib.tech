import { sections } from '@/components/MarkdownPage'
import { getGlossaryPosts, getPage, getPost } from './content'
import { idOf } from './idOf'
import type { GlossaryTerm } from './types'

export const glossaryLanguages = () => Object.keys(getPage('glossary') ?? {})

/** The terms of contents/pages/glossary/{lang}.md, each with the post that explains it, in this language or else in English. */
export function getGlossary(lang: string): GlossaryTerm[] {
  const posts = getGlossaryPosts()
  return sections(getPage('glossary')?.[lang]?.body ?? '').items.map(({ q, a }) => {
    const [topic, slug] = (posts[idOf(q)] ?? '').split('/')
    const post = slug ? getPost(lang, topic, slug) ?? getPost('en', topic, slug) : null
    return { term: q, text: a, ...(post && { post: { url: post.url, title: post.title, lang: post.lang } }) }
  })
}
