---
title: Cloud storage with S3
summary: Amazon S3 stores files, called objects, in buckets, and serves them over the internet. It is designed to keep data extremely safe, scales without limit, and charges by size and storage class. Keeping buckets private is your job.
---

## Objects and buckets

- A **bucket** is a named container in one region, like `schedora-uploads`.
- An **object** is a file plus metadata, stored under a **key** like `experts/42/photo.jpg`. The slashes look like folders, but S3 is a flat list of keys.
- Objects can be up to 5 TB each, and a bucket can hold any number of them.

```bash
aws s3 cp photo.jpg s3://schedora-uploads/experts/42/photo.jpg
aws s3 ls s3://schedora-uploads/experts/42/
```

---

## Uploading the right way: pre-signed URLs

```flow
{"title":"Direct upload with a pre-signed URL","w":720,"h":260,"nodes":[
 {"id":"app","label":"Phone app","x":90,"y":130,"w":130},
 {"id":"api","label":"Your API","x":330,"y":50,"w":130},
 {"id":"s3","label":"S3 bucket (private)","x":600,"y":130,"w":170},
 {"id":"db","label":"Database: photo key","x":330,"y":220,"w":170}],
 "edges":[["app","api","1. may I upload?"],["api","app","2. signed URL","true"],["app","s3","3. upload file"],["api","db","4. save key"]],
 "steps":[
 {"text":"The app asks your API for permission to upload a photo.","on":["app","api"],"edges":["app-api"]},
 {"text":"The API checks who the user is, then creates a pre-signed URL: a link that allows one upload to one key for a few minutes.","on":["api"],"edges":["api-app"]},
 {"text":"The app uploads straight to S3. The big file never passes through your servers.","on":["s3"],"edges":["app-s3"]},
 {"text":"The API records the object's key in the database. The bucket stays private the whole time.","on":["db"],"edges":["api-db"]}]}
```

---

## Durability and storage classes

S3 Standard is **designed for 99.999999999% (eleven nines) durability** by storing data across several devices in at least three availability zones. That works out to this: store 10 million objects and you would expect to lose one about every 10,000 years. Durability (not losing data) is different from **availability** (being able to reach it right now), which is lower.

| Class | For | Trade-off |
|---|---|---|
| Standard | data used often | highest price per GB |
| Standard-IA (infrequent access) | backups you might need | cheaper storage, fee per read |
| Intelligent-Tiering | unknown patterns | moves objects between tiers for you |
| Glacier classes | archives | very cheap, slow or costly to read back |

**Lifecycle rules** move objects to cheaper classes as they age, or delete them, automatically.

---

## Keeping it private

:::warn The most common cloud mistake
Buckets left open to the public have exposed millions of records at many companies. AWS now turns on **Block Public Access** for new buckets by default. Keep it on unless the bucket truly serves public files, and even then prefer serving through CloudFront.
:::

- Keep Block Public Access on.
- Give access through IAM roles (next lesson), not by making objects public.
- Turn on **versioning**, so a deleted or overwritten file can be recovered.
- Data is encrypted at rest by default; use KMS keys when you need control over who can decrypt.

---

## In the real world

:::real Netflix and Airbnb
Netflix has described S3 as the backbone of its data platform, holding the huge tables its analytics run on, and Airbnb has written about storing its data lake on S3 too. Companies keep raw data in cheap, durable object storage and run many different tools over it. (Simplified from both companies' engineering blogs.)
:::

:::real Google Cloud and Azure have the same idea
Google Cloud Storage and Azure Blob Storage work the same way: buckets (or containers), objects, storage classes and signed URLs. Learn one and the others take an afternoon.
:::

---

## Practice problem

A course site stores lecture videos (2 TB, watched mostly in the first month) and student ID scans (private, kept 3 years for audits, rarely opened). Design the S3 setup.

:::answer Show the worked answer
**Two buckets,** because the access rules differ completely.

**Videos bucket:**
- Private bucket, served through **CloudFront** so students stream from nearby edges and S3 is not hit directly.
- Lifecycle rule: Standard for 30 days, then Standard-IA (or Intelligent-Tiering), since views drop after the first month.

**ID scans bucket:**
- Block Public Access on, versioning on, encryption with a KMS key that only the admin role can use.
- Uploads through pre-signed URLs; downloads only by staff through the API, logged.
- Lifecycle rule: move to a Glacier class after 90 days, delete after 3 years, matching the audit rule.
:::

---

## Sources

- [Data protection and durability in Amazon S3 (AWS docs)](https://docs.aws.amazon.com/AmazonS3/latest/userguide/DataDurability.html)
- [Amazon S3 storage classes (AWS)](https://aws.amazon.com/s3/storage-classes/)
- [Blocking public access to your Amazon S3 storage (AWS docs)](https://docs.aws.amazon.com/AmazonS3/latest/userguide/access-control-block-public-access.html)
- [Uploading objects with presigned URLs (AWS docs)](https://docs.aws.amazon.com/AmazonS3/latest/userguide/PresignedUrlUploadObject.html)
