# Mini Central de Chamadas

Uma central de chamadas em miniatura. Você pede uma ligação pela API, ela entra em uma fila, um
discador liga, tenta de novo se der ocupado e entrega a chamada a um atendente. A telefonia é
**simulada**: nenhum telefone toca de verdade.

> 🇺🇸 A call center in miniature. You request a call through the API, it enters a queue, a dialer
> calls, tries again if the line is busy and hands the call to an agent. The telephony is
> **simulated**: no real phone rings.

`Node.js` · `TypeScript` · `PostgreSQL` · `Redis` · `BullMQ` · `Docker` · `React` · `WebSocket` · `RabbitMQ`

## Objetivo

Praticar, em um sistema pequeno, os problemas que uma plataforma de telefonia tem todos os dias:
muitas chamadas ao mesmo tempo, falhas da operadora, relatórios grandes e trabalho que não pode se
perder nem se repetir.

É um projeto de estudo. O sistema foi entregue funcionando, **com problemas reais colocados de propósito**. O
exercício é o do dia a dia: receber a reclamação, reproduzir, achar a causa, consertar e provar com um teste. Os
consertos aparecem no histórico de commits.

> 🇺🇸 **Goal:** practice, in a small system, the problems a telephony platform has every day: many calls at once, provider
> failures, big reports, and work that must not be lost or repeated. It is a study project. The system was delivered
> working, **with real problems planted on purpose**. The exercise is the daily job: get the complaint, reproduce it,
> find the cause, fix it and prove it with a test. The fixes are in the commit history.

**[Os chamados e o roteiro](COMECE-AQUI.md)** · **[O modelo de negócio](docs/0-o-negocio.md)**

> 🇺🇸 The tickets and the plan · the business model

## O caminho de uma chamada

```mermaid
flowchart LR
  C[Cliente] -->|POST /calls| A[API]
  A -->|1. salva: na fila| P[(PostgreSQL)]
  A -->|2. enfileira| R[(Redis + BullMQ)]
  R -->|3. entrega| D[Discador]
  D -->|4. liga| T[Operadora simulada]
  T -->|atendeu / ocupado| D
  D -->|5. salva o resultado| P
  D -->|6. avisa| S[Painel em React]
  D -.->|ocupado: espera e tenta de novo| R
```

1. A **API** recebe `{ "from": "1000", "to": "+5511999990000" }`, salva a chamada como `queued` (na
   fila) e responde na hora.
2. A chamada entra na **fila**.
3. O **discador**, um processo separado, pega a chamada e muda para `dialing` (discando).
4. A **operadora simulada** espera um pouco e sorteia: atendeu, ocupado, não atendeu ou erro.
5. Atendeu: vira `answered` e vai para o **atendente** menos ocupado. Deu ocupado: volta para a fila
   e tenta de novo, até 3 vezes. Depois disso, `failed`.

> 🇺🇸 1. The **API** receives the request, saves the call as `queued` and answers right away. 2. The
> call enters the **queue**. 3. The **dialer**, a separate process, takes it and changes it to
> `dialing`. 4. The **simulated telephony company** waits a little and picks a random ending.
> 5. Answered: it becomes `answered` and goes to the least busy **agent**. Busy: back to the queue, up
> to 3 attempts. After that, `failed`.

## O que roda

| Parte | O que faz | Comando |
|---|---|---|
| **API** | recebe chamadas, campanhas em CSV e pedidos de relatório | `npm run dev` |
| **Discador** (worker) | pega chamadas da fila e liga | `npm run dev:worker` |
| **PostgreSQL** | guarda chamadas, atendentes e histórico | `npm run infra:up` |
| **Redis** | guarda a fila e o cache do resumo | `npm run infra:up` |
| **Tela em React** | a central ao vivo e os problemas desenhados | junto com a API / with the API |
| **RabbitMQ** (extra) | avisa cobrança e relatórios que a chamada acabou | `npm run infra:extras` |

> 🇺🇸 **What runs:** the **API** receives calls, CSV campaigns and report requests. The **dialer**
> (worker) takes calls from the queue and dials. **PostgreSQL** stores calls, agents and history.
> **Redis** holds the queue and the summary cache. The **React screen** shows the live call
> center and the problems, drawn. Extra: **RabbitMQ** tells billing and reports that a call ended.

### Rotas

| Rota | Para que serve | What it is for |
|---|---|---|
| `POST /calls` | pedir uma chamada | request a call |
| `GET /calls/:id` | ver como ela está | see how it is going |
| `POST /campaigns` | importar uma lista em CSV | import a CSV list |
| `GET /reports/summary` | quantas em cada status | how many in each status |
| `GET /reports/recent` | as últimas 20 chamadas | the latest 20 calls |
| `GET /reports/agents` | quantas cada atendente pegou | how many each agent took |
| `GET /reports/by-number?to=1101` | o histórico de um número | the history of one number |
| `GET /reports/calls.csv` | exportar tudo, em stream | export everything, as a stream |
| `GET /reports/quality?calls=1000` | qualidade da voz | voice quality |
| `GET /reports/quality-blocking?calls=1000` | o mesmo, sempre na thread principal, para comparar | the same, always on the main thread, to compare |
| `GET /health` | a API está viva? | is the API alive? |

## Como rodar

Precisa de Node 22 ou mais novo e do Docker Desktop.

> 🇺🇸 **How to run it.** You need Node 22 or newer and Docker Desktop.

```bash
npm install
npm run infra:up       # PostgreSQL e Redis
npm run db:migrate     # cria as tabelas / creates the tables

npm run dev            # terminal 1: API e tela em / API and screen at http://localhost:3000
npm run dev:worker     # terminal 2: discador / dialer
npm run demo:call      # terminal 3: cria uma chamada e acompanha / creates a call and follows it
```

Só quer ver a tela? `npm run dev:memory` funciona sem Docker, mas ninguém disca.

> 🇺🇸 Just want to see the screen? `npm run dev:memory` works without Docker, but nobody dials.

## Decisões

O desenho que o sistema segue. Alguns chamados são justamente lugares onde o código fugia dele.

> 🇺🇸 The design the system follows. Some tickets are exactly places where the code had drifted from it.

| Decisão | Por quê | Why |
|---|---|---|
| Fila entre a API e o discador | a API responde rápido, e um pico espera em vez de derrubar tudo | the API answers fast, and a peak waits instead of taking everything down |
| O id da chamada é o id do job | enfileirar duas vezes não liga duas vezes | enqueuing twice does not call twice |
| Salvar `dialing` antes de ligar | se o discador morrer no meio, dá para saber e recuperar | if the dialer dies in the middle, we know it and recover |
| Regras dentro da classe `Call` | um status impossível não acontece | an impossible status cannot happen |
| Repositório como interface | testes rápidos em memória, PostgreSQL de verdade no sistema | fast tests in memory, real PostgreSQL in the system |
| Índice parcial só para a fila | cerca de 1% das linhas, então é pequeno e rápido | about 1% of the rows, so it is small and fast |
| Exportar por `id`, sem `OFFSET` | cada página custa o mesmo, mesmo com 1 milhão de linhas | each page costs the same, even with 1 million rows |

## Pastas

```
src/http/         rotas / routes
src/application/  casos de uso / use cases
src/domain/       regras, sem HTTP nem SQL / rules, without HTTP or SQL
src/infra/        PostgreSQL, Redis e a operadora antiga / and the old telephony company
src/dialer/       fila e discador / queue and dialer
src/campaigns/    importação de CSV / CSV import
src/reports/      relatório pesado / heavy report
src/history/      histórico em lotes / history in batches
src/realtime/     WebSocket
web/              a tela em React e SASS / the screen in React and SASS
src/messaging/    extra: RabbitMQ
src/main.ts       início da API / API start
src/worker.ts     início do discador / dialer start
tests/            testes, um grupo por dia / tests, one group per day
```

## Testes

```bash
npm test           # tudo, precisa do Docker / everything, needs Docker
npm run progress   # resumo por chamado / summary by ticket
```

Um teste vermelho é um chamado ainda aberto. / *A red test is a ticket still open.*

Unitários para as regras, integração com PostgreSQL e Redis de verdade, e um de aceitação que segue
uma chamada do pedido até o atendimento.

> 🇺🇸 Unit tests for the rules, integration tests with real PostgreSQL and Redis, and one acceptance
> test that follows a call from the request to the answer.

## Limites e próximos passos

- Se o Redis cair logo depois de salvar a chamada, ela fica `queued` e ninguém disca. O próximo passo
  é o padrão Outbox, ou uma rotina que enfileira de novo as chamadas esquecidas.
- A regra de horário (`dial-window.ts`) está pronta e testada, mas o discador ainda não a consulta.
- Não há login nem limite de uso por cliente.

> 🇺🇸 **Limits and next steps.** If Redis fails right after a call is saved, the call stays `queued` and
> nobody dials it: the next step is the Outbox pattern, or a job that enqueues forgotten calls again.
> The calling hours rule (`dial-window.ts`) is ready and tested, but the dialer does not use it yet.
> There is no login and no limit per customer.
