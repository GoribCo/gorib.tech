---
title: "Design a Ride-Hailing App"
description: "20,000 moving cars, and a passenger who needs the nearest one now. Divide the map into cells, keep what is fleeting apart from what counts, and never give away one driver twice."
author: gorib-tech
date: 2026-12-27
level: intermediate
tags: [system-design, geo, real-time, interview]
draft: true
---

It is raining. 500 people want a car at the same moment, and all of them want the nearest one. The cars are moving. The position that you know is already four seconds old. And if two passengers are promised the same driver, one of them is standing in the rain.

This design brings together nearly everything from this series: fleeting data and important data, live connections, a queue, and a decision that must be right.

We use the [method in seven steps](/en/system-design/system-design-method/).

## 1. What must it do?

- A passenger requests a ride from A to B, and sees a price and a waiting time.
- The system finds a free driver nearby, who accepts or declines.
- Both see each other on the map until the end of the ride.

**Not included:** [the payment](/en/system-design/design-a-payment-system/), the navigation, sharing rides. For routes and travel times, we use a finished map service or open software.

## 2. How well?

1. **A driver never gets two rides at the same time.** Strict.
2. A driver is found within some seconds.
3. Positions may be some seconds old, and one may get lost.

Notice how different points 1 and 3 are. That is the key to the whole design.

## 3. How much?

For one large city:

- 20,000 drivers, and each reports its position every 4 seconds: **5,000 per second**.
- 200,000 rides a day: about 2 per second, at the peak perhaps 15.
- One position has about 100 bytes. All the current ones together: 2 MB.

So: **many** worthless little messages, and **few** important ones. The current positions fit into the memory of a watch.

And: a passenger in Lisbon never needs a driver from Dhaka. Every city is a world of its own. That is a wonderful, natural way to [divide](/en/system-design/sharding/).

## 4. Interface and data

```text
Driver → { "type": "position", "lat": 23.81, "lng": 90.41 }       every 4 s, WebSocket
POST /rides            { from, to }     + Idempotency-Key
POST /offers/{id}/accept
← { "type": "ride", "status": "driver_on_the_way", "driver": {…} }
```

| Data | Where | If they are lost |
|---|---|---|
| Current positions | Memory (or Valkey) | They are back after 4 seconds |
| Rides, drivers and their status | PostgreSQL | A disaster |
| Route of a ride (for the bill, disputes) | Collected, then stored as a whole | Annoying |

## 5. Who is nearby?

The simplest: calculate the distance to **all** 20,000 drivers, and sort. In a test, this took 12 ms. For 15 requests per second, that would even do! But one can do much better with little effort.

The idea is to divide the map into **cells**, and to note for each cell who is in it. Then you only look in your own cell and the ones around it:

```mermaid title="Only the cells around you"
flowchart TD
  P["Passenger's<br/>position"] --> C["Calculate the cell"]
  C --> N["This cell and<br/>the 2 rings around it<br/>(19 cells)"]
  N --> D["All drivers in them"]
  D --> S["Sort by distance,<br/>take the best 5"]
```

There are several systems for this: **geohash** (rectangles), S2, and [H3](https://h3geo.org/) with hexagons, which was developed at Uber and is open. Hexagons have a nice property: all neighbours are equally far away.

```js title="geo.mjs"
import { latLngToCell, gridDisk, greatCircleDistance } from 'h3-js'

const RESOLUTION = 8                    // cells of about 0.7 square kilometres
const cells = new Map()                 // cell -> Map(driver -> position)
const where = new Map()                 // driver -> cell

export function move(driver, lat, lng) {
  const cell = latLngToCell(lat, lng, RESOLUTION)
  const old = where.get(driver)
  if (old !== cell) {
    cells.get(old)?.delete(driver)
    if (!cells.has(cell)) cells.set(cell, new Map())
    where.set(driver, cell)
  }
  cells.get(cell).set(driver, [lat, lng])
}

export function nearest(lat, lng, count = 5, rings = 2) {
  return gridDisk(latLngToCell(lat, lng, RESOLUTION), rings)
    .flatMap(cell => [...(cells.get(cell) ?? [])])
    .map(([driver, position]) => ({ driver, km: greatCircleDistance([lat, lng], position, 'km') }))
    .sort((a, b) => a.km - b.km)
    .slice(0, count)
}
```

20,000 drivers, distributed at random over an area of about 20 × 15 km:

| | Time | Right result |
|---|---|---|
| Compare all | 11.8 ms | Yes |
| Cells | 0.4 ms | The same, in 200 of 200 attempts |

20,000 reported positions were processed in 84 ms. So **one** process manages a city easily. If it crashes, it is empty, and after 4 seconds full again.

Two traps:

- **The border.** The nearest car may be 50 m away, but in the neighbouring cell. That is why one always looks at the neighbours too.
- **Not enough found.** In the countryside at night, two rings are empty. Then search further out, step by step, up to a limit.

If you prefer a database: PostgreSQL with [PostGIS](https://postgis.net/) can do such searches very well. It is ideal for things that stand still, such as restaurants. For 5,000 changes per second that nobody needs any more after 4 seconds, memory is the better place.

### The nearest is not always the best

As the crow flies, a car is 200 m away. But the river is in between. So take the best 10 by distance, and ask the map service for the real **travel time** for these. Only for 10 and not for 20,000. This pattern, first roughly and cheaply, then exactly and expensively, you meet everywhere.

## 6. Give away exactly once

Now the important part. Ten passengers want driver 1 at the same moment:

```sql title="offer.sql"
UPDATE driver
SET status = 'offered', ride_id = $1, offer_until = now() + interval '15 seconds'
WHERE id = $2 AND status = 'free';
```

If one row was changed, the driver is reserved for you. If none, somebody else was faster: take the next one. In the test with 10 simultaneous attempts, **exactly one** won. This is the same idea as with the [last ticket](/en/databases/transactions-and-isolation/), and it stands in the database, not in the memory with the positions.

The ride itself is a [state machine](/en/backend/domain-modelling/):

```mermaid title="The way of a ride"
stateDiagram-v2
  [*] --> searching
  searching --> offered: driver reserved
  offered --> searching: declined or 15 s over
  offered --> on_the_way: accepted
  on_the_way --> riding: passenger got in
  riding --> finished: arrived
  searching --> cancelled: nobody found
  on_the_way --> cancelled: called off
  finished --> [*]
  cancelled --> [*]
```

If the driver does not answer within 15 seconds, a worker sets them free again, and the next one is asked. Here too, the change works only from the right state, so that "accepted" at second 15.1 does not collide with the worker.

**One after the other, or five at once?** If you ask one after the other, it is fair, but slow if three decline. If you ask five at the same time, the first wins, and four are annoyed. A middle way for the rush: collect all requests for two seconds, and then distribute **together**, so that the total waiting time becomes small.

## 7. Where does it break?

**The driver goes into a tunnel.** No position for 30 seconds: no longer offer them. During a ride: do not cancel, but show "last seen 20 seconds ago".

**The process with the positions fails.** Another takes over the city. After a few seconds, everything is there again. A service such as Valkey makes changing easier, because several processes can read the same positions.

**New Year's Eve.** Ten times as many requests, half as many drivers. The search looks further and further, finds nobody, and starts again. Set limits, and say honestly: "At the moment, no cars are free."

**The app of the passenger loses the connection.** After connecting again, it fetches the state of the ride with a normal request. As with the [chat](/en/system-design/design-a-chat-app/), the live connection is only for convenience.

**Another region fails.** Dhaka should not notice it if Lisbon has a problem. That is the reward for dividing by cities.

### On the map

The position comes every 4 seconds. If you draw it exactly like that, the car jumps. So the app lets it glide between the last two positions. It looks live, and costs nothing on the server. Sometimes the best solution is in the display.

## What else belongs to it

- **Privacy.** The route of a person says where they live, work and love. Show the driver the exact address only when needed, and delete or coarsen old routes. Staff may not simply look them up.
- **Safety.** Share the ride with somebody, an emergency button, and check drivers.
- **Fairness.** Who gets which rides, and why? If a program decides about people's income, it must be explainable. In more and more countries, the law requires that as well.
- **Fraud.** A driver sends made-up positions, for example at the airport while sitting at home. Check whether the speed between two positions is possible.

## Common mistakes

- **Writing every position into the main database.**
- **Checking "is free" and then writing**, in two steps.
- **Looking only in one's own cell.**
- **Building worldwide from the start** instead of city by city.
- **Asking for exact travel times for everybody.**

## Summary

- Separate what is fleeting (positions, in memory) from what counts (rides, in the database).
- Cells make "who is nearby?" a quick lookup. Always include the neighbours.
- First roughly by distance, then exactly by travel time.
- One conditional `UPDATE` gives a driver to exactly one ride.
- Cities are natural borders for data and failures.

## Check yourself

> [!QUESTION] Why are the current positions not saved in PostgreSQL?
>
> - [ ] PostgreSQL cannot save coordinates
> - [x] There are very many, and each is worthless after 4 seconds
> - [ ] They are too secret
>
> A lost position is replaced by the next. The effort of writing everything safely to disk would be wasted.

> [!QUESTION] You search only in the passenger's cell. What can happen?
>
> - [x] A driver 50 m away in the next cell is not found
> - [ ] Drivers are found twice
> - [ ] The search becomes slower
>
> The passenger may stand right at the border. So one always takes the neighbouring cells as well.

> [!QUESTION] Two passengers get offered the same driver at the same moment. What prevents it?
>
> - [ ] A check beforehand whether they are free
> - [ ] A faster server
> - [x] `UPDATE … WHERE status = 'free'`, of which only one can succeed
>
> Checking and changing happen in one step. The second one finds the status "offered", and changes nothing.

> [!QUESTION] The process with all the positions crashes and starts empty. How do you get the data back?
>
> - [ ] From the backup
> - [x] By waiting, the drivers report within a few seconds
> - [ ] From the table with the rides
>
> That is the advantage of data that renew themselves. You need no backup, only a quick restart.

**Next:** you have six designs behind you. Now show what you can do: [The System Design Interview](/en/career/system-design-interview/).

**Read more:** the documentation of [H3](https://h3geo.org/), with pictures of the cells.
