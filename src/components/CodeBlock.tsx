import { codeLabel, highlight } from '@/lib/highlight'
import CopyButton from './CopyButton'

/** Code block, highlighted at build time: file name or language, copy button, sideways scrolling. */
export default async function CodeBlock({ code, lang, title }: { code: string; lang: string; title?: string }) {
  const label = codeLabel(lang)
  const lines = await highlight(code, lang)
  return (
    <figure className="wide code">
      <figcaption>
        {title && <strong className="truncate" dir="ltr">{title}</strong>}
        {label && <span className="shrink-0 text-dim">{label}</span>}
        <CopyButton />
      </figcaption>
      {/* focusable, so that the keyboard can scroll it */}
      <pre tabIndex={0} dir="ltr"><code>
        {lines.map((line, i) => [
          i > 0 && '\n',
          ...line.map((t, j) => (t.kind ? <span key={`${i}-${j}`} className={`tok-${t.kind}`}>{t.text}</span> : t.text)),
        ])}
      </code></pre>
    </figure>
  )
}
