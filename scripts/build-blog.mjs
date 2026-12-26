// Builds the Bhanu Beyond blog from Markdown files in content/blog/.
//
// Each post is one file, content/blog/<slug>.md, with a small front matter block:
//
//   ---
//   title: Your post title
//   description: One or two sentences for Google and social cards (keep under 160 characters).
//   date: 2026-12-23
//   updated: 2026-12-24        (optional)
//   tags: [AI, Prompting]      (optional)
//   image: /personal-og.png    (optional, defaults to the site image)
//   draft: true                (optional; drafts never reach production)
//   ---
//
// Plain pages live in content/pages/<slug>.md and are served at /<slug>. Their
// front matter has title, heading (wrap words in [[ ]] for the gradient),
// eyebrow, description, and optional type and updated.
//
// Output (all generated, none of it is committed except the sitemap):
//   public/blog/index.html          the blog index
//   public/blog/<slug>.html         one page per post
//   public/blog/feed.xml            RSS feed
//   public/blog/latest.json         newest posts, for the homepage
//   public/personal-sitemap.xml     site pages plus every published post
//
// Drafts and posts dated in the future are left out of production builds
// (VERCEL_ENV=production). Preview and local builds show drafts with a banner
// and a noindex tag, so a draft can be reviewed on a Vercel preview link.

import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const POSTS_DIR = join(ROOT, 'content', 'blog')
const OUT_DIR = join(ROOT, 'public', 'blog')
const SITEMAP = join(ROOT, 'public', 'personal-sitemap.xml')
const SITE = 'https://www.bhanubeyond.com'
const SITE_NAME = 'Bhanu Beyond'
const AUTHOR = { name: 'Bhanu Kiran', fullName: 'Vemula Bhanu Kiran', url: `${SITE}/` }
const DEFAULT_IMAGE = '/personal-og.png'
const IS_PRODUCTION = process.env.VERCEL_ENV === 'production'
const PAGES_DIR = join(ROOT, 'content', 'pages')
const PAGES_OUT = join(ROOT, 'public', 'pages')
const ADS_TXT = join(ROOT, 'public', 'personal-ads.txt')
const CONFIG = readSiteConfig()

const STATIC_PAGES = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/blog', changefreq: 'daily', priority: '0.9' },
  { path: '/projects', changefreq: 'monthly', priority: '0.8' },
  { path: '/resume', changefreq: 'monthly', priority: '0.6' },
  { path: '/start', changefreq: 'monthly', priority: '0.5' },
  { path: '/about', changefreq: 'monthly', priority: '0.6' },
  { path: '/contact', changefreq: 'yearly', priority: '0.4' },
  { path: '/privacy', changefreq: 'yearly', priority: '0.3' },
]

// content/site.json holds the two Google IDs. Both start empty. Filling in
// adsensePublisherId (pub-1234567890123456) turns on the AdSense account tag,
// ads.txt and the consent banner; googleSiteVerification adds the Search
// Console tag. scripts/seo-pages.mjs reads the same file for the React pages.
function readSiteConfig() {
  const file = join(ROOT, 'content', 'site.json')
  const config = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
  const publisher = String(config.adsensePublisherId || '').trim().replace(/^ca-/, '')
  if (publisher && !/^pub-\d{10,20}$/.test(publisher)) fail('content/site.json: adsensePublisherId should look like pub-1234567890123456.')
  const verification = String(config.googleSiteVerification || '').trim()
  if (verification && !/^[A-Za-z0-9_-]{20,80}$/.test(verification)) fail('content/site.json: googleSiteVerification should be only the content value of the tag Search Console gives you.')
  return { publisher, verification }
}

function googleHeadTags() {
  return [
    CONFIG.publisher ? `<meta name="google-adsense-account" content="ca-${CONFIG.publisher}" />` : '',
    CONFIG.verification ? `<meta name="google-site-verification" content="${CONFIG.verification}" />` : '',
  ].filter(Boolean).join('\n')
}

// ---------- helpers ----------

const escapeHtml = value => String(value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;')

const slugify = value => value.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

// Today's date in India, as YYYY-MM-DD, so a post dated today goes live today.
const todayIST = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10)

const formatDate = iso => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
})

// JSON for a <script type="application/ld+json"> block, safe inside HTML.
const jsonLd = data => JSON.stringify(data).replace(/</g, '\\u003c')

function fail(message) {
  console.error(`\n[blog] ${message}\n`)
  process.exit(1)
}

// ---------- front matter ----------

function parsePost(file) {
  const raw = readFileSync(join(POSTS_DIR, file), 'utf8').replace(/\r\n/g, '\n')
  const match = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  if (!match) fail(`${file}: missing the --- front matter block at the top.`)
  const meta = {}
  for (const line of match[1].split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue
    const index = line.indexOf(':')
    if (index === -1) fail(`${file}: front matter line "${line}" has no colon.`)
    const key = line.slice(0, index).trim()
    let value = line.slice(index + 1).trim()
    if (/^\[.*\]$/.test(value)) {
      value = value.slice(1, -1).split(',').map(item => item.trim().replace(/^["']|["']$/g, '')).filter(Boolean)
    } else {
      value = value.replace(/^["']|["']$/g, '')
      if (value === 'true') value = true
      else if (value === 'false') value = false
    }
    meta[key] = value
  }
  const slug = file.replace(/\.md$/, '')
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) fail(`${file}: use lowercase letters, numbers and dashes in the file name.`)
  for (const key of ['title', 'description', 'date']) {
    if (!meta[key]) fail(`${file}: front matter needs "${key}".`)
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.date)) fail(`${file}: date must look like 2026-12-23.`)
  if (meta.updated && !/^\d{4}-\d{2}-\d{2}$/.test(meta.updated)) fail(`${file}: updated must look like 2026-12-23.`)
  if (meta.description.length > 165) console.warn(`[blog] ${file}: description is ${meta.description.length} characters; Google shows about 155.`)
  if (meta.title.length > 65) console.warn(`[blog] ${file}: title is ${meta.title.length} characters; Google shows about 60.`)
  const body = match[2]
  const words = body.split(/\s+/).filter(Boolean).length
  return {
    slug,
    title: meta.title,
    description: meta.description,
    date: meta.date,
    updated: meta.updated || meta.date,
    tags: Array.isArray(meta.tags) ? meta.tags : meta.tags ? [meta.tags] : [],
    image: meta.image || DEFAULT_IMAGE,
    draft: meta.draft === true,
    words,
    minutes: Math.max(1, Math.round(words / 220)),
    body,
  }
}

// ---------- Markdown (a small, safe subset) ----------
// Supports: ## / ### headings, paragraphs, - and 1. lists, > quotes, ``` code
// blocks, --- rules, **bold**, *italic*, `code` and [links](url). Raw HTML is escaped.

function safeUrl(url) {
  const trimmed = url.trim()
  if (/^(https?:\/\/|mailto:|\/|#)/i.test(trimmed)) return trimmed
  return '#'
}

function inline(text) {
  const codes = []
  let html = escapeHtml(text).replace(/`([^`]+)`/g, (_, code) => {
    codes.push(code)
    return `\u0000${codes.length - 1}\u0000`
  })
  html = html
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
      const href = safeUrl(url.replace(/&amp;/g, '&'))
      const external = /^https?:\/\//i.test(href) && !href.startsWith(SITE)
      return `<a href="${escapeHtml(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
  return html.replace(/\u0000(\d+)\u0000/g, (_, index) => `<code>${codes[Number(index)]}</code>`)
}

function markdown(source) {
  const lines = source.split('\n')
  const out = []
  const headings = []
  let i = 0
  const isBlockStart = line => /^(#{2,4}\s|[-*]\s|\d+\.\s|>\s?|```|---\s*$)/.test(line)
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) { i++; continue }
    if (line.startsWith('```')) {
      const code = []
      i++
      while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++])
      i++
      out.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`)
      continue
    }
    const heading = line.match(/^(#{2,4})\s+(.+)$/)
    if (heading) {
      const level = heading[1].length
      const html = inline(heading[2])
      const id = slugify(heading[2])
      if (level === 2) headings.push({ id, text: heading[2] })
      out.push(`<h${level} id="${id}">${html}</h${level}>`)
      i++
      continue
    }
    if (/^#\s/.test(line)) fail('Use ## for headings inside a post; the title is the only top-level heading.')
    if (/^---\s*$/.test(line)) { out.push('<hr />'); i++; continue }
    if (/^>\s?/.test(line)) {
      const quote = []
      while (i < lines.length && /^>\s?/.test(lines[i])) quote.push(lines[i++].replace(/^>\s?/, ''))
      out.push(`<blockquote><p>${inline(quote.join(' '))}</p></blockquote>`)
      continue
    }
    const listType = /^[-*]\s/.test(line) ? 'ul' : /^\d+\.\s/.test(line) ? 'ol' : null
    if (listType) {
      const pattern = listType === 'ul' ? /^[-*]\s+/ : /^\d+\.\s+/
      const items = []
      while (i < lines.length && pattern.test(lines[i])) {
        let item = lines[i++].replace(pattern, '')
        while (i < lines.length && /^\s{2,}\S/.test(lines[i])) item += ` ${lines[i++].trim()}`
        items.push(`<li>${inline(item)}</li>`)
      }
      out.push(`<${listType}>${items.join('')}</${listType}>`)
      continue
    }
    const paragraph = []
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) paragraph.push(lines[i++].trim())
    out.push(`<p>${inline(paragraph.join(' '))}</p>`)
  }
  return { html: out.join('\n'), headings }
}

// ---------- page shell ----------

function page({ title, description, path, type = 'website', image = DEFAULT_IMAGE, noindex = false, schema = [], extraHead = '', body }) {
  const url = `${SITE}${path}`
  const imageUrl = image.startsWith('http') ? image : `${SITE}${image}`
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="theme-color" content="#f5f0e6" />
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}" />
<meta name="author" content="${AUTHOR.fullName}" />
${noindex ? '<meta name="robots" content="noindex, nofollow" />' : '<meta name="robots" content="index, follow, max-image-preview:large" />'}
<link rel="canonical" href="${url}" />
<link rel="icon" type="image/svg+xml" href="/personal-favicon.svg" />
<link rel="alternate" type="application/rss+xml" title="${SITE_NAME} blog" href="${SITE}/blog/feed.xml" />
<link rel="stylesheet" href="/personal-blog.css" />
${googleHeadTags()}
<script src="/personal-consent.js" defer></script>
<link rel="stylesheet" href="/tools-launcher.css" />
<script src="/tools-launcher.js" defer></script>
<meta property="og:type" content="${type}" />
<meta property="og:site_name" content="${SITE_NAME}" />
<meta property="og:url" content="${url}" />
<meta property="og:title" content="${escapeHtml(title)}" />
<meta property="og:description" content="${escapeHtml(description)}" />
<meta property="og:image" content="${imageUrl}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(title)}" />
<meta name="twitter:description" content="${escapeHtml(description)}" />
<meta name="twitter:image" content="${imageUrl}" />
${extraHead}
${schema.map(item => `<script type="application/ld+json">${jsonLd(item)}</script>`).join('\n')}
</head>
<body>
<a class="skip-link" href="#main-content">Skip to content</a>
<header class="site-header">
  <div class="site-header-inner">
    <a class="site-brand" href="/" aria-label="Bhanu Beyond, home">Bhanu Beyond</a>
    <nav aria-label="Main">
      <a href="/blog"${path.startsWith('/blog') ? ' aria-current="page"' : ''}>Blog</a>
      <a href="/projects">Projects</a>
      <a href="/about"${path === '/about' ? ' aria-current="page"' : ''}>About</a>
      <a href="/resume">Resume</a>
      <a class="site-nav-contact" href="/contact"${path === '/contact' ? ' aria-current="page"' : ''}>Contact</a>
    </nav>
    ${toolsLauncherHtml()}
  </div>
</header>
<main id="main-content">
${body}
</main>
<footer class="site-footer">
  <div class="site-container site-footer-grid">
    <div>
      <a class="site-brand" href="/">Bhanu Beyond</a>
      <p>Simple writing about software, AI and good ideas for people who build things. By Bhanu Kiran, Hyderabad.</p>
    </div>
    <div>
      <h2>Read</h2>
      <a href="/blog">Blog</a>
      <a href="/blog/feed.xml">RSS feed</a>
      <a href="/projects">Projects</a>
    </div>
    <div>
      <h2>About</h2>
      <a href="/about">About me</a>
      <a href="/resume">Resume</a>
      <a href="/contact">Contact</a>
    </div>
    <div>
      <h2>Elsewhere</h2>
      <a href="https://www.linkedin.com/in/bhanu-kiran-vemula/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
      <a href="https://github.com/bhanukiran12" target="_blank" rel="noopener noreferrer">GitHub</a>
      <a href="mailto:bhanukiran750@gmail.com">Email</a>
    </div>
  </div>
  <div class="site-container site-footer-base">
    <span>© ${new Date().getFullYear()} Bhanu Kiran</span>
    <span class="site-footer-legal">
      <a href="/privacy">Privacy</a>
      <button type="button" class="site-consent-link" data-consent-settings>Cookie settings</button>
    </span>
  </div>
</footer>
</body>
</html>
`
}

const authorSchema = {
  '@type': 'Person',
  name: AUTHOR.fullName,
  alternateName: ['Bhanu Kiran', 'Bhanu Beyond'],
  url: AUTHOR.url,
  sameAs: ['https://www.linkedin.com/in/bhanu-kiran-vemula/', 'https://github.com/bhanukiran12'],
}

function postPage(post, related) {
  const path = `/blog/${post.slug}`
  const { html, headings } = markdown(post.body)
  const imageUrl = post.image.startsWith('http') ? post.image : `${SITE}${post.image}`
  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.description,
      image: [imageUrl],
      datePublished: `${post.date}T09:00:00+05:30`,
      dateModified: `${post.updated}T09:00:00+05:30`,
      author: authorSchema,
      publisher: { '@type': 'Person', name: AUTHOR.fullName, url: AUTHOR.url },
      mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE}${path}` },
      keywords: post.tags.join(', '),
      wordCount: post.words,
      inLanguage: 'en',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE}/blog` },
        { '@type': 'ListItem', position: 3, name: post.title, item: `${SITE}${path}` },
      ],
    },
  ]
  const extraHead = [
    `<meta property="article:published_time" content="${post.date}T09:00:00+05:30" />`,
    `<meta property="article:modified_time" content="${post.updated}T09:00:00+05:30" />`,
    `<meta property="article:author" content="${AUTHOR.url}" />`,
    ...post.tags.map(tag => `<meta property="article:tag" content="${escapeHtml(tag)}" />`),
  ].join('\n')
  const toc = headings.length >= 3
    ? `<nav class="blog-toc" aria-label="In this post"><p>In this post</p><ol>${headings.map(h => `<li><a href="#${h.id}">${inline(h.text)}</a></li>`).join('')}</ol></nav>`
    : ''
  const relatedHtml = related.length
    ? `<section class="blog-related" aria-labelledby="related-title"><h2 id="related-title">Keep reading</h2><ul>${related.map(item => `<li><a href="/blog/${item.slug}">${escapeHtml(item.title)}</a><span>${formatDate(item.date)}</span></li>`).join('')}</ul></section>`
    : ''
  const body = `${post.draft ? '<p class="blog-draft-banner">Draft for review. Hidden from search, and not on the live site until it is published.</p>' : ''}
<article class="blog-post">
  <nav class="blog-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a> <span aria-hidden="true">/</span> <a href="/blog">Blog</a></nav>
  <header>
    ${post.tags.length ? `<p class="site-kicker">${post.tags.map(escapeHtml).join(' · ')}</p>` : ''}
    <h1>${escapeHtml(post.title)}</h1>
    <p class="blog-dek">${escapeHtml(post.description)}</p>
    <p class="blog-meta">By <a href="/" rel="author">${AUTHOR.name}</a> · <time datetime="${post.date}">${formatDate(post.date)}</time> · ${post.minutes} min read</p>
  </header>
  ${toc}
  <div class="blog-body">
${html}
  </div>
  <aside class="blog-author">
    <img src="/images/vemula-bhanu-kiran.jpg" alt="Bhanu Kiran" width="72" height="72" loading="lazy" />
    <div>
      <p><strong>Bhanu Kiran</strong> is an engineer in Hyderabad. He leads a team at NxtWave, uses AI tools most days and writes here about what he learns.</p>
      <a href="/about">More about Bhanu</a>
    </div>
  </aside>
</article>
${relatedHtml}`
  return page({ title: `${post.title} | Bhanu Beyond`, description: post.description, path, type: 'article', image: post.image, noindex: post.draft, schema, extraHead, body })
}

function indexPage(posts) {
  const path = '/blog'
  const title = 'Blog | Bhanu Beyond: Software, AI and Ideas for Builders'
  const description = 'Essays and plain-language guides by Bhanu Kiran on AI, building software and old ideas that help people who make things. A new post most days.'
  const published = posts.filter(post => !post.draft)
  const schema = [{
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Bhanu Beyond blog',
    url: `${SITE}${path}`,
    description,
    author: authorSchema,
    blogPost: published.slice(0, 20).map(post => ({
      '@type': 'BlogPosting',
      headline: post.title,
      url: `${SITE}/blog/${post.slug}`,
      datePublished: `${post.date}T09:00:00+05:30`,
    })),
  }]
  const list = posts.length
    ? `<ol class="blog-list">${posts.map(post => `<li>
    <article>
      <p class="blog-meta"><time datetime="${post.date}">${formatDate(post.date)}</time> · ${post.minutes} min read${post.draft ? ' · <span class="blog-draft-tag">Draft</span>' : ''}</p>
      <h2><a href="/blog/${post.slug}">${escapeHtml(post.title)}</a></h2>
      <p>${escapeHtml(post.description)}</p>
    </article>
  </li>`).join('\n')}</ol>`
    : '<p class="blog-empty">The first posts are on their way.</p>'
  const body = `<section class="blog-hero">
  <p class="site-kicker">The blog</p>
  <h1>Simple notes on software and AI</h1>
  <p>Simple guides to AI tools, notes from building software, and old ideas that still help people who make things.</p>
</section>
${list}`
  return page({ title, description, path, schema, body })
}

function feed(posts) {
  const items = posts.slice(0, 30).map(post => `<item>
<title>${escapeHtml(post.title)}</title>
<link>${SITE}/blog/${post.slug}</link>
<guid isPermaLink="true">${SITE}/blog/${post.slug}</guid>
<pubDate>${new Date(`${post.date}T09:00:00+05:30`).toUTCString()}</pubDate>
<description>${escapeHtml(post.description)}</description>
</item>`).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>Bhanu Beyond blog</title>
<link>${SITE}/blog</link>
<atom:link href="${SITE}/blog/feed.xml" rel="self" type="application/rss+xml" />
<description>AI, tech and philosophy for builders, by Bhanu Kiran.</description>
<language>en</language>
${items}
</channel>
</rss>
`
}

function sitemap(posts) {
  const latest = posts[0]?.updated
  const urls = [
    ...STATIC_PAGES.map(item => `<url><loc>${SITE}${item.path === '/' ? '/' : item.path}</loc>${item.path === '/blog' && latest ? `<lastmod>${latest}</lastmod>` : ''}<changefreq>${item.changefreq}</changefreq><priority>${item.priority}</priority></url>`),
    ...posts.map(post => `<url><loc>${SITE}/blog/${post.slug}</loc><lastmod>${post.updated}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>`),
  ]
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}

// Plain pages (About, Contact, Privacy) from content/pages/<slug>.md, served at /<slug>.
function simplePage(file) {
  const raw = readFileSync(join(PAGES_DIR, file), 'utf8').replace(/\r\n/g, '\n')
  const match = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  if (!match) fail(`pages/${file}: missing the --- front matter block at the top.`)
  const meta = Object.fromEntries(match[1].split('\n').filter(line => line.includes(':')).map(line => {
    const index = line.indexOf(':')
    return [line.slice(0, index).trim(), line.slice(index + 1).trim().replace(/^["']|["']$/g, '')]
  }))
  for (const key of ['title', 'heading', 'description']) if (!meta[key]) fail(`pages/${file}: front matter needs "${key}".`)
  const slug = file.replace(/\.md$/, '')
  const path = `/${slug}`
  const { html } = markdown(match[2])
  const schema = [{
    '@context': 'https://schema.org',
    '@type': meta.type || 'WebPage',
    name: meta.title,
    url: `${SITE}${path}`,
    description: meta.description,
    ...(meta.updated ? { dateModified: meta.updated } : {}),
    ...(meta.type === 'AboutPage' || meta.type === 'ContactPage' ? { mainEntity: authorSchema } : {}),
  }]
  const body = `<article class="blog-post blog-page">
  <header>
    <p class="site-kicker">${escapeHtml(meta.eyebrow || slug)}</p>
    <h1>${escapeHtml(meta.heading).replace(/\[\[(.+?)\]\]/g, '$1')}</h1>
    ${meta.updated ? `<p class="blog-meta">Last updated <time datetime="${meta.updated}">${formatDate(meta.updated)}</time></p>` : ''}
  </header>
  <div class="blog-body">
${html}
  </div>
</article>`
  return { slug, html: page({ title: meta.title, description: meta.description, path, schema, body }) }
}

// ---------- build ----------

const today = todayIST()
const all = existsSync(POSTS_DIR)
  ? readdirSync(POSTS_DIR).filter(file => file.endsWith('.md') && !file.startsWith('_')).map(parsePost)
  : []
all.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))

const visible = all.filter(post => {
  if (!IS_PRODUCTION) return true
  return !post.draft && post.date <= today
})
const published = visible.filter(post => !post.draft && post.date <= today)

rmSync(OUT_DIR, { recursive: true, force: true })
mkdirSync(OUT_DIR, { recursive: true })
writeFileSync(join(OUT_DIR, 'index.html'), indexPage(visible))
for (const post of visible) {
  const related = published.filter(item => item.slug !== post.slug)
    .map(item => ({ item, score: item.tags.filter(tag => post.tags.includes(tag)).length }))
    .sort((a, b) => b.score - a.score || b.item.date.localeCompare(a.item.date))
    .slice(0, 3).map(({ item }) => item)
  writeFileSync(join(OUT_DIR, `${post.slug}.html`), postPage(post, related))
}
writeFileSync(join(OUT_DIR, 'feed.xml'), feed(published))
// The homepage shows the newest posts from this file.
writeFileSync(join(OUT_DIR, 'latest.json'), JSON.stringify(visible.slice(0, 6).map(post => ({
  slug: post.slug, title: post.title, description: post.description, date: post.date, minutes: post.minutes, draft: post.draft,
}))))

rmSync(PAGES_OUT, { recursive: true, force: true })
mkdirSync(PAGES_OUT, { recursive: true })
const pageFiles = existsSync(PAGES_DIR) ? readdirSync(PAGES_DIR).filter(file => file.endsWith('.md')) : []
for (const file of pageFiles) {
  const result = simplePage(file)
  writeFileSync(join(PAGES_OUT, `${result.slug}.html`), result.html)
}

// ads.txt only exists once there is a publisher ID. An ads.txt with no sellers
// in it would tell ad buyers that nobody may sell ads on this site.
if (CONFIG.publisher) writeFileSync(ADS_TXT, `google.com, ${CONFIG.publisher}, DIRECT, f08c47fec0942fa0\n`)
else rmSync(ADS_TXT, { force: true })
writeFileSync(SITEMAP, sitemap(published))

console.log(`[blog] ${IS_PRODUCTION ? 'production' : 'preview'} build: ${visible.length} post page(s), ${published.length} published, ${all.length - published.length} draft or scheduled; ${pageFiles.length} site page(s); AdSense ${CONFIG.publisher ? 'on' : 'off'}.`)

// The Tools launcher in the header, same markup as src/tools/shared/ToolsLauncher.tsx.
function toolsLauncherHtml() {
  const list = JSON.parse(readFileSync(join(ROOT, 'src', 'tools', 'shared', 'tool-list.json'), 'utf8'))
  const dots = '<i></i>'.repeat(9)
  const items = list.tools.map(t => `<li><a href="${escapeHtml(t.href)}"><span class="tools-launcher-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${escapeHtml(t.icon)}"/></svg></span>${escapeHtml(t.label)}</a></li>`).join('')
  return `<details class="tools-launcher tools-launcher--start"><summary><span class="tools-launcher-dots" aria-hidden="true">${dots}</span>Tools</summary><div class="tools-launcher-panel"><form class="tools-launcher-search" action="/tools/" method="get" role="search"><label class="tools-launcher-title" for="tools-launcher-q">Free tools</label><input id="tools-launcher-q" name="q" type="search" placeholder="Search tools" autocomplete="off" /></form><ul class="tools-launcher-grid">${items}</ul><a class="tools-launcher-all" href="${escapeHtml(list.allTools.href)}">${escapeHtml(list.allTools.label)}</a></div></details>`
}
