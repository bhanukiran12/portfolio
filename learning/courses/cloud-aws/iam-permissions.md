---
title: Permissions with IAM
summary: IAM decides who can do what to which AWS resources. People and programs get identities, policies list what they may do, and AWS checks every request against them. Give each identity only what it needs, and prefer short-lived roles to long-lived keys.
---

## Who, what, which

Every AWS request answers three questions:

- **Who** is asking? A **user**, a **role**, or a service.
- **What** do they want to do? An **action**, like `s3:GetObject`.
- **Which** resource? An ARN, like `arn:aws:s3:::schedora-uploads/experts/*`.

A **policy** is a JSON document that allows or denies actions on resources.

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["s3:GetObject", "s3:PutObject"],
    "Resource": "arn:aws:s3:::schedora-uploads/experts/*"
  }]
}
```

---

## Users, groups and roles

| Identity | What it is | Use it for |
|---|---|---|
| Root user | the account owner, can do anything | only to set up the account, then lock away with MFA |
| IAM user | a long-lived identity with a password or access keys | rarely now; prefer single sign-on for people |
| Group | a set of users sharing policies | "developers", "billing" |
| Role | an identity anyone allowed can **assume** for a short time | servers, Lambda functions, other accounts, people via SSO |

:::tip Roles beat keys
A role hands out temporary credentials that expire, often within an hour. Access keys live until someone deletes them, and leaked keys pushed to public code repositories are a classic way accounts get abused. An EC2 server or Lambda function should use a role, never a key pasted into its code.
:::

---

## How AWS decides: allow or deny

```flow
{"title":"Policy evaluation, simplified","w":720,"h":300,"nodes":[
 {"id":"req","label":"Request: s3:DeleteObject","x":90,"y":150,"w":150},
 {"id":"deny","label":"Any explicit Deny?","x":290,"y":60,"w":160},
 {"id":"allow","label":"Any Allow that matches?","x":290,"y":240,"w":180},
 {"id":"no","label":"DENIED","x":600,"y":60,"w":120},
 {"id":"yes","label":"ALLOWED","x":600,"y":240,"w":120},
 {"id":"def","label":"Nothing matched: DENIED by default","x":560,"y":150,"w":220}],
 "edges":[["req","deny"],["deny","no","yes"],["deny","allow","no"],["allow","yes","yes"],["allow","def","no"]],
 "steps":[
 {"text":"Every request starts as denied. Nothing is allowed unless a policy says so.","on":["req"]},
 {"text":"First: does any policy explicitly deny this? An explicit Deny always wins, whatever else says.","on":["deny"],"edges":["req-deny"]},
 {"text":"If so, the request is denied. Full stop.","warn":["no"],"edges":["deny-no"]},
 {"text":"If not: does any policy allow this action on this resource?","on":["allow"],"edges":["deny-allow"]},
 {"text":"A matching Allow, and no Deny: allowed.","on":["yes"],"edges":["allow-yes"]},
 {"text":"No matching Allow: denied by default. Silence means no.","warn":["def"],"edges":["allow-def"]}]}
```

(The full logic also includes organisation-wide guardrails, permission boundaries and resource policies, but every one follows the same rule: explicit deny beats allow, and the default is deny.)

---

## Least privilege

Give each identity the **smallest set of permissions** it needs, on the narrowest resources, and nothing more.

| Too wide | Better |
|---|---|
| `"Action": "s3:*"` | `"Action": ["s3:GetObject"]` |
| `"Resource": "*"` | `"Resource": "arn:aws:s3:::schedora-uploads/experts/*"` |
| one admin user shared by the team | one role per job, assumed through single sign-on |

**Also:** turn on MFA for people, use IAM Access Analyzer to find unused or public access, and review permissions regularly.

---

## In the real world

:::real The Capital One breach, 2019
In 2019 an attacker stole data on about 100 million people in the US and 6 million in Canada from Capital One's AWS account. Public reports describe a misconfigured web firewall that could be tricked into fetching the server's temporary credentials, and a role attached to that server that had far more S3 access than it needed. Least privilege would have limited what those credentials could read. (Simplified from public reporting and court records; Capital One has published its own account.)
:::

:::real How large companies organise accounts
AWS recommends, and companies like Netflix have described, using many separate AWS accounts (per team or per environment) under one organisation, with guardrail policies that no one inside an account can override. A mistake in a test account then cannot touch production. (Simplified from AWS guidance and Netflix's tech blog.)
:::

---

## Practice problem

A Lambda function resizes photos: it reads originals from `uploads/` in bucket `media-prod` and writes thumbnails to `thumbs/` in the same bucket. Write a least-privilege policy for its role.

:::answer Show the worked answer
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::media-prod/uploads/*"
    },
    {
      "Effect": "Allow",
      "Action": "s3:PutObject",
      "Resource": "arn:aws:s3:::media-prod/thumbs/*"
    }
  ]
}
```

- Read only where it reads, write only where it writes.
- No `s3:DeleteObject`, no `s3:*`, no access to other buckets.
- The function gets these through its **execution role**, so there are no keys to leak. (It also needs permission to write its logs to CloudWatch, which AWS's basic Lambda execution policy provides.)
:::

---

## Sources

- [Security best practices in IAM (AWS docs)](https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html)
- [Policy evaluation logic (AWS docs)](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic.html)
- [Information on the Capital One cyber incident (Capital One)](https://www.capitalone.com/digital/facts2019/)
- [Shared Responsibility Model (AWS)](https://aws.amazon.com/compliance/shared-responsibility-model/)
