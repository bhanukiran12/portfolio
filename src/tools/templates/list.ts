import landing from './files/landing.html?raw'
import portfolio from './files/portfolio.html?raw'
import pricing from './files/pricing.html?raw'
import dashboard from './files/dashboard.html?raw'
import blogPost from './files/blog-post.html?raw'
import signIn from './files/sign-in.html?raw'
import localBusiness from './files/local-business.html?raw'

export type Template = { id: string; name: string; kind: string; description: string; html: string }

// All templates are original work made for Bhanu Beyond Tools. No third-party code or images.
export const TEMPLATES: Template[] = [
  { id: 'landing', name: 'Product landing page', kind: 'Landing page', description: 'Hero with a call to action, features, steps, a quote and a sign-up band.', html: landing },
  { id: 'portfolio', name: 'Personal portfolio', kind: 'Portfolio', description: 'Short intro, a grid of selected work, an about section and a contact box.', html: portfolio },
  { id: 'pricing', name: 'Pricing page', kind: 'Pricing', description: 'Three plans with a highlighted middle plan, a comparison table and FAQs.', html: pricing },
  { id: 'dashboard', name: 'Admin dashboard', kind: 'Dashboard', description: 'Sidebar, key numbers, a bar chart, top products and a recent orders table.', html: dashboard },
  { id: 'blog-post', name: 'Blog article', kind: 'Blog', description: 'Easy-to-read article layout with a quote, code block and author box.', html: blogPost },
  { id: 'sign-in', name: 'Sign-in page', kind: 'Form', description: 'Accessible sign-in card with labels, remember me and a magic link option.', html: signIn },
  { id: 'local-business', name: 'Café or local shop', kind: 'Small business', description: 'Hero with opening hours, a simple menu, timings and an address card.', html: localBusiness },
]

function luminance(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

export function defaultAccent(t: Template): string {
  return t.html.match(/--accent:\s*(#[0-9a-fA-F]{6})/)?.[1] ?? '#2f5d46'
}

// Swaps the template's accent colour and picks white or near-black text to sit on it.
export function withAccent(t: Template, accent: string | null): string {
  if (!accent || !/^#[0-9a-fA-F]{6}$/.test(accent)) return t.html
  const onAccent = contrast(accent, '#ffffff') >= contrast(accent, '#111111') ? '#ffffff' : '#111111'
  return t.html
    .replace(/--accent:\s*#[0-9a-fA-F]{6};/, `--accent: ${accent};`)
    .replace(/--on-accent:\s*#[0-9a-fA-F]{6};/, `--on-accent: ${onAccent};`)
}
