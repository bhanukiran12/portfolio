---
title: When one server isn't enough
summary: One server can only do so much. When a 7 PM spike pushes it past its limit, you can make the server bigger (scale up) or run more copies (scale out). Scaling up is quickest; scaling out lets you keep growing, and it needs a shared database.
---

## Today's problem: Schedora at 7 PM

An expert shares their Schedora booking link with 50,000 Instagram followers. Thousands open it in the same minute. Every request lands on **one** Node server on Render, it reaches 100% CPU, and booking pages time out.

```flow
{"title":"Schedora at 7 PM","w":720,"h":200,"nodes":[
 {"id":"v","label":"Visitors","x":80,"y":100,"w":120},
 {"id":"web","label":"Booking page on Vercel","x":270,"y":100},
 {"id":"api","label":"One Node server on Render","x":470,"y":100,"w":160},
 {"id":"db","label":"SQLite file","x":650,"y":100,"w":110}],
 "edges":[["v","web"],["web","api"],["api","db"]],
 "steps":[
 {"text":"A normal evening: a few requests a second, the one server keeps up easily.","on":["api"],"edges":["v-web","web-api","api-db"]},
 {"text":"7 PM: thousands of visitors at once. Every request goes to the same server.","on":["v"],"edges":["v-web","web-api"]},
 {"text":"Requests arrive faster than the server finishes them, so they queue up. CPU sits at 100%.","warn":["api"],"warnEdges":["web-api"]},
 {"text":"Pages slow down, then time out. People who wanted to book leave.","warn":["api","v"]}]}
```

---

## How to tell it is happening

- CPU or memory stays near 100%.
- Response times climb as traffic climbs.
- Timeouts and errors appear at peaks, like 7 PM, and vanish at night.

A server is like a ticket counter with one clerk. If people arrive faster than the clerk serves them, the line only grows, however patient everyone is.

---

## Two ways out

```flow
{"title":"Scale up or scale out","w":720,"h":300,"nodes":[
 {"id":"v1","label":"Visitors","x":70,"y":60,"w":110},
 {"id":"big","label":"One bigger server: more CPU and memory","x":330,"y":60,"w":220},
 {"id":"f1","label":"SQLite file","x":610,"y":60,"w":130},
 {"id":"v2","label":"Visitors","x":70,"y":200,"w":110},
 {"id":"s1","label":"Copy 1","x":280,"y":150,"w":110,"h":44},
 {"id":"s2","label":"Copy 2","x":280,"y":205,"w":110,"h":44},
 {"id":"s3","label":"Copy 3","x":280,"y":260,"w":110,"h":44},
 {"id":"pg","label":"Shared database (Postgres)","x":560,"y":205,"w":180}],
 "edges":[["v1","big"],["big","f1"],["v2","s1"],["v2","s2"],["v2","s3"],["s1","pg"],["s2","pg"],["s3","pg"]],
 "steps":[
 {"text":"Scale up (vertical): move to a bigger machine. Quick, and no code changes.","on":["big"],"edges":["v1-big","big-f1"]},
 {"text":"But a bigger machine has a ceiling, costs more per unit, and is still one machine that can fail.","warn":["big"]},
 {"text":"Scale out (horizontal): run several copies and split the traffic. Almost no ceiling, and one copy dying does not take the site down.","on":["s1","s2","s3"],"edges":["v2-s1","v2-s2","v2-s3"]},
 {"text":"The catch: copies cannot each keep data on their own disk. They must share one database.","on":["pg"],"edges":["s1-pg","s2-pg","s3-pg"]}]}
```

| | Scale up | Scale out |
|---|---|---|
| How | bigger machine | more machines |
| Speed to do it | minutes | needs design work |
| Limit | the biggest machine you can rent | very high |
| One failure | takes the site down | the others keep going |

---

## Use it when

Scale up first while it is cheap. Scale out when you hit the ceiling, or when you need to stay up if one machine fails.

**Schedora takeaway:** a bigger Render instance buys time for launch. Scaling out needs Postgres instead of the SQLite file, because copies cannot share one file.

:::real How Google thought about this
Google's early search ran on racks of cheap, ordinary PCs instead of a few expensive big servers, and its software was built to expect machines to fail. That is scale-out thinking: many small copies, with failure treated as normal. (From Google's public papers on its early cluster design, simplified.)
:::

:::real WhatsApp went the other way for a long time
WhatsApp famously served huge numbers of users with a very small team and relatively few, powerful servers running Erlang, a language built for millions of light connections on one machine. In 2012 its engineers wrote about holding over 2 million connections on a single server. Scale up can go a long way when the software is efficient. (From WhatsApp's public engineering blog, simplified and dated.)
:::

---

## Check yourself

Why can't three copies of the server each keep their own SQLite file?

:::answer Show the answer
Each copy would have its own private list of bookings. A visitor who books on copy 1 and then lands on copy 2 would not see their booking, and two people could book the same slot on two different copies. All copies must read and write **one** shared database.
:::

---

## Practice problem

A photo-sharing site runs on one server. On normal days CPU is at 40%. During a festival weekend traffic is 4 times higher. The team has two days. What do you do now, and what do you plan for next month?

:::answer Show the worked answer
**Now (two days):** scale up. 40% × 4 = 160% of today's machine, so move to a machine with at least twice the CPU, ideally more for headroom (aim for under 70% at peak). It needs no code changes, so it is safe on a deadline.

**Next month:** prepare to scale out. Move any data kept on the server's own disk (uploaded photos, sessions) to shared places: photos to object storage such as Amazon S3, sessions to the database or a shared cache. Then put a load balancer in front of two or more copies (next lesson), so one copy failing does not take the site down.
:::

---

## Sources

- [Web Search for a Planet: The Google Cluster Architecture (Google Research, 2003)](https://doi.org/10.1109/MM.2003.1196112)
- [1 million is so 2011 (WhatsApp blog, 2012)](https://blog.whatsapp.com/1-million-is-so-2011)
- Schedora example from Bhanu's system design study notes.
