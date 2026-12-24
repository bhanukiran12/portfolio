import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { Template } from './list'
import { TEMPLATES, contrast, withAccent } from './list'

type Width = 'desktop' | 'tablet' | 'phone'
const WIDTHS: Record<Width, { label: string; px: number | null }> = {
  desktop: { label: 'Desktop', px: null },
  tablet: { label: 'Tablet', px: 768 },
  phone: { label: 'Phone', px: 390 },
}

function download(name: string, html: string) {
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${name}.html`
  a.click()
  URL.revokeObjectURL(url)
}

function Thumb({ html, title }: { html: string; title: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.28)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setScale(el.clientWidth / 1280))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={box} className="tg-thumb" aria-hidden="true" style={{ ['--tg-scale' as string]: scale } as CSSProperties}>
      <iframe title={title} srcDoc={html} sandbox="" loading="lazy" tabIndex={-1} />
    </div>
  )
}

export function TemplatesGallery() {
  const [accent, setAccent] = useState<string | null>(null)
  const [open, setOpen] = useState<Template | null>(null)
  const [width, setWidth] = useState<Width>('desktop')
  const [status, setStatus] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  const say = (text: string) => {
    setStatus(text)
    window.setTimeout(() => setStatus(''), 3000)
  }

  const copy = async (t: Template) => {
    try {
      await navigator.clipboard.writeText(withAccent(t, accent))
      say(`${t.name}: HTML copied.`)
    } catch {
      say('Copy did not work in this browser. Use Download instead.')
    }
  }

  const lowContrast = accent ? contrast(accent, '#ffffff') < 4.5 && contrast(accent, '#111111') < 4.5 : false
  const textContrast = accent ? contrast(accent, '#ffffff') : 21

  return (
    <div className="wrap">
      <section className="t-intro">
        <p className="t-kicker">Free UI and UX templates</p>
        <h1>Clean website templates you can use today</h1>
        <p>
          Seven ready-made page designs in plain HTML and CSS. Preview them on desktop, tablet and phone, change the
          main colour, then copy or download the code.
        </p>
      </section>

      <div className="tg-controls card">
        <label className="tg-color">
          <span>Main colour</span>
          <input type="color" value={accent ?? '#2f5d46'} onChange={(e) => setAccent(e.target.value)} />
        </label>
        <button type="button" className="btn btn--quiet btn--small" onClick={() => setAccent(null)} disabled={!accent}>
          Use each template's own colour
        </button>
        <p className="hint tg-contrast" aria-live="polite">
          {accent
            ? lowContrast
              ? 'This colour is hard to read with text on it. Try a darker or lighter shade.'
              : textContrast < 4.5
                ? 'Good for buttons. For links on a white page, a darker shade reads better.'
                : 'Readable for buttons and links.'
            : 'Each template uses its own colour. Pick one to try it on all of them.'}
        </p>
      </div>

      <p className="sr-only" role="status">
        {status}
      </p>
      {status && <p className="tg-toast">{status}</p>}

      <ul className="tg-grid">
        {TEMPLATES.map((t) => {
          const html = withAccent(t, accent)
          return (
            <li key={t.id} className="card tg-card">
              <button type="button" className="tg-open" onClick={() => setOpen(t)} aria-label={`Preview ${t.name}`}>
                <Thumb html={html} title={`${t.name} thumbnail`} />
              </button>
              <div className="tg-body">
                <p className="tg-kind">{t.kind}</p>
                <h2 className="t-h3">{t.name}</h2>
                <p>{t.description}</p>
                <div className="tg-actions">
                  <button type="button" className="btn btn--small" onClick={() => setOpen(t)}>
                    Preview
                  </button>
                  <button type="button" className="btn btn--quiet btn--small" onClick={() => copy(t)}>
                    Copy HTML
                  </button>
                  <button type="button" className="btn btn--quiet btn--small" onClick={() => download(`bhanu-beyond-${t.id}`, html)}>
                    Download
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      <p className="hint tg-licence">
        All templates are original designs made for Bhanu Beyond Tools. You can use them for free in personal and
        client projects. A credit link is welcome but not needed. The default colours pass WCAG AA contrast.
      </p>

      <dialog ref={dialog} className="tg-dialog" onClose={() => setOpen(null)} aria-label={open ? `${open.name} preview` : 'Preview'}>
        {open && (
          <>
            <div className="tg-dialog-bar">
              <strong>{open.name}</strong>
              <div className="tg-widths" role="group" aria-label="Screen size">
                {(Object.keys(WIDTHS) as Width[]).map((w) => (
                  <button key={w} type="button" aria-pressed={width === w} onClick={() => setWidth(w)}>
                    {WIDTHS[w].label}
                  </button>
                ))}
              </div>
              <div className="tg-dialog-actions">
                <button type="button" className="btn btn--quiet btn--small" onClick={() => copy(open)}>
                  Copy HTML
                </button>
                <button type="button" className="btn btn--quiet btn--small" onClick={() => download(`bhanu-beyond-${open.id}`, withAccent(open, accent))}>
                  Download
                </button>
                <button type="button" className="btn btn--small" onClick={() => setOpen(null)}>
                  Close
                </button>
              </div>
            </div>
            <div className="tg-stage">
              <iframe
                title={`${open.name} full preview`}
                srcDoc={withAccent(open, accent)}
                sandbox=""
                style={{ width: WIDTHS[width].px ? `${WIDTHS[width].px}px` : '100%' }}
              />
            </div>
          </>
        )}
      </dialog>
    </div>
  )
}
