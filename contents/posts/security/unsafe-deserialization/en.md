---
title: "Unsafe Deserialization and Parser Bugs"
description: "Loading a file should not run a program. With some formats, it does. Also: one JSON key that makes everybody an admin, a file that grows a thousandfold, and a pattern that stops the server."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [security, deserialization, python, javascript]
draft: true
---

You save an object into a file, and load it again later. It cannot get more harmless. Until somebody else provides the file:

```python title="unsafe.py"
import pickle

class Harmless:
    def __reduce__(self):
        return (print, ("this ran while LOADING",))     # an attacker would take os.system

data = pickle.dumps(Harmless())
pickle.loads(data)
```

```text
this ran while LOADING
```

Nobody called the object. Nobody used it. **Loading alone** ran the program. In our example, it prints a sentence. In an attack, it would be a command on your server.

Everything that your program reads from outside passes through a **parser**: JSON, YAML, XML, pictures, archives, patterns. This post shows five ways in which that goes wrong, and always the same way out.

You need some [Python](/en/programming/python-basics/) or [JavaScript](/en/programming/javascript-basics/).

## 1. Formats that contain more than data

*Serialising* means turning an object into a text or bytes. *Deserialising* is the way back. There are two kinds of formats:

| Only data | Data and types, objects, code |
|---|---|
| JSON, CSV, Protobuf, Parquet | Python `pickle`, Java `ObjectInputStream`, PHP `unserialize`, Ruby `Marshal`, .NET `BinaryFormatter` |

The second kind says in the file: "Create an object of **this** class, and call **that**." Whoever writes the file therefore decides what happens in your program.

There is no safe way to load such a file from a stranger. **Take a format that contains only data.** The documentation of `pickle` says the same in a red box.

Where does it hide?

- **Models for machine learning:** many files with the ending `.pt`, `.pkl` or `.joblib` are pickle. Loading a model from the internet means running a program. Take `safetensors`, or in PyTorch `weights_only=True` (the default in new versions).
- **Sessions and cookies** that contain a serialised object.
- **Caches and queues:** if somebody can write into your Redis, and your worker reads pickle from there, it runs their code.
- **YAML:** in Python, `yaml.unsafe_load` can create objects.

```text
yaml.safe_load('!!python/object/apply:builtins.print ["hello"]')
→ could not determine a constructor for the tag …          (good)

yaml.unsafe_load('!!python/object/apply:builtins.print ["ran while loading"]')
→ ran while loading                                         (bad)
```

If you really must use such a format between your own programs, then **sign** the data (HMAC), and check the signature **before** loading.

## 2. JSON, and yet: `__proto__`

JSON contains only data. But what your code does with it can still go wrong. Here somebody merges the settings of a user into an object:

```js title="pollute.js"
function merge(target, source) {
  for (const key in source) {
    if (typeof source[key] === 'object' && source[key]) merge(target[key] ??= {}, source[key])
    else target[key] = source[key]
  }
  return target
}

merge({}, JSON.parse('{"theme":"dark","__proto__":{"isAdmin":true}}'))

const someoneElse = { name: 'Amina' }
console.log(someoneElse.isAdmin)      // true !
```

`__proto__` leads to the common ancestor of **all** objects. From now on, everybody in this process is an admin, until it is restarted. This is called *prototype pollution*.

The remedy is a list of what is allowed, before anything is merged:

```js
const Settings = z.strictObject({ theme: z.enum(['dark', 'light']).optional() })
Settings.parse(input)      // Unrecognized key: "__proto__"
```

In addition: do not write your own `merge` for foreign data, and for lookup tables take a `Map` instead of an object. See [Validating Input](/en/backend/validating-input/).

## 3. XML that fetches files

XML can define abbreviations (*entities*), and these can point to a file or an address:

```xml
<!DOCTYPE a [ <!ENTITY x SYSTEM "file:///etc/passwd"> ]>
<name>&x;</name>
```

If a parser follows this, the answer contains your file. This is called XXE, and it is also a way to [SSRF](/en/security/ssrf/). Many modern parsers have it switched off, and older ones, above all in Java, do not. Switch off **DOCTYPE** completely: you never need it for normal data. In Python, `defusedxml` does this for you.

Remember that DOCX, XLSX and SVG are XML, too.

## 4. Small file, large damage

A gigabyte of zeros, compressed, is **0.97 MB**. So somebody uploads 1 MB, and your server unpacks 1 GB in memory. A *zip bomb*.

In YAML, a few abbreviations are enough:

```yaml
a: &a [x,x,x,x,x,x,x,x,x]
b: &b [*a,*a,*a,*a,*a,*a,*a,*a,*a]
c: &c [*b,*b,*b,*b,*b,*b,*b,*b,*b]
```

With eight such lines, together 271 bytes, there would be 43 million entries as soon as something goes through them all.

The rules against it:

- Limit the size **before** and **after** unpacking. Count along while unpacking, and do not believe what the file says about its size.
- Limit the number of files, and the depth.
- Pictures: check the width and height before you unpack. 20,000 × 20,000 pixels need 1.6 GB in memory, no matter how small the file is.
- With archives, check every name: `../../app/server.js` must not leave the target folder ("zip slip").

## 5. A pattern that never finishes

```js
const slow = /^(\w+\s?)*$/
slow.test('a'.repeat(28) + '!')
```

| Letters | Time |
|---|---|
| 20 | 59 ms |
| 24 | 156 ms |
| 28 | 2,254 ms |

With each additional letter, the time roughly doubles. With 40, it would be hours. And because Node.js has only one [thread](/en/programming/async-and-event-loop/) for it, the server stands still for everybody. This is *ReDoS*.

The reason is a repetition **within** a repetition: `(\w+)*` can divide the same text in millions of ways, and tries them all. Written differently, 50,000 letters took less than a millisecond:

```js
/^\w+(\s\w+)*\s?$/
```

Here, there is only one way to divide it. And limit the length of the input **before** the pattern. For patterns that come from users, use an engine without this problem, such as RE2.

## Always the same way out

```mermaid title="From strange bytes to something you can trust"
flowchart LR
  A["Bytes from outside"] --> B["Limit the size"] --> C["Format with<br/>only data"] --> D["Safe parser,<br/>up to date"] --> E["Check against<br/>a fixed form"] --> F["Use"]
```

And one more wall, because parsers have bugs, too: process pictures, videos and office files in a **separate** process or [container](/en/security/container-security/), without a network and with little memory. If it is taken over, there is nothing there. Libraries for pictures and videos are written in C, and get security updates regularly. So keep them up to date.

## Find it in the code

Search for these words, and ask at each place where the data come from:

```text
pickle.load   joblib.load   torch.load   yaml.load   unsafe_load
ObjectInputStream   BinaryFormatter   unserialize(   Marshal.load
eval(   new Function(   vm.runIn
extractall   unzip   deepMerge   Object.assign
```

Semgrep and CodeQL have finished rules for all of these. See [Scanning in the Pipeline](/en/security/security-scanning/).

## Common mistakes

- **"The file comes from our own server."** Who can write there?
- **Checking after loading.** With pickle, it is too late by then.
- **Base64 as protection.** It is only another way of writing.
- **Your own parser.** It will have mistakes that others repaired long ago.
- **`eval` for "a small calculation".**

## Summary

- Some formats run code while loading. Never use them for foreign data.
- In JavaScript, `__proto__` in JSON can change all objects. Accept only known fields.
- Switch off DOCTYPE in XML.
- Limit sizes before and after unpacking.
- No nested repetitions in patterns, and limit the length.

## Check yourself

> [!QUESTION] A colleague wants to load a model as `.pkl` from an unknown page. What do you say?
>
> - [x] Loading it can run any program, so better `safetensors`
> - [ ] That is safe as long as one does not use the model
> - [ ] That is safe if the virus scanner finds nothing
>
> With pickle, the damage happens while loading. A format with only numbers cannot do anything.

> [!QUESTION] Why is a check with a fixed list of fields the best protection against `__proto__`?
>
> - [ ] Because it is the fastest
> - [ ] Because JSON forbids `__proto__`
> - [x] Because everything that is not on the list is refused, including tricks nobody thought of
>
> There are other spellings, such as `constructor.prototype`. A list of allowed fields does not need to know them.

> [!QUESTION] Somebody uploads a ZIP file of 1 MB. What do you check?
>
> - [ ] Only that it is smaller than 10 MB
> - [x] The size while unpacking, the number of files, and every file name
> - [ ] Only the ending `.zip`
>
> 1 MB can become 1 GB, and a name such as `../` can overwrite files outside of the folder.

> [!QUESTION] What makes `/^(\w+\s?)*$/` dangerous?
>
> - [ ] It uses `\w`
> - [ ] It is too short
> - [x] A repetition within a repetition, with countless ways to divide the same text
>
> If the text does not fit at the end, the engine tries all the divisions. The time doubles with every letter.

**Next:** you now know what to look for. How do you read code in such a way that you find it? [Secure Code Review](/en/security/secure-code-review/).

**Read more:** OWASP's [advice on deserialization](https://cheatsheetseries.owasp.org/cheatsheets/Deserialization_Cheat_Sheet.html).
