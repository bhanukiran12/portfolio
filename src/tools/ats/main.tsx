import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { FAQ, Layout } from '../shared/Layout'
import { AtsChecker } from './AtsChecker'
import './ats.css'

function Page() {
  return (
    <Layout page="ats">
      <AtsChecker />
      <div className="wrap">
        <section className="t-section">
          <h2 className="t-h2">How the check works</h2>
          <ul className="ats-how">
            <li>It pulls the important skills and phrases out of the job description, giving known skills more weight.</li>
            <li>It looks for each one in your resume, counting close forms like "managed" and "management" as a match.</li>
            <li>It checks the things that trip up ATS software: missing contact details, unclear headings, tables, columns and icons.</li>
          </ul>
        </section>
        <section className="t-section">
          <h2 className="t-h2">Questions</h2>
          <FAQ
            items={[
              {
                q: 'Is my resume uploaded anywhere?',
                a: 'No. Your file is read by your own browser and the text never leaves your device. Close the page and it is gone.',
              },
              {
                q: 'What score should I aim for?',
                a: 'A score above 75 usually means your resume speaks the same language as the job post. Only add keywords that are true for you.',
              },
              {
                q: 'Which files can I upload?',
                a: 'PDF, Word (.docx) and plain text. Scanned PDFs are images, so they cannot be read here or by most ATS software.',
              },
              {
                q: 'Is this the same as a real ATS?',
                a: 'No tool can copy every company system. This one follows the common rules most of them share, so treat the score as a guide.',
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
