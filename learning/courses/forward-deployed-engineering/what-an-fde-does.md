---
title: What a forward deployed engineer does
summary: A forward deployed engineer writes production code, but spends much of the time with a customer, learning how their work really happens and getting a working system into daily use. The role came from Palantir and is now central at AI companies.
---

## The gap the role fills

A company buys a powerful product, say an AI platform. Six months later nobody uses it. Why?

- The product does not know the customer's data, words or rules.
- The customer does not know what the product can do for **their** work.
- Nobody owns the messy middle: connecting systems, cleaning data, changing habits.

A **forward deployed engineer** (FDE) owns that middle. "Forward deployed" means working at the front line, with the customer, rather than back at headquarters.

---

## Where the work happens

```flow
{"title":"The FDE between product and customer","w":720,"h":260,"nodes":[
 {"id":"prod","label":"Product team: builds the platform","x":120,"y":60,"w":190,"h":64},
 {"id":"fde","label":"Forward deployed engineer","x":360,"y":130,"w":180,"h":64},
 {"id":"cust","label":"Customer: their people, data and systems","x":600,"y":60,"w":200,"h":64},
 {"id":"out","label":"A working system in daily use","x":600,"y":220,"w":200,"h":56},
 {"id":"fb","label":"Reusable features for every customer","x":120,"y":220,"w":200,"h":56}],
 "edges":[["prod","fde","platform"],["fde","cust","sits with users"],["fde","out","ships"],["fde","fb","brings back patterns"]],
 "steps":[
 {"text":"The product team builds a general platform.","on":["prod"]},
 {"text":"The FDE goes to the customer, watches how work really happens, and learns their data and systems.","on":["fde","cust"],"edges":["prod-fde","fde-cust"]},
 {"text":"They write code on the customer's real data and get a working system into daily use.","on":["out"],"edges":["fde-out"]},
 {"text":"When several customers need the same thing, they bring it back so the product team builds it once for everyone.","on":["fb"],"edges":["fde-fb"]}]}
```

---

## A week in the life (typical, not universal)

| Day | Work |
|---|---|
| Monday | sit with the customer's operations team and watch how they handle cases today |
| Tuesday | get access to their data, write scripts to clean and join it |
| Wednesday | build a first version: a dashboard, a workflow or an AI assistant |
| Thursday | demo it to the users, write down what confused them, fix it |
| Friday | write up what you learned for the product team; plan next week |

**Skills:** solid coding (often Python, SQL, TypeScript), data wrangling, clear writing and speaking, and judgement about what to build first.

---

## In the real world

:::real Palantir: where the role started
Palantir created the role in the early 2010s and called its FDEs "Deltas". For years it had more forward deployed engineers than engineers working only on the core product. They worked on site with government agencies and companies, building on top of Palantir's platforms. (From The Pragmatic Engineer's 2025 article on FDEs and Palantir's own job descriptions.)
:::

:::real OpenAI and AI companies
OpenAI and other AI companies have built FDE teams, because connecting a general model to one company's documents, tools and approval rules is the hard part. Their FDEs also build evaluations to show a solution works before it is handed over, and feed what they learn back into the APIs. (Simplified from The Pragmatic Engineer's reporting.)
:::

---

## How an FDE differs from nearby roles

| Role | Main question | Writes production code? |
|---|---|---|
| Software engineer (core product) | how do we build the platform well? | yes |
| Forward deployed engineer | how do we make it work for this customer, now? | yes, often on customer systems |
| Solutions or sales engineer | will this product fit the buyer's needs? | demos and prototypes |
| Consultant | what should the customer change? | usually not |

---

## Practice problem

A hospital bought an AI tool that summarises patient notes, but doctors still write summaries by hand. You are the FDE arriving on Monday. What do you do in your first week?

:::answer Show the worked answer
1. **Watch before building.** Spend a day with doctors and nurses during real shifts (with permission). Note when summaries are written, where they go, and why the tool is skipped. Common reasons: it lives in a separate app, it misses details doctors care about, or they do not trust it.
2. **Find one painful moment.** For example, the discharge summary at the end of a shift.
3. **Check the data and rules.** Which systems hold the notes? What privacy rules apply? Who must approve access?
4. **Ship a tiny fix inside their workflow.** For example, a "draft discharge summary" button inside the system they already use, with the source notes linked so a doctor can check every line.
5. **Measure.** Agree on one number with the doctors, such as minutes per discharge summary, and track it.
6. **Report back.** Tell the product team what blocked adoption, so it can be fixed for every hospital.
:::

---

## Sources

- [What are Forward Deployed Engineers, and why are they so in demand? (The Pragmatic Engineer, Aug 2025)](https://newsletter.pragmaticengineer.com/p/forward-deployed-engineers)
- [Forward Deployed Software Engineer job description (Palantir on Lever)](https://jobs.lever.co/palantir/7ea66860-ae93-4139-9388-b7284cb33f37)
