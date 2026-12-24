import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { FAQ, Layout } from '../shared/Layout'

function Home() {
  return (
    <Layout page="home">
      <div className="wrap">
        <section className="t-intro">
          <p className="t-kicker">Free, no sign-up</p>
          <h1>Free tools for your job search and your next website</h1>
          <p>
            Simple tools that work right in your browser. No account, no fees, and your details never leave your
            device.
          </p>
        </section>

        <ul className="tool-list">
          <li>
            <article className="card tool-card">
              <h2 className="t-h2">Resume builder</h2>
              <p>
                Fill in a simple form, pick one of three clean templates and watch your resume take shape. Download it
                as a PDF that applicant tracking systems can read.
              </p>
              <a className="btn" href="resume-builder/">Build my resume</a>
            </article>
          </li>
          <li>
            <article className="card tool-card">
              <h2 className="t-h2">ATS resume checker</h2>
              <p>
                Paste a job description and your resume, or upload a PDF or Word file. See your keyword match score,
                the words you are missing and tips to fix the layout.
              </p>
              <a className="btn" href="ats-checker/">Check my resume</a>
            </article>
          </li>
          <li>
            <article className="card tool-card">
              <h2 className="t-h2">UI and UX templates</h2>
              <p>
                Seven clean page designs, from a landing page to a dashboard. Preview them on any screen size, change
                the colour and download the HTML.
              </p>
              <a className="btn" href="ui-templates/">Browse templates</a>
            </article>
          </li>
        </ul>

        <section className="t-section">
          <h2 className="t-h2">Private by design</h2>
          <p>
            These tools do all their work on your own phone or computer. There are no AI calls, no uploads and no
            tracking of what you type. The resume builder saves your draft in your browser so you can come back to it
            later, and you can clear it at any time.
          </p>
        </section>

        <section className="t-section">
          <h2 className="t-h2">Questions</h2>
          <FAQ
            items={[
              { q: 'Are these tools really free?', a: 'Yes. There is no paid plan and no sign-up.' },
              {
                q: 'Where is my data stored?',
                a: 'Only in your browser. The resume builder keeps your draft in local storage on this device. The ATS checker forgets everything when you close the page.',
              },
              {
                q: 'What is an ATS?',
                a: 'An applicant tracking system is the software many companies use to collect and filter job applications. It reads the text of your resume and looks for the skills and words from the job post.',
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
    <Home />
  </StrictMode>,
)
