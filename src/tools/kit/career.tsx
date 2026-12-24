import { useMemo, useState } from 'react'
import { baseName, buildDocx, canvasToBlob, downloadBlob, formatBytes, loadImage } from './files'
import type { Output } from './ui'
import { Busy, ErrorText, Field, FileDrop, Outputs, useLocal } from './ui'

/* ---------- CTC to in-hand salary (India) ---------- */

const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN')

// FY 2026-27 rates. New regime: slabs per 4L, ₹75,000 standard deduction, 87A rebate up to ₹12L taxable.
export function newRegimeTax(taxable: number): number {
  const slabs = [400000, 800000, 1200000, 1600000, 2000000, 2400000]
  const rates = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3]
  let tax = 0
  let prev = 0
  for (let i = 0; i < rates.length; i++) {
    const top = slabs[i] ?? Infinity
    if (taxable > prev) tax += (Math.min(taxable, top) - prev) * rates[i]
    prev = top
  }
  if (taxable <= 1200000) return 0
  return Math.min(tax, taxable - 1200000) // marginal relief: tax never exceeds income above ₹12L
}

export function oldRegimeTax(taxable: number): number {
  let tax = 0
  if (taxable > 250000) tax += (Math.min(taxable, 500000) - 250000) * 0.05
  if (taxable > 500000) tax += (Math.min(taxable, 1000000) - 500000) * 0.2
  if (taxable > 1000000) tax += (taxable - 1000000) * 0.3
  if (taxable <= 500000) return 0
  return tax
}

function surcharge(tax: number, income: number, regime: 'new' | 'old'): number {
  const rate = income > 50000000 ? (regime === 'new' ? 0.25 : 0.37) : income > 20000000 ? 0.25 : income > 10000000 ? 0.15 : income > 5000000 ? 0.1 : 0
  return tax * rate
}

export function SalaryCalculator() {
  const [ctc, setCtc] = useLocal('bb-tools-ctc', 1200000)
  const [basicPct, setBasicPct] = useState(40)
  const [pfMode, setPfMode] = useState<'capped' | 'full' | 'none'>('capped')
  const [gratuity, setGratuity] = useState(true)
  const [pt, setPt] = useState(2400)
  const [bonus, setBonus] = useState(0)
  const [regime, setRegime] = useState<'new' | 'old'>('new')
  const [oldDeductions, setOldDeductions] = useState(150000)
  const [hra, setHra] = useState(0)

  const r = useMemo(() => {
    const basic = (ctc * basicPct) / 100
    const pfBase = pfMode === 'capped' ? Math.min(basic, 15000 * 12) : basic
    const employerPf = pfMode === 'none' ? 0 : pfBase * 0.12
    const employeePf = employerPf
    const grat = gratuity ? basic * 0.0481 : 0
    const gross = ctc - employerPf - grat - bonus
    const std = regime === 'new' ? 75000 : 50000
    const deductions = regime === 'new' ? std : std + Math.min(oldDeductions, 150000) + hra
    const taxable = Math.max(0, gross + bonus - deductions - (regime === 'old' ? pt : 0))
    let tax = regime === 'new' ? newRegimeTax(taxable) : oldRegimeTax(taxable)
    tax += surcharge(tax, taxable, regime)
    const cess = tax * 0.04
    const totalTax = tax + cess
    const inHandYear = gross + bonus - employeePf - pt - totalTax
    const bonusNet = bonus * (1 - totalTax / Math.max(1, gross + bonus))
    return { employerPf, employeePf, grat, gross, totalTax, inHandYear, monthly: (inHandYear - bonusNet) / 12, bonusNet }
  }, [ctc, basicPct, pfMode, gratuity, pt, bonus, regime, oldDeductions, hra])

  return (
    <div className="kit-tool">
      <div className="kit-panes">
        <div className="card kit-options">
          <Field label="Yearly CTC (₹)">
            <input className="input kit-big-input" type="number" min={0} step={10000} value={ctc} onChange={(e) => setCtc(Math.max(0, Number(e.target.value) || 0))} />
          </Field>
          <div className="kit-seg" role="radiogroup" aria-label="Tax regime">
            <label><input type="radio" checked={regime === 'new'} onChange={() => setRegime('new')} /> New regime (default)</label>
            <label><input type="radio" checked={regime === 'old'} onChange={() => setRegime('old')} /> Old regime</label>
          </div>
          <details className="kit-more">
            <summary>Adjust salary details</summary>
            <div className="grid-2">
              <Field label={`Basic pay: ${basicPct}% of CTC`} hint="Usually 40% to 50%. Check your offer letter.">
                <input type="range" min={20} max={60} value={basicPct} onChange={(e) => setBasicPct(Number(e.target.value))} />
              </Field>
              <Field label="Provident fund (PF)">
                <select className="select" value={pfMode} onChange={(e) => setPfMode(e.target.value as typeof pfMode)}>
                  <option value="capped">12% of basic, capped at ₹1,800 a month</option>
                  <option value="full">12% of full basic</option>
                  <option value="none">No PF</option>
                </select>
              </Field>
              <Field label="Professional tax (₹ a year)" hint="₹2,400 in most states, ₹0 in some.">
                <input className="input" type="number" min={0} value={pt} onChange={(e) => setPt(Math.max(0, Number(e.target.value) || 0))} />
              </Field>
              <Field label="Bonus or variable pay inside CTC (₹ a year)" hint="Paid once a year, not every month.">
                <input className="input" type="number" min={0} step={10000} value={bonus} onChange={(e) => setBonus(Math.max(0, Number(e.target.value) || 0))} />
              </Field>
              <label className="kit-check"><input type="checkbox" checked={gratuity} onChange={(e) => setGratuity(e.target.checked)} /> CTC includes gratuity (4.81% of basic)</label>
              {regime === 'old' && (
                <>
                  <Field label="80C and similar savings (₹)" hint="PF, PPF, ELSS, insurance. Up to ₹1.5 lakh.">
                    <input className="input" type="number" min={0} value={oldDeductions} onChange={(e) => setOldDeductions(Math.max(0, Number(e.target.value) || 0))} />
                  </Field>
                  <Field label="HRA and other exemptions (₹)">
                    <input className="input" type="number" min={0} value={hra} onChange={(e) => setHra(Math.max(0, Number(e.target.value) || 0))} />
                  </Field>
                </>
              )}
            </div>
          </details>
        </div>
        <div className="card kit-salary">
          <p className="hint">Estimated take-home every month</p>
          <p className="kit-salary-big">{inr(Math.max(0, r.monthly))}</p>
          {bonus > 0 && <p className="hint">Plus about {inr(r.bonusNet)} bonus once a year, after tax.</p>}
          <table className="kit-table">
            <tbody>
              <tr><th scope="row">CTC</th><td>{inr(ctc)}</td></tr>
              <tr><th scope="row">Employer PF</th><td>− {inr(r.employerPf)}</td></tr>
              {gratuity && <tr><th scope="row">Gratuity</th><td>− {inr(r.grat)}</td></tr>}
              <tr><th scope="row">Gross salary</th><td>{inr(r.gross + bonus)}</td></tr>
              <tr><th scope="row">Your PF</th><td>− {inr(r.employeePf)}</td></tr>
              <tr><th scope="row">Professional tax</th><td>− {inr(pt)}</td></tr>
              <tr><th scope="row">Income tax with 4% cess</th><td>− {inr(r.totalTax)}</td></tr>
              <tr className="kit-total"><th scope="row">Take-home a year</th><td>{inr(r.inHandYear)}</td></tr>
            </tbody>
          </table>
          <p className="hint">An estimate using FY 2026-27 tax rules for salaried people under 60. Your payslip may differ by allowances, deductions and timing.</p>
        </div>
      </div>
    </div>
  )
}

/* ---------- Cover letter builder ---------- */

type Letter = {
  name: string
  contact: string
  company: string
  role: string
  manager: string
  why: string
  wins: string
  skills: string
  tone: 'warm' | 'formal'
}

const EMPTY: Letter = { name: '', contact: '', company: '', role: '', manager: '', why: '', wins: '', skills: '', tone: 'warm' }

function compose(l: Letter): string {
  const greet = l.manager.trim() ? `Dear ${l.manager.trim()},` : 'Dear Hiring Team,'
  const wins = l.wins.split('\n').map((w) => w.replace(/^[-•*]\s*/, '').trim()).filter(Boolean)
  const role = l.role.trim() || '[role]'
  const company = l.company.trim() || '[company]'
  const opening =
    l.tone === 'warm'
      ? `I'm excited to apply for the ${role} role at ${company}.${l.why.trim() ? ` ${l.why.trim().replace(/\.?$/, '.')}` : ''}`
      : `I am writing to apply for the position of ${role} at ${company}.${l.why.trim() ? ` ${l.why.trim().replace(/\.?$/, '.')}` : ''}`
  const middle = wins.length
    ? `In my recent work, I have:\n${wins.map((w) => `• ${w.replace(/\.?$/, '.')}`).join('\n')}`
    : 'In my recent work, I have [add one or two results with numbers].'
  const skills = l.skills.trim() ? `I bring strong skills in ${l.skills.trim().replace(/\.$/, '')}, and I'm ready to use them from day one.` : ''
  const close =
    l.tone === 'warm'
      ? `I'd love the chance to talk about how I can help ${company}. Thank you for your time.`
      : `I would welcome the opportunity to discuss how I can contribute to ${company}. Thank you for your consideration.`
  return [greet, opening, middle, skills, close, `${l.tone === 'warm' ? 'Best regards' : 'Sincerely'},\n${l.name.trim() || '[Your name]'}${l.contact.trim() ? `\n${l.contact.trim()}` : ''}`].filter(Boolean).join('\n\n')
}

export function CoverLetter() {
  const [l, setL] = useLocal<Letter>('bb-tools-cover-letter', EMPTY)
  const [edited, setEdited] = useState<string | null>(null)
  const text = edited ?? compose(l)
  const set = (k: keyof Letter, v: string) => {
    setEdited(null)
    setL({ ...l, [k]: v })
  }
  return (
    <div className="kit-tool">
      <div className="kit-panes">
        <form className="card kit-options" onSubmit={(e) => e.preventDefault()}>
          <div className="grid-2">
            <Field label="Your name"><input className="input" value={l.name} onChange={(e) => set('name', e.target.value)} /></Field>
            <Field label="Email or phone"><input className="input" value={l.contact} onChange={(e) => set('contact', e.target.value)} /></Field>
            <Field label="Company"><input className="input" value={l.company} onChange={(e) => set('company', e.target.value)} /></Field>
            <Field label="Job title"><input className="input" value={l.role} onChange={(e) => set('role', e.target.value)} /></Field>
            <Field label="Hiring manager (optional)"><input className="input" value={l.manager} onChange={(e) => set('manager', e.target.value)} /></Field>
            <Field label="Tone">
              <select className="select" value={l.tone} onChange={(e) => set('tone', e.target.value)}>
                <option value="warm">Warm and direct</option>
                <option value="formal">Formal</option>
              </select>
            </Field>
          </div>
          <Field label="Why this company?" hint="One sentence about their product, mission or team.">
            <textarea className="textarea" rows={2} value={l.why} onChange={(e) => set('why', e.target.value)} />
          </Field>
          <Field label="Your best results" hint="One per line. Add numbers, like users, time saved or sales.">
            <textarea className="textarea" rows={3} value={l.wins} onChange={(e) => set('wins', e.target.value)} />
          </Field>
          <Field label="Key skills for this job"><input className="input" value={l.skills} onChange={(e) => set('skills', e.target.value)} placeholder="React, SQL and clear communication" /></Field>
        </form>
        <div className="field">
          <span className="kit-pane-head">
            Your letter {edited !== null && <span className="hint">(edited by you)</span>}
            <span className="kit-pane-actions">
              <button type="button" className="btn btn--quiet btn--small" onClick={() => navigator.clipboard.writeText(text)}>Copy</button>
              <button type="button" className="btn btn--quiet btn--small" onClick={async () => downloadBlob(await buildDocx([text.split('\n')]), `cover-letter-${(l.company || 'job').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.docx`)}>Download Word</button>
            </span>
          </span>
          <textarea className="textarea kit-letter" value={text} onChange={(e) => setEdited(e.target.value)} aria-label="Cover letter text" />
          <p className="hint">Edit anything here. Read it once out loud before you send it.</p>
        </div>
      </div>
    </div>
  )
}

/* ---------- Photo and signature resizer for job and exam forms ---------- */

const PRESETS = {
  passport: { label: 'Passport-size photo (35 × 45 mm, 413 × 531 px)', w: 413, h: 531, maxKb: 200, bg: '#ffffff' },
  small: { label: 'Small form photo (200 × 230 px, under 50 KB)', w: 200, h: 230, maxKb: 50, bg: '#ffffff' },
  signature: { label: 'Signature (140 × 60 px, under 20 KB)', w: 140, h: 60, maxKb: 20, bg: '#ffffff' },
  custom: { label: 'Custom size', w: 300, h: 300, maxKb: 100, bg: '#ffffff' },
} as const
type Preset = keyof typeof PRESETS

async function fitUnder(canvas: HTMLCanvasElement, maxBytes: number): Promise<Blob> {
  let lo = 0.3
  let hi = 0.95
  let best = await canvasToBlob(canvas, 'image/jpeg', lo)
  if (best.size > maxBytes) return best
  for (let i = 0; i < 7; i++) {
    const q = (lo + hi) / 2
    const b = await canvasToBlob(canvas, 'image/jpeg', q)
    if (b.size <= maxBytes) {
      best = b
      lo = q
    } else hi = q
  }
  return best
}

export function PhotoResizer() {
  const [preset, setPreset] = useState<Preset>('passport')
  const [w, setW] = useState<number>(PRESETS.custom.w)
  const [h, setH] = useState<number>(PRESETS.custom.h)
  const [maxKb, setMaxKb] = useState<number>(PRESETS.custom.maxKb)
  const [minKb, setMinKb] = useState(0)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [out, setOut] = useState<Output[]>([])
  const p = preset === 'custom' ? { ...PRESETS.custom, w, h, maxKb } : PRESETS[preset]

  const run = async ([f]: File[]) => {
    setError('')
    setOut([])
    try {
      setBusy('Resizing…')
      const img = await loadImage(f)
      const target = p.w / p.h
      const src = img.naturalWidth / img.naturalHeight
      let sw = img.naturalWidth
      let sh = img.naturalHeight
      if (src > target) sw = sh * target
      else sh = sw / target
      const canvas = document.createElement('canvas')
      canvas.width = p.w
      canvas.height = p.h
      const ctx = canvas.getContext('2d')!
      ctx.fillStyle = p.bg
      ctx.fillRect(0, 0, p.w, p.h)
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, p.w, p.h)
      const blob = await fitUnder(canvas, p.maxKb * 1024)
      let note = `${p.w} × ${p.h} px`
      if (blob.size > p.maxKb * 1024) setError(`Could not get under ${p.maxKb} KB at this size. Try a smaller size or a simpler photo.`)
      if (minKb && blob.size < minKb * 1024) note += `, below your ${minKb} KB minimum, so try a larger size`
      setOut([{ name: `${baseName(f.name)}-${p.w}x${p.h}.jpg`, blob, preview: URL.createObjectURL(blob), note }])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="kit-tool">
      <p className="note">Every form has its own rules. Check the size and KB limits in your notification, then pick or type them here.</p>
      <div className="card kit-options">
        <Field label="Size">
          <select className="select" value={preset} onChange={(e) => setPreset(e.target.value as Preset)}>
            {(Object.keys(PRESETS) as Preset[]).map((k) => <option key={k} value={k}>{PRESETS[k].label}</option>)}
          </select>
        </Field>
        {preset === 'custom' && (
          <div className="grid-2">
            <Field label="Width (px)"><input className="input" type="number" min={20} max={4000} value={w} onChange={(e) => setW(Math.max(20, Number(e.target.value) || 20))} /></Field>
            <Field label="Height (px)"><input className="input" type="number" min={20} max={4000} value={h} onChange={(e) => setH(Math.max(20, Number(e.target.value) || 20))} /></Field>
            <Field label="Maximum size (KB)"><input className="input" type="number" min={5} max={5000} value={maxKb} onChange={(e) => setMaxKb(Math.max(5, Number(e.target.value) || 5))} /></Field>
            <Field label="Minimum size (KB, optional)"><input className="input" type="number" min={0} max={5000} value={minKb} onChange={(e) => setMinKb(Math.max(0, Number(e.target.value) || 0))} /></Field>
          </div>
        )}
        <p className="hint">The photo is cropped from the centre to fit, saved as JPG and kept under {p.maxKb} KB ({formatBytes(p.maxKb * 1024)}).</p>
      </div>
      <FileDrop accept="image/png,image/jpeg,image/webp,.jpg,.jpeg,.png,.webp" label="Add your photo or signature" onFiles={run} />
      {busy && <Busy text={busy} />}
      <ErrorText text={error} />
      <Outputs items={out} zipName="form-photos.zip" />
    </div>
  )
}
