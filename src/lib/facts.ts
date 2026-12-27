import type { PostFacts, PostItem } from './types'

/** What the filters of the post list need of a post, small enough to send for every post. */
export const factsOf = (i: PostItem): PostFacts => ({ topic: i.post.topic, level: i.post.level, langs: i.versions.map(v => v.lang) })
