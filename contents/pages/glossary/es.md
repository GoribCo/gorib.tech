---
# /glossary/. Terms (##) are the same English words, in the same order, in every language: a link to /glossary/#cache works in all of them.
title: "Glosario"
description: "Palabras técnicas comunes, explicadas en una o dos frases."
---

## Agent

Un programa en el que un modelo de lenguaje decide el siguiente paso: usa herramientas, mira los resultados y sigue hasta terminar la tarea.

## Algorithm

Un conjunto de pasos claros para resolver un problema o hacer una tarea, como ordenar una lista.

## API

Las reglas con las que un programa le pide algo a otro. Una app del clima usa la API de un servicio meteorológico para obtener el pronóstico de hoy.

## Authentication

Comprobar quién es alguien, por ejemplo con una contraseña o una passkey. Lo que esa persona puede hacer después es otra cuestión: la autorización.

## Backend

La parte de una app que se ejecuta en servidores, fuera de la vista del usuario. Guarda los datos y aplica las reglas.

## Backup

Una copia de los datos en otro lugar, para el día en que se pierda el original. Solo cuenta cuando has probado a restaurarla.

## Binary

Una forma de escribir números con solo dos cifras, 0 y 1. Las computadoras guardan todo así.

## Bug

Un error en un programa que hace que funcione mal.

## Cache

Una copia de datos guardada en un lugar más rápido o cercano, para no tener que pedirlos o calcularlos otra vez.

## CDN

Content Delivery Network: servidores en muchos lugares que guardan copias de los archivos, para que cada visitante los reciba desde cerca.

## Certificate

Un archivo que demuestra que un servidor pertenece de verdad al nombre de la barra de direcciones. Los navegadores lo necesitan para HTTPS.

## CI/CD

Integración y entrega continuas: después de cada cambio, las máquinas compilan y prueban el programa y lo dejan listo para publicar, o lo publican.

## Client

El programa que pide algo, como tu navegador. El servidor le responde.

## Container

Un programa empaquetado con todo lo que necesita, para que funcione igual en cualquier computadora. Docker es la herramienta más conocida.

## Cookie

Un pequeño texto que un sitio guarda en tu navegador. El navegador lo devuelve con cada petición, por ejemplo para que sigas con la sesión iniciada.

## CPU

El chip principal de una computadora. Ejecuta las instrucciones de los programas.

## Database

Un programa que guarda datos de forma ordenada y los encuentra rápido.

## Dependency

Código de otra persona que tu programa necesita para funcionar, como un paquete de npm o PyPI.

## Deploy

Poner una nueva versión de un programa donde la gente pueda usarla, por ejemplo en un servidor.

## DNS

El sistema que convierte un nombre como `example.com` en la dirección IP de un servidor.

## Embedding

Una lista de números que representa el significado de un texto o una imagen. Significados parecidos dan números parecidos, así que se puede buscar por significado.

## Encryption

Transformar datos para que solo pueda leerlos quien tiene la clave correcta.

## Firewall

Un filtro que decide qué conexiones de red pueden pasar y cuáles se bloquean.

## Frontend

La parte de un sitio o una app que la gente ve y usa: textos, botones y formularios.

## Git

Una herramienta que guarda el historial de tus archivos, para ver cada cambio y volver a una versión anterior.

## Hash

Un valor de longitud fija calculado a partir de datos. Los mismos datos dan siempre el mismo hash. Si es un hash criptográfico, en la práctica nadie puede recuperar los datos a partir de él.

## HTTP

Las reglas que usan navegadores y servidores para intercambiar páginas web. HTTPS es lo mismo, pero cifrado.

## Idempotent

Hacerlo dos veces tiene el mismo efecto que hacerlo una. Así es seguro repetir una petición cuando no llegó respuesta.

## Index

Datos adicionales que ayudan a una base de datos a encontrar filas sin leer toda la tabla, como el índice al final de un libro.

## IP address

El número que identifica a un dispositivo en una red, como `192.0.2.1`.

## JOIN

La parte de una consulta SQL que une filas de dos tablas, como cada pedido con el nombre de su cliente.

## JSON

Un formato de texto para datos que leen tanto personas como programas, como `{"name": "Asha"}`. Lo usan la mayoría de las API web.

## Kafka

Un sistema que guarda un largo registro de eventos. Muchos programas escriben en él y muchos leen de él, cada uno a su ritmo.

## Kubernetes

Un sistema que ejecuta contenedores en muchas computadoras. Tú describes qué debe funcionar, y él inicia, reemplaza y mueve contenedores para mantenerlo así.

## Latency

El tiempo entre pedir algo y el momento en que empieza a llegar la respuesta.

## Library

Código ya hecho para una tarea concreta, que usas en tu programa en vez de escribirlo tú.

## LLM

Large language model, un gran modelo de lenguaje: un programa que aprendió de enormes cantidades de texto a predecir la siguiente palabra. Es la base de los chatbots.

## Load balancer

Un programa o aparato delante de varios servidores que reparte las peticiones entre ellos.

## Lock

Una forma de asegurar que solo un hilo o una transacción cambie algo a la vez. Los demás esperan.

## Log

Un registro, línea por línea, de lo que hizo un programa y cuándo. Es el primer lugar donde mirar cuando algo falla.

## Microservice

Una parte pequeña e independiente de un sistema mayor, con su propia tarea y normalmente su propia base de datos. Las partes se comunican por la red.

## Migration

Un cambio planificado en la estructura de una base de datos, como una columna nueva, escrito en un archivo para que se ejecute igual en todas partes.

## Port

Un número que indica para qué programa de una computadora es una conexión de red. Los sitios web usan normalmente el 443.

## Primary key

La columna (o columnas) que identifica cada fila de una tabla, como un número de pedido. Dos filas no pueden tener la misma.

## Process

Un programa en ejecución, con su propia memoria. Normalmente, un proceso no puede leer la memoria de otro.

## Prompt

El texto que le das a un modelo de lenguaje: la tarea, las reglas y la información que necesita.

## Proxy

Un programa entre otros dos que transmite sus mensajes. Por el camino puede revisarlos, cambiarlos o guardarlos.

## Pull request

Una propuesta para incorporar tus cambios a un proyecto. Otras personas los leen y comentan antes de que formen parte del código.

## Query

Una pregunta que le haces a una base de datos, a menudo escrita en SQL: por ejemplo, todos los pedidos de la semana pasada.

## Queue

Una fila de tareas o mensajes en espera: lo que llegó primero se atiende primero. El trabajo lento espera ahí mientras el usuario sigue.

## RAG

Retrieval-augmented generation: el programa busca primero textos que encajen y se los da al modelo de lenguaje junto con la pregunta.

## RAM

La memoria rápida donde la computadora tiene los datos con los que está trabajando. Se vacía cuando se apaga.

## Replication

Mantener los mismos datos en varios servidores, para leer más rápido y no perder nada cuando uno falla.

## REST

Un estilo habitual de API web: cada cosa tiene una dirección, y los métodos HTTP como `GET` y `POST` dicen qué hacer con ella.

## Rollback

Volver al estado anterior a un cambio: una versión previa de un programa, o la base de datos antes de una transacción sin terminar.

## Schema

La descripción de cómo están organizados los datos: qué tablas y campos hay, y qué tipo de valor guarda cada uno.

## Server

Un programa, o la computadora en la que se ejecuta, que responde a las peticiones de otros programas.

## Session

El tiempo entre iniciar y cerrar sesión. El servidor recuerda quién eres, normalmente con ayuda de una cookie.

## Sharding

Dividir una base de datos grande en partes en distintos servidores, por ejemplo por cliente, porque uno solo ya no basta.

## SQL injection

Un ataque en el que alguien escribe un trozo de SQL en un formulario y la base de datos lo ejecuta. Las consultas con parámetros lo evitan.

## Thread

Una línea de trabajo dentro de un proceso. Los hilos de un mismo proceso comparten su memoria.

## Timeout

El tiempo máximo que un programa espera una respuesta antes de rendirse.

## Token

Dos significados: un trozo de texto, a menudo parte de una palabra, con el que trabaja un modelo de lenguaje; o una cadena que demuestra a una API quién eres.

## Transaction

Varios cambios en una base de datos que cuentan como uno: o se hacen todos, o ninguno.

## Webhook

Una petición que otro servicio envía a tu servidor cuando ocurre algo, para que no tengas que preguntar todo el tiempo.

## XSS

Cross-site scripting: un ataque que mete un script ajeno en una página web, donde se ejecuta en el navegador de los visitantes.
