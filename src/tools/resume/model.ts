export type Entry = {
  id: string
  title: string
  org: string
  location: string
  start: string
  end: string
  details: string
}

export type Extra = { id: string; heading: string; body: string }

export type TemplateId = 'classic' | 'modern' | 'compact'
export type Paper = 'a4' | 'letter'

export type Resume = {
  name: string
  headline: string
  email: string
  phone: string
  location: string
  links: string
  summary: string
  experience: Entry[]
  projects: Entry[]
  education: Entry[]
  skills: string
  extras: Extra[]
}

export type Settings = {
  template: TemplateId
  paper: Paper
  educationFirst: boolean
}

export type Saved = { resume: Resume; settings: Settings }

export const STORAGE_KEY = 'bb-tools-resume-v1'

export function newId(): string {
  return Math.random().toString(36).slice(2, 10)
}

export function emptyEntry(): Entry {
  return { id: newId(), title: '', org: '', location: '', start: '', end: '', details: '' }
}

export const emptyResume: Resume = {
  name: '',
  headline: '',
  email: '',
  phone: '',
  location: '',
  links: '',
  summary: '',
  experience: [],
  projects: [],
  education: [],
  skills: '',
  extras: [],
}

export const defaultSettings: Settings = { template: 'classic', paper: 'a4', educationFirst: false }

export const sampleResume: Resume = {
  name: 'Ananya Rao',
  headline: 'Frontend Developer',
  email: 'ananya.rao@example.com',
  phone: '+91 98765 43210',
  location: 'Hyderabad, India',
  links: 'linkedin.com/in/ananya-rao\ngithub.com/ananya-rao',
  summary:
    'Frontend developer with 2 years of experience building fast, accessible web apps in React and TypeScript. Cut page load time by 40% on a customer dashboard used by 20,000 people a month.',
  experience: [
    {
      id: newId(),
      title: 'Frontend Developer',
      org: 'Brightpath Labs',
      location: 'Hyderabad',
      start: 'Jun 2024',
      end: 'Present',
      details:
        'Built a React and TypeScript dashboard used by 20,000 monthly users\nReduced bundle size by 35% with code splitting and lazy loading\nWorked with designers to reach WCAG AA contrast across 40 screens',
    },
    {
      id: newId(),
      title: 'Web Development Intern',
      org: 'Northstar Retail',
      location: 'Remote',
      start: 'Jan 2024',
      end: 'May 2024',
      details: 'Shipped 12 product page improvements in React\nWrote unit tests with Jest, raising coverage from 45% to 70%',
    },
  ],
  projects: [
    {
      id: newId(),
      title: 'Expense Tracker',
      org: 'React, Node.js, MongoDB',
      location: '',
      start: '2023',
      end: '',
      details: 'Full-stack app with login, charts and CSV export\nDeployed on Vercel with a REST API on Render',
    },
  ],
  education: [
    {
      id: newId(),
      title: 'B.Tech, Computer Science',
      org: 'JNTU Hyderabad',
      location: 'Hyderabad',
      start: '2020',
      end: '2024',
      details: 'CGPA 8.4 / 10',
    },
  ],
  skills: 'Languages: JavaScript, TypeScript, HTML, CSS, SQL\nFrameworks: React, Next.js, Node.js, Express\nTools: Git, Jest, Figma, Vercel',
  extras: [{ id: newId(), heading: 'Certifications', body: 'Meta Front-End Developer Certificate, 2023' }],
}

export function load(): Saved | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return normalize(JSON.parse(raw))
  } catch {
    return null
  }
}

export function save(data: Saved): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Storage full or blocked (private mode). The editor still works, it just won't remember.
  }
}

function str(v: unknown): string {
  return typeof v === 'string' ? v.slice(0, 5000) : ''
}

function entries(v: unknown): Entry[] {
  if (!Array.isArray(v)) return []
  return v.slice(0, 30).map((e) => {
    const o = (e ?? {}) as Record<string, unknown>
    return {
      id: newId(),
      title: str(o.title),
      org: str(o.org),
      location: str(o.location),
      start: str(o.start),
      end: str(o.end),
      details: str(o.details),
    }
  })
}

// Accepts a saved draft or an imported file and keeps only the fields we know, as plain strings.
export function normalize(input: unknown): Saved | null {
  if (!input || typeof input !== 'object') return null
  const o = input as Record<string, unknown>
  const r = (o.resume ?? o) as Record<string, unknown>
  const s = (o.settings ?? {}) as Record<string, unknown>
  const resume: Resume = {
    name: str(r.name),
    headline: str(r.headline),
    email: str(r.email),
    phone: str(r.phone),
    location: str(r.location),
    links: str(r.links),
    summary: str(r.summary),
    experience: entries(r.experience),
    projects: entries(r.projects),
    education: entries(r.education),
    skills: str(r.skills),
    extras: Array.isArray(r.extras)
      ? r.extras.slice(0, 10).map((x) => {
          const e = (x ?? {}) as Record<string, unknown>
          return { id: newId(), heading: str(e.heading), body: str(e.body) }
        })
      : [],
  }
  const template: TemplateId = s.template === 'modern' || s.template === 'compact' ? s.template : 'classic'
  const settings: Settings = {
    template,
    paper: s.paper === 'letter' ? 'letter' : 'a4',
    educationFirst: s.educationFirst === true,
  }
  return { resume, settings }
}

export function lines(text: string): string[] {
  return text
    .split('\n')
    .map((l) => l.replace(/^\s*[-•*●▪◦]\s*/, '').trim())
    .filter(Boolean)
}

export function cleanLink(link: string): string {
  return link.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, '')
}
