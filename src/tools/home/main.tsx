import { StrictMode, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { FAQ, Layout } from '../shared/Layout'
import catalog from '../kit/catalog.json'
import '../kit/kit.css'

type Entry = { slug: string; name: string; desc: string; group: string }

const FEATURED: Entry[] = [
  { slug: 'resume-builder', name: 'Resume builder', desc: 'Fill a form, pick a clean template and download an ATS friendly PDF.', group: 'career' },
  { slug: 'ats-checker', name: 'ATS resume checker', desc: 'See how well your resume matches a job post, and what is missing.', group: 'career' },
  { slug: 'ui-templates', name: 'UI and UX templates', desc: 'Seven clean page designs to preview, recolour and download.', group: 'design' },
]

const ALL: Entry[] = [...FEATURED, ...catalog.tools.map((t) => ({ slug: t.slug, name: t.name, desc: t.desc, group: t.group }))]

type InstallEvent = Event & { prompt: () => Promise<void> }

function Home() {
  const [q, setQ] = useState(() => new URLSearchParams(location.search).get('q') ?? '')
  const [install, setInstall] = useState<InstallEvent | null>(null)
  useEffect(() => {
    const on = (e: Event) => {
      e.preventDefault()
      setInstall(e as InstallEvent)
    }
    window.addEventListener('beforeinstallprompt', on)
    return () => window.removeEventListener('beforeinstallprompt', on)
  }, [])
  const query = q.trim().toLowerCase()
  const matches = useMemo(
    () => (query ? ALL.filter((t) => `${t.name} ${t.desc} ${t.slug.replace(/-/g, ' ')}`.toLowerCase().includes(query)) : []),
    [query],
  )
  const groups = catalog.groups.map((g) => ({ ...g, tools: ALL.filter((t) => t.group === g.id) }))

  const Card = ({ t }: { t: Entry }) => (
    <li>
      <a className="kit-dir-card" href={`${t.slug}/`}>
        <strong>{t.name}</strong>
        <span>{t.desc}</span>
      </a>
    </li>
  )

  return (
    <Layout page="home">
      <div className="wrap">
        <section className="t-intro kit-home-intro">
          <p className="t-kicker">Free, private, no sign-up</p>
          <h1>Tools that save you time and money</h1>
          <p>
            {ALL.length} tools for PDFs, images, job hunting, writing, design and planning. They run on your own phone or
            computer, so your files never leave it.
          </p>
          <form className="kit-search" role="search" onSubmit={(e) => e.preventDefault()}>
            <label htmlFor="tool-search" className="sr-only">Search tools</label>
            <input id="tool-search" className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="What do you need? Try “PDF to Word” or “compress”" autoComplete="off" />
          </form>
          <ul className="kit-saves">
            <li>No upload, files stay on your device</li>
            <li>Free forever, no watermark</li>
            <li>Works offline once opened</li>
          </ul>
          {install && (
            <button type="button" className="btn btn--quiet kit-install" onClick={async () => { await install.prompt(); setInstall(null) }}>
              Install as an app
            </button>
          )}
        </section>

        {query ? (
          <section aria-live="polite">
            <h2 className="t-h2">{matches.length ? `${matches.length} tool${matches.length > 1 ? 's' : ''} found` : 'No tool matches that yet'}</h2>
            {matches.length > 0 ? <ul className="kit-dir">{matches.map((t) => <Card key={t.slug} t={t} />)}</ul> : <p className="hint">Try a simpler word, like PDF, image, resume or timer.</p>}
          </section>
        ) : (
          <>
            <section>
              <h2 className="t-h2">Most popular</h2>
              <ul className="kit-dir kit-dir--featured">
                {['pdf-to-word', 'merge-pdf', 'image-compressor', 'resume-builder', 'salary-calculator', 'jpg-to-png'].map((s) => {
                  const t = ALL.find((x) => x.slug === s)!
                  return <Card key={s} t={t} />
                })}
              </ul>
            </section>
            {groups.map((g) => (
              <section key={g.id} className="t-section" id={g.id}>
                <h2 className="t-h2">{g.label}</h2>
                <ul className="kit-dir">{g.tools.map((t) => <Card key={t.slug} t={t} />)}</ul>
              </section>
            ))}
          </>
        )}

        <section className="t-section">
          <h2 className="t-h2">Questions</h2>
          <FAQ
            items={[
              { q: 'Are these tools really free?', a: 'Yes. There is no paid plan, no sign-up and no watermark.' },
              { q: 'Are my files uploaded?', a: 'No. Every tool does its work inside your browser, on your device. Your files and text are never sent to a server.' },
              { q: 'Where is my data saved?', a: 'Tools like the notes, habit tracker and planners save to your browser on this device. Use Export backup to move them to another device.' },
              { q: 'Can I use them offline?', a: 'Yes. Open a tool once while online, and it keeps working without internet. You can also install the tools as an app.' },
            ]}
          />
        </section>
      </div>
    </Layout>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Home />
  </StrictMode>,
)
