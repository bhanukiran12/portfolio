---
title: Queues and async work
summary: Some work is slow or depends on other companies' services, like confirmation emails and calendar sync. A queue lets Schedora save the booking, reply at once, and leave that work to background workers that retry when something fails.
---

## The problem

Slow or flaky work inside a request makes visitors wait, and one slow outside service can break the whole booking.

```flow
{"title":"With a queue","w":720,"h":300,"nodes":[
 {"id":"v","label":"Visitor books","x":70,"y":150,"w":120},
 {"id":"api","label":"Node server: saves the booking, replies right away","x":270,"y":150,"w":190,"h":70},
 {"id":"q","label":"Queue of jobs","x":480,"y":150,"w":130},
 {"id":"w","label":"Worker: does each job, retries on failure","x":480,"y":265,"w":190,"h":60},
 {"id":"ext","label":"Emails, Google Calendar, Flow steps","x":660,"y":50,"w":150,"h":70}],
 "edges":[["v","api"],["api","q","add job"],["q","w"],["w","ext"]],
 "steps":[
 {"text":"The visitor books. The server saves the booking in the database inside a transaction.","on":["api"],"edges":["v-api"]},
 {"text":"It adds 'send confirmation' and 'sync calendar' jobs to the queue, and replies 'Booked!' at once.","on":["q"],"edges":["api-q"]},
 {"text":"A worker takes a job off the queue in the background.","on":["w"],"edges":["q-w"]},
 {"text":"The email service is slow today. The job fails.","warn":["ext"],"warnEdges":["w-ext"]},
 {"text":"The worker waits a little and retries. The visitor never noticed any of it.","on":["w","ext"],"edges":["w-ext"]}]}
```

Without a queue, the visitor waits on every email and calendar call, and one slow call fails the whole booking.

---

## Trade-offs

- Results arrive a little later ("your confirmation email is on its way").
- A retried job can run twice, so make jobs **safe to repeat** (idempotent): never two emails for one booking.
- One more system to watch. Jobs that keep failing go to a **dead-letter queue** where a person can see them.

:::tip Making a job safe to repeat
Give each job a key, like `confirm-email:booking-981`. Before sending, check whether that key was already done; after sending, record it. A second run sees the record and does nothing.
:::

**Use it when** the visitor does not need the result right away, the work is slow, or it calls another company's service.

**Schedora takeaway:** send booking emails, calendar sync and Flow automations through a queue, so a slow email provider never stops a booking.

---

## In the real world

:::real Stripe: idempotency keys
Stripe's API lets you send an idempotency key with each payment request. If the network drops and you retry, Stripe recognises the key and does not charge the card twice. The same idea makes queue jobs safe to retry. (Simplified from Stripe's public engineering blog.)
:::

:::real LinkedIn: Kafka
LinkedIn built Kafka to move huge streams of events between systems, then open-sourced it. Today many companies use Kafka or a cloud queue such as Amazon SQS or Google Pub/Sub for exactly this "save now, process later" pattern. (From the Apache Kafka project's history, simplified.)
:::

---

## Check yourself

What should happen when the calendar sync job fails five times in a row?

:::answer Show the answer
Stop retrying it automatically (waiting longer between tries before that, called exponential backoff). Move it to a dead-letter queue, alert someone, and show the expert a clear message such as "Calendar sync is paused, reconnect Google Calendar". The booking itself stays saved.
:::

---

## Practice problem

A video app lets users upload a video, then makes 4 quality versions (240p to 1080p). Encoding takes 2 to 10 minutes. Design the upload flow so the app feels fast.

:::answer Show the worked answer
1. The phone uploads the original file straight to **object storage** (for example S3 with a pre-signed URL), not through the app server.
2. The server saves a "video: processing" row and puts **4 encode jobs** on a queue, one per quality. It replies at once: "Uploaded, processing".
3. A pool of **workers** picks up jobs in parallel. Add workers when the queue grows.
4. Each finished job saves its file and marks that quality ready. Jobs are keyed by (video, quality), so a retry overwrites instead of duplicating.
5. When all 4 are done, a final job notifies the user. The 240p version can go live first, so viewers can start watching sooner.
:::

---

## Sources

- [Designing robust and predictable APIs with idempotency (Stripe blog)](https://stripe.com/blog/idempotency)
- [Apache Kafka documentation](https://kafka.apache.org/documentation/)
- [Amazon SQS dead-letter queues (AWS docs)](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html)
