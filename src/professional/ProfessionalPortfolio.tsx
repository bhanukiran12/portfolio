import { useEffect, useState } from 'react'
import pageMetaData from './pageMeta.json'

const EMAIL = 'bhanukiran750@gmail.com'
const LINKEDIN_URL = 'https://www.linkedin.com/in/bhanu-kiran-vemula/'
const GITHUB_URL = 'https://github.com/bhanukiran12'

type Route = 'home' | 'projects' | 'start' | 'resume'

function getRoute(): Route {
  const path = window.location.pathname.replace(/\/+$/, '').replace(/^\/professional\.html$/, '')
  if (path === '/projects' || path === '/work' || path === '/work-with-me') return 'projects'
  if (path === '/start') return 'start'
  if (path === '/resume') return 'resume'
  return 'home'
}

// Shared with scripts/seo-pages.mjs, which writes each page's title and canonical into its HTML.
const pageMeta: Record<Route, { title: string, description: string, path: string }> = pageMetaData

function applyMeta(route: Route) {
  const meta = pageMeta[route]
  const url = `https://www.bhanubeyond.com${meta.path}`
  document.title = meta.title
  document.querySelector('meta[name="description"]')?.setAttribute('content', meta.description)
  document.querySelector('meta[property="og:title"]')?.setAttribute('content', meta.title)
  document.querySelector('meta[property="og:description"]')?.setAttribute('content', meta.description)
  document.querySelector('meta[property="og:url"]')?.setAttribute('content', url)
  document.querySelector('link[rel="canonical"]')?.setAttribute('href', url)
}

const topics = [
  {
    title: 'Building in public',
    description: 'What I am building, what broke and what I learned, written while it happens.',
  },
  {
    title: 'AI in plain words',
    description: 'One idea at a time, without the hype, and what it means for your work.',
  },
  {
    title: 'Philosophy for builders',
    description: 'The Stoics, the Gita, Camus and Zen, applied to code, focus and burnout.',
  },
  {
    title: 'Careers in tech',
    description: 'The road from student to engineer to team lead, and what college leaves out.',
  },
]

const projects = [
  {
    name: 'Schedora',
    category: 'Scheduling, forms and workflow platform',
    description: 'Defined the product architecture and directed AI-assisted implementation, code review, and validation for a platform combining scheduling, intake forms, and automated follow-ups.',
    technologies: ['JavaScript', 'Node.js', 'SQLite', 'PostgreSQL', 'Anthropic SDK', 'GitHub Actions'],
    href: 'https://schedora.in/',
    highlights: [
      'Configurable forms with conditional questions, answer piping, versioned publishing, server-side validation, response history, and CSV export.',
      'One-to-one, group, collective, and round-robin appointments with timezone-aware availability, booking limits, cancellation, and rescheduling.',
      'Workspace authorization, scrypt password hashing, cookie-based sessions, and CSRF protection.',
      'Backend services structured around SQL migrations, background jobs, and a durable outbox.',
      'Vercel and Render deployments with GitHub Actions checks for integration tests, browser journeys, and PostgreSQL compatibility.',
    ],
  },
  {
    name: 'WhatsApp AI Support Chatbot',
    category: 'AI application engineering, retrieval-augmented generation',
    description: 'Developed and deployed a WhatsApp support chatbot for team use, connecting OpenAI APIs with a retrieval-augmented generation workflow.',
    technologies: ['OpenAI API', 'RAG', 'Supabase PostgreSQL', 'pgvector', 'Gallabox'],
    highlights: [
      'Retrieved relevant knowledge-base content using Supabase PostgreSQL and pgvector.',
      'Used retrieved context to ground OpenAI responses in the support knowledge base.',
      'Integrated the retrieval and response workflow with WhatsApp through Gallabox.',
    ],
  },
  {
    name: 'Lead Management and CRM Automation',
    category: 'Full-stack development, API integrations',
    description: 'Designed and developed a full-stack lead capture and management pipeline, moving verified lead information into downstream business workflows.',
    technologies: ['React.js', 'Node.js', 'REST APIs', 'Google Sheets API', 'CRM APIs'],
    highlights: [
      'Built the lead capture interface with React.js and backend processing with Node.js.',
      'Implemented OTP verification and backend validation of lead information.',
      'Integrated Google Sheets and CRM APIs to transfer verified leads into downstream workflows.',
    ],
  },
] as const

const experience = [
  { role: 'Team Lead Manager', company: 'NxtWave', period: 'April 2025 to present' },
  { role: 'Associate Mentor', company: 'NIAT', period: 'December 2024 to April 2025' },
  { role: 'Frontend Development Intern', company: 'Mentorify', period: 'January to May 2024', description: 'Contributed to frontend development during the internship.' },
]

const skills = [
  { title: 'Programming', items: ['C++', 'Java', 'Python', 'JavaScript', 'SQL'] },
  { title: 'Core computer science', items: ['Data Structures & Algorithms', 'Object-Oriented Programming', 'DBMS', 'Time & Space Complexity'] },
  { title: 'Frontend', items: ['React.js', 'React Router', 'HTML5', 'CSS3', 'Bootstrap'] },
  { title: 'Backend', items: ['Node.js', 'Express.js', 'REST APIs', 'JWT', 'Webhooks', 'WebSockets'] },
  { title: 'Databases', items: ['PostgreSQL', 'MySQL', 'SQLite', 'Supabase', 'pgvector'] },
  { title: 'AI engineering', items: ['OpenAI API', 'Anthropic SDK', 'RAG', 'Embeddings', 'Semantic Search', 'AI-Assisted Development'] },
  { title: 'Tools & deployment', items: ['Git', 'GitHub', 'Docker', 'Postman', 'GitHub Actions', 'Vercel', 'Render'] },
]

const navItems = [
  { label: 'Blog', href: '/blog' },
  { label: 'Projects', href: '/projects' },
  { label: 'About', href: '/about' },
  { label: 'Resume', href: '/resume' },
]

type LatestPost = { slug: string, title: string, description: string, date: string, minutes: number, draft: boolean }

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

function Header({ route }: { route: Route }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const current = route === 'projects' ? '/projects' : route === 'resume' ? '/resume' : ''
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <a className="site-brand" href="/" aria-label="Bhanu Beyond, home">Bhanu Beyond</a>
        <button className="site-menu-button" aria-controls="site-nav" aria-expanded={menuOpen} onClick={() => setMenuOpen(open => !open)}>
          {menuOpen ? 'Close' : 'Menu'}
        </button>
        <nav id="site-nav" aria-label="Main" className={menuOpen ? 'is-open' : ''}>
          {navItems.map(item => (
            <a key={item.label} href={item.href} aria-current={item.href === current ? 'page' : undefined} onClick={() => setMenuOpen(false)}>{item.label}</a>
          ))}
          <a className="site-nav-contact" href="/contact">Contact</a>
        </nav>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-container site-footer-grid">
        <div>
          <a className="site-brand" href="/">Bhanu Beyond</a>
          <p>Writing about software, AI and the ideas that help people who build things. By Bhanu Kiran, Hyderabad.</p>
        </div>
        <div>
          <h2>Read</h2>
          <a href="/blog">Blog</a>
          <a href="/blog/feed.xml">RSS feed</a>
          <a href="/projects">Projects</a>
        </div>
        <div>
          <h2>About</h2>
          <a href="/about">About me</a>
          <a href="/resume">Resume</a>
          <a href="/contact">Contact</a>
        </div>
        <div>
          <h2>Elsewhere</h2>
          <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href={`mailto:${EMAIL}`}>Email</a>
        </div>
      </div>
      <div className="site-container site-footer-base">
        <span>© {new Date().getFullYear()} Bhanu Kiran</span>
        <span className="site-footer-legal">
          <a href="/privacy">Privacy</a>
          <button type="button" className="site-consent-link" data-consent-settings>Cookie settings</button>
        </span>
      </div>
    </footer>
  )
}

function ProjectList() {
  const [expandedProject, setExpandedProject] = useState<string | null>(null)
  return (
    <div className="project-list">
      {projects.map((project, index) => {
        const open = expandedProject === project.name
        return (
          <article key={project.name} className="project-card">
            <p className="site-kicker">{project.category}</p>
            <h3>{project.name}</h3>
            <p>{project.description}</p>
            <ul className="tag-list" aria-label={`${project.name} technologies`}>
              {project.technologies.map(technology => <li key={technology}>{technology}</li>)}
            </ul>
            <div className="project-actions">
              <button
                type="button"
                className="text-button"
                aria-expanded={open}
                aria-controls={`project-${index}`}
                onClick={() => setExpandedProject(open ? null : project.name)}
              >
                {open ? 'Hide details' : 'Show details'}
              </button>
              {'href' in project && <a className="text-link" href={project.href} target="_blank" rel="noopener noreferrer">Visit Schedora</a>}
            </div>
            <ul id={`project-${index}`} hidden={!open} className="project-detail">
              {project.highlights.map(highlight => <li key={highlight}>{highlight}</li>)}
            </ul>
          </article>
        )
      })}
    </div>
  )
}

function LatestPosts() {
  const [posts, setPosts] = useState<LatestPost[] | null>(null)
  useEffect(() => {
    let active = true
    fetch('/blog/latest.json')
      .then(response => (response.ok ? response.json() : []))
      .then((data: LatestPost[]) => { if (active) setPosts(Array.isArray(data) ? data.slice(0, 3) : []) })
      .catch(() => { if (active) setPosts([]) })
    return () => { active = false }
  }, [])

  if (posts === null) return <div className="post-grid post-grid--loading" aria-hidden="true" />
  if (posts.length === 0) {
    return <p className="empty-note">The first posts are on their way. <a className="text-link" href="/blog">Visit the blog</a></p>
  }
  return (
    <div className="post-grid">
      {posts.map(post => (
        <article key={post.slug} className="post-card">
          <p className="post-card-meta"><time dateTime={post.date}>{formatDate(post.date)}</time> · {post.minutes} min read{post.draft ? ' · Draft' : ''}</p>
          <h3><a href={`/blog/${post.slug}`}>{post.title}</a></h3>
          <p>{post.description}</p>
        </article>
      ))}
    </div>
  )
}

function HomePage() {
  return (
    <>
      <section className="hero site-container" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="site-kicker">Bhanu Kiran · Engineer in Hyderabad</p>
          <h1 id="hero-title">Build with AI. Think beyond it.</h1>
          <p className="hero-lead">I build software with AI every day, and I write about what I learn: how the tools work, what they get wrong, and how to stay thoughtful while the ground keeps moving.</p>
          <div className="hero-actions">
            <a className="button" href="/blog">Read the blog</a>
            <a className="button button--quiet" href="/projects">See my projects</a>
          </div>
          <ul className="hero-facts" aria-label="At a glance">
            <li>Team Lead at NxtWave</li>
            <li>B.Tech CSE, VIT-AP</li>
            <li>Building Schedora</li>
          </ul>
        </div>
        <figure className="hero-portrait">
          <img src="/images/vemula-bhanu-kiran.jpg" alt="Bhanu Kiran" width={480} height={480} fetchPriority="high" />
        </figure>
      </section>

      <section className="section section--soft" aria-labelledby="latest-title">
        <div className="site-container">
          <div className="section-head">
            <div>
              <p className="site-kicker">From the blog</p>
              <h2 id="latest-title">Latest writing</h2>
            </div>
            <a className="text-link" href="/blog">All posts</a>
          </div>
          <LatestPosts />
        </div>
      </section>

      <section className="section site-container" aria-labelledby="topics-title">
        <div className="section-head section-head--stacked">
          <p className="site-kicker">What I write about</p>
          <h2 id="topics-title">Four subjects I keep coming back to</h2>
        </div>
        <div className="topic-grid">
          {topics.map(topic => (
            <article key={topic.title} className="topic">
              <h3>{topic.title}</h3>
              <p>{topic.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section section--top-tight site-container" aria-labelledby="work-title">
        <div className="section-head">
          <div>
            <p className="site-kicker">Selected work</p>
            <h2 id="work-title">Things I have built</h2>
          </div>
          <a className="text-link" href="/projects">All projects</a>
        </div>
        <ProjectList />
      </section>

      <section className="section section--soft" aria-labelledby="about-title">
        <div className="site-container about-split">
          <div>
            <p className="site-kicker">About</p>
            <h2 id="about-title">Engineer by training, curious by habit</h2>
          </div>
          <div className="about-copy">
            <p>I studied Computer Science at VIT-AP University and now work in EdTech in Hyderabad, where I lead a team and build with AI most days.</p>
            <p>The more I build, the more I wonder what all this building is for. This site is where I work that out: the technical parts, the doubts, and the old ideas that help.</p>
            <p>If you are learning to code, starting a career in tech or just trying to make sense of where AI is going, I write for you.</p>
            <p className="about-links"><a className="text-link" href="/about">More about me</a><a className="text-link" href="/resume">Resume</a></p>
          </div>
        </div>
      </section>

      <section className="cta-band site-container" aria-labelledby="contact-title">
        <h2 id="contact-title">Have a question or an idea to talk through?</h2>
        <p>I read every message and reply when I can.</p>
        <div className="hero-actions">
          <a className="button" href={`mailto:${EMAIL}`}>Email me</a>
          <a className="button button--quiet" href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">Connect on LinkedIn</a>
        </div>
      </section>
    </>
  )
}

function ProjectsPage() {
  return (
    <>
      <section className="page-hero site-container" aria-labelledby="projects-title">
        <p className="site-kicker">Projects</p>
        <h1 id="projects-title">Things I have built, and what they taught me</h1>
        <p className="hero-lead">Each project started as a question about how people work. Here is what I built, the stack behind it and what I learned on the way.</p>
        <div className="hero-actions">
          <a className="button" href={GITHUB_URL} target="_blank" rel="noopener noreferrer">See the code on GitHub</a>
          <a className="button button--quiet" href="/blog">Read the blog</a>
        </div>
      </section>

      <section className="section section--top-tight site-container" aria-label="Project list">
        <ProjectList />
      </section>

      <section className="section section--soft" aria-labelledby="next-title">
        <div className="site-container">
          <p className="site-kicker">Now</p>
          <h2 id="next-title">What I am working on next</h2>
          <ul className="plain-list">
            <li>Shipping Schedora, one platform for scheduling, forms and follow-ups.</li>
            <li>Writing on this blog most days.</li>
            <li>Rebuilding this site one change at a time.</li>
          </ul>
        </div>
      </section>
    </>
  )
}

function StartPage() {
  const links = [
    { label: 'Read the blog', href: '/blog', external: false },
    { label: 'Projects I have built', href: '/projects', external: false },
    { label: 'Schedora, my current build', href: 'https://schedora.in/', external: true },
    { label: 'About me', href: '/about', external: false },
    { label: 'Email me', href: `mailto:${EMAIL}`, external: true },
  ]
  return (
    <section className="start site-container" aria-labelledby="start-title">
      <img className="start-portrait" src="/images/vemula-bhanu-kiran.jpg" alt="Bhanu Kiran" width={112} height={112} />
      <h1 id="start-title">Bhanu Kiran</h1>
      <p>Software, AI and the ideas behind them.</p>
      <ul className="start-links">
        {links.map(link => (
          <li key={link.label}>
            <a href={link.href} {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{link.label}</a>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ResumePage() {
  return (
    <>
      <section className="page-hero site-container" aria-labelledby="resume-title">
        <p className="site-kicker">Resume</p>
        <h1 id="resume-title">Vemula Bhanu Kiran</h1>
        <p className="hero-lead">Computer Science graduate building full-stack applications, backend systems and practical AI solutions.</p>
        <div className="hero-actions">
          <a className="button" href={`mailto:${EMAIL}`}>Email me</a>
          <a className="button button--quiet" href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">LinkedIn</a>
        </div>
      </section>

      <section className="section section--top-tight site-container" aria-labelledby="experience-title">
        <h2 id="experience-title" className="resume-heading">Experience</h2>
        <div className="timeline">
          {experience.map(item => (
            <article key={item.role}>
              <div>
                <h3>{item.role}</h3>
                <p className="timeline-company">{item.company}</p>
                {item.description && <p className="timeline-note">{item.description}</p>}
              </div>
              <p className="timeline-period">{item.period}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section section--top-tight site-container" aria-labelledby="resume-projects-title">
        <h2 id="resume-projects-title" className="resume-heading">Projects</h2>
        <ProjectList />
      </section>

      <section className="section section--top-tight site-container" aria-labelledby="skills-title">
        <h2 id="skills-title" className="resume-heading">Technical skills</h2>
        <div className="skills-grid">
          {skills.map(group => <div key={group.title}><h3>{group.title}</h3><ul>{group.items.map(item => <li key={item}>{item}</li>)}</ul></div>)}
        </div>
      </section>

      <section className="section section--top-tight site-container" aria-labelledby="education-title">
        <h2 id="education-title" className="resume-heading">Education and training</h2>
        <div className="timeline">
          <article>
            <div>
              <h3>B.Tech in Computer Science and Engineering</h3>
              <p className="timeline-company">VIT-AP University</p>
              <p className="timeline-note">CGPA 8.09 / 10</p>
            </div>
            <p className="timeline-period">2020 to 2024</p>
          </article>
          <article>
            <div>
              <h3>MERN Stack Trainee</h3>
              <p className="timeline-company">NxtWave</p>
              <p className="timeline-note">Full-stack development training</p>
            </div>
            <p className="timeline-period">January to December 2024</p>
          </article>
        </div>
      </section>

      <section className="section section--soft" aria-labelledby="resume-contact-title">
        <div className="site-container resume-contact">
          <h2 id="resume-contact-title">Contact</h2>
          <p><a className="text-link" href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
          <p><a className="text-link" href="tel:+916309499278">+91 6309499278</a></p>
          <p>Madhapur, Hyderabad, Telangana</p>
        </div>
      </section>
    </>
  )
}

function ProfessionalPortfolio() {
  const route = getRoute()

  useEffect(() => {
    applyMeta(route)
  }, [route])

  return (
    <div className="site">
      <a className="skip-link" href="#main-content">Skip to content</a>
      {route !== 'start' && <Header route={route} />}
      <main id="main-content">
        {route === 'home' && <HomePage />}
        {route === 'projects' && <ProjectsPage />}
        {route === 'start' && <StartPage />}
        {route === 'resume' && <ResumePage />}
      </main>
      {route !== 'start' && <Footer />}
    </div>
  )
}

export default ProfessionalPortfolio
