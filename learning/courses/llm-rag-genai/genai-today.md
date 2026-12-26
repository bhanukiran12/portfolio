---
title: GenAI today (December 2026)
summary: Generative AI now makes text, code, images, video, voice and music, often in one model. Open-weight models keep closing the gap with closed ones, and agents that use tools now do much of the work. Every new product still runs on the basics from lessons 1 to 5.
---

## What GenAI can make now

| Type | What it does | Examples reported in December 2026 |
|---|---|---|
| Text and code | chat, write, code, reason | GPT, Claude and Gemini families |
| Images | make and edit pictures | Google's Nano Banana line, Midjourney, FLUX |
| Video | short clips with sound | Google Veo, OpenAI Sora, Meta's video models |
| Voice and music | live talk, transcription, songs | Gemini Live, OpenAI's realtime voice, Lyria |
| Multimodal | many kinds in one model | most frontier models now take images and audio |

:::warn Names change every month
Model names and versions in this table come from release trackers and change quickly. Check the maker's own page before relying on any version number or benchmark.
:::

---

## Open versus closed models

```flow
{"title":"Two ways to use a model","w":720,"h":200,"nodes":[
 {"id":"app","label":"Your app","x":360,"y":40,"w":120},
 {"id":"closed","label":"Closed model through an API: GPT, Claude, Gemini","x":180,"y":150,"w":250,"h":64},
 {"id":"open","label":"Open weights you host: Llama, Qwen, DeepSeek, Mistral","x":550,"y":150,"w":260,"h":64}],
 "edges":[["app","closed","pay per token"],["app","open","your GPUs"]],
 "steps":[
 {"text":"Closed models: the strongest and easiest to start with. You pay per token, and your data goes to the provider (under their terms).","on":["closed"],"edges":["app-closed"]},
 {"text":"Open-weight models: download and run them yourself. Cheaper at scale, private, and you can fine-tune them. You run the servers, and they are often a step behind the best.","on":["open"],"edges":["app-open"]}]}
```

---

## Big shifts right now

- **Agents do the work.** Models now operate browsers, apps and whole computers, and much of the token traffic on public model gateways comes from agent tools.
- **Live voice and video.** Models that keep listening while they talk make real conversations possible.
- **Open models keep coming.** New open-weight releases arrive every few weeks from Meta, Alibaba, DeepSeek, Mistral and others.
- **MCP is the standard plug** between models and tools.

:::real WhatsApp, Instagram and Google Search
Generative AI is now built into products used by billions: Meta AI inside WhatsApp and Instagram, AI Overviews in Google Search, and Gemini in Gmail and Android. Each is the same stack you learned: a model, a prompt, retrieved context, tools and guardrails. (From the companies' public product announcements.)
:::

---

## How to keep up without drowning

1. Learn the stable basics deeply: tokens, context, RAG, tools, evaluation. These have not changed in years.
2. For news, follow the makers' own blogs and model cards, not screenshots.
3. When a new model ships, run **your** evaluation set on it before switching.

**Remember:** every new product still runs on the basics above. An agent is an LLM plus tools in a loop.

---

## Practice problem

Your team uses a closed model through an API. Monthly cost has grown to ₹8 lakh, and a new open-weight model scores about the same on public benchmarks. What would you check before switching?

:::answer Show the worked answer
1. **Your own evaluation set,** not public benchmarks: run your 100+ real questions on both models and compare quality, refusal rate and format errors.
2. **Total cost of hosting:** GPU servers, engineers to run them, monitoring and scaling for peaks. At low volume the API is often cheaper; at high, steady volume self-hosting can win.
3. **Speed:** response time at your real traffic levels.
4. **Licence:** open weights come with licences; check that commercial use at your scale is allowed.
5. **Data and compliance:** self-hosting keeps data in-house, which may be a reason to switch even at similar cost.

A common middle path: route simple, high-volume requests to the open model and keep the hard ones on the closed model.
:::

---

## Sources

- [Model Context Protocol](https://modelcontextprotocol.io/)
- [Llama models (Meta)](https://www.llama.com/)
- Release trackers are second-hand; check each maker's page before relying on a version number.
