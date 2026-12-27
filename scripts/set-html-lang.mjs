// Runs after `next build`. The layout is shared by all pages, so Next.js writes <html lang="en"> everywhere. This puts
// the right language into the files of out/{lang}/, for search engines and tools that do not run JavaScript.
import fs from 'fs'
import path from 'path'

const { languages } = JSON.parse(fs.readFileSync('contents/languages.json', 'utf-8'))
let n = 0
for (const { code } of languages.filter(l => l.code !== 'en')) {
  const dir = path.join('out', code)
  if (!fs.existsSync(dir)) continue // no posts in this language yet
  for (const f of fs.readdirSync(dir, { recursive: true }).filter(f => f.endsWith('.html'))) {
    const file = path.join(dir, f)
    const html = fs.readFileSync(file, 'utf-8')
    const fixed = html.replace(/(<html\b[^>]*?\slang=")en"/, `$1${code}"`)
    if (fixed === html) { console.error(`❌ ${file}: no <html lang="en"> to change`); process.exit(1) }
    fs.writeFileSync(file, fixed)
    n++
  }
}
console.log(`<html lang> set in ${n} pages`)
