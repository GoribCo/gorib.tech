---
title: "Fetching Data: Promises and async/await"
description: "Build a small weather page that gets live data from a server. Learn fetch, promises and async/await, and what to show while loading and when something fails."
author: gorib-tech
date: 2026-12-18
level: beginner
tags: [javascript, api, async, web, beginners]
draft: true
---

Weather, prices, messages, search results: most of what you see in an app is not in the page itself. The page asks a server for it, and the answer arrives a moment later. Or much later. Or never.

That waiting is what makes this subject feel hard. In this post you build a page that shows the current temperature of any city, and you handle all three cases: it works, it takes time, and it fails.

You should be able to find elements and listen for events. If not, read [The DOM and Events](/en/frontend/dom-and-events/) first.

## Ask a server

An **API** is a way for programs to ask a server for something. We use [Open-Meteo](https://open-meteo.com/), a weather service that is free for non-commercial use and needs no account. Open this address in your browser:

```text
https://api.open-meteo.com/v1/forecast?latitude=23.71&longitude=90.41&current=temperature_2m
```

You get no page, only data. Shortened, it looks like this:

```json
{
  "latitude": 23.725834,
  "longitude": 90.38015,
  "current": {
    "time": "2026-12-18T18:30",
    "temperature_2m": 13.8
  }
}
```

This format is called **JSON**. It looks like a JavaScript object, but it is text. Almost every web API uses it. The part of the address after `?` holds the **parameters**: where, and what we want to know.

## Waiting without standing still

In JavaScript you ask with `fetch`:

```js
const answer = fetch('https://api.open-meteo.com/v1/forecast?latitude=23.71&longitude=90.41&current=temperature_2m')
console.log(answer) // Promise
```

You do not get the weather. You get a **promise**: an object that stands for a result that is not there yet.

Think of a café where you order at the counter and get a number. The number is not your tea. But you can sit down and read, and when the tea is ready, your number is called. JavaScript does the same. If it stood still until the answer came, the whole page would freeze: no scrolling, no clicks.

A promise ends in one of two ways. It is **fulfilled**, and you get a value. Or it is **rejected**, and you get an error.

## async and await

The comfortable way to work with promises is `await`. It means: continue here when the result is ready.

```js
async function showTemperature() {
  const response = await fetch('https://api.open-meteo.com/v1/forecast?latitude=23.71&longitude=90.41&current=temperature_2m')
  const data = await response.json()
  console.log(data.current.temperature_2m)
}

showTemperature()
```

- There are **two** things to wait for. `fetch` is ready when the server starts to answer, and `response.json()` when the whole text has arrived and has been turned into an object.
- `await` works only inside a function marked `async` (and at the top of a module, which is the next part of the roadmap).
- Only **this function** waits. The rest of the page goes on.

You will also meet the older form with `.then()`:

```js
fetch(url)
  .then(response => response.json())
  .then(data => console.log(data.current.temperature_2m))
```

It does the same. `await` is easier to read when there are several steps, so we use it here.

## The page

The visitor types a city, but the weather service wants coordinates. Open-Meteo has a second API that finds them. So we need two requests, one after the other:

```mermaid title="Two questions, one answer"
sequenceDiagram
  participant P as Our page
  participant G as City search
  participant W as Weather
  P->>G: Where is Dhaka?
  G-->>P: 23.71, 90.41
  P->>W: How warm is it there?
  W-->>P: 13.8 °C
```

```html title="index.html"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Weather</title>
  <link rel="stylesheet" href="style.css">
  <script src="script.js" defer></script>
</head>
<body>
  <h1>Weather</h1>

  <form id="form">
    <label for="city">City</label>
    <input id="city" name="city" required>
    <button type="submit">Show weather</button>
  </form>

  <p id="result" role="status"></p>

  <p><small>Weather data by <a href="https://open-meteo.com/">Open-Meteo.com</a></small></p>
</body>
</html>
```

`role="status"` tells screen readers to read the text out when it changes. Without it, a person who cannot see the page does not notice that the answer has arrived. The link at the bottom is there because Open-Meteo's [licence](https://open-meteo.com/en/license) asks you to name the source. For the look, use the `style.css` of the last part, or your own.

## The code

```js title="script.js"
const form = document.querySelector('#form')
const button = form.querySelector('button')
const result = document.querySelector('#result')

async function getJson(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`The server answered ${response.status}`)
  return response.json()
}

async function findCity(name) {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search')
  url.searchParams.set('name', name)
  url.searchParams.set('count', '1')
  const data = await getJson(url)
  return data.results?.[0]
}

async function getTemperature(city) {
  const url = new URL('https://api.open-meteo.com/v1/forecast')
  url.searchParams.set('latitude', city.latitude)
  url.searchParams.set('longitude', city.longitude)
  url.searchParams.set('current', 'temperature_2m')
  const data = await getJson(url)
  return data.current.temperature_2m
}

form.addEventListener('submit', async event => {
  event.preventDefault()
  const name = new FormData(form).get('city')

  button.disabled = true
  result.textContent = 'Loading…'

  try {
    const city = await findCity(name)
    if (!city) {
      result.textContent = `No city found for "${name}". Check the spelling.`
      return
    }
    const temperature = await getTemperature(city)
    result.textContent = `${city.name}, ${city.country}: ${temperature} °C`
  } catch (error) {
    console.error(error)
    result.textContent = 'The weather could not be loaded. Check your connection and try again.'
  } finally {
    button.disabled = false
  }
})
```

![The weather page on a phone: the city Dhaka in the field, and below the button the answer: Dhaka, Bangladesh: 13.8 °C](weather.png)

### Building the address

`new URL` and `searchParams.set` put the parameters into the address and take care of special characters. Names such as `São Paulo` contain letters and spaces that cannot stand in an address as they are. If you join texts yourself, that breaks sooner or later.

### Three states, not one

Beginners often write only the case where everything works. A real page has more:

| State | What the visitor sees |
|---|---|
| Loading | "Loading…", and the button cannot be pressed twice |
| Success | The temperature |
| Nothing found | A hint to check the spelling |
| Error | What went wrong in simple words, and what to do |

`try` contains the steps that can fail. If one of them fails, JavaScript jumps to `catch`. `finally` runs at the end in **every** case, so the button always works again. Without it, one error would leave the button dead until a reload.

The visitor gets a friendly sentence, and the details go to `console.error` for you.

### fetch does not complain about a 404

This surprises almost everybody. `fetch` rejects only when it gets **no usable answer**, for example without a connection. If the server answers "404, not found" or "500, I have a problem", that is an answer, and `fetch` is content.

So check `response.ok`. It is `true` for the status codes from 200 to 299. Our `getJson` does this in one place, and throws an error itself if the answer is bad.

## Try the bad days

Test what happens when things go wrong. It takes a minute:

1. Type a city that does not exist, such as `qqqqzz`.
2. In DevTools, open **Network**, choose **Offline** in the menu that says "No throttling", and ask for a city.
3. Choose a slow connection in the same menu, and look at your loading text.

## Two requests at the same time

Our requests must run one after the other, because the second needs the result of the first. If they do not depend on each other, start them **together**:

```js
const [dhaka, lima] = await Promise.all([
  getTemperature({ latitude: 23.71, longitude: 90.41 }),
  getTemperature({ latitude: -12.04, longitude: -77.03 }),
])
```

If each takes 200 milliseconds, both together take about 200, and not 400. `Promise.all` is rejected as soon as one of them fails.

## When the browser says no: CORS

Try `fetch('https://www.wikipedia.org/')` from your page, and you see an error with the word **CORS**. The browser does not let a page read answers from another website, unless that website allows it. This protects you: otherwise any page could read your mail in the website where you are signed in.

Open-Meteo allows it for everybody, as most public APIs do. If an API does not, you cannot repair that in your own page. The server has to allow it, or your own server has to ask for you.

> [!WARNING]
> Some APIs need a secret key. Never put such a key into the JavaScript of a page. Everybody can open DevTools and read it. Secret keys belong on a server.

## Common mistakes

- **Forgetting `await`.** You then work with the promise and not with the value. If you see `[object Promise]` on your page, or a value is strangely `undefined`, look here first.
- **Not checking `response.ok`.** The error then appears later, in a confusing place. `Unexpected token '<'` often means that the server sent an HTML error page instead of JSON.
- **An empty `catch`.** `catch {}` hides the problem from the visitor and from you.
- **Waiting one by one without a reason.** Use `Promise.all` when the requests do not need each other.
- **Trusting the data completely.** A field can be missing. `data.results?.[0]` gives `undefined` instead of an error when there is no list.

## Summary

- `fetch` returns a promise: a result that comes later.
- `await` waits for it inside an `async` function, and the page stays usable.
- Check `response.ok`, because `fetch` does not treat a 404 as an error.
- Show something for every state: loading, success, nothing found and error.
- `try`, `catch` and `finally` keep the page working when the network does not.

## Check yourself

> [!QUESTION] The server answers with status 404. What does `fetch` do?
>
> - [ ] It is rejected, and `catch` runs
> - [x] It is fulfilled, and `response.ok` is `false`
> - [ ] It tries again
>
> For `fetch`, a 404 is a complete answer. It is rejected only without a usable answer, for example when there is no connection. That is why you check `response.ok`.

> [!QUESTION] `const data = response.json()` and then `data.name` is `undefined`, although the server sent a name. Why?
>
> - [x] `await` is missing, so `data` is a promise
> - [ ] JSON cannot contain names
> - [ ] `fetch` must run twice
>
> `response.json()` takes time and returns a promise. A promise has no `name`. With `await response.json()` you get the object.

> [!QUESTION] What is `finally` good for here?
>
> - [ ] It repeats the request after an error
> - [ ] It runs only if everything worked
> - [x] It makes the button usable again, after success and after an error
>
> `finally` runs in every case. Things that must happen at the end, such as removing a loading state, belong there.

> [!QUESTION] You need the weather of five cities, and you know all the coordinates. What is the quickest way?
>
> - [ ] Five times `await`, one after the other
> - [x] `Promise.all` with the five requests
> - [ ] One `try` for each city
>
> The requests do not need each other, so they can run at the same time. One after the other, the waiting times add up.

**Next:** your scripts are getting longer, and you will want to use code that others have written. [Modules and npm](/en/programming/modules-and-npm/) shows how.

**Read more:** MDN's [using the Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch), [using promises](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises) and [CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS).
