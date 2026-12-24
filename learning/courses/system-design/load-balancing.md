---
title: Load balancing
summary: Once Schedora runs several copies of its server, a load balancer gives visitors one address and hands each request to a healthy copy. A copy that stops answering is skipped, so visitors never notice. The catch is that servers must not remember users in their own memory.
---

## The problem

With several copies of the server, visitors still need **one** address, and something has to decide which copy handles each request.

```flow
{"title":"A load balancer in front of three servers","w":720,"h":300,"nodes":[
 {"id":"v","label":"Visitors","x":70,"y":150,"w":110},
 {"id":"lb","label":"Load balancer: picks a server for each request","x":270,"y":150,"w":190,"h":70},
 {"id":"s1","label":"Server 1","x":480,"y":50,"w":120},
 {"id":"s2","label":"Server 2","x":480,"y":150,"w":120},
 {"id":"s3","label":"Server 3","x":480,"y":250,"w":120},
 {"id":"db","label":"Postgres","x":650,"y":150,"w":100}],
 "edges":[["v","lb"],["lb","s1"],["lb","s2"],["lb","s3"],["s1","db"],["s2","db"],["s3","db"]],
 "steps":[
 {"text":"Every visitor uses the same address. The load balancer receives every request.","on":["lb"],"edges":["v-lb"]},
 {"text":"Round robin: request 1 goes to server 1...","on":["s1"],"edges":["v-lb","lb-s1"]},
 {"text":"...request 2 to server 2...","on":["s2"],"edges":["v-lb","lb-s2"]},
 {"text":"...request 3 to server 3, then back to server 1.","on":["s3"],"edges":["v-lb","lb-s3"]},
 {"text":"Health check: every few seconds the load balancer pings each server. Server 3 stops answering.","warn":["s3"],"warnEdges":["lb-s3"]},
 {"text":"Server 3 gets no more traffic. Servers 1 and 2 share the load, and visitors notice nothing.","on":["s1","s2"],"dim":["s3"],"edges":["v-lb","lb-s1","lb-s2"]}]}
```

---

## How it picks a server

- **Round robin:** take turns, 1, 2, 3, 1 again. Simple and fair when requests cost about the same.
- **Least connections:** pick the least busy server. Better when some requests are slow.
- **Hashing:** the same user (or the same key) always goes to the same server. Useful for caches.
- **Health checks:** ping each server every few seconds and stop sending to one that does not answer.

:::tip Layer 4 and layer 7
A layer 4 balancer looks only at addresses and ports, so it is very fast. A layer 7 balancer reads the HTTP request, so it can send `/api` to one group of servers and `/images` to another. Most cloud load balancers offer both.
:::

---

## The trap: servers that remember users

If a server keeps a user's login in its own memory, their next request may land on a different server, and they look logged out.

**Fixes, best first:**

1. Keep no state in the server. Put sessions in the database or a shared cache like Redis.
2. Use a signed cookie or token (such as a JWT) that any server can check.
3. Sticky sessions (the balancer always sends a user to the same server). This works, but a server dying still logs those users out, and load spreads unevenly.

**Schedora takeaway:** on Render, running more instances of one web service spreads traffic across them for you, so your job is making the Node server keep no state of its own.

---

## In the real world

:::real Google: Maglev
Google described Maglev, its own software load balancer, in a 2016 paper. Instead of special hardware boxes, ordinary servers balance traffic for services like Search and Gmail, and they use consistent hashing so a connection keeps going to the same backend even when balancers are added or removed. (Simplified from Google's public paper.)
:::

:::real Netflix: Zuul
Netflix built Zuul, an open-source gateway that sits in front of its many services. Every request from a phone or TV goes through it, and it routes, retries and sheds load when a service is struggling. (Simplified from Netflix's public tech blog.)
:::

---

## Check yourself

A user logs in, and their next click asks them to log in again. What went wrong?

:::answer Show the answer
The login was stored in one server's memory. The next click was sent by the load balancer to a different server, which knows nothing about it. Move sessions to a shared store (database or Redis) or use signed tokens so every server can recognise the user.
:::

---

## Practice problem

You run 4 servers behind a round-robin load balancer. Some requests (exporting a report) take 20 seconds; most take 50 ms. Users complain that the site is sometimes slow even though average CPU is low. Why, and what would you change?

:::answer Show the worked answer
Round robin ignores how busy a server is. A server stuck on two 20-second exports still gets every fourth fast request, and those wait behind the slow work. Two fixes:

1. Switch to **least connections**, so new requests avoid servers that are busy.
2. Better: move exports out of the request entirely. Put them on a **queue** with background workers and email or show the file when ready (see the queues lesson). Then every server only handles fast requests, and round robin works again.
:::

---

## Sources

- [Maglev: A Fast and Reliable Software Network Load Balancer (Google Research, NSDI 2016)](https://research.google/pubs/pub44824/)
- [Zuul, Netflix's gateway (Netflix on GitHub)](https://github.com/Netflix/zuul)
- [Elastic Load Balancing documentation (AWS)](https://docs.aws.amazon.com/elasticloadbalancing/)
