import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { MAX_FILE_BYTES, downloadBlob, formatBytes, makeZip } from './files'

export function PrivacyNote({ children }: { children?: ReactNode }) {
  return <p className="kit-privacy">{children ?? 'Your files stay on your device. Nothing is uploaded.'}</p>
}

export function FileDrop({
  accept,
  multiple = false,
  label,
  onFiles,
}: {
  accept: string
  multiple?: boolean
  label: string
  onFiles: (files: File[]) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const [error, setError] = useState('')
  const take = (list: FileList | null) => {
    if (!list || !list.length) return
    const files = Array.from(list)
    const big = files.find((f) => f.size > MAX_FILE_BYTES)
    if (big) {
      setError(`${big.name} is larger than ${formatBytes(MAX_FILE_BYTES)}. Please pick a smaller file.`)
      return
    }
    setError('')
    onFiles(multiple ? files : files.slice(0, 1))
  }
  return (
    <div>
      <div
        className={`kit-drop ${over ? 'is-over' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          take(e.dataTransfer.files)
        }}
      >
        <p className="kit-drop-title">{label}</p>
        <p className="hint">Drop {multiple ? 'files' : 'a file'} here, or</p>
        <button type="button" className="btn" onClick={() => input.current?.click()}>
          Choose {multiple ? 'files' : 'a file'}
        </button>
        <input
          ref={input}
          type="file"
          accept={accept}
          multiple={multiple}
          hidden
          onChange={(e) => {
            take(e.target.files)
            e.target.value = ''
          }}
        />
      </div>
      {error && (
        <p className="kit-error" role="alert">
          {error}
        </p>
      )}
      <PrivacyNote />
    </div>
  )
}

export type Output = { name: string; blob: Blob; note?: string; preview?: string }

export function Outputs({ items, zipName }: { items: Output[]; zipName: string }) {
  if (!items.length) return null
  const total = items.reduce((s, i) => s + i.blob.size, 0)
  return (
    <section className="card kit-outputs" aria-live="polite">
      <div className="kit-outputs-head">
        <h2 className="t-h3">
          {items.length} file{items.length > 1 ? 's' : ''} ready ({formatBytes(total)})
        </h2>
        {items.length > 1 && (
          <button
            type="button"
            className="btn btn--small"
            onClick={async () => downloadBlob(await makeZip(items.map((i) => ({ name: i.name, data: i.blob }))), zipName)}
          >
            Download all as zip
          </button>
        )}
      </div>
      <ul className="kit-out-list">
        {items.map((o, i) => (
          <li key={i}>
            {o.preview && <img src={o.preview} alt="" className="kit-thumb" />}
            <div className="kit-out-name">
              <strong>{o.name}</strong>
              <span className="hint">
                {formatBytes(o.blob.size)}
                {o.note ? `, ${o.note}` : ''}
              </span>
            </div>
            <button type="button" className="btn btn--quiet btn--small" onClick={() => downloadBlob(o.blob, o.name)}>
              Download
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Busy({ text }: { text: string }) {
  return (
    <p className="kit-busy" role="status">
      {text}
    </p>
  )
}

export function ErrorText({ text }: { text: string }) {
  if (!text) return null
  return (
    <p className="kit-error" role="alert">
      {text}
    </p>
  )
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  )
}

export function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list
  const next = list.slice()
  const [x] = next.splice(from, 1)
  next.splice(to, 0, x)
  return next
}

export function useLocal<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : initial
    } catch {
      return initial
    }
  })
  const set = (v: T | ((p: T) => T)) => {
    setValue((prev) => {
      const next = typeof v === 'function' ? (v as (p: T) => T)(prev) : v
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        // Storage full or blocked; the tool keeps working for this visit.
      }
      return next
    })
  }
  return [value, set]
}

// Export and import buttons for tools that save to the browser.
export function Backup({ storageKey, label }: { storageKey: string; label: string }) {
  const input = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  return (
    <div className="kit-backup">
      <button
        type="button"
        className="btn btn--quiet btn--small"
        onClick={() => {
          const data = localStorage.getItem(storageKey) ?? 'null'
          downloadBlob(new Blob([data], { type: 'application/json' }), `${label}-backup.json`)
        }}
      >
        Export backup
      </button>
      <button type="button" className="btn btn--quiet btn--small" onClick={() => input.current?.click()}>
        Import backup
      </button>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          try {
            const text = await f.text()
            JSON.parse(text)
            if (!window.confirm('Replace what is saved in this browser with the backup?')) return
            localStorage.setItem(storageKey, text)
            window.location.reload()
          } catch {
            setMsg('That file is not a backup from this tool.')
          }
        }}
      />
      <span className="hint">Saved only in this browser. Export a backup to move it to another device.</span>
      {msg && <span className="kit-error">{msg}</span>}
    </div>
  )
}
