---
title: Sharding
summary: When even one big database can't hold or write all the data, sharding splits it across several databases by a key, such as expert id. It is powerful and hard, so it comes last.
---

## The problem

Replicas copy **all** the data everywhere, so total size and writes still hit one machine's limit.

**How it works:** split the data into pieces called shards, each on its own database. A **shard key**, like expert id, decides which shard a row lives in, and each query goes to that one shard.

```flow
{"title":"Routing by shard key","w":720,"h":300,"nodes":[
 {"id":"app","label":"Node server","x":80,"y":150,"w":120},
 {"id":"r","label":"Router: the expert id decides the shard","x":300,"y":150,"w":180,"h":70},
 {"id":"s1","label":"Shard 1: experts 0, 3, 6...","x":580,"y":50,"w":190},
 {"id":"s2","label":"Shard 2: experts 1, 4, 7...","x":580,"y":150,"w":190},
 {"id":"s3","label":"Shard 3: experts 2, 5, 8...","x":580,"y":250,"w":190}],
 "edges":[["app","r"],["r","s1"],["r","s2"],["r","s3"]],
 "steps":[
 {"text":"A booking for expert 7 arrives.","on":["app"],"edges":["app-r"]},
 {"text":"7 mod 3 = 1, so it goes to shard 2 and only shard 2.","on":["s2"],"edges":["r-s2"]},
 {"text":"Each shard holds a third of the data and takes a third of the writes.","on":["s1","s2","s3"]},
 {"text":"A viral expert lives on shard 3. Their followers all hit shard 3: a hot shard.","warn":["s3"],"warnEdges":["r-s3"]},
 {"text":"\"All bookings today\" now has to ask every shard and merge the answers.","on":["s1","s2","s3"],"edges":["r-s1","r-s2","r-s3"]}]}
```

---

## Trade-offs

- Questions across shards ("all bookings today") become slow and hard.
- Moving data when you add a shard is painful. With `id mod 3`, changing to `mod 4` moves most rows. (Consistent hashing helps; see that lesson.)
- A poor key makes a **hot shard**: one busy expert overloads one database.
- Much more complex to build and run.

**Choosing a key:** pick something almost every query includes, that spreads load evenly, and that keeps related data together (an expert and all their bookings).

**Use it when:** last, only after a bigger database, indexes, caching and replicas are no longer enough.

**Schedora takeaway:** not needed for the beta, but tying every table to an expert or workspace id keeps splitting by it possible later.

---

## In the real world

:::real Instagram: shard id inside every id
Instagram wrote about splitting its PostgreSQL data into thousands of logical shards spread across a few machines. Each photo id is 64 bits: a timestamp, the shard number and a sequence number. So the id alone tells the app which shard holds the photo, and ids still sort by time. (Simplified from Instagram's engineering blog, 2012.)
:::

:::real Discord: trillions of messages
Discord has described storing messages partitioned by channel and time bucket, so one channel's recent messages sit together. A very busy channel can still become a hot partition, one of the problems that pushed its migration from Cassandra to ScyllaDB. (Simplified from Discord's engineering blog, 2023.)
:::

---

## Check yourself

Why is booking date a poor shard key for Schedora?

:::answer Show the answer
All of today's bookings, which get most of the reads and writes, would land on one shard (a hot shard), while old dates sit idle. And showing one expert's calendar would need every shard. Expert id spreads load and keeps an expert's data together.
:::

---

## Practice problem

A chat app stores 50 billion messages. Most reads are "the latest 50 messages of one chat". Pick a shard key and explain how you would avoid one huge group chat overloading a shard.

:::answer Show the worked answer
- **Shard key: chat id** (plus a time bucket). Every read asks for one chat, so it hits one shard, and a chat's messages are stored together in time order.
- **Hot chats:** add the time bucket to the key, for example (chat id, week). A giant group's messages spread across many partitions over time, and the latest bucket stays small and fast.
- **Ids:** make message ids sortable by time (like Instagram's or Twitter's Snowflake ids) so "latest 50" is a simple range read.
:::

---

## Sources

- [Sharding and IDs at Instagram (Instagram Engineering)](https://instagram-engineering.com/sharding-ids-at-instagram-1cf5a71e5a5c)
- [How Discord Stores Trillions of Messages (Discord blog, 2023)](https://discord.com/blog/how-discord-stores-trillions-of-messages)
- Schedora example from Bhanu's system design study notes.
