import toolList from './tool-list.json'

// The same markup is written into the static blog pages by scripts/build-blog.mjs.
// Styles live in /tools-launcher.css and close-on-click-outside in /tools-launcher.js.
export function ToolsLauncher({ current }: { current?: string }) {
  return (
    <details className="tools-launcher">
      <summary>
        <span className="tools-launcher-dots" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => (
            <i key={i} />
          ))}
        </span>
        Tools
      </summary>
      <div className="tools-launcher-panel">
        <form className="tools-launcher-search" action="/tools/" method="get" role="search">
          <label className="tools-launcher-title" htmlFor="tools-launcher-q">Free tools</label>
          <input id="tools-launcher-q" name="q" type="search" placeholder="Search tools" autoComplete="off" />
        </form>
        <ul className="tools-launcher-grid">
          {toolList.tools.map((t) => (
            <li key={t.id}>
              <a href={t.href} aria-current={t.id === current ? 'page' : undefined}>
                <span className="tools-launcher-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d={t.icon} />
                  </svg>
                </span>
                {t.label}
              </a>
            </li>
          ))}
        </ul>
        <a className="tools-launcher-all" href={toolList.allTools.href}>
          {toolList.allTools.label}
        </a>
      </div>
    </details>
  )
}
