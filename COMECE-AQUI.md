# Comece aqui

> 🇺🇸 Start here. In every file, Portuguese comes first and English right below, like this.

Você entrou no time de uma central de chamadas. **O sistema está pronto e funciona**, mas os clientes estão
reclamando. Cada reclamação é um **chamado**: você vê o problema, descobre a causa, conserta e explica.

> 🇺🇸 You joined the team of a call center. **The system is ready and it works**, but the customers are complaining. Each
> complaint is a **ticket**: you see the problem, find the cause, fix it and explain it.

## Agora: os primeiros 15 minutos

1. Leia [o negócio](docs/0-o-negocio.md), uns 10 minutos.
2. Ligue a tela, sem Docker:

```bash
npm install            # o projeto ganhou o React / the project now has React
npm run dev:memory
```

3. Abra **http://localhost:3000** e clique em **Pedir o relatório pesado**. A barra vermelha é o seu primeiro chamado.
4. Abra o [Dia 1](docs/dia-1-node.md), no **chamado 1.2**. O 1.1 você já resolveu.
5. Em outro terminal, deixe ligado:

```bash
npm run watch
```

> 🇺🇸 **Now: the first 15 minutes.** 1. Read [the business](docs/0-o-negocio.md), about 10 minutes. 2. Start the screen, no
> Docker needed. 3. Open http://localhost:3000 and click **Ask for the heavy report**: the red bar is your first ticket.
> 4. Open [Day 1](docs/dia-1-node.md) at **ticket 1.2**. You already solved 1.1. 5. In another terminal, keep
> `npm run watch` on.

## Um problema por vez

O `npm run watch` mostra só o próximo chamado. Salvou o arquivo? Ele roda de novo sozinho.

> 🇺🇸 `npm run watch` shows only the next ticket. When you save a file, it runs again by itself.

```
👉 1.2 ⭐ 14/15  A central congela durante o relatório

💬 "Toda vez que o gerente pede o relatório de qualidade, ninguém consegue ligar."

🔎 Comece por / Start at:  src/http/app.ts

O TESTE QUE PROVA O PROBLEMA  THE TEST THAT PROVES IT
❌ a API responde aos outros enquanto calcula /reports/quality
```

| Comando | Para quê | What for |
|---|---|---|
| `npm run watch` | trabalhar: um chamado por vez | to work: one ticket at a time |
| `npm run watch -- 1.4` | ficar em um chamado só | stay on a single ticket |
| `npm run day2` | ir para um dia | go to a day |
| `npm run progress` | ver todos | see them all |

## A semana

| Dia | O tema da vaga | Guia |
|---|---|---|
| Antes | o modelo de negócio | [0-o-negocio.md](docs/0-o-negocio.md) |
| **1**, ter 29 | Node.js: event loop, worker threads, **streams** | [dia-1-node.md](docs/dia-1-node.md) |
| **2**, qua 30 | OOP, **SOLID**, Design Patterns, **DDD** | [dia-2-oop-ddd.md](docs/dia-2-oop-ddd.md) |
| **3**, qui 31 | **PostgreSQL**: JOIN, índice, transação, trava | [dia-3-postgresql.md](docs/dia-3-postgresql.md) |
| **4**, sex 01 | **Redis, fila (Bull), WebSocket** | [dia-4-redis-fila-websocket.md](docs/dia-4-redis-fila-websocket.md) |
| **5**, sáb 02 | **testes, Docker**, CI, **React** | [dia-5-testes-docker-react.md](docs/dia-5-testes-docker-react.md) |
| **6**, dom 03 | VoIP e entrevista simulada | [dia-6-voip-entrevista.md](docs/dia-6-voip-entrevista.md) |
| Extra | RabbitMQ | [extra-rabbitmq.md](docs/extra-rabbitmq.md) |

**Pouco tempo?** Só os ⭐. Do Dia 3 em diante, e para ver a central ligar de verdade, abra o Docker Desktop:

> 🇺🇸 **Short on time?** Only the ⭐. From Day 3 on, and to see the call center really dial, open Docker Desktop:

```bash
npm run infra:up       # PostgreSQL e Redis
npm run db:migrate     # cria as tabelas / creates the tables
npm run dev            # terminal 1: API e tela / API and screen
npm run dev:worker     # terminal 2: o discador / the dialer
```

## O método

1. **Veja** o problema acontecer antes de mexer.
2. **Escreva a hipótese:** "acho que acontece porque ____".
3. Travou por 20 minutos? Dica 1, depois Dica 2. Só então o mesmo arquivo em `solutions/`: entenda, **feche** e
   escreva de memória.
4. **Explique** em voz alta. Se não sai em três frases, ainda não está entendido.

> 🇺🇸 1. **See** the problem happen before touching anything. 2. **Write your guess:** "I think it happens because ____".
> 3. Stuck for 20 minutes? Hint 1, then Hint 2. Only then the same file in `solutions/`: understand it, **close it**
> and write it from memory. 4. **Explain it** out loud. If it does not fit in three sentences, it is not clear yet.

**Desconfie dos comentários.** Como em um sistema de verdade, algum pode estar errado. O teste é quem manda.

> 🇺🇸 **Be suspicious of the comments.** As in a real system, some may be wrong. The test decides.

## Meus números

Na entrevista, um número que você mediu vale mais que uma definição.

> 🇺🇸 In the interview, a number you measured is worth more than a definition.

| Chamado | Comando | Antes | Depois |
|---|---|---|---|
| 1.2 pior espera da API | `npm run demo:block` | ____ ms | ____ ms |
| 1.3 gravações para 500 eventos | `npm run demo:history` | ____ | ____ |
| 1.4 memória para 2 milhões de contatos | `npm run demo:import` | ____ MB | ____ MB |
| 3.3 próximas chamadas, com 100 mil | `npm run db:explain` | ____ ms | ____ ms |
| 3.4 pessoas que receberam ligação em dobro | `npm run demo:claim` | ____ | ____ |
| 3.7 exportação | `npm run demo:export` | ____ s | ____ s |
| 5.1 cópias quebradas que meus testes pegaram | `npm run mutants` | – | ____ / 5 |
| 5.3 tamanho da imagem | `docker images central` | ____ MB | ____ MB |

## Todos os chamados

| | Reclamação | Complaint |
|---|---|---|
| 1.1 ⭐ | Criar e consultar chamadas | Create and read calls |
| 1.2 ⭐ | A central congela durante o relatório | The call center freezes during the report |
| 1.3 ⭐ | O histórico afoga o banco no pico | The history floods the database at peak time |
| 1.4 ⭐ | Uma planilha grande derruba a API | A big spreadsheet takes the API down |
| 1.5  | Pago 10 linhas e 9 ficam paradas | I pay for 10 lines and 9 stay idle |
| 2.1 ⭐ | Uma chamada que falhou aparece como atendida | A failed call shows up as answered |
| 2.2 ⭐ | O status muda sem ninguém salvar | The status changes without anyone saving |
| 2.3 ⭐ | A planilha do cliente é toda recusada | The customer's spreadsheet is fully rejected |
| 2.4 ⭐ | Deu erro 500, tentei de novo, ligaram duas vezes | Got a 500, tried again, they called twice |
| 2.5 ⭐ | A atendente nova recebe todas as chamadas | The new agent gets every call |
| 3.1 ⭐ | A tela de chamadas recentes está lenta | The recent calls screen is slow |
| 3.2 ⭐ | Os atendentes somem e ninguém recebe chamadas | The agents vanish and nobody gets calls |
| 3.3 ⭐ | O banco lê 100 mil linhas para achar 20 | The database reads 100,000 rows to find 20 |
| 3.4 ⭐ | Dois discadores ligaram para a mesma pessoa | Two dialers called the same person |
| 3.5  | A busca mostrou chamadas de outros números | The search showed calls of other numbers |
| 3.6  | Depois de alguns erros, a API para | After some errors, the API stops |
| 3.7  | A exportação começa rápida e vai parando | The export starts fast and slows to a crawl |
| 4.1 ⭐ | O cliente foi atendido e o telefone tocou de novo | The customer was helped and the phone rang again |
| 4.2 ⭐ | Chamadas ficam "na fila" para sempre | Calls stay "queued" forever |
| 4.3 ⭐ | O discador reinicia e passa do limite de tentativas | The dialer restarts and goes over the attempt limit |
| 4.4 ⭐ | Dois painéis, dois números diferentes | Two dashboards, two different numbers |
| 4.5  | O painel mostra números velhos e cai com o Redis | The dashboard shows old numbers and goes down with Redis |
| 4.6  | Recusei a ligação e ligaram mais duas vezes | I declined the call and they called twice more |
| 4.7  | O discador leva 10 segundos para desligar | The dialer takes 10 seconds to shut down |
| 5.1 ⭐ | Ninguém testa a regra de horário | Nobody tests the calling hours |
| 5.2 ⭐ | A prova final: a central inteira | The final proof: the whole call center |
| 5.3 ⭐ | A imagem é enorme e roda como root | The image is huge and runs as root |
| 5.4  | A API morre ao subir com o Compose | The API dies when Compose starts |
| 5.5  | Um pull request quebrado entrou na main | A broken pull request got into main |
| 5.6 ⭐ | Cada aviso aparece duas vezes na tela | Each event shows up twice on the screen |
| B  | A cobrança perde chamadas | Billing loses calls |

## Subir para o GitHub

Pode usar `git add .` sem medo: `solutions/`, `node_modules/` e `.env` já estão no `.gitignore`.

Faça um commit por chamado, contando o problema e o conserto. O histórico vira prova do seu raciocínio:

> 🇺🇸 You can use `git add .` safely: `solutions/`, `node_modules/` and `.env` are already in `.gitignore`. Make one commit
> per ticket, telling the problem and the fix. The history becomes proof of how you think:

```bash
git commit -m "fix: run the quality report in a worker thread so the API does not freeze"
```
