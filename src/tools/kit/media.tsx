import { useEffect, useRef, useState } from 'react'
import { baseName, buildDocx, canvasToBlob, downloadBlob, drawToCanvas, formatBytes, loadImage } from './files'
import type { Output } from './ui'
import { Busy, ErrorText, Field, FileDrop, Outputs } from './ui'

const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,image/bmp,.jpg,.jpeg,.png,.webp,.bmp'

/* ---------- Text from images and scanned PDFs (OCR) ---------- */

const LANGS = { eng: 'English', hin: 'Hindi', tel: 'Telugu', tam: 'Tamil', kan: 'Kannada', mar: 'Marathi', ben: 'Bengali' } as const
type Lang = keyof typeof LANGS

export function Ocr({ pdfMode }: { pdfMode: boolean }) {
  const [lang, setLang] = useState<Lang>('eng')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [pages, setPages] = useState<string[]>([])
  const [name, setName] = useState('text')

  const run = async (files: File[]) => {
    setError('')
    setPages([])
    try {
      setBusy('Downloading the reading engine (only the first time, about 10 MB)…')
      const { createWorker } = await import('tesseract.js')
      const worker = await createWorker(lang, 1, {
        logger: (m: { status: string; progress: number }) => {
          if (m.status === 'recognizing text') setBusy(`Reading text… ${Math.round(m.progress * 100)}%`)
        },
      })
      const images: (HTMLCanvasElement | Blob)[] = []
      if (pdfMode) {
        setBusy('Opening the PDF…')
        const lib = await import('pdfjs-dist')
        lib.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
        const doc = await lib.getDocument({ data: new Uint8Array(await files[0].arrayBuffer()) }).promise
        if (doc.numPages > 40) throw new Error('This PDF has more than 40 pages. Split it first so it does not take too long.')
        for (let p = 1; p <= doc.numPages; p++) {
          const page = await doc.getPage(p)
          const vp = page.getViewport({ scale: 2 })
          const c = document.createElement('canvas')
          c.width = Math.floor(vp.width)
          c.height = Math.floor(vp.height)
          const ctx = c.getContext('2d')!
          ctx.fillStyle = '#fff'
          ctx.fillRect(0, 0, c.width, c.height)
          await page.render({ canvasContext: ctx, viewport: vp, canvas: c }).promise
          images.push(c)
        }
        await doc.destroy()
      } else images.push(...files)
      const out: string[] = []
      for (const [i, img] of images.entries()) {
        setBusy(`Reading ${pdfMode ? 'page' : 'image'} ${i + 1} of ${images.length}…`)
        const { data } = await worker.recognize(img)
        out.push(data.text.trim())
      }
      await worker.terminate()
      setName(baseName(files[0].name))
      setPages(out)
      if (!out.join('').trim()) setError('No text was found. Try a sharper, straighter photo with good light.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong while reading the text.')
    } finally {
      setBusy('')
    }
  }

  const text = pages.join('\n\n')
  return (
    <div className="kit-tool">
      <div className="card kit-options kit-inline">
        <Field label="Language of the text">
          <select className="select" value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
            {(Object.keys(LANGS) as Lang[]).map((k) => <option key={k} value={k}>{LANGS[k]}</option>)}
          </select>
        </Field>
        <p className="hint">Works best on clear, straight scans and photos of printed text. Handwriting is not supported well.</p>
      </div>
      <FileDrop accept={pdfMode ? 'application/pdf,.pdf' : IMAGE_ACCEPT} multiple={!pdfMode} label={pdfMode ? 'Add a scanned PDF to read' : 'Add photos or screenshots with text'} onFiles={run} />
      {busy && <Busy text={busy} />}
      <ErrorText text={error} />
      {text && (
        <section className="card">
          <div className="kit-pane-head">
            <h2 className="t-h3">Text found ({text.split(/\s+/).filter(Boolean).length} words)</h2>
            <span className="kit-pane-actions">
              <button type="button" className="btn btn--quiet btn--small" onClick={() => navigator.clipboard.writeText(text)}>Copy</button>
              <button type="button" className="btn btn--quiet btn--small" onClick={() => downloadBlob(new Blob([text], { type: 'text/plain' }), `${name}.txt`)}>Download .txt</button>
              <button type="button" className="btn btn--quiet btn--small" onClick={async () => downloadBlob(await buildDocx(pages.map((p) => p.split('\n'))), `${name}.docx`)}>Download Word</button>
            </span>
          </div>
          <textarea className="textarea kit-tall" value={text} readOnly aria-label="Text found" />
          <p className="hint">Check the text before you use it. Reading from pictures can mix up similar letters.</p>
        </section>
      )}
    </div>
  )
}

/* ---------- Background remover ---------- */

type Segmenter = (input: string) => Promise<{ toCanvas: () => HTMLCanvasElement }[]>

let segmenterPromise: Promise<Segmenter> | null = null
async function getSegmenter(onProgress: (pct: number) => void): Promise<Segmenter> {
  if (!segmenterPromise) {
    segmenterPromise = (async () => {
      const { pipeline, env } = await import('@huggingface/transformers')
      env.allowLocalModels = false
      const files = new Map<string, number>()
      const seg = await pipeline('background-removal', 'Xenova/modnet', {
        dtype: 'fp32',
        progress_callback: (p: { status: string; file?: string; progress?: number }) => {
          if (p.status === 'progress' && p.file) {
            files.set(p.file, p.progress ?? 0)
            const vals = [...files.values()]
            onProgress(Math.round(vals.reduce((a, b) => a + b, 0) / vals.length))
          }
        },
      })
      return seg as unknown as Segmenter
    })()
    segmenterPromise.catch(() => {
      segmenterPromise = null
    })
  }
  return segmenterPromise
}

export function BackgroundRemover() {
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [out, setOut] = useState<Output[]>([])
  const [bg, setBg] = useState<'none' | 'white' | 'color'>('none')
  const [color, setColor] = useState('#e3ebdf')
  const [cuts, setCuts] = useState<{ name: string; canvas: HTMLCanvasElement; before: string }[]>([])

  useEffect(() => {
    let live = true
    ;(async () => {
      const results: Output[] = []
      for (const c of cuts) {
        const fill = bg === 'none' ? undefined : bg === 'white' ? '#ffffff' : color
        const canvas = fill ? drawToCanvas(c.canvas, c.canvas.width, c.canvas.height, fill) : c.canvas
        const type = fill ? 'image/jpeg' : 'image/png'
        const blob = await canvasToBlob(canvas, type, 0.92)
        results.push({ name: `${baseName(c.name)}-no-background.${fill ? 'jpg' : 'png'}`, blob, preview: URL.createObjectURL(blob), note: `${canvas.width} × ${canvas.height} px` })
      }
      if (live) setOut(results)
    })()
    return () => {
      live = false
    }
  }, [cuts, bg, color])

  const run = async (files: File[]) => {
    setError('')
    setCuts([])
    try {
      setBusy('Downloading the cut-out model (only the first time, about 25 MB)…')
      const seg = await getSegmenter((pct) => setBusy(`Downloading the cut-out model… ${pct}%`))
      const made: typeof cuts = []
      for (const [i, f] of files.entries()) {
        setBusy(`Removing the background ${i + 1} of ${files.length}…`)
        const img = await loadImage(f)
        const scale = Math.min(1, 2048 / Math.max(img.naturalWidth, img.naturalHeight))
        const src = drawToCanvas(img, img.naturalWidth * scale, img.naturalHeight * scale)
        const url = src.toDataURL('image/png')
        const [result] = await seg(url)
        made.push({ name: f.name, canvas: result.toCanvas(), before: url })
      }
      setCuts(made)
    } catch (e) {
      setError(e instanceof Error ? `The background could not be removed: ${e.message}` : 'The background could not be removed.')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="kit-tool">
      <p className="note">Best for photos of people, like profile pictures. Products and busy scenes may need a touch-up. The model runs on your device.</p>
      <div className="card kit-options kit-inline">
        <div className="kit-seg" role="radiogroup" aria-label="New background">
          <label><input type="radio" checked={bg === 'none'} onChange={() => setBg('none')} /> Transparent</label>
          <label><input type="radio" checked={bg === 'white'} onChange={() => setBg('white')} /> White</label>
          <label><input type="radio" checked={bg === 'color'} onChange={() => setBg('color')} /> Colour</label>
        </div>
        {bg === 'color' && <input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Background colour" />}
      </div>
      <FileDrop accept={IMAGE_ACCEPT} multiple label="Add photos to remove the background" onFiles={run} />
      {busy && <Busy text={busy} />}
      <ErrorText text={error} />
      {cuts.length > 0 && (
        <div className="kit-compare">
          {cuts.slice(0, 1).map((c) => (
            <figure key={c.name}>
              <img src={c.before} alt="Before" />
              <figcaption className="hint">Before</figcaption>
            </figure>
          ))}
          {out.slice(0, 1).map((o) => (
            <figure key={o.name} className="kit-checker">
              <img src={o.preview} alt="After" />
              <figcaption className="hint">After</figcaption>
            </figure>
          ))}
        </div>
      )}
      <Outputs items={out} zipName="no-background.zip" />
    </div>
  )
}

/* ---------- Video helpers ---------- */

function useVideo() {
  const ref = useRef<HTMLVideoElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState('')
  const [duration, setDuration] = useState(0)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const open = ([f]: File[]) => {
    if (url) URL.revokeObjectURL(url)
    setFile(f)
    setUrl(URL.createObjectURL(f))
  }
  const onMeta = () => {
    const v = ref.current
    if (!v) return
    setDuration(v.duration)
    setSize({ w: v.videoWidth, h: v.videoHeight })
  }
  return { ref, file, url, duration, size, open, onMeta }
}

function seek(v: HTMLVideoElement, t: number): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      v.removeEventListener('seeked', done)
      resolve()
    }
    v.addEventListener('seeked', done)
    v.currentTime = t
  })
}

const VIDEO_ACCEPT = 'video/mp4,video/webm,video/quicktime,video/*'
const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/* ---------- Video to GIF ---------- */

export function VideoToGif() {
  const vid = useVideo()
  const [start, setStart] = useState(0)
  const [length, setLength] = useState(4)
  const [fps, setFps] = useState(10)
  const [width, setWidth] = useState(480)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [out, setOut] = useState<Output[]>([])

  const run = async () => {
    const v = vid.ref.current
    if (!v || !vid.file) return
    setError('')
    setOut([])
    try {
      const { GIFEncoder, quantize, applyPalette } = await import('gifenc')
      const w = Math.min(width, vid.size.w)
      const h = Math.round((vid.size.h / vid.size.w) * w)
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!
      const gif = GIFEncoder()
      const frames = Math.max(1, Math.round(Math.min(length, vid.duration - start) * fps))
      v.pause()
      for (let i = 0; i < frames; i++) {
        setBusy(`Making frame ${i + 1} of ${frames}…`)
        await seek(v, start + i / fps)
        ctx.drawImage(v, 0, 0, w, h)
        const { data } = ctx.getImageData(0, 0, w, h)
        const palette = quantize(data, 256)
        gif.writeFrame(applyPalette(data, palette), w, h, { palette, delay: Math.round(1000 / fps) })
      }
      gif.finish()
      const blob = new Blob([gif.bytes() as Uint8Array<ArrayBuffer>], { type: 'image/gif' })
      setOut([{ name: `${baseName(vid.file.name)}.gif`, blob, preview: URL.createObjectURL(blob), note: `${w} × ${h} px, ${frames} frames` }])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not make the GIF.')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="kit-tool">
      <FileDrop accept={VIDEO_ACCEPT} label="Add a short video" onFiles={vid.open} />
      {vid.url && (
        <>
          <video ref={vid.ref} src={vid.url} controls playsInline muted className="kit-video" onLoadedMetadata={vid.onMeta} />
          <div className="card kit-options grid-2">
            <Field label={`Start at ${fmtTime(start)}`}>
              <input type="range" min={0} max={Math.max(0, vid.duration - 0.5)} step={0.1} value={start} onChange={(e) => setStart(Number(e.target.value))} />
            </Field>
            <Field label={`Length: ${length} seconds`} hint="Short GIFs stay small. Up to 15 seconds.">
              <input type="range" min={1} max={15} step={0.5} value={length} onChange={(e) => setLength(Number(e.target.value))} />
            </Field>
            <Field label="Frames per second">
              <select className="select" value={fps} onChange={(e) => setFps(Number(e.target.value))}>
                <option value={8}>8 (smallest)</option>
                <option value={10}>10 (good balance)</option>
                <option value={15}>15 (smoother)</option>
              </select>
            </Field>
            <Field label="Width">
              <select className="select" value={width} onChange={(e) => setWidth(Number(e.target.value))}>
                <option value={320}>320 px (chat stickers)</option>
                <option value={480}>480 px</option>
                <option value={720}>720 px (large file)</option>
              </select>
            </Field>
          </div>
          <button type="button" className="btn" onClick={run} disabled={Boolean(busy) || !vid.duration}>Make GIF</button>
        </>
      )}
      {busy && <Busy text={busy} />}
      <ErrorText text={error} />
      <Outputs items={out} zipName="gif.zip" />
    </div>
  )
}

/* ---------- Trim and compress video ---------- */

type Capturable = HTMLVideoElement & { captureStream?: () => MediaStream; mozCaptureStream?: () => MediaStream }

export function VideoTrim() {
  const vid = useVideo()
  const [start, setStart] = useState(0)
  const [end, setEnd] = useState(0)
  const [height, setHeight] = useState(720)
  const [quality, setQuality] = useState<'small' | 'medium' | 'high'>('medium')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [out, setOut] = useState<Output[]>([])
  useEffect(() => setEnd(vid.duration), [vid.duration])

  const supported = typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement !== 'undefined' && 'captureStream' in HTMLCanvasElement.prototype

  const run = async () => {
    const v = vid.ref.current as Capturable | null
    if (!v || !vid.file) return
    setError('')
    setOut([])
    try {
      const h = Math.min(height, vid.size.h)
      const w = Math.round((vid.size.w / vid.size.h) * h / 2) * 2
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')!
      const stream = canvas.captureStream(30)
      const src = v.captureStream?.() ?? v.mozCaptureStream?.()
      src?.getAudioTracks().forEach((t) => stream.addTrack(t))
      const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find((m) => MediaRecorder.isTypeSupported(m)) ?? ''
      const bits = { small: 600_000, medium: 1_500_000, high: 3_500_000 }[quality] * (h / 720)
      const rec = new MediaRecorder(stream, { mimeType: mime || undefined, videoBitsPerSecond: Math.round(bits) })
      const chunks: Blob[] = []
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
      const finished = new Promise<void>((r) => (rec.onstop = () => r()))
      await seek(v, start)
      v.muted = false
      let raf = 0
      const draw = () => {
        ctx.drawImage(v, 0, 0, w, h)
        setBusy(`Recording… ${fmtTime(v.currentTime - start)} of ${fmtTime(end - start)}. Keep this tab open.`)
        if (v.currentTime >= end || v.ended) {
          v.pause()
          rec.stop()
          return
        }
        raf = requestAnimationFrame(draw)
      }
      rec.start(500)
      await v.play()
      draw()
      await finished
      cancelAnimationFrame(raf)
      const type = mime.split(';')[0] || 'video/webm'
      const blob = new Blob(chunks, { type })
      setOut([{ name: `${baseName(vid.file.name)}-trimmed.${type.includes('mp4') ? 'mp4' : 'webm'}`, blob, note: `${w} × ${h}, was ${formatBytes(vid.file.size)}` }])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not process this video.')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="kit-tool">
      <p className="note">The video is re-recorded on your device, so it takes as long as the part you keep. The result is a WebM file, which plays in Chrome, Firefox, Edge, VLC and most apps.</p>
      {!supported && <p className="kit-warn">Your browser cannot record video. Please use Chrome, Edge or Firefox on a computer.</p>}
      <FileDrop accept={VIDEO_ACCEPT} label="Add a video to trim or shrink" onFiles={vid.open} />
      {vid.url && (
        <>
          <video ref={vid.ref} src={vid.url} controls playsInline className="kit-video" onLoadedMetadata={vid.onMeta} />
          <div className="card kit-options grid-2">
            <Field label={`Start: ${fmtTime(start)}`}>
              <input type="range" min={0} max={vid.duration || 0} step={0.1} value={start} onChange={(e) => setStart(Math.min(Number(e.target.value), end - 0.5))} />
            </Field>
            <Field label={`End: ${fmtTime(end)}`}>
              <input type="range" min={0} max={vid.duration || 0} step={0.1} value={end} onChange={(e) => setEnd(Math.max(Number(e.target.value), start + 0.5))} />
            </Field>
            <Field label="Size">
              <select className="select" value={height} onChange={(e) => setHeight(Number(e.target.value))}>
                <option value={360}>360p (smallest)</option>
                <option value={480}>480p</option>
                <option value={720}>720p</option>
                <option value={1080}>1080p</option>
              </select>
            </Field>
            <Field label="Quality">
              <select className="select" value={quality} onChange={(e) => setQuality(e.target.value as typeof quality)}>
                <option value="small">Smaller file</option>
                <option value="medium">Balanced</option>
                <option value="high">Higher quality</option>
              </select>
            </Field>
          </div>
          <button type="button" className="btn" onClick={run} disabled={Boolean(busy) || !supported || !vid.duration}>Trim and save</button>
        </>
      )}
      {busy && <Busy text={busy} />}
      <ErrorText text={error} />
      <Outputs items={out} zipName="video.zip" />
    </div>
  )
}
