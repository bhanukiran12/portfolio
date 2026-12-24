---
title: Caching
summary: Most Schedora visitors ask the same questions, like who this expert is and which slots are free. A cache keeps a copy of recent answers somewhere faster than the database, so repeat requests skip the slow part. The cost is that a copy can go out of date.
---

## The problem

The same questions get asked again and again: an expert's profile, their open slots. Asking the database every time wastes work and adds waiting.

**The idea:** keep a copy of recent answers somewhere faster.

- **CDN:** copies of page files (HTML, JavaScript, images) on servers near each visitor.
- **App cache (like Redis or Memcached):** answers kept in memory, next to your servers.

---

## Hit and miss

```flow
{"title":"Cache-aside reads","w":720,"h":300,"nodes":[
 {"id":"v","label":"Visitors","x":70,"y":150,"w":110},
 {"id":"cdn","label":"Vercel's CDN: page files near each visitor","x":250,"y":150,"w":170,"h":70},
 {"id":"api","label":"Node server on Render","x":440,"y":150,"w":150},
 {"id":"cache","label":"Cache (Redis): fast, in memory","x":630,"y":60,"w":150},
 {"id":"db","label":"Postgres: slower, the source of truth","x":630,"y":240,"w":150,"h":70}],
 "edges":[["v","cdn"],["cdn","api"],["api","cache"],["api","db"]],
 "steps":[
 {"text":"The page itself comes from the CDN, from a server close to the visitor. The database is never touched for it.","on":["cdn"],"edges":["v-cdn"]},
 {"text":"The page asks the API for the expert's open slots.","on":["api"],"edges":["cdn-api"]},
 {"text":"Check the cache first. A hit returns in about a millisecond.","on":["cache"],"edges":["api-cache"]},
 {"text":"A miss: nothing in the cache, or the copy expired.","warn":["cache"]},
 {"text":"Ask the database (tens of milliseconds), then save a copy in the cache for the next visitor.","on":["db","cache"],"edges":["api-db","api-cache"]}]}
```

This pattern is called **cache-aside**: the app checks the cache, and on a miss reads the database and fills the cache itself.

---

## When the copy goes stale

The copy can go out of date. A slot gets booked, but the cache still says it is free.

| Strategy | How | Good for |
|---|---|---|
| Expiry (TTL) | each copy lives for N seconds | data where a few seconds old is fine |
| Delete on write | when data changes, delete its cache entry | profiles, settings |
| Write-through | write to the cache and the database together | data read right after it is written |

:::warn The two famous hard problems
There is an old joke that the two hardest things in computing are cache invalidation and naming things. Stale-cache bugs are confusing because two people see two different answers at the same moment.
:::

**Schedora takeaway:** cache an expert's public page and slot list for a few seconds, but always check the database at the moment of booking, so no slot is booked twice.

---

## In the real world

:::real Facebook: Memcache at enormous scale
In a 2013 paper, Facebook described running Memcached across thousands of servers in front of MySQL, serving billions of requests per second. One problem they solved: when a popular entry expires, thousands of servers miss at once and flood the database (a "thundering herd"). They hand out a short "lease" so only one server refills the entry while the others wait briefly. (Simplified from the public paper "Scaling Memcache at Facebook".)
:::

:::real Netflix: EVCache
Netflix built EVCache, a Memcached-based cache that keeps copies in several AWS zones, so a show's details and your viewing history load quickly even if one zone has problems. (Simplified from Netflix's public tech blog.)
:::

---

## Check yourself

Which Schedora data should never come from the cache?

:::answer Show the answer
The final check that a slot is still free, at the moment of booking. That check must read the database inside a transaction. Showing a slightly old slot list is fine; confirming a booking from an old copy could book one slot twice.
:::

---

## Practice problem

A news site's home page is built from the database on every request and takes 300 ms. It gets 2,000 requests a second and changes about once a minute. Design the caching, and say what happens when a big story breaks.

:::answer Show the worked answer
1. **Cache the whole page** at the CDN with a short expiry, say 30 to 60 seconds. Nearly every request is now served from the edge, and the origin builds the page about once a minute instead of 2,000 times a second.
2. **Protect the origin on expiry:** serve the old copy while one request rebuilds it ("stale-while-revalidate"), so expiry never sends 2,000 requests at once to the database.
3. **Breaking story:** when an editor publishes, actively **purge** the home page from the CDN so the new version appears within seconds instead of waiting for expiry.

Result: from 2,000 database page builds a second to about one a minute, with fresh news when it matters.
:::

---

## Sources

- [Scaling Memcache at Facebook (USENIX NSDI 2013)](https://www.usenix.org/conference/nsdi13/technical-sessions/presentation/nishtala)
- [EVCache, Netflix's distributed cache (Netflix on GitHub)](https://github.com/Netflix/EVCache)
- [HTTP caching, RFC 9111 (IETF)](https://www.rfc-editor.org/rfc/rfc9111)
