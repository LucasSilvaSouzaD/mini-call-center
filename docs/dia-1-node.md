# Dia 1: a API que não trava

Hoje a central ganha a porta de entrada: uma API que recebe chamadas. E você aprende por que **uma
única função lenta** pode parar um servidor Node inteiro.

> 🇺🇸 **Day 1: the API that does not freeze.** Today the call center gets its front door: an API that
> receives calls. And you learn why **a single slow function** can stop a whole Node server.

## A ideia

**Uma thread só roda o seu JavaScript.** O Node é rápido porque não fica esperando: ele pede ao sistema
operacional um arquivo, uma query ou uma resposta da rede, e segue. Quando a resposta chega, a sua
função entra em uma fila. O **event loop** pega as funções dessas filas, uma por vez.

> 🇺🇸 **Only one thread runs your JavaScript.** Node is fast because it does not wait: it asks the
> operating system for a file, a query or a network answer, and goes on. When the answer arrives, your
> function enters a queue. The **event loop** takes functions from these queues, one at a time.

Cada volta do event loop, simplificada:

> 🇺🇸 Each turn of the event loop, simplified:

```
timers (setTimeout) ─▶ I/O (rede, arquivos) ─▶ check (setImmediate) ─┐
   ▲                                                                 │
   └─────────────────────────────────────────────────────────────────┘
Entre uma função e outra / between functions:  1º process.nextTick   2º promises
```

Exemplo: chegou uma requisição (I/O) e o código dela faz isto. A saída é **1, 5, 4, 3, 2**.

> 🇺🇸 Example: a request arrived (I/O) and its code does this. The output is **1, 5, 4, 3, 2**.

```js
console.log(1);                             // código síncrono primeiro / sync code first
setTimeout(() => console.log(2), 0);        // só na próxima volta / only in the next turn
setImmediate(() => console.log(3));         // logo depois do I/O / right after I/O
Promise.resolve().then(() => console.log(4)); // depois do nextTick / after nextTick
process.nextTick(() => console.log(5));     // antes das promises / before promises
```

**O que trava?** Trabalho de CPU: laços grandes, um `JSON.parse` enorme, funções `*Sync`. O `await`
**não** resolve isso: `await relatorio()` continua travando se `relatorio` for um laço.

> 🇺🇸 **What blocks?** CPU work: big loops, a huge `JSON.parse`, `*Sync` functions. `await` does **not**
> solve it: `await report()` still blocks if `report` is a loop.

---

## ⭐ Tarefa 1.1: criar e consultar chamadas

**O que é na central:** a porta de entrada. Alguém pede "ligue para este número" e recebe um id para
acompanhar. Hoje as chamadas ficam na memória; o banco vem no Dia 3.

**Onde:** `src/application/simple-calls.ts` e `src/http/app.ts`

**Passo a passo**
1. Em `simple-calls.ts`, crie um `Map` dentro da classe: a chave é o id, o valor é a chamada.
2. Escreva `create`: valide, monte, guarde e devolva.
3. Escreva `findById`.
4. Em `app.ts`, crie `POST /calls`. Responda 201 com a chamada e o cabeçalho `Location`.
5. Crie `GET /calls/:id`. Se não achar, 404, e dê `return` para não responder duas vezes.
6. Por último, depois de todas as rotas, o tratador de erros.

**Pronto quando:** `npm run next -- 1.1` ficar verde. Veja com seus olhos:

> 🇺🇸 **Task 1.1: create and read calls.** *In the call center:* the front door. Someone asks "call this
> number" and gets an id to follow it. Today the calls stay in memory; the database comes on Day 3.
> *Steps:* 1. In `simple-calls.ts`, create a `Map` in the class: the key is the id, the value is the call.
> 2. Write `create`: validate, build, store, return. 3. Write `findById`. 4. In `app.ts`, create
> `POST /calls`: answer 201 with the call and the `Location` header. 5. Create `GET /calls/:id`; if it is
> not found, 404, and `return` so you do not answer twice. 6. Last, after all the routes, the error
> handler. *Done when* `npm run next -- 1.1` is green. See it with your own eyes:

```bash
npm run dev            # terminal 1
npm run demo:call      # terminal 2: a chamada fica "na fila"; o discador só chega no Dia 4
```

<details><summary>Dicas<br><i>Hints</i></summary>

- `req.body` pode ser `undefined` quando ninguém manda corpo. Use `req.body?.from`.
- No Express 5, um erro em rota `async` vai sozinho para o tratador. No Express 4 era preciso `next(error)`.
- JSON quebrado chega ao tratador com `error.type === 'entity.parse.failed'`.

> 🇺🇸 `req.body` may be `undefined` when there is no body: use `req.body?.from`. In Express 5, an error in
> an `async` route goes to the handler by itself; in Express 4 you needed `next(error)`. Broken JSON
> reaches the handler with `error.type === 'entity.parse.failed'`.
</details>

---

## ⭐ Tarefa 1.2: relatório de qualidade sem travar a API

**O que é na central:** o gerente pede um relatório de qualidade da voz. É um cálculo pesado sobre os
pacotes de cada ligação. Feito do jeito simples, **ninguém mais consegue criar chamadas** enquanto ele
roda. Você vai fazer dos dois jeitos e comparar.

**Onde:** `src/reports/quality-worker.mjs`, `src/reports/quality-in-worker.ts` e `src/http/app.ts`

**Passo a passo**
1. O cálculo já está pronto em `call-quality.mjs`. Dê uma olhada.
2. Em `quality-worker.mjs`, faça o cálculo em outra thread e devolva com `postMessage`.
3. Em `quality-in-worker.ts`, ligue essa thread e transforme os eventos dela em uma Promise.
4. Em `app.ts`, crie as duas rotas. Recuse `calls` inválido ou grande demais com 400.

**Pronto quando:** `npm run next -- 1.2` ficar verde.

> 🇺🇸 **Task 1.2: quality report without blocking the API.** *In the call center:* the manager asks for a
> voice quality report, a heavy calculation over the packets of each call. Done the simple way, **nobody
> else can create calls** while it runs. You will do it both ways and compare. *Steps:* 1. The calculation
> is ready in `call-quality.mjs`. 2. In `quality-worker.mjs`, run it in another thread and send it back
> with `postMessage`. 3. In `quality-in-worker.ts`, start that thread and turn its events into a Promise.
> 4. In `app.ts`, create both routes, and refuse an invalid or too big `calls` with 400.

**Meça:** com `npm run dev` ligado, rode `npm run demo:block`. Ele chama `/health` sem parar durante cada
relatório e mostra a pior espera. **Anote os dois números no COMECE-AQUI.** Essa é a sua história para a
entrevista.

> 🇺🇸 **Measure:** with `npm run dev` on, run `npm run demo:block`. It keeps calling `/health` during each
> report and shows the worst wait. **Write down both numbers.** That is your story for the interview.

---

## ⭐ Tarefa 1.3: histórico de chamadas em lotes

**O que é na central:** tudo o que acontece com uma chamada (criada, atendida, falhou) vai para um
histórico. Em um pico são centenas de eventos quase juntos. Em vez de centenas de `INSERT`, você junta
os que chegam na mesma volta do event loop e grava **um lote**.

**Onde:** `src/history/call-history.ts`

**Passo a passo**
1. `add` guarda o evento em uma lista, com a hora.
2. Se ainda não há gravação marcada, `add` marca **uma** com `setImmediate`.
3. `flush` pega a lista, troca por uma vazia e grava.

**Pense:** por que `setImmediate`, e não `process.nextTick`? Porque o `nextTick` roda **antes** das
promises: os eventos que viessem delas ficariam fora do lote. O `setImmediate` espera a volta terminar.

**Pronto quando:** `npm run next -- 1.3` ficar verde.

> 🇺🇸 **Task 1.3: call history in batches.** *In the call center:* everything that happens to a call goes
> to a history. In a peak, hundreds of events arrive almost together. Instead of hundreds of `INSERT`s,
> you group those that arrive in the same turn of the event loop and store **one batch**. *Steps:*
> 1. `add` keeps the event in a list, with the time. 2. If no write is scheduled, `add` schedules **one**
> with `setImmediate`. 3. `flush` takes the list, replaces it with an empty one and stores it. *Think:*
> why not `process.nextTick`? It runs **before** promises, so events coming from them would miss the batch.

---

## Tarefa 1.4: linhas limitadas e tempo máximo de toque

**O que é na central:** uma campanha tem 10 mil contatos, mas só existem 10 linhas. `runWithLines` usa
todas as linhas sem passar do limite. E `withTimeout` solta a linha quando a operadora nunca responde.

**Onde:** `src/campaigns/run-with-lines.ts` e `src/dialer/with-timeout.ts`

**Passo a passo**
1. Crie `lines` "linhas" com `Promise.all`. Cada uma é um laço que pega o próximo item da lista.
2. Guarde cada resultado na posição do item, não na ordem de chegada.
3. Em `withTimeout`, use `Promise.race` e limpe o timer no `finally`.

> 🇺🇸 **Task 1.4: limited lines and maximum ringing time.** *In the call center:* a campaign has 10,000
> contacts but there are only 10 lines. `runWithLines` uses all the lines without going over the limit,
> and `withTimeout` frees the line when the telephony company never answers. *Steps:* 1. Create `lines`
> "lines" with `Promise.all`; each one is a loop that takes the next item. 2. Store each result in the
> position of its item. 3. In `withTimeout`, use `Promise.race` and clear the timer in `finally`.

---

## Tarefa 1.5: importar uma campanha

**O que é na central:** o cliente manda um CSV com milhares de números. Você lê em pedaços (**stream**) e
cria as chamadas em lotes. Se o banco estiver lento, a leitura espera: isso é **backpressure**, e é o que
impede o arquivo de encher a memória.

**Onde:** `src/campaigns/import-csv.ts` e `src/http/app.ts`

**Passo a passo**
1. Leia com `for await`. O `req` do Express já é um stream.
2. Separe por `\n` e guarde o último pedaço: ele pode ser meia linha.
3. A cada lote cheio, `await saveBatch(lote)`.
4. Na rota `POST /campaigns`, junte as peças: `importCsv(req, 100, ...)` com
   `runWithLines(lote, 10, ...)` criando as chamadas.

**Veja funcionando:**

> 🇺🇸 **Task 1.5: import a campaign.** *In the call center:* the customer sends a CSV with thousands of
> numbers. You read it in pieces (**stream**) and create the calls in batches. If the database is slow, the
> reading waits: that is **backpressure**. *Steps:* 1. Read with `for await`; the Express `req` is already a
> stream. 2. Split by `\n` and keep the last piece: it may be half a line. 3. For each full batch,
> `await saveBatch(batch)`. 4. In `POST /campaigns`, connect the pieces: `importCsv(req, 100, ...)` with
> `runWithLines(batch, 10, ...)` creating the calls. **See it working:**

```bash
curl -X POST localhost:3000/campaigns -H 'content-type: text/csv' --data-binary @data/campaign.csv
```

## Perguntas do CTO

Responda em voz alta antes de abrir. A fórmula: **definição curta, exemplo deste projeto, um trade-off.**

> 🇺🇸 **CTO questions.** Answer out loud before opening. The formula: **short definition, an example from this project,
> one trade-off.**

<details><summary><b>1.</b> O Node é single-thread. Como atende milhares de requisições?<br><i>Node is single-threaded. How does it handle thousands of requests?</i></summary>

🇧🇷 Só o JavaScript roda em uma thread. O I/O é assíncrono: a rede fica com o sistema operacional, e arquivos, `dns.lookup` e parte do crypto usam um pool de 4 threads da libuv. Enquanto uma query roda, a thread atende outras pessoas. Funciona muito bem para I/O, e mal para CPU pesada.

🇺🇸 Only the JavaScript runs on one thread. I/O is asynchronous: the operating system handles the network, and files, `dns.lookup` and some crypto use a libuv pool of 4 threads. Great for I/O, bad for heavy CPU work.
</details>

<details><summary><b>2.</b> A API fica lenta para todos quando um cliente pede um relatório. O que você faz?<br><i>The API is slow for everyone when one customer asks for a report. What do you do?</i></summary>

🇧🇷 Primeiro meço: atraso do event loop (`monitorEventLoopDelay`) e um CPU profile. Se for CPU na thread principal, as opções são: fazer a conta no banco, um worker thread, ou uma fila se o usuário não precisa esperar. No meu projeto, com o relatório na thread principal, o `/health` chegou a esperar ____ ms; com worker thread caiu para ____ ms. Se for query lenta, o caminho é outro: `EXPLAIN ANALYZE`.

🇺🇸 Measure first: event loop delay and a CPU profile. If it is CPU on the main thread: do it in the database, in a worker thread, or in a queue. If it is a slow query, that is another path: `EXPLAIN ANALYZE`.
</details>

<details><summary><b>3.</b> Worker threads, cluster ou fila?<br><i>Worker threads, cluster or queue?</i></summary>

🇧🇷 Worker thread: CPU dentro do mesmo processo, resposta na hora. Cluster ou vários containers: mais processos para atender mais requisições, mas cada um ainda trava com CPU pesada. Fila: trabalho que pode esperar, precisa de retry ou roda em outra máquina. Em produção eu criaria um pool de workers, porque abrir uma thread por requisição custa caro.

🇺🇸 Worker thread: CPU inside the process. Cluster or containers: more processes for more requests. Queue: work that can wait or needs a retry. In production I would use a pool of workers, because starting a thread per request is expensive.
</details>

<details><summary><b>4.</b> <code>Promise.all</code> com 10 mil chamadas: qual o problema?<br><i><code>Promise.all</code> with 10,000 calls: what is the problem?</i></summary>

🇧🇷 Ele começa tudo de uma vez: estoura o pool de conexões, a memória ou o limite da operadora. Uso concorrência limitada, como no meu `runWithLines`. E `Promise.all` rejeita no primeiro erro, mas não cancela o resto; para saber de todos, `Promise.allSettled`.

🇺🇸 It starts everything at once and exhausts the connection pool, the memory or the provider limit. I limit the concurrency. Also, `Promise.all` rejects on the first error but does not cancel the others.
</details>

<details><summary><b>5.</b> O que acontece com uma promise rejeitada sem tratamento?<br><i>What happens with an unhandled rejection?</i></summary>

🇧🇷 Desde o Node 15 o processo cai. O certo é tratar onde existe algo a fazer, ter um tratador central no HTTP e deixar um gerenciador (Docker, por exemplo) reiniciar o processo se algo desconhecido escapar. Continuar rodando em estado desconhecido é pior que reiniciar.

🇺🇸 Since Node 15 the process exits. Handle errors where you can do something, keep a central HTTP handler, and let Docker restart the process if something unknown escapes.
</details>

<details><summary><b>6.</b> Quando usar stream?<br><i>When do you use a stream?</i></summary>

🇧🇷 Quando os dados não cabem ou não precisam caber na memória: importar uma lista de contatos, exportar chamadas, servir gravações. Com backpressure o banco lento segura a leitura. Para um JSON pequeno não vale a complexidade.

🇺🇸 When data does not need to fit in memory: importing contacts, exporting calls, serving recordings. Backpressure makes the reader wait for a slow database. Not worth it for small payloads.
</details>

<details><summary><b>7.</b> Seu <code>withTimeout</code> rejeitou. O trabalho original parou?<br><i>Your <code>withTimeout</code> rejected. Did the original work stop?</i></summary>

🇧🇷 Não. A promise só parou de ser esperada; a requisição ou a query continua. Para cancelar de verdade é preciso passar um `AbortSignal` (o `fetch` aceita) ou configurar o timeout no próprio banco (`statement_timeout`).

🇺🇸 No. We only stopped waiting. Real cancellation needs an `AbortSignal` or a timeout in the resource itself, such as `statement_timeout`.
</details>

## Palavras do dia

`queue` fila · `thread` linha de execução · `to block` travar · `batch` lote · `chunk` pedaço ·
`to reject` rejeitar · `line` linha · `to ring` tocar · `timeout` tempo esgotado · `peak` pico ·
`to leak` vazar · `trade-off` o que se ganha e o que se perde
