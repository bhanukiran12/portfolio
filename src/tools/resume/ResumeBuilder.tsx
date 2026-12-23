import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ChangeEvent, ReactNode } from 'react'
import { Preview } from './Preview'
import type { Entry, Extra, Paper, Resume, Saved, Settings, TemplateId } from './model'
import { defaultSettings, emptyEntry, emptyResume, load, newId, normalize, sampleResume, save } from './model'

const PAPER_PX: Record<Paper, { w: number; h: number }> = {
  a4: { w: 794, h: 1123 },
  letter: { w: 816, h: 1056 },
}

const TEMPLATES: { id: TemplateId; name: string; note: string }[] = [
  { id: 'classic', name: 'Classic', note: 'Serif headings, calm and formal' },
  { id: 'modern', name: 'Modern', note: 'Clean sans serif with a green accent' },
  { id: 'compact', name: 'Compact', note: 'Tighter spacing to fit one page' },
]

type EntryKind = 'experience' | 'projects' | 'education'
const ENTRY_LABELS: Record<EntryKind, { section: string; title: string; org: string; details: string; add: string }> = {
  experience: {
    section: 'Experience',
    title: 'Job title',
    org: 'Company',
    details: 'What you did, one point per line. Start with a verb and add numbers where you can.',
    add: 'Add a job',
  },
  projects: {
    section: 'Projects',
    title: 'Project name',
    org: 'Tools used or link',
    details: 'What it does and what you built, one point per line.',
    add: 'Add a project',
  },
  education: {
    section: 'Education',
    title: 'Degree or course',
    org: 'College or school',
    details: 'Grade, honours or key courses (optional).',
    add: 'Add education',
  },
}

function Text({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  autoComplete,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  type?: string
  placeholder?: string
  autoComplete?: string
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        className="input"
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}

function Area({
  label,
  value,
  onChange,
  hint,
  rows = 4,
  placeholder,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  hint?: string
  rows?: number
  placeholder?: string
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <textarea
        className="textarea"
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && <small>{hint}</small>}
    </label>
  )
}

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list
  const next = list.slice()
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

function EntryList({ kind, items, onChange }: { kind: EntryKind; items: Entry[]; onChange: (v: Entry[]) => void }) {
  const l = ENTRY_LABELS[kind]
  const update = (i: number, patch: Partial<Entry>) => onChange(items.map((e, j) => (j === i ? { ...e, ...patch } : e)))
  return (
    <div className="rb-entries">
      {items.map((e, i) => (
        <fieldset key={e.id} className="rb-entry">
          <legend className="sr-only">
            {l.section} {i + 1}
          </legend>
          <div className="grid-2">
            <Text label={l.title} value={e.title} onChange={(v) => update(i, { title: v })} />
            <Text label={l.org} value={e.org} onChange={(v) => update(i, { org: v })} />
            {kind !== 'projects' && (
              <Text label="City (optional)" value={e.location} onChange={(v) => update(i, { location: v })} />
            )}
            <div className="grid-2 rb-dates">
              <Text label="Start" placeholder="Jun 2024" value={e.start} onChange={(v) => update(i, { start: v })} />
              <Text label="End" placeholder="Present" value={e.end} onChange={(v) => update(i, { end: v })} />
            </div>
          </div>
          <Area label="Details" hint={l.details} value={e.details} onChange={(v) => update(i, { details: v })} />
          <div className="rb-entry-actions">
            <button type="button" className="btn btn--quiet btn--small" onClick={() => onChange(move(items, i, i - 1))} disabled={i === 0}>
              Move up
            </button>
            <button
              type="button"
              className="btn btn--quiet btn--small"
              onClick={() => onChange(move(items, i, i + 1))}
              disabled={i === items.length - 1}
            >
              Move down
            </button>
            <button type="button" className="btn btn--danger btn--small" onClick={() => onChange(items.filter((_, j) => j !== i))}>
              Remove
            </button>
          </div>
        </fieldset>
      ))}
      <button type="button" className="btn btn--quiet" onClick={() => onChange([...items, emptyEntry()])}>
        + {l.add}
      </button>
    </div>
  )
}

function ExtraList({ items, onChange }: { items: Extra[]; onChange: (v: Extra[]) => void }) {
  const update = (i: number, patch: Partial<Extra>) => onChange(items.map((e, j) => (j === i ? { ...e, ...patch } : e)))
  return (
    <div className="rb-entries">
      {items.map((x, i) => (
        <fieldset key={x.id} className="rb-entry">
          <legend className="sr-only">Extra section {i + 1}</legend>
          <Text label="Section heading" placeholder="Certifications" value={x.heading} onChange={(v) => update(i, { heading: v })} />
          <Area label="Content" hint="One item per line." rows={3} value={x.body} onChange={(v) => update(i, { body: v })} />
          <div className="rb-entry-actions">
            <button type="button" className="btn btn--danger btn--small" onClick={() => onChange(items.filter((_, j) => j !== i))}>
              Remove
            </button>
          </div>
        </fieldset>
      ))}
      <button
        type="button"
        className="btn btn--quiet"
        onClick={() => onChange([...items, { id: newId(), heading: '', body: '' }])}
      >
        + Add a section (certifications, awards, languages)
      </button>
    </div>
  )
}

function Panel({ title, children, open = true }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="card rb-panel" open={open}>
      <summary>
        <h2 className="t-h3">{title}</h2>
      </summary>
      <div className="rb-panel-body">{children}</div>
    </details>
  )
}

function ScaledPreview({ resume, settings }: { resume: Resume; settings: Settings }) {
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const [height, setHeight] = useState(PAPER_PX[settings.paper].h)
  const paper = PAPER_PX[settings.paper]

  useLayoutEffect(() => {
    const o = outer.current
    const i = inner.current
    if (!o || !i) return
    const measure = () => {
      const s = Math.min(1, o.clientWidth / paper.w)
      setScale(s)
      setHeight(Math.max(i.scrollHeight, paper.h))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(o)
    ro.observe(i)
    return () => ro.disconnect()
  }, [paper.w, paper.h])

  const pages = Math.max(1, Math.ceil((height - 2) / paper.h))
  return (
    <div className="rb-preview-wrap">
      <p className="rb-pages no-print" aria-live="polite">
        {pages === 1 ? 'Fits on one page' : `About ${pages} pages`}
      </p>
      <div ref={outer} className="rb-preview-outer" style={{ height: height * scale }}>
        <div
          ref={inner}
          className="rb-preview-inner"
          style={{ width: paper.w, transform: `scale(${scale})` }}
        >
          <Preview resume={resume} settings={settings} />
        </div>
      </div>
    </div>
  )
}

export function ResumeBuilder() {
  const [initial] = useState<Saved | null>(() => load())
  const [resume, setResume] = useState<Resume>(initial?.resume ?? emptyResume)
  const [settings, setSettings] = useState<Settings>(initial?.settings ?? defaultSettings)
  const [view, setView] = useState<'edit' | 'preview'>('edit')
  const [message, setMessage] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const t = window.setTimeout(() => save({ resume, settings }), 400)
    return () => window.clearTimeout(t)
  }, [resume, settings])

  // Page size for printing follows the chosen paper.
  useEffect(() => {
    let el = document.getElementById('rb-page-style')
    if (!el) {
      el = document.createElement('style')
      el.id = 'rb-page-style'
      document.head.appendChild(el)
    }
    el.textContent = `@page { size: ${settings.paper === 'a4' ? 'A4' : 'letter'}; margin: 0; }`
  }, [settings.paper])

  const set = <K extends keyof Resume>(key: K, value: Resume[K]) => setResume((r) => ({ ...r, [key]: value }))

  const flash = (text: string) => {
    setMessage(text)
    window.setTimeout(() => setMessage(''), 4000)
  }

  const downloadPdf = () => {
    const before = document.title
    document.title = resume.name ? `${resume.name} Resume` : 'Resume'
    window.print()
    document.title = before
  }

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ resume, settings }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(resume.name || 'resume').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-draft.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const importJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const data = normalize(JSON.parse(await file.text()))
      if (!data) throw new Error('bad file')
      setResume(data.resume)
      setSettings(data.settings)
      flash('Your saved copy is open.')
    } catch {
      flash('That file could not be opened. Pick a copy saved from this tool.')
    }
  }

  const clearAll = () => {
    if (window.confirm('Clear every field? This removes the draft saved in this browser.')) {
      setResume(emptyResume)
      flash('All fields cleared.')
    }
  }

  const loadSample = () => {
    const hasData = resume.name || resume.experience.length || resume.summary
    if (!hasData || window.confirm('Replace what you have typed with the example resume?')) {
      setResume(normalize({ resume: sampleResume })!.resume)
      flash('Example loaded. Change any field to make it yours.')
    }
  }

  return (
    <div className="wrap">
      <section className="t-intro no-print">
        <p className="t-kicker">Free resume builder</p>
        <h1>Build a clean, ATS friendly resume</h1>
        <p>Fill in the form, pick a template and download a PDF. Your draft is saved in this browser only.</p>
      </section>

      <div className="rb-toolbar no-print">
        <button type="button" className="btn" onClick={downloadPdf}>
          Download PDF
        </button>
        <button type="button" className="btn btn--quiet" onClick={loadSample}>
          Try the example
        </button>
        <button type="button" className="btn btn--quiet" onClick={exportJson}>
          Save a copy
        </button>
        <button type="button" className="btn btn--quiet" onClick={() => fileInput.current?.click()}>
          Open a copy
        </button>
        <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={importJson} />
        <button type="button" className="btn btn--danger" onClick={clearAll}>
          Clear all
        </button>
        <p className="rb-message" role="status">
          {message}
        </p>
      </div>
      <p className="hint no-print rb-print-tip">
        Download PDF opens your browser's print window. Choose <strong>Save as PDF</strong> and turn off{' '}
        <strong>Headers and footers</strong> for a clean file.
      </p>

      <div className="rb-tabs no-print" role="tablist" aria-label="Choose view">
        <button type="button" role="tab" aria-selected={view === 'edit'} onClick={() => setView('edit')}>
          Edit
        </button>
        <button type="button" role="tab" aria-selected={view === 'preview'} onClick={() => setView('preview')}>
          Preview
        </button>
      </div>

      <div className={`rb-layout rb-view-${view}`}>
        <form className="rb-form no-print" onSubmit={(e) => e.preventDefault()} aria-label="Resume details">
          <Panel title="Template and layout">
            <div className="rb-templates" role="radiogroup" aria-label="Template">
              {TEMPLATES.map((t) => (
                <label key={t.id} className={`rb-template ${settings.template === t.id ? 'is-active' : ''}`}>
                  <input
                    type="radio"
                    name="template"
                    value={t.id}
                    checked={settings.template === t.id}
                    onChange={() => setSettings((s) => ({ ...s, template: t.id }))}
                  />
                  <span className="rb-template-name">{t.name}</span>
                  <span className="hint">{t.note}</span>
                </label>
              ))}
            </div>
            <div className="grid-2">
              <label className="field">
                <span>Paper size</span>
                <select
                  className="select"
                  value={settings.paper}
                  onChange={(e) => setSettings((s) => ({ ...s, paper: e.target.value === 'letter' ? 'letter' : 'a4' }))}
                >
                  <option value="a4">A4 (India, UK, Europe)</option>
                  <option value="letter">Letter (US, Canada)</option>
                </select>
              </label>
              <label className="rb-check">
                <input
                  type="checkbox"
                  checked={settings.educationFirst}
                  onChange={(e) => setSettings((s) => ({ ...s, educationFirst: e.target.checked }))}
                />
                <span>Show education before experience (good for students and freshers)</span>
              </label>
            </div>
          </Panel>

          <Panel title="Your details">
            <div className="grid-2">
              <Text label="Full name" autoComplete="name" value={resume.name} onChange={(v) => set('name', v)} />
              <Text label="Job title you want" placeholder="Data Analyst" value={resume.headline} onChange={(v) => set('headline', v)} />
              <Text label="Email" type="email" autoComplete="email" value={resume.email} onChange={(v) => set('email', v)} />
              <Text label="Phone" type="tel" autoComplete="tel" value={resume.phone} onChange={(v) => set('phone', v)} />
              <Text label="City" placeholder="Bengaluru, India" value={resume.location} onChange={(v) => set('location', v)} />
            </div>
            <Area
              label="Links"
              rows={2}
              hint="One per line, like your LinkedIn, GitHub or portfolio."
              value={resume.links}
              onChange={(v) => set('links', v)}
            />
            <Area
              label="Summary"
              rows={4}
              hint="Two or three lines on who you are, what you are good at and one result you are proud of."
              value={resume.summary}
              onChange={(v) => set('summary', v)}
            />
          </Panel>

          <Panel title="Experience">
            <EntryList kind="experience" items={resume.experience} onChange={(v) => set('experience', v)} />
          </Panel>
          <Panel title="Projects">
            <EntryList kind="projects" items={resume.projects} onChange={(v) => set('projects', v)} />
          </Panel>
          <Panel title="Education">
            <EntryList kind="education" items={resume.education} onChange={(v) => set('education', v)} />
          </Panel>
          <Panel title="Skills">
            <Area
              label="Skills"
              rows={4}
              hint="One group per line, like Languages: Python, SQL. Use the same words as the job post."
              value={resume.skills}
              onChange={(v) => set('skills', v)}
            />
          </Panel>
          <Panel title="More sections" open={resume.extras.length > 0}>
            <ExtraList items={resume.extras} onChange={(v) => set('extras', v)} />
          </Panel>
        </form>

        <div className="rb-preview">
          <ScaledPreview resume={resume} settings={settings} />
        </div>
      </div>
    </div>
  )
}
