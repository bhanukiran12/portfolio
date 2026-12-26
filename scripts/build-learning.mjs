// Builds Bhanu Beyond Learning (learning.bhanubeyond.com) from files in learning/.
//
//   learning/courses/<course>/course.json   the course: title, levels and lesson list
//   learning/courses/<course>/<slug>.md     one lesson, written as slides (see learning/README.md)
//   learning/interview/questions.json       interview questions page
//   learning/viz/*.js                       the animation player and its scenes
//   learning/assets/*                       styles and the slide viewer
//
// Output goes to public/learning/ (generated, not committed). Every link inside the
// pages is relative, so the same files work at learning.bhanubeyond.com/ and at
// /learning/ on any other host, such as a Vercel preview.

import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import vm from 'node:vm'

const ROOT = resolve(import.meta.dirname, '..')
const SRC = join(ROOT, 'learning')
const OUT = join(ROOT, 'public', 'learning')
const SITE = 'https://learning.bhanubeyond.com'
const NAME = 'Bhanu Beyond Learning'
const ASSET_DIR = 'learn-assets'

const escapeHtml = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const jsonLd = data => JSON.stringify(data).replace(/</g, '\\u003c')
const fail = message => { console.error(`build-learning: ${message}`); process.exit(1) }

/* ---------- load the animation scenes once, to check names used in lessons ---------- */
const vizFiles = ['engine.js', ...readdirSync(join(SRC, 'viz')).filter(f => f.startsWith('scenes-') && f.endsWith('.js')).sort()]
const vizSource = vizFiles.map(f => `/* ${f} */\n;` + readFileSync(join(SRC, 'viz', f), 'utf8')).join('\n')
const sandbox = { console }
sandbox.globalThis = sandbox
vm.createContext(sandbox)
vm.runInContext(vizSource, sandbox)
const SCENES = sandbox.LearnViz.registry

/* ---------- Markdown, with slides, callouts, answers, code tabs and animations ---------- */
function safeUrl(url) {
  const u = String(url).trim()
  if (/^(https?:|mailto:|#|\.\.?\/|\/)/i.test(u) || /^[a-z0-9-]+(\/[a-z0-9-]*)*\/?(#[\w-]+)?$/i.test(u)) return u
  return '#'
}
function inline(text) {
  const codes = []
  let s = String(text).replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000` })
  s = escapeHtml(s)
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
    const href = safeUrl(url.replace(/&amp;/g, '&'))
    const ext = /^https?:/i.test(href) && !/bhanubeyond\.com/i.test(href)
    return `<a href="${escapeHtml(href)}"${ext ? ' rel="noopener" target="_blank"' : ''}>${label}</a>`
  })
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>')
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${escapeHtml(codes[+i])}</code>`)
}

const KEYWORDS = {
  python: 'def return if elif else for while in not and or is None True False class import from as with lambda yield pass break continue try except finally raise nonlocal global async await',
  cpp: 'int long double float bool char void auto const return if else for while do break continue class struct public private using namespace std vector string unordered_map unordered_set map set pair queue deque stack priority_queue true false nullptr new delete template typename include',
  js: 'const let var function return if else for while of in new class extends import from export default true false null undefined async await try catch',
  sql: 'SELECT FROM WHERE GROUP BY ORDER HAVING JOIN LEFT RIGHT INNER OUTER ON AS AND OR NOT NULL IS IN INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE INDEX PRIMARY KEY WITH OVER PARTITION LIMIT DISTINCT COUNT SUM AVG MAX MIN CASE WHEN THEN ELSE END',
  bash: 'aws if then fi for do done echo export cd',
  json: 'true false null',
  yaml: 'true false null'
}
function highlight(code, lang) {
  const kw = new Set((KEYWORDS[lang] || '').split(' ').filter(Boolean))
  const comment = lang === 'python' || lang === 'bash' || lang === 'yaml' ? /#.*/y : lang === 'sql' ? /--.*/y : /\/\/.*/y
  let out = '', i = 0
  const str = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/y, num = /\b\d+(\.\d+)?\b/y, word = /[A-Za-z_][A-Za-z0-9_]*/y
  while (i < code.length) {
    let m
    for (const [re, cls] of [[comment, 'c'], [str, 's'], [num, 'n'], [word, 'w']]) {
      re.lastIndex = i
      m = re.exec(code)
      if (m) {
        const t = m[0]
        if (cls === 'w') out += kw.has(t) || (lang === 'sql' && kw.has(t.toUpperCase())) ? `<span class="tok-k">${escapeHtml(t)}</span>` : escapeHtml(t)
        else out += `<span class="tok-${cls}">${escapeHtml(t)}</span>`
        i += t.length
        break
      }
    }
    if (!m) { out += escapeHtml(code[i]); i++ }
  }
  return out
}
const LANG_NAMES = { python: 'Python', cpp: 'C++', js: 'JavaScript', sql: 'SQL', bash: 'Shell', json: 'JSON', yaml: 'YAML', text: 'Text' }

let vizCount = 0
function vizHost(name, body, file) {
  if (name === 'flow' || name === 'bars') {
    let spec
    try { spec = JSON.parse(body) } catch (e) { fail(`${file}: the ${name} block is not valid JSON (${e.message})`) }
    try {
      const scene = name === 'flow' ? sandbox.LearnViz.flowScene(spec) : sandbox.LearnViz.barsScene(spec)
      for (const fr of scene.frames) { let y = 0; for (const p of fr.panels) y += sandbox.LearnViz.layouts[p.type](p, y, 'x:').h }
    } catch (e) { fail(`${file}: the ${name} block could not be drawn (${e.message})`) }
    vizCount++
    const steps = (spec.steps || []).map(s => s.text).filter(Boolean)
    return `<figure class="viz-host" data-viz="${name}" aria-label="${escapeHtml(spec.title || 'Animated diagram')}"><script type="application/json">${JSON.stringify(spec).replace(/</g, '\\u003c')}</script>` +
      `<noscript><ol>${steps.map(t => `<li>${escapeHtml(t)}</li>`).join('')}</ol></noscript></figure>`
  }
  const scene = SCENES[name]
  if (!scene) fail(`${file}: no animation named "${name}". Known: ${Object.keys(SCENES).join(', ')}`)
  vizCount++
  return `<figure class="viz-host" data-viz="${escapeHtml(name)}" aria-label="${escapeHtml(scene.title || name)}"><noscript>${escapeHtml(scene.title || name)}: this step-by-step animation needs JavaScript.</noscript></figure>`
}

function markdownBlocks(lines, file) {
  const html = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) { i++; continue }
    // fenced blocks; consecutive code fences become tabs
    const fence = /^```\s*([\w+-]*)\s*(.*)$/.exec(line)
    if (fence) {
      const group = []
      while (i < lines.length) {
        const f = /^```\s*([\w+-]*)\s*(.*)$/.exec(lines[i])
        if (!f) break
        const body = []
        i++
        while (i < lines.length && !/^```\s*$/.test(lines[i])) body.push(lines[i++])
        if (i >= lines.length) fail(`${file}: a code block is not closed with \`\`\``)
        i++
        group.push({ lang: (f[1] || 'text').toLowerCase(), arg: f[2].trim(), body: body.join('\n') })
        let k = i
        while (k < lines.length && !lines[k].trim()) k++
        const nextF = k < lines.length ? /^```\s*([\w+-]*)/.exec(lines[k]) : null
        if (!nextF || ['viz', 'flow', 'bars'].includes(nextF[1]) || ['viz', 'flow', 'bars'].includes(group[0].lang)) break
        i = k
      }
      const first = group[0]
      if (first.lang === 'viz') { html.push(vizHost(first.arg, '', file)); continue }
      if (first.lang === 'flow' || first.lang === 'bars') { html.push(vizHost(first.lang, first.body, file)); continue }
      if (group.length === 1) {
        html.push(`<div class="code"><pre tabindex="0"><code>${highlight(first.body, first.lang)}</code></pre></div>`)
      } else {
        const tabs = group.map((g, n) => `<button type="button" role="tab" aria-selected="${n === 0}"${n ? ' tabindex="-1"' : ''}>${escapeHtml(LANG_NAMES[g.lang] || g.lang)}</button>`).join('')
        const panes = group.map((g, n) => `<pre tabindex="0"${n ? ' hidden' : ''}><code>${highlight(g.body, g.lang)}</code></pre>`).join('')
        html.push(`<div class="code" data-tabs><div class="code-tabs" role="tablist" aria-label="Language">${tabs}</div>${panes}</div>`)
      }
      continue
    }
    // ::: containers
    const box = /^:::\s*(answer|real|tip|warn|note)\s*(.*)$/.exec(line)
    if (box) {
      const body = []
      let depth = 1
      i++
      while (i < lines.length) {
        if (/^:::\s*(answer|real|tip|warn|note)/.test(lines[i])) depth++
        else if (/^:::\s*$/.test(lines[i])) { depth--; if (!depth) break }
        body.push(lines[i++])
      }
      if (i >= lines.length) fail(`${file}: a ::: block is not closed`)
      i++
      const inner = markdownBlocks(body, file)
      const kind = box[1], title = box[2]
      if (kind === 'answer') html.push(`<details class="answer"><summary>${inline(title || 'Show the answer')}</summary><div>${inner}</div></details>`)
      else {
        const defaults = { real: 'In the real world', tip: 'Tip', warn: 'Watch out', note: 'Note' }
        html.push(`<div class="callout is-${kind}"><span class="callout-title">${inline(title || defaults[kind])}</span>${inner}</div>`)
      }
      continue
    }
    const h = /^(#{1,4})\s+(.*)$/.exec(line)
    if (h) {
      const level = Math.min(4, h[1].length + 1)
      html.push(`<h${level}>${inline(h[2])}</h${level}>`)
      i++
      continue
    }
    if (/^\|/.test(line)) {
      const rows = []
      while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++])
      const cells = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim())
      const head = cells(rows[0]), body = rows.slice(rows[1] && /^\|?\s*:?-+/.test(rows[1]) ? 2 : 1)
      html.push(`<div class="table-wrap"><table><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${cells(r).map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`)
      continue
    }
    if (/^>\s?/.test(line)) {
      const q = []
      while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ''))
      html.push(`<blockquote>${markdownBlocks(q, file)}</blockquote>`)
      continue
    }
    const li = /^(\s*)([-*]|\d+\.)\s+(.*)$/.exec(line)
    if (li) {
      const ordered = /\d/.test(li[2])
      const items = []
      while (i < lines.length) {
        const m = /^(\s*)([-*]|\d+\.)\s+(.*)$/.exec(lines[i])
        if (m && (/\d/.test(m[2]) === ordered)) { items.push(m[3]); i++; continue }
        if (lines[i].trim() && /^\s{2,}\S/.test(lines[i]) && items.length) { items[items.length - 1] += ' ' + lines[i].trim(); i++; continue }
        break
      }
      const tag = ordered ? 'ol' : 'ul'
      html.push(`<${tag}>${items.map(t => `<li>${inline(t)}</li>`).join('')}</${tag}>`)
      continue
    }
    const para = []
    while (i < lines.length && lines[i].trim() && !/^(```|:::|#{1,4}\s|\||>|\s*([-*]|\d+\.)\s)/.test(lines[i])) para.push(lines[i++].trim())
    if (para.length) html.push(`<p>${inline(para.join(' '))}</p>`)
    else { html.push(`<p>${inline(lines[i])}</p>`); i++ }
  }
  return html.join('\n')
}

function parseLesson(path) {
  const raw = readFileSync(path, 'utf8').replace(/\r\n/g, '\n')
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw)
  if (!m) fail(`${path}: needs a front matter block between --- lines`)
  const meta = {}
  for (const line of m[1].split('\n')) {
    const kv = /^(\w+):\s*(.*)$/.exec(line)
    if (kv) meta[kv[1]] = kv[2].trim().replace(/^"(.*)"$/, '$1')
  }
  // slides are split by a line holding only --- (never inside a code block)
  const slides = [[]]
  let inFence = false
  for (const line of m[2].split('\n')) {
    if (/^```/.test(line)) inFence = !inFence
    if (!inFence && /^---\s*$/.test(line)) { slides.push([]); continue }
    slides[slides.length - 1].push(line)
  }
  const bodies = slides.filter(s => s.join('').trim())
  const rendered = bodies.map(s => markdownBlocks(s, path))
  const titles = bodies.map(s => { const h = s.find(l => /^#{1,2}\s/.test(l)); return h ? h.replace(/^#+\s*/, '') : '' })
  const text = m[2].replace(/```[\s\S]*?```/g, ' ').replace(/[#*`|>:-]/g, ' ')
  const words = text.split(/\s+/).filter(Boolean).length
  return { meta, slides: rendered, titles, minutes: Math.max(5, Math.round(words / 160) + bodies.length) }
}

/* ---------- courses ---------- */
const coursesDir = join(SRC, 'courses')
const courses = readdirSync(coursesDir).filter(d => statSync(join(coursesDir, d)).isDirectory()).map(dir => {
  const cfgPath = join(coursesDir, dir, 'course.json')
  if (!existsSync(cfgPath)) fail(`${cfgPath} is missing`)
  const c = JSON.parse(readFileSync(cfgPath, 'utf8'))
  c.dir = dir
  c.id = c.id || dir
  c.all = []
  for (const lv of c.levels) {
    if (!['beginner', 'intermediate', 'advanced'].includes(lv.level)) fail(`${cfgPath}: level must be beginner, intermediate or advanced`)
    lv.lessons.forEach(l => {
      const md = join(coursesDir, dir, `${l.slug}.md`)
      l.level = lv.level
      l.course = c
      l.id = `${c.id}/${l.slug}`
      if (existsSync(md)) l.doc = parseLesson(md)
      l.viz = l.viz || []
      l.viz.forEach(v => { if (!SCENES[v]) fail(`${cfgPath}: lesson ${l.slug} names an unknown animation "${v}"`) })
      l.hasPage = Boolean(l.doc) || l.viz.length > 0
      c.all.push(l)
    })
  }
  const seen = new Set()
  c.all.forEach(l => { if (seen.has(l.slug)) fail(`${cfgPath}: lesson slug "${l.slug}" is used twice`); seen.add(l.slug) })
  readdirSync(join(coursesDir, dir)).filter(f => f.endsWith('.md')).forEach(f => {
    if (!seen.has(f.replace(/\.md$/, ''))) fail(`${join(coursesDir, dir, f)} is not listed in course.json`)
  })
  return c
}).sort((a, b) => a.order - b.order)
if (courses.length > 10) fail('the site lists at most 10 courses')

/* ---------- page shell ---------- */
const ICON = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${escapeHtml(d)}"/></svg>`

function shell({ depth, path, title, description, body, current, lessonId = '', schema = [], type = 'website' }) {
  const up = depth ? '../'.repeat(depth) : './'
  const canonical = `${SITE}/${path}`
  const nav = [['', 'Courses', 'home'], ['dsa/', 'DSA', 'dsa'], ['system-design/', 'System design', 'system-design'], ['llm-rag-genai/', 'LLMs and RAG', 'llm-rag-genai'], ['interview/', 'Interview questions', 'interview']]
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="https://www.bhanubeyond.com/personal-og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f5f0e6">
<link rel="icon" href="${up}${ASSET_DIR}/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${up}${ASSET_DIR}/learn.css">
${schema.map(s => `<script type="application/ld+json">${jsonLd(s)}</script>`).join('\n')}
<script defer src="${up}${ASSET_DIR}/viz.js"></script>
<script defer src="${up}${ASSET_DIR}/learn.js"></script>
</head>
<body${lessonId ? ` data-lesson="${escapeHtml(lessonId)}"` : ''}>
<a class="skip-link" href="#main">Skip to content</a>
<header class="l-header">
  <div class="wrap l-header-inner">
    <a class="l-brand" href="${up}">Bhanu Beyond <span>Learning</span></a>
    <nav class="l-nav" aria-label="Main">
      ${nav.map(([href, label, key]) => `<a href="${up}${href}"${current === key ? ' aria-current="page"' : ''}>${label}</a>`).join('\n      ')}
      <a class="l-nav-out" href="https://www.bhanubeyond.com/">bhanubeyond.com</a>
    </nav>
  </div>
</header>
<main id="main" class="wrap">
${body}
</main>
<footer class="l-footer">
  <div class="wrap l-footer-grid">
    <div>
      <a class="l-brand" href="${up}">Bhanu Beyond <span>Learning</span></a>
      <p>Free courses from beginner to advanced, with animations you can step through. Written by Bhanu Kiran, Hyderabad. No sign-up, no ads in the lessons.</p>
    </div>
    <div>
      <h2>Courses</h2>
      ${courses.slice(0, 5).map(c => `<a href="${up}${c.id}/">${escapeHtml(c.shortTitle || c.title)}</a>`).join('\n      ')}
    </div>
    <div>
      <h2>More</h2>
      ${courses.slice(5).map(c => `<a href="${up}${c.id}/">${escapeHtml(c.shortTitle || c.title)}</a>`).join('\n      ')}
      <a href="${up}interview/">Interview questions</a>
      <a href="https://www.bhanubeyond.com/blog">Blog</a>
    </div>
  </div>
</footer>
</body>
</html>
`
}

const levelName = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' }
const pageLessons = c => c.all.filter(l => l.hasPage)

/* ---------- home ---------- */
function homePage() {
  const totalLessons = courses.reduce((n, c) => n + pageLessons(c).length, 0)
  const cards = courses.map(c => {
    const ready = pageLessons(c)
    return `<li><article class="course-card">
  <div class="course-icon">${ICON(c.icon)}</div>
  <h3><a href="${c.id}/">${escapeHtml(c.title)}</a></h3>
  <p>${escapeHtml(c.short)}</p>
  <div class="course-meta"><span>Beginner to advanced</span><span>${c.all.length} lessons</span><span data-progress-label>${ready.length} ready to study</span></div>
  <div class="course-progress" data-course-progress="${ready.map(l => l.id).join(' ')}"><span></span></div>
</article></li>`
  }).join('\n')
  const body = `<section class="hero">
  <p class="kicker">Free courses</p>
  <h1>Learn the skills top tech teams hire for, step by step.</h1>
  <p class="hero-dek">${courses.length} free courses, each running from beginner to advanced. Lessons are slides you can study alone or teach from, with real examples from products like WhatsApp, Google and Netflix, and animations you can play, pause and step through.</p>
  <ul class="hero-points"><li>No sign-up</li><li>${totalLessons} lessons ready, more every week</li><li>Python and C++ code</li><li>Your progress stays in your browser</li></ul>
</section>
<section aria-labelledby="courses-h">
  <div class="section-head"><div><p class="kicker">Courses</p><h2 id="courses-h">Pick a path</h2></div></div>
  <ul class="course-grid">
${cards}
  </ul>
</section>
<section aria-labelledby="how-h">
  <div class="section-head"><div><p class="kicker">How it works</p><h2 id="how-h">Built for learning, and for teaching</h2></div></div>
  <div class="how">
    <div><h3>Slides first</h3><p>Every lesson is a short deck. Use the arrow keys, or switch to one long page. Present mode fills the screen for a class.</p></div>
    <div><h3>Watch it run</h3><p>Algorithms and system designs are animated. Step forward and back, change the speed, and try your own input.</p></div>
    <div><h3>Real systems</h3><p>Ideas are tied to how well-known products work, as their engineers have described in public. Simplified pictures are marked as simplified.</p></div>
  </div>
</section>`
  return shell({
    depth: 0, path: '', title: `${NAME}: free courses from beginner to advanced`, current: 'home',
    description: `Free courses in DSA, system design, LLMs and RAG, AI agents, cloud with AWS and more, from beginner to advanced, with step-by-step animations.`,
    body,
    schema: [{ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: courses.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/${c.id}/`, name: c.title })) }]
  })
}

/* ---------- course page ---------- */
function coursePage(c) {
  const ready = pageLessons(c)
  let n = 0
  const levels = c.levels.map(lv => `<section class="level" aria-labelledby="lv-${lv.level}">
  <div class="level-head"><span class="level-badge ${lv.level}">${levelName[lv.level]}</span><h2 id="lv-${lv.level}">${escapeHtml(lv.title || levelName[lv.level])}</h2></div>
  ${lv.intro ? `<p class="prose">${inline(lv.intro)}</p>` : ''}
  <ol class="lesson-list">
${lv.lessons.map(l => {
    n++
    const tags = []
    if (l.viz.length) tags.push(`<span class="tag is-anim">${l.viz.length > 1 ? l.viz.length + ' animations' : 'Animation'}</span>`)
    if (l.doc) tags.push('<span class="tag">Full lesson</span>')
    else if (l.hasPage) tags.push('<span class="tag is-soon">Full chapter coming</span>')
    else tags.push('<span class="tag is-soon">Coming soon</span>')
    const title = l.hasPage ? `<a href="${l.slug}/">${escapeHtml(l.title)}</a>` : escapeHtml(l.title)
    return `    <li class="lesson-row" data-lesson-row="${l.id}"><span class="lesson-num" aria-hidden="true">${n}</span><div><h3>${title}</h3><p>${inline(l.summary || '')}</p><div class="lesson-tags">${tags.join('')}</div></div><span class="lesson-time">${l.doc ? l.doc.minutes + ' min' : ''}</span></li>`
  }).join('\n')}
  </ol>
</section>`).join('\n')
  const first = ready[0]
  const cheat = c.cheatSheet ? `<section class="level" aria-labelledby="cheat-h"><div class="level-head"><h2 id="cheat-h">${escapeHtml(c.cheatSheet.title)}</h2></div><div class="table-wrap"><table class="cheat"><thead><tr><th>If the problem says</th><th>Try</th></tr></thead><tbody>${c.cheatSheet.rows.map(r => `<tr><td>${inline(r[0])}</td><td>${inline(r[1])}</td></tr>`).join('')}</tbody></table></div></section>` : ''
  const body = `<p class="crumbs"><a href="../">Courses</a> / ${escapeHtml(c.title)}</p>
<section class="course-hero">
  <p class="kicker">Free course</p>
  <h1>${escapeHtml(c.title)}</h1>
  <p class="dek">${inline(c.description)}</p>
  <ul class="course-facts"><li><strong>${c.all.length}</strong> lessons</li><li><strong>${ready.length}</strong> ready now</li><li>Beginner → intermediate → advanced</li>${c.facts ? c.facts.map(f => `<li>${escapeHtml(f)}</li>`).join('') : ''}</ul>
</section>
<div class="course-layout">
  <div>
${levels}
${cheat}
  </div>
  <aside class="side-card" aria-label="About this course">
    <h2>Who it is for</h2>
    <p>${inline(c.audience || '')}</p>
    ${c.why ? `<h2>Why learn it now</h2><p>${inline(c.why)}</p>` : ''}
    ${c.credit ? `<p class="crumbs" style="margin-top:10px">${inline(c.credit)}</p>` : ''}
    <div class="course-progress" data-course-progress="${ready.map(l => l.id).join(' ')}"><span></span></div>
    <p class="crumbs" style="margin-top:8px" data-progress-label>Your progress is saved on this device.</p>
    ${first ? `<a class="btn" href="${first.slug}/">Start with “${escapeHtml(first.title)}”</a>` : ''}
  </aside>
</div>`
  return shell({
    depth: 1, path: `${c.id}/`, title: `${c.title}: free course | ${NAME}`, current: c.id, description: c.short + ' Beginner to advanced, free.', body,
    schema: [{ '@context': 'https://schema.org', '@type': 'Course', name: c.title, description: c.short, url: `${SITE}/${c.id}/`, isAccessibleForFree: true, inLanguage: 'en', provider: { '@type': 'Person', name: 'Bhanu Kiran', url: 'https://www.bhanubeyond.com/' }, hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online', courseWorkload: 'PT' + Math.max(1, Math.round(c.all.length * 0.5)) + 'H' }, offers: { '@type': 'Offer', price: 0, priceCurrency: 'INR', category: 'Free' } }]
  })
}

/* ---------- lesson page ---------- */
function lessonPage(c, l) {
  const list = pageLessons(c)
  const idx = list.indexOf(l)
  const prev = list[idx - 1], next = list[idx + 1]
  let slides
  if (l.doc) slides = l.doc.slides
  else {
    // An animation-only page: the full chapter has not been written yet.
    slides = [`<h2>${escapeHtml(l.title)}</h2><p>${inline(l.summary || '')}</p><div class="soon-box"><p><strong>The full chapter is being written.</strong> For now, step through the animation${l.viz.length > 1 ? 's' : ''} below: press Play, or use Back and Next to move one step at a time, and try your own input where there is a box for it.</p></div>`]
    l.viz.forEach(v => slides.push(`<h2>${escapeHtml(SCENES[v].title)}</h2>${vizHost(v, '', c.id + '/' + l.slug)}`))
    if (l.practice && l.practice.length) slides.push(`<h2>Practice problems</h2><p>Solve these with the pattern above. The links search LeetCode for each problem by name.</p><ul>${l.practice.map(p => `<li><a href="https://leetcode.com/problemset/?search=${encodeURIComponent(p)}" rel="noopener" target="_blank">${escapeHtml(p)}</a></li>`).join('')}</ul>`)
  }
  if (l.doc && l.viz.length) {
    // make sure every animation listed for the lesson appears somewhere in it
    const shown = slides.join('')
    l.viz.forEach(v => { if (!shown.includes(`data-viz="${v}"`)) slides.push(`<h2>${escapeHtml(SCENES[v].title)}</h2>${vizHost(v, '', c.id + '/' + l.slug)}`) })
  }
  const total = slides.length
  const deck = slides.map((s, i) => `<section class="slide" id="slide-${i + 1}" aria-label="Slide ${i + 1} of ${total}"><p class="slide-count">${i + 1} / ${total}</p>${s}</section>`).join('\n')
  const side = c.levels.map(lv => `<p class="side-level">${levelName[lv.level]}</p><ol>${lv.lessons.filter(x => x.hasPage).map(x => `<li><a href="../${x.slug}/"${x === l ? ' aria-current="page"' : ''}>${escapeHtml(x.title)}</a></li>`).join('')}</ol>`).join('')
  const title = l.doc && l.doc.meta.title ? l.doc.meta.title : l.title
  const summary = (l.doc && l.doc.meta.summary) || l.summary || ''
  const body = `<p class="crumbs"><a href="../../">Courses</a> / <a href="../">${escapeHtml(c.title)}</a> / ${escapeHtml(levelName[l.level])}</p>
<div class="lesson-top">
  <div>
    <span class="level-badge ${l.level}">${levelName[l.level]}</span>
    <h1>${escapeHtml(title)}</h1>
    <p class="dek">${inline(summary)}</p>
  </div>
  <div style="display:flex;gap:10px;flex-wrap:wrap">
    <div class="view-switch" role="group" aria-label="View"><button type="button" data-mode="slides" aria-pressed="true">Slides</button><button type="button" data-mode="page" aria-pressed="false">One page</button></div>
    <button type="button" class="btn is-ghost" data-present aria-pressed="false">Present</button>
  </div>
</div>
<div class="lesson-shell">
  <nav class="lesson-side" aria-label="${escapeHtml(c.title)} lessons"><h2>${escapeHtml(c.shortTitle || c.title)}</h2>${side}</nav>
  <div>
    <div class="deck">
${deck}
    </div>
    <div class="deck-bar" aria-label="Slide controls"><button type="button" class="btn is-ghost" data-prev>Back</button><div class="deck-progress" aria-hidden="true"><span></span></div><span class="deck-count" aria-live="polite"></span><button type="button" class="btn" data-next>Next</button></div>
    <div class="lesson-end">
      <button type="button" class="btn done-toggle" aria-pressed="false">Mark as complete</button>
      <div class="lesson-end-nav">${prev ? `<a class="btn is-ghost" href="../${prev.slug}/">← ${escapeHtml(prev.title)}</a>` : ''}${next ? `<a class="btn" href="../${next.slug}/">${escapeHtml(next.title)} →</a>` : `<a class="btn" href="../">Back to the course</a>`}</div>
    </div>
  </div>
</div>`
  return shell({
    depth: 2, path: `${c.id}/${l.slug}/`, title: `${title} | ${c.shortTitle || c.title} | ${NAME}`, current: c.id, lessonId: l.id, type: 'article',
    description: summary || `${title}: a free ${levelName[l.level].toLowerCase()} lesson in ${c.title}.`, body,
    schema: [{ '@context': 'https://schema.org', '@type': 'LearningResource', name: title, description: summary, url: `${SITE}/${c.id}/${l.slug}/`, educationalLevel: levelName[l.level], isAccessibleForFree: true, inLanguage: 'en', isPartOf: { '@type': 'Course', name: c.title, url: `${SITE}/${c.id}/` }, author: { '@type': 'Person', name: 'Bhanu Kiran' } }]
  })
}

/* ---------- interview questions ---------- */
function interviewPage() {
  const file = join(SRC, 'interview', 'questions.json')
  if (!existsSync(file)) return null
  const data = JSON.parse(readFileSync(file, 'utf8'))
  const lessonById = {}
  courses.forEach(c => c.all.forEach(l => { lessonById[l.id] = l }))
  const sections = data.companies.map(co => `<section class="level" id="${escapeHtml(co.id)}" aria-labelledby="co-${escapeHtml(co.id)}">
  <div class="level-head"><h2 id="co-${escapeHtml(co.id)}">${escapeHtml(co.name)}</h2><p>${escapeHtml(co.note || '')}</p></div>
  <ol class="lesson-list">
${co.questions.map((q, i) => {
    const l = q.lesson ? lessonById[q.lesson] : null
    if (q.lesson && !l) fail(`questions.json: ${q.title} links to unknown lesson ${q.lesson}`)
    const link = q.link ? `<a href="${escapeHtml(safeUrl(q.link))}" rel="noopener" target="_blank">Problem page</a>` : `<a href="https://leetcode.com/problemset/?search=${encodeURIComponent(q.title)}" rel="noopener" target="_blank">Find it on LeetCode</a>`
    const learn = l && l.hasPage ? ` · <a href="../${l.course.id}/${l.slug}/">Learn the pattern: ${escapeHtml(l.title)}</a>` : ''
    return `    <li class="lesson-row" style="grid-template-columns:44px minmax(0,1fr)"><span class="lesson-num" aria-hidden="true">${i + 1}</span><div><h3 style="margin-top:4px">${escapeHtml(q.title)}</h3><div class="lesson-tags"><span class="tag">${escapeHtml(q.pattern)}</span><span class="tag ${q.level === 'Hard' ? 'is-soon' : ''}">${escapeHtml(q.level || '')}</span></div><p>${inline(q.ask)}</p><details class="answer"><summary>How to solve it</summary><div><p>${inline(q.sketch)}</p>${q.complexity ? `<p><strong>Cost:</strong> ${inline(q.complexity)}</p>` : ''}</div></details><p>${link}${learn}</p></div></li>`
  }).join('\n')}
  </ol>
</section>`).join('\n')
  const body = `<p class="crumbs"><a href="../">Courses</a> / Interview questions</p>
<section class="course-hero">
  <p class="kicker">Interview prep</p>
  <h1>Questions top companies are reported to ask</h1>
  <p class="dek">${inline(data.intro)}</p>
  <div class="callout is-warn"><span class="callout-title">Read this first</span><p>${inline(data.disclaimer)}</p></div>
  <ul class="course-facts">${data.companies.map(co => `<li><a href="#${escapeHtml(co.id)}">${escapeHtml(co.name)}</a></li>`).join('')}</ul>
</section>
<div style="margin-top:32px">
${sections}
${data.sources && data.sources.length ? `<section class="level"><div class="level-head"><h2>Where these come from</h2></div><ul>${data.sources.map(s => `<li><a href="${escapeHtml(safeUrl(s.url))}" rel="noopener" target="_blank">${escapeHtml(s.name)}</a></li>`).join('')}</ul></section>` : ''}
</div>`
  return shell({ depth: 1, path: 'interview/', title: `Interview questions by company | ${NAME}`, current: 'interview', description: 'Coding and system design questions candidates report from Google, Meta, Amazon, Microsoft, Netflix and Uber, with our own solution sketches and links to the matching lessons.', body })
}

/* ---------- write everything ---------- */
rmSync(OUT, { recursive: true, force: true })
mkdirSync(join(OUT, ASSET_DIR), { recursive: true })
const write = (rel, content) => { const p = join(OUT, rel); mkdirSync(join(p, '..'), { recursive: true }); writeFileSync(p, content) }
write(`${ASSET_DIR}/viz.js`, vizSource)
for (const f of readdirSync(join(SRC, 'assets'))) write(`${ASSET_DIR}/${f}`, readFileSync(join(SRC, 'assets', f)))
write('index.html', homePage())
const urls = ['']
for (const c of courses) {
  write(`${c.id}/index.html`, coursePage(c))
  urls.push(`${c.id}/`)
  for (const l of c.all) if (l.hasPage) { write(`${c.id}/${l.slug}/index.html`, lessonPage(c, l)); urls.push(`${c.id}/${l.slug}/`) }
}
const iv = interviewPage()
if (iv) { write('interview/index.html', iv); urls.push('interview/') }
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE}/${u}</loc></url>`).join('\n')}\n</urlset>\n`)
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`)
const lessonsWithPages = courses.reduce((n, c) => n + pageLessons(c).length, 0)
console.log(`build-learning: ${courses.length} courses, ${lessonsWithPages} lesson pages, ${vizCount} animations placed, ${Object.keys(SCENES).length} scenes available.`)
