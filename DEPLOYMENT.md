# Bhanu Beyond: one site, one repository

As of the Bhanu Beyond rebrand, `bhanubeyond.com` is the single public site. `bbtech.bhanubeyond.com` permanently redirects (301) to `https://www.bhanubeyond.com/projects`. The old BB Technologies entry (`index.html` / `src/main.tsx`) still builds but is no longer served.

The personal site routes `/`, `/projects` (also reached from the old `/work` and `/work-with-me` paths), `/start` (a short page of quick links) and `/resume` inside `src/professional/ProfessionalPortfolio.tsx`. Every non-asset path on every host serves `professional.html`.

## Before the rebrand

Both sites built and deployed together in the existing Vercel `portfolio` project.

| Host | Site | Entry point |
| --- | --- | --- |
| `bhanubeyond.com`, `www.bhanubeyond.com` | Bhanu Kiran Vemula professional portfolio | `professional.html` / `src/professional.tsx` |
| `bhanukiran.vercel.app` | Professional portfolio alias | `professional.html` |
| `bbtech.bhanubeyond.com` | BB Technologies | `index.html` / `src/main.tsx` |

The existing apex-to-www redirect remains in place. There are no navigation links between the two sites. Each site has its own metadata, favicon, contact details, sitemap, and robots file. The professional entry point does not load the business assistant, pricing, advertising tags, or business cookie banner.

## Local development

Run `npm run dev`. Open `/professional.html` for the professional portfolio and `/` for the business site. Vite does not apply Vercel's hostname-based rewrites locally.

Run `npm run build` and `npm run lint` before publishing. Run `node scripts/make-personal-og.mjs` after editing `public/personal-og.svg` to regenerate the professional sharing image.

## Hosting and DNS

Keep all domains on the existing Vercel project. The `vercel.json` host conditions separate page routing and search assets. The business canonical URLs all use `https://bbtech.bhanubeyond.com`; the professional canonical uses `https://www.bhanubeyond.com`.

The domain uses external GoDaddy nameservers. Add a `CNAME` record named `bbtech` pointing to the target recommended by Vercel's domain settings. Do not change the existing apex, www, MX, or email records. Attaching the subdomain in Vercel does not create this external DNS record.

## Content

Personal project, skill, experience, education, training, and contact details are in `src/professional/ProfessionalPortfolio.tsx`. Content is aligned with the resume supplied by Vemula Bhanu Kiran on 28 October 2026. The original supplied portrait is served from `public/images/vemula-bhanu-kiran.jpg`. Update this information as your experience changes.

## Blog, SEO pages and AdSense

- **Blog posts** are Markdown files in `content/blog/`. `npm run build` runs `scripts/build-blog.mjs` first, which writes static pages to `public/blog/` (not committed), the RSS feed at `/blog/feed.xml` and `public/personal-sitemap.xml`. How to add a post and the topic plan are in `content/blog-plan.md`.
- **Drafts** (`draft: true`) and future-dated posts are skipped when `VERCEL_ENV=production`. Preview builds show drafts with a banner and a `noindex` tag.
- **About, Contact and Privacy** are Markdown files in `content/pages/`, served at `/about`, `/contact` and `/privacy`.
- **Per-page tags for the React pages.** After `vite build`, `scripts/seo-pages.mjs` writes `page-projects.html`, `page-resume.html` and `page-start.html` with each page's own title, description and canonical, from `src/professional/pageMeta.json`. `vercel.json` serves them at `/projects`, `/resume` and `/start`.
- **Google IDs** live in `content/site.json`. Both are empty. Adding `adsensePublisherId` (like `pub-1234567890123456`) adds the AdSense account tag to every page, creates `/ads.txt` and turns on the cookie banner in `public/personal-consent.js`, which loads AdSense only after a visitor accepts. Adding `googleSiteVerification` (the content value of Search Console's HTML tag) adds the verification tag. Add `?consent-preview` to any URL to see the banner before ads are on.
