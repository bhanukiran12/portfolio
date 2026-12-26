import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import type { Check, Result } from './analyze'
import { analyse } from './analyze'
import type { Extracted } from './extract'

const LEVEL_LABEL: Record<Check['level'], string> = { good: 'Good', warn: 'Improve', fail: 'Fix' }

function scoreWords(score: number): { label: string; tone: 'good' | 'warn' | 'fail' } {
  if (score >= 75) return { label: 'Strong match', tone: 'good' }
  if (score >= 50) return { label: 'Fair match, add a few keywords', tone: 'warn' }
  return { label: 'Weak match, tailor your resume to this job', tone: 'fail' }
}

export function AtsChecker() {
  const [resume, setResume] = useState('')
  const [jd, setJd] = useState('')
  const [fileNotes, setFileNotes] = useState<Extracted['notes']>([])
  const [fileName, setFileName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const [copied, setCopied] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const { extractFile } = await import('./extract')
      const out = await extractFile(file)
      setResume(out.text.trim())
      setFileNotes(out.notes)
      setFileName(file.name)
      setResult(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That file could not be read. Try pasting the text instead.')
    } finally {
      setBusy(false)
    }
  }

  const run = () => {
    setError('')
    if (resume.trim().split(/\s+/).length < 30) {
      setError('Add your resume first: paste the text or upload a file.')
      return
    }
    if (jd.trim().split(/\s+/).length < 15) {
      setError('Paste the job description too, so there is something to compare against.')
      return
    }
    setResult(analyse(resume, jd))
    window.setTimeout(() => resultsRef.current?.focus(), 50)
  }

  const missing = result?.keywords.filter((k) => !k.found) ?? []
  const found = result?.keywords.filter((k) => k.found) ?? []
  const allChecks: Check[] = result
    ? [...fileNotes.map((n) => ({ level: n.level, title: 'From your file', detail: n.text }) as Check), ...result.checks]
    : []
  const order = { fail: 0, warn: 1, good: 2 }
  allChecks.sort((a, b) => order[a.level] - order[b.level])
  const passed = allChecks.filter((c) => c.level === 'good').length

  const copyMissing = async () => {
    try {
      await navigator.clipboard.writeText(missing.map((k) => k.label).join(', '))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  const verdict = result ? scoreWords(result.score) : null

  return (
    <div className="wrap">
      <section className="t-intro">
        <p className="t-kicker">Free ATS resume checker</p>
        <h1>See how well your resume matches a job</h1>
        <p>
          Add your resume and the job description. You get a keyword match score, the words you are missing and tips
          on layout. Everything runs in your browser.
        </p>
      </section>

      <div className="ats-inputs">
        <div className="card ats-box">
          <div className="ats-box-head">
            <label htmlFor="ats-resume" className="t-h3">
              Your resume
            </label>
            <button type="button" className="btn btn--quiet btn--small" onClick={() => fileInput.current?.click()} disabled={busy}>
              {busy ? 'Reading file…' : 'Upload PDF or Word'}
            </button>
            <input
              ref={fileInput}
              type="file"
              accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              hidden
              onChange={onFile}
            />
          </div>
          {fileName && <p className="hint">Text read from {fileName}. You can edit it below.</p>}
          <textarea
            id="ats-resume"
            className="textarea ats-text"
            placeholder="Paste the full text of your resume here, or upload a file."
            value={resume}
            onChange={(e) => {
              setResume(e.target.value)
              if (fileName) {
                setFileName('')
                setFileNotes([])
              }
            }}
          />
        </div>
        <div className="card ats-box">
          <div className="ats-box-head">
            <label htmlFor="ats-jd" className="t-h3">
              Job description
            </label>
          </div>
          <p className="hint">Copy the whole post, starting with the job title.</p>
          <textarea
            id="ats-jd"
            className="textarea ats-text"
            placeholder="Paste the job description here."
            value={jd}
            onChange={(e) => setJd(e.target.value)}
          />
        </div>
      </div>

      <div className="ats-actions">
        <button type="button" className="btn" onClick={run} disabled={busy}>
          Check my resume
        </button>
        {error && (
          <p className="ats-error" role="alert">
            {error}
          </p>
        )}
      </div>

      {result && verdict && (
        <div className="ats-results" ref={resultsRef} tabIndex={-1} aria-live="polite">
          <div className="card ats-score">
            <div className={`ats-score-num tone-${verdict.tone}`}>
              <span>{result.score}</span>
              <small>/ 100</small>
            </div>
            <div>
              <h2 className="t-h2">{verdict.label}</h2>
              <div className="ats-bar" role="img" aria-label={`Keyword match ${result.score} out of 100`}>
                <span className={`tone-bg-${verdict.tone}`} style={{ width: `${result.score}%` }} />
              </div>
              <p className="hint">
                {found.length} of {result.keywords.length} key terms from the job post are on your resume. {passed} of{' '}
                {allChecks.length} format checks passed.
              </p>
            </div>
          </div>

          <div className="ats-grid">
            <section className="card">
              <div className="ats-box-head">
                <h2 className="t-h3">Missing keywords ({missing.length})</h2>
                {missing.length > 0 && (
                  <button type="button" className="btn btn--quiet btn--small" onClick={copyMissing}>
                    {copied ? 'Copied' : 'Copy list'}
                  </button>
                )}
              </div>
              {missing.length ? (
                <>
                  <p className="hint">Add the ones that are true for you, in your skills or in the points under each job.</p>
                  <ul className="chips">
                    {missing.map((k) => (
                      <li key={k.term} className={`chip chip--missing ${k.skill ? 'chip--skill' : ''}`}>
                        {k.label}
                        {k.skill && <span className="sr-only"> (skill)</span>}
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p>Your resume covers every key term we found. Nice work.</p>
              )}
            </section>
            <section className="card">
              <h2 className="t-h3">Keywords you have ({found.length})</h2>
              {found.length ? (
                <ul className="chips">
                  {found.map((k) => (
                    <li key={k.term} className="chip chip--found">
                      {k.label}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="hint">None yet.</p>
              )}
            </section>
          </div>

          <section className="card ats-checks">
            <h2 className="t-h3">Format and content checks</h2>
            <ul>
              {allChecks.map((c, i) => (
                <li key={i} className={`check check--${c.level}`}>
                  <span className="check-tag">{LEVEL_LABEL[c.level]}</span>
                  <div>
                    <p className="check-title">{c.title}</p>
                    <p className="check-detail">{c.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
          <p className="hint">
            This is an estimate. Every company's ATS works a little differently, so use the score as a guide and write
            for the person who reads your resume too.
          </p>
        </div>
      )}
    </div>
  )
}
