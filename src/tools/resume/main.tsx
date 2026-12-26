import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { FAQ, Layout } from '../shared/Layout'
import { ResumeBuilder } from './ResumeBuilder'
import './resume.css'

function Page() {
  return (
    <Layout page="resume">
      <ResumeBuilder />
      <div className="wrap no-print">
        <section className="t-section">
          <h2 className="t-h2">Tips for a resume that gets read</h2>
          <ul className="rb-tips">
            <li>Keep it to one page if you have less than five years of experience.</li>
            <li>Start each point with an action word like built, led, reduced or improved.</li>
            <li>Add numbers: users, money saved, time cut, marks or ranks.</li>
            <li>Use the same skill names as the job post, so an ATS can match them.</li>
            <li>Check your draft against a job post with the free ATS checker on this site.</li>
          </ul>
        </section>
        <section className="t-section">
          <h2 className="t-h2">Questions</h2>
          <FAQ
            items={[
              {
                q: 'Are these templates ATS friendly?',
                a: 'Yes. All three use one column, real text, standard section headings and no tables or images, which is what applicant tracking systems read best.',
              },
              {
                q: 'How do I get the PDF?',
                a: 'Press Download PDF. Your browser opens its print window. Pick Save as PDF as the printer, turn off headers and footers, and save.',
              },
              {
                q: 'Is my information saved?',
                a: 'Your draft is saved in this browser so you can come back to it. Nothing is sent to any server. Use Save a copy to keep a file you can open on another device.',
              },
              {
                q: 'Does it cost anything?',
                a: 'No. The resume builder is free with no sign-up and no watermark.',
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
