import { useEffect, useState } from 'react'

const INSTAGRAM_URL = 'https://www.instagram.com/bhanu.beyond/'
const EMAIL = 'bhanukiran750@gmail.com'
const LINKEDIN_URL = 'https://www.linkedin.com/in/bhanu-kiran-vemula/'
const GITHUB_URL = 'https://github.com/bhanukiran12'
const WHATSAPP_URL = `https://wa.me/917075824369?text=${encodeURIComponent("Hi Bhanu, I'd like to talk about a project.")}`

type Route = 'home' | 'work' | 'start' | 'resume'

function getRoute(): Route {
  const path = window.location.pathname.replace(/\/+$/, '').replace(/^\/professional\.html$/, '')
  if (path === '/work' || path === '/work-with-me') return 'work'
  if (path === '/start') return 'start'
  if (path === '/resume') return 'resume'
  return 'home'
}

const pageMeta: Record<Route, { title: string, description: string, path: string }> = {
  home: {
    title: 'Bhanu Beyond — Bhanu Kiran on Tech, AI and Philosophy',
    description: 'Bhanu Kiran builds with AI and thinks out loud about how to build a good life in a world run by code. Tech, philosophy and building in public.',
    path: '/',
  },
  work: {
    title: 'Work with me — Bhanu Beyond',
    description: 'Websites, full-stack MVPs and AI automation by Bhanu Kiran, with clear starting prices and scope agreed before work begins.',
    path: '/work',
  },
  start: {
    title: 'Start here — Bhanu Beyond',
    description: 'Links from @bhanu.beyond: latest posts, what Bhanu Kiran is building, and how to work together.',
    path: '/start',
  },
  resume: {
    title: 'Resume — Vemula Bhanu Kiran | Bhanu Beyond',
    description: 'Vemula Bhanu Kiran: experience, skills and education in full-stack development, backend systems and AI engineering.',
    path: '/resume',
  },
}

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

const pillars = [
  {
    number: '01',
    title: 'Build in public',
    description: 'What I’m building, what broke and what I learned, shared while it happens.',
    example: '“I rebuilt my site in a weekend with AI. Here’s what it got wrong.”',
    theme: 'sage',
  },
  {
    number: '02',
    title: 'AI, explained for humans',
    description: 'One AI idea at a time, and what it means for your work and your life.',
    example: '“AI won’t take your job. Here’s what it will take.”',
    theme: 'blue',
  },
  {
    number: '03',
    title: 'Philosophy for builders',
    description: 'Old ideas from the Stoics, the Gita, Camus and Zen, applied to code, focus and burnout.',
    example: '“Seneca on time, for people who live in browser tabs.”',
    theme: 'sand',
  },
  {
    number: '04',
    title: 'Beyond the code',
    description: 'The honest story from student to engineer, and the questions nobody asks in college.',
    example: '“What nobody told me in college about a tech career.”',
    theme: 'orange',
  },
] as const

const projects = [
  {
    name: 'Schedora',
    category: 'Scheduling, forms & workflow platform',
    description: 'Defined the product architecture and directed AI-assisted implementation, code review, and validation for a platform combining scheduling, intake forms, and automated follow-ups.',
    technologies: ['JavaScript', 'Node.js', 'SQLite', 'PostgreSQL', 'Anthropic SDK', 'GitHub Actions'],
    href: 'https://schedora.in/',
    theme: 'sage',
    visual: 'One platform. Connected workflows.',
    detail: 'Scheduling → Forms → Follow-ups',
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
    category: 'AI application engineering · Retrieval-augmented generation',
    description: 'Developed and deployed a WhatsApp support chatbot for team use, connecting OpenAI APIs with a retrieval-augmented generation workflow.',
    technologies: ['OpenAI API', 'RAG', 'Supabase PostgreSQL', 'pgvector', 'Gallabox'],
    theme: 'blue',
    visual: 'Context-aware support.',
    detail: 'Knowledge base → Retrieval → WhatsApp',
    highlights: [
      'Retrieved relevant knowledge-base content using Supabase PostgreSQL and pgvector.',
      'Used retrieved context to ground OpenAI responses in the support knowledge base.',
      'Integrated the retrieval and response workflow with WhatsApp through Gallabox.',
    ],
  },
  {
    name: 'Lead Management & CRM Automation',
    category: 'Full-stack development · API integrations',
    description: 'Designed and developed a full-stack lead capture and management pipeline, moving verified lead information into downstream business workflows.',
    technologies: ['React.js', 'Node.js', 'REST APIs', 'Google Sheets API', 'CRM APIs'],
    theme: 'orange',
    visual: 'Verified leads. Connected systems.',
    detail: 'Capture → OTP verification → CRM',
    highlights: [
      'Built the lead capture interface with React.js and backend processing with Node.js.',
      'Implemented OTP verification and backend validation of lead information.',
      'Integrated Google Sheets and CRM APIs to transfer verified leads into downstream workflows.',
    ],
  },
] as const

const services = [
  { title: 'Business website', price: 'From ₹25,000', scope: 'Up to five pages, responsive layout, contact form or WhatsApp link, and basic SEO. Copy and images supplied by you.' },
  { title: 'Custom website', price: 'From ₹49,000', scope: 'Custom design, up to eight pages, CMS setup, analytics, and a lead form.' },
  { title: 'E-commerce store', price: 'From ₹75,000', scope: 'A standard catalogue, cart, checkout, and payment integration. Inventory, shipping rules and other integrations affect the quote.' },
  { title: 'Full-stack MVP', price: 'From ₹1.5L', scope: 'A first release for one clearly defined product or workflow. A discovery sprint is ₹15,000 and credited if you proceed.' },
  { title: 'AI & workflow automation', price: 'From ₹35,000', scope: 'Single workflow automation from ₹35,000. A limited chatbot or RAG pilot from ₹1 lakh.' },
] as const

const experience = [
  { role: 'Team Lead Manager', company: 'NxtWave', period: 'April 2025 — Present' },
  { role: 'Associate Mentor', company: 'NIAT', period: 'December 2024 — April 2025' },
  { role: 'Frontend Development Intern', company: 'Mentorify', period: 'January — May 2024', description: 'Contributed to frontend development during the internship.' },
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
  { label: 'Ideas', href: '/#ideas' },
  { label: 'Builds', href: '/#builds' },
  { label: 'About', href: '/#about' },
  { label: 'Work with me', href: '/work' },
]

function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <header className="personal-header">
      <a className="personal-wordmark" href="/" aria-label="Bhanu Beyond home">bhanu<span>beyond.</span></a>
      <button className="personal-menu-toggle" aria-controls="personal-nav" aria-expanded={menuOpen} onClick={() => setMenuOpen(open => !open)}>
        {menuOpen ? 'Close menu' : 'Open menu'}
      </button>
      <nav id="personal-nav" aria-label="Main" className={menuOpen ? 'is-open' : ''}>
        {navItems.map(item => (
          <a key={item.label} href={item.href} onClick={() => setMenuOpen(false)}>{item.label}</a>
        ))}
      </nav>
      <a className="personal-header-link" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">Follow on Instagram <span aria-hidden="true">↗</span></a>
    </header>
  )
}

function Footer() {
  return (
    <footer className="personal-footer personal-container">
      <span>© {new Date().getFullYear()} Bhanu Beyond · Bhanu Kiran</span>
      <span className="personal-footer-links">
        <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">Instagram</a>
        <a href="/work">Work with me</a>
        <a href="/resume">Resume</a>
      </span>
      <a href="#main-content">Back to top ↑</a>
    </footer>
  )
}

function ProjectGrid() {
  const [expandedProject, setExpandedProject] = useState<string | null>(null)
  return (
    <div className="personal-project-grid">
      {projects.map((project, index) => (
        <article key={project.name} className={index === 0 ? 'personal-project personal-project--featured' : 'personal-project'}>
          <div className={`personal-project-art personal-project-art--${project.theme}`} aria-hidden="true">
            <span className="personal-project-number">0{index + 1}</span>
            <strong>{project.visual}</strong>
            <span className="personal-project-flow">{project.detail}</span>
            <div className="personal-art-orbit" />
          </div>
          <div className="personal-project-content">
            <div className="personal-project-heading">
              <div><p className="personal-eyebrow">{project.category}</p><h3>{project.name}</h3></div>
              <button
                className="personal-project-toggle"
                aria-expanded={expandedProject === project.name}
                aria-controls={`project-${index}`}
                aria-label={`${expandedProject === project.name ? 'Hide' : 'Show'} details for ${project.name}`}
                onClick={() => setExpandedProject(expandedProject === project.name ? null : project.name)}
              >
                {expandedProject === project.name ? '−' : '+'}
              </button>
            </div>
            <p>{project.description}</p>
            <ul className="personal-tags" aria-label={`${project.name} technologies`}>
              {project.technologies.map(technology => <li key={technology}>{technology}</li>)}
            </ul>
            {'href' in project && (
              <a className="personal-text-link personal-project-live" href={project.href} target="_blank" rel="noopener noreferrer">Explore Schedora <span aria-hidden="true">↗</span></a>
            )}
            <div id={`project-${index}`} hidden={expandedProject !== project.name} className="personal-project-detail">
              <ul>{project.highlights.map(highlight => <li key={highlight}>{highlight}</li>)}</ul>
            </div>
          </div>
        </article>
      ))}
    </div>
  )
}

function HomePage() {
  return (
    <>
      <section className="personal-hero personal-container" aria-labelledby="personal-title">
        <div className="personal-hero-copy">
          <p className="personal-eyebrow"><span className="personal-dot" /> TECH · PHILOSOPHY · BUILDING IN PUBLIC</p>
          <h1 id="personal-title">Build with AI.<br /><span>Think beyond it.</span></h1>
          <p className="personal-introduction">I’m Bhanu Kiran, an engineer in Hyderabad. <strong>I build with AI and think out loud about how to build a good life in a world run by code.</strong></p>
          <p className="personal-hero-note">On Instagram and here, I share what I’m building, AI explained in plain words, and old ideas that still help people who make things.</p>
          <div className="personal-actions">
            <a className="personal-button" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">Follow @bhanu.beyond <span aria-hidden="true">↗</span></a>
            <a className="personal-text-link" href="/#builds">See what I’m building <span aria-hidden="true">↓</span></a>
          </div>
        </div>
        <aside className="personal-intro-card" aria-label="Profile at a glance">
          <div className="personal-card-top"><span>BUILD BEYOND YOUR LIMITS</span><span aria-hidden="true">✳</span></div>
          <img className="personal-portrait" src="/images/vemula-bhanu-kiran.jpg" alt="Bhanu Kiran" width={400} height={400} fetchPriority="high" />
          <div className="personal-card-caption"><strong>Bhanu Kiran</strong><span>Techie · Thinker · Builder</span></div>
          <div className="personal-card-bottom"><span>BHANU BEYOND</span><span>HYDERABAD, INDIA</span></div>
        </aside>
      </section>

      <div className="personal-focus-strip">
        <span>Build in public</span><span aria-hidden="true">✳</span>
        <span>AI for humans</span><span aria-hidden="true">✳</span>
        <span>Philosophy for builders</span><span aria-hidden="true">✳</span>
        <span>Beyond the code</span>
      </div>

      <section id="ideas" className="personal-section personal-container" aria-labelledby="ideas-title">
        <div className="personal-section-heading">
          <div><p className="personal-eyebrow">01 / WHAT I SHARE</p><h2 id="ideas-title">Code and the questions behind it.</h2></div>
          <p>Four threads run through everything I post. New posts every Monday, Wednesday and Friday on Instagram.</p>
        </div>
        <div className="personal-pillar-grid">
          {pillars.map(pillar => (
            <article key={pillar.title} className={`personal-pillar personal-project-art--${pillar.theme}`}>
              <span className="personal-project-number">{pillar.number}</span>
              <h3>{pillar.title}</h3>
              <p>{pillar.description}</p>
              <p className="personal-pillar-example">{pillar.example}</p>
            </article>
          ))}
        </div>
        <a className="personal-text-link personal-section-link" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">Read the latest posts on Instagram <span aria-hidden="true">↗</span></a>
      </section>

      <section id="builds" className="personal-section personal-container personal-section--tight" aria-labelledby="builds-title">
        <div className="personal-section-heading">
          <div><p className="personal-eyebrow">02 / WHAT I’M BUILDING</p><h2 id="builds-title">Ideas, tested in code.</h2></div>
          <p>Scheduling, retrieval-augmented AI, and verified lead pipelines, built around practical workflows.</p>
        </div>
        <ProjectGrid />
      </section>

      <section id="about" className="personal-about" aria-labelledby="about-title">
        <div className="personal-container personal-about-grid">
          <div><p className="personal-eyebrow">03 / ABOUT</p><h2 id="about-title">Engineer by training.<br />Philosopher by habit.</h2></div>
          <div className="personal-about-copy">
            <p>I studied Computer Science at VIT-AP University and now work in EdTech in Hyderabad, where I lead a team and build with AI most days.</p>
            <p>The more I build, the more I wonder what all this building is for. Bhanu Beyond is where I work that out in public: the tech, the doubts and the old ideas that help.</p>
            <p>If you’re learning to code, starting a tech career or just thinking about where AI is taking us, you’re who I write for.</p>
            <div className="personal-about-links">
              <a className="personal-text-link" href="/resume">Full resume <span aria-hidden="true">→</span></a>
              <a className="personal-text-link" href={GITHUB_URL} target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a>
            </div>
          </div>
        </div>
      </section>

      <section id="now" className="personal-section personal-container personal-now" aria-labelledby="now-title">
        <p className="personal-eyebrow">04 / NOW</p>
        <h2 id="now-title">What I’m on this month.</h2>
        <ul>
          <li>Relaunching <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">@bhanu.beyond</a> around ideas instead of offers.</li>
          <li>Rebuilding this site in public, one change at a time.</li>
          <li>Shipping Schedora, one platform for scheduling, forms and follow-ups.</li>
        </ul>
      </section>

      <section id="contact" className="personal-contact personal-container" aria-labelledby="contact-title">
        <p className="personal-eyebrow">05 / SAY HELLO</p>
        <h2 id="contact-title">Let’s think out loud together.</h2>
        <p>A question, an idea for a post or a project in mind? A DM on Instagram is the fastest way to reach me.</p>
        <a className="personal-email" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">@bhanu.beyond <span aria-hidden="true">↗</span></a>
        <div className="personal-contact-links">
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
          <a href="/work">Work with me →</a>
        </div>
      </section>
    </>
  )
}

function WorkPage() {
  return (
    <>
      <section className="personal-page-hero personal-container" aria-labelledby="work-title">
        <p className="personal-eyebrow"><span className="personal-dot" /> WORK WITH ME</p>
        <h1 id="work-title">I build websites, software and <span>AI automation.</span></h1>
        <p className="personal-introduction">Alongside what I share, I take on a few projects for founders, small businesses and creators. You don’t need a perfect brief: tell me the problem and what a good result looks like, and I’ll turn it into a clear scope and price before any work starts.</p>
        <div className="personal-actions">
          <a className="personal-button" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Message me on WhatsApp <span aria-hidden="true">↗</span></a>
          <a className="personal-text-link" href={`mailto:${EMAIL}?subject=${encodeURIComponent('Project enquiry')}`}>Email instead <span aria-hidden="true">→</span></a>
        </div>
      </section>

      <section className="personal-section personal-container personal-section--tight" aria-labelledby="services-title">
        <div className="personal-section-heading">
          <div><p className="personal-eyebrow">STARTING POINTS</p><h2 id="services-title">Clear prices. Scope before commitment.</h2></div>
          <p>Starting prices for defined launch scopes. Deliverables, timeline and final price are agreed before work begins.</p>
        </div>
        <div className="personal-service-grid">
          {services.map(service => (
            <article key={service.title} className="personal-service">
              <h3>{service.title}</h3>
              <p className="personal-service-price">{service.price}</p>
              <p>{service.scope}</p>
            </article>
          ))}
        </div>
        <p className="personal-service-note">Taxes where applicable, third-party subscriptions, hosting, payment fees and AI usage are billed separately.</p>
      </section>

      <section className="personal-section personal-container personal-section--tight" aria-labelledby="process-title">
        <p className="personal-eyebrow">HOW IT WORKS</p>
        <h2 id="process-title">Four steps, no surprises.</h2>
        <ol className="personal-steps">
          <li><strong>Intro.</strong> Share your idea on WhatsApp or by email.</li>
          <li><strong>Scope.</strong> We agree goals, timeline, priorities and budget.</li>
          <li><strong>Proposal.</strong> You get clear deliverables and milestones.</li>
          <li><strong>Build and ship.</strong> You review working progress, then we launch.</li>
        </ol>
      </section>

      <section className="personal-section personal-container personal-section--tight" aria-labelledby="proof-title">
        <p className="personal-eyebrow">RECENT BUILDS</p>
        <h2 id="proof-title">What I’ve built.</h2>
        <ProjectGrid />
      </section>
    </>
  )
}

function StartPage() {
  const links = [
    { label: 'Latest posts on Instagram', href: INSTAGRAM_URL, external: true },
    { label: 'What I share and why', href: '/#ideas', external: false },
    { label: 'Schedora, my current build', href: 'https://schedora.in/', external: true },
    { label: 'Work with me', href: '/work', external: false },
    { label: 'Email me', href: `mailto:${EMAIL}`, external: true },
  ]
  return (
    <section className="personal-start personal-container" aria-labelledby="start-title">
      <img className="personal-start-portrait" src="/images/vemula-bhanu-kiran.jpg" alt="Bhanu Kiran" width={120} height={120} />
      <p className="personal-eyebrow">BHANU BEYOND</p>
      <h1 id="start-title">Build with AI. <span>Think beyond it.</span></h1>
      <p>Tech, philosophy and building in public, by Bhanu Kiran.</p>
      <ul className="personal-start-links">
        {links.map(link => (
          <li key={link.label}>
            <a href={link.href} {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
              {link.label} <span aria-hidden="true">{link.external ? '↗' : '→'}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ResumePage() {
  return (
    <>
      <section className="personal-page-hero personal-container" aria-labelledby="resume-title">
        <p className="personal-eyebrow"><span className="personal-dot" /> RESUME</p>
        <h1 id="resume-title">Vemula Bhanu <span>Kiran</span></h1>
        <p className="personal-introduction">Computer Science graduate building <strong>full-stack applications, backend systems, and practical AI solutions.</strong></p>
      </section>

      <section id="experience" className="personal-section personal-container personal-section--tight" aria-labelledby="experience-title">
        <div className="personal-section-heading">
          <div><p className="personal-eyebrow">PROFESSIONAL EXPERIENCE</p><h2 id="experience-title">My professional journey.</h2></div>
          <p>Experience across team leadership, mentoring, and frontend development.</p>
        </div>
        <div className="personal-timeline">
          {experience.map(item => (
            <article key={item.role}>
              <div><p className="personal-eyebrow">{item.company}</p><h3>{item.role}</h3>{item.description && <p className="personal-experience-description">{item.description}</p>}</div>
              <p>{item.period}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="personal-skills personal-container" aria-labelledby="skills-title">
        <p className="personal-eyebrow">TECHNICAL SKILLS</p>
        <h2 id="skills-title">Foundations, systems, and tools.</h2>
        <div className="personal-skills-grid">
          {skills.map(group => <div key={group.title}><h3>{group.title}</h3><ul>{group.items.map(item => <li key={item}>{item}</li>)}</ul></div>)}
        </div>
      </section>

      <section id="education" className="personal-learning personal-container" aria-labelledby="education-title">
        <p className="personal-eyebrow">EDUCATION & TRAINING</p>
        <h2 id="education-title">A foundation in computer science.</h2>
        <div className="personal-learning-grid">
          <article>
            <p className="personal-eyebrow">VIT-AP UNIVERSITY · 2020–2024</p>
            <h3>B.Tech in Computer Science and Engineering</h3>
            <p>Bachelor of Technology</p>
            <span className="personal-academic-score">CGPA 8.09 / 10</span>
          </article>
          <article>
            <p className="personal-eyebrow">NXTWAVE · JANUARY–DECEMBER 2024</p>
            <h3>MERN Stack Trainee</h3>
            <p>Full-stack development training</p>
          </article>
        </div>
      </section>

      <section className="personal-contact personal-container" aria-labelledby="resume-contact-title">
        <p className="personal-eyebrow">CONTACT</p>
        <h2 id="resume-contact-title">Let’s talk engineering.</h2>
        <a className="personal-email" href={`mailto:${EMAIL}`}>{EMAIL} <span aria-hidden="true">↗</span></a>
        <div className="personal-contact-links">
          <a href="tel:+916309499278">+91 6309499278</a>
          <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
        </div>
        <p className="personal-location">Madhapur, Hyderabad, Telangana</p>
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
    <div className="personal-site">
      <a className="personal-skip" href="#main-content">Skip to content</a>
      {route !== 'start' && <Header />}
      <main id="main-content">
        {route === 'home' && <HomePage />}
        {route === 'work' && <WorkPage />}
        {route === 'start' && <StartPage />}
        {route === 'resume' && <ResumePage />}
      </main>
      {route !== 'start' && <Footer />}
    </div>
  )
}

export default ProfessionalPortfolio
