import { useEffect, useMemo, useState } from 'react'
import { downloadBlob } from './files'
import { Field, useLocal } from './ui'

function words(text: string): string[] {
  return text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []
}

function sentences(text: string): string[] {
  return text.split(/(?<=[.!?])\s+|\n{2,}/).map((s) => s.trim()).filter((s) => words(s).length > 0)
}

const LIMITS = [
  { name: 'X (Twitter) post', max: 280 },
  { name: 'LinkedIn headline', max: 220 },
  { name: 'Google title tag', max: 60 },
  { name: 'Google meta description', max: 160 },
  { name: 'Instagram caption', max: 2200 },
  { name: 'LinkedIn post', max: 3000 },
]

export function WordCounter() {
  const [text, setText] = useLocal('bb-tools-wordcount', '')
  const stats = useMemo(() => {
    const w = words(text)
    const s = sentences(text)
    return {
      words: w.length,
      chars: text.length,
      noSpaces: text.replace(/\s/g, '').length,
      sentences: s.length,
      paragraphs: text.split(/\n\s*\n/).filter((p) => p.trim()).length,
      reading: Math.max(w.length ? 1 : 0, Math.round(w.length / 230)),
      speaking: Math.max(w.length ? 1 : 0, Math.round(w.length / 140)),
    }
  }, [text])
  const top = useMemo(() => {
    const stop = new Set('the a an and or of to in on for is are was were be it that this with as at by from your you i we our'.split(' '))
    const counts = new Map<string, number>()
    for (const w of words(text.toLowerCase())) if (w.length > 2 && !stop.has(w)) counts.set(w, (counts.get(w) ?? 0) + 1)
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)
  }, [text])
  return (
    <div className="kit-tool">
      <textarea className="textarea kit-writing" value={text} onChange={(e) => setText(e.target.value)} placeholder="Type or paste your text here. Counts update as you type." aria-label="Your text" />
      <div className="kit-stats">
        {[
          ['Words', stats.words],
          ['Characters', stats.chars],
          ['Without spaces', stats.noSpaces],
          ['Sentences', stats.sentences],
          ['Paragraphs', stats.paragraphs],
          ['Reading time', `${stats.reading} min`],
          ['Speaking time', `${stats.speaking} min`],
        ].map(([k, v]) => (
          <div key={k} className="kit-stat">
            <span className="kit-stat-num">{v}</span>
            <span className="hint">{k}</span>
          </div>
        ))}
      </div>
      <div className="kit-panes">
        <section className="card">
          <h2 className="t-h3">Character limits</h2>
          <ul className="kit-limits">
            {LIMITS.map((l) => {
              const over = stats.chars > l.max
              return (
                <li key={l.name}>
                  <span>{l.name}</span>
                  <span className={over ? 'kit-error' : 'hint'}>{over ? `${stats.chars - l.max} over` : `${l.max - stats.chars} left`}</span>
                  <span className="kit-meter"><span style={{ width: `${Math.min(100, (stats.chars / l.max) * 100)}%` }} className={over ? 'is-over' : ''} /></span>
                </li>
              )
            })}
          </ul>
        </section>
        <section className="card">
          <h2 className="t-h3">Most used words</h2>
          {top.length ? (
            <ul className="chips">
              {top.map(([w, n]) => (
                <li key={w} className="chip chip--found">{w} × {n}</li>
              ))}
            </ul>
          ) : (
            <p className="hint">Start typing to see them.</p>
          )}
        </section>
      </div>
    </div>
  )
}

/* ---------- Readability ---------- */

function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, '')
  if (w.length <= 3) return 1
  const groups = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '').match(/[aeiouy]{1,2}/g)
  return Math.max(1, groups?.length ?? 1)
}

const WEAK = ['very', 'really', 'just', 'basically', 'actually', 'quite', 'simply', 'literally', 'totally', 'extremely']
const COMPLEX: Record<string, string> = { utilize: 'use', commence: 'start', facilitate: 'help', approximately: 'about', purchase: 'buy', assistance: 'help', numerous: 'many', subsequently: 'later', endeavor: 'try', demonstrate: 'show', 'in order to': 'to', 'due to the fact that': 'because' }

export function Readability() {
  const [text, setText] = useLocal('bb-tools-readability', '')
  const r = useMemo(() => {
    const w = words(text)
    const s = sentences(text)
    if (w.length < 5) return null
    const syl = w.reduce((n, x) => n + syllables(x), 0)
    const ease = 206.835 - 1.015 * (w.length / Math.max(1, s.length)) - 84.6 * (syl / w.length)
    const grade = 0.39 * (w.length / Math.max(1, s.length)) + 11.8 * (syl / w.length) - 15.59
    const longS = s.filter((x) => words(x).length > 25)
    const passive = (text.match(/\b(am|is|are|was|were|be|been|being)\s+(\w+ed|written|made|done|given|taken|seen|known|shown|built)\b/gi) ?? []).length
    const lower = text.toLowerCase()
    const weak = WEAK.map((x) => ({ x, n: (lower.match(new RegExp(`\\b${x}\\b`, 'g')) ?? []).length })).filter((x) => x.n)
    const complex = Object.entries(COMPLEX).filter(([k]) => new RegExp(`\\b${k}\\b`).test(lower))
    return { ease: Math.round(Math.max(0, Math.min(100, ease))), grade: Math.max(1, Math.round(grade)), avg: Math.round(w.length / Math.max(1, s.length)), longS, passive, weak, complex }
  }, [text])
  const verdict = (e: number) => (e >= 70 ? 'Easy to read' : e >= 50 ? 'Fairly easy, like a newspaper' : e >= 30 ? 'Hard, like an academic paper' : 'Very hard to read')
  return (
    <div className="kit-tool">
      <textarea className="textarea kit-writing" value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste a blog post, email or essay to see how easy it is to read." aria-label="Your text" />
      {!r ? (
        <p className="hint">Add a few sentences to get a score.</p>
      ) : (
        <>
          <div className="kit-stats">
            <div className="kit-stat"><span className="kit-stat-num">{r.ease}</span><span className="hint">Reading ease (out of 100)</span></div>
            <div className="kit-stat"><span className="kit-stat-num">Grade {r.grade}</span><span className="hint">School level needed</span></div>
            <div className="kit-stat"><span className="kit-stat-num">{r.avg}</span><span className="hint">Words per sentence</span></div>
          </div>
          <p className="note"><strong>{verdict(r.ease)}.</strong> Most websites aim for 60 or higher and about 15 to 20 words per sentence.</p>
          <section className="card">
            <h2 className="t-h3">Ways to make it clearer</h2>
            <ul className="kit-tips">
              {r.longS.length > 0 && <li><strong>{r.longS.length} long sentence{r.longS.length > 1 ? 's' : ''}</strong> over 25 words. Try splitting: “{r.longS[0].slice(0, 120)}{r.longS[0].length > 120 ? '…' : ''}”</li>}
              {r.passive > 0 && <li><strong>{r.passive} passive phrase{r.passive > 1 ? 's' : ''}</strong>, like “was made”. Say who did it instead.</li>}
              {r.weak.length > 0 && <li><strong>Filler words:</strong> {r.weak.map((x) => `${x.x} (${x.n})`).join(', ')}. Most can go.</li>}
              {r.complex.length > 0 && <li><strong>Simpler words:</strong> {r.complex.map(([a, b]) => `${a} → ${b}`).join(', ')}.</li>}
              {!r.longS.length && !r.passive && !r.weak.length && !r.complex.length && <li>Nothing to fix. This reads well.</li>}
            </ul>
          </section>
        </>
      )}
    </div>
  )
}

/* ---------- Markdown to HTML ---------- */

const SAMPLE_MD = `# My notes\n\nThis is **bold**, this is *italic* and this is a [link](https://www.bhanubeyond.com).\n\n- One\n- Two\n\n\`\`\`js\nconsole.log('hello')\n\`\`\`\n`

export function MarkdownTool() {
  const [md, setMd] = useLocal('bb-tools-markdown', SAMPLE_MD)
  const [html, setHtml] = useState('')
  const [view, setView] = useState<'preview' | 'html'>('preview')
  useEffect(() => {
    let live = true
    import('marked').then(({ marked }) => {
      const out = marked.parse(md, { async: false, gfm: true, breaks: false }) as string
      if (live) setHtml(out)
    })
    return () => {
      live = false
    }
  }, [md])
  const page = `<!doctype html><html><head><meta charset="utf-8"><style>body{font:16px/1.6 system-ui,sans-serif;color:#1f2937;max-width:720px;margin:24px auto;padding:0 16px}pre{background:#f3f4f6;padding:12px;border-radius:8px;overflow:auto}code{font-family:ui-monospace,monospace}a{color:#2f5d46}img{max-width:100%}</style></head><body>${html}</body></html>`
  return (
    <div className="kit-tool">
      <div className="kit-panes">
        <Field label="Markdown">
          <textarea className="textarea kit-code kit-tall" spellCheck={false} value={md} onChange={(e) => setMd(e.target.value)} />
        </Field>
        <div className="field">
          <span className="kit-pane-head">
            <span className="kit-seg" role="radiogroup" aria-label="Show">
              <label><input type="radio" checked={view === 'preview'} onChange={() => setView('preview')} /> Preview</label>
              <label><input type="radio" checked={view === 'html'} onChange={() => setView('html')} /> HTML</label>
            </span>
            <span className="kit-pane-actions">
              <button type="button" className="btn btn--quiet btn--small" onClick={() => navigator.clipboard.writeText(html)}>Copy HTML</button>
              <button type="button" className="btn btn--quiet btn--small" onClick={() => downloadBlob(new Blob([page], { type: 'text/html' }), 'page.html')}>Download</button>
            </span>
          </span>
          {view === 'preview' ? <iframe className="kit-frame kit-tall" title="Preview" sandbox="" srcDoc={page} /> : <textarea className="textarea kit-code kit-tall" readOnly value={html} />}
        </div>
      </div>
    </div>
  )
}
