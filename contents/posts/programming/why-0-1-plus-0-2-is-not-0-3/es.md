---
title: "Por qué 0.1 + 0.2 no es 0.3 en el código"
description: "Las computadoras guardan la mayoría de las fracciones decimales como aproximaciones. Mira por qué pasa, cuándo importa y cómo comparar números y manejar dinero sin errores."
author: gorib-tech
date: 2026-12-17
level: beginner
tags: [numbers, javascript, python]
---

Sumas dos números pequeños y la computadora parece equivocarse:

```js
console.log(0.1 + 0.2)         // 0.30000000000000004
console.log(0.1 + 0.2 === 0.3) // false
```

No es un [error](/glossary/#bug) (bug) de JavaScript. Python da la misma respuesta, y también la mayoría de los lenguajes cuando usan su tipo normal de números decimales. La razón está en cómo las computadoras guardan las fracciones.

## Algunas fracciones no terminan nunca

Intenta escribir 1/3 como número decimal: 0.3333… Los dígitos no terminan nunca, así que en algún momento te detienes y aceptas un número muy cercano a 1/3, pero no igual.

Las computadoras tienen el mismo problema con otras fracciones. Cuentan en **binario**, que usa solo los dígitos 0 y 1. En binario, una fracción termina solo si se puede formar con mitades, cuartos, octavos, etc. Un medio (0.5) y tres cuartos (0.75) no tienen problema. Un décimo (0.1) sí: en binario sus dígitos se repiten para siempre.

La computadora tiene un espacio limitado para cada número, así que guarda el valor más cercano que cabe. Esta forma de guardar números se llama **punto flotante** (floating point). La versión habitual usa 64 bits (64 ceros y unos) y está definida por un estándar llamado IEEE 754.

## Qué se guarda en realidad

Python puede mostrar el valor exacto que hay detrás de `0.1`:

```python
from decimal import Decimal

print(Decimal(0.1))
# 0.1000000000000000055511151231257827021181583404541015625
```

El valor guardado es un poquito mayor que 0.1. Normalmente no lo ves, porque los lenguajes muestran una versión corta y amigable del número. Al sumar 0.1 y 0.2, los pequeños errores y el redondeo del resultado dan un valor guardado distinto del que se usa para 0.3. Esa diferencia es lo bastante grande como para que se muestre.

Algunas sumas sí funcionan, porque todos sus números se pueden guardar de forma exacta:

```js
console.log(0.5 + 0.25 === 0.75) // true
```

## Cuándo importa

En un juego, un gráfico o una temperatura, un error tan pequeño casi nunca hace daño. Causa problemas en dos casos frecuentes.

**Comparar con `===` o `==`.** Además, los errores pequeños se pueden acumular en un bucle:

```python
total = 0
for _ in range(10):
    total += 0.1

print(total)         # 0.9999999999999999
print(total == 1.0)  # False
```

**Dinero.** La gente espera que cada centavo sea correcto, y un error pequeño antes de redondear puede cambiar el importe final.

## Qué hacer en su lugar

| Situación | Qué usar |
|-----------|----------|
| Comparar resultados | Comprobar que estén lo bastante cerca, no que sean iguales |
| Dinero | Números enteros de la unidad más pequeña (centavos), o un tipo decimal |
| Mostrar un número a las personas | Redondearlo solo al mostrarlo |

Para comparar números en Python, usa `math.isclose`:

```python
import math

print(math.isclose(0.1 + 0.2, 0.3))  # True
```

JavaScript no trae una función para esto, así que elige la diferencia más grande que puedas aceptar:

```js
const closeEnough = (a, b, tolerance = 0.000001) => Math.abs(a - b) <= tolerance

console.log(closeEnough(0.1 + 0.2, 0.3)) // true
```

No hay una tolerancia que sirva para todos los programas. Una millonésima está bien para los precios de un gráfico, pero es demasiado si tus números rondan, ellos mismos, una millonésima.

Para el dinero, cuenta en la unidad más pequeña, así sumas números enteros:

```js
const total = 1999 + 501 // 19.99 + 5.01, en centavos
console.log(total / 100) // 25
```

El tipo `Decimal` de Python es otra buena opción. Créalo a partir de texto, porque `Decimal(0.1)` copiaría justo el error que quieres evitar:

```python
from decimal import Decimal

print(Decimal("0.1") + Decimal("0.2"))  # 0.3
```

## ¿Los números enteros son siempre seguros?

Casi. En JavaScript, los números normales son todos de punto flotante, y los enteros son exactos solo hasta 9,007,199,254,740,991. El lenguaje te da ese límite como `Number.MAX_SAFE_INTEGER`. Para enteros más grandes, usa `BigInt`.

## Resumen

- La mayoría de las fracciones decimales, como 0.1, no se pueden guardar de forma exacta en binario.
- La computadora guarda el valor más cercano posible, así que los resultados pueden desviarse un poquito.
- No compares fracciones calculadas con `===`. Comprueba que estén lo bastante cerca.
- Para el dinero, usa enteros de la unidad más pequeña o un tipo decimal.

## Comprueba lo que aprendiste

> [!QUESTION] ¿Por qué `0.1 + 0.2` no da exactamente `0.3`?
>
> - [ ] JavaScript y Python tienen un bug en la suma
> - [x] 0.1 y 0.2 no se pueden guardar de forma exacta en binario
> - [ ] El resultado se redondea al mostrarlo, pero el valor guardado es exactamente 0.3
>
> La computadora guarda los números en binario, y 0.1 y 0.2 no terminan nunca en binario. Guarda los valores más cercanos que puede, y esos pequeños errores aparecen en la suma.

> [!QUESTION] ¿Cómo debes comprobar si dos fracciones calculadas son iguales?
>
> - [ ] Compararlas con `==` o `===`
> - [ ] Convertir las dos en texto y comparar el texto
> - [x] Comprobar que la diferencia sea muy pequeña
>
> Comprueba que estén lo bastante cerca, no que sean iguales. En Python, usa `math.isclose(a, b)`. En JavaScript, comprueba que la diferencia sea menor que una tolerancia que tú eliges.

> [!QUESTION] Una tienda suma precios como 19.99. ¿Cómo debería guardarlos?
>
> - [x] Como 1999 centavos, un número entero
> - [ ] Como 19.99 en un número normal, redondeando después de cada suma
> - [ ] Como 19.99 en un número normal, porque dos decimales siempre son exactos
>
> Como números enteros de la unidad más pequeña (1999 centavos), o en un tipo decimal como `Decimal` de Python. Así cada centavo es exacto.

**Para leer más:** [la guía de Python sobre los límites del punto flotante](https://docs.python.org/es/3/tutorial/floatingpoint.html) y [MDN sobre los números en JavaScript](https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Number).
