---
title: "Security basics: CIA, threats and defence in depth"
summary: Security protects three things, confidentiality, integrity and availability. You decide what to protect by thinking about who might attack and how, then put several layers of defence in place, so one failure is not the end.
---

## What we protect: the CIA triad

| Goal | Means | Broken when |
|---|---|---|
| **Confidentiality** | only the right people can read it | a database of user emails leaks |
| **Integrity** | nobody can change it without being noticed | someone edits a payment amount in transit |
| **Availability** | it works when people need it | a flood of traffic takes the site down |

Every security decision protects one or more of these. Encryption mainly protects confidentiality, digital signatures protect integrity, and backups plus extra capacity protect availability.

---

## Threat modelling: think like the attacker, in four questions

1. **What are we building?** Draw the system and where data flows.
2. **What can go wrong?** For each box and arrow, ask how it could be misused.
3. **What will we do about it?** Fix, reduce, accept or transfer each risk.
4. **Did we do a good job?** Review after changes and after incidents.

A popular checklist for question 2 is **STRIDE**, from Microsoft: Spoofing (pretending to be someone), Tampering, Repudiation (denying an action), Information disclosure, Denial of service, Elevation of privilege.

---

## Defence in depth

```flow
{"title":"Layers of defence for a login page","w":720,"h":300,"nodes":[
 {"id":"att","label":"Attacker with a list of leaked passwords","x":100,"y":150,"w":180,"h":70},
 {"id":"rl","label":"Rate limiting","x":300,"y":60,"w":140},
 {"id":"mfa","label":"Multi-factor sign-in","x":300,"y":150,"w":160},
 {"id":"alert","label":"Alerts on unusual logins","x":300,"y":240,"w":180},
 {"id":"perm","label":"Least privilege inside the app","x":540,"y":150,"w":180,"h":64},
 {"id":"data","label":"Encrypted, backed-up data","x":640,"y":265,"w":150,"h":56}],
 "edges":[["att","rl"],["rl","mfa"],["mfa","perm"],["perm","data"],["mfa","alert"]],
 "steps":[
 {"text":"An attacker tries thousands of leaked email and password pairs (credential stuffing).","warn":["att"]},
 {"text":"Layer 1, rate limiting, slows them to a few tries a minute per account and address.","on":["rl"],"edges":["att-rl"]},
 {"text":"Layer 2: one password guessed right is not enough, because a second factor is required.","on":["mfa"],"edges":["rl-mfa"]},
 {"text":"Layer 3: a login from a new country at 3 AM triggers an alert and a check with the user.","on":["alert"],"edges":["mfa-alert"]},
 {"text":"Layer 4: even a stolen account can only reach that user's own data, never other users' or admin tools.","on":["perm","data"],"edges":["mfa-perm","perm-data"]}]}
```

No single layer is perfect. Together they turn one mistake into a near miss instead of a breach.

---

## In the real world

:::real Google: security keys ended phishing for its staff
Google reported that after requiring physical security keys for its more than 85,000 employees, it had no confirmed account takeovers from phishing on those accounts. A security key checks the real website's address before it answers, so a fake login page gets nothing useful. (Reported publicly by Google in 2018; this idea is behind today's passkeys.)
:::

:::real WhatsApp: encryption limits the damage
Because WhatsApp messages are end-to-end encrypted, even someone who broke into WhatsApp's message servers would find only scrambled bytes. That is defence in depth for confidentiality: the server is one layer, encryption on the phones is another. (From WhatsApp's public security whitepaper.)
:::

---

## A framework to organise it: NIST CSF

The US NIST Cybersecurity Framework 2.0 groups security work into six functions, a useful map for any organisation:

**Govern** (set the rules and roles) → **Identify** (know your assets and risks) → **Protect** (controls like MFA and encryption) → **Detect** (logs and alerts) → **Respond** (handle incidents) → **Recover** (restore and learn).

---

## Practice problem

A small coaching institute's student portal holds names, phone numbers, fee records and exam marks. Do a quick threat model: name two threats for each part of the CIA triad and one defence for each.

:::answer Show the worked answer
**Confidentiality**
- Threat: a student guesses another student's record id in the URL and sees their marks. Defence: check on the server that the record belongs to the signed-in user (access control).
- Threat: an admin's password is phished. Defence: MFA, ideally a passkey or security key, for all staff.

**Integrity**
- Threat: a student changes their own marks through a hidden form field. Defence: never trust values from the browser; only staff roles can update marks, and changes are logged.
- Threat: fee amounts altered in transit. Defence: HTTPS everywhere.

**Availability**
- Threat: the server fails on result day under heavy traffic. Defence: cache the results page and scale out, or host results as static files.
- Threat: ransomware encrypts the database. Defence: regular, tested backups stored separately from the main system.
:::

---

## Sources

- [The NIST Cybersecurity Framework 2.0 (NIST)](https://www.nist.gov/cyberframework)
- [Threat modeling (OWASP)](https://owasp.org/www-community/Threat_Modeling)
- [WhatsApp Encryption Overview, technical whitepaper (WhatsApp)](https://www.whatsapp.com/security/WhatsApp-Security-Whitepaper.pdf)
- [Google: Security Keys Neutralized Employee Phishing (KrebsOnSecurity, 2018)](https://krebsonsecurity.com/2018/07/google-security-keys-neutralized-employee-phishing/)
