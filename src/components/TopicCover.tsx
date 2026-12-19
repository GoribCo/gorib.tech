import { CORE, RINGS, clothOf, shapeOf } from '@/lib/shapes'

/** Cover art drawn in code: the topic's shape, stitched outwards on its sari colour. */
export default function TopicCover({ shape, color }: { shape: string; color: string }) {
  const d = shapeOf(shape)
  const { bg, thread } = clothOf(color)
  return (
    <svg viewBox="-96 -54 192 108" preserveAspectRatio="xMidYMid slice" aria-hidden className="block h-full w-full" style={{ background: bg }}>
      <path d={d} transform={`scale(${CORE})`} fill={thread} />
      <g className="rings" fill="none" stroke={thread} strokeWidth="2.6" strokeLinecap="round" strokeDasharray="8 7">
        {RINGS.map(r => <path key={r} d={d} transform={`scale(${r})`} vectorEffect="non-scaling-stroke" />)}
      </g>
    </svg>
  )
}

/** Small version for menus and chips. */
export function TopicIcon({ shape, color }: { shape: string; color: string }) {
  const { bg, thread } = clothOf(color)
  return (
    <svg viewBox="-60 -60 120 120" aria-hidden className="h-5 w-5 shrink-0 rounded" style={{ background: bg }}>
      <path className="turn" d={shapeOf(shape)} fill={thread} />
    </svg>
  )
}
