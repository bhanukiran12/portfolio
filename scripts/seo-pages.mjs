// Runs after `vite build`. The personal site is one React page, so without this
// every URL would send Google the homepage's title, description and canonical
// until JavaScript runs. This writes one copy of dist/professional.html per
// route with that route's own tags; vercel.json serves each copy at its URL.

import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const DIST = join(ROOT, 'dist')
const SITE = 'https://www.bhanubeyond.com'
const source = join(DIST, 'professional.html')
if (!existsSync(source)) {
  console.error('[seo-pages] dist/professional.html not found; run vite build first.')
  process.exit(1)
}

const pages = JSON.parse(readFileSync(join(ROOT, 'src', 'professional', 'pageMeta.json'), 'utf8'))
const escape = value => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// The AdSense account tag and the Search Console tag, from content/site.json
// (already checked by scripts/build-blog.mjs, which runs first).
const configFile = join(ROOT, 'content', 'site.json')
const config = existsSync(configFile) ? JSON.parse(readFileSync(configFile, 'utf8')) : {}
const publisher = String(config.adsensePublisherId || '').trim().replace(/^ca-/, '')
const verification = String(config.googleSiteVerification || '').trim()
const googleTags = [
  /^pub-\d{10,20}$/.test(publisher) ? `<meta name="google-adsense-account" content="ca-${publisher}" />` : '',
  /^[A-Za-z0-9_-]{20,80}$/.test(verification) ? `<meta name="google-site-verification" content="${verification}" />` : '',
].filter(Boolean).join('\n    ')

let template = readFileSync(source, 'utf8')
if (googleTags && !template.includes('google-adsense-account') && !template.includes('google-site-verification')) {
  template = template.replace('</head>', `  ${googleTags}\n  </head>`)
  writeFileSync(source, template)
}

function replaceOnce(html, pattern, replacement, label) {
  if (!pattern.test(html)) {
    console.error(`[seo-pages] could not find ${label} in professional.html`)
    process.exit(1)
  }
  return html.replace(pattern, replacement)
}

for (const [route, meta] of Object.entries(pages)) {
  if (route === 'home') continue
  const url = `${SITE}${meta.path}`
  let html = template
  html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${escape(meta.title)}</title>`, 'the title')
  html = replaceOnce(html, /(<meta name="description" content=")[^"]*(")/, `$1${escape(meta.description)}$2`, 'the description')
  html = replaceOnce(html, /(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`, 'the canonical link')
  html = replaceOnce(html, /(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`, 'og:url')
  html = replaceOnce(html, /(<meta property="og:title" content=")[^"]*(")/, `$1${escape(meta.title)}$2`, 'og:title')
  html = replaceOnce(html, /(<meta property="og:description" content=")[^"]*(")/, `$1${escape(meta.description)}$2`, 'og:description')
  writeFileSync(join(DIST, `page-${route}.html`), html)
}
console.log(`[seo-pages] wrote ${Object.keys(pages).filter(route => route !== 'home').map(route => `page-${route}.html`).join(', ')}`)
