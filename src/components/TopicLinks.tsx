'use client'

import Link from 'next/link'
import type { Topic } from '@/lib/types'
import { TopicIcon } from './TopicCover'
import { chip } from './PostList'
import { useI18n } from './I18n'

/** Topics as links to the filtered post list. */
export default function TopicLinks({ topics }: { topics: Topic[] }) {
  const { locale, num } = useI18n()
  return (
    <div className="flex flex-wrap gap-2">
      {topics.map(g => (
        <Link key={g.slug} href={`/posts/?topic=${g.slug}`} className={chip(false)}>
          <TopicIcon {...g} />{g.names?.[locale] ?? g.label}<span className="text-dim">{num(g.count)}</span>
        </Link>
      ))}
    </div>
  )
}
