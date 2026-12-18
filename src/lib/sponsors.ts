import type { Localized } from './types'

/** One of the site's own ads: contents/sponsors/{id}/{lang}.md (README → Your own ads). */
export interface Sponsor {
  id: string
  topics: string[] // shown beside these topics, before Google's ads. Empty: anywhere, when Google has no ads on the site
  until: string // last day, YYYY-MM-DD, or ''
  text: Localized<{ title: string; description: string; image: string; url: string }>
}

/**
 * Which own ad goes into each ad space of a page. `spaces` = the topics around each space.
 * An ad for the topic comes first; otherwise the space is Google's (null), or, with `google` off, an ad for any topic.
 * No ad appears twice on a page. `turn` moves the start of the list, so that several ads take turns.
 */
export function placeSponsors(sponsors: Sponsor[], spaces: string[][], turn: number, google: boolean): (Sponsor | null)[] {
  const start = sponsors.length ? turn % sponsors.length : 0
  const left = [...sponsors.slice(start), ...sponsors.slice(0, start)]
  return spaces.map(topics => {
    let i = left.findIndex(s => s.topics.some(t => topics.includes(t)))
    if (i < 0 && !google) i = left.findIndex(s => !s.topics.length)
    return i < 0 ? null : left.splice(i, 1)[0]
  })
}
