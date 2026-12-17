/**
 * The one page title style. Every page (except the banner pages: home, author, series) starts with this,
 * so titles sit in the same place, at the same size, with the same space below.
 * Layout rule: pages use the full content column; long text is capped with `READING` (left-aligned, not centred).
 */
export const READING = 'max-w-2xl'

export default function PageHeader({ title, kicker, intro, className = '' }:
  { title: React.ReactNode; kicker?: React.ReactNode; intro?: React.ReactNode; className?: string }) {
  return (
    <header className={`mb-8 ${className}`}>
      {kicker && <div className="mb-1 text-sm font-semibold text-indigo-600 dark:text-indigo-400">{kicker}</div>}
      <h1 dir="auto" className="text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white">{title}</h1>
      {intro && <p dir="auto" className={`mt-2 ${READING} text-lg text-gray-500 dark:text-gray-400`}>{intro}</p>}
    </header>
  )
}
