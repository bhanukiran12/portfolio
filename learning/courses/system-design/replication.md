---
title: Replication
summary: Replication keeps live copies of the database. One primary takes every write and copies each change to replicas, which answer reads. It spreads read traffic and survives a machine failing, but the copies run slightly behind.
---

## The problem

One database is a **single point of failure**, and at some point it cannot answer every read on its own.

**How it works:** keep live copies. The primary takes every write and streams each change to one or more replicas, which answer reads. If the primary dies, a replica is promoted to take its place.

```flow
{"title":"Primary and replicas","w":720,"h":300,"nodes":[
 {"id":"app","label":"Node servers","x":90,"y":150,"w":130},
 {"id":"p","label":"Primary: takes every write","x":360,"y":60,"w":180},
 {"id":"r1","label":"Replica 1: read-only copy","x":360,"y":240,"w":180},
 {"id":"r2","label":"Replica 2: a moment behind","x":620,"y":240,"w":180}],
 "edges":[["app","p","write"],["p","r1","copy"],["p","r2","copy"],["app","r1","read"]],
 "steps":[
 {"text":"A booking is a write, so it goes to the primary.","on":["p"],"edges":["app-p"]},
 {"text":"The primary streams the change to every replica, usually within milliseconds.","on":["r1","r2"],"edges":["p-r1","p-r2"]},
 {"text":"Reads, like showing an expert's page, go to a replica. The primary is free for writes.","on":["r1"],"edges":["app-r1"]},
 {"text":"Replication lag: replica 2 has not received the newest booking yet, so it still shows the slot as free.","warn":["r2"]},
 {"text":"If the primary dies, a replica is promoted and the app sends writes there instead.","warn":["p"],"on":["r1"]}]}
```

---

## Trade-offs

- **Replication lag:** replicas run a little behind, so a read just after a write can look out of date.
- More machines to pay for and watch.
- Every write still goes to the one primary, so this helps **reads**, not writes.

:::tip Read your own writes
After a user changes something, read their next page from the primary for a few seconds (or until the replica has caught up). Everyone else can keep reading replicas.
:::

**Synchronous or asynchronous?** Synchronous replication waits for a replica to confirm before the write succeeds: safer, slower. Asynchronous replies first: faster, but the newest writes can be lost if the primary dies at the wrong moment. Many setups use one synchronous replica and the rest asynchronous.

**Schedora takeaway:** serve expert pages and slot lists from replicas, but check and save bookings on the primary. One Postgres is likely enough for the beta.

---

## In the real world

:::real Amazon: Dynamo
Amazon's 2007 Dynamo paper describes a store behind its shopping cart that keeps several copies of each item on different machines and keeps accepting writes even when some copies cannot be reached. The cart might briefly show an old state, but "add to cart" never fails. It chose availability over always-fresh reads. (Simplified from the public paper.)
:::

:::real Every big database offers this
Amazon RDS, Google Cloud SQL and Supabase all let you add read replicas with a few clicks, because nearly every growing app reads far more than it writes.
:::

---

## Check yourself

A user books, refreshes, and their booking is missing. Which part of the diagram explains it?

:::answer Show the answer
Replication lag. The booking was written to the primary, but the refresh read from a replica that had not received the change yet. Read that user's own data from the primary right after a write.
:::

---

## Practice problem

A blog platform has 1,000 writes and 200,000 reads per second. One database handles about 50,000 reads per second. Design the database layer, and say what a reader sees just after an author publishes.

:::answer Show the worked answer
- Writes (1,000/s) fit easily on **one primary**.
- Reads need 200,000 ÷ 50,000 = 4 replicas at full load, so run **5 or 6** for headroom and to survive one failing. Put a cache in front too, since popular posts are read again and again.
- Just after publishing, a reader on a lagging replica may not see the post for a moment. That is fine for readers. The **author** should be sent to the primary for a short while, so they always see their own post right away.
:::

---

## Sources

- [Dynamo: Amazon's Highly Available Key-value Store (2007)](https://www.allthingsdistributed.com/2007/10/amazons_dynamo.html)
- [PostgreSQL documentation: high availability and replication](https://www.postgresql.org/docs/current/high-availability.html)
- Schedora example from Bhanu's system design study notes.
