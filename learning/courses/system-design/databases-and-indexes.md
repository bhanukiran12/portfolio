---
title: Databases and indexes
summary: The database is where Schedora's bookings live, and it is usually the first thing to slow down. Move from a SQLite file to a shared Postgres server before running several app copies, wrap each booking in a transaction, and add indexes so lookups don't read every row.
---

## The problem

As data grows, two things hurt:

1. A database only one machine can use.
2. Lookups that read the whole table.

**Basics:** data sits in tables of rows and columns. A **transaction** makes a group of changes happen all together or not at all. That is what stops one slot being booked twice.

---

## SQLite or Postgres

```flow
{"title":"From a file to a shared server","w":720,"h":220,"nodes":[
 {"id":"a1","label":"App copy 1","x":80,"y":50,"w":120},
 {"id":"a2","label":"App copy 2","x":80,"y":170,"w":120},
 {"id":"lite","label":"SQLite: one file on one machine, one writer at a time","x":330,"y":50,"w":220,"h":70},
 {"id":"pg","label":"Postgres on Supabase: one server every copy shares","x":560,"y":170,"w":220,"h":70}],
 "edges":[["a1","lite"],["a2","lite","",true],["a1","pg"],["a2","pg"]],
 "steps":[
 {"text":"SQLite is a file inside your app. Simple and fast for one server.","on":["lite","a1"],"edges":["a1-lite"]},
 {"text":"A second app copy on another machine cannot reach that file at all.","warn":["a2"],"warnEdges":["a2-lite"]},
 {"text":"Postgres is a separate database server. Every app copy connects to it, and it handles many writers at once.","on":["pg"],"edges":["a1-pg","a2-pg"]}]}
```

---

## Indexes: the index at the back of a book

To find expert 42's bookings on Jan 10 without an index, the database reads **every row** of the bookings table. With an index on (expert, date) it jumps straight to the 3 matching rows.

```flow
{"title":"With and without an index","w":720,"h":230,"nodes":[
 {"id":"q1","label":"Find expert 42's bookings on Jan 10","x":110,"y":50,"w":200,"h":60},
 {"id":"scan","label":"No index: read all 2 million rows","x":420,"y":50,"w":220,"h":60},
 {"id":"q2","label":"Find expert 42's bookings on Jan 10","x":110,"y":170,"w":200,"h":60},
 {"id":"idx","label":"Index on (expert, date)","x":360,"y":170,"w":170,"h":60},
 {"id":"hit","label":"Jump to the 3 matching rows","x":610,"y":170,"w":180,"h":60}],
 "edges":[["q1","scan"],["q2","idx"],["idx","hit"]],
 "steps":[
 {"text":"Without an index the database checks every row. Slow, and slower every month as data grows.","warn":["scan"],"edges":["q1-scan"]},
 {"text":"An index is a sorted list of (expert, date) that points to rows.","on":["idx"],"edges":["q2-idx"]},
 {"text":"Sorted means it can binary search: about 21 steps for 2 million rows, instead of 2 million.","on":["hit"],"edges":["idx-hit"]}]}
```

**The cost:** extra disk, and every insert or update must update each index too. Index the columns you filter or sort by often (expert, start time, status), not everything.

```sql
CREATE INDEX bookings_expert_start ON bookings (expert_id, starts_at);

-- inside one transaction: check, then book
BEGIN;
SELECT 1 FROM bookings WHERE expert_id = 42 AND starts_at = '2027-01-10 10:00' FOR UPDATE;
INSERT INTO bookings (expert_id, starts_at, guest) VALUES (42, '2027-01-10 10:00', 'Asha');
COMMIT;
```

:::tip Let the database say no
Add a unique constraint on (expert_id, starts_at). Then even a bug in your code cannot create a double booking: the second insert fails.
:::

---

## In the real world

:::real Facebook and Instagram on relational databases
Facebook has said for years that MySQL stores much of its core data, sharded across many servers, with a caching layer called TAO in front for the social graph. Instagram described storing its data in sharded PostgreSQL. Big companies still rely on plain relational databases with good indexes. (Simplified from Facebook's TAO paper and Instagram's engineering blog; details change over time.)
:::

:::real Google: Spanner
Google built Spanner, a database spread across data centres around the world that still gives real transactions. It uses GPS and atomic clocks to keep time tight across machines. Most apps never need this, but it shows how much companies will invest to keep transactions. (Simplified from Google's public Spanner paper.)
:::

**Schedora takeaway:** move to Postgres before running a second server, index bookings by expert and start time, and wrap each booking in a transaction.

---

## Check yourself

Why does each extra index make saving a booking a little slower?

:::answer Show the answer
Every index is its own sorted structure. Saving a row means writing the row **and** inserting a new entry into every index on that table, keeping each one sorted. Five indexes means six writes. Reads get faster; writes pay for it.
:::

---

## Practice problem

An `orders` table has 50 million rows. This query takes 8 seconds:

`SELECT * FROM orders WHERE customer_id = 7 AND status = 'open' ORDER BY created_at DESC LIMIT 20;`

Which index would you add, and why that column order?

:::answer Show the worked answer
`CREATE INDEX ON orders (customer_id, status, created_at DESC);`

- **customer_id first:** it is an exact match that narrows 50 million rows to one customer's few hundred.
- **status next:** another exact match inside that customer.
- **created_at last:** inside that small group the rows are already in the order the query wants, so the database reads the first 20 and stops. No sort needed.

Rule of thumb: equality columns first, then the column you sort or range over. The query should drop from seconds to a few milliseconds.
:::

---

## Sources

- [TAO: Facebook's Distributed Data Store for the Social Graph (USENIX ATC 2013)](https://www.usenix.org/conference/atc13/technical-sessions/presentation/bronson)
- [Sharding and IDs at Instagram (Instagram Engineering)](https://instagram-engineering.com/sharding-ids-at-instagram-1cf5a71e5a5c)
- [Spanner: Google's Globally-Distributed Database (OSDI 2012)](https://www.usenix.org/conference/osdi12/technical-sessions/presentation/corbett)
- [PostgreSQL documentation: indexes](https://www.postgresql.org/docs/current/indexes.html)
