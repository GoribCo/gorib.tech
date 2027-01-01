---
# /glossary/. Terms (##) are the same English words, in the same order, in every language: a link to /glossary/#cache works in all of them.
title: "Glossário"
description: "Palavras comuns de tecnologia, explicadas em uma ou duas frases."
---

## Agent

Um programa em que um modelo de linguagem decide o próximo passo: usa ferramentas, olha os resultados e continua até terminar a tarefa.

## Algorithm

Um conjunto de passos claros para resolver um problema ou fazer uma tarefa, como ordenar uma lista.

## API

As regras pelas quais um programa pede algo a outro. Um app de clima usa a API de um serviço de meteorologia para obter a previsão de hoje.

## API gateway

Uma única entrada na frente de vários serviços. Verifica quem está pedindo, limita a frequência e repassa cada requisição ao serviço certo.

## Authentication

Verificar quem é a pessoa, por exemplo com uma senha ou uma passkey. O que ela pode fazer depois é outra questão: a autorização.

## Autoscaling

Adicionar servidores automaticamente quando há mais trabalho e removê-los quando há menos.

## Backend

A parte de um app que roda em servidores, fora da vista do usuário. Guarda os dados e aplica as regras.

## Backup

Uma cópia dos dados em outro lugar, para o dia em que o original se perder. Só vale depois que você testou a restauração.

## Binary

Um jeito de escrever números com apenas dois algarismos, 0 e 1. Os computadores guardam tudo assim.

## Bug

Um erro em um programa que faz com que ele funcione mal.

## Bulkhead

Um limite para o que uma parte do sistema pode usar, para que uma parte lenta não tire tudo das outras. O nome vem das paredes internas de um navio.

## Cache

Uma cópia de dados guardada em um lugar mais rápido ou mais próximo, para não precisar buscar ou calcular de novo.

## CDN

Content Delivery Network: servidores em muitos lugares que guardam cópias dos arquivos, para que cada visitante os receba de perto.

## Certificate

Um arquivo que prova que um servidor pertence mesmo ao nome da barra de endereços. Os navegadores precisam dele para o HTTPS.

## CI/CD

Integração e entrega contínuas: depois de cada mudança, as máquinas compilam e testam o programa e o deixam pronto para publicar, ou já o publicam.

## Circuit breaker

Uma chave no código que para de chamar um serviço depois de muitas falhas e, depois de um tempo, tenta de novo com cuidado.

## Client

O programa que pede algo, como o seu navegador. O servidor responde.

## Connection pool

Um grupo de conexões abertas com o banco de dados que o programa guarda e compartilha, porque abrir uma nova a cada vez é lento.

## Container

Um programa empacotado com tudo de que precisa, para rodar igual em qualquer computador. Docker é a ferramenta mais conhecida.

## Cookie

Um pequeno texto que um site guarda no seu navegador. O navegador o devolve em cada requisição, por exemplo para você continuar conectado.

## CPU

O chip principal do computador. Ele executa as instruções dos programas.

## Database

Um programa que guarda dados de forma organizada e os encontra rápido.

## Dead letter queue

Um lugar separado para as mensagens que falharam várias vezes, para que não bloqueiem as outras e alguém possa examiná-las.

## Dependency

Código de outra pessoa de que o seu programa precisa para funcionar, como um pacote do npm ou do PyPI.

## Deploy

Colocar uma nova versão de um programa onde as pessoas possam usá-la, por exemplo em um servidor.

## DNS

O sistema que transforma um nome como `example.com` no endereço IP de um servidor.

## Embedding

Uma lista de números que representa o significado de um texto ou imagem. Significados parecidos dão números parecidos, então dá para buscar pelo significado.

## Encryption

Transformar dados para que só quem tem a chave certa consiga ler.

## Eventual consistency

As cópias dos dados podem ficar diferentes por um tempo depois de uma mudança, mas no fim ficam iguais se nada mais mudar.

## Fallback

O que um programa faz ou mostra no lugar quando a primeira opção não funciona, como uma cópia mais antiga.

## Firewall

Um filtro que decide quais conexões de rede podem passar e quais são bloqueadas.

## Frontend

A parte de um site ou app que as pessoas veem e usam: textos, botões e formulários.

## Git

Uma ferramenta que guarda o histórico dos seus arquivos, para ver cada mudança e voltar a uma versão anterior.

## Hash

Um valor de tamanho fixo calculado a partir de dados. Os mesmos dados sempre geram o mesmo hash. Se for um hash criptográfico, na prática ninguém consegue recuperar os dados a partir dele.

## Health check

Uma pergunta curta enviada com regularidade a um servidor para saber se ele consegue trabalhar. Se não responder, não recebe mais requisições.

## HTTP

As regras que navegadores e servidores usam para trocar páginas web. HTTPS é a mesma coisa, com criptografia.

## Idempotent

Fazer duas vezes tem o mesmo efeito que fazer uma. Assim é seguro repetir uma requisição quando a resposta não chegou.

## Index

Dados extras que ajudam o banco de dados a encontrar linhas sem ler a tabela inteira, como o índice no fim de um livro.

## IP address

O número que identifica um aparelho em uma rede, como `192.0.2.1`.

## JOIN

A parte de uma consulta SQL que junta linhas de duas tabelas, como cada pedido com o nome do seu cliente.

## JSON

Um formato de texto para dados que pessoas e programas conseguem ler, como `{"name": "Asha"}`. A maioria das APIs web o usa.

## JWT

JSON Web Token: um texto assinado que diz quem você é. O servidor pode verificá-lo sem consultar um banco de dados, mas quem o tiver consegue lê-lo.

## Kafka

Um sistema que guarda um longo registro de eventos. Muitos programas escrevem nele e muitos leem dele, cada um no seu ritmo.

## Kubernetes

Um sistema que roda contêineres em muitos computadores. Você descreve o que deve rodar, e ele inicia, substitui e move contêineres para manter tudo assim.

## Latency

O tempo entre pedir algo e o momento em que a resposta começa a chegar.

## Library

Código pronto para uma tarefa específica, que você usa no seu programa em vez de escrever o seu.

## LLM

Large language model, um grande modelo de linguagem: um programa que aprendeu com enormes quantidades de texto a prever a próxima palavra. É a base dos chatbots.

## Load balancer

Um programa ou aparelho na frente de vários servidores que distribui as requisições entre eles.

## Lock

Uma forma de garantir que só uma thread ou transação mude algo por vez. As outras esperam.

## Log

Um registro, linha por linha, do que um programa fez e quando. É o primeiro lugar para olhar quando algo dá errado.

## Microservice

Uma parte pequena e independente de um sistema maior, com sua própria tarefa e em geral seu próprio banco de dados. As partes conversam pela rede.

## Migration

Uma mudança planejada na estrutura de um banco de dados, como uma coluna nova, escrita em um arquivo para rodar igual em todo lugar.

## NAT

Network Address Translation: o roteador troca os endereços privados pelo seu próprio endereço público, para que muitos dispositivos possam compartilhá-lo.

## Observability

O quanto você consegue ver de fora o que acontece dentro de um sistema, com a ajuda de métricas, logs e traces.

## Port

Um número que diz para qual programa de um computador é uma conexão de rede. Sites normalmente usam a 443.

## Primary key

A coluna (ou colunas) que identifica cada linha de uma tabela, como o número de um pedido. Duas linhas não podem ter a mesma.

## Process

Um programa em execução, com sua própria memória. Normalmente, um processo não pode ler a memória de outro.

## Prompt

O texto que você dá a um modelo de linguagem: a tarefa, as regras e as informações de que ele precisa.

## Proxy

Um programa entre outros dois que repassa as mensagens. No caminho, pode verificá-las, mudá-las ou guardá-las.

## Pull request

Uma proposta para incluir suas mudanças em um projeto. Outras pessoas leem e comentam antes que elas façam parte do código.

## Query

Uma pergunta que você faz a um banco de dados, muitas vezes escrita em SQL: por exemplo, todos os pedidos da semana passada.

## Queue

Uma fila de tarefas ou mensagens em espera: o que chegou primeiro é tratado primeiro. O trabalho lento espera ali enquanto o usuário continua.

## RAG

Retrieval-augmented generation: o programa primeiro procura textos relacionados e os entrega ao modelo de linguagem junto com a pergunta.

## RAM

A memória rápida onde o computador mantém os dados com que está trabalhando. Ela se esvazia quando o computador é desligado.

## Rate limiting

Um limite de quantas requisições cada cliente pode enviar em certo tempo.

## Replication

Manter os mesmos dados em vários servidores, para ler mais rápido e não perder nada quando um falha.

## REST

Um estilo comum de API web: cada coisa tem um endereço, e métodos HTTP como `GET` e `POST` dizem o que fazer com ela.

## Rollback

Voltar ao estado anterior a uma mudança: uma versão antiga de um programa, ou o banco de dados antes de uma transação não concluída.

## Schema

A descrição de como os dados são organizados: quais tabelas e campos existem, e que tipo de valor cada um guarda.

## Server

Um programa, ou o computador em que ele roda, que responde aos pedidos de outros programas.

## Session

O tempo entre entrar e sair. O servidor lembra quem você é, em geral com a ajuda de um cookie.

## Sharding

Dividir um banco de dados grande em partes em servidores diferentes, por exemplo por cliente, porque um só já não basta.

## SQL injection

Um ataque em que alguém digita um pedaço de SQL em um formulário e o banco de dados o executa. Consultas com parâmetros evitam isso.

## Subnet

Uma faixa de endereços IP que ficam juntos, como `192.168.1.0/24`. Os dispositivos dela se comunicam entre si sem um roteador.

## TCP

As regras com que dois programas trocam dados para que tudo chegue, e na ordem certa. Sites e bancos de dados usam o TCP.

## Thread

Uma linha de trabalho dentro de um processo. As threads de um mesmo processo compartilham a memória dele.

## Timeout

O tempo máximo que um programa espera por uma resposta antes de desistir.

## Token

Dois significados: um pedaço de texto, muitas vezes parte de uma palavra, com que um modelo de linguagem trabalha; ou uma string que prova a uma API quem você é.

## Transaction

Várias mudanças em um banco de dados que contam como uma: ou todas acontecem, ou nenhuma.

## UDP

Uma forma simples de enviar mensagens avulsas sem verificar se chegam. Chamadas, jogos e DNS usam o UDP porque ele não espera.

## VPN

Virtual Private Network: um túnel criptografado pela internet até outra rede, por exemplo a da sua empresa.

## Webhook

Uma requisição que outro serviço envia ao seu servidor quando algo acontece, para você não precisar ficar perguntando.

## XSS

Cross-site scripting: um ataque que coloca um script de outra pessoa em uma página web, onde ele roda no navegador dos visitantes.
