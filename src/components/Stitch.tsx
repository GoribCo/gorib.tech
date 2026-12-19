/** A row of stitches: `done` of `total` in the thread colour. */
export default function Stitch({ done = 0, total = 1, className = '' }: { done?: number; total?: number; className?: string }) {
  return (
    <span aria-hidden className={`relative block ${className}`}>
      <span className="stitch block text-line" />
      {/* Always there, so that the red thread can sew its way to the new length */}
      <span className="stitch sew absolute inset-y-0 start-0 text-thread" style={{ width: `${(done / total) * 100}%` }} />
    </span>
  )
}
