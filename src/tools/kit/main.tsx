import { StrictMode, Suspense, lazy } from 'react'
import type { ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { Layout } from '../shared/Layout'
import catalog from './catalog.json'
import './kit.css'

type Tool = (typeof catalog.tools)[number] & { to?: string; from?: string }

const pick = <T,>(load: () => Promise<T>, get: (m: T) => ComponentType) => lazy(async () => ({ default: get(await load()) }))
const image = () => import('./image')
const pdf = () => import('./pdf')
const code = () => import('./code')
const writing = () => import('./writing')
const design = () => import('./design')
const career = () => import('./career')
const prod = () => import('./productivity')
const media = () => import('./media')

function component(t: Tool): ComponentType {
  switch (t.kind) {
    case 'image-convert': return pick(image, (m) => () => <m.ImageConvert from={t.from ?? ''} to={t.to ?? 'image/png'} />)
    case 'svg-to-png': return pick(image, (m) => m.SvgToPng)
    case 'compress': return pick(image, (m) => m.Compress)
    case 'resize': return pick(image, (m) => m.Resize)
    case 'pdf-to-word': return pick(pdf, (m) => m.PdfToWord)
    case 'pdf-to-image': return pick(pdf, (m) => () => <m.PdfToImage to={t.to ?? 'image/jpeg'} />)
    case 'images-to-pdf': return pick(pdf, (m) => m.ImagesToPdf)
    case 'merge-pdf': return pick(pdf, (m) => m.MergePdf)
    case 'split-pdf': return pick(pdf, (m) => m.SplitPdf)
    case 'reorder-pdf': return pick(pdf, (m) => m.ReorderPdf)
    case 'compress-pdf': return pick(pdf, (m) => m.CompressPdf)
    case 'sign-pdf': return pick(pdf, (m) => m.SignPdf)
    case 'json': return pick(code, (m) => m.JsonTool)
    case 'yaml': return pick(code, (m) => m.YamlTool)
    case 'regex': return pick(code, (m) => m.RegexTool)
    case 'jwt': return pick(code, (m) => m.JwtTool)
    case 'base64-text': return pick(code, (m) => () => <m.EncodeTool kind="base64" />)
    case 'url': return pick(code, (m) => () => <m.EncodeTool kind="url" />)
    case 'image-base64': return pick(code, (m) => m.ImageBase64)
    case 'word-counter': return pick(writing, (m) => m.WordCounter)
    case 'readability': return pick(writing, (m) => m.Readability)
    case 'markdown': return pick(writing, (m) => m.MarkdownTool)
    case 'palette': return pick(design, (m) => m.Palette)
    case 'contrast': return pick(design, (m) => m.ContrastChecker)
    case 'favicon': return pick(design, (m) => m.FaviconMaker)
    case 'qr': return pick(design, (m) => m.QrMaker)
    case 'salary': return pick(career, (m) => m.SalaryCalculator)
    case 'cover-letter': return pick(career, (m) => m.CoverLetter)
    case 'photo-resizer': return pick(career, (m) => m.PhotoResizer)
    case 'pomodoro': return pick(prod, (m) => m.Pomodoro)
    case 'kanban': return pick(prod, (m) => m.Kanban)
    case 'habits': return pick(prod, (m) => m.Habits)
    case 'notes': return pick(prod, (m) => m.Notes)
    case 'timezones': return pick(prod, (m) => m.TimeZones)
    case 'countdowns': return pick(prod, (m) => m.Countdowns)
    case 'weekly': return pick(prod, (m) => m.WeeklyPlanner)
    case 'study': return pick(prod, (m) => m.StudyPlanner)
    case 'bg-remove': return pick(media, (m) => m.BackgroundRemover)
    case 'ocr-image': return pick(media, (m) => () => <m.Ocr pdfMode={false} />)
    case 'ocr-pdf': return pick(media, (m) => () => <m.Ocr pdfMode />)
    case 'video-gif': return pick(media, (m) => m.VideoToGif)
    case 'video-trim': return pick(media, (m) => m.VideoTrim)
    default: return () => <p>This tool is not available.</p>
  }
}

const SAVES: Record<string, string[]> = {
  pdf: ['Free, no sign-up', 'No upload, files stay on your device', 'Done in seconds'],
  image: ['Free, no sign-up', 'No upload, files stay on your device', 'Works on many files at once'],
  career: ['Free, no sign-up', 'Private, nothing sent anywhere', 'Made for Indian job seekers'],
  productivity: ['Free, no sign-up', 'Saved in your browser', 'Works offline'],
  writing: ['Free, no sign-up', 'Private, nothing sent anywhere', 'Instant results'],
  design: ['Free, no sign-up', 'Download ready-to-use files', 'Private, nothing sent anywhere'],
  code: ['Free, no sign-up', 'Runs in your browser', 'Nothing leaves your device'],
  video: ['Free, no sign-up', 'No upload, video stays on your device', 'No watermark'],
}

function Page({ tool, Tool }: { tool: Tool; Tool: ComponentType }) {
  const group = catalog.groups.find((g) => g.id === tool.group)
  const related = catalog.tools.filter((t) => t.group === tool.group && t.slug !== tool.slug).slice(0, 6)
  return (
    <Layout page="tool">
      <div className="wrap">
        <section className="t-intro kit-intro">
          <p className="t-kicker">{group?.label}</p>
          <h1>{tool.name}</h1>
          <p>{tool.desc}</p>
          <ul className="kit-saves">
            {(SAVES[tool.group] ?? []).map((s) => <li key={s}>{s}</li>)}
          </ul>
        </section>
        <Suspense fallback={<p className="kit-busy">Loading the tool…</p>}>
          <Tool />
        </Suspense>
        {related.length > 0 && (
          <section className="t-section">
            <h2 className="t-h2">More {group?.label.toLowerCase()}</h2>
            <ul className="kit-related">
              {related.map((t) => (
                <li key={t.slug}><a href={`../${t.slug}/`}>{t.name}</a></li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Layout>
  )
}

const root = document.getElementById('root')!
const tool = catalog.tools.find((t) => t.slug === root.dataset.tool) as Tool | undefined
const ToolComponent = tool ? component(tool) : null
createRoot(root).render(
  <StrictMode>
    {tool && ToolComponent ? <Page tool={tool} Tool={ToolComponent} /> : <Layout page="tool"><div className="wrap"><p>Tool not found.</p></div></Layout>}
  </StrictMode>,
)
