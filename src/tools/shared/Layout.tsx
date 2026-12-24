import type { ReactNode } from 'react'
import './tools.css'
import { ToolsLauncher } from './ToolsLauncher'

type Page = 'home' | 'resume' | 'ats' | 'templates'

// Links are relative so the same build works at tools.bhanubeyond.com/ and at /tools/ on previews.
function hrefFor(target: Page, current: Page): string {
  const fromRoot = current === 'home'
  if (target === 'home') return fromRoot ? './' : '../'
  const slug = target === 'resume' ? 'resume-builder/' : target === 'ats' ? 'ats-checker/' : 'ui-templates/'
  return fromRoot ? slug : `../${slug}`
}

export function FAQ({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="faq">
      {items.map((item) => (
        <details key={item.q}>
          <summary>{item.q}</summary>
          <p>{item.a}</p>
        </details>
      ))}
    </div>
  )
}

export function Layout({ page, children }: { page: Page; children: ReactNode }) {
  const nav: { id: Page; label: string }[] = [
    { id: 'home', label: 'All tools' },
    { id: 'resume', label: 'Resume builder' },
    { id: 'ats', label: 'ATS checker' },
    { id: 'templates', label: 'UI templates' },
  ]
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="t-header no-print">
        <div className="wrap t-header-inner">
          <a className="t-brand" href={hrefFor('home', page)}>
            Bhanu Beyond <span>Tools</span>
          </a>
          <nav className="t-nav" aria-label="Tools">
            {nav.map((item) => (
              <a key={item.id} href={hrefFor(item.id, page)} aria-current={item.id === page ? 'page' : undefined}>
                {item.label}
              </a>
            ))}
          </nav>
          <ToolsLauncher current={page === 'home' ? undefined : page} />
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="t-footer no-print">
        <div className="wrap t-footer-inner">
          <p>Free tools that run in your browser. Nothing you type is sent to a server.</p>
          <p>
            Made by <a href="https://www.bhanubeyond.com/">Bhanu Beyond</a>
          </p>
        </div>
      </footer>
    </>
  )
}
