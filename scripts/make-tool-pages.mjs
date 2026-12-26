// Writes one HTML page per tool in src/tools/kit/catalog.json, so each tool has its own
// URL, title and description for search engines. Run it after adding a tool:
//   node scripts/make-tool-pages.mjs
// It also refreshes public/tools-sitemap.xml.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const BASE = 'https://tools.bhanubeyond.com'
const catalog = JSON.parse(readFileSync(join(ROOT, 'src/tools/kit/catalog.json'), 'utf8'))
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

for (const t of catalog.tools) {
  const url = `${BASE}/${t.slug}/`
  const title = `${t.title} | Bhanu Beyond Tools`
  const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', name: t.name, url, description: t.desc, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }, publisher: { '@type': 'Person', name: 'Vemula Bhanu Kiran', url: 'https://www.bhanubeyond.com/' } }).replace(/</g, '\\u003c')
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#f5f0e6" />
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(t.desc)}" />
    <link rel="canonical" href="${url}" />
    <link rel="icon" type="image/svg+xml" href="/personal-favicon.svg" />
    <link rel="manifest" href="/tools.webmanifest" />
    <link rel="apple-touch-icon" href="/tools-icon-180.png" />
    <link rel="stylesheet" href="/tools-launcher.css" />
    <script src="/tools-launcher.js" defer></script>
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Bhanu Beyond Tools" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(t.desc)}" />
    <meta property="og:image" content="https://www.bhanubeyond.com/personal-og.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${ld}</script>
  </head>
  <body>
    <div id="root" data-tool="${esc(t.slug)}"></div>
    <noscript>This tool runs in your browser and needs JavaScript turned on.</noscript>
    <script type="module" src="/src/tools/kit/main.tsx"></script>
  </body>
</html>
`
  mkdirSync(join(ROOT, 'tools', t.slug), { recursive: true })
  writeFileSync(join(ROOT, 'tools', t.slug, 'index.html'), html)
}

const fixed = ['', 'resume-builder/', 'ats-checker/', 'ui-templates/']
const urls = [...fixed, ...catalog.tools.map((t) => `${t.slug}/`)]
const today = new Date().toISOString().slice(0, 10)
writeFileSync(
  join(ROOT, 'public/tools-sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${BASE}/${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`,
)
console.log(`[tools] wrote ${catalog.tools.length} tool pages and the sitemap`)
