---
title: "Case study: how WhatsApp delivers a message"
summary: When you send a WhatsApp message, your phone and your friend's phone each keep a connection open to WhatsApp's servers. The server stores the encrypted message only until it is delivered. Here is that path, the ticks, and why the server cannot read the message.
---

## The goal

Deliver billions of short messages a day, fast, to phones that are often offline, without the company being able to read them.

**Requirements a designer would write down:**

- Messages arrive in order, quickly, even on slow mobile networks.
- If the receiver is offline, deliver when they come back.
- The sender sees status: sent, delivered, read.
- Only the two phones can read the message (end-to-end encryption).

:::note What this lesson is
A simplified illustration built from WhatsApp's public posts and its security whitepaper. It is not WhatsApp's full internal design, and details change over time.
:::

---

## The path of one message

```flow
{"title":"Store and forward","w":720,"h":300,"nodes":[
 {"id":"a","label":"Asha's phone","x":80,"y":150,"w":130},
 {"id":"g1","label":"Connection server","x":280,"y":60,"w":150},
 {"id":"store","label":"Offline message store","x":360,"y":250,"w":170},
 {"id":"g2","label":"Connection server","x":470,"y":60,"w":150},
 {"id":"b","label":"Ravi's phone","x":650,"y":150,"w":130}],
 "edges":[["a","g1","encrypted"],["g1","g2","route"],["g2","b","push"],["g1","store","Ravi offline"],["store","g2","Ravi back"],["b","a","receipts","true"]],
 "steps":[
 {"text":"Asha's phone keeps one long-lived connection open to a WhatsApp server. It encrypts the message on the phone, then sends it.","on":["a","g1"],"edges":["a-g1"]},
 {"text":"The server confirms it received the message. Asha sees one grey tick: sent.","on":["g1"],"subs":{"a":"✓ sent"}},
 {"text":"If Ravi is online, the message is routed to the server holding Ravi's connection and pushed straight down it.","on":["g2","b"],"edges":["g1-g2","g2-b"]},
 {"text":"Ravi's phone acknowledges. Asha sees two grey ticks: delivered. The server deletes its copy.","on":["b"],"edges":["b-a"],"subs":{"a":"✓✓ delivered"}},
 {"text":"If Ravi's phone is off, the encrypted message waits in the offline store instead.","warn":["b"],"on":["store"],"edges":["g1-store"]},
 {"text":"When Ravi reconnects, waiting messages are delivered, then removed from the server.","on":["store","g2","b"],"edges":["store-g2","g2-b"]},
 {"text":"When Ravi opens the chat, his phone sends a read receipt. The ticks turn blue.","on":["b","a"],"edges":["b-a"],"subs":{"a":"✓✓ read (blue)"}}]}
```

---

## Why a persistent connection

Opening a new connection for every message costs extra round trips and battery. Instead each phone keeps one connection open, and messages and receipts flow both ways over it. The server can **push** a message the moment it arrives, rather than the phone asking "anything new?" every few seconds.

This means each server must hold a very large number of mostly idle connections at once. WhatsApp's early servers were written in **Erlang**, a language from telephone switching built for exactly that: millions of tiny, isolated processes on one machine. In 2012 WhatsApp's engineers wrote that one server held more than 2 million connections.

---

## End-to-end encryption

Since 2016 WhatsApp has used the **Signal Protocol** for end-to-end encryption:

- Each phone has its own keys. Private keys never leave the phone.
- The sender encrypts on the phone with a key only the receiver's phone can use.
- Keys change as the conversation goes on (the "double ratchet"), so stealing one key does not reveal past or future messages.
- The server only passes encrypted bytes along. It can see that a message went from Asha to Ravi, but not what it says.

```flow
{"title":"Who can read what","w":720,"h":160,"nodes":[
 {"id":"a","label":"Asha: encrypts","x":90,"y":80,"w":140},
 {"id":"s","label":"WhatsApp server: sees only scrambled bytes","x":360,"y":80,"w":230,"h":64},
 {"id":"b","label":"Ravi: decrypts","x":630,"y":80,"w":140}],
 "edges":[["a","s"],["s","b"]],
 "steps":[
 {"text":"Plain text exists only on Asha's phone...","on":["a"]},
 {"text":"...the server relays bytes it has no key for...","dim":["s"],"edges":["a-s","s-b"]},
 {"text":"...and only Ravi's phone can turn them back into the message.","on":["b"]}]}
```

---

## Group chats

Sending one copy per member would mean encrypting a message 200 times for a 200-person group. Instead, the sender's phone shares a **sender key** with each member once (through the one-to-one encrypted channel). After that, each group message is encrypted once and the server fans the same encrypted copy out to every member. The server still cannot read it.

---

## Design ideas to take away

| Idea | From this lesson | Where else you see it |
|---|---|---|
| Persistent connections and push | one open connection per phone | live sports scores, Slack, ride-hailing apps |
| Store and forward | keep a message only until delivered | email servers, IoT devices |
| Acknowledgements as state | ticks come from receipts | payment status, order tracking |
| Fan-out | one encrypted copy sent to many | social feeds, notifications |
| Encrypt at the edges | server relays what it cannot read | password managers, Signal |

---

## Practice problem

Design "last seen" for a chat app with 500 million daily users. Every phone that comes online or goes offline changes its status. How do you avoid flooding the system?

:::answer Show the worked answer
1. **Status lives with the connection.** The server holding a user's connection knows when they connect or disconnect. Keep the status in a fast in-memory store (for example Redis) as `user → online` or `user → last seen time`.
2. **Do not broadcast every change.** 500 million users going on and off would mean billions of updates to all their contacts. Instead, **pull on demand**: a phone asks for a contact's status only when that chat is open on screen, and subscribes only while it stays open.
3. **Batch and round.** Record "last seen" at most every minute or so per user, not on every flicker of a mobile connection.
4. **Respect privacy settings** at read time: the server checks whether the viewer is allowed to see it before answering.

Cost: a small read when a chat opens, instead of a firehose of pushes.
:::

---

## Sources

- [1 million is so 2011 (WhatsApp blog, 2012)](https://blog.whatsapp.com/1-million-is-so-2011)
- [WhatsApp Encryption Overview, technical whitepaper (WhatsApp)](https://www.whatsapp.com/security/WhatsApp-Security-Whitepaper.pdf)
- [Signal Protocol documentation (Signal)](https://signal.org/docs/)
- [Erlang/OTP documentation](https://www.erlang.org/doc/)
