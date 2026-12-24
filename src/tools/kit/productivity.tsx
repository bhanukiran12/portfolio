import { useEffect, useMemo, useRef, useState } from 'react'
import { downloadBlob, makeZip } from './files'
import { Backup, Field, move, useLocal } from './ui'

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const today = () => iso(new Date())
const uid = () => Math.random().toString(36).slice(2, 10)

function beep() {
  try {
    const ctx = new AudioContext()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.connect(g)
    g.connect(ctx.destination)
    o.frequency.value = 660
    g.gain.setValueAtTime(0.0001, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6)
    o.start()
    o.stop(ctx.currentTime + 0.65)
  } catch {
    // Sound is a nice extra; ignore if blocked.
  }
}

/* ---------- Pomodoro ---------- */

type PomoState = { work: number; short: number; long: number; counts: Record<string, number> }

export function Pomodoro() {
  const KEY = 'bb-tools-pomodoro'
  const [cfg, setCfg] = useLocal<PomoState>(KEY, { work: 25, short: 5, long: 15, counts: {} })
  const [phase, setPhase] = useState<'work' | 'short' | 'long'>('work')
  const [left, setLeft] = useState(cfg.work * 60)
  const [running, setRunning] = useState(false)
  const endAt = useRef(0)
  const done = cfg.counts[today()] ?? 0

  useEffect(() => {
    if (!running) return
    endAt.current = Date.now() + left * 1000
    const t = window.setInterval(() => {
      const s = Math.max(0, Math.round((endAt.current - Date.now()) / 1000))
      setLeft(s)
      if (s === 0) {
        beep()
        setRunning(false)
        if (phase === 'work') {
          const n = done + 1
          setCfg({ ...cfg, counts: { ...cfg.counts, [today()]: n } })
          const next = n % 4 === 0 ? 'long' : 'short'
          setPhase(next)
          setLeft(cfg[next] * 60)
        } else {
          setPhase('work')
          setLeft(cfg.work * 60)
        }
      }
    }, 250)
    return () => window.clearInterval(t)
  }, [running]) // eslint-disable-line react-hooks/exhaustive-deps

  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')
  useEffect(() => {
    const before = document.title
    if (running) document.title = `${mm}:${ss} · ${phase === 'work' ? 'Focus' : 'Break'}`
    return () => {
      document.title = before
    }
  }, [mm, ss, running, phase])

  const switchTo = (p: typeof phase) => {
    setRunning(false)
    setPhase(p)
    setLeft(cfg[p] * 60)
  }
  const total = cfg[phase] * 60

  return (
    <div className="kit-tool kit-narrow">
      <div className="kit-seg kit-seg--center" role="radiogroup" aria-label="Timer">
        <label><input type="radio" checked={phase === 'work'} onChange={() => switchTo('work')} /> Focus</label>
        <label><input type="radio" checked={phase === 'short'} onChange={() => switchTo('short')} /> Short break</label>
        <label><input type="radio" checked={phase === 'long'} onChange={() => switchTo('long')} /> Long break</label>
      </div>
      <div className="kit-timer" role="timer" aria-live="off">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="54" className="kit-ring-bg" />
          <circle cx="60" cy="60" r="54" className="kit-ring" style={{ strokeDashoffset: 339.3 * (1 - left / Math.max(1, total)) }} />
        </svg>
        <span className="kit-timer-text">{mm}:{ss}</span>
      </div>
      <div className="kit-actions kit-actions--center">
        <button type="button" className="btn kit-big-btn" onClick={() => setRunning(!running)}>{running ? 'Pause' : left === total ? 'Start' : 'Resume'}</button>
        <button type="button" className="btn btn--quiet" onClick={() => switchTo(phase)}>Reset</button>
      </div>
      <p className="kit-center"><strong>{done}</strong> focus session{done === 1 ? '' : 's'} today</p>
      <details className="kit-more">
        <summary>Change the minutes</summary>
        <div className="grid-2">
          {(['work', 'short', 'long'] as const).map((k) => (
            <Field key={k} label={k === 'work' ? 'Focus' : k === 'short' ? 'Short break' : 'Long break'}>
              <input className="input" type="number" min={1} max={120} value={cfg[k]} onChange={(e) => {
                const v = Math.min(120, Math.max(1, Number(e.target.value) || 1))
                setCfg({ ...cfg, [k]: v })
                if (phase === k && !running) setLeft(v * 60)
              }} />
            </Field>
          ))}
        </div>
      </details>
      <Backup storageKey={KEY} label="pomodoro" />
    </div>
  )
}

/* ---------- Kanban ---------- */

type Card = { id: string; text: string; col: number }
const COLS = ['To do', 'Doing', 'Done']

export function Kanban() {
  const KEY = 'bb-tools-kanban'
  const [cards, setCards] = useLocal<Card[]>(KEY, [
    { id: uid(), text: 'Plan this week', col: 0 },
    { id: uid(), text: 'Update my resume', col: 1 },
  ])
  const [draft, setDraft] = useState('')
  const [drag, setDrag] = useState<string | null>(null)
  const add = () => {
    if (!draft.trim()) return
    setCards([...cards, { id: uid(), text: draft.trim(), col: 0 }])
    setDraft('')
  }
  const moveTo = (id: string, col: number) => setCards(cards.map((c) => (c.id === id ? { ...c, col } : c)))
  return (
    <div className="kit-tool">
      <form className="kit-add" onSubmit={(e) => { e.preventDefault(); add() }}>
        <input className="input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a task and press Enter" aria-label="New task" />
        <button type="submit" className="btn">Add</button>
      </form>
      <div className="kit-board">
        {COLS.map((name, col) => {
          const list = cards.filter((c) => c.col === col)
          return (
            <section
              key={name}
              className="kit-col"
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (drag) moveTo(drag, col)
                setDrag(null)
              }}
              aria-label={name}
            >
              <h2 className="t-h3">{name} <span className="hint">{list.length}</span></h2>
              {list.length === 0 && <p className="hint kit-empty">{col === 2 ? 'Finished tasks land here.' : 'Drag a card here.'}</p>}
              <ul>
                {list.map((c) => (
                  <li key={c.id} className="kit-card" draggable onDragStart={() => setDrag(c.id)}>
                    <span className={col === 2 ? 'kit-done' : ''}>{c.text}</span>
                    <span className="kit-card-actions">
                      {col > 0 && <button type="button" onClick={() => moveTo(c.id, col - 1)} aria-label={`Move "${c.text}" back`}>←</button>}
                      {col < 2 && <button type="button" onClick={() => moveTo(c.id, col + 1)} aria-label={`Move "${c.text}" forward`}>→</button>}
                      <button type="button" onClick={() => setCards(cards.filter((x) => x.id !== c.id))} aria-label={`Delete "${c.text}"`}>✕</button>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
      <Backup storageKey={KEY} label="tasks" />
    </div>
  )
}

/* ---------- Habit tracker ---------- */

type Habit = { id: string; name: string; days: string[] }

function lastDays(n: number): string[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (n - 1 - i))
    return iso(d)
  })
}

function streak(days: string[]): number {
  const set = new Set(days)
  let n = 0
  const d = new Date()
  if (!set.has(iso(d))) d.setDate(d.getDate() - 1)
  while (set.has(iso(d))) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}

export function Habits() {
  const KEY = 'bb-tools-habits'
  const [habits, setHabits] = useLocal<Habit[]>(KEY, [{ id: uid(), name: 'Read 20 minutes', days: [] }])
  const [name, setName] = useState('')
  const days = lastDays(7)
  const toggle = (id: string, day: string) =>
    setHabits(habits.map((h) => (h.id === id ? { ...h, days: h.days.includes(day) ? h.days.filter((d) => d !== day) : [...h.days, day] } : h)))
  return (
    <div className="kit-tool">
      <form className="kit-add" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { setHabits([...habits, { id: uid(), name: name.trim(), days: [] }]); setName('') } }}>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="New habit, like Walk 5,000 steps" aria-label="New habit" />
        <button type="submit" className="btn">Add habit</button>
      </form>
      <div className="kit-table-wrap">
        <table className="kit-habits">
          <thead>
            <tr>
              <th scope="col">Habit</th>
              {days.map((d) => (
                <th key={d} scope="col">{new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short' })}<br /><span className="hint">{d.slice(8)}</span></th>
              ))}
              <th scope="col">Streak</th>
              <th scope="col"><span className="sr-only">Remove</span></th>
            </tr>
          </thead>
          <tbody>
            {habits.map((h) => (
              <tr key={h.id}>
                <th scope="row">{h.name}</th>
                {days.map((d) => (
                  <td key={d}>
                    <button type="button" className={`kit-tick ${h.days.includes(d) ? 'is-on' : ''}`} aria-pressed={h.days.includes(d)} aria-label={`${h.name} on ${d}`} onClick={() => toggle(h.id, d)}>
                      {h.days.includes(d) ? '✓' : ''}
                    </button>
                  </td>
                ))}
                <td><strong>{streak(h.days)}</strong> day{streak(h.days) === 1 ? '' : 's'}</td>
                <td><button type="button" className="btn btn--danger btn--small" onClick={() => setHabits(habits.filter((x) => x.id !== h.id))} aria-label={`Remove ${h.name}`}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {habits.length === 0 && <p className="hint">Add your first habit above. Small and daily works best.</p>}
      <Backup storageKey={KEY} label="habits" />
    </div>
  )
}

/* ---------- Notes ---------- */

type Note = { id: string; body: string; updated: number }

export function Notes() {
  const KEY = 'bb-tools-notes'
  const [notes, setNotes] = useLocal<Note[]>(KEY, [{ id: uid(), body: '# Welcome\n\nWrite notes in **Markdown**. They are saved in this browser as you type.', updated: Date.now() }])
  const [current, setCurrent] = useState(notes[0]?.id ?? '')
  const [q, setQ] = useState('')
  const [preview, setPreview] = useState(false)
  const [html, setHtml] = useState('')
  const note = notes.find((n) => n.id === current)
  const title = (n: Note) => n.body.split('\n').find((l) => l.trim())?.replace(/^#+\s*/, '').slice(0, 60) || 'Untitled'
  const list = notes.filter((n) => n.body.toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.updated - a.updated)

  useEffect(() => {
    if (!preview || !note) return
    import('marked').then(({ marked }) => setHtml(marked.parse(note.body, { async: false }) as string))
  }, [preview, note])

  const add = () => {
    const n = { id: uid(), body: '', updated: Date.now() }
    setNotes([n, ...notes])
    setCurrent(n.id)
    setPreview(false)
  }
  const exportAll = async () =>
    downloadBlob(await makeZip(notes.map((n) => ({ name: `${title(n).replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'note'}.md`, data: n.body }))), 'notes.zip')

  return (
    <div className="kit-tool">
      <div className="kit-notes">
        <aside className="card">
          <div className="kit-actions">
            <button type="button" className="btn btn--small" onClick={add}>New note</button>
            <button type="button" className="btn btn--quiet btn--small" onClick={exportAll}>Export .md</button>
          </div>
          <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes" aria-label="Search notes" />
          <ul className="kit-note-list">
            {list.map((n) => (
              <li key={n.id}>
                <button type="button" aria-current={n.id === current} onClick={() => { setCurrent(n.id); setPreview(false) }}>
                  <strong>{title(n)}</strong>
                  <span className="hint">{new Date(n.updated).toLocaleDateString()}</span>
                </button>
              </li>
            ))}
            {!list.length && <li className="hint">No notes match.</li>}
          </ul>
        </aside>
        <section className="card kit-note-edit">
          {note ? (
            <>
              <div className="kit-pane-head">
                <span className="kit-seg" role="radiogroup" aria-label="Mode">
                  <label><input type="radio" checked={!preview} onChange={() => setPreview(false)} /> Write</label>
                  <label><input type="radio" checked={preview} onChange={() => setPreview(true)} /> Preview</label>
                </span>
                <button type="button" className="btn btn--danger btn--small" onClick={() => { if (window.confirm('Delete this note?')) { const rest = notes.filter((n) => n.id !== note.id); setNotes(rest); setCurrent(rest[0]?.id ?? '') } }}>Delete</button>
              </div>
              {preview ? (
                <iframe className="kit-frame kit-tall" title="Note preview" sandbox="" srcDoc={`<!doctype html><meta charset="utf-8"><style>body{font:16px/1.6 system-ui,sans-serif;color:#1f2937;padding:8px 16px}pre{background:#f3f4f6;padding:10px;border-radius:8px}</style>${html}`} />
              ) : (
                <textarea className="textarea kit-tall" value={note.body} onChange={(e) => setNotes(notes.map((n) => (n.id === note.id ? { ...n, body: e.target.value, updated: Date.now() } : n)))} placeholder="Start typing…" aria-label="Note text" autoFocus />
              )}
            </>
          ) : (
            <p className="hint">No note selected. Press New note to start.</p>
          )}
        </section>
      </div>
      <Backup storageKey={KEY} label="notes" />
    </div>
  )
}

/* ---------- Time zone meeting planner ---------- */

const POPULAR = ['Asia/Kolkata', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 'Europe/Berlin', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo', 'Australia/Sydney']

function zones(): string[] {
  try {
    return (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf('timeZone')
  } catch {
    return POPULAR
  }
}

function hourIn(zone: string, utc: Date): number {
  return Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: zone }).format(utc)) % 24
}

export function TimeZones() {
  const KEY = 'bb-tools-timezones'
  const [list, setList] = useLocal<string[]>(KEY, [Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata', 'America/New_York', 'Europe/London'])
  const [date, setDate] = useState(today())
  const [startH, setStartH] = useState(9)
  const [endH, setEndH] = useState(18)
  const all = useMemo(zones, [])
  const [pick, setPick] = useState('')
  const hours = Array.from({ length: 24 }, (_, i) => new Date(`${date}T00:00:00Z`).getTime() + i * 3600000).map((t) => new Date(t))
  const good = (d: Date) => list.every((z) => {
    const h = hourIn(z, d)
    return h >= startH && h < endH
  })
  const fmt = (z: string, d: Date) => new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', timeZone: z }).format(d)
  const label = (z: string) => z.split('/').pop()!.replace(/_/g, ' ')
  const best = hours.filter(good)
  return (
    <div className="kit-tool">
      <div className="card kit-options kit-inline">
        <Field label="Add a city or time zone">
          <span className="kit-inline">
            <input className="input" list="tz-list" value={pick} onChange={(e) => setPick(e.target.value)} placeholder="Type, like London" />
            <datalist id="tz-list">{all.map((z) => <option key={z} value={z} />)}</datalist>
            <button type="button" className="btn btn--small" onClick={() => { const z = all.find((x) => x.toLowerCase() === pick.toLowerCase()) ?? all.find((x) => x.toLowerCase().includes(pick.toLowerCase().replace(/ /g, '_'))); if (z && !list.includes(z)) setList([...list, z]); setPick('') }}>Add</button>
          </span>
        </Field>
        <Field label="Date"><input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="Working hours">
          <span className="kit-inline">
            <input className="input kit-num" type="number" min={0} max={23} value={startH} onChange={(e) => setStartH(Number(e.target.value))} aria-label="Start hour" /> to
            <input className="input kit-num" type="number" min={1} max={24} value={endH} onChange={(e) => setEndH(Number(e.target.value))} aria-label="End hour" />
          </span>
        </Field>
      </div>
      <p className="note">{best.length ? <>Best times for everyone: <strong>{best.map((d) => fmt(list[0], d)).join(', ')}</strong> ({label(list[0])} time).</> : 'No hour falls inside everyone\'s working hours. Try widening the hours.'}</p>
      <div className="kit-table-wrap">
        <table className="kit-tz">
          <thead>
            <tr>
              {list.map((z, i) => (
                <th key={z} scope="col">
                  {label(z)}
                  <span className="kit-tz-actions">
                    <button type="button" onClick={() => setList(move(list, i, i - 1))} disabled={i === 0} aria-label={`Move ${label(z)} left`}>←</button>
                    <button type="button" onClick={() => setList(list.filter((x) => x !== z))} aria-label={`Remove ${label(z)}`}>✕</button>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {hours.map((d) => (
              <tr key={d.getTime()} className={good(d) ? 'is-good' : ''}>
                {list.map((z) => {
                  const h = hourIn(z, d)
                  return <td key={z} className={h >= startH && h < endH ? 'is-work' : h < 7 || h >= 22 ? 'is-night' : ''}>{fmt(z, d)}</td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ---------- Countdowns ---------- */

type Countdown = { id: string; name: string; date: string }

export function Countdowns() {
  const KEY = 'bb-tools-countdowns'
  const [items, setItems] = useLocal<Countdown[]>(KEY, [])
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [, tick] = useState(0)
  useEffect(() => {
    const t = window.setInterval(() => tick((n) => n + 1), 60000)
    return () => window.clearInterval(t)
  }, [])
  const left = (d: string) => Math.ceil((new Date(d + 'T00:00:00').getTime() - new Date(today() + 'T00:00:00').getTime()) / 86400000)
  const sorted = [...items].sort((a, b) => a.date.localeCompare(b.date))
  return (
    <div className="kit-tool">
      <form className="kit-add" onSubmit={(e) => { e.preventDefault(); if (name.trim() && date) { setItems([...items, { id: uid(), name: name.trim(), date }]); setName(''); setDate('') } }}>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="What's coming, like Final exam" aria-label="Event name" />
        <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
        <button type="submit" className="btn">Add</button>
      </form>
      {sorted.length === 0 && <p className="hint">Add an exam, interview, launch or trip to see how many days are left.</p>}
      <ul className="kit-countdowns">
        {sorted.map((c) => {
          const n = left(c.date)
          return (
            <li key={c.id} className={`card ${n < 0 ? 'is-past' : n <= 7 ? 'is-soon' : ''}`}>
              <span className="kit-count-num">{n < 0 ? 'Done' : n === 0 ? 'Today' : n}</span>
              <span className="kit-count-label">{n > 0 ? `day${n === 1 ? '' : 's'} until` : n === 0 ? 'is the day of' : 'passed'}</span>
              <strong>{c.name}</strong>
              <span className="hint">{new Date(c.date + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
              <button type="button" className="btn btn--quiet btn--small" onClick={() => setItems(items.filter((x) => x.id !== c.id))}>Remove</button>
            </li>
          )
        })}
      </ul>
      <Backup storageKey={KEY} label="countdowns" />
    </div>
  )
}

/* ---------- Weekly planner ---------- */

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const HOURS = Array.from({ length: 16 }, (_, i) => i + 7)

export function WeeklyPlanner() {
  const KEY = 'bb-tools-week'
  const [cells, setCells] = useLocal<Record<string, string>>(KEY, {})
  const [focus, setFocus] = useLocal('bb-tools-week-focus', '')
  return (
    <div className="kit-tool">
      <div className="kit-actions no-print">
        <button type="button" className="btn btn--small" onClick={() => window.print()}>Print this week</button>
        <button type="button" className="btn btn--danger btn--small" onClick={() => window.confirm('Clear the whole week?') && setCells({})}>Clear week</button>
      </div>
      <Field label="This week's main goal">
        <input className="input" value={focus} onChange={(e) => setFocus(e.target.value)} placeholder="One thing that would make this week a win" />
      </Field>
      <div className="kit-table-wrap">
        <table className="kit-week">
          <thead>
            <tr><th scope="col"><span className="sr-only">Time</span></th>{DAYS.map((d) => <th key={d} scope="col">{d}</th>)}</tr>
          </thead>
          <tbody>
            {HOURS.map((h) => (
              <tr key={h}>
                <th scope="row">{h > 12 ? `${h - 12} pm` : h === 12 ? '12 pm' : `${h} am`}</th>
                {DAYS.map((d) => {
                  const k = `${d}-${h}`
                  return (
                    <td key={k}>
                      <input className={`kit-cell ${cells[k] ? 'is-filled' : ''}`} value={cells[k] ?? ''} onChange={(e) => setCells({ ...cells, [k]: e.target.value })} aria-label={`${d} ${h}:00`} />
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="no-print"><Backup storageKey={KEY} label="week" /></div>
    </div>
  )
}

/* ---------- Study planner ---------- */

type Plan = { topics: string; exam: string; perWeek: number; reviseDays: number; done: string[] }

export function StudyPlanner() {
  const KEY = 'bb-tools-study'
  const [p, setP] = useLocal<Plan>(KEY, { topics: 'Arrays\nStrings\nLinked lists\nStacks and queues\nTrees\nGraphs\nDynamic programming', exam: '', perWeek: 6, reviseDays: 3, done: [] })
  const plan = useMemo(() => {
    const topics = p.topics.split('\n').map((t) => t.trim()).filter(Boolean)
    if (!p.exam || !topics.length) return null
    const start = new Date(today() + 'T12:00:00')
    const end = new Date(p.exam + 'T12:00:00')
    const days: Date[] = []
    for (const d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
      const dow = d.getDay()
      const skip = p.perWeek < 7 && dow === 0 ? true : p.perWeek < 6 && dow === 6
      if (!skip) days.push(new Date(d))
    }
    const studyDays = days.slice(0, Math.max(0, days.length - p.reviseDays))
    const revise = days.slice(studyDays.length)
    if (!studyDays.length) return { error: 'There are not enough days before the exam. Move the date or use fewer revision days.', rows: [] as { date: Date; items: string[]; revise: boolean }[] }
    const rows: { date: Date; items: string[]; revise: boolean }[] = studyDays.map((date) => ({ date, items: [], revise: false }))
    topics.forEach((t, i) => rows[Math.floor((i * rows.length) / topics.length)].items.push(t))
    revise.forEach((date) => rows.push({ date, items: ['Revise everything and do practice papers'], revise: true }))
    return { error: '', rows: rows.filter((r) => r.items.length) }
  }, [p])
  const toggle = (key: string) => setP({ ...p, done: p.done.includes(key) ? p.done.filter((d) => d !== key) : [...p.done, key] })
  const total = plan?.rows.reduce((n, r) => n + r.items.length, 0) ?? 0
  return (
    <div className="kit-tool">
      <div className="kit-panes">
        <div className="card kit-options">
          <Field label="Topics or chapters" hint="One per line, in the order you want to study them.">
            <textarea className="textarea" rows={7} value={p.topics} onChange={(e) => setP({ ...p, topics: e.target.value })} />
          </Field>
          <div className="grid-2">
            <Field label="Exam date"><input className="input" type="date" value={p.exam} min={today()} onChange={(e) => setP({ ...p, exam: e.target.value })} /></Field>
            <Field label="Study days a week">
              <select className="select" value={p.perWeek} onChange={(e) => setP({ ...p, perWeek: Number(e.target.value) })}>
                <option value={5}>5 (weekdays)</option>
                <option value={6}>6 (Sunday off)</option>
                <option value={7}>7</option>
              </select>
            </Field>
            <Field label="Revision days before the exam"><input className="input" type="number" min={0} max={30} value={p.reviseDays} onChange={(e) => setP({ ...p, reviseDays: Math.max(0, Number(e.target.value) || 0) })} /></Field>
          </div>
        </div>
        <section className="card">
          {!plan ? (
            <p className="hint">Add your topics and exam date to get a day-by-day plan.</p>
          ) : plan.error ? (
            <p className="kit-error">{plan.error}</p>
          ) : (
            <>
              <h2 className="t-h3">Your plan: {p.done.length} of {total} done</h2>
              <div className="kit-meter kit-meter--big"><span style={{ width: `${(p.done.length / Math.max(1, total)) * 100}%` }} /></div>
              <ol className="kit-plan">
                {plan.rows.map((r) => (
                  <li key={iso(r.date)} className={r.revise ? 'is-revise' : ''}>
                    <span className="kit-plan-date">{r.date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                    <span>
                      {r.items.map((t) => {
                        const key = `${iso(r.date)}:${t}`
                        return (
                          <label key={key} className="kit-check">
                            <input type="checkbox" checked={p.done.includes(key)} onChange={() => toggle(key)} /> {t}
                          </label>
                        )
                      })}
                    </span>
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      </div>
      <Backup storageKey={KEY} label="study-plan" />
    </div>
  )
}
