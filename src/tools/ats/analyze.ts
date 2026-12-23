// Keyword match and format checks for the ATS checker. Plain heuristics, all run locally.

export type Keyword = { term: string; label: string; weight: number; skill: boolean; found: boolean }
export type Check = { level: 'good' | 'warn' | 'fail'; title: string; detail: string }
export type Result = {
  score: number
  keywords: Keyword[]
  checks: Check[]
  wordCount: number
}

// Common spellings mapped to one form, so "ReactJS" in a resume matches "React" in a job post.
const SYNONYMS: [RegExp, string][] = [
  [/\breact\.?js\b/g, 'react'],
  [/\bnode\.?js\b|\bnodejs\b/g, 'node'],
  [/\bnext\.?js\b/g, 'nextjs'],
  [/\bvue\.?js\b/g, 'vue'],
  [/\bexpress\.?js\b/g, 'express'],
  [/\bjs\b/g, 'javascript'],
  [/\bts\b/g, 'typescript'],
  [/\bpostgres\b/g, 'postgresql'],
  [/\bk8s\b/g, 'kubernetes'],
  [/\bpowerbi\b/g, 'power bi'],
  [/\bms excel\b|\bmicrosoft excel\b/g, 'excel'],
  [/\bgcp\b/g, 'google cloud'],
  [/\bamazon web services\b/g, 'aws'],
  [/\bml\b/g, 'machine learning'],
  [/\bnlp\b/g, 'natural language processing'],
  [/\bllms?\b|\blarge language models?\b/g, 'llm'],
  [/\bci\s*\/\s*cd\b/g, 'cicd'],
  [/\brestful\b/g, 'rest'],
  [/\bapis\b/g, 'api'],
  [/\bunit tests?\b/g, 'unit testing'],
  [/\bc\+\+/g, 'cplusplus'],
  [/\bc#/g, 'csharp'],
  [/\.net\b/g, 'dotnet'],
  [/\bui\s*\/\s*ux\b/g, 'ui ux'],
  [/\be-mail\b/g, 'email'],
]

// Skills and tools worth weighting higher when a job post mentions them (already in normalised form).
const SKILLS = [
  'javascript', 'typescript', 'python', 'java', 'cplusplus', 'csharp', 'golang', 'go', 'rust', 'kotlin', 'swift', 'php', 'ruby', 'scala', 'r',
  'html', 'css', 'sass', 'tailwind', 'react', 'nextjs', 'vue', 'angular', 'svelte', 'redux', 'node', 'express', 'django', 'flask', 'fastapi',
  'spring', 'spring boot', 'dotnet', 'laravel', 'graphql', 'rest', 'api', 'microservices', 'sql', 'mysql', 'postgresql', 'mongodb', 'redis',
  'sqlite', 'oracle', 'firebase', 'supabase', 'aws', 'azure', 'google cloud', 'docker', 'kubernetes', 'terraform', 'linux', 'git', 'github',
  'cicd', 'rest api', 'jenkins', 'jest', 'cypress', 'playwright', 'selenium', 'unit testing', 'figma', 'ui ux', 'accessibility', 'seo',
  'machine learning', 'deep learning', 'natural language processing', 'computer vision', 'llm', 'generative ai', 'prompt engineering',
  'rag', 'langchain', 'pytorch', 'tensorflow', 'scikit-learn', 'pandas', 'numpy', 'data analysis', 'data visualization', 'statistics',
  'excel', 'power bi', 'tableau', 'looker', 'etl', 'data modeling', 'data warehouse', 'spark', 'hadoop', 'airflow', 'snowflake',
  'agile', 'scrum', 'jira', 'project management', 'product management', 'stakeholder management', 'communication', 'leadership',
  'problem solving', 'customer service', 'sales', 'crm', 'salesforce', 'hubspot', 'digital marketing', 'content writing', 'copywriting',
  'social media', 'google analytics', 'google ads', 'email marketing', 'recruitment', 'onboarding', 'payroll', 'accounting', 'tally',
  'financial analysis', 'budgeting', 'forecasting', 'operations', 'supply chain', 'quality assurance', 'testing', 'security',
  'networking', 'android', 'ios', 'flutter', 'react native', 'system design', 'data structures', 'algorithms', 'teaching', 'mentoring',
]
const SKILL_SET = new Set(SKILLS)

const LABELS: Record<string, string> = {
  nextjs: 'Next.js', node: 'Node.js', cicd: 'CI/CD', rest: 'REST', api: 'API', 'rest api': 'REST API', cplusplus: 'C++',
  csharp: 'C#', dotnet: '.NET', llm: 'LLMs', 'ui ux': 'UI/UX', aws: 'AWS', sql: 'SQL', mysql: 'MySQL', postgresql: 'PostgreSQL',
  mongodb: 'MongoDB', html: 'HTML', css: 'CSS', javascript: 'JavaScript', typescript: 'TypeScript', graphql: 'GraphQL',
  'power bi': 'Power BI', seo: 'SEO', crm: 'CRM', etl: 'ETL', rag: 'RAG', ios: 'iOS', github: 'GitHub', fastapi: 'FastAPI',
  'google cloud': 'Google Cloud', 'scikit-learn': 'scikit-learn', numpy: 'NumPy', pytorch: 'PyTorch', tensorflow: 'TensorFlow',
  hubspot: 'HubSpot', 'react native': 'React Native', 'spring boot': 'Spring Boot', 'generative ai': 'generative AI',
  'google analytics': 'Google Analytics', 'google ads': 'Google Ads', langchain: 'LangChain', 'natural language processing': 'NLP',
}

function label(term: string): string {
  if (LABELS[term]) return LABELS[term]
  if (SKILL_SET.has(term) && !term.includes(' ') && term.length > 2) return term[0].toUpperCase() + term.slice(1)
  return term
}

const STOP = new Set(
  `a about above across after again against all also am an and any are as at be because been before being below between both but by
can could did do does doing down during each either else etc ever every few for from further get gets got had has have having he her here
hers him his how i if in into is it its itself just let like make makes many may me more most much must my no nor not now of off on once
one only or other our ours out over own per please same she should so some such than that the their theirs them then there these they
this those through to too under until up upon us use used using very via was we well were what when where which while who whom why will
with within without would yes yet you your yours able ability across additional apply applicants based best candidate candidates company
day days degree demonstrated desired duties environment equal etc excellent experience experienced familiarity good great help hiring
ideal including join knowledge level looking new opportunity plus position preferred proven qualifications related required requirements
responsibilities responsible role skills strong team teams understanding work working year years job jobs ensure provide support within
both key minimum various across closely highly preferably must-have nice-to-have bachelor bachelors master masters equivalent field
benefits salary location remote hybrid office time full part based india etc we're you'll you're it's build building
write writing collaborate collaborating develop developing create creating deliver delivering drive own maintain implement
partner partnering contribute participate looking seeking hands-on fast-paced self-starter passionate motivated`.split(/\s+/),
)

export function normalise(text: string): string {
  let t = text
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, ' ')
  for (const [re, to] of SYNONYMS) t = t.replace(re, to)
  return t
}

function tokenize(text: string): string[] {
  return normalise(text)
    .replace(/[^a-z0-9+#.\-\s]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^[.\-]+|[.\-]+$/g, ''))
    .filter(Boolean)
}

function stem(w: string): string {
  if (w.length <= 4) return w
  return w
    .replace(/(ations|ation|ments|ment|ings|ing|ies|ied|ers|er|ed|es|s)$/, (m) => (m === 'ies' || m === 'ied' ? 'y' : ''))
    .replace(/(.)\1$/, '$1')
}

function grams(tokens: string[], n: number): string[] {
  const out: string[] = []
  for (let i = 0; i + n <= tokens.length; i++) out.push(tokens.slice(i, i + n).join(' '))
  return out
}

function isUseful(w: string): boolean {
  return w.length > 1 && !STOP.has(w) && !/^\d+$/.test(w) && !/^\d+[a-z]{0,2}$/.test(w)
}

export function jobKeywords(jd: string, limit = 28): { term: string; label: string; weight: number; skill: boolean }[] {
  const tokens = tokenize(jd)
  const counts = new Map<string, number>()
  const bump = (k: string, by = 1) => counts.set(k, (counts.get(k) ?? 0) + by)

  // Known skills, including two and three word ones.
  for (const n of [1, 2, 3]) {
    for (const g of grams(tokens, n)) if (SKILL_SET.has(g)) bump(g)
  }
  const skillTerms = new Map(counts)

  // Other repeated words and two-word phrases.
  const other = new Map<string, number>()
  for (const w of tokens) if (isUseful(w) && w.length > 2 && !SKILL_SET.has(w)) other.set(w, (other.get(w) ?? 0) + 1)
  for (const g of grams(tokens, 2)) {
    const [a, b] = g.split(' ')
    if (isUseful(a) && isUseful(b) && !SKILL_SET.has(g)) other.set(g, (other.get(g) ?? 0) + 1)
  }

  const picked: { term: string; label: string; weight: number; skill: boolean }[] = []
  const skillList = [...skillTerms.entries()].sort((x, y) => y[1] - x[1] || y[0].split(' ').length - x[0].split(' ').length)
  for (const [term, c] of skillList) {
    // Skip a single word covered by a skill phrase that occurs as often (e.g. "rest" inside "rest api").
    if (!term.includes(' ') && skillList.some(([t, n]) => t !== term && t.split(' ').includes(term) && n >= c)) continue
    if (picked.some((p) => p.term.split(' ').includes(term))) continue
    picked.push({ term, label: label(term), weight: 3 + Math.min(c - 1, 2), skill: true })
  }
  const others = [...other.entries()]
    .filter(([, c]) => c >= 2)
    .sort((x, y) => y[1] - x[1] || y[0].split(' ').length - x[0].split(' ').length)
  for (const [term, c] of others) {
    if (picked.length >= limit) break
    if (picked.some((p) => p.term === term || p.term.split(' ').includes(term) || term.split(' ').some((t) => p.term === t && p.skill))) continue
    // Prefer a phrase over its words when they occur equally often.
    const phraseHolder = others.find(([t, n]) => t.includes(' ') && t.split(' ').includes(term) && n >= c)
    if (phraseHolder && !term.includes(' ')) continue
    picked.push({ term, label: term, weight: c >= 3 ? 2 : 1, skill: false })
  }
  return picked.slice(0, limit)
}

function contains(resumeGrams: Set<string>, term: string): boolean {
  const t = tokenize(term).map(stem).join(' ')
  return resumeGrams.has(t)
}

const HEADINGS: { name: string; re: RegExp }[] = [
  { name: 'Experience', re: /^(work |professional |relevant )?(experience|employment( history)?|work history|internships?)\b/ },
  { name: 'Education', re: /^(education|academic|academics|qualifications?)\b/ },
  { name: 'Skills', re: /^(technical |key |core )?(skills|competencies|technologies|tech stack|tools)\b/ },
]

const WEAK = /^(responsible for|worked on|helped( with)?|assisted( with)?|duties included|involved in)\b/i

export function analyse(resume: string, jd: string): Result {
  const rTokens = tokenize(resume).map(stem)
  const rGrams = new Set<string>([...grams(rTokens, 1), ...grams(rTokens, 2), ...grams(rTokens, 3)])
  const keywords: Keyword[] = jobKeywords(jd).map((k) => ({ ...k, found: contains(rGrams, k.term) }))
  const total = keywords.reduce((s, k) => s + k.weight, 0)
  const got = keywords.filter((k) => k.found).reduce((s, k) => s + k.weight, 0)
  const score = total ? Math.round((got / total) * 100) : 0

  const checks: Check[] = []
  const lines = resume.split('\n').map((l) => l.trim()).filter(Boolean)
  const words = resume.split(/\s+/).filter(Boolean)
  const wordCount = words.length

  const email = /[\w.+-]+@[\w-]+\.[\w.-]+/.test(resume)
  checks.push(
    email
      ? { level: 'good', title: 'Email address found', detail: 'Recruiters can reach you.' }
      : { level: 'fail', title: 'No email address found', detail: 'Add your email near the top in plain text.' },
  )
  const phone = /(\+?\d[\d\s().-]{8,}\d)/.test(resume)
  checks.push(
    phone
      ? { level: 'good', title: 'Phone number found', detail: 'Good, keep it in the main text, not in a header.' }
      : { level: 'warn', title: 'No phone number found', detail: 'Most job posts in India expect a phone number on the resume.' },
  )
  if (!/linkedin\.com|github\.com|portfolio|behance\.net/i.test(resume)) {
    checks.push({ level: 'warn', title: 'No LinkedIn, GitHub or portfolio link', detail: 'A link lets recruiters see more of your work.' })
  }

  for (const h of HEADINGS) {
    const found = lines.some((l) => l.length < 45 && h.re.test(normalise(l).replace(/[^a-z ]/g, '').trim()))
    checks.push(
      found
        ? { level: 'good', title: `"${h.name}" section found`, detail: 'Standard headings help an ATS sort your resume.' }
        : {
            level: h.name === 'Skills' ? 'warn' : 'fail',
            title: `No clear "${h.name}" heading`,
            detail: `Use a plain heading such as "${h.name}" so the ATS knows where this part starts.`,
          },
    )
  }

  if (wordCount < 200) {
    checks.push({ level: 'warn', title: `Short resume (${wordCount} words)`, detail: 'Add more detail on what you did and the results. Aim for 300 to 800 words.' })
  } else if (wordCount > 1100) {
    checks.push({ level: 'warn', title: `Long resume (${wordCount} words)`, detail: 'Cut older or less relevant points. One to two pages is the norm.' })
  } else {
    checks.push({ level: 'good', title: `Good length (${wordCount} words)`, detail: 'Long enough to show your work, short enough to read.' })
  }

  const numbers = (resume.match(/\b\d+(\.\d+)?\s?(%|x|k|l|lakh|crore|cr|\+)|\b\d{2,}\b/gi) ?? []).filter((n) => !/^(19|20)\d{2}$/.test(n.trim()))
  checks.push(
    numbers.length >= 4
      ? { level: 'good', title: 'Results with numbers', detail: 'Numbers make your impact easy to see.' }
      : { level: 'warn', title: 'Few numbers or results', detail: 'Add figures like users served, time saved, revenue or marks.' },
  )

  const weak = lines.filter((l) => WEAK.test(l.replace(/^[-•*●▪◦]\s*/, ''))).length
  if (weak > 0) {
    checks.push({
      level: 'warn',
      title: `${weak} point${weak > 1 ? 's' : ''} start with weak phrases`,
      detail: 'Swap "responsible for" or "worked on" for action words like built, led, reduced or launched.',
    })
  }

  const pronouns = (resume.match(/\b(i|me|my)\b/gi) ?? []).length
  if (pronouns > 4) {
    checks.push({ level: 'warn', title: 'Uses "I" and "my" often', detail: 'Resumes usually drop these. Write "Built a dashboard", not "I built a dashboard".' })
  }

  if (/[\uE000-\uF8FF]|[\u{1F300}-\u{1FAFF}]|[\u2600-\u27BF]/u.test(resume)) {
    checks.push({ level: 'warn', title: 'Icons or emoji found', detail: 'An ATS may turn icons into odd symbols. Use plain words like "Email:" instead.' })
  }

  if (!/\b(19|20)\d{2}\b/.test(resume)) {
    checks.push({ level: 'warn', title: 'No dates found', detail: 'Add start and end dates (like Jun 2023 to Present) for jobs and education.' })
  }

  // Job title: if the first line of the job post is short, treat it as the title.
  const firstLine = jd.split('\n').map((l) => l.trim()).find(Boolean) ?? ''
  const titleWords = tokenize(firstLine).filter((w) => !STOP.has(w))
  if (firstLine.split(/\s+/).length <= 7 && titleWords.length > 0) {
    const has = contains(rGrams, titleWords.join(' '))
    checks.push(
      has
        ? { level: 'good', title: `Job title "${firstLine}" is on your resume`, detail: 'Matching the exact title helps in recruiter searches.' }
        : { level: 'warn', title: `Job title "${firstLine}" is not on your resume`, detail: 'If it fits, use this title in your headline or summary.' },
    )
  }

  return { score, keywords, checks, wordCount }
}
