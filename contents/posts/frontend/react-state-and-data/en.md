---
title: "State and Data in React"
description: "Where should state live, and how do you load data from a server? Build a weather page with React, with a shared state, an effect that cleans up after itself, and your own hook."
author: gorib-tech
date: 2026-12-18
level: intermediate
tags: [react, state, api, typescript]
draft: true
---

Your first React app had everything in one component. Real apps are not like that. A button here changes something over there, and the data comes from a server that is sometimes slow.

Two questions come up every day. **Where does this state belong?** And **how do I load data without showing nonsense while it arrives?** In this post you answer both with a small weather page. It also has a bug that nearly everybody writes at first, and that you only notice with a slow connection.

You should know [React Fundamentals](/en/frontend/react-fundamentals/) and [Fetching Data](/en/frontend/fetching-data/).

## The page

Three buttons for three cities, and below them the temperature of the chosen one:

![The weather page: three buttons, Dhaka, Lima and Nairobi, with Nairobi selected, and below them: Nairobi, 18.4 °C](weather.png)

That makes three components: `CityPicker` with the buttons, `Temperature` with the result, and `App` around both.

## Where does the state live?

Both parts need to know the chosen city. The buttons need it to mark the right one, and `Temperature` needs it to load the data. If each kept its own copy, they would soon disagree.

The rule: **put the state into the closest component that contains everyone who needs it.** Here that is `App`. This is called **lifting state up**.

```mermaid title="The state is above those who need it"
flowchart TD
  A["App: knows the city"] -->|city, onSelect| B[CityPicker]
  A -->|city| C[Temperature]
```

```tsx title="src/App.tsx"
import { useState } from 'react'
import { useTemperature } from './useTemperature'

const cities = [
  { name: 'Dhaka', latitude: 23.71, longitude: 90.41 },
  { name: 'Lima', latitude: -12.04, longitude: -77.03 },
  { name: 'Nairobi', latitude: -1.28, longitude: 36.82 },
]

type City = (typeof cities)[number]

export default function App() {
  const [city, setCity] = useState(cities[0])

  return (
    <main>
      <h1>Weather</h1>
      <CityPicker selected={city} onSelect={setCity} />
      <Temperature city={city} />
      <p>
        <small>
          Weather data by <a href="https://open-meteo.com/">Open-Meteo.com</a>
        </small>
      </p>
    </main>
  )
}

function CityPicker({ selected, onSelect }: { selected: City; onSelect: (city: City) => void }) {
  return (
    <p>
      {cities.map(city => (
        <button
          key={city.name}
          type="button"
          aria-pressed={city === selected}
          onClick={() => onSelect(city)}
        >
          {city.name}
        </button>
      ))}
    </p>
  )
}

function Temperature({ city }: { city: City }) {
  const result = useTemperature(city.latitude, city.longitude)

  if (result.status === 'loading') return <p role="status">Loading…</p>
  if (result.status === 'error') return <p role="status">The weather could not be loaded.</p>
  return (
    <p role="status">
      {city.name}: {result.temperature} °C
    </p>
  )
}
```

`App` hands the city down to both, and `setCity` to the one that can change it. `CityPicker` has no state of its own. It shows what it gets and reports clicks.

`aria-pressed` tells screen readers which button is active, and your CSS can use it too:

```css
[aria-pressed='true'] {
  color: white;
  background-color: #1d4ed8;
}
```

Keep state as **low** as you can, though. If only one component needs it, such as the text in a search field, leave it there. State that sits too high makes everything depend on everything.

## Loading data: an effect

A component should calculate what it shows, and do nothing else while it does so. Loading data is something else: it talks to the world outside. That belongs in an **effect**:

```tsx
useEffect(() => {
  // runs after the page was updated
  return () => {
    // cleans up, before the next run and at the end
  }
}, [latitude, longitude])
```

The list at the end holds the **dependencies**: React runs the effect again when one of them changes. Every value from the component that the effect uses belongs in there. If you leave one out, the effect works with an old value.

## The whole thing in your own hook

We put the loading into a function of its own. Its name starts with `use`, because it uses hooks. That makes it a **custom hook**:

```ts title="src/useTemperature.ts"
import { useEffect, useState } from 'react'

type Result =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'done'; temperature: number }

async function getTemperature(latitude: number, longitude: number, signal: AbortSignal) {
  const url = new URL('https://api.open-meteo.com/v1/forecast')
  url.searchParams.set('latitude', String(latitude))
  url.searchParams.set('longitude', String(longitude))
  url.searchParams.set('current', 'temperature_2m')

  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`The server answered ${response.status}`)
  const data = await response.json()
  return data.current.temperature_2m as number
}

export function useTemperature(latitude: number, longitude: number): Result {
  const [result, setResult] = useState<Result>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      setResult({ status: 'loading' })
      try {
        const temperature = await getTemperature(latitude, longitude, controller.signal)
        setResult({ status: 'done', temperature })
      } catch (error) {
        if (controller.signal.aborted) return
        console.error(error)
        setResult({ status: 'error' })
      }
    }

    load()
    return () => controller.abort()
  }, [latitude, longitude])

  return result
}
```

Now `Temperature` reads like a sentence: if loading, show this, if there is an error, show that, otherwise show the temperature. How the data gets here is not its business.

### One state, not three

Many examples use three states: `isLoading`, `error` and `data`. Then combinations are possible that make no sense, such as "loading" and "error" together.

`Result` allows exactly three cases. And TypeScript helps: `temperature` exists only when `status` is `'done'`. If you use it before you have checked the status, you get an error in the editor.

### The bug that hides on quick connections

Now to the line that most people forget:

```ts
return () => controller.abort()
```

Click on Lima, and directly after that on Nairobi. Two requests are on their way. What if the answer for Lima is slower, and arrives **last**?

We tested it, with the answer for Lima slowed down to a second and a half. Without the line, the page said:

```text
Nairobi: 27.8 °C
```

That is the temperature of **Lima**. It looks perfectly normal, and it is wrong. This is called a **race condition**: the result depends on who is faster.

The clean-up function solves it. When the city changes, React first calls it for the old effect. `abort()` cancels the old request, and its answer can no longer do any harm. An aborted `fetch` is rejected, so it lands in `catch`. There we look at `aborted` and leave quietly, because this was no error.

> [!NOTE]
> During development, you may see every request **twice**. That is `StrictMode` in `main.tsx`: it runs effects an extra time to show whether you clean up properly. It does not happen in the finished app.

## When you do not need an effect

Effects are for things **outside** React: servers, timers, the title of the browser tab. They are often used for things that are much simpler without them:

| You want to | Do this instead |
|---|---|
| Calculate something from state or props | Calculate it directly in the component |
| React to a click | Do it in the function for the click |
| Reset a component when something else is chosen | Give it a `key` that changes |

The React documentation has a good page about this: [You might not need an effect](https://react.dev/learn/you-might-not-need-an-effect).

## When it gets bigger

Our hook is fine for a small app and for understanding what happens. But it forgets everything: if you go back to Dhaka, it loads again. It does not try again after an error, and two components that need the same data load it twice.

You could build all that yourself. Most teams use a library such as [TanStack Query](https://tanstack.com/query/latest), or load the data through their framework, such as [Next.js](https://nextjs.org/) or [React Router](https://reactrouter.com/). Now you know which problems these tools solve for you.

And if you have to hand a value through many components that do not need it themselves, look at [context](https://react.dev/learn/passing-data-deeply-with-context). Start with props, though. They show clearly where a value comes from.

## Common mistakes

- **Copying props into state.** `useState(props.city)` takes only the **first** value. When the prop changes later, the state does not.
- **A missing dependency.** The effect then uses old values. The checker in your editor warns you. Do not silence it.
- **An effect that sets what it depends on.** It runs, changes the value, and runs again, without end.
- **No clean-up.** Requests overtake each other, and timers go on running.
- **Everything in one global store from the first day.** Most state belongs to one component or its parent.

## Summary

- State belongs in the closest component that contains everyone who needs it.
- Data goes down through props, and events go up through functions.
- `useEffect` is for the world outside: it runs after the update, and again when a dependency changes.
- Clean up in effects, or a slow old answer replaces a new one.
- Custom hooks give such logic a name and keep the components simple.

## Check yourself

> [!QUESTION] Two sibling components need the same selected item. Where does the state go?
>
> - [ ] Into both, and an effect keeps them in step
> - [x] Into their closest common parent
> - [ ] Into the one that was written first
>
> With one owner, there is only one truth. Two copies need extra code to stay the same, and sometimes they do not.

> [!QUESTION] A user types quickly in a search field, and the page sometimes shows results for an older word. What is missing?
>
> - [ ] A loading text
> - [ ] A `key` on the list
> - [x] Clean-up that cancels the older request
>
> An older, slower answer arrives after the newer one and replaces it. Cancel or ignore it when the search word changes.

> [!QUESTION] You have `firstName` and `lastName` in state and want to show the full name. How?
>
> - [x] `const fullName = firstName + ' ' + lastName`
> - [ ] An effect that sets a third state
> - [ ] A custom hook with `fetch`
>
> It can be calculated while the component runs. An effect would draw the page twice and add a state that can get out of step.

> [!QUESTION] What do the values in the list at the end of `useEffect` do?
>
> - [ ] They are the values that the effect is allowed to change
> - [x] When one of them changes, the effect runs again
> - [ ] They are passed to the effect as parameters
>
> React compares them after each update. With an empty list, the effect runs only when the component appears.

**Next:** what does Vite do with all these files, and how does your app become something that you can publish? [Build Tools: Vite](/en/frontend/build-tools-vite/).

**Read more:** in the React documentation, [sharing state between components](https://react.dev/learn/sharing-state-between-components), [synchronizing with effects](https://react.dev/learn/synchronizing-with-effects) and [custom hooks](https://react.dev/learn/reusing-logic-with-custom-hooks).
