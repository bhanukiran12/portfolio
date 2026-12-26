import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { FAQ, Layout } from '../shared/Layout'
import { TemplatesGallery } from './TemplatesGallery'
import './templates.css'

function Page() {
  return (
    <Layout page="templates">
      <TemplatesGallery />
      <div className="wrap">
        <section className="t-section">
          <h2 className="t-h2">What makes these templates good to start from</h2>
          <ul className="ats-how">
            <li>One HTML file each, with no frameworks, images or outside fonts to load.</li>
            <li>They work on phones, tablets and laptops without extra code.</li>
            <li>Real headings, labels and table headers, so screen readers and search engines understand them.</li>
            <li>Colours are set once at the top of the file, so a brand change takes one line.</li>
          </ul>
        </section>
        <section className="t-section">
          <h2 className="t-h2">Questions</h2>
          <FAQ
            items={[
              {
                q: 'Can I use these templates for client work?',
                a: 'Yes. They are free for personal and commercial projects. A credit link to Bhanu Beyond is welcome but not needed.',
              },
              {
                q: 'How do I change the colours and fonts?',
                a: 'Open the file in any editor. The colours and fonts are listed at the top under :root. Change a value and save.',
              },
              {
                q: 'Do they work with React, Next.js or WordPress?',
                a: 'They are plain HTML and CSS, so you can copy the sections into any framework or theme.',
              },
            ]}
          />
        </section>
      </div>
    </Layout>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)
