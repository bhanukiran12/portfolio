---
title: What cloud computing is
summary: The cloud is someone else's data centres that you rent by the minute through an API. AWS groups them into regions and availability zones. You choose how much to manage yourself, and security is split between you and AWS.
---

## Renting instead of owning

Before the cloud, launching an app meant buying servers, waiting weeks for delivery, and paying for enough machines for your busiest day all year round.

The US standards body NIST defines cloud computing by five traits:

1. **On-demand self-service:** create resources yourself, in minutes, without calling anyone.
2. **Broad network access:** reach them over the internet.
3. **Resource pooling:** many customers share huge pools of hardware.
4. **Rapid elasticity:** grow and shrink with demand.
5. **Measured service:** pay for what you use.

---

## Where the cloud physically lives

```flow
{"title":"Regions and availability zones","w":720,"h":300,"nodes":[
 {"id":"r1","label":"Region: Mumbai (ap-south-1)","x":200,"y":50,"w":250},
 {"id":"a1","label":"Zone A: own power and network","x":90,"y":170,"w":160,"h":64},
 {"id":"a2","label":"Zone B","x":270,"y":170,"w":120},
 {"id":"a3","label":"Zone C","x":420,"y":170,"w":120},
 {"id":"r2","label":"Region: Hyderabad (ap-south-2)","x":600,"y":50,"w":220},
 {"id":"app","label":"Your app: copies in two zones","x":240,"y":275,"w":220,"h":44}],
 "edges":[["r1","a1"],["r1","a2"],["r1","a3"],["a1","app","",false],["a2","app","",false]],
 "steps":[
 {"text":"A region is a geographic area with several data centres. AWS has regions in Mumbai and Hyderabad, among many others.","on":["r1","r2"]},
 {"text":"Each region has several availability zones: separate data centres with their own power, cooling and network, connected by fast links.","on":["a1","a2","a3"],"edges":["r1-a1","r1-a2","r1-a3"]},
 {"text":"Run copies of your app in at least two zones. If one zone has a fire or power cut, the other keeps serving.","on":["app"],"edges":["a1-app","a2-app"]},
 {"text":"Pick the region close to your users for speed, and where the law says the data may live.","on":["r1"]}]}
```

---

## How much do you manage?

| Model | You manage | AWS example | Like |
|---|---|---|---|
| IaaS: infrastructure | the operating system and everything above | EC2 virtual servers | renting an empty flat |
| PaaS: platform | your code and data | Elastic Beanstalk, RDS | a furnished flat |
| Serverless | just functions and data | Lambda, DynamoDB | a hotel room |
| SaaS: software | only your settings | Gmail, Salesforce | eating at a restaurant |

---

## The shared responsibility model

```flow
{"title":"Who secures what","w":720,"h":220,"nodes":[
 {"id":"you","label":"You: your data, who can access it, your code, OS patches on EC2","x":360,"y":55,"w":420,"h":64},
 {"id":"aws","label":"AWS: buildings, hardware, the network, the virtualisation layer","x":360,"y":165,"w":420,"h":64}],
 "edges":[],
 "steps":[
 {"text":"AWS is responsible for security OF the cloud: the data centres, the hardware and the software that runs it.","on":["aws"]},
 {"text":"You are responsible for security IN the cloud: your data, your permissions, your settings. A public S3 bucket is your mistake, not AWS's.","on":["you"]}]}
```

Most cloud breaches in the news come from the customer's side: storage left public, keys pushed to GitHub, or permissions far wider than needed. The next two lessons are about exactly those.

---

## In the real world

:::real Netflix
Netflix moved its streaming service from its own data centres to AWS over seven years, finishing in early 2016. It wanted to add capacity in minutes instead of months and to run in several regions, so that one region failing would not stop people watching. (From Netflix's own announcement.)
:::

:::real Amazon
AWS grew out of Amazon's own need to run its shop at scale. Amazon has said its Prime Day sales run on AWS, adding huge capacity for a few days and giving it back afterwards, which is elasticity in practice. (From Amazon's public posts, simplified.)
:::

---

## Practice problem

A college fest website gets 100 visitors a day all year, and 200,000 on the two days of the fest. Compare buying servers with using the cloud, and sketch a cloud setup.

:::answer Show the worked answer
**Buying servers:** you must buy for 200,000 visitors, so the machines sit almost idle for 363 days. If you guess low, the site crashes during the fest.

**Cloud:** pay for a small setup all year, then scale up for two days.

**Sketch:**

1. Put the static pages and images on **S3** behind the **CloudFront** CDN. That alone handles most of the fest traffic cheaply.
2. Run the registration API on **Lambda** (or a small auto-scaling group of EC2 servers across two availability zones), so it grows with traffic and shrinks after.
3. Store registrations in a managed database such as **DynamoDB** or **RDS**.
4. Set a budget alert so a mistake cannot quietly run up a big bill.
:::

---

## Sources

- [The NIST Definition of Cloud Computing, SP 800-145 (NIST)](https://csrc.nist.gov/pubs/sp/800/145/final)
- [AWS Regions and Availability Zones (AWS)](https://aws.amazon.com/about-aws/global-infrastructure/regions_az/)
- [Shared Responsibility Model (AWS)](https://aws.amazon.com/compliance/shared-responsibility-model/)
- [Completing the Netflix Cloud Migration (Netflix, 2016)](https://about.netflix.com/en/news/completing-the-netflix-cloud-migration)
