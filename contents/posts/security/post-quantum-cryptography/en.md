---
title: "Post-Quantum Cryptography: Plan the Move"
description: "Somebody records your encrypted data today, and reads it in ten years. Which methods are affected, what is already switched on in your browser, and how to plan the change without panic."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [security, cryptography, planning, architecture]
draft: true
---

Somebody at an internet node records your encrypted connections. They cannot read them. They do not mind. They store them, and wait.

A sufficiently large quantum computer could break the methods with which two sides agree on a key today, and those with which we sign. It does not exist yet, and nobody knows when it will, or if at all. But data with a long life, such as medical records, contracts and state secrets, is already in danger **now**: collected today, read later. In English, this is called *harvest now, decrypt later*.

The good news: the replacement methods are finished, part of it already runs in your browser, and most of the work is not mathematics but **tidying up**.

## What is affected?

| | Examples | With a large quantum computer |
|---|---|---|
| **Agreeing on a key** | ECDH, X25519, RSA | **Broken.** Recorded data becomes readable |
| **Signing** | RSA, ECDSA, Ed25519 | **Broken.** Forgery from that day on |
| **Encrypting with a common key** | AES-256, ChaCha20 | Safe |
| **Hashing** | SHA-256, SHA-3 | Safe |
| **Passwords** (Argon2, bcrypt) | | Safe |

From the first two rows, an order follows: **agreeing on keys is urgent**, because what is recorded today is affected. Signatures only have to be changed **before** the computer exists, since nobody can forge something in the past. (With an exception: what is signed today and is to be believed in 15 years, such as the start program of a machine that cannot be updated later.)

## The new methods

In August 2024, NIST published three standards after a public competition of eight years:

| Standard | Name | For |
|---|---|---|
| FIPS 203 | **ML-KEM** | Agreeing on keys |
| FIPS 204 | **ML-DSA** | Signing, the usual choice |
| FIPS 205 | **SLH-DSA** | Signing, very careful, large and slow. A reserve |

Two more are on the way: Falcon (as FN-DSA) with smaller signatures, and HQC as a second method for keys, based on different mathematics. They were selected, but are not finished standards yet (as of December 2026).

They run on ordinary computers. And they are fast. What is different is the **size**:

| | Signature | Public key |
|---|---|---|
| ECDSA P-256 | about 71 bytes | 65 bytes |
| ML-DSA-65 | 3,309 bytes | 1,952 bytes |

That is 46 times as much. A website hardly notices it. A small sensor with a radio that sends 200 bytes per message does.

## It is already here

You can try it out. With OpenSSL from version 3.5 on:

```bash
echo | openssl s_client -connect www.cloudflare.com:443 -tls1_3 2>/dev/null | grep group
```

```text
Negotiated TLS1.3 group: X25519MLKEM768
```

The name says it: **X25519 and ML-KEM together** (*hybrid*). Both results flow into the key. If the new method has an unknown mistake, the old one still protects. If the old one falls, the new one protects. For the time of transition, this is the usual way for connections. Current browsers do this too, without anybody having noticed.

For your website, the first step may therefore be tiny: TLS 1.3, a current OpenSSL or a current load balancer, and look at whether the group is offered. Behind a large CDN, the part from the visitor to there is often done already. The part from **there to you** often is not.

## The dates

You do not need a crystal ball for these, as the authorities have set them. In the final report from October 2026 (IR 8547), NIST wrote:

```mermaid title="For systems that follow the US standards"
flowchart LR
  A["Today<br/>Begin the<br/>inventory"] --> B["End of 2030<br/>Sensitive US government<br/>systems: keys changed"] --> C["End of 2031<br/>The same:<br/>signatures"] --> D["After 2035<br/>RSA and elliptic curves<br/>no longer permitted"]
```

After 2030, today's methods count as *deprecated*, and after 2035 they are no longer allowed under these standards. Other countries have similar plans, some with earlier dates. If you sell to authorities, banks or hospitals, it will soon be in the questionnaires. And machines that you deliver today and that run for 15 years are already affected.

A simple calculation (by Michele Mosca) shows whether you are late: **how long must it stay secret + how long does the change take?** If the sum is larger than the time until such a computer, you should already have begun. Medical data for 20 years plus 4 years of change: then yes.

## The real work: where is cryptography?

Hardly any company knows. It is in places nobody thinks of:

- TLS: website, APIs, between services, to the database, to partners
- VPN, SSH, Wi-Fi
- Certificates and your own certificate authority
- Signatures: tokens (JWT), software, updates, documents, emails
- Encrypted files and backups, or more exactly, the keys that wrap their keys
- Hardware: chip cards, payment terminals, machines, cars
- And in **bought** products, of which you only know that they are "secure"

Make a list (some call it a *cryptographic bill of materials*). Four columns are enough at the beginning: where, what for, which method, **who can change it**. Tools can search code, certificates and network traffic. For bought products, one question to the maker: "When will you support ML-KEM and ML-DSA?" Put the question in every new contract from today on.

Then sort:

1. **First:** protects long-lived secrets **and** goes over foreign networks.
2. **Then:** things that are delivered now and cannot be updated later.
3. **Later:** signatures with a short life, such as tokens for ten minutes.
4. **Not at all:** AES-256 and SHA-256. Leave them alone.

## Being able to change

The most useful result of this work is not ML-KEM. It is that next time you can do it **in weeks instead of years**. Because there will be a next time. The property is called *crypto agility*:

- The method is in **one** place, in a library, and not spread out in 60 files.
- It is written down **next to** the data (algorithm and version of the key), and not assumed.
- Fields are large enough. Is there `signature VARCHAR(256)` anywhere?
- Old and new can be valid side by side for a time.
- Somebody has practised replacing it. ([Key Management](/en/security/key-management/))

> [!WARNING]
> Flexible does not mean that the other side may choose anything. If a token says "I was signed with method *none*", and your code believes this, you have a hole. The permitted methods are a short list on **your** side.

## What often breaks

- **Larger packets at the start of the connection.** Some old firewalls and load balancers cannot cope with it if the first message comes in two parts. Test it with real customers, in stages.
- **Limits for headers.** A JWT with ML-DSA is several kilobytes. Perhaps you need shorter tokens or another method for this.
- **Hardware modules** without support. Some can be updated, and others have to be replaced. Long delivery times.
- **Certificates.** For public websites, there are still hardly any with new signatures, because browsers and authorities are looking for ways to keep the size small. Wait here, there is no hurry.

## A plan for the next twelve months

1. **Month 1:** One person responsible. Switch on TLS 1.3 everywhere, turn off older versions.
2. **Months 1 to 3:** The list, begin with what is connected to the outside.
3. **Months 3 to 6:** Hybrid keys for the website and API. Measure, in stages.
4. **At the same time:** Ask the ten most important suppliers. A sentence in every new contract.
5. **Months 6 to 12:** VPN and connections between data centres. Move cryptography into one library.
6. **Then:** Look again once a year.

## What you should not do

- **Build your own implementation.** The methods are new, and small mistakes give away the key.
- **Buy "quantum-safe" boxes** without the names ML-KEM, ML-DSA or SLH-DSA on them. The term is not protected.
- **Panic.** Nobody will read your shop's traffic tomorrow. A missing second factor is a greater danger today. ([Security Risk](/en/security/security-risk/))

## Common mistakes

- **Waiting until the computer is there.** For what has been recorded, it is too late then.
- **Changing everything at once**, AES included.
- **Only looking at your own code**, and not at bought products.
- **Only the new method**, without the old one beside it, during the transition.
- **Finding out in production** that a field is too short.

## Summary

- Agreeing on keys and signing are affected. AES-256 and SHA-256 are not.
- Keys first, since traffic recorded today can be read later.
- ML-KEM, ML-DSA and SLH-DSA are finished standards. Hybrid key agreement already runs in browsers.
- The great work is finding out where cryptography is, and making it exchangeable.
- NIST plans to stop permitting today's methods after 2035, and sensitive US systems are due earlier.

## Check yourself

> [!QUESTION] Why is agreeing on keys more urgent than signing?
>
> - [ ] Because it is calculated more often
> - [x] Because connections recorded today can be decrypted later
> - [ ] Because signatures are not affected
>
> A forged signature only helps from the day on which one can forge it. But a secret that was recorded today is lost afterwards.

> [!QUESTION] What do you do with data encrypted with AES-256?
>
> - [x] Nothing, the method stays safe. But look at how the key is protected
> - [ ] Encrypt everything with ML-KEM
> - [ ] Delete it
>
> ML-KEM is made for agreeing on keys, and does not encrypt files. If the AES key was wrapped with RSA, this is the place to change.

> [!QUESTION] What does `X25519MLKEM768` mean?
>
> - [ ] A mistake in the configuration
> - [ ] A quantum computer is involved
> - [x] An old and a new method are combined, and both would have to be broken
>
> During the transition, this protects against mistakes in the new method too. It runs on perfectly normal computers.

> [!QUESTION] What takes the longest in most companies?
>
> - [ ] Calculating the new keys
> - [x] Finding out where cryptography is used everywhere, and being able to change it there
> - [ ] Learning the mathematics
>
> The libraries are finished. But in old systems, devices and bought products, nobody knows what is inside.

**Next:** back to a problem of today: a hundred customers in one system. [Secure Multi-Tenant Systems](/en/security/multi-tenant-systems/).

**Read more:** the [NIST project on post-quantum cryptography](https://csrc.nist.gov/projects/post-quantum-cryptography), with all the standards and the current state.
