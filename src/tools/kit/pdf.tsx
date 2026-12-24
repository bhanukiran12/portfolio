import { useEffect, useState } from 'react'
import { PDFDocument, degrees } from 'pdf-lib'
import { baseName, buildDocx, canvasToBlob, drawToCanvas, formatBytes, loadImage } from './files'
import type { Output } from './ui'
import { Busy, ErrorText, Field, FileDrop, Outputs, move } from './ui'

const PDF_ACCEPT = 'application/pdf,.pdf'
const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,image/bmp,.jpg,.jpeg,.png,.webp,.gif,.bmp'

async function pdfjs() {
  const lib = await import('pdfjs-dist')
  const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  lib.GlobalWorkerOptions.workerSrc = worker
  return lib
}

function pdfError(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e)
  if (/password|encrypt/i.test(m)) return 'This PDF is locked with a password. Unlock it first, then try again.'
  if (/Invalid PDF|No PDF header|bad XRef/i.test(m)) return 'This file does not look like a working PDF.'
  return m || 'Something went wrong with this PDF.'
}

async function loadPdfLib(file: File): Promise<PDFDocument> {
  return PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: false })
}

function pdfBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' })
}

/* ---------- PDF to images ---------- */

export function PdfToImage({ to }: { to: string }) {
  const [scale, setScale] = useState(2)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [out, setOut] = useState<Output[]>([])
  useEffect(() => () => out.forEach((o) => o.preview && URL.revokeObjectURL(o.preview)), [out])
  const ext = to === 'image/png' ? 'png' : 'jpg'

  const run = async ([file]: File[]) => {
    setError('')
    setOut([])
    try {
      setBusy('Opening the PDF…')
      const lib = await pdfjs()
      const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
      const results: Output[] = []
      for (let p = 1; p <= doc.numPages; p++) {
        setBusy(`Saving page ${p} of ${doc.numPages}…`)
        const page = await doc.getPage(p)
        const vp = page.getViewport({ scale })
        const canvas = document.createElement('canvas')
        canvas.width = Math.floor(vp.width)
        canvas.height = Math.floor(vp.height)
        const ctx = canvas.getContext('2d')!
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise
        const blob = await canvasToBlob(canvas, to, 0.92)
        results.push({ name: `${baseName(file.name)}-page-${p}.${ext}`, blob, preview: URL.createObjectURL(blob), note: `${canvas.width} × ${canvas.height} px` })
        page.cleanup()
      }
      await doc.destroy()
      setOut(results)
    } catch (e) {
      setError(pdfError(e))
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="kit-tool">
      <div className="card kit-options">
        <Field label="Image sharpness">
          <select className="select" value={scale} onChange={(e) => setScale(Number(e.target.value))}>
            <option value={1}>Normal (smaller files)</option>
            <option value={2}>Sharp (good for most uses)</option>
            <option value={3}>Extra sharp (for printing)</option>
          </select>
        </Field>
      </div>
      <FileDrop accept={PDF_ACCEPT} label={`Add a PDF to turn into ${ext.toUpperCase()} images`} onFiles={run} />
      {busy && <Busy text={busy} />}
      <ErrorText text={error} />
      <Outputs items={out} zipName={`${ext}-pages.zip`} />
    </div>
  )
}

/* ---------- PDF to Word (text only) ---------- */

type TextItem = { str: string; transform: number[]; width: number }

export function PdfToWord() {
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [warn, setWarn] = useState('')
  const [out, setOut] = useState<Output[]>([])

  const run = async ([file]: File[]) => {
    setError('')
    setWarn('')
    setOut([])
    try {
      setBusy('Reading the PDF…')
      const lib = await pdfjs()
      const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
      const pages: string[][] = []
      let words = 0
      for (let p = 1; p <= doc.numPages; p++) {
        setBusy(`Reading page ${p} of ${doc.numPages}…`)
        const page = await doc.getPage(p)
        const content = await page.getTextContent()
        const items = content.items.filter((i) => 'str' in i) as unknown as TextItem[]
        const rows = new Map<number, TextItem[]>()
        for (const it of items) {
          if (!it.str.trim()) continue
          const y = Math.round(it.transform[5] / 3) * 3
          rows.set(y, [...(rows.get(y) ?? []), it])
        }
        const lines = [...rows.keys()]
          .sort((a, b) => b - a)
          .map((y) =>
            rows
              .get(y)!
              .sort((a, b) => a.transform[4] - b.transform[4])
              .map((i) => i.str)
              .join(' ')
              .replace(/\s+/g, ' ')
              .trim(),
          )
        words += lines.join(' ').split(/\s+/).filter(Boolean).length
        pages.push(lines)
      }
      await doc.destroy()
      if (words < 20) setWarn('Very little text was found. This PDF may be scanned pictures of pages, which this tool cannot read as text yet.')
      const blob = await buildDocx(pages)
      setOut([{ name: `${baseName(file.name)}.docx`, blob, note: `${pages.length} page${pages.length > 1 ? 's' : ''}, ${words} words` }])
    } catch (e) {
      setError(pdfError(e))
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="kit-tool">
      <p className="note">This copies the text of your PDF into an editable Word file, one line per paragraph and one page per page. Pictures, tables and exact layout are not kept.</p>
      <FileDrop accept={PDF_ACCEPT} label="Add a PDF to turn into Word" onFiles={run} />
      {busy && <Busy text={busy} />}
      <ErrorText text={error} />
      {warn && <p className="kit-warn">{warn}</p>}
      <Outputs items={out} zipName="word.zip" />
    </div>
  )
}

/* ---------- Images to PDF ---------- */

type Picked = { id: string; file: File; url: string }

const PAGE_SIZES: Record<string, [number, number] | null> = { fit: null, a4: [595.28, 841.89], letter: [612, 792] }

export function ImagesToPdf() {
  const [items, setItems] = useState<Picked[]>([])
  const [size, setSize] = useState<'fit' | 'a4' | 'letter'>('a4')
  const [margin, setMargin] = useState(24)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [out, setOut] = useState<Output[]>([])

  const add = (files: File[]) => setItems((cur) => [...cur, ...files.map((f) => ({ id: Math.random().toString(36).slice(2), file: f, url: URL.createObjectURL(f) }))])

  const run = async () => {
    setError('')
    setOut([])
    try {
      const pdf = await PDFDocument.create()
      for (const [i, it] of items.entries()) {
        setBusy(`Adding image ${i + 1} of ${items.length}…`)
        let embed
        if (it.file.type === 'image/jpeg') embed = await pdf.embedJpg(await it.file.arrayBuffer())
        else if (it.file.type === 'image/png') embed = await pdf.embedPng(await it.file.arrayBuffer())
        else {
          const img = await loadImage(it.file)
          const png = await canvasToBlob(drawToCanvas(img, img.naturalWidth, img.naturalHeight), 'image/png')
          embed = await pdf.embedPng(await png.arrayBuffer())
        }
        const fixed = PAGE_SIZES[size]
        if (!fixed) {
          const page = pdf.addPage([embed.width, embed.height])
          page.drawImage(embed, { x: 0, y: 0, width: embed.width, height: embed.height })
        } else {
          const landscape = embed.width > embed.height
          const [pw, ph] = landscape ? [fixed[1], fixed[0]] : fixed
          const page = pdf.addPage([pw, ph])
          const s = Math.min((pw - margin * 2) / embed.width, (ph - margin * 2) / embed.height)
          const w = embed.width * s
          const h = embed.height * s
          page.drawImage(embed, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h })
        }
      }
      const blob = pdfBlob(await pdf.save())
      setOut([{ name: 'images.pdf', blob, note: `${items.length} page${items.length > 1 ? 's' : ''}` }])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="kit-tool">
      <FileDrop accept={IMAGE_ACCEPT} multiple label="Add images to put in a PDF" onFiles={add} />
      {items.length > 0 && (
        <>
          <ol className="kit-order">
            {items.map((it, i) => (
              <li key={it.id}>
                <img src={it.url} alt="" className="kit-thumb" />
                <span className="kit-out-name">
                  <strong>{it.file.name}</strong>
                  <span className="hint">Page {i + 1}</span>
                </span>
                <span className="kit-order-actions">
                  <button type="button" className="btn btn--quiet btn--small" onClick={() => setItems(move(items, i, i - 1))} disabled={i === 0} aria-label={`Move ${it.file.name} up`}>Up</button>
                  <button type="button" className="btn btn--quiet btn--small" onClick={() => setItems(move(items, i, i + 1))} disabled={i === items.length - 1} aria-label={`Move ${it.file.name} down`}>Down</button>
                  <button type="button" className="btn btn--danger btn--small" onClick={() => setItems(items.filter((x) => x.id !== it.id))} aria-label={`Remove ${it.file.name}`}>Remove</button>
                </span>
              </li>
            ))}
          </ol>
          <div className="card kit-options grid-2">
            <Field label="Page size">
              <select className="select" value={size} onChange={(e) => setSize(e.target.value as typeof size)}>
                <option value="a4">A4</option>
                <option value="letter">Letter</option>
                <option value="fit">Same as each image</option>
              </select>
            </Field>
            {size !== 'fit' && (
              <Field label="Margin">
                <select className="select" value={margin} onChange={(e) => setMargin(Number(e.target.value))}>
                  <option value={0}>None</option>
                  <option value={24}>Small</option>
                  <option value={48}>Large</option>
                </select>
              </Field>
            )}
          </div>
          <button type="button" className="btn" onClick={run} disabled={Boolean(busy)}>Make PDF</button>
        </>
      )}
      {busy && <Busy text={busy} />}
      <ErrorText text={error} />
      <Outputs items={out} zipName="pdf.zip" />
    </div>
  )
}

/* ---------- Merge ---------- */

export function MergePdf() {
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [out, setOut] = useState<Output[]>([])

  const run = async () => {
    setError('')
    setOut([])
    try {
      const merged = await PDFDocument.create()
      for (const [i, f] of files.entries()) {
        setBusy(`Adding file ${i + 1} of ${files.length}…`)
        const src = await loadPdfLib(f)
        const pages = await merged.copyPages(src, src.getPageIndices())
        pages.forEach((p) => merged.addPage(p))
      }
      const blob = pdfBlob(await merged.save())
      setOut([{ name: 'merged.pdf', blob, note: `${merged.getPageCount()} pages` }])
    } catch (e) {
      setError(pdfError(e))
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="kit-tool">
      <FileDrop accept={PDF_ACCEPT} multiple label="Add the PDFs you want to join" onFiles={(f) => setFiles((cur) => [...cur, ...f])} />
      {files.length > 0 && (
        <>
          <ol className="kit-order">
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`}>
                <span className="kit-out-name">
                  <strong>{f.name}</strong>
                  <span className="hint">{formatBytes(f.size)}</span>
                </span>
                <span className="kit-order-actions">
                  <button type="button" className="btn btn--quiet btn--small" onClick={() => setFiles(move(files, i, i - 1))} disabled={i === 0}>Up</button>
                  <button type="button" className="btn btn--quiet btn--small" onClick={() => setFiles(move(files, i, i + 1))} disabled={i === files.length - 1}>Down</button>
                  <button type="button" className="btn btn--danger btn--small" onClick={() => setFiles(files.filter((_, j) => j !== i))}>Remove</button>
                </span>
              </li>
            ))}
          </ol>
          <button type="button" className="btn" onClick={run} disabled={files.length < 2 || Boolean(busy)}>
            {files.length < 2 ? 'Add at least two PDFs' : `Merge ${files.length} PDFs`}
          </button>
        </>
      )}
      {busy && <Busy text={busy} />}
      <ErrorText text={error} />
      <Outputs items={out} zipName="merged.zip" />
    </div>
  )
}

/* ---------- Split, reorder, rotate ---------- */

export function parseRanges(text: string, max: number): number[] {
  const out: number[] = []
  for (const part of text.split(',')) {
    const m = part.trim().match(/^(\d+)\s*(?:-\s*(\d+))?$/)
    if (!m) continue
    const a = Number(m[1])
    const b = m[2] ? Number(m[2]) : a
    for (let p = Math.min(a, b); p <= Math.max(a, b); p++) if (p >= 1 && p <= max) out.push(p)
  }
  return out
}

export function SplitPdf() {
  const [file, setFile] = useState<File | null>(null)
  const [count, setCount] = useState(0)
  const [mode, setMode] = useState<'pick' | 'each'>('pick')
  const [ranges, setRanges] = useState('1-2')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [out, setOut] = useState<Output[]>([])

  const open = async ([f]: File[]) => {
    setError('')
    setOut([])
    try {
      const doc = await loadPdfLib(f)
      setFile(f)
      setCount(doc.getPageCount())
      setRanges(`1-${Math.min(2, doc.getPageCount())}`)
    } catch (e) {
      setError(pdfError(e))
    }
  }

  const run = async () => {
    if (!file) return
    setError('')
    setOut([])
    try {
      setBusy('Working on it…')
      const src = await loadPdfLib(file)
      const results: Output[] = []
      if (mode === 'each') {
        for (let i = 0; i < count; i++) {
          const d = await PDFDocument.create()
          const [p] = await d.copyPages(src, [i])
          d.addPage(p)
          results.push({ name: `${baseName(file.name)}-page-${i + 1}.pdf`, blob: pdfBlob(await d.save()) })
        }
      } else {
        const pages = parseRanges(ranges, count)
        if (!pages.length) throw new Error(`Type page numbers between 1 and ${count}, like 1-3, 5.`)
        const d = await PDFDocument.create()
        const copied = await d.copyPages(src, pages.map((p) => p - 1))
        copied.forEach((p) => d.addPage(p))
        results.push({ name: `${baseName(file.name)}-pages.pdf`, blob: pdfBlob(await d.save()), note: `${pages.length} page${pages.length > 1 ? 's' : ''}` })
      }
      setOut(results)
    } catch (e) {
      setError(pdfError(e))
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="kit-tool">
      <FileDrop accept={PDF_ACCEPT} label="Add a PDF to split" onFiles={open} />
      {file && (
        <div className="card kit-options">
          <p>
            <strong>{file.name}</strong> has {count} page{count > 1 ? 's' : ''}.
          </p>
          <div className="kit-seg" role="radiogroup" aria-label="How to split">
            <label><input type="radio" checked={mode === 'pick'} onChange={() => setMode('pick')} /> Keep the pages I choose</label>
            <label><input type="radio" checked={mode === 'each'} onChange={() => setMode('each')} /> One file per page</label>
          </div>
          {mode === 'pick' && (
            <Field label="Pages to keep" hint="Use commas and dashes, like 1-3, 5, 8-10.">
              <input className="input" value={ranges} onChange={(e) => setRanges(e.target.value)} />
            </Field>
          )}
          <button type="button" className="btn" onClick={run} disabled={Boolean(busy)}>Split PDF</button>
        </div>
      )}
      {busy && <Busy text={busy} />}
      <ErrorText text={error} />
      <Outputs items={out} zipName="split-pages.zip" />
    </div>
  )
}

type PageThumb = { index: number; url: string; rotate: number }

export function ReorderPdf() {
  const [file, setFile] = useState<File | null>(null)
  const [pages, setPages] = useState<PageThumb[]>([])
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [out, setOut] = useState<Output[]>([])

  const open = async ([f]: File[]) => {
    setError('')
    setOut([])
    setPages([])
    try {
      setBusy('Loading pages…')
      const lib = await pdfjs()
      const doc = await lib.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise
      if (doc.numPages > 200) throw new Error('This PDF has more than 200 pages. Split it first, then reorder each part.')
      const thumbs: PageThumb[] = []
      for (let p = 1; p <= doc.numPages; p++) {
        setBusy(`Loading page ${p} of ${doc.numPages}…`)
        const page = await doc.getPage(p)
        const vp = page.getViewport({ scale: 0.3 })
        const canvas = document.createElement('canvas')
        canvas.width = Math.floor(vp.width)
        canvas.height = Math.floor(vp.height)
        await page.render({ canvasContext: canvas.getContext('2d')!, viewport: vp, canvas }).promise
        thumbs.push({ index: p - 1, url: canvas.toDataURL('image/jpeg', 0.7), rotate: 0 })
      }
      await doc.destroy()
      setFile(f)
      setPages(thumbs)
    } catch (e) {
      setError(pdfError(e))
    } finally {
      setBusy('')
    }
  }

  const save = async () => {
    if (!file) return
    setError('')
    try {
      setBusy('Saving…')
      const src = await loadPdfLib(file)
      const d = await PDFDocument.create()
      const copied = await d.copyPages(src, pages.map((p) => p.index))
      copied.forEach((p, i) => {
        if (pages[i].rotate) p.setRotation(degrees((p.getRotation().angle + pages[i].rotate) % 360))
        d.addPage(p)
      })
      setOut([{ name: `${baseName(file.name)}-reordered.pdf`, blob: pdfBlob(await d.save()), note: `${pages.length} pages` }])
    } catch (e) {
      setError(pdfError(e))
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="kit-tool">
      <FileDrop accept={PDF_ACCEPT} label="Add a PDF to reorder, rotate or remove pages" onFiles={open} />
      {pages.length > 0 && (
        <>
          <p className="hint">Use the buttons under each page. The new order is saved when you press Save PDF.</p>
          <ol className="kit-pages">
            {pages.map((p, i) => (
              <li key={`${p.index}-${i}`}>
                <img src={p.url} alt={`Page ${p.index + 1}`} style={{ transform: `rotate(${p.rotate}deg)` }} />
                <span className="hint">Page {p.index + 1}</span>
                <span className="kit-page-actions">
                  <button type="button" onClick={() => setPages(move(pages, i, i - 1))} disabled={i === 0} aria-label={`Move page ${p.index + 1} earlier`}>←</button>
                  <button type="button" onClick={() => setPages(pages.map((x, j) => (j === i ? { ...x, rotate: (x.rotate + 90) % 360 } : x)))} aria-label={`Rotate page ${p.index + 1}`}>⟳</button>
                  <button type="button" onClick={() => setPages(pages.filter((_, j) => j !== i))} aria-label={`Remove page ${p.index + 1}`}>✕</button>
                  <button type="button" onClick={() => setPages(move(pages, i, i + 1))} disabled={i === pages.length - 1} aria-label={`Move page ${p.index + 1} later`}>→</button>
                </span>
              </li>
            ))}
          </ol>
          <button type="button" className="btn" onClick={save} disabled={!pages.length || Boolean(busy)}>Save PDF</button>
        </>
      )}
      {busy && <Busy text={busy} />}
      <ErrorText text={error} />
      <Outputs items={out} zipName="reordered.zip" />
    </div>
  )
}

/* ---------- Compress (by turning pages into images) ---------- */

export function CompressPdf() {
  const [level, setLevel] = useState<'light' | 'strong'>('light')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [out, setOut] = useState<Output[]>([])

  const run = async ([file]: File[]) => {
    setError('')
    setOut([])
    try {
      setBusy('Opening the PDF…')
      const lib = await pdfjs()
      const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
      const pdf = await PDFDocument.create()
      const scale = level === 'light' ? 1.6 : 1.1
      const quality = level === 'light' ? 0.72 : 0.55
      for (let p = 1; p <= doc.numPages; p++) {
        setBusy(`Compressing page ${p} of ${doc.numPages}…`)
        const page = await doc.getPage(p)
        const base = page.getViewport({ scale: 1 })
        const vp = page.getViewport({ scale })
        const canvas = document.createElement('canvas')
        canvas.width = Math.floor(vp.width)
        canvas.height = Math.floor(vp.height)
        const ctx = canvas.getContext('2d')!
        ctx.fillStyle = '#fff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise
        const jpg = await canvasToBlob(canvas, 'image/jpeg', quality)
        const img = await pdf.embedJpg(await jpg.arrayBuffer())
        const np = pdf.addPage([base.width, base.height])
        np.drawImage(img, { x: 0, y: 0, width: base.width, height: base.height })
      }
      await doc.destroy()
      const bytes = await pdf.save()
      const blob = pdfBlob(bytes)
      if (blob.size >= file.size) {
        setError(`This PDF is already well compressed (${formatBytes(file.size)}). The new file would be larger, so there is nothing to save.`)
        return
      }
      setOut([{ name: `${baseName(file.name)}-compressed.pdf`, blob, note: `was ${formatBytes(file.size)}, ${Math.round((1 - blob.size / file.size) * 100)}% smaller` }])
    } catch (e) {
      setError(pdfError(e))
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="kit-tool">
      <p className="note">Best for scanned PDFs and PDFs full of photos. Pages are saved as images, so text in the new file cannot be selected or searched.</p>
      <div className="card kit-options">
        <div className="kit-seg" role="radiogroup" aria-label="Compression level">
          <label><input type="radio" checked={level === 'light'} onChange={() => setLevel('light')} /> Light (sharper)</label>
          <label><input type="radio" checked={level === 'strong'} onChange={() => setLevel('strong')} /> Strong (smallest file)</label>
        </div>
      </div>
      <FileDrop accept={PDF_ACCEPT} label="Add a PDF to make smaller" onFiles={run} />
      {busy && <Busy text={busy} />}
      <ErrorText text={error} />
      <Outputs items={out} zipName="compressed.zip" />
    </div>
  )
}

/* ---------- Add a signature image ---------- */

const SPOTS = { 'bottom-right': 'Bottom right', 'bottom-left': 'Bottom left', 'bottom-center': 'Bottom centre', 'top-right': 'Top right' } as const
type Spot = keyof typeof SPOTS

export function SignPdf() {
  const [pdf, setPdf] = useState<File | null>(null)
  const [count, setCount] = useState(0)
  const [sig, setSig] = useState<File | null>(null)
  const [sigUrl, setSigUrl] = useState('')
  const [pageText, setPageText] = useState('last')
  const [spot, setSpot] = useState<Spot>('bottom-right')
  const [width, setWidth] = useState(150)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [out, setOut] = useState<Output[]>([])

  const openPdf = async ([f]: File[]) => {
    setError('')
    try {
      const d = await loadPdfLib(f)
      setPdf(f)
      setCount(d.getPageCount())
    } catch (e) {
      setError(pdfError(e))
    }
  }

  const run = async () => {
    if (!pdf || !sig) return
    setError('')
    setOut([])
    try {
      setBusy('Adding your signature…')
      const doc = await loadPdfLib(pdf)
      const img = await loadImage(sig)
      const png = await canvasToBlob(drawToCanvas(img, img.naturalWidth, img.naturalHeight), 'image/png')
      const embed = await doc.embedPng(await png.arrayBuffer())
      const targets = pageText === 'last' ? [count] : pageText === 'all' ? Array.from({ length: count }, (_, i) => i + 1) : parseRanges(pageText, count)
      if (!targets.length) throw new Error(`Choose pages between 1 and ${count}.`)
      const h = (embed.height / embed.width) * width
      for (const n of targets) {
        const page = doc.getPage(n - 1)
        const { width: pw, height: ph } = page.getSize()
        const m = 36
        const x = spot === 'bottom-left' ? m : spot === 'bottom-center' ? (pw - width) / 2 : pw - width - m
        const y = spot === 'top-right' ? ph - h - m : m
        page.drawImage(embed, { x, y, width, height: h })
      }
      setOut([{ name: `${baseName(pdf.name)}-signed.pdf`, blob: pdfBlob(await doc.save()), note: `signature on ${targets.length} page${targets.length > 1 ? 's' : ''}` }])
    } catch (e) {
      setError(pdfError(e))
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="kit-tool">
      <p className="note">This places a picture of your signature on the page. It is not a certified digital signature.</p>
      <div className="grid-2">
        <div>
          <FileDrop accept={PDF_ACCEPT} label={pdf ? `PDF: ${pdf.name}` : '1. Add the PDF'} onFiles={openPdf} />
        </div>
        <div>
          <FileDrop
            accept={IMAGE_ACCEPT}
            label={sig ? `Signature: ${sig.name}` : '2. Add a photo of your signature'}
            onFiles={([f]) => {
              setSig(f)
              setSigUrl(URL.createObjectURL(f))
            }}
          />
          {sigUrl && <img src={sigUrl} alt="Your signature" className="kit-sig" />}
          <p className="hint">Tip: sign on white paper, take a photo, then remove the background with the background remover for a clean look.</p>
        </div>
      </div>
      {pdf && sig && (
        <div className="card kit-options grid-2">
          <Field label="Which pages" hint={`Type "last", "all" or numbers like 1, 3. This PDF has ${count} pages.`}>
            <input className="input" value={pageText} onChange={(e) => setPageText(e.target.value)} />
          </Field>
          <Field label="Where on the page">
            <select className="select" value={spot} onChange={(e) => setSpot(e.target.value as Spot)}>
              {(Object.keys(SPOTS) as Spot[]).map((k) => (
                <option key={k} value={k}>{SPOTS[k]}</option>
              ))}
            </select>
          </Field>
          <Field label={`Signature width: ${width} pt`}>
            <input type="range" min={60} max={300} step={10} value={width} onChange={(e) => setWidth(Number(e.target.value))} />
          </Field>
          <div className="field">
            <span>&nbsp;</span>
            <button type="button" className="btn" onClick={run} disabled={Boolean(busy)}>Add signature</button>
          </div>
        </div>
      )}
      {busy && <Busy text={busy} />}
      <ErrorText text={error} />
      <Outputs items={out} zipName="signed.zip" />
    </div>
  )
}
