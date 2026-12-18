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
const LEVELS = ['beginner', 'intermediate', 'advanced']
const posts = new Map() // topic/slug -> langs
const drafts = new Map() // topic/slug -> true when its English (or first) version is a draft

// Opening code fences (``` or ~~~) that name no language, e.g. ```js is fine, ``` is not
function unlabelledFences(text) {
  let open = null, n = 0
  for (const line of text.split('\n')) {
    const m = line.match(/^\s*(`{3,}|~{3,})\s*(\S*)/)
    if (!m) continue
    if (!open) { open = m[1]; if (!m[2]) n++ }
    else if (m[1][0] === open[0] && m[1].length >= open.length && !m[2]) open = null
  }
  return n
}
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
      if (data.level && !LEVELS.includes(data.level)) errors.push(`${file}: level must be ${LEVELS.join(', ')} (got "${data.level}")`)
      const bare = unlabelledFences(content)
      if (bare) warnings.push(`${file}: ${bare} code block(s) without a language, e.g. \`\`\`js (use \`\`\`text for plain text)`)
      if (data.tags && !Array.isArray(data.tags)) errors.push(`${file}: tags must be a list, e.g. [database, performance]`)
      if (!content.trim()) errors.push(`${file}: empty text`)
      const key = `${topic}/${slug}`
      posts.set(key, [...(posts.get(key) ?? []), lang])
      if (lang === 'en' || !drafts.has(key)) drafts.set(key, !!data.draft)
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

// Series: contents/series/{id}/{lang}.md. The English file (or the first) decides the stages and parts.
for (const id of subdirs(path.join(root, 'series'))) {
  const langs = mdFiles(path.join(root, 'series', id)).map(f => f.slice(0, -3)).filter(l => languages.includes(l))
  if (!langs.length) continue
  const main = langs.includes('en') ? 'en' : langs[0]
  const file = `contents/series/${id}/${main}.md`
  const { data } = read(path.join(root, 'series', id, `${main}.md`))
  if (data.level && !LEVELS.includes(data.level)) errors.push(`${file}: level must be ${LEVELS.join(', ')} (got "${data.level}")`)
  const stages = Array.isArray(data.stages) ? data.stages : []
  if (!stages.length) warnings.push(`${file}: no stages yet`)
  const seen = new Set()
  stages.forEach((st, i) => (Array.isArray(st?.parts) ? st.parts : []).forEach((p, j) => {
    const where = `${file}: stage ${i + 1}, part ${j + 1}`
    if (!p?.post && !p?.planned) return errors.push(`${where}: needs "post: topic/slug" or "planned: Title"`)
    if (!p.post) return
    const key = String(p.post)
    if (!posts.has(key)) errors.push(`${where}: no post contents/posts/${key}/`)
    else if (!data.draft && drafts.get(key)) warnings.push(`${where}: ${key} is a draft, so this published series shows it as "Coming soon"`)
    if (seen.has(key)) errors.push(`${where}: ${key} is in this series twice`)
    seen.add(key)
  }))
  // Translations repeat the same stages and parts, in the same order
  const shape = st => (Array.isArray(st) ? st : []).map(x => (Array.isArray(x?.parts) ? x.parts.length : 0)).join(',')
  for (const l of langs.filter(l => l !== main)) {
    const other = read(path.join(root, 'series', id, `${l}.md`)).data.stages
    if (other !== undefined && shape(other) !== shape(stages))
      warnings.push(`contents/series/${id}/${l}.md: stages and parts do not match ${main}.md (parts per stage: ${shape(other) || 'none'} instead of ${shape(stages)})`)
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

// Ads (README → Advertising). Read the env files in the order Next.js uses for a build; set variables win.
for (const f of ['.env.production.local', '.env.local', '.env.production', '.env']) if (fs.existsSync(f)) process.loadEnvFile(f)
{
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? ''
  const slot = process.env.NEXT_PUBLIC_ADSENSE_SLOT ?? ''
  if (client && !/^ca-pub-\d{16}$/.test(client)) errors.push(`NEXT_PUBLIC_ADSENSE_CLIENT: "${client}" should be ca-pub- and 16 digits, as AdSense shows it`)
  if (slot && !/^\d+$/.test(slot)) errors.push(`NEXT_PUBLIC_ADSENSE_SLOT: "${slot}" should be the ad unit's number, as AdSense shows it`)
  if (slot && !client) warnings.push('NEXT_PUBLIC_ADSENSE_SLOT is set without NEXT_PUBLIC_ADSENSE_CLIENT, so no ads are shown')
}
// Text pages can differ with ads on and off: <!-- if ads -->…<!-- end --> and <!-- if no ads -->…<!-- end -->
for (const id of subdirs(path.join(root, 'pages'))) for (const f of mdFiles(path.join(root, 'pages', id))) {
  const file = `contents/pages/${id}/${f}`
  const text = fs.readFileSync(path.join(root, 'pages', id, f), 'utf-8')
  const opens = (text.match(/<!-- if (no )?ads -->/g) ?? []).length
  if (opens !== (text.match(/<!-- end -->/g) ?? []).length) errors.push(`${file}: every "<!-- if ads -->" or "<!-- if no ads -->" needs its own "<!-- end -->"`)
  if (id === 'privacy') for (const tag of ['<!-- if ads -->', '<!-- if no ads -->'])
    if (!text.includes(tag)) errors.push(`${file}: no "${tag} … <!-- end -->" section. The Privacy page must say what happens with ads on and with ads off`)
}

warnings.forEach(w => console.warn(`⚠️  ${w}`))
errors.forEach(e => console.error(`❌ ${e}`))
console.log(`Content check: ${posts.size} posts, ${authors.size} authors — ${errors.length} errors, ${warnings.length} warnings`)
process.exit(errors.length ? 1 : 0)
