import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { downloadBlob, formatBytes } from './files'
import { ErrorText, Field, FileDrop } from './ui'

function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className="btn btn--quiet btn--small"
      disabled={!text}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setDone(true)
          window.setTimeout(() => setDone(false), 1800)
        } catch {
          setDone(false)
        }
      }}
    >
      {done ? 'Copied' : label}
    </button>
  )
}

function TwoPane({
  left,
  right,
  leftLabel,
  rightLabel,
  onLeft,
  rightActions,
  placeholder,
}: {
  left: string
  right: string
  leftLabel: string
  rightLabel: string
  onLeft: (v: string) => void
  rightActions?: ReactNode
  placeholder?: string
}) {
  return (
    <div className="kit-panes">
      <label className="field">
        <span>{leftLabel}</span>
        <textarea className="textarea kit-code" spellCheck={false} value={left} placeholder={placeholder} onChange={(e) => onLeft(e.target.value)} />
      </label>
      <div className="field">
        <span className="kit-pane-head">
          {rightLabel}
          <span className="kit-pane-actions">
            <CopyButton text={right} />
            {rightActions}
          </span>
        </span>
        <textarea className="textarea kit-code" spellCheck={false} value={right} readOnly />
      </div>
    </div>
  )
}

/* ---------- JSON ---------- */

function jsonError(text: string, e: unknown): string {
  const m = e instanceof Error ? e.message : String(e)
  const pos = Number(m.match(/position (\d+)/)?.[1])
  if (Number.isFinite(pos)) {
    const before = text.slice(0, pos)
    const line = before.split('\n').length
    const col = pos - before.lastIndexOf('\n')
    return `Not valid JSON: problem on line ${line}, column ${col}. ${m.replace(/ in JSON at position \d+.*$/, '')}.`
  }
  return `Not valid JSON. ${m}`
}

export function JsonTool() {
  const [input, setInput] = useState('{"name":"Bhanu Beyond","tools":["resume","ats"],"free":true}')
  const [indent, setIndent] = useState(2)
  const [minify, setMinify] = useState(false)
  const { output, error } = useMemo(() => {
    if (!input.trim()) return { output: '', error: '' }
    try {
      const v = JSON.parse(input)
      return { output: JSON.stringify(v, null, minify ? 0 : indent), error: '' }
    } catch (e) {
      return { output: '', error: jsonError(input, e) }
    }
  }, [input, indent, minify])
  return (
    <div className="kit-tool">
      <div className="card kit-options kit-inline">
        <label className="kit-check"><input type="checkbox" checked={minify} onChange={(e) => setMinify(e.target.checked)} /> Minify (one line)</label>
        {!minify && (
          <Field label="Indent">
            <select className="select" value={indent} onChange={(e) => setIndent(Number(e.target.value))}>
              <option value={2}>2 spaces</option>
              <option value={4}>4 spaces</option>
            </select>
          </Field>
        )}
        <span className={error ? 'kit-error' : 'kit-ok'}>{input.trim() ? (error ? 'Has an error' : 'Valid JSON') : ''}</span>
      </div>
      <TwoPane left={input} right={output} leftLabel="Paste JSON" rightLabel="Result" onLeft={setInput} />
      <ErrorText text={error} />
    </div>
  )
}

/* ---------- YAML <-> JSON ---------- */

export function YamlTool() {
  const [input, setInput] = useState('name: Bhanu Beyond\ntools:\n  - resume\n  - ats\nfree: true\n')
  const [dir, setDir] = useState<'yaml-json' | 'json-yaml'>('yaml-json')
  const [result, setResult] = useState<{ output: string; error: string }>({ output: '', error: '' })
  const [yaml, setYaml] = useState<typeof import('js-yaml') | null>(null)

  useEffect(() => {
    import('js-yaml').then(setYaml)
  }, [])

  useEffect(() => {
    if (!yaml) return
    if (!input.trim()) {
      setResult({ output: '', error: '' })
      return
    }
    try {
      if (dir === 'yaml-json') setResult({ output: JSON.stringify(yaml.load(input), null, 2), error: '' })
      else setResult({ output: yaml.dump(JSON.parse(input), { lineWidth: 100 }), error: '' })
    } catch (e) {
      setResult({ output: '', error: `Could not read it: ${e instanceof Error ? e.message.split('\n')[0] : String(e)}` })
    }
  }, [yaml, input, dir])

  return (
    <div className="kit-tool">
      <div className="card kit-options kit-inline">
        <div className="kit-seg" role="radiogroup" aria-label="Direction">
          <label><input type="radio" checked={dir === 'yaml-json'} onChange={() => setDir('yaml-json')} /> YAML to JSON</label>
          <label><input type="radio" checked={dir === 'json-yaml'} onChange={() => setDir('json-yaml')} /> JSON to YAML</label>
        </div>
      </div>
      <TwoPane left={input} right={result.output} leftLabel={dir === 'yaml-json' ? 'Paste YAML' : 'Paste JSON'} rightLabel="Result" onLeft={setInput} />
      <ErrorText text={result.error} />
    </div>
  )
}

/* ---------- Regex tester ---------- */

export function RegexTool() {
  const [pattern, setPattern] = useState('\\b\\w+@\\w+\\.\\w+\\b')
  const [flags, setFlags] = useState('gi')
  const [text, setText] = useState('Write to hello@example.com or team@site.in for help.')
  const result = useMemo(() => {
    try {
      const re = new RegExp(pattern, flags.includes('g') ? flags : flags + 'g')
      const matches: { index: number; value: string; groups: string[] }[] = []
      let m: RegExpExecArray | null
      let guard = 0
      while ((m = re.exec(text)) && guard++ < 1000) {
        matches.push({ index: m.index, value: m[0], groups: m.slice(1).map((g) => g ?? '') })
        if (m[0] === '') re.lastIndex++
      }
      return { matches, error: '' }
    } catch (e) {
      return { matches: [], error: e instanceof Error ? e.message : String(e) }
    }
  }, [pattern, flags, text])

  const highlighted = useMemo(() => {
    const parts: ReactNode[] = []
    let last = 0
    result.matches.forEach((m, i) => {
      if (m.index > last) parts.push(text.slice(last, m.index))
      parts.push(<mark key={i}>{m.value || '∅'}</mark>)
      last = m.index + m.value.length
    })
    parts.push(text.slice(last))
    return parts
  }, [result, text])

  return (
    <div className="kit-tool">
      <div className="card kit-options grid-2">
        <Field label="Pattern">
          <input className="input kit-mono" value={pattern} onChange={(e) => setPattern(e.target.value)} spellCheck={false} />
        </Field>
        <Field label="Flags" hint="g all matches, i ignore case, m multi-line, s dot matches new lines, u unicode">
          <input className="input kit-mono" value={flags} onChange={(e) => setFlags(e.target.value.replace(/[^gimsuyd]/g, ''))} spellCheck={false} />
        </Field>
      </div>
      <Field label="Test text">
        <textarea className="textarea kit-code" value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      <ErrorText text={result.error ? `Pattern error: ${result.error}` : ''} />
      <section className="card">
        <h2 className="t-h3">{result.matches.length} match{result.matches.length === 1 ? '' : 'es'}</h2>
        <p className="kit-highlight">{highlighted}</p>
        {result.matches.some((m) => m.groups.length) && (
          <ol className="kit-groups">
            {result.matches.map((m, i) => (
              <li key={i}><code>{m.value}</code> {m.groups.length > 0 && <span className="hint">groups: {m.groups.map((g) => `"${g}"`).join(', ')}</span>}</li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}

/* ---------- JWT decoder ---------- */

function b64urlDecode(s: string): string {
  const pad = s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')
  const bin = atob(pad)
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export function JwtTool() {
  const [token, setToken] = useState('')
  const decoded = useMemo(() => {
    const t = token.trim()
    if (!t) return null
    const parts = t.split('.')
    if (parts.length < 2) return { error: 'A JWT has three parts separated by dots.' }
    try {
      const header = JSON.parse(b64urlDecode(parts[0]))
      const payload = JSON.parse(b64urlDecode(parts[1]))
      const times = (['iat', 'nbf', 'exp'] as const)
        .filter((k) => typeof payload[k] === 'number')
        .map((k) => ({ k, date: new Date(payload[k] * 1000) }))
      const expired = typeof payload.exp === 'number' ? payload.exp * 1000 < Date.now() : null
      return { header, payload, times, expired, error: '' }
    } catch {
      return { error: 'This does not look like a valid JWT.' }
    }
  }, [token])

  const label = { iat: 'Issued', nbf: 'Valid from', exp: 'Expires' }
  return (
    <div className="kit-tool">
      <p className="note">Decoding happens in your browser. The signature is not checked, because that needs the secret key, which you should never paste into a website.</p>
      <Field label="Paste a JWT">
        <textarea className="textarea kit-code" spellCheck={false} value={token} onChange={(e) => setToken(e.target.value)} placeholder="eyJhbGciOi..." />
      </Field>
      {decoded?.error && <ErrorText text={decoded.error} />}
      {decoded && !decoded.error && 'header' in decoded && (
        <div className="kit-panes">
          <div className="card">
            <h2 className="t-h3">Header</h2>
            <pre className="kit-pre">{JSON.stringify(decoded.header, null, 2)}</pre>
          </div>
          <div className="card">
            <h2 className="t-h3">Payload</h2>
            <pre className="kit-pre">{JSON.stringify(decoded.payload, null, 2)}</pre>
            {decoded.times && decoded.times.length > 0 && (
              <ul className="kit-facts">
                {decoded.times.map((t) => (
                  <li key={t.k}><strong>{label[t.k]}:</strong> {t.date.toLocaleString()}</li>
                ))}
                {decoded.expired !== null && <li className={decoded.expired ? 'kit-error' : 'kit-ok'}>{decoded.expired ? 'This token has expired.' : 'This token has not expired.'}</li>}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/* ---------- Base64 and URL encoding ---------- */

function toB64(s: string): string {
  const bytes = new TextEncoder().encode(s)
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin)
}

function fromB64(s: string): string {
  const bin = atob(s.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/'))
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

export function EncodeTool({ kind }: { kind: 'base64' | 'url' }) {
  const [input, setInput] = useState(kind === 'url' ? 'https://example.com/search?q=free tools & resume' : 'Hello from Bhanu Beyond')
  const [dir, setDir] = useState<'encode' | 'decode'>('encode')
  const { output, error } = useMemo(() => {
    if (!input) return { output: '', error: '' }
    try {
      if (kind === 'base64') return { output: dir === 'encode' ? toB64(input) : fromB64(input), error: '' }
      return { output: dir === 'encode' ? encodeURIComponent(input) : decodeURIComponent(input.replace(/\+/g, ' ')), error: '' }
    } catch {
      return { output: '', error: dir === 'decode' ? `This is not valid ${kind === 'base64' ? 'Base64' : 'URL-encoded'} text.` : 'Could not encode this text.' }
    }
  }, [input, dir, kind])
  return (
    <div className="kit-tool">
      <div className="card kit-options kit-inline">
        <div className="kit-seg" role="radiogroup" aria-label="Direction">
          <label><input type="radio" checked={dir === 'encode'} onChange={() => setDir('encode')} /> Encode</label>
          <label><input type="radio" checked={dir === 'decode'} onChange={() => setDir('decode')} /> Decode</label>
        </div>
        <button type="button" className="btn btn--quiet btn--small" onClick={() => { setInput(output); setDir(dir === 'encode' ? 'decode' : 'encode') }} disabled={!output}>
          Swap
        </button>
      </div>
      <TwoPane left={input} right={output} leftLabel="Input" rightLabel="Result" onLeft={setInput} />
      <ErrorText text={error} />
    </div>
  )
}

/* ---------- Image to Base64 ---------- */

export function ImageBase64() {
  const [dataUrl, setDataUrl] = useState('')
  const [size, setSize] = useState(0)
  const [decodeIn, setDecodeIn] = useState('')
  const decodedOk = /^data:image\/[a-z+.-]+;base64,[A-Za-z0-9+/=\s]+$/i.test(decodeIn.trim())
  return (
    <div className="kit-tool">
      <FileDrop
        accept="image/*"
        label="Add an image to turn into Base64"
        onFiles={([f]) => {
          const r = new FileReader()
          r.onload = () => {
            setDataUrl(String(r.result))
            setSize(f.size)
          }
          r.readAsDataURL(f)
        }}
      />
      {dataUrl && (
        <section className="card">
          <div className="kit-pane-head">
            <h2 className="t-h3">Base64 data URL ({formatBytes(dataUrl.length)}, from a {formatBytes(size)} image)</h2>
            <span className="kit-pane-actions">
              <CopyButton text={dataUrl} label="Copy data URL" />
              <CopyButton text={`<img src="${dataUrl}" alt="" />`} label="Copy as <img>" />
              <CopyButton text={`background-image: url("${dataUrl}");`} label="Copy as CSS" />
            </span>
          </div>
          <textarea className="textarea kit-code" readOnly value={dataUrl} />
          {size > 30 * 1024 && <p className="hint">Tip: Base64 is about a third larger than the file. It suits small icons best.</p>}
        </section>
      )}
      <section className="card">
        <h2 className="t-h3">Turn Base64 back into an image</h2>
        <textarea className="textarea kit-code" placeholder="Paste a data:image/...;base64,... string" value={decodeIn} onChange={(e) => setDecodeIn(e.target.value)} />
        {decodeIn.trim() && !decodedOk && <p className="kit-error">Paste a full data URL that starts with data:image/</p>}
        {decodedOk && (
          <div className="kit-b64-out">
            <img src={decodeIn.trim()} alt="Decoded" />
            <button
              type="button"
              className="btn btn--small"
              onClick={async () => {
                const blob = await (await fetch(decodeIn.trim())).blob()
                downloadBlob(blob, `image.${blob.type.split('/')[1]?.replace('jpeg', 'jpg').replace('svg+xml', 'svg') || 'png'}`)
              }}
            >
              Download image
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
