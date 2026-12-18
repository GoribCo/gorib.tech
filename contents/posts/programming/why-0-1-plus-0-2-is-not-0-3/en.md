---
title: "Why 0.1 + 0.2 Is Not 0.3 in Code"
description: "Computers store most decimal fractions as close approximations. See why it happens, when it matters, and how to compare numbers and handle money safely."
author: gorib-tech
date: 2026-12-17
level: beginner
tags: [numbers, javascript, python]
---

You add two small numbers, and the computer seems to get it wrong:

```js
console.log(0.1 + 0.2)         // 0.30000000000000004
console.log(0.1 + 0.2 === 0.3) // false
```

This is not a [bug](/glossary/#bug) in JavaScript. Python gives the same answer, and so do most languages when they use their normal decimal number type. The reason is how computers store fractions.

## Some fractions never end

Try to write 1/3 as a decimal number: 0.3333… The digits never end, so at some point you stop and accept a number that is very close to 1/3, but not equal to it.

Computers have the same problem with different fractions. They count in **binary**, which uses only the digits 0 and 1. In binary, a fraction ends only if it can be built from halves, quarters, eighths and so on. One half (0.5) and three quarters (0.75) are fine. One tenth (0.1) is not: in binary its digits repeat forever.

The computer has limited space for each number, so it stores the closest value that fits. This way of storing numbers is called **floating point**. The usual version has 64 bits (64 zeros and ones) and is defined by a standard called IEEE 754.

## What is really stored

Python can show the exact value behind `0.1`:

```python
from decimal import Decimal

print(Decimal(0.1))
# 0.1000000000000000055511151231257827021181583404541015625
```

The stored value is a tiny bit more than 0.1. Normally you don't see this, because languages print a short, friendly version of the number. When you add 0.1 and 0.2, the small errors and the rounding of the result land on a different stored value from the one used for 0.3. That difference is large enough to be printed.

Some sums do work, because every number in them can be stored exactly:

```js
console.log(0.5 + 0.25 === 0.75) // true
```

## When it matters

For a game, a chart or a temperature, an error this small is usually harmless. It causes trouble in two common cases.

**Comparing with `===` or `==`.** Small errors can also add up in a loop:

```python
total = 0
for _ in range(10):
    total += 0.1

print(total)         # 0.9999999999999999
print(total == 1.0)  # False
```

**Money.** People expect every cent to be correct, and a small error before rounding can change the final amount.

## What to do instead

| Situation | What to use |
|-----------|-------------|
| Comparing results | Check that they are close enough, not equal |
| Money | Whole numbers of the smallest unit (cents, poisha), or a decimal type |
| Showing a number to people | Round it only when you display it |

To compare numbers in Python, use `math.isclose`:

```python
import math

print(math.isclose(0.1 + 0.2, 0.3))  # True
```

JavaScript has no built-in version, so choose the largest difference you can accept:

```js
const closeEnough = (a, b, tolerance = 0.000001) => Math.abs(a - b) <= tolerance

console.log(closeEnough(0.1 + 0.2, 0.3)) // true
```

There is no single tolerance that suits every program. One millionth is fine for prices on a chart, but far too large if your numbers are themselves around one millionth.

For money, count in the smallest unit, so that you add whole numbers:

```js
const total = 1999 + 501 // 19.99 + 5.01, in cents
console.log(total / 100) // 25
```

Python's `Decimal` type is another good choice. Create it from text, because `Decimal(0.1)` would copy the error you are trying to avoid:

```python
from decimal import Decimal

print(Decimal("0.1") + Decimal("0.2"))  # 0.3
```

## Are whole numbers always safe?

Almost. In JavaScript, normal numbers are all floating point, and whole numbers are exact only up to 9,007,199,254,740,991. The language gives you this limit as `Number.MAX_SAFE_INTEGER`. For larger whole numbers, use `BigInt`.

## Summary

- Most decimal fractions, such as 0.1, cannot be stored exactly in binary.
- The computer stores the closest value it can, so results may be off by a tiny amount.
- Do not compare calculated fractions with `===`. Check that they are close enough.
- For money, use whole numbers of the smallest unit or a decimal type.

## Check yourself

> [!QUESTION] Why does `0.1 + 0.2` not give exactly `0.3`?
>
> - [ ] JavaScript and Python have a bug in addition
> - [x] 0.1 and 0.2 cannot be stored exactly in binary
> - [ ] The result is rounded for display, but the stored value is exactly 0.3
>
> The computer stores numbers in binary, and 0.1 and 0.2 never end in binary. It stores the closest values it can, and their tiny errors show up in the sum.

> [!QUESTION] How should you check whether two calculated fractions are equal?
>
> - [ ] Compare them with `==` or `===`
> - [ ] Turn both into text and compare the text
> - [x] Check that the difference is very small
>
> Check that they are close enough, not equal. In Python, use `math.isclose(a, b)`. In JavaScript, check that the difference is smaller than a tolerance you choose.

> [!QUESTION] A shop adds up prices such as 19.99. How should it store them?
>
> - [x] As 1999 cents, a whole number
> - [ ] As 19.99 in a normal number, rounded after each addition
> - [ ] As 19.99 in a normal number, because two decimals are always exact
>
> As whole numbers of the smallest unit (1999 cents), or in a decimal type such as Python's `Decimal`. Then every cent is exact.

**Read more:** [Python's guide to floating-point limits](https://docs.python.org/3/tutorial/floatingpoint.html) and [MDN on JavaScript numbers](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number).
