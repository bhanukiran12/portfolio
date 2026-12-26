import type { ReactNode } from 'react'
import type { Entry, Resume, Settings } from './model'
import { cleanLink, lines } from './model'

function dates(e: Entry): string {
  if (e.start && e.end) return `${e.start} – ${e.end}`
  return e.start || e.end
}

function EntryBlock({ e }: { e: Entry }) {
  const bullets = lines(e.details)
  const sub = [e.org, e.location].filter(Boolean).join(', ')
  return (
    <div className="rp-entry">
      <div className="rp-entry-head">
        <div>
          {e.title && <h3 className="rp-entry-title">{e.title}</h3>}
          {sub && <p className="rp-entry-sub">{sub}</p>}
        </div>
        {dates(e) && <p className="rp-entry-dates">{dates(e)}</p>}
      </div>
      {bullets.length === 1 && !/[.;]$/.test(bullets[0]) && bullets[0].length < 60 ? (
        <p className="rp-entry-line">{bullets[0]}</p>
      ) : bullets.length > 0 ? (
        <ul className="rp-bullets">
          {bullets.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rp-section">
      <h2 className="rp-heading">{title}</h2>
      {children}
    </section>
  )
}

function hasEntry(e: Entry): boolean {
  return Boolean(e.title || e.org || e.details || e.start || e.end)
}

export function Preview({ resume, settings }: { resume: Resume; settings: Settings }) {
  const contact = [resume.email, resume.phone, resume.location, ...lines(resume.links).map(cleanLink)].filter(Boolean)
  const experience = resume.experience.filter(hasEntry)
  const projects = resume.projects.filter(hasEntry)
  const education = resume.education.filter(hasEntry)
  const skillLines = lines(resume.skills)
  const extras = resume.extras.filter((x) => x.heading || x.body)

  const exp = experience.length > 0 && (
    <Section key="exp" title="Experience">
      {experience.map((e) => (
        <EntryBlock key={e.id} e={e} />
      ))}
    </Section>
  )
  const edu = education.length > 0 && (
    <Section key="edu" title="Education">
      {education.map((e) => (
        <EntryBlock key={e.id} e={e} />
      ))}
    </Section>
  )
  const empty = !resume.name && !resume.summary && experience.length === 0 && education.length === 0

  return (
    <article className={`resume-paper rp-${settings.template} rp-paper-${settings.paper}`} aria-label="Resume preview">
      <header className="rp-header">
        <h1 className="rp-name">{resume.name || 'Your Name'}</h1>
        {resume.headline && <p className="rp-headline">{resume.headline}</p>}
        {contact.length > 0 && (
          <p className="rp-contact">
            {contact.map((c, i) => (
              <span key={i}>
                {i > 0 && <span className="rp-sep"> | </span>}
                {c}
              </span>
            ))}
          </p>
        )}
      </header>

      {empty && <p className="rp-placeholder">Start filling in the form and your resume will appear here.</p>}

      {resume.summary.trim() && (
        <Section title="Summary">
          <p className="rp-summary">{resume.summary.trim()}</p>
        </Section>
      )}

      {settings.educationFirst ? [edu, exp] : [exp]}

      {projects.length > 0 && (
        <Section title="Projects">
          {projects.map((e) => (
            <EntryBlock key={e.id} e={e} />
          ))}
        </Section>
      )}

      {!settings.educationFirst && edu}

      {skillLines.length > 0 && (
        <Section title="Skills">
          <ul className="rp-skills">
            {skillLines.map((s, i) => {
              const m = s.match(/^([^:]{1,40}):\s*(.+)$/)
              return (
                <li key={i}>
                  {m ? (
                    <>
                      <strong>{m[1]}:</strong> {m[2]}
                    </>
                  ) : (
                    s
                  )}
                </li>
              )
            })}
          </ul>
        </Section>
      )}

      {extras.map((x) => (
        <Section key={x.id} title={x.heading || 'Additional'}>
          {lines(x.body).length > 1 ? (
            <ul className="rp-bullets">
              {lines(x.body).map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          ) : (
            <p className="rp-summary">{x.body}</p>
          )}
        </Section>
      ))}
    </article>
  )
}
