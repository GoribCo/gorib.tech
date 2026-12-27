---
title: "HTTPS and TLS: How a Connection Stays Private"
description: "What the lock in the browser really promises, how two strangers agree on a secret, what a certificate proves, and how to never let one expire."
author: gorib-tech
date: 2026-12-27
level: beginner
tags: [https, tls, security, networking]
draft: true
---

You sit in a café and sign in to your bank. Your password goes through the café's Wi-Fi, then through several computers of companies you have never heard of. Why can none of them read it?

Because of the **s** in `https`. It stands for a protocol called **TLS** (Transport Layer Security; the old name is SSL). In this post you learn what it protects, what it does **not** protect, and how your own site gets it.

You need [How the Web Works](/en/networking/how-the-web-works/).

## Three promises

| Promise | Without it |
|---|---|
| **Private:** nobody on the way can read it | The café reads your password |
| **Unchanged:** nobody can change it unnoticed | Somebody puts advertising or a virus into the page |
| **Genuine:** you are talking to the owner of this name | A false Wi-Fi shows you a copy of the bank |

The third is just as important as the first. What good is a private conversation with a thief?

## How do two strangers agree on a secret?

To encrypt, both sides need the same key. But they have never met, and everybody can listen. How do they do it?

A picture with colours: you and I agree openly on yellow. Each of us secretly chooses a colour and mixes it with the yellow. We exchange the mixtures, and everybody may see them. Now each adds their own secret colour to the mixture of the other. Both of us get the **same** colour, and whoever only saw the mixtures cannot separate them again.

TLS does this with large numbers instead of colours. It is called a **key exchange**, and each connection gets new keys. If somebody records everything today and steals the key of the server next year, they still cannot read the old conversations.

```mermaid title="The beginning of a connection, simplified"
sequenceDiagram
  participant B as Browser
  participant S as Server
  B->>S: Hello, my mixture, what I can do
  S->>B: My mixture, my certificate, a signature
  B->>B: Is the certificate valid for this name?
  Note over B,S: Both now have the same key
  B->>S: GET /account (encrypted)
  S->>B: The page (encrypted)
```

This happens in one round trip, so you hardly notice it.

You can watch it:

```bash
openssl s_client -connect example.com:443 -servername example.com
```

```text
Negotiated TLS1.3 group: X25519MLKEM768
Verification: OK
New, TLSv1.3, Cipher is TLS_AES_256_GCM_SHA384
```

(Shortened.) The version is TLS 1.3, the current one. The strange name in the first line is the way of exchanging keys. The part `MLKEM` is new: it is made so that not even future quantum computers could calculate the key from a recording.

## What is a certificate?

The key exchange alone does not tell you **with whom** you are talking. For that there is the **certificate**, a small file that says: "This public key belongs to `example.com`." It is signed by a **certificate authority** (CA), an organisation that has checked this.

Your browser or system has a list of authorities that it trusts. It checks:

1. Is it signed by one of them, perhaps through one in between?
2. Is the **name** in it the one in the address bar?
3. Is it still **valid**?
4. Can the server prove that it has the matching private key?

If one of these is not right, you see the big warning.

```text
$ echo | openssl s_client -connect example.com:443 -servername example.com 2>/dev/null | openssl x509 -noout -subject -issuer -dates -ext subjectAltName
subject=CN=example.com
issuer=C=US, O=SSL Corporation, CN=Cloudflare TLS Issuing ECC CA 3
notBefore=Nov 24 23:48:34 2026 GMT
notAfter=Feb 22 23:53:08 2027 GMT
X509v3 Subject Alternative Name:
    DNS:example.com, DNS:*.example.com
```

It is valid for `example.com` and for everything directly below it, such as `www.example.com`.

And this is what it looks like when something is wrong:

```text
$ curl https://wrong.host.badssl.com
curl: (60) SSL: no alternative certificate subject name matches target hostname 'wrong.host.badssl.com'
$ curl https://self-signed.badssl.com
curl: (60) SSL certificate problem: self-signed certificate
```

The site [badssl.com](https://badssl.com/) has examples of all kinds of broken certificates, for trying out.

## What the lock does not say

This is the most common misunderstanding: **HTTPS does not mean that a site is honest.** It only says that you are really talking to the owner of this name, in private. The owner of `your-bank-login.example` can be a criminal with a perfectly valid certificate. So look at the **name**, not at the lock.

Also not hidden: which site you visit. Your provider can usually see the name or the address, but not which page or what you type.

And on the server, the data are readable again. HTTPS protects the way, not the storage.

## HTTPS for your own site

It costs nothing. [Let's Encrypt](https://letsencrypt.org/how-it-works/) gives certificates for free, and a program fetches and renews them.

| Where your site runs | What you do |
|---|---|
| A platform such as GitHub Pages or Render | Usually nothing, it is included |
| Your own server | A web server such as [Caddy](https://caddyserver.com/docs/), which does it by itself |
| nginx or Apache | [Certbot](https://certbot.eff.org/) or another ACME program |

With Caddy, this is the whole configuration:

```text title="Caddyfile"
shop.example {
  reverse_proxy 127.0.0.1:4000
}
```

How does the authority know that the name is yours? It gives the program a task: "Put this file at this address", or "Make this entry in the [DNS](/en/networking/dns/)". Only the owner can do that.

Then:

- **Send all visitors from `http` to `https`**, with a `301`.
- **Set `Strict-Transport-Security`** when everything works. This header tells the browser to use only HTTPS for this name from now on. Start with a short time, because you cannot take it back quickly.
- **Switch off old versions.** TLS 1.0 and 1.1 are no longer safe. Mozilla has a [generator](https://ssl-config.mozilla.org/) for good settings.

## Certificates expire, and faster than before

An expired certificate is one of the most embarrassing failures: everything works, and still nobody gets in.

The time is getting shorter. Certificates of Let's Encrypt were valid for 90 days for a long time. From 10 February 2027, it will be 64 days, and from 16 February 2028, 45 days ([announcement](https://letsencrypt.org/2025/12/02/from-90-to-45)). By 2029, all public authorities will have to be at 47 days or less. Nobody can do that by hand any more.

So:

1. **Renew automatically**, and not by a reminder in the calendar.
2. **Check from outside** whether it worked:

```bash
openssl x509 -in cert.pem -noout -checkend 604800
```

It says whether the certificate will still be valid in 604,800 seconds, that is 7 days. If not, the exit code is 1, and a [script](/en/operating-systems/shell-scripts/) can raise an alarm.

3. **Is the new one used?** Some programs fetch it, but the web server still has the old one in memory until it is reloaded.

## Inside your own network

"It is only internal" is not a reason for plain `http`. If somebody gets into the network, they can read everything. Connections to databases across several computers should be encrypted too, **and check the certificate**. An option such as `rejectUnauthorized: false` or `verify=False` switches off exactly the third promise. You then talk in private, but you do not know with whom.

## Common mistakes

- **Switching off the check because of an error message.** Find out what is wrong with the certificate.
- **Forgetting a name.** `www.shop.example` and `shop.example` are two names.
- **Mixed content:** the page comes over `https`, but loads a script over `http`. Browsers block it.
- **The private key in Git.** Then get a new certificate, and declare the old one invalid.
- **A wrong clock on a server.** Then even valid certificates seem expired or not valid yet.

## Summary

- TLS makes a connection private, unchanged and genuine.
- Both sides agree on a new key for each connection, although everybody can listen.
- A certificate connects a name with a key, signed by an authority.
- The lock says nothing about whether the owner is honest.
- Certificates live shorter and shorter: renew automatically, and check from outside.

## Check yourself

> [!QUESTION] A site has a valid certificate. What do you know?
>
> - [ ] That its owner is honest
> - [x] That you are connected to the owner of this name, and nobody is listening
> - [ ] That your data are stored safely there
>
> Criminals can get a certificate for their own names too. So always read the name in the address bar carefully.

> [!QUESTION] Somebody records your encrypted connections today, and steals the key of the server next year. Can they read them?
>
> - [ ] Yes, with this key everything can be read
> - [ ] Yes, but only the passwords
> - [x] No, because each connection had its own keys
>
> The key of the server is used to prove who it is, not to encrypt the data. The keys for that existed only during the connection.

> [!QUESTION] Your program cannot connect to an internal service: "self-signed certificate". What is the right way?
>
> - [x] Tell the program which authority or certificate it should trust
> - [ ] Switch off the check with `verify=False`
> - [ ] Use `http`, because it is internal
>
> Then it is private **and** checked. Without the check, anybody in the network could pretend to be this service.

> [!QUESTION] Why should you not renew certificates by hand?
>
> - [ ] It is not allowed
> - [x] They are valid for less and less time, and one day somebody forgets it
> - [ ] By hand, the encryption becomes weaker
>
> With 45 days, it would be your job about once a month, for each name. A program does not forget. A check from outside notices if it fails.

**Next:** you also want to work on a server without anybody listening: [SSH](/en/networking/ssh/).

**Read more:** [how Let's Encrypt works](https://letsencrypt.org/how-it-works/). The standard is [TLS 1.3, RFC 9846](https://www.rfc-editor.org/rfc/rfc9846.html), which replaced RFC 8446 in 2026.
