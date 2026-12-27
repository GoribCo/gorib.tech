'use client'

import { useState } from 'react'
import { GRID_PAGE } from '@/lib/facts'
import { useAllPosts } from '@/lib/useAllPosts'
import type { PostItem } from '@/lib/types'
import MoreButton from './MoreButton'
import PostCard from './PostCard'

/**
 * Posts of one language, tag or author as cards, a page at a time. `items`: only the first page, from the same order as
 * getAllItems(). `total`: how many there are. The others are found in /posts.json with `lang`, `tag` or `author`.
 */
export default function PostGrid({ items, total, lang, tag, author }: { items: PostItem[]; total: number; lang?: string; tag?: string; author?: string }) {
  const [limit, setLimit] = useState(GRID_PAGE)
  const wanted = Math.min(limit, total)
  const { posts, failed, retry } = useAllPosts(items.length < wanted)
  const all = posts?.filter(i => i.versions.some(v => (!lang || v.lang === lang) && (!author || v.authorSlug === author)) && (!tag || i.post.tags.includes(tag))) ?? items
  const waiting = !posts && all.length < wanted
  return <>
    <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
      {all.slice(0, limit).map(i => <PostCard key={i.post.url} item={i} lang={lang} />)}
    </div>
    {(waiting || (posts ? all.length : total) > limit) && <MoreButton waiting={waiting} failed={failed} onMore={() => setLimit(limit + GRID_PAGE)} onRetry={retry} />}
  </>
}
