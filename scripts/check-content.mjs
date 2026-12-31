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
const rawDate = (f, key = 'date') => (fs.readFileSync(f, 'utf-8').match(new RegExp(`^${key}:\\s*["']?([^"'\\s]+)`, 'm')) ?? [])[1] ?? ''
const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s)) && new Date(s).toISOString().slice(0, 10) === s
const mdFiles = dir => (fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.md')) : [])
const slugify = s => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '')

const languages = JSON.parse(fs.readFileSync(path.join(root, 'languages.json'), 'utf-8')).languages.map(l => l.code)
const topicMeta = JSON.parse(fs.readFileSync(path.join(root, 'topics.json'), 'utf-8'))
const topics = Object.keys(topicMeta)
const goalNames = JSON.parse(fs.readFileSync(path.join(root, 'goals.json'), 'utf-8'))
const goals = Object.keys(goalNames)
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
// A picture lies beside the text that shows it. Returns what is wrong with its name, or ''.
// readdir, not existsSync: a Mac ignores upper and lower case in names, the build server does not
const IMAGE = /^[\w.-]+\.(jpe?g|png|webp|avif|gif|svg)$/i
const imageProblem = (dir, name) => {
  const folder = `${path.relative(process.cwd(), dir)}/`
  if (!IMAGE.test(name)) return `must be the name of a picture in ${folder}, e.g. picture.jpg, without spaces (got "${name}")`
  return fs.readdirSync(dir).includes(name) ? '' : `no file ${folder}${name}`
}
const FENCES = /^\s*(`{3,}|~{3,}).*\n[\s\S]*?^\s*\1.*$/gm
// Files named by ![alt](file "title"), outside code
const imagesIn = text => [...text.replace(FENCES, '').replace(/`[^`\n]*`/g, '')
  .matchAll(/!\[[^\]]*\]\(([^)]*)\)/g)].map(m => m[1].trim().replace(/\s+["'].*["']$/, ''))
const subdirs = dir => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name) : [])
const postsDir = path.join(root, 'posts')
const authors = new Set(subdirs(path.join(root, 'authors')))

// Layout: contents/posts/{topic}/{slug}/{lang}.md
for (const topic of subdirs(postsDir)) {
  if (!topics.includes(topic)) warnings.push(`contents/posts/${topic}/: topic not in topics.json (no icon/translated name)`)
  for (const slug of subdirs(path.join(postsDir, topic))) {
    const files = mdFiles(path.join(postsDir, topic, slug))
    if (!files.length) warnings.push(`contents/posts/${topic}/${slug}/: no {lang}.md files`)
    const used = new Set()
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
      // > [!QUESTION] Question?  then ">" and "> Answer", with or without options in between
      const questions = content.replace(FENCES, '').split('\n').flatMap((line, i, all) => (/^>\s*\[!QUESTION\]/i.test(line) ? [all.slice(i)] : []))
      for (const [first, ...rest] of questions) {
        const end = rest.findIndex(x => !x.startsWith('>'))
        const quote = end < 0 ? rest : rest.slice(0, end)
        const gap = quote.findIndex(x => /^>\s*$/.test(x))
        if (!/\]\s+\S/.test(first) || gap < 0 || !quote.slice(gap).some(x => /^>\s*\S/.test(x)))
          errors.push(`${file}: "${first.slice(0, 60)}" needs the question on the same line, then a line with only ">", then the answer`)
        // With options: "> - [ ] wrong" and "> - [x] right", then the reason
        const options = quote.filter(x => /^>\s*[-*] \[[ xX]\]\s+\S/.test(x))
        if (options.length) {
          const right = options.filter(x => /^>\s*[-*] \[[xX]\]/.test(x)).length
          if (options.some(x => /\]\(/.test(x.replace(/^>\s*[-*] \[.\]/, '')))) errors.push(`${file}: "${first.slice(0, 60)}" has a link in an option; an option is a button, so put the link in the reason`)
          if (options.length < 2 || right !== 1) errors.push(`${file}: "${first.slice(0, 60)}" needs at least two options and exactly one marked [x] (has ${options.length}, ${right} marked)`)
          const after = quote.slice(quote.lastIndexOf(options.at(-1)) + 1)
          if (!/^>\s*$/.test(after[0] ?? '') || !after.some(x => /^>\s*\S/.test(x))) errors.push(`${file}: "${first.slice(0, 60)}" needs a line with only ">" after the options, then the reason`)
        }
      }
      if (data.facebook && !/^https:\/\/(www\.|m\.)?facebook\.com\/./.test(String(data.facebook))) errors.push(`${file}: facebook must be the link of a Facebook post, https://www.facebook.com/…`)
      for (const name of [...(data.cover ? [String(data.cover)] : []), ...imagesIn(content)]) {
        const problem = imageProblem(path.dirname(full), name)
        if (problem) errors.push(`${file}: picture: ${problem}`)
        used.add(name)
      }
      const key = `${topic}/${slug}`
      posts.set(key, [...(posts.get(key) ?? []), lang])
      if (lang === 'en' || !drafts.has(key)) drafts.set(key, !!data.draft)
    }
    for (const f of fs.readdirSync(path.join(postsDir, topic, slug)))
      if (IMAGE.test(f) && !used.has(f)) warnings.push(`contents/posts/${topic}/${slug}/${f}: no language of the post shows this picture`)
  }
}

// Every content item should exist in every language of languages.json
const needAll = (item, langs) => {
  const missing = languages.filter(l => !langs.includes(l))
  if (missing.length) warnings.push(`${item}: no ${missing.join(', ')} version`)
}
for (const [key, langs] of posts) needAll(`contents/posts/${key}/`, langs)

// Layout: contents/{authors,pages,roadmaps}/{id}/{lang}.md
for (const kind of ['authors', 'pages', 'roadmaps']) {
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

// Roadmaps: contents/roadmaps/{id}/{lang}.md. The English file (or the first) decides the stages and parts.
for (const id of subdirs(path.join(root, 'roadmaps'))) {
  const langs = mdFiles(path.join(root, 'roadmaps', id)).map(f => f.slice(0, -3)).filter(l => languages.includes(l))
  if (!langs.length) continue
  const main = langs.includes('en') ? 'en' : langs[0]
  const file = `contents/roadmaps/${id}/${main}.md`
  const { data } = read(path.join(root, 'roadmaps', id, `${main}.md`))
  if (data.level && !LEVELS.includes(data.level)) errors.push(`${file}: level must be ${LEVELS.join(', ')} (got "${data.level}")`)
  if (data.goal && !goals.includes(String(data.goal))) errors.push(`${file}: goal "${data.goal}" is not in goals.json (${goals.join(', ')})`)
  const stages = Array.isArray(data.stages) ? data.stages : []
  if (!stages.length) warnings.push(`${file}: no stages yet`)
  const seen = new Set()
  stages.forEach((st, i) => (Array.isArray(st?.parts) ? st.parts : []).forEach((p, j) => {
    const where = `${file}: stage ${i + 1}, part ${j + 1}`
    if (!p?.post && !p?.planned) return errors.push(`${where}: needs "post: topic/slug" or "planned: Title"`)
    if (!p.post) return
    const key = String(p.post)
    if (!posts.has(key)) errors.push(`${where}: no post contents/posts/${key}/`)
    else if (!data.draft && drafts.get(key)) warnings.push(`${where}: ${key} is a draft, so this published roadmap shows it as "Coming soon"`)
    if (seen.has(key)) errors.push(`${where}: ${key} is in this roadmap twice`)
    seen.add(key)
  }))
  // Translations repeat the same stages and parts, in the same order
  const shape = st => (Array.isArray(st) ? st : []).map(x => (Array.isArray(x?.parts) ? x.parts.length : 0)).join(',')
  for (const l of langs.filter(l => l !== main)) {
    const other = read(path.join(root, 'roadmaps', id, `${l}.md`)).data.stages
    if (other !== undefined && shape(other) !== shape(stages))
      warnings.push(`contents/roadmaps/${id}/${l}.md: stages and parts do not match ${main}.md (parts per stage: ${shape(other) || 'none'} instead of ${shape(stages)})`)
  }
}

// The site's own ads: contents/sponsors/{id}/{lang}.md. The English file decides draft, topics and until.
for (const f of mdFiles(path.join(root, 'sponsors'))) errors.push(`contents/sponsors/${f}: must be in a folder, e.g. contents/sponsors/${f.slice(0, -3)}/en.md`)
for (const id of subdirs(path.join(root, 'sponsors'))) {
  const dir = path.join(root, 'sponsors', id)
  const langs = mdFiles(dir).map(f => f.slice(0, -3))
  for (const l of langs.filter(l => !languages.includes(l))) errors.push(`contents/sponsors/${id}/${l}.md: "${l}" is not in languages.json`)
  if (!langs.includes('en')) { errors.push(`contents/sponsors/${id}/: no en.md`); continue }
  const main = read(path.join(dir, 'en.md')).data
  const missing = languages.filter(l => !langs.includes(l))
  // An ad is short, so a published one must be in every language
  if (missing.length) (main.draft ? warnings : errors).push(`contents/sponsors/${id}/: no ${missing.join(', ')} version`)
  for (const l of langs.filter(l => languages.includes(l))) {
    const file = `contents/sponsors/${id}/${l}.md`
    const { data } = read(path.join(dir, `${l}.md`))
    const image = String(data.image ?? main.image ?? '')
    const url = String(data.url ?? main.url ?? '')
    if (!data.title) errors.push(`${file}: missing title`)
    if (!/^https:\/\//.test(url) || !URL.canParse(url)) errors.push(`${file}: url must be a full link that starts with https:// (got "${url}")`)
    else if (!main.draft && /(^|\.)example\.com$/.test(new URL(url).hostname)) errors.push(`${file}: url is still the example link`)
    // Only a file beside the text: a picture from another site would tell that site about every reader, which the Privacy page rules out.
    const problem = imageProblem(dir, image)
    if (problem) errors.push(`${file}: image: ${problem}`)
    if (l !== 'en') for (const k of ['draft', 'topics', 'until']) if (k in data) warnings.push(`${file}: "${k}" counts only in en.md`)
  }
  if (main.topics !== undefined && !Array.isArray(main.topics)) errors.push(`contents/sponsors/${id}/en.md: topics must be a list, e.g. [databases, backend]`)
  else for (const t of main.topics ?? []) if (!topics.includes(t)) errors.push(`contents/sponsors/${id}/en.md: topic "${t}" is not in topics.json`)
  if ('until' in main) {
    const d = rawDate(path.join(dir, 'en.md'), 'until')
    if (!validDate(d)) errors.push(`contents/sponsors/${id}/en.md: until must be a real YYYY-MM-DD date (got "${d}")`)
    else if (d < new Date().toISOString().slice(0, 10)) warnings.push(`contents/sponsors/${id}/: ended on ${d}, so it is not shown`)
  }
}

for (const g of goals) for (const l of languages) if (!goalNames[g][l]) warnings.push(`contents/goals.json: "${g}" has no ${l} text`)

// Glossary: the same terms in the same order in every language, so that links such as /glossary/#cache work in all of them
{
  const terms = l => {
    const f = path.join(root, 'pages', 'glossary', `${l}.md`)
    return fs.existsSync(f) ? [...fs.readFileSync(f, 'utf-8').matchAll(/^## (.+)$/gm)].map(m => m[1].trim()) : null
  }
  const en = terms('en') ?? []
  for (const l of languages) {
    const own = terms(l)
    if (own && own.join('\n') !== en.join('\n')) errors.push(`contents/pages/glossary/${l}.md: the terms (##) must be the same as in en.md, in the same order. Different: ${[...en.filter(t => !own.includes(t)), ...own.filter(t => !en.includes(t))].join(', ') || 'the order'}`)
  }
}

// Glossary: plain text with `code` only, and `read:` (en.md) names terms and posts that exist
{
  const file = 'contents/pages/glossary/en.md'
  const { data, content } = read(path.join(root, 'pages', 'glossary', 'en.md'))
  const ids = [...content.matchAll(/^## (.+)$/gm)].map(m => m[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))
  for (const [id, post] of Object.entries(data.read ?? {})) {
    if (!ids.includes(id)) errors.push(`${file}: read: there is no term with the address "${id}"`)
    if (!posts.has(post)) errors.push(`${file}: read: ${id}: no post contents/posts/${post}/`)
  }
  for (const l of languages) {
    const f = path.join(root, 'pages', 'glossary', `${l}.md`)
    if (fs.existsSync(f) && /\]\(|\*\*|^[-*>] |^```/m.test(read(f).content)) errors.push(`contents/pages/glossary/${l}.md: only plain text and \`code\` work here, no links, lists or bold`)
  }
}

for (const [slug, m] of Object.entries(topicMeta)) for (const key of ['names', 'about']) for (const l of languages)
  if (!m[key]?.[l]) warnings.push(`contents/topics.json: "${slug}" has no ${l} text in "${key}"`)

// Links from one post to another. To a draft is fine: until it is published, the site shows only the text of the link
for (const [key, langs] of posts) for (const l of langs)
  for (const [, to, target] of fs.readFileSync(path.join(postsDir, key, `${l}.md`), 'utf-8').replace(FENCES, '').matchAll(/\]\(\/(\w+)\/([\w-]+\/[\w-]+)\/?(?:#[^)]*)?\)/g))
    if (languages.includes(to) && !posts.has(target)) errors.push(`contents/posts/${key}/${l}.md: links to /${to}/${target}/, but there is no such post`)
    else if (languages.includes(to) && !posts.get(target).includes(to)) warnings.push(`contents/posts/${key}/${l}.md: links to /${to}/${target}/, which has no ${to} version yet, so it is not a link`)

// The address of roadmaps was /series/ until December 2026
for (const [key, langs] of posts) for (const l of langs)
  if (fs.readFileSync(path.join(postsDir, key, `${l}.md`), 'utf-8').includes('](/series/')) errors.push(`contents/posts/${key}/${l}.md: links to /series/, which is now /roadmaps/`)

// Links from a post to a roadmap (contents/roadmaps/): it must exist (a draft is fine, as above)
for (const [key, langs] of posts) for (const l of langs)
  for (const [, id] of fs.readFileSync(path.join(postsDir, key, `${l}.md`), 'utf-8').replace(FENCES, '').matchAll(/\]\(\/roadmaps\/([\w-]+)\/?(?:#[^)]*)?\)/g))
    if (!fs.existsSync(path.join(root, 'roadmaps', id))) errors.push(`contents/posts/${key}/${l}.md: links to /roadmaps/${id}/, but there is no contents/roadmaps/${id}/`)

// Links to the glossary: the word must be there
{
  const f = path.join(root, 'pages', 'glossary', 'en.md')
  const ids = fs.existsSync(f) ? [...fs.readFileSync(f, 'utf-8').matchAll(/^## (.+)$/gm)].map(m => m[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')) : []
  for (const [key, langs] of posts) for (const l of langs)
    for (const [, id] of fs.readFileSync(path.join(postsDir, key, `${l}.md`), 'utf-8').matchAll(/\/glossary\/#([^)\s"]*)/g))
      if (!ids.includes(id)) errors.push(`contents/posts/${key}/${l}.md: no "${id}" in the glossary (/glossary/#${id})`)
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
    if (data.repository && !/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(data.repository)) errors.push(`${file}: repository must be https://github.com/owner/name`)
    if (data.googleVerification && !/^[\w-]+$/.test(data.googleVerification)) errors.push(`${file}: googleVerification must be only the code inside content="…", not the whole tag`)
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
// Text pages can differ by kind of ad: <!-- if google ads -->, <!-- if own ads --> or <!-- if no ads -->, then …<!-- end -->
for (const id of subdirs(path.join(root, 'pages'))) for (const f of mdFiles(path.join(root, 'pages', id))) {
  const file = `contents/pages/${id}/${f}`
  const text = fs.readFileSync(path.join(root, 'pages', id, f), 'utf-8')
  const opens = (text.match(/<!-- if (google|own|no) ads -->/g) ?? []).length
  if (opens !== (text.match(/<!-- end -->/g) ?? []).length) errors.push(`${file}: every "<!-- if google ads -->", "<!-- if own ads -->" or "<!-- if no ads -->" needs its own "<!-- end -->"`)
  if (id === 'privacy') for (const tag of ['<!-- if google ads -->', '<!-- if own ads -->', '<!-- if no ads -->'])
    if (!text.includes(tag)) errors.push(`${file}: no "${tag} … <!-- end -->" section. The Privacy page must describe each kind of ad, and no ads`)
}

warnings.forEach(w => console.warn(`⚠️  ${w}`))
errors.forEach(e => console.error(`❌ ${e}`))
console.log(`Content check: ${posts.size} posts, ${authors.size} authors — ${errors.length} errors, ${warnings.length} warnings`)
process.exit(errors.length ? 1 : 0)
