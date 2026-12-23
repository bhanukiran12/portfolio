# Bhanu Beyond blog: how to post, and the next 30 days

## Adding a post (about 5 minutes once it's written)

1. Make a new file in `content/blog/`, named for the address you want, for example `content/blog/what-is-rag.md` becomes `bhanubeyond.com/blog/what-is-rag`. Use lowercase words and dashes.
2. Start it with this block:

   ```
   ---
   title: What Is RAG? Retrieval-Augmented Generation in Plain Words
   description: One or two sentences, under 155 characters, that make someone want to click.
   date: 2026-12-24
   tags: [AI, RAG]
   draft: true
   ---
   ```

3. Write the post below it in Markdown: `## Heading`, `- list`, `**bold**`, `[link](https://...)`.
4. Push it on a branch. The Vercel preview shows drafts with a green "Draft" banner and hides them from Google.
5. To publish, remove `draft: true` (or set it to `false`) and merge. A post with a future `date` waits until that day's build.

The build makes the post page, its Google tags and structured data, adds it to the blog index, `/sitemap.xml` and `/blog/feed.xml` (RSS), and links related posts by tag. It stops with a clear message if `title`, `description` or `date` is missing.

Scheduling note: the site only rebuilds when something is pushed, so a post dated for tomorrow appears after the next deploy on or after that date. A daily Vercel deploy hook, or pushing one post a day, keeps this on time.

## What helps a new site rank

- **One clear search question per post.** Use the words people type in the title and first paragraph.
- **Your own angle.** A real example from your work beats a generic explainer every time, and it's what Google's "helpful content" checks look for.
- **Link posts to each other** and to `/projects`, so Google sees topic clusters.
- **Share each post** on Instagram and LinkedIn the day it goes out; early visits and links help.
- **Update winners.** Every few weeks, look in Search Console for posts getting impressions but few clicks, and improve their titles.

## 30 topics, in a suggested order

Chosen for long, specific searches a new site can realistically win, spread across the four Bhanu Beyond pillars. Search terms are guesses at what people type, not measured volumes; check them in Search Console once it has a few weeks of data.

| # | Working title | Main search term | Pillar |
| - | --- | --- | --- |
| 1 | Prompt Engineering Is Clear Thinking: 7 Habits That Work (drafted) | prompt engineering habits / how to write better prompts | AI explained |
| 2 | What Is RAG? Retrieval-Augmented Generation in Plain Words | what is RAG in AI simple explanation | AI explained |
| 3 | How I Built a WhatsApp AI Support Chatbot with RAG | whatsapp ai chatbot with rag | Build in public |
| 4 | Embeddings Explained Without Math | embeddings explained simply | AI explained |
| 5 | pgvector on Supabase: A Beginner's Setup for Semantic Search | supabase pgvector semantic search tutorial | Build in public |
| 6 | Seneca on Time, for People Who Live in Browser Tabs | seneca on the shortness of life for programmers | Philosophy for builders |
| 7 | AI Won't Take Your Job. Here's What It Will Take | will ai take software jobs india | AI explained |
| 8 | What Nobody Told Me in College About a Tech Career | what college doesn't teach about tech career | Beyond the code |
| 9 | ChatGPT vs Claude for Coding: How I Choose | chatgpt vs claude for coding | AI explained |
| 10 | Building Schedora: Why I Combined Scheduling, Forms and Follow-ups | scheduling and forms in one app | Build in public |
| 11 | The Gita on Doing the Work Without Clinging to Results | bhagavad gita karma yoga for work stress | Philosophy for builders |
| 12 | How to Learn Full-Stack Development in 2027: A Realistic Roadmap | mern stack roadmap for beginners 2027 | Beyond the code |
| 13 | AI-Assisted Coding: Where It Helps and Where It Hurts | ai assisted coding pros and cons | AI explained |
| 14 | OTP Verification for Lead Forms: What I Learned Building One | otp verification for lead form node js | Build in public |
| 15 | Camus and the Myth of the Bug That Keeps Coming Back | camus sisyphus programming burnout | Philosophy for builders |
| 16 | From Student to Team Lead: Lessons From My First Year Managing | first time team lead lessons | Beyond the code |
| 17 | What Are AI Agents? A Plain-Language Guide | what are ai agents explained simply | AI explained |
| 18 | How to Write a Resume That Gets Past ATS as a Fresher | fresher resume ats tips software | Beyond the code |
| 19 | Zen and the Art of Debugging | zen mindset for debugging | Philosophy for builders |
| 20 | Hallucinations: Why AI Makes Things Up and How to Catch It | why does ai hallucinate | AI explained |
| 21 | I Rebuilt My Website in a Weekend With AI. Here's What It Got Wrong | building a website with ai mistakes | Build in public |
| 22 | Deep Work for Developers in a World of Notifications | deep work for software developers | Philosophy for builders |
| 23 | Fine-Tuning vs RAG vs Prompting: Which One Do You Need? | fine tuning vs rag vs prompt engineering | AI explained |
| 24 | How to Mentor Junior Developers Without Doing Their Work | how to mentor junior developers | Beyond the code |
| 25 | Webhooks Explained With a Real Example | webhooks explained with example | Build in public |
| 26 | Marcus Aurelius on Criticism, for People Who Get Code Reviews | marcus aurelius on criticism | Philosophy for builders |
| 27 | How to Use AI to Learn Faster (Without Learning Less) | how to use ai to learn programming | AI explained |
| 28 | Burnout in Tech: Signs I Missed and What Helped | tech burnout signs | Beyond the code |
| 29 | GitHub Actions for Beginners: My First CI Pipeline | github actions for beginners | Build in public |
| 30 | Building a Good Life in a World Run by Code | finding meaning as a software engineer | Philosophy for builders |

Posts 3, 5, 10, 14, 16, 21 and 28 need your own story to be honest and to rank; the rest can be drafted and then given one real example from you.
