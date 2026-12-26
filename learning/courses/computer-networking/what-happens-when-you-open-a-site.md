---
title: What happens when you open a website
summary: You type www.google.com and press Enter. Your computer finds the server's address with DNS, opens a connection with TCP, secures it with TLS, asks for the page with HTTP, and gets the reply. Each step costs round trips, which is why speed depends so much on distance.
---

## The whole trip

```flow
{"title":"Opening https://www.google.com","w":720,"h":300,"nodes":[
 {"id":"you","label":"Your browser","x":80,"y":150,"w":130},
 {"id":"dns","label":"DNS resolver","x":330,"y":50,"w":140},
 {"id":"auth","label":"Root, .com and google.com name servers","x":600,"y":50,"w":200,"h":64},
 {"id":"edge","label":"Google's nearby server","x":470,"y":250,"w":180}],
 "edges":[["you","dns","1. address?"],["dns","auth","asks around"],["you","edge","2-4. connect, secure, ask"]],
 "steps":[
 {"text":"1. DNS: the browser asks a resolver for the IP address of www.google.com. If it is cached, this takes almost no time.","on":["you","dns"],"edges":["you-dns"]},
 {"text":"On a cache miss the resolver asks the root servers, then the .com servers, then Google's own name servers, and caches the answer.","on":["auth"],"edges":["dns-auth"]},
 {"text":"2. TCP: the browser opens a connection to that address with a three-way handshake. One round trip.","on":["edge"],"edges":["you-edge"]},
 {"text":"3. TLS: they agree on encryption keys and check the server's certificate. With TLS 1.3, one more round trip.","on":["edge"],"edges":["you-edge"]},
 {"text":"4. HTTP: the browser sends GET / and the server replies with the page. Then the browser fetches images, scripts and styles, often over the same connection.","on":["you","edge"],"edges":["you-edge"]}]}
```

---

## Step by step

**1. DNS: name to address.** Computers route by numbers, like `142.250.183.36`. DNS turns a name into one. Answers are cached by the browser, the operating system and the resolver, for as long as the record's time-to-live says.

**2. TCP: a reliable connection.** The three-way handshake (SYN, SYN-ACK, ACK) sets up a connection that delivers bytes in order and resends anything lost.

**3. TLS: a private connection.** The browser and server agree on keys, and the server proves who it is with a certificate signed by a trusted authority. After this, nobody in between can read or change the traffic.

**4. HTTP: the actual request.**

```text
GET / HTTP/1.1
Host: www.google.com
Accept: text/html

HTTP/1.1 200 OK
Content-Type: text/html; charset=UTF-8
...
```

---

## Why distance matters

A **round trip** (RTT) is the time for a message to go and the reply to come back. Light in fibre covers roughly 200 km per millisecond, so Hyderabad to a US server and back is well over 100 ms before any work happens.

| Step | Round trips (new connection) |
|---|---|
| DNS (uncached) | 1 or more |
| TCP handshake | 1 |
| TLS 1.3 handshake | 1 |
| HTTP request and first response | 1 |

Four round trips at 150 ms is 600 ms before the first byte of the page, which is why big companies put servers close to users.

---

## In the real world

:::real Google: servers near you and QUIC
When you open Google from India, you normally reach a Google server in or near India, not one in California, because Google runs edge locations around the world and its DNS answers point you to a nearby one. Google also designed QUIC, now HTTP/3, which combines the transport and encryption handshakes to save a round trip and copes better with lossy mobile networks. (From Google's QUIC paper at SIGCOMM 2017 and the IETF standard RFC 9000.)
:::

:::real Facebook's 2021 outage started with routing
On 4 October 2021, Facebook, Instagram and WhatsApp were unreachable for about six hours. Facebook's engineers explained that a maintenance command accidentally disconnected its backbone network; its DNS servers then withdrew their route announcements, so the rest of the internet could no longer find Facebook's addresses at all. DNS and routing are invisible until they fail. (From Facebook's engineering post on the outage.)
:::

---

## Practice problem

Users in Chennai say your app, hosted only in a US region, takes 2 seconds to load its first screen. List three changes that would cut that time, and what each saves.

:::answer Show the worked answer
1. **Serve static files from a CDN with Indian edge locations** (images, scripts, styles). Each round trip for those drops from ~200 ms to ~10 to 30 ms.
2. **Cut round trips on connection setup:** use TLS 1.3 and HTTP/2 or HTTP/3 (QUIC), and keep connections alive and reused. That saves one or two round trips per new connection.
3. **Bring the API closer:** run the API in a region in India (AWS Mumbai or Hyderabad), or at least cache common API responses at the edge. Every API call then saves most of the trans-Pacific round trip.

Also check DNS: a short time-to-live or a slow DNS provider adds a round trip on many visits.
:::

---

## Sources

- [What is DNS? (Cloudflare Learning Center)](https://www.cloudflare.com/learning/dns/what-is-dns/)
- [RFC 9293: Transmission Control Protocol (IETF)](https://www.rfc-editor.org/rfc/rfc9293)
- [RFC 8446: TLS 1.3 (IETF)](https://www.rfc-editor.org/rfc/rfc8446)
- [RFC 9000: QUIC (IETF)](https://www.rfc-editor.org/rfc/rfc9000)
- [The QUIC Transport Protocol: Design and Internet-Scale Deployment (Google, SIGCOMM 2017)](https://dl.acm.org/doi/10.1145/3098822.3098842)
- [More details about the October 4 outage (Engineering at Meta, 2021)](https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/)
