'use client'

import { useCallback, useEffect, useState } from 'react'
import { asset } from './url'
import type { PostItem } from './types'

let request: Promise<PostItem[]> | undefined // once per visit, whichever list asks first

const load = () => (request ??= fetch(asset('/posts.json')).then(r => (r.ok ? r.json() : Promise.reject(new Error(`${r.status}`))))
  .catch(e => { request = undefined; throw e }))

/** Every post, newest first, from /posts.json. Loaded only when `needed`, so that pages stay small. */
export function useAllPosts(needed: boolean) {
  const [posts, setPosts] = useState<PostItem[]>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (needed && !posts && !failed) load().then(setPosts).catch(() => setFailed(true))
  }, [needed, posts, failed])
  return { posts, failed, retry: useCallback(() => setFailed(false), []) }
}
