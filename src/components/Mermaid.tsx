'use client'

import { useEffect, useId, useState } from 'react'
import { T } from './I18n'

/** Diagram from a ```mermaid block. The library (large) is downloaded only by pages that have one. */
export default function Mermaid({ source, title }: { source: string; title?: string }) {
  const id = 'diagram' + useId().replace(/\W/g, '')
  const [svg, setSvg] = useState('')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let latest = 0
    const draw = async () => {
      const run = ++latest
      try {
        const { default: mermaid } = await import('mermaid')
        const css = getComputedStyle(document.documentElement)
        const c = (name: string) => css.getPropertyValue(`--${name}`).trim()
        const fontFamily = getComputedStyle(document.body).fontFamily
        // Labels are measured while drawing, so the font (Latin or Bangla part) has to be there first
        await document.fonts.load(`16px ${fontFamily}`, source).catch(() => {})
        if (run !== latest) return
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          suppressErrorRendering: true,
          theme: 'base',
          fontFamily,
          themeVariables: {
            darkMode: document.documentElement.classList.contains('dark'),
            fontFamily, fontSize: '16px',
            background: c('page'), mainBkg: c('soft'), textColor: c('ink'), lineColor: c('dim'),
            primaryColor: c('soft'), primaryTextColor: c('ink'), primaryBorderColor: c('link'),
            secondaryColor: c('page'), secondaryTextColor: c('ink'), secondaryBorderColor: c('line'),
            tertiaryColor: c('page'), tertiaryTextColor: c('ink'), tertiaryBorderColor: c('line'),
            noteBkgColor: c('page'), noteTextColor: c('ink'), noteBorderColor: c('line'),
            edgeLabelBackground: c('page'),
          },
        })
        const out = await mermaid.render(id, source)
        if (run !== latest) return
        setSvg(out.svg)
        setFailed(false)
      } catch {
        if (run === latest) { setSvg(''); setFailed(true) }
      }
    }
    draw()
    // Draw again in the new colours when the theme changes
    let dark = document.documentElement.classList.contains('dark')
    const watch = new MutationObserver(() => {
      const now = document.documentElement.classList.contains('dark')
      if (now !== dark) { dark = now; draw() }
    })
    watch.observe(document.documentElement, { attributeFilter: ['class'] })
    return () => { latest = -1; watch.disconnect() }
  }, [id, source])

  // Wide diagrams shrink to 85% of their size at most (globals.css), then scroll
  const width = Number(svg.match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+)/)?.[1] ?? 0)
  return (
    <figure className="wide diagram">
      {svg ? (
        <div role="img" aria-label={title ?? source} tabIndex={0} className="fade-in overflow-x-auto"
          style={{ '--w': `${width}px` } as React.CSSProperties} dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        <>
          {failed && <p className="text-dim"><T k="diagram.failed" /></p>}
          <pre tabIndex={0} dir="ltr"><code>{source}</code></pre>
        </>
      )}
      {title && <figcaption className="mt-2 text-dim">{title}</figcaption>}
    </figure>
  )
}
