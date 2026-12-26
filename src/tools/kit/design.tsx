import { useEffect, useMemo, useState } from 'react'
import { canvasToBlob, downloadBlob, drawToCanvas, loadImage, makeZip } from './files'
import { ErrorText, Field, FileDrop } from './ui'

/* ---------- Colour maths ---------- */

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number]
}
function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')
}
function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  let h = 0, s = 0
  const l = (max + min) / 2
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
    h *= 60
  }
  return [h, s * 100, l * 100]
}
function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return rgbToHex(f(0) * 255, f(8) * 255, f(4) * 255)
}
function luminance(hex: string): number {
  const c = hexToRgb(hex).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
export function contrastRatio(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}
function validHex(v: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(v)
}

function Swatch({ hex, label }: { hex: string; label?: string }) {
  const onWhite = contrastRatio(hex, '#ffffff')
  const text = onWhite >= contrastRatio(hex, '#111111') ? '#ffffff' : '#111111'
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className="kit-swatch"
      style={{ background: hex, color: text }}
      onClick={() => {
        navigator.clipboard.writeText(hex).then(() => {
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1200)
        })
      }}
      aria-label={`Copy ${hex}`}
    >
      {label && <span className="kit-swatch-label">{label}</span>}
      <span className="kit-swatch-hex">{copied ? 'Copied' : hex.toUpperCase()}</span>
      <span className="kit-swatch-ratio">{onWhite.toFixed(1)}:1 on white</span>
    </button>
  )
}

export function Palette() {
  const [base, setBase] = useState('#2f5d46')
  const [hex, setHex] = useState('#2f5d46')
  const [h, s, l] = useMemo(() => rgbToHsl(...hexToRgb(base)), [base])
  const scale = [95, 88, 76, 62, 50, 40, 32, 24, 17, 11].map((lightness, i) => ({ name: `${(i + 1) * 100 - (i === 0 ? 50 : 0)}`, hex: hslToHex(h, Math.min(s, 90), lightness) }))
  const harmonies = [
    { name: 'Complementary', colors: [base, hslToHex((h + 180) % 360, s, l)] },
    { name: 'Analogous', colors: [hslToHex((h + 330) % 360, s, l), base, hslToHex((h + 30) % 360, s, l)] },
    { name: 'Triadic', colors: [base, hslToHex((h + 120) % 360, s, l), hslToHex((h + 240) % 360, s, l)] },
    { name: 'Calm neutrals', colors: [hslToHex(h, 25, 96), hslToHex(h, 18, 88), hslToHex(h, 12, 45), hslToHex(h, 30, 14)] },
  ]
  const css = `:root {\n${scale.map((c) => `  --brand-${c.name}: ${c.hex};`).join('\n')}\n}`
  return (
    <div className="kit-tool">
      <div className="card kit-options kit-inline">
        <Field label="Main colour">
          <input type="color" value={base} onChange={(e) => { setBase(e.target.value); setHex(e.target.value) }} />
        </Field>
        <Field label="Or type a hex code">
          <input className="input kit-mono" value={hex} onChange={(e) => { setHex(e.target.value); if (validHex(e.target.value)) setBase(e.target.value.toLowerCase()) }} />
        </Field>
        <p className="hint">Click any swatch to copy its code.</p>
      </div>
      <section>
        <h2 className="t-h3">Shades for your brand</h2>
        <div className="kit-swatches kit-swatches--scale">
          {scale.map((c) => <Swatch key={c.name} hex={c.hex} label={c.name} />)}
        </div>
      </section>
      {harmonies.map((g) => (
        <section key={g.name}>
          <h2 className="t-h3">{g.name}</h2>
          <div className="kit-swatches">{g.colors.map((c, i) => <Swatch key={i} hex={c} />)}</div>
        </section>
      ))}
      <section className="card">
        <div className="kit-pane-head">
          <h2 className="t-h3">CSS variables</h2>
          <button type="button" className="btn btn--quiet btn--small" onClick={() => navigator.clipboard.writeText(css)}>Copy CSS</button>
        </div>
        <pre className="kit-pre">{css}</pre>
      </section>
    </div>
  )
}

export function ContrastChecker() {
  const [fg, setFg] = useState('#17253b')
  const [bg, setBg] = useState('#f5f0e6')
  const ratio = validHex(fg) && validHex(bg) ? contrastRatio(fg, bg) : 0
  const checks = [
    { name: 'Normal text, AA', need: 4.5 },
    { name: 'Normal text, AAA', need: 7 },
    { name: 'Large text (18pt or bold 14pt), AA', need: 3 },
    { name: 'Buttons, icons and borders, AA', need: 3 },
  ]
  const fixFg = () => {
    const [h, s, l] = rgbToHsl(...hexToRgb(fg))
    const bgLight = luminance(bg) > 0.4
    for (let step = 0; step <= 100; step += 2) {
      const cand = hslToHex(h, s, bgLight ? Math.max(0, l - step) : Math.min(100, l + step))
      if (contrastRatio(cand, bg) >= 4.5) return setFg(cand)
    }
  }
  return (
    <div className="kit-tool">
      <div className="card kit-options grid-2">
        <Field label="Text colour">
          <span className="kit-inline"><input type="color" value={validHex(fg) ? fg : '#000000'} onChange={(e) => setFg(e.target.value)} /><input className="input kit-mono" value={fg} onChange={(e) => setFg(e.target.value)} /></span>
        </Field>
        <Field label="Background colour">
          <span className="kit-inline"><input type="color" value={validHex(bg) ? bg : '#ffffff'} onChange={(e) => setBg(e.target.value)} /><input className="input kit-mono" value={bg} onChange={(e) => setBg(e.target.value)} /></span>
        </Field>
      </div>
      <div className="kit-contrast-preview" style={{ color: validHex(fg) ? fg : undefined, background: validHex(bg) ? bg : undefined }}>
        <p className="kit-contrast-big">The quick brown fox</p>
        <p>Body text should be easy to read for everyone, including people with low vision.</p>
      </div>
      <div className="kit-stats">
        <div className="kit-stat"><span className="kit-stat-num">{ratio ? `${ratio.toFixed(2)}:1` : '–'}</span><span className="hint">Contrast ratio</span></div>
      </div>
      <ul className="kit-checklist">
        {checks.map((c) => (
          <li key={c.name} className={ratio >= c.need ? 'kit-ok' : 'kit-error'}>
            <strong>{ratio >= c.need ? 'Pass' : 'Fail'}</strong> {c.name} (needs {c.need}:1)
          </li>
        ))}
      </ul>
      {ratio > 0 && ratio < 4.5 && (
        <button type="button" className="btn btn--small" onClick={fixFg}>Suggest a readable text colour</button>
      )}
    </div>
  )
}

/* ---------- Favicon maker ---------- */

async function pngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Uint8Array(await (await canvasToBlob(canvas, 'image/png')).arrayBuffer())
}

function makeIco(images: { size: number; png: Uint8Array }[]): Blob {
  const header = new DataView(new ArrayBuffer(6 + images.length * 16))
  header.setUint16(2, 1, true)
  header.setUint16(4, images.length, true)
  let offset = 6 + images.length * 16
  images.forEach((im, i) => {
    const o = 6 + i * 16
    header.setUint8(o, im.size >= 256 ? 0 : im.size)
    header.setUint8(o + 1, im.size >= 256 ? 0 : im.size)
    header.setUint16(o + 4, 1, true)
    header.setUint16(o + 6, 32, true)
    header.setUint32(o + 8, im.png.length, true)
    header.setUint32(o + 12, offset, true)
    offset += im.png.length
  })
  return new Blob([header.buffer, ...images.map((i) => i.png as Uint8Array<ArrayBuffer>)], { type: 'image/x-icon' })
}

export function FaviconMaker() {
  const [mode, setMode] = useState<'text' | 'image'>('text')
  const [text, setText] = useState('B')
  const [fg, setFg] = useState('#ffffff')
  const [bg, setBg] = useState('#2f5d46')
  const [rounded, setRounded] = useState(true)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')

  const draw = (size: number): HTMLCanvasElement => {
    if (mode === 'image' && img) {
      const side = Math.min(img.naturalWidth, img.naturalHeight)
      const c = document.createElement('canvas')
      c.width = c.height = size
      const ctx = c.getContext('2d')!
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size)
      return c
    }
    const c = document.createElement('canvas')
    c.width = c.height = size
    const ctx = c.getContext('2d')!
    ctx.fillStyle = bg
    if (rounded) {
      ctx.beginPath()
      ctx.roundRect(0, 0, size, size, size * 0.22)
      ctx.fill()
    } else ctx.fillRect(0, 0, size, size)
    ctx.fillStyle = fg
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const t = text.slice(0, 2) || ' '
    ctx.font = `700 ${size * (t.length > 1 ? 0.5 : 0.62)}px Georgia, 'Times New Roman', serif`
    ctx.fillText(t, size / 2, size / 2 + size * 0.04)
    return c
  }

  useEffect(() => {
    try {
      setPreview(draw(128).toDataURL('image/png'))
    } catch {
      setPreview('')
    }
    // draw depends on these inputs only
  }, [mode, text, fg, bg, rounded, img]) // eslint-disable-line react-hooks/exhaustive-deps

  const build = async () => {
    setError('')
    try {
      const ico = makeIco(await Promise.all([16, 32, 48].map(async (s) => ({ size: s, png: await pngBytes(draw(s)) }))))
      const files = [
        { name: 'favicon.ico', data: ico },
        { name: 'favicon-32x32.png', data: await pngBytes(draw(32)) },
        { name: 'apple-touch-icon.png', data: await pngBytes(draw(180)) },
        { name: 'icon-192.png', data: await pngBytes(draw(192)) },
        { name: 'icon-512.png', data: await pngBytes(draw(512)) },
        { name: 'site.webmanifest', data: JSON.stringify({ name: 'My site', short_name: 'Site', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }], theme_color: bg, background_color: '#ffffff', display: 'standalone' }, null, 2) },
        { name: 'add-to-head.html', data: '<link rel="icon" href="/favicon.ico" sizes="any">\n<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n<link rel="manifest" href="/site.webmanifest">\n' },
      ]
      downloadBlob(await makeZip(files), 'favicons.zip')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    }
  }

  return (
    <div className="kit-tool">
      <div className="kit-panes">
        <div className="card kit-options">
          <div className="kit-seg" role="radiogroup" aria-label="Make it from">
            <label><input type="radio" checked={mode === 'text'} onChange={() => setMode('text')} /> Letters</label>
            <label><input type="radio" checked={mode === 'image'} onChange={() => setMode('image')} /> My logo</label>
          </div>
          {mode === 'text' ? (
            <>
              <Field label="One or two letters">
                <input className="input" maxLength={2} value={text} onChange={(e) => setText(e.target.value)} />
              </Field>
              <div className="grid-2">
                <Field label="Letter colour"><input type="color" value={fg} onChange={(e) => setFg(e.target.value)} /></Field>
                <Field label="Background"><input type="color" value={bg} onChange={(e) => setBg(e.target.value)} /></Field>
              </div>
              <label className="kit-check"><input type="checkbox" checked={rounded} onChange={(e) => setRounded(e.target.checked)} /> Rounded corners</label>
              {contrastRatio(fg, bg) < 3 && <p className="kit-warn">These two colours are hard to tell apart at small sizes.</p>}
            </>
          ) : (
            <FileDrop accept="image/png,image/jpeg,image/webp,image/svg+xml" label="Add a square logo (512 × 512 or larger works best)" onFiles={async ([f]) => setImg(await loadImage(f))} />
          )}
        </div>
        <div className="card kit-fav-preview">
          <h2 className="t-h3">Preview</h2>
          {preview && (
            <div className="kit-fav-row">
              <img src={preview} alt="Favicon preview, large" width={128} height={128} />
              <img src={preview} alt="" width={48} height={48} />
              <img src={preview} alt="" width={32} height={32} />
              <img src={preview} alt="" width={16} height={16} />
            </div>
          )}
          <div className="kit-fav-tab"><img src={preview} alt="" width={16} height={16} /> My website</div>
          <button type="button" className="btn" onClick={build} disabled={mode === 'image' && !img}>Download favicon pack</button>
          <p className="hint">You get favicon.ico, PNG icons for phones, a web manifest and the lines to paste into your page's head.</p>
        </div>
      </div>
      <ErrorText text={error} />
    </div>
  )
}

/* ---------- QR code maker ---------- */

type QrFactory = {
  (typeNumber: 0, level: 'L' | 'M' | 'Q' | 'H'): { addData(d: string, mode?: string): void; make(): void; getModuleCount(): number; isDark(r: number, c: number): boolean }
  stringToBytes: (s: string) => number[]
  stringToBytesFuncs: Record<string, (s: string) => number[]>
}

export function QrMaker() {
  const [kind, setKind] = useState<'link' | 'text' | 'wifi' | 'email' | 'phone'>('link')
  const [link, setLink] = useState('https://www.bhanubeyond.com')
  const [text, setText] = useState('')
  const [ssid, setSsid] = useState('')
  const [pass, setPass] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [fg, setFg] = useState('#17253b')
  const [bg, setBg] = useState('#ffffff')
  const [level, setLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M')
  const [qr, setQr] = useState<QrFactory | null>(null)

  useEffect(() => {
    import('qrcode-generator').then((m) => {
      const f = (m as unknown as { default: QrFactory }).default
      if (f.stringToBytesFuncs['UTF-8']) f.stringToBytes = f.stringToBytesFuncs['UTF-8']
      setQr(() => f)
    })
  }, [])

  const esc = (s: string) => s.replace(/([\\;,:"])/g, '\\$1')
  const data =
    kind === 'link' ? link.trim() : kind === 'text' ? text : kind === 'wifi' ? (ssid ? `WIFI:T:${pass ? 'WPA' : 'nopass'};S:${esc(ssid)};${pass ? `P:${esc(pass)};` : ''};` : '') : kind === 'email' ? (email ? `mailto:${email.trim()}` : '') : phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : ''

  const matrix = useMemo(() => {
    if (!qr || !data) return null
    try {
      const code = qr(0, level)
      code.addData(data)
      code.make()
      const n = code.getModuleCount()
      return { n, dark: (r: number, c: number) => code.isDark(r, c) }
    } catch {
      return null
    }
  }, [qr, data, level])

  const svg = useMemo(() => {
    if (!matrix) return ''
    const m = 4
    const size = matrix.n + m * 2
    let path = ''
    for (let r = 0; r < matrix.n; r++) for (let c = 0; c < matrix.n; c++) if (matrix.dark(r, c)) path += `M${c + m} ${r + m}h1v1h-1z`
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="${bg}"/><path d="${path}" fill="${fg}"/></svg>`
  }, [matrix, fg, bg])

  const lowContrast = contrastRatio(fg, bg) < 4
  const downloadPng = async () => {
    const img = await loadImage(new Blob([svg], { type: 'image/svg+xml' }))
    downloadBlob(await canvasToBlob(drawToCanvas(img, 1024, 1024), 'image/png'), 'qr-code.png')
  }

  return (
    <div className="kit-tool">
      <div className="kit-panes">
        <div className="card kit-options">
          <div className="kit-seg kit-seg--wrap" role="radiogroup" aria-label="QR code for">
            {(['link', 'text', 'wifi', 'email', 'phone'] as const).map((k) => (
              <label key={k}><input type="radio" checked={kind === k} onChange={() => setKind(k)} /> {k === 'wifi' ? 'Wi-Fi' : k[0].toUpperCase() + k.slice(1)}</label>
            ))}
          </div>
          {kind === 'link' && <Field label="Web address"><input className="input" type="url" value={link} onChange={(e) => setLink(e.target.value)} /></Field>}
          {kind === 'text' && <Field label="Text"><textarea className="textarea" value={text} onChange={(e) => setText(e.target.value)} /></Field>}
          {kind === 'wifi' && (
            <div className="grid-2">
              <Field label="Network name"><input className="input" value={ssid} onChange={(e) => setSsid(e.target.value)} /></Field>
              <Field label="Password" hint="Leave empty for open networks."><input className="input" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="off" /></Field>
            </div>
          )}
          {kind === 'email' && <Field label="Email address"><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>}
          {kind === 'phone' && <Field label="Phone number"><input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>}
          <div className="grid-2">
            <Field label="Code colour"><input type="color" value={fg} onChange={(e) => setFg(e.target.value)} /></Field>
            <Field label="Background"><input type="color" value={bg} onChange={(e) => setBg(e.target.value)} /></Field>
          </div>
          <Field label="Damage tolerance" hint="Higher survives scratches and logos on top, but makes a denser code.">
            <select className="select" value={level} onChange={(e) => setLevel(e.target.value as typeof level)}>
              <option value="L">Low</option>
              <option value="M">Medium</option>
              <option value="Q">High</option>
              <option value="H">Highest</option>
            </select>
          </Field>
          {lowContrast && <p className="kit-warn">Use a dark code on a light background, or phones may not scan it.</p>}
        </div>
        <div className="card kit-qr-out">
          {svg ? <div className="kit-qr" dangerouslySetInnerHTML={{ __html: svg }} role="img" aria-label="Your QR code" /> : <p className="hint">Fill in the details to see your code.</p>}
          <div className="kit-actions">
            <button type="button" className="btn" onClick={downloadPng} disabled={!svg}>Download PNG</button>
            <button type="button" className="btn btn--quiet" onClick={() => downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'qr-code.svg')} disabled={!svg}>Download SVG</button>
          </div>
          <p className="hint">Codes never expire and do not track scans. Test it with your phone camera before printing.</p>
        </div>
      </div>
    </div>
  )
}
