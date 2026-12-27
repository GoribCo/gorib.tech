import type { PostFacts, PostItem } from './types'

/** What the filters of the post list need of a post, small enough to send for every post. */
export const factsOf = (i: PostItem): PostFacts => ({ topic: i.post.topic, level: i.post.level, langs: i.versions.map(v => v.lang) })

/** Posts that a list shows at first, and adds with "Show more". */
export const FEED_PAGE = 10 // home page, one column
export const GRID_PAGE = 24 // full rows with two or three columns
