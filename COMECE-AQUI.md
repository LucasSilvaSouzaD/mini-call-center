# Comece aqui

> 🇺🇸 Start here. In every file, Portuguese comes first and English right below, like this.

Você vai construir uma central de chamadas, **uma peça por vez**. Primeiro leia no
[README](README.md) a parte "O caminho de uma chamada": é o que vai estar funcionando no fim.

> 🇺🇸 You will build a call center, **one piece at a time**. First read "O caminho de uma chamada" in the
> [README](README.md): it is what will be working at the end.

## Como funciona

O projeto já tem os **testes prontos**. Um teste é uma pergunta do tipo "se eu criar uma chamada, a API
responde 201?". Hoje a resposta é não, porque o código ainda não existe. Você escreve o código, e a
resposta vira sim.

> 🇺🇸 The **tests are ready**. A test is a question such as "if I create a call, does the API answer
> 201?". Today the answer is no, because the code does not exist yet. You write the code and the answer
> becomes yes.

## Um erro por vez

Deixe este comando aberto em um terminal, ao lado do editor:

> 🇺🇸 Keep this command open in a terminal, next to your editor:

```bash
npm install      # só na primeira vez / only the first time
npm run watch
```

Ele mostra **uma tarefa e um erro só**: em qual arquivo escrever, o que era esperado e o que seu
código deu. Salvou o arquivo? Ele roda de novo sozinho e mostra o próximo.

> 🇺🇸 It shows **one task and one error only**: which file to write in, what was expected and what your
> code gave. When you save the file, it runs again by itself and shows the next one.

```
👉 1.1 ⭐   3/9  API: criar e consultar chamadas

✏️  Escreva em / Write in:  src/application/simple-calls.ts
                            src/http/app.ts

RESOLVA SÓ ESTE AGORA  FIX ONLY THIS ONE NOW
❌ responde 404 para um id que não existe

O teste esperava / The test expected:  404
Seu código deu    / Your code gave:     500
```

| Comando | Para quê | What for |
|---|---|---|
| `npm run watch` | trabalhar: um erro por vez, sozinho | to work: one error at a time, by itself |
| `npm run watch -- 1.2` | ficar em uma tarefa só | stay on a single task |
| `npm run next` | o mesmo, uma vez só | the same, only once |
| `npm run day2` | começar um dia específico | start a specific day |
| `npm run progress` | ver todas as tarefas | see all the tasks |

## O roteiro

| Dia | O que a central ganha | Tema da vaga | Guia |
|---|---|---|---|
| **1**, ter 29 | uma API que recebe chamadas e não trava | Node.js | [dia-1-node.md](docs/dia-1-node.md) |
| **2**, qua 30 | regras, atendentes e avisos bem separados | OOP, SOLID, Design Patterns | [dia-2-oop.md](docs/dia-2-oop.md) |
| **3**, qui 31 | um banco de verdade, rápido com muitos dados | PostgreSQL | [dia-3-postgresql.md](docs/dia-3-postgresql.md) |
| **4**, sex 01 | a fila e o discador: ela começa a ligar | Redis, Bull | [dia-4-redis-bull.md](docs/dia-4-redis-bull.md) |
| **5**, sáb 02 | seus testes, Docker e verificação automática | Testes, Docker, CI | [dia-5-testes-docker.md](docs/dia-5-testes-docker.md) |
| **6**, dom 03 | você explicando tudo em voz alta | VoIP e entrevista | [dia-6-voip-entrevista.md](docs/dia-6-voip-entrevista.md) |
| Extra | painel ao vivo e avisos para outros sistemas | tempo real | [extras-websocket-rabbitmq.md](docs/extras-websocket-rabbitmq.md) |

> 🇺🇸 Day 1: an API that receives calls and does not freeze. Day 2: rules, agents and announcements,
> well separated. Day 3: a real database, fast with a lot of data. Day 4: the queue and the dialer: it
> starts calling. Day 5: your tests, Docker and automatic checks. Day 6: you explaining it all out loud.
> Extra: a live dashboard and announcements to other systems.

Os Dias 1 e 2 só precisam do Node. Do Dia 3 em diante, abra o Docker Desktop e rode
`npm run infra:up`.

> 🇺🇸 Days 1 and 2 only need Node. From Day 3 on, open Docker Desktop and run `npm run infra:up`.

## O método

1. Leia a tarefa no guia do dia. O comentário dentro do arquivo tem o passo a passo.
2. Escreva até o teste ficar verde. Só então leia o próximo.
3. Travou por 20 minutos? Abra o mesmo arquivo dentro de `solutions/`, entenda, **feche** e escreva de
   memória.
4. Faça a parte "Quebre de propósito". O que você quebra, você não esquece.
5. Responda às perguntas do CTO **em voz alta** antes de abrir a resposta.

> 🇺🇸 1. Read the task in the guide of the day. The comment inside the file has the steps. 2. Write until
> the test is green. Only then read the next one. 3. Stuck for 20 minutes? Open the same file inside
> `solutions/`, understand it, **close it** and write it from memory. 4. Do the "break it" part. 5. Answer
> the CTO questions **out loud** before opening the answer.

**Pouco tempo?** Faça só as tarefas com ⭐. As outras também são usadas pela central: se pular uma,
copie o arquivo dela de `solutions/` antes de ligar o discador no Dia 4.

> 🇺🇸 **Short on time?** Do only the ⭐ tasks. The others are also used by the call center: if you skip
> one, copy its file from `solutions/` before starting the dialer on Day 4.

## Meus números

Anote durante a semana. Na entrevista, um número que você mediu vale mais que uma definição.

> 🇺🇸 Write them down during the week. In the interview, a number you measured is worth more than a
> definition.

| O que medir | Comando | Antes | Depois |
|---|---|---|---|
| Pior espera da API durante o relatório | `npm run demo:block` | ____ ms | ____ ms |
| Próximas chamadas para discar, com 100 mil | `npm run db:explain` | ____ ms | ____ ms |
| Histórico de um número, com 100 mil | `npm run db:explain` | ____ ms | ____ ms |
| Exportar 1 milhão de chamadas | `npm run demo:export` | ____ s | ____ s |
| Cópias quebradas que meus testes pegaram | `npm run mutants` | – | ____ / 5 |

## Antes de subir para o GitHub

- A pasta `solutions/` já está no `.gitignore`: as respostas ficam só no seu computador.
- Este arquivo e a pasta `docs/` são material de estudo. Pode deixar ou apagar no fim.
- Faça um commit por tarefa, como `feat: add calls API`. O histórico mostra como você trabalha.

> 🇺🇸 The `solutions/` folder is already in `.gitignore`: the answers stay on your computer. This file and
> `docs/` are study material: keep or delete them at the end. Make one commit per task, such as
> `feat: add calls API`. The history shows how you work.

```bash
git init -b main
git add -A
git commit -m "chore: project skeleton and tests"
```
