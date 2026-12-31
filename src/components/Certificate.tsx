'use client'

import { useEffect, useRef, useState } from 'react'
import { asset } from '@/lib/url'
import { useI18n } from './I18n'

const W = 1600, H = 1130
const INK = '#17203a', DIM = '#56607a', RED = '#b3203a', BLUE = '#1f3f7a', GOLD = '#e0a11b'

const load = (src: string) => new Promise<HTMLImageElement>((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src })

/**
 * A picture for a reader who marked every part of a finished roadmap as read. Drawn in the browser: the name is not stored or sent.
 * It says "completed", with a line that there was no exam, because nobody has checked anything.
 */
export default function Certificate({ title, lang, parts }: { title: string; lang: string; parts: number }) {
  const { t, locale } = useI18n()
  const [name, setName] = useState('')
  const canvas = useRef<HTMLCanvasElement>(null)
  const [canShare, setCanShare] = useState(false)
  useEffect(() => {
    try { setCanShare(!!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] })) } catch {}
  }, [])

  useEffect(() => {
    let current = true
    const draw = async () => {
      const el = canvas.current!
      const c = el.getContext('2d')!
      const family = getComputedStyle(el).fontFamily
      const lines = [t('cert.completed'), name, title, t('cert.parts', { n: parts }), t('cert.note')]
      const [logo] = await Promise.all([
        load(asset('/logo.svg')).catch(() => null),
        ...['400', '700'].map(w => document.fonts.load(`${w} 40px ${family}`, lines.join(' ')).catch(() => {})),
      ])
      if (!current) return
      c.fillStyle = '#ffffff'
      c.fillRect(0, 0, W, H)
      // Rows of running stitches around the page, as on the edge of a kantha
      c.lineWidth = 7
      c.lineCap = 'round'
      ;[[36, RED], [62, BLUE], [88, GOLD], [114, RED]].forEach(([inset, color], i) => {
        const edge = inset as number
        c.strokeStyle = color as string
        for (const [x1, y1, x2, y2] of [[edge, edge, W - edge, edge], [W - edge, edge, W - edge, H - edge], [W - edge, H - edge, edge, H - edge], [edge, H - edge, edge, edge]]) {
          // A whole number of stitches on each side, so that the corners close
          const length = Math.hypot(x2 - x1, y2 - y1)
          const step = length / Math.round(length / 34)
          c.setLineDash([step * 0.55, step * 0.45])
          c.lineDashOffset = i % 2 ? step / 2 : 0
          c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke()
        }
      })
      c.setLineDash([])
      c.textAlign = 'center'
      c.textBaseline = 'alphabetic'
      /** One line, smaller when it would not fit. */
      const write = (text: string, y: number, size: number, weight: number, color: string) => {
        c.fillStyle = color
        for (let s = size; ; s -= 2) {
          c.font = `${weight} ${s}px ${family}`
          if (s <= 24 || c.measureText(text).width <= W - 360) break
        }
        c.fillText(text, W / 2, y)
      }
      if (logo) c.drawImage(logo, W / 2 - 48, 185, 96, 96)
      write(name.trim() || t('cert.name'), 440, 92, 700, name.trim() ? INK : '#cfd6e4')
      c.strokeStyle = RED
      c.lineWidth = 6
      c.setLineDash([22, 18])
      c.beginPath(); c.moveTo(W / 2 - 300, 490); c.lineTo(W / 2 + 300, 490); c.stroke()
      c.setLineDash([])
      write(t('cert.completed'), 580, 40, 400, DIM)
      write(title, 675, 64, 700, INK)
      write(`${t('cert.parts', { n: parts })}, ${new Date().toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })}`, 755, 38, 400, INK)
      write('Gorib.tech', 885, 46, 700, RED)
      write(t('cert.note'), 945, 28, 400, DIM)
    }
    draw()
    return () => { current = false }
  }, [name, title, parts, t, locale])

  const save = () => canvas.current!.toBlob(async blob => {
    if (!blob) return
    const file = new File([blob], 'gorib-tech.png', { type: 'image/png' })
    if (canShare) return navigator.share({ files: [file] }).catch(() => {})
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = file.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }, 'image/png')

  return (
    <section aria-labelledby="cert" className="rise mt-8 border-y border-line py-6">
      <h2 id="cert" className="text-xl font-bold">{t('cert.title')}</h2>
      <form onSubmit={e => { e.preventDefault(); save() }} className="mt-3">
        <label htmlFor="cert-name" className="block">{t('cert.name')}</label>
        <div className="mt-1 flex flex-wrap gap-2">
          <input id="cert-name" value={name} onChange={e => setName(e.target.value)} required maxLength={60} autoComplete="name" aria-describedby="cert-privacy"
            className="min-w-0 flex-1 basis-56 rounded-md border border-dim bg-page px-4 py-2.5" />
          <button className="min-h-11 rounded-md bg-fill px-5 font-bold text-white hover:opacity-90">{t(canShare ? 'cert.share' : 'cert.download')}</button>
        </div>
        <p id="cert-privacy" className="mt-2 text-dim">{t('cert.privacy')}</p>
      </form>
      <canvas ref={canvas} width={W} height={H} role="img" aria-label={`${name}. ${t('cert.completed')} ${title}`} lang={lang} className="mt-4 h-auto w-full rounded-md border border-line" />
    </section>
  )
}
