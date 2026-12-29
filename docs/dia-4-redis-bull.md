# Dia 4: a central começa a ligar

Hoje é o dia mais importante. A API já recebe e guarda chamadas, mas ninguém liga. Você vai criar a
**fila** e o **discador**: um processo que sobrevive a linha ocupada, operadora fora do ar e até à
própria morte.

> 🇺🇸 **Day 4: the call center starts calling.** The most important day. The API receives and stores calls, but
> nobody dials. You will create the **queue** and the **dialer**: a process that survives a busy line, a
> provider that is down and even its own death.

**Bull ou BullMQ?** A vaga cita Bull. Aqui usamos o **BullMQ**, a versão atual do mesmo time. As ideias são
as mesmas: fila, worker, tentativas, backoff. Se perguntarem, diga exatamente isso.

> 🇺🇸 The job mentions Bull. Here we use **BullMQ**, the current version from the same team. The ideas are the
> same: queue, worker, attempts, backoff. If they ask, say exactly that.

## A ideia

**Por que uma fila?** `POST /calls` responde em milissegundos, e a ligação acontece depois, em outro
processo. Se chegarem 10 mil de uma vez, elas esperam a vez em vez de derrubar o sistema.

> 🇺🇸 **Why a queue?** `POST /calls` answers in milliseconds and the call happens later, in another process. If
> 10,000 arrive at once, they wait their turn instead of taking the system down.

**Backoff exponencial:** espere 1 s, depois 2 s, depois 4 s. Se a operadora está com problema, insistir
rápido piora.

> 🇺🇸 **Exponential backoff:** wait 1 s, then 2 s, then 4 s. If the provider is in trouble, insisting quickly
> makes it worse.

**Idempotência:** fazer duas vezes tem o mesmo efeito que fazer uma. A fila entrega **pelo menos uma vez**,
então um dia um job *vai* repetir. Sem isso, o cliente recebe duas ligações.

> 🇺🇸 **Idempotency:** doing it twice has the same effect as doing it once. The queue delivers **at least
> once**, so one day a job *will* repeat. Without it, the customer gets two calls.

**Cache com TTL:** guarde a resposta por alguns segundos. O TTL limita quanto tempo um dado velho vive,
mesmo se você esquecer de apagar.

> 🇺🇸 **Cache with TTL:** keep the answer for a few seconds. The TTL limits how long old data lives, even if you
> forget to delete it.

---

## ⭐ Tarefa 4.1: o discador

**O que é na central:** o coração. Pega uma chamada, liga, e decide: atendeu, tenta de novo ou desiste.

**Onde:** `src/dialer/dial-processor.ts`

**Passo a passo:** o comentário no arquivo tem 7 passos. Escreva nessa ordem e deixe o passo 7 por último:
é a chamada que ficou em `dialing` porque um discador morreu no meio. **É uma ótima história para a
entrevista.**

**Repare:** estes testes não usam a fila de verdade, porque a função recebe tudo de fora. É o Dia 2 se
pagando.

> 🇺🇸 **Task 4.1: the dialer.** *In the call center:* the heart. It takes a call, dials, and decides: answered,
> try again or give up. *Steps:* the comment in the file has 7. Write them in that order and leave step 7 for
> last: the call that stayed `dialing` because a dialer died in the middle. **It is a great interview story.**
> *Notice:* these tests do not use the real queue, because the function receives everything from outside. That
> is Day 2 paying off.

---

## ⭐ Tarefa 4.2: a fila de chamadas

**O que é na central:** o caminho entre a API e o discador.

**Onde:** `src/dialer/dial-queue.ts`

> 🇺🇸 **Task 4.2: the call queue.** *In the call center:* the path between the API and the dialer.

---

## Tarefa 4.3: resumo do painel com cache

**O que é na central:** o painel pede "quantas na fila, quantas atendidas?" o tempo todo. Contar tudo no
banco a cada pedido custa caro; o Redis responde por alguns segundos.

**Onde:** `src/infra/summary-cache.ts` e a rota `GET /reports/summary` em `src/http/app.ts`

**Dica:** "Redis fora do ar" significa que o `get` **rejeita**. Trate como "não achei".

> 🇺🇸 **Task 4.3: dashboard summary with cache.** *In the call center:* the dashboard asks "how many queued, how
> many answered?" all the time. Counting everything on each request is expensive; Redis answers for a few
> seconds. *Hint:* "Redis is down" means `get` **rejects**. Treat it as "not found".

---

## Ligue tudo e veja a central funcionar

Em `src/main.ts`, crie a fila e escute os avisos. Compare com `solutions/src/main.ts`, que também liga o
histórico, o cache e o desligamento correto.

> 🇺🇸 **Turn it all on.** In `src/main.ts`, create the queue and listen to the announcements. Compare with
> `solutions/src/main.ts`, which also connects the history, the cache and the proper shutdown.

```ts
const redis = new Redis(config.redisUrl);
const queue = new Queue<DialJob>(DIAL_QUEUE, { connection: redis });
events.on('call.created', (event) => enqueueDial(queue, event.callId));
```

```bash
npm run dev               # terminal 1: API
npm run dev:worker        # terminal 2: discador / dialer
npm run demo:call -- 10   # terminal 3: dez chamadas / ten calls
```

O discador usa as peças de todos os dias. Se ele reclamar de um `TODO`, falta aquela tarefa: faça ou copie
de `solutions/`.

> 🇺🇸 The dialer uses pieces from every day. If it complains about a `TODO`, that task is missing: do it or copy
> it from `solutions/`.

## Quebre de propósito

1. Desligue o discador (Ctrl+C), crie 5 chamadas e ligue de novo. Perdeu alguma?
2. Na 4.1, tire a checagem de "já terminou". Qual teste quebra? O que o cliente sentiria?
3. Em `src/worker.ts`, use `new LegacySipTrunk(() => 0, 8_000)`: o telefone toca por 8 segundos. Crie uma
   chamada, mate o discador no meio com `pkill -9 -f src/worker.ts` e ligue de novo. Em cerca de um minuto o
   Bull percebe o job parado e entrega outra vez, e o seu passo 7 resolve. Desfaça a mudança depois.

> 🇺🇸 **Break it.** 1. Stop the dialer (Ctrl+C), create 5 calls and start it again. Did you lose any? 2. In 4.1,
> remove the "already finished" check. Which test fails? What would the customer feel? 3. In `src/worker.ts`, use
> `new LegacySipTrunk(() => 0, 8_000)`: the phone rings for 8 seconds. Create a call, kill the dialer in the
> middle with `pkill -9 -f src/worker.ts` and start it again. In about a minute Bull notices the stalled job and
> delivers it again, and your step 7 handles it. Undo the change afterwards.

**Terminou as ⭐ e sobrou tempo?** Faça os [extras de WebSocket e RabbitMQ](extras-websocket-rabbitmq.md).

> 🇺🇸 **Done with the ⭐ and have time left?** Do the [WebSocket and RabbitMQ extras](extras-websocket-rabbitmq.md).

## Perguntas do CTO

Responda em voz alta antes de abrir. A fórmula: **definição curta, exemplo deste projeto, um trade-off.**

> 🇺🇸 **CTO questions.** Answer out loud before opening. The formula: **short definition, an example from this project,
> one trade-off.**

<details><summary><b>1.</b> Como garantir que o cliente não receba duas ligações?<br><i>How do you guarantee the customer does not get two calls?</i></summary>

🇧🇷 Em camadas. O id da chamada é o `jobId`, então enfileirar duas vezes cria um job só. O worker confere o status no banco antes de discar. E salvo `dialing` **antes** de ligar. Sobra uma janela pequena: se o worker morrer depois de discar e antes de salvar `answered`, não há como saber se tocou. Aí é escolha de negócio: repetir ou marcar para revisão. "Exatamente uma vez" com um sistema externo só existe se ele aceitar uma chave de idempotência.

🇺🇸 In layers: the call id is the job id, the worker checks the status first, and I save `dialing` before dialing. A small window remains if the worker dies after dialing. "Exactly once" with an external system needs an idempotency key on their side.
</details>

<details><summary><b>2.</b> A chamada foi salva no Postgres, mas o Redis caiu. E aí?<br><i>The call is saved in PostgreSQL, but Redis is down. What happens?</i></summary>

🇧🇷 É o problema da **escrita dupla**: dois sistemas sem uma transação em comum. A chamada fica `queued` no banco, mas ninguém disca. Solução simples: uma rotina que procura `queued` antigas e enfileira de novo; como o `jobId` é o mesmo, repetir é seguro. Solução mais forte: **Outbox**. No meu projeto isso ainda não está feito, e é a primeira melhoria que eu faria.

🇺🇸 The **dual write** problem. A periodic job can enqueue old `queued` calls again, safely, because the job id is the same. A stronger answer is the **Outbox** pattern. My project does not have it yet, and it is the first thing I would add.
</details>

<details><summary><b>3.</b> Quando NÃO repetir?<br><i>When should you NOT retry?</i></summary>

🇧🇷 Quando repetir não muda o resultado: número inválido, cliente na lista de bloqueio, erro de validação. Repito só o que é temporário: ocupado, timeout, 503. E sempre com limite, backoff e uma variação aleatória (jitter), para mil jobs não voltarem no mesmo segundo.

🇺🇸 When the result will not change: invalid number, blocked customer. Retry only temporary errors, with a limit, backoff and some randomness (jitter).
</details>

<details><summary><b>4.</b> Bull, Postgres como fila, ou Kafka?<br><i>Bull, PostgreSQL as a queue, or Kafka?</i></summary>

🇧🇷 Postgres com `SKIP LOCKED`: uma peça a menos, transação junto com os dados, bom para volume moderado. Bull: retry, backoff, atraso e concorrência prontos, ótimo para tarefas em Node. Kafka: um log de eventos que vários sistemas leem e podem reler, com volume alto e operação mais cara. Para discar chamadas, Bull.

🇺🇸 PostgreSQL: one less service and the same transaction. Bull: retries, backoff and delays ready, great for tasks in Node. Kafka: an event log many systems can read again, at a higher cost. For dialing, Bull.
</details>

<details><summary><b>5.</b> O Redis é rápido. Por que não guardar tudo nele?<br><i>Redis is fast. Why not keep everything there?</i></summary>

🇧🇷 Os dados ficam na memória, que é cara, e dependendo da persistência (RDB ou AOF) uma queda perde os últimos segundos. Também não tem JOIN nem as garantias do banco relacional. O PostgreSQL é a fonte da verdade; o Redis é cache e fila. Para o Bull, `maxmemory-policy` precisa ser `noeviction`, senão ele pode apagar jobs.

🇺🇸 Memory is expensive, a crash can lose the last seconds, and there are no joins. PostgreSQL is the source of truth. For Bull, `maxmemory-policy` must be `noeviction`.
</details>

<details><summary><b>6.</b> O cache expirou e chegam mil usuários juntos.<br><i>The cache expired and 1,000 users arrive at once.</i></summary>

🇧🇷 Todos vão ao banco ao mesmo tempo (cache stampede). Opções: só um processo recalcula, com uma trava curta (`SET NX` com expiração), e os outros usam o valor antigo; TTL com variação aleatória; ou recalcular antes de vencer.

🇺🇸 A cache stampede. Let one process reload with a short lock (`SET NX` with an expiration) while others use the old value, randomize the TTL, or refresh before it expires.
</details>

<details><summary><b>7.</b> A fila está crescendo. O que você faz?<br><i>The queue is growing. What do you do?</i></summary>

🇧🇷 Olho três números: jobs esperando, tempo de cada job e taxa de falha. Se cada job só espera I/O, aumento a concorrência ou os workers, até o limite da operadora e das conexões do banco. Se os jobs ficaram lentos, o problema é outro: a operadora ou uma query. Mais worker nesse caso só piora.

🇺🇸 Look at waiting jobs, time per job and failure rate. If jobs only wait for I/O, add concurrency up to the provider and database limits. If jobs became slower, more workers make it worse.
</details>

<details><summary><b>8.</b> Bull ou RabbitMQ?<br><i>Bull or RabbitMQ?</i></summary>

🇧🇷 Bull é uma biblioteca para Node em cima do Redis: tarefas com retry e atraso prontos. RabbitMQ é um servidor de mensagens: roteia para várias filas e atende serviços em linguagens diferentes. Os conceitos se repetem: ack, pelo menos uma vez, idempotência. Se você só usou Bull, diga isso.

🇺🇸 Bull is a Node library on Redis, with retries and delays ready. RabbitMQ is a message broker: it routes messages to many queues, for services in any language. Both need idempotent consumers.
</details>

<details><summary><b>9.</b> Como escalar os workers?<br><i>How do you scale the workers?</i></summary>

🇧🇷 Subo mais processos iguais: a fila divide os jobs e nenhum guarda estado na memória. O limite passa a ser o banco e a operadora. E cuido da justiça: se um cliente enfileirar 100 mil chamadas, os outros não podem esperar por ele; limito a concorrência por cliente ou separo as filas.

🇺🇸 Run more identical processes: the queue shares the jobs and no worker keeps state in memory. Then the limit is the database or the provider. Also be fair: one customer with 100,000 calls must not block the others.
</details>

## Palavras do dia

`dialer` discador · `to enqueue` enfileirar · `busy` ocupado · `to give up` desistir · `stalled` parado ·
`to deliver` entregar · `at least once` pelo menos uma vez · `source of truth` fonte da verdade ·
`to crash` cair · `to expire` expirar · `summary` resumo
