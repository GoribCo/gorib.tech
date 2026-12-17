import fs from 'fs'
import path from 'path'
import * as hb from 'harfbuzzjs'
import sharp from 'sharp'
import { getSite } from './content'
import { CORE, RINGS, clothOf, shapeOf } from './shapes'

/**
 * Social preview card (1200×630 PNG), made at build time.
 * Text is shaped with HarfBuzz and drawn as paths: next/og cannot join Bangla letters correctly.
 */
const W = 1200
const H = 630
const MARGIN = 72

const load = (file: string) => {
  const face = new hb.Face(new hb.Blob(new Uint8Array(fs.readFileSync(path.join(process.cwd(), 'src/assets/fonts', file)))))
  return { face, font: new hb.Font(face) }
}
// Hind Siliguri: Latin and Bangla. Hind (same design): Devanagari, for Hindi.
const MAIN = load('HindSiliguri-Bold.ttf')
const DEVANAGARI = load('Hind-Bold.ttf')
const UPEM = MAIN.face.upem

/** One word → glyph paths and width, in units of the main font. */
function shapeWord(word: string) {
  // Devanagari letters only: Bangla shares the full stop । (U+0964) with Hindi
  const { face, font } = /[\u0900-\u0963\u0966-\u097F]/.test(word) ? DEVANAGARI : MAIN
  const k = UPEM / face.upem
  const buffer = new hb.Buffer()
  buffer.addText(word)
  buffer.guessSegmentProperties()
  hb.shape(font, buffer)
  const pos = buffer.getGlyphPositions()
  let x = 0
  const paths = buffer.getGlyphInfos().map((g, i) => {
    const p = pos[i]
    const d = `<path transform="translate(${x + p.xOffset} ${p.yOffset})" d="${font.glyphToPath(g.codepoint)}"/>`
    x += p.xAdvance
    return d
  })
  return { svg: k === 1 ? paths.join('') : `<g transform="scale(${k})">${paths.join('')}</g>`, width: x * k }
}

const SPACE = 240

/** Breaks `text` into lines no wider than `max` px at `size` px. */
function layout(text: string, size: number, max: number) {
  const lines: { svg: string; width: number }[] = []
  for (const word of text.split(/\s+/).filter(Boolean).map(shapeWord)) {
    const line = lines.at(-1)
    if (line && ((line.width + SPACE + word.width) * size) / UPEM <= max) {
      line.svg += `<g transform="translate(${line.width + SPACE} 0)">${word.svg}</g>`
      line.width += SPACE + word.width
    } else lines.push({ ...word })
  }
  return lines
}

const draw = (lines: { svg: string }[], size: number, y: number, gap = 1.22) =>
  lines.map((l, i) => `<g transform="translate(${MARGIN} ${y + i * size * gap}) scale(${size / UPEM} ${-size / UPEM})">${l.svg}</g>`).join('')

/** Largest size at which the title fits its box. */
function title(text: string, max: number) {
  for (const size of [84, 74, 66, 58, 50]) {
    const lines = layout(text, size, max)
    if (lines.length <= 4 && lines.every(l => (l.width * size) / UPEM <= max)) return { size, lines }
  }
  const lines = layout(text, 46, max)
  return { size: 46, lines: lines.slice(0, 5) }
}

const png = async (bg: string, ink: string, body: string) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${bg}"/><g fill="${ink}">${body}</g></svg>`
  return new Response(new Uint8Array(await sharp(Buffer.from(svg)).png({ palette: true }).toBuffer()), { headers: { 'Content-Type': 'image/png' } })
}

/** Post card: title on the topic's colour, with its stitched shape on the right. */
export function postImage({ heading, topic, shape, color }: { heading: string; topic: string; shape: string; color: string }) {
  const { bg, thread } = clothOf(color)
  const d = shapeOf(shape)
  const rings = RINGS.map(r => `<path d="${d}" transform="scale(${r})" vector-effect="non-scaling-stroke" stroke-width="6.5" stroke-dasharray="21 18"/>`).join('')
  const art = `<g transform="translate(990 315) scale(2.9)"><path d="${d}" transform="scale(${CORE})"/><g fill="none" stroke="${thread}" stroke-linecap="round" opacity=".8">${rings}</g></g>`
  // Plain cloth under the text so the stitches never run behind it
  const t = title(heading, 640)
  return png(bg, thread, `${art}<rect width="740" height="${H}" fill="${bg}"/>${draw(t.lines, t.size, MARGIN + t.size * 0.85)}${draw(layout(getSite().name, 36, 600), 36, H - MARGIN)}${draw(layout(topic, 30, 600), 30, H - MARGIN - 52)}`)
}

/** Site card: the English tagline next to the mark, with the names of the other reading languages below it. */
export function siteImage(tagline: string, languages: string[]) {
  const hero = fs.readFileSync(path.join(process.cwd(), 'public/hero.svg'), 'utf-8').replace(/^<svg[^>]*>|<\/svg>\s*$/g, '')
  const a = layout(tagline, 70, 600)
  let y = MARGIN + 60
  let text = draw(a, 70, y)
  y += (a.length - 1) * 70 * 1.22 + 90
  let x = 0
  let names = ''
  for (const n of languages.map(shapeWord)) { names += `<g transform="translate(${x} 0)">${n.svg}</g>`; x += n.width + SPACE * 4 }
  text += draw([{ svg: names }], 38, y)
  return png(clothOf('red').bg, '#fff', `<g transform="translate(985 315) scale(1.75)">${hero}</g><rect width="690" height="${H}" fill="${clothOf('red').bg}"/>${text}${draw(layout(getSite().name, 36, 600), 36, H - MARGIN)}`)
}
