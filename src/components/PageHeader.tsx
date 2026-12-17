/**
 * The one page title style. Every page except the home page starts with this, so titles sit in the same place.
 * Layout rule: pages use the full content column; long text is capped with `READING` (left-aligned, not centred).
 */
export const READING = 'max-w-2xl'

export default function PageHeader({ title, intro }: { title: React.ReactNode; intro?: React.ReactNode }) {
  return (
    <header className="mb-8">
      <h1 className="text-3xl font-bold leading-tight sm:text-4xl">{title}</h1>
      {intro && <p className={`mt-2 ${READING} text-lg text-dim`}>{intro}</p>}
    </header>
  )
}
