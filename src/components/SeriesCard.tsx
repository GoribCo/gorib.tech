import Link from 'next/link'
import type { getAllSeries } from '@/lib/content'
import { asset } from '@/lib/url'
import { T } from './I18n'

export default function SeriesCard({ c }: { c: ReturnType<typeof getAllSeries>[number] }) {
  return (
    <Link href={`/series/${c.slug}/`} className="reveal group relative block">
      {/* Two "pages" behind the card: an anthology is a stack of posts. They fan out on hover. */}
      <span aria-hidden className="absolute inset-0 rounded-3xl bg-fuchsia-300/70 dark:bg-fuchsia-900/70 transition-transform duration-500 group-hover:translate-x-2 group-hover:rotate-3" />
      <span aria-hidden className="absolute inset-0 rounded-3xl bg-indigo-300/70 dark:bg-indigo-900/70 transition-transform duration-500 group-hover:-translate-x-1.5 group-hover:-rotate-2" />
      <div className="relative flex h-full min-h-48 flex-col justify-end overflow-hidden rounded-3xl bg-gradient-to-br from-slate-800 via-indigo-900 to-violet-800 p-6 text-white shadow-sm group-hover:shadow-xl group-hover:-translate-y-0.5 transition-all duration-300">
        {c.cover && <img src={asset(c.cover)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50 group-hover:scale-105 transition-transform duration-500" />}
        <div dir="auto" className="relative">
          <span className="text-xs font-bold uppercase tracking-widest text-white/70"><T k="count.posts" n={c.items.length} /></span>
          <h2 className="mt-1 text-2xl font-extrabold">{c.title}</h2>
          {c.description && <p className="mt-1 text-sm text-white/80 line-clamp-2">{c.description}</p>}
        </div>
      </div>
    </Link>
  )
}
