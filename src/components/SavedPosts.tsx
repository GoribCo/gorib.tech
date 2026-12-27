'use client'

import { useEffect, useState } from 'react'
import { useAllPosts } from '@/lib/useAllPosts'
import { useSaved } from '@/lib/readState'
import MoreButton from './MoreButton'
import PostCard from './PostCard'
import SaveButton from './SaveButton'
import { useI18n } from './I18n'

/** The posts this reader saved, the last saved first. */
export default function SavedPosts() {
  const { t } = useI18n()
  const { saved } = useSaved()
  const [ready, setReady] = useState(false) // the list is known only in the browser, so no "nothing saved" before that
  useEffect(() => setReady(true), [])
  const { posts, failed, retry } = useAllPosts(saved.size > 0)
  const list = [...saved].reverse().flatMap(key => posts?.find(i => `${i.post.topic}/${i.post.slug}` === key) ?? [])
  if (!ready) return null
  if (saved.size && !posts) return <MoreButton waiting failed={failed} onMore={retry} onRetry={retry} />
  if (!list.length) return <p>{t('saved.empty')}</p>
  return (
    <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
      {list.map(i => (
        <div key={i.post.url}>
          <PostCard item={i} />
          <p className="mt-2"><SaveButton id={`${i.post.topic}/${i.post.slug}`} small /></p>
        </div>
      ))}
    </div>
  )
}
