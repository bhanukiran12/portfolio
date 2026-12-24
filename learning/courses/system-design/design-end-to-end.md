---
title: Design Schedora end to end
summary: Every idea in one picture. The blue parts are what the Schedora Private beta needs by Jan 31, 2027; the parts marked Later are added only when traffic calls for them. Follow a booking from the visitor down the arrows.
---

## Follow one booking

```flow
{"title":"Schedora, end to end","w":720,"h":300,"nodes":[
 {"id":"v","label":"Visitors","x":70,"y":50,"w":110},
 {"id":"fe","label":"Frontend on Vercel (CDN)","x":270,"y":50,"w":170},
 {"id":"lb","label":"Load balancer (Render)","x":480,"y":50,"w":160},
 {"id":"api","label":"Node API, keeps no state of its own","x":480,"y":160,"w":180,"h":64},
 {"id":"pg","label":"Postgres on Supabase, indexed","x":480,"y":270,"w":180},
 {"id":"q","label":"Job queue","x":270,"y":160,"w":120},
 {"id":"wk","label":"Workers: emails, sync, Flows","x":80,"y":160,"w":150,"h":64},
 {"id":"ext","label":"Gmail, Google Calendar","x":80,"y":270,"w":150},
 {"id":"cache","label":"Later: Redis cache","x":670,"y":160,"w":110},
 {"id":"rep","label":"Later: read replica","x":670,"y":270,"w":110}],
 "edges":[["v","fe"],["fe","lb"],["lb","api"],["api","pg"],["api","q"],["q","wk"],["wk","ext"],["api","cache"],["pg","rep"]],
 "steps":[
 {"text":"1. The visitor loads the booking page from Vercel's CDN.","on":["fe"],"edges":["v-fe"],"dim":["cache","rep"]},
 {"text":"2. The page calls the API through the load balancer.","on":["lb","api"],"edges":["fe-lb","lb-api"],"dim":["cache","rep"]},
 {"text":"3. The API checks the slot and saves the booking in Postgres inside a transaction.","on":["pg"],"edges":["api-pg"],"dim":["cache","rep"]},
 {"text":"4. It adds 'send confirmation' and 'sync calendar' jobs to the queue and replies at once.","on":["q"],"edges":["api-q"],"dim":["cache","rep"]},
 {"text":"5. Workers send the email and update Google Calendar.","on":["wk","ext"],"edges":["q-wk","wk-ext"],"dim":["cache","rep"]},
 {"text":"Later, only when traffic calls for it: a cache for pages read constantly, and read replicas when reads outgrow one database.","on":["cache","rep"],"edges":["api-cache","pg-rep"]}]}
```

---

## What the beta needs, and what waits

**For the beta:** a static frontend on Vercel, a Node API on Render that keeps no state of its own, Postgres on Supabase with the right indexes, and a queue for emails, sync and Flows.

**Add as it grows:**

- A cache, when the same pages are read constantly.
- Read replicas, when reads outgrow one database.
- Sharding, only if one database truly cannot keep up with writes.

**Where it usually breaks first:** the database. Watch for slow queries and add indexes before anything else.

---

## A recipe for any design question

1. **Requirements:** what must it do? What must it never do (double-book, lose a message)?
2. **Rough numbers:** users, requests per second, data per day. Even a guess within 10× is useful.
3. **A simple design:** the fewest boxes that work.
4. **Find the bottleneck:** which box breaks first as numbers grow?
5. **Fix it** with the right tool from this course, and say what the fix costs.
6. **Repeat.**

:::tip Back-of-the-envelope numbers
1 million requests a day is only about 12 a second on average; peaks are often 5 to 10 times the average. A day has about 86,400 seconds, so divide daily numbers by roughly 100,000 for a quick average.
:::

:::real How big companies describe this
Netflix, Uber and Google engineers all describe the same habit in their public talks: start simple, measure, and add complexity only where the numbers show a need. Netflix moved from one big application in its own data centre to many services on AWS over about seven years, not in one rewrite. (Simplified from Netflix's public tech blog.)
:::

---

## Check yourself

Draw the 7 PM Instagram spike on this diagram. Which box feels it first now?

:::answer Show the answer
Page files are served by the CDN, so the frontend is fine. The API scales out behind the load balancer. The first box to feel it is **Postgres**: every slot check and booking reaches it. That is why indexes, short-lived caching of slot lists and, later, read replicas are the next steps.
:::

---

## Practice problem

Design a URL shortener (like bit.ly): 100 million new links a month, 10 billion clicks a month. Give the numbers, the boxes and the first bottleneck.

:::answer Show the worked answer
**Numbers:** 100M links ÷ ~2.6M seconds a month ≈ 40 writes/s. 10B clicks ≈ 3,900 reads/s on average, maybe 20,000/s at peak. Reads outnumber writes 100 to 1. Each link is about 500 bytes, so ~50 GB a month.

**Boxes:** a stateless API behind a load balancer; a key-value store or Postgres table (short code → long URL); a **cache** (Redis) in front, since a few links get most clicks; short codes made by base-62 encoding a unique id.

**Redirect path:** look up the code in the cache, fall back to the database, reply with a redirect. Log the click to a queue so analytics never slows the redirect.

**First bottleneck:** database reads, solved by the cache (a very high hit rate) and read replicas. Writes at 40/s are easy for one database for years.
:::

---

## Sources

- [Completing the Netflix Cloud Migration (Netflix, 2016)](https://about.netflix.com/en/news/completing-the-netflix-cloud-migration)
- Schedora beta plan from Bhanu's system design study notes and Schedora product spec.
