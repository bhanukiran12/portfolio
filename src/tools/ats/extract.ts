// Reads text out of a resume file entirely in the browser. Nothing is uploaded.

export type Extracted = {
  text: string
  kind: 'pdf' | 'docx' | 'txt'
  notes: { level: 'fail' | 'warn'; text: string }[]
}

const MAX_BYTES = 10 * 1024 * 1024

export async function extractFile(file: File): Promise<Extracted> {
  if (file.size > MAX_BYTES) throw new Error('This file is larger than 10 MB. Please pick a smaller file.')
  const name = file.name.toLowerCase()
  if (name.endsWith('.pdf') || file.type === 'application/pdf') return extractPdf(file)
  if (name.endsWith('.docx')) return extractDocx(file)
  if (name.endsWith('.doc')) throw new Error('Old .doc files cannot be read here. Save it as .docx or PDF and try again.')
  if (name.endsWith('.txt') || name.endsWith('.md') || file.type.startsWith('text/')) {
    return { text: await file.text(), kind: 'txt', notes: [] }
  }
  throw new Error('Please pick a PDF, Word (.docx) or text file.')
}

/* ---------- PDF ---------- */

type PdfItem = { str: string; transform: number[]; width: number; hasEOL?: boolean }

async function extractPdf(file: File): Promise<Extracted> {
  const pdfjs = await import('pdfjs-dist')
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
  const data = new Uint8Array(await file.arrayBuffer())
  const doc = await pdfjs.getDocument({ data }).promise
  const notes: Extracted['notes'] = []
  const pages: string[] = []
  let splitRows = 0
  let totalRows = 0
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p)
    const width = page.getViewport({ scale: 1 }).width
    const content = await page.getTextContent()
    const items = content.items.filter((i) => 'str' in i) as unknown as PdfItem[]

    // Group by line (same y) to rebuild reading order and spot two-column layouts.
    const rows = new Map<number, PdfItem[]>()
    for (const it of items) {
      if (!it.str.trim()) continue
      const y = Math.round(it.transform[5] / 3) * 3
      const row = rows.get(y) ?? []
      row.push(it)
      rows.set(y, row)
    }
    const ys = [...rows.keys()].sort((a, b) => b - a)
    const lines: string[] = []
    for (const y of ys) {
      const row = rows.get(y)!.sort((a, b) => a.transform[4] - b.transform[4])
      totalRows++
      let line = ''
      for (let i = 0; i < row.length; i++) {
        const it = row[i]
        if (i > 0) {
          const prev = row[i - 1]
          const gap = it.transform[4] - (prev.transform[4] + prev.width)
          if (gap > width * 0.12) splitRows++
          line += gap > 2 ? ' ' : ''
        }
        line += it.str
      }
      lines.push(line.replace(/\s+/g, ' ').trim())
    }
    pages.push(lines.join('\n'))
  }
  const text = pages.join('\n\n')
  const words = text.split(/\s+/).filter(Boolean).length
  if (words < 40) {
    notes.push({
      level: 'fail',
      text: 'Almost no text could be read from this PDF. It may be a scanned image, which most ATS software cannot read. Export it again as a text PDF from Word or Google Docs.',
    })
  }
  if (totalRows > 10 && splitRows / totalRows > 0.25) {
    notes.push({
      level: 'warn',
      text: 'This PDF looks like it uses two columns or a sidebar. Some ATS software reads across columns and mixes up the text. A single column is safer.',
    })
  }
  if (doc.numPages > 2) {
    notes.push({ level: 'warn', text: `This resume is ${doc.numPages} pages long. Most recruiters prefer one or two pages.` })
  }
  await doc.destroy()
  return { text, kind: 'pdf', notes }
}

/* ---------- DOCX (a zip of XML files) ---------- */

type ZipEntry = { name: string; method: number; compSize: number; offset: number }

function readZipDirectory(buf: ArrayBuffer): ZipEntry[] {
  const view = new DataView(buf)
  let eocd = -1
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i
      break
    }
  }
  if (eocd < 0) throw new Error('This Word file could not be opened. Try saving it again or use a PDF.')
  const count = view.getUint16(eocd + 10, true)
  let ptr = view.getUint32(eocd + 16, true)
  const entries: ZipEntry[] = []
  const decoder = new TextDecoder()
  for (let n = 0; n < count && ptr + 46 <= buf.byteLength; n++) {
    if (view.getUint32(ptr, true) !== 0x02014b50) break
    const method = view.getUint16(ptr + 10, true)
    const compSize = view.getUint32(ptr + 20, true)
    const nameLen = view.getUint16(ptr + 28, true)
    const extraLen = view.getUint16(ptr + 30, true)
    const commentLen = view.getUint16(ptr + 32, true)
    const offset = view.getUint32(ptr + 42, true)
    const name = decoder.decode(new Uint8Array(buf, ptr + 46, nameLen))
    entries.push({ name, method, compSize, offset })
    ptr += 46 + nameLen + extraLen + commentLen
  }
  return entries
}

async function readZipFile(buf: ArrayBuffer, e: ZipEntry): Promise<string> {
  const view = new DataView(buf)
  const nameLen = view.getUint16(e.offset + 26, true)
  const extraLen = view.getUint16(e.offset + 28, true)
  const start = e.offset + 30 + nameLen + extraLen
  const raw = new Uint8Array(buf, start, e.compSize)
  if (e.method === 0) return new TextDecoder().decode(raw)
  if (e.method !== 8 || typeof DecompressionStream === 'undefined') {
    throw new Error('Your browser cannot open this Word file. Try a PDF, or paste the text instead.')
  }
  const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  return await new Response(stream).text()
}

function xmlToText(xml: string): string {
  return xml
    .replace(/<w:tab\/>/g, '\t')
    .replace(/<w:br[^>]*\/>/g, '\n')
    .replace(/<\/w:p>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
}

async function extractDocx(file: File): Promise<Extracted> {
  const buf = await file.arrayBuffer()
  const entries = readZipDirectory(buf)
  const main = entries.find((e) => e.name === 'word/document.xml')
  if (!main) throw new Error('This does not look like a Word document. Try a PDF or paste the text instead.')
  const xml = await readZipFile(buf, main)
  const notes: Extracted['notes'] = []
  const text = xmlToText(xml)
  if (/<w:tbl>/.test(xml)) {
    notes.push({ level: 'warn', text: 'Your Word file uses a table. Some ATS software skips or scrambles text inside tables.' })
  }
  if (/<w:txbxContent>/.test(xml)) {
    notes.push({ level: 'warn', text: 'Your Word file has text boxes. Many ATS tools ignore text inside text boxes.' })
  }
  if (/<w:drawing>|<w:pict>/.test(xml)) {
    notes.push({ level: 'warn', text: 'Your Word file has pictures or icons. An ATS cannot read them, so keep important details as plain text.' })
  }
  if (/<w:cols [^>]*w:num="[2-9]"/.test(xml)) {
    notes.push({ level: 'warn', text: 'Your Word file uses columns. A single column is easier for ATS software to read.' })
  }
  for (const h of entries.filter((e) => /^word\/(header|footer)\d*\.xml$/.test(e.name))) {
    const t = xmlToText(await readZipFile(buf, h))
    if (/@|\+?\d[\d\s-]{8,}/.test(t)) {
      notes.push({
        level: 'warn',
        text: 'Your email or phone number seems to be in the page header or footer. Some ATS tools skip these, so put contact details in the main body.',
      })
      break
    }
  }
  return { text, kind: 'docx', notes }
}
