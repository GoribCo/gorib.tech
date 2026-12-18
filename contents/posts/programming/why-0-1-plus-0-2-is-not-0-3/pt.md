---
title: "Por que 0.1 + 0.2 não é 0.3 no código"
description: "Computadores guardam a maioria das frações decimais como aproximações. Veja por que isso acontece, quando importa e como comparar números e lidar com dinheiro com segurança."
author: gorib-tech
date: 2026-12-17
level: beginner
tags: [numbers, javascript, python]
---

Você soma dois números pequenos e o computador parece errar:

```js
console.log(0.1 + 0.2)         // 0.30000000000000004
console.log(0.1 + 0.2 === 0.3) // false
```

Isso não é um [bug](/glossary/#bug) do JavaScript. O Python dá a mesma resposta, e o mesmo vale para a maioria das linguagens quando usam o tipo normal de número decimal. O motivo é a forma como os computadores guardam frações.

## Algumas frações nunca terminam

Tente escrever 1/3 como número decimal: 0.3333… Os dígitos nunca acabam, então em algum momento você para e aceita um número muito próximo de 1/3, mas não igual.

Os computadores têm o mesmo problema com outras frações. Eles contam em **binário**, que usa só os dígitos 0 e 1. Em binário, uma fração só termina se puder ser formada por metades, quartos, oitavos e assim por diante. Um meio (0.5) e três quartos (0.75) não têm problema. Um décimo (0.1) tem: em binário, os dígitos dele se repetem para sempre.

O computador tem um espaço limitado para cada número, então guarda o valor mais próximo que cabe. Essa forma de guardar números se chama **ponto flutuante** (floating point). A versão mais comum usa 64 bits (64 zeros e uns) e é definida por um padrão chamado IEEE 754.

## O que fica guardado de verdade

O Python consegue mostrar o valor exato por trás de `0.1`:

```python
from decimal import Decimal

print(Decimal(0.1))
# 0.1000000000000000055511151231257827021181583404541015625
```

O valor guardado é um pouquinho maior que 0.1. Normalmente você não vê isso, porque as linguagens mostram uma versão curta e amigável do número. Quando você soma 0.1 e 0.2, os pequenos erros e o arredondamento do resultado caem num valor guardado diferente do que é usado para 0.3. Essa diferença é grande o bastante para aparecer.

Algumas somas funcionam, porque todos os números delas podem ser guardados de forma exata:

```js
console.log(0.5 + 0.25 === 0.75) // true
```

## Quando isso importa

Num jogo, num gráfico ou numa temperatura, um erro tão pequeno quase nunca atrapalha. Ele causa problemas em dois casos comuns.

**Comparar com `===` ou `==`.** E os pequenos erros também podem se acumular num loop:

```python
total = 0
for _ in range(10):
    total += 0.1

print(total)         # 0.9999999999999999
print(total == 1.0)  # False
```

**Dinheiro.** As pessoas esperam que cada centavo esteja certo, e um pequeno erro antes do arredondamento pode mudar o valor final.

## O que fazer no lugar

| Situação | O que usar |
|----------|------------|
| Comparar resultados | Verificar se estão próximos o bastante, não se são iguais |
| Dinheiro | Números inteiros da menor unidade (centavos), ou um tipo decimal |
| Mostrar um número para pessoas | Arredondar só na hora de mostrar |

Para comparar números no Python, use `math.isclose`:

```python
import math

print(math.isclose(0.1 + 0.2, 0.3))  # True
```

O JavaScript não tem uma função pronta para isso, então escolha a maior diferença que você aceita:

```js
const closeEnough = (a, b, tolerance = 0.000001) => Math.abs(a - b) <= tolerance

console.log(closeEnough(0.1 + 0.2, 0.3)) // true
```

Não existe uma tolerância que sirva para todo programa. Um milionésimo serve para preços num gráfico, mas é grande demais se os seus números forem, eles mesmos, da ordem de um milionésimo.

Para dinheiro, conte na menor unidade, assim você soma números inteiros:

```js
const total = 1999 + 501 // 19.99 + 5.01, em centavos
console.log(total / 100) // 25
```

O tipo `Decimal` do Python é outra boa opção. Crie o valor a partir de texto, porque `Decimal(0.1)` copiaria exatamente o erro que você quer evitar:

```python
from decimal import Decimal

print(Decimal("0.1") + Decimal("0.2"))  # 0.3
```

## Números inteiros são sempre seguros?

Quase. No JavaScript, os números normais são todos de ponto flutuante, e os inteiros só são exatos até 9.007.199.254.740.991. A linguagem dá esse limite como `Number.MAX_SAFE_INTEGER`. Para inteiros maiores, use `BigInt`.

## Resumo

- A maioria das frações decimais, como 0.1, não pode ser guardada de forma exata em binário.
- O computador guarda o valor mais próximo possível, então os resultados podem errar por um valor minúsculo.
- Não compare frações calculadas com `===`. Verifique se estão próximas o bastante.
- Para dinheiro, use inteiros da menor unidade ou um tipo decimal.

## Teste o que você aprendeu

> [!QUESTION] Por que `0.1 + 0.2` não dá exatamente `0.3`?
>
> - [ ] JavaScript e Python têm um bug na soma
> - [x] 0.1 e 0.2 não podem ser guardados com exatidão em binário
> - [ ] O resultado é arredondado ao ser mostrado, mas o valor guardado é exatamente 0.3
>
> O computador guarda os números em binário, e 0.1 e 0.2 nunca terminam em binário. Ele guarda os valores mais próximos que consegue, e esses pequenos erros aparecem na soma.

> [!QUESTION] Como verificar se duas frações calculadas são iguais?
>
> - [ ] Comparar com `==` ou `===`
> - [ ] Transformar as duas em texto e comparar o texto
> - [x] Verificar se a diferença é muito pequena
>
> Verifique se elas estão próximas o bastante, não se são iguais. Em Python, use `math.isclose(a, b)`. Em JavaScript, verifique se a diferença é menor que uma tolerância que você escolhe.

> [!QUESTION] Uma loja soma preços como 19.99. Como ela deveria guardá-los?
>
> - [x] Como 1999 centavos, um número inteiro
> - [ ] Como 19.99 em um número normal, arredondando depois de cada soma
> - [ ] Como 19.99 em um número normal, porque duas casas decimais são sempre exatas
>
> Como números inteiros da menor unidade (1999 centavos), ou em um tipo decimal como o `Decimal` do Python. Assim cada centavo fica exato.

**Para ler mais:** [o guia do Python sobre os limites do ponto flutuante](https://docs.python.org/pt-br/3/tutorial/floatingpoint.html) e [o MDN sobre números em JavaScript](https://developer.mozilla.org/pt-BR/docs/Web/JavaScript/Reference/Global_Objects/Number).
