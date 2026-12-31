// Runs after `next build`. Roadmaps had the address /series/ until December 2026. GitHub Pages cannot redirect, so every
// old address gets a small page that sends browsers and search engines to the new one.
import fs from 'fs'
import path from 'path'

const slugs = fs.readdirSync('out/roadmaps', { withFileTypes: true }).filter(d => d.isDirectory() && fs.existsSync(path.join('out/roadmaps', d.name, 'index.html'))).map(d => d.name)
for (const slug of ['', ...slugs]) {
  const page = fs.readFileSync(path.join('out/roadmaps', slug, 'index.html'), 'utf-8')
  const url = page.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
  const title = page.match(/<title>([^<]*)</)?.[1]
  if (!url) { console.error(`❌ out/roadmaps/${slug}: no canonical address`); process.exit(1) }
  const to = `${slug ? '../../' : '../'}roadmaps/${slug && `${slug}/`}` // relative, so it works under any base path
  const dir = path.join('out/series', slug)
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'index.html'), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<link rel="canonical" href="${url}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>location.replace(${JSON.stringify(to)} + location.search + location.hash)</script>
<meta http-equiv="refresh" content="0; url=${to}">
</head>
<body><p>This page has moved: <a href="${to}">${title}</a></p></body>
</html>
`)
}
console.log(`/series/ → /roadmaps/: ${slugs.length + 1} old addresses`)
