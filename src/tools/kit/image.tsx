import { useEffect, useState } from 'react'
import { baseName, canvasToBlob, drawToCanvas, extFor, formatBytes, loadImage } from './files'
import type { Output } from './ui'
import { Busy, ErrorText, Field, FileDrop, Outputs } from './ui'

const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif,.jpg,.jpeg,.png,.webp,.gif,.bmp,.avif'
const LABEL: Record<string, string> = { 'image/png': 'PNG', 'image/jpeg': 'JPG', 'image/webp': 'WebP' }

function useRevoke(items: Output[]) {
  useEffect(() => () => items.forEach((o) => o.preview && URL.revokeObjectURL(o.preview)), [items])
}

function QualitySlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <Field label={`Quality: ${Math.round(value * 100)}%`} hint="Lower quality makes a smaller file. 80% looks the same to most people.">
      <input type="range" min={0.3} max={1} step={0.05} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </Field>
  )
}

export function ImageConvert({ from, to }: { from: string; to: string }) {
  const [quality, setQuality] = useState(0.9)
  const [bg, setBg] = useState('#ffffff')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [out, setOut] = useState<Output[]>([])
  useRevoke(out)
  const lossy = to !== 'image/png'

  const run = async (files: File[]) => {
    setError('')
    setOut([])
    const results: Output[] = []
    try {
      for (const [i, f] of files.entries()) {
        setBusy(`Converting ${i + 1} of ${files.length}…`)
        const img = await loadImage(f)
        const canvas = drawToCanvas(img, img.naturalWidth, img.naturalHeight, to === 'image/jpeg' ? bg : undefined)
        const blob = await canvasToBlob(canvas, to, lossy ? quality : undefined)
        if (blob.type !== to) throw new Error(`Your browser cannot make ${LABEL[to]} files. Try Chrome, Edge or Firefox.`)
        results.push({ name: `${baseName(f.name)}.${extFor(to)}`, blob, preview: URL.createObjectURL(blob), note: `was ${formatBytes(f.size)}` })
      }
      setOut(results)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="kit-tool">
      <div className="card kit-options">
        {lossy && <QualitySlider value={quality} onChange={setQuality} />}
        {to === 'image/jpeg' && (
          <Field label="Background for see-through areas" hint="JPG has no transparency, so clear parts get this colour.">
            <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} />
          </Field>
        )}
        {!lossy && <p className="hint">PNG keeps full quality and any transparent areas.</p>}
      </div>
      <FileDrop accept={IMAGE_ACCEPT} multiple label={`Add ${from} images to convert to ${LABEL[to]}`} onFiles={run} />
      {busy && <Busy text={busy} />}
      <ErrorText text={error} />
      <Outputs items={out} zipName={`converted-${LABEL[to].toLowerCase()}.zip`} />
    </div>
  )
}

function svgSize(text: string): { w: number; h: number } {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml')
  const svg = doc.querySelector('svg')
  if (!svg) throw new Error('This file does not look like an SVG.')
  const num = (v: string | null) => (v && /^[\d.]+(px)?$/.test(v.trim()) ? parseFloat(v) : 0)
  let w = num(svg.getAttribute('width'))
  let h = num(svg.getAttribute('height'))
  const vb = svg.getAttribute('viewBox')?.split(/[\s,]+/).map(Number)
  if ((!w || !h) && vb && vb.length === 4) {
    w = w || vb[2]
    h = h || vb[3]
  }
  return { w: w || 512, h: h || 512 }
}

export function SvgToPng() {
  const [width, setWidth] = useState(1024)
  const [transparent, setTransparent] = useState(true)
  const [bg, setBg] = useState('#ffffff')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [out, setOut] = useState<Output[]>([])
  useRevoke(out)

  const run = async (files: File[]) => {
    setError('')
    setOut([])
    const results: Output[] = []
    try {
      for (const [i, f] of files.entries()) {
        setBusy(`Converting ${i + 1} of ${files.length}…`)
        const text = await f.text()
        const size = svgSize(text)
        const blobIn = new Blob([text], { type: 'image/svg+xml' })
        const img = await loadImage(blobIn)
        const w = width
        const h = Math.round((size.h / size.w) * w)
        const canvas = drawToCanvas(img, w, h, transparent ? undefined : bg)
        const blob = await canvasToBlob(canvas, 'image/png')
        results.push({ name: `${baseName(f.name)}.png`, blob, preview: URL.createObjectURL(blob), note: `${w} × ${h} px` })
      }
      setOut(results)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="kit-tool">
      <div className="card kit-options grid-2">
        <Field label="Width in pixels" hint="Height follows the SVG's shape.">
          <input className="input" type="number" min={16} max={8000} value={width} onChange={(e) => setWidth(Math.min(8000, Math.max(16, Number(e.target.value) || 16)))} />
        </Field>
        <div className="field">
          <span>Background</span>
          <label className="kit-check">
            <input type="checkbox" checked={transparent} onChange={(e) => setTransparent(e.target.checked)} /> Keep it transparent
          </label>
          {!transparent && <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} aria-label="Background colour" />}
        </div>
      </div>
      <FileDrop accept="image/svg+xml,.svg" multiple label="Add SVG files to turn into PNG" onFiles={run} />
      {busy && <Busy text={busy} />}
      <ErrorText text={error} />
      <Outputs items={out} zipName="svg-to-png.zip" />
    </div>
  )
}

export function Compress() {
  const [quality, setQuality] = useState(0.75)
  const [format, setFormat] = useState<'same' | 'image/jpeg' | 'image/webp'>('same')
  const [maxW, setMaxW] = useState(0)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [out, setOut] = useState<Output[]>([])
  useRevoke(out)

  const run = async (files: File[]) => {
    setError('')
    setOut([])
    const results: Output[] = []
    try {
      for (const [i, f] of files.entries()) {
        setBusy(`Compressing ${i + 1} of ${files.length}…`)
        const img = await loadImage(f)
        const type = format === 'same' ? (f.type === 'image/png' ? 'image/webp' : f.type === 'image/webp' ? 'image/webp' : 'image/jpeg') : format
        const scale = maxW && img.naturalWidth > maxW ? maxW / img.naturalWidth : 1
        const canvas = drawToCanvas(img, img.naturalWidth * scale, img.naturalHeight * scale, type === 'image/jpeg' ? '#ffffff' : undefined)
        let blob = await canvasToBlob(canvas, type, quality)
        let note = `was ${formatBytes(f.size)}`
        if (blob.size >= f.size && scale === 1) {
          blob = f
          note = 'already small, kept the original'
        } else {
          note += `, ${Math.round((1 - blob.size / f.size) * 100)}% smaller`
        }
        results.push({ name: `${baseName(f.name)}-small.${extFor(blob.type)}`, blob, preview: URL.createObjectURL(blob), note })
      }
      setOut(results)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="kit-tool">
      <div className="card kit-options grid-2">
        <QualitySlider value={quality} onChange={setQuality} />
        <Field label="Save as">
          <select className="select" value={format} onChange={(e) => setFormat(e.target.value as typeof format)}>
            <option value="same">Best choice (JPG for photos, WebP for PNG)</option>
            <option value="image/jpeg">JPG</option>
            <option value="image/webp">WebP (smallest, for websites)</option>
          </select>
        </Field>
        <Field label="Shrink wider images to (pixels)" hint="0 keeps the size. 1600 is plenty for most websites.">
          <input className="input" type="number" min={0} max={10000} step={100} value={maxW} onChange={(e) => setMaxW(Math.max(0, Number(e.target.value) || 0))} />
        </Field>
      </div>
      <FileDrop accept={IMAGE_ACCEPT} multiple label="Add images to make smaller" onFiles={run} />
      {busy && <Busy text={busy} />}
      <ErrorText text={error} />
      <Outputs items={out} zipName="compressed-images.zip" />
    </div>
  )
}

export function Resize() {
  const [mode, setMode] = useState<'px' | 'percent'>('px')
  const [w, setW] = useState(1080)
  const [h, setH] = useState(0)
  const [pct, setPct] = useState(50)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [out, setOut] = useState<Output[]>([])
  useRevoke(out)

  const run = async (files: File[]) => {
    setError('')
    setOut([])
    const results: Output[] = []
    try {
      for (const [i, f] of files.entries()) {
        setBusy(`Resizing ${i + 1} of ${files.length}…`)
        const img = await loadImage(f)
        let tw: number
        let th: number
        if (mode === 'percent') {
          tw = (img.naturalWidth * pct) / 100
          th = (img.naturalHeight * pct) / 100
        } else if (w && h) {
          tw = w
          th = h
        } else if (w) {
          tw = w
          th = (img.naturalHeight / img.naturalWidth) * w
        } else {
          th = h || img.naturalHeight
          tw = (img.naturalWidth / img.naturalHeight) * th
        }
        const type = f.type === 'image/png' || f.type === 'image/webp' ? f.type : 'image/jpeg'
        const canvas = drawToCanvas(img, tw, th, type === 'image/jpeg' ? '#ffffff' : undefined)
        const blob = await canvasToBlob(canvas, type, 0.92)
        results.push({ name: `${baseName(f.name)}-${canvas.width}x${canvas.height}.${extFor(type)}`, blob, preview: URL.createObjectURL(blob), note: `${canvas.width} × ${canvas.height} px` })
      }
      setOut(results)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="kit-tool">
      <div className="card kit-options">
        <div className="kit-seg" role="radiogroup" aria-label="Resize by">
          <label><input type="radio" checked={mode === 'px'} onChange={() => setMode('px')} /> Exact pixels</label>
          <label><input type="radio" checked={mode === 'percent'} onChange={() => setMode('percent')} /> Percentage</label>
        </div>
        {mode === 'px' ? (
          <div className="grid-2">
            <Field label="Width (px)" hint="Leave height at 0 to keep the shape.">
              <input className="input" type="number" min={0} max={10000} value={w} onChange={(e) => setW(Math.max(0, Number(e.target.value) || 0))} />
            </Field>
            <Field label="Height (px)" hint="Set both to force an exact size.">
              <input className="input" type="number" min={0} max={10000} value={h} onChange={(e) => setH(Math.max(0, Number(e.target.value) || 0))} />
            </Field>
          </div>
        ) : (
          <Field label={`Scale: ${pct}%`}>
            <input type="range" min={5} max={200} step={5} value={pct} onChange={(e) => setPct(Number(e.target.value))} />
          </Field>
        )}
      </div>
      <FileDrop accept={IMAGE_ACCEPT} multiple label="Add images to resize" onFiles={run} />
      {busy && <Busy text={busy} />}
      <ErrorText text={error} />
      <Outputs items={out} zipName="resized-images.zip" />
    </div>
  )
}
