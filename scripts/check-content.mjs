// Checks contents/ before a build. Errors stop the build; warnings are printed only.
// Run: npm run check   (also runs automatically before npm run build)
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'

const root = path.join(process.cwd(), 'contents')
const errors = []
const warnings = []
const read = f => matter(fs.readFileSync(f, 'utf-8'))
// Check the raw text: YAML silently rolls invalid dates over (2026-13-45 → 2027-02-14)
const rawDate = f => (fs.readFileSync(f, 'utf-8').match(/^date:\s*["']?([^"'\s]+)/m) ?? [])[1] ?? ''
const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s)) && new Date(s).toISOString().slice(0, 10) === s
const mdFiles = dir => (fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.md')) : [])
const slugify = s => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '')

const languages = JSON.parse(fs.readFileSync(path.join(root, 'languages.json'), 'utf-8')).languages.map(l => l.code)
const topics = Object.keys(JSON.parse(fs.readFileSync(path.join(root, 'topics.json'), 'utf-8')))
const posts = new Map() // topic/slug -> langs
const subdirs = dir => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name) : [])
const postsDir = path.join(root, 'posts')
const authors = new Set(subdirs(path.join(root, 'authors')))

// Layout: contents/posts/{topic}/{slug}/{lang}.md
for (const topic of subdirs(postsDir)) {
  if (!topics.includes(topic)) warnings.push(`contents/posts/${topic}/: topic not in topics.json (no icon/translated name)`)
  for (const slug of subdirs(path.join(postsDir, topic))) {
    const files = mdFiles(path.join(postsDir, topic, slug))
    if (!files.length) warnings.push(`contents/posts/${topic}/${slug}/: no {lang}.md files`)
    for (const f of files) {
      const lang = f.slice(0, -3)
      const file = `contents/posts/${topic}/${slug}/${f}`
      const full = path.join(postsDir, topic, slug, f)
      if (!languages.includes(lang)) { errors.push(`${file}: "${lang}" is not in languages.json`); continue }
      const { data, content } = read(full)
      if (!data.title) errors.push(`${file}: missing title`)
      if (!data.author) errors.push(`${file}: missing author`)
      else if (!authors.has(slugify(String(data.author)))) warnings.push(`${file}: no author folder contents/authors/${slugify(String(data.author))}/`)
      const d = rawDate(full)
      if (!validDate(d)) errors.push(`${file}: date must be a real YYYY-MM-DD date (got "${d}")`)
      if (!data.description) warnings.push(`${file}: missing description (used by search engines)`)
      if (data.tags && !Array.isArray(data.tags)) errors.push(`${file}: tags must be a list, e.g. [database, performance]`)
      if (!content.trim()) errors.push(`${file}: empty text`)
      const key = `${topic}/${slug}`
      posts.set(key, [...(posts.get(key) ?? []), lang])
    }
  }
}

// Every content item should exist in every language of languages.json
const needAll = (item, langs) => {
  const missing = languages.filter(l => !langs.includes(l))
  if (missing.length) warnings.push(`${item}: no ${missing.join(', ')} version`)
}
for (const [key, langs] of posts) needAll(`contents/posts/${key}/`, langs)

// Layout: contents/{authors,pages,series}/{id}/{lang}.md
for (const kind of ['authors', 'pages', 'series']) {
  for (const f of mdFiles(path.join(root, kind))) errors.push(`contents/${kind}/${f}: must be in a folder, e.g. contents/${kind}/${f.slice(0, -3)}/en.md`)
  for (const id of subdirs(path.join(root, kind))) {
    const langs = mdFiles(path.join(root, kind, id)).map(f => f.slice(0, -3))
    for (const lang of langs) {
      const file = `contents/${kind}/${id}/${lang}.md`
      if (!languages.includes(lang)) errors.push(`${file}: "${lang}" is not in languages.json`)
      const { data } = read(path.join(root, kind, id, `${lang}.md`))
      const name = kind === 'authors' ? 'name' : 'title'
      if (!data[name]) errors.push(`${file}: missing ${name}`)
      for (const [k, v] of Object.entries(data.links ?? {}))
        if (v && !/^https:\/\//.test(String(v))) errors.push(`${file}: link "${k}" must start with https://`)
    }
    needAll(`contents/${kind}/${id}/`, langs)
  }
}

// Interface text: every key in every language
const ui = Object.fromEntries(languages.map(l => {
  const f = path.join(root, 'ui', `${l}.json`)
  return [l, fs.existsSync(f) ? Object.keys(JSON.parse(fs.readFileSync(f, 'utf-8'))) : []]
}))
for (const l of languages) for (const k of ui.en) if (!ui[l].includes(k)) warnings.push(`contents/ui/${l}.json: missing "${k}"`)

{
  const file = 'contents/site.md'
  if (!fs.existsSync(path.join(root, 'site.md'))) errors.push(`${file}: missing (site name, description)`)
  else {
    const { data } = read(path.join(root, 'site.md'))
    if (!data.name) errors.push(`${file}: missing name`)
    if (!data.description) warnings.push(`${file}: missing description (used by search engines)`)
    if (data.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) errors.push(`${file}: email looks wrong`)
    for (const [k, v] of Object.entries(data.links ?? {}))
      if (v && !/^https:\/\//.test(v)) errors.push(`${file}: link "${k}" must start with https://`)
  }
}

warnings.forEach(w => console.warn(`⚠️  ${w}`))
errors.forEach(e => console.error(`❌ ${e}`))
console.log(`Content check: ${posts.size} posts, ${authors.size} authors — ${errors.length} errors, ${warnings.length} warnings`)
process.exit(errors.length ? 1 : 0)
