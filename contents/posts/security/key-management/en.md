---
title: "Key Management: Create, Store and Rotate Keys"
description: "The data is encrypted, and the key lies next to it. How a key protects other keys, why exchanging it does not mean encrypting 4 TB again, and what to do on the day one gets lost."
author: gorib-tech
date: 2026-12-27
level: advanced
tags: [security, encryption, architecture, keys]
draft: true
---

"All customer data is encrypted with AES-256." It sounds good, and is in the brochure. The key is in a configuration file on the same server. Whoever gets the data also gets the key. That is a safe with the key stuck in the door.

Encryption does not make the problem disappear. It makes it **smaller**: instead of protecting 4 TB, you now have to protect 32 bytes. But this only works if somebody really takes care of these 32 bytes: how do they come into being, where are they, who may use them, when are they replaced, and what if they are gone?

The basics of encrypting, hashing and signing are in [Encryption, Hashing and Signing](/en/security/encryption-hashing-signing/).

## The life of a key

```mermaid title="Most mistakes happen at the right-hand end"
flowchart LR
  A["Create"] --> B["Store"] --> C["Use"] --> D["Replace"] --> E["Withdraw"] --> F["Destroy"]
```

- **Create:** always by a cryptographic random generator, best inside the place where it will stay. Never from a password somebody thought up.
- **Store:** in a place that does not give it out.
- **Use:** one key for **one** purpose. The one for signing does not encrypt. Test and production never share one.
- **Replace** regularly, without anybody noticing.
- **Withdraw** at once, if it was stolen.
- **Destroy:** then everything encrypted with it is gone for ever. That can be a mistake, or on purpose.

For each key, there is a line in a list: purpose, owner, where, since when, next exchange. If you cannot write this list, you have found your first task.

## A key that never comes out

A *key management service* (KMS) in the cloud, or a special device (*HSM*), has a simple but strong rule: **the key never leaves it.** You send something there, and get it back encrypted or signed. Whoever breaks into your server can use the key as long as they are in there, but cannot **take it with them**. And every use is in a log that is not on this server.

## Envelope encryption

But you do not want to send 4 TB to the KMS. So there are two levels:

- A **data key** encrypts the data. It is created anew, for each customer, file or record.
- The **main key** in the KMS only encrypts the data keys.
- The encrypted data key is stored **next to** the data. It is worthless without the KMS.

```python title="envelope.py"
import os
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

class KeyService:
    """Stands for a KMS or HSM: the main keys never leave it."""
    def __init__(self): self.keys, self.current = {}, 0; self.rotate(); self.calls = 0
    def rotate(self): self.current += 1; self.keys[self.current] = AESGCM.generate_key(256)
    def wrap(self, data_key, context):
        self.calls += 1; nonce = os.urandom(12)
        return self.current, nonce + AESGCM(self.keys[self.current]).encrypt(nonce, data_key, context)
    def unwrap(self, version, wrapped, context):
        self.calls += 1
        return AESGCM(self.keys[version]).decrypt(wrapped[:12], wrapped[12:], context)

def encrypt(kms, plain, context):
    data_key, nonce = AESGCM.generate_key(256), os.urandom(12)
    version, wrapped = kms.wrap(data_key, context)
    return {"key_version": version, "wrapped_key": wrapped, "nonce": nonce,
            "data": AESGCM(data_key).encrypt(nonce, plain, context)}

def decrypt(kms, box, context):
    data_key = kms.unwrap(box["key_version"], box["wrapped_key"], context)
    return AESGCM(data_key).decrypt(box["nonce"], box["data"], context)

kms = KeyService()
box = encrypt(kms, b"IBAN BD12 3456", b"tenant:1")
print("back again:        ", decrypt(kms, box, b"tenant:1"))

kms.rotate()                                       # a new main key: the old data stays readable
data_key = kms.unwrap(box["key_version"], box["wrapped_key"], b"tenant:1")
before = box["data"]
box["key_version"], box["wrapped_key"] = kms.wrap(data_key, b"tenant:1")
print("after rotation:    ", "key version", box["key_version"], "| data unchanged:", box["data"] == before)

try: decrypt(kms, box, b"tenant:2")
except Exception as error: print("wrong tenant:      ", type(error).__name__)
```

```text
back again:         b'IBAN BD12 3456'
after rotation:     key version 2 | data unchanged: True
wrong tenant:       InvalidTag
```

(`KeyService` stands for a real KMS here. Never write your own for production.)

Look at the three lines of the output, since each one is a benefit:

1. It works.
2. **After an exchange of the main key, the data is unchanged.** Only the small data key was wrapped again: a few bytes instead of 4 TB.
3. With the wrong context, it fails. `tenant:1` is not secret, but is **bound** to the ciphertext. If somebody swaps records between customers, it is noticed. In a KMS, it is called *encryption context* or *additional authenticated data*.

This principle is in almost everything: encrypted disks, databases, object storage, backups.

## Who controls the key?

From convenient to strict:

| | Who can read it? | Effort |
|---|---|---|
| Provider manages everything | Provider and you | None |
| **Your key in the provider's KMS** | You decide, with rights and log | Small. The usual choice |
| Your key in an HSM only for you | The same, more proof | Medium |
| Key outside, with somebody else | Without you, the provider cannot do anything | High. If it is down, everything is down |
| Encrypted in the customer's browser | Only the customer | Very high. No search, no "forgot password" |

First ask **against whom** you want to protect yourself. Against a stolen disk, the first row is enough. Against an attacker who is already in your app, **none** of the first four helps: the app may decrypt, so the attacker may too. For this, you need fewer rights, separate services and limits on how many records can be decrypted in an hour.

That is the most common misunderstanding: "The database is encrypted", so SQL injection does no harm. It does. The database kindly decrypts for whoever asks.

## Rotate

Why replace a key that nobody has stolen? Because you do not **know** that nobody has stolen it. The exchange limits how much damage an unnoticed theft does. And it makes sure that you **can** do it on the day when it has to be quick.

So that it works without a failure, there is always a time in which **both** are valid:

1. Create the new key. All **readers** learn both.
2. **Writers** use the new one.
3. Wait until nothing old is needed any more, or re-encrypt it in the background.
4. Lock the old one, wait two weeks. Does anybody shout?
5. Destroy it.

For this, the **version** has to be stored with everything that is encrypted or signed (in tokens it is called `kid`, the *key id*). Forget this at the beginning, and you will regret it later.

How often? What is automatic: often. Certificates now live for a short time anyway, and the maximum duration for public ones is being shortened step by step to 47 days by 2029. By hand, nobody can do this any more. Main keys in the KMS: once a year, automatically. Everything that a person has seen: at once, when they leave.

### When it burns

A key has become public. Order:

1. **Lock it**, even if something breaks. Seconds count, because robots search public code all the time.
2. Create and distribute a new one.
3. In the log: what was done with it since when?
4. How did it get out? Close this way.
5. **Do not** just delete it from Git. It is in the history, and somebody has it already.

Practise this once with a harmless one. If replacing it takes a week, you have found a more important problem than the theft.

## Losing is as bad as stealing

If the main key is gone, **everything** is gone. No support in the world will help. So:

- Protect deletion: waiting time of 7 to 30 days, a second person, an alarm.
- Copy in a second region, or a sealed backup.
- With very important keys (such as the root of your own certificate authority), split them: five people each have a part, three are needed.
- **Backups:** are they encrypted with a key that also survives the disaster? Try it out, in a different account. ([Disaster Recovery](/en/cloud-devops/disaster-recovery/))

And on purpose: *crypto-shredding*. Every customer has their own data key. If they want to be deleted, you destroy this key, and their data is unreadable, in all backups too. An elegant solution for a difficult problem. ([Privacy by Design](/en/security/privacy-by-design/))

## Do not invent anything

- Use finished libraries with a **simple** interface (libsodium, Tink, the one from your cloud). The large libraries have a hundred switches, 90 of which are dangerous.
- AES-GCM or ChaCha20-Poly1305 for data. A nonce **never** twice with the same key. With new data keys for each record, this is easy to keep.
- Leave some space for change: write the algorithm next to it, so that you can replace it. It will soon be necessary, see [Post-Quantum Cryptography](/en/security/post-quantum-cryptography/).
- Compare secret values with a function that always takes the same time.

## Common mistakes

- **The key beside the data.**
- **One key for everything.**
- **No version** with the encrypted data.
- **Rotation that has never been tried.**
- **Deleting a key in order to "tidy up".**
- **Believing that encryption protects against attacks through the app.**

## Summary

- Encryption reduces the problem to a few bytes. These need a life plan.
- The main key stays in a KMS or HSM, and only wraps data keys. This makes exchanging it cheap.
- Bind context such as the customer to the ciphertext, and store the version of the key.
- Rotate automatically, with a time in which both are valid, and practise the emergency.
- A lost key is lost data. Protect it against deletion, and use this deliberately when customers want to be deleted.

## Check yourself

> [!QUESTION] The main key is exchanged. What has to be encrypted again with envelope encryption?
>
> - [ ] All the data
> - [x] Only the data keys
> - [ ] Nothing, never
>
> The data stays as it is. Only the small keys that were wrapped with the old main key are wrapped again.

> [!QUESTION] The database is encrypted on the disk. Does this help against SQL injection?
>
> - [x] No, the database decrypts for every query that the app sends
> - [ ] Yes, the attacker only sees noise
> - [ ] Yes, if it is AES-256
>
> It helps against a stolen disk. Whoever comes through the app uses the same permitted way as the app.

> [!QUESTION] A key was accidentally in a public repository. What comes first?
>
> - [ ] Delete the commit
> - [ ] Find out who it was
> - [x] Lock the key
>
> It counts as stolen from the first second. After deletion, it still exists in copies and in the history.

> [!QUESTION] Why bind `tenant:1` to the ciphertext?
>
> - [ ] So that it gets shorter
> - [x] So that a record that was swapped to another customer cannot be decrypted
> - [ ] So that the customer number stays secret
>
> The context is not secret, but must be the same when decrypting. A mix-up or manipulation is noticed immediately.

**Next:** a computer that does not exist yet could break some of these methods. [Post-Quantum Cryptography: Plan the Move](/en/security/post-quantum-cryptography/).

**Read more:** the [Key Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Key_Management_Cheat_Sheet.html) by OWASP.
