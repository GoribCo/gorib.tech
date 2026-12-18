import { asset } from '@/lib/url'

/** Photo, or initials. */
export default function AuthorAvatar({ author: a, size = 48 }: { author: { name: string; photo?: string }; size?: number }) {
  const style = { width: size, height: size }
  if (a.photo) return <img src={asset(a.photo)} alt="" style={style} className="shrink-0 rounded-md object-cover" />
  return (
    <span aria-hidden style={{ ...style, fontSize: size * 0.38 }} className="flex shrink-0 items-center justify-center rounded-md bg-fill font-bold text-white">
      {a.name.split(/\s+/).map(p => [...p][0]).slice(0, 2).join('').toUpperCase()}
    </span>
  )
}
