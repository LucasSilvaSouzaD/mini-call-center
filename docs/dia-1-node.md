# Dia 1: Node.js, a central que não pode travar

A central já funciona inteira. Hoje chegam reclamações de lentidão, e todas têm a mesma raiz: **uma thread só roda o seu JavaScript**.

> 🇺🇸 **Day 1: Node.js, the call center that must not freeze.** The whole call center already works. Today the complaints are about slowness, and they all have the same root: **only one thread runs your JavaScript**.

## Como trabalhar hoje

1. **Leia** a parte "Leia primeiro", uns 20 minutos, com o código aberto.
2. **Abra um chamado por vez.** Veja o problema acontecer com seus olhos antes de mexer.
3. **Escreva sua hipótese** em uma frase: "acho que acontece porque ____". Só então olhe a dica.
4. **Conserte e rode** `npm run watch` até ficar verde. Repita o comando que mostrava o problema.
5. **Explique em voz alta**, como se fosse para o CTO, ou me chame no chat e explique para mim.

> 🇺🇸 **How to work today.** 1. **Read** the "read first" part, about 20 minutes, with the code open. 2. **One ticket at a time.** See the problem happen before touching anything. 3. **Write your guess** in one sentence: "I think it happens because ____". Only then read the hint. 4. **Fix it and run** `npm run watch` until it is green. Repeat the command that showed the problem. 5. **Explain it out loud**, as if to the CTO.

## A ideia do dia

O Node é rápido porque não fica esperando: ele pede ao sistema operacional um arquivo, uma query ou uma
resposta da rede, e segue. Quando a resposta chega, a sua função entra em uma fila. O **event loop** pega as
funções dessas filas, uma por vez.

> 🇺🇸 Node is fast because it does not wait: it asks the operating system for a file, a query or a network answer, and goes on. When the answer arrives, your function enters a queue. The **event loop** takes functions from these queues, one at a time.

```
┌▶ timers (setTimeout) ─▶ I/O (rede, banco, arquivos) ─▶ check (setImmediate) ─┐
└──────────────────────────────────────────────────────────────────────────────┘
Depois de CADA função / after EACH function:   1º process.nextTick   2º promises
```

**Exemplo.** Chegou uma requisição (I/O) e o código dela faz isto. A saída é **1, 5, 4, 3, 2**.

> 🇺🇸 **Example.** A request arrived (I/O) and its code does this. The output is **1, 5, 4, 3, 2**.

```js
console.log(1);                               // síncrono primeiro / sync first
setTimeout(() => console.log(2), 0);          // só na próxima volta / only in the next turn
setImmediate(() => console.log(3));           // logo depois do I/O / right after the I/O
Promise.resolve().then(() => console.log(4)); // depois do nextTick / after nextTick
process.nextTick(() => console.log(5));       // antes das promises / before promises
```

| | O que é | Exemplo | A thread fica livre? |
|---|---|---|---|
| **I/O** | esperar alguém de fora / *waiting for someone outside* | query, `fetch`, `readFile` | **sim** / *yes* |
| **CPU** | fazer a conta / *doing the calculation* | laço grande, `JSON.parse` enorme, funções `*Sync` | **não** / *no* |

## Leia primeiro (20 min)

Esta parte já funciona. Leia nesta ordem, só para entender o caminho. Não procure os erros ainda.

> 🇺🇸 **Read first (20 min).** This part already works. Read it in this order, just to understand the path. Do not hunt for the bugs yet.

| Arquivo | O que faz | What it does |
|---|---|---|
| [`src/http/app.ts`](../src/http/app.ts) | as portas de entrada. Você escreveu `/calls`; as outras vieram prontas | the front doors. You wrote `/calls`; the others came ready |
| [`src/reports/call-quality.mjs`](../src/reports/call-quality.mjs) | a conta pesada: o jitter da voz de cada ligação | the heavy calculation: the voice jitter of each call |
| [`src/campaigns/import-csv.ts`](../src/campaigns/import-csv.ts) | a lista de contatos vira chamadas | the contact list becomes calls |
| [`src/history/call-history.ts`](../src/history/call-history.ts) | junta eventos e grava em lote | groups events and writes in batches |

---

## ✅ 1.1: criar e consultar chamadas

**Este você já resolveu.** O seu código está em `src/application/simple-calls.ts` e nas rotas `/calls` de
`src/http/app.ts`, do jeito que você escreveu. O `npm run dev:memory` usa a sua classe.

> 🇺🇸 **1.1: create and read calls. You already solved this one.** Your code is in `src/application/simple-calls.ts` and in the `/calls` routes of `src/http/app.ts`, exactly as you wrote it. `npm run dev:memory` uses your class.

---

## ⭐ Chamado 1.2: A central congela durante o relatório

> 💬 "Toda vez que o gerente pede o relatório de qualidade, ninguém consegue ligar."
>
> 🇺🇸 **Ticket 1.2: The call center freezes during the report.** "Every time the manager asks for the quality report, nobody can call."

**Impacto no negócio.** Durante o relatório, nenhum cliente consegue criar chamadas. Uma central parada um segundo no pico perde dezenas de ligações.

> 🇺🇸 **Business impact.** During the report, no customer can create calls. A call center that stops for one second at peak time loses dozens of calls.

**Veja acontecer** / *see it happen*

```bash
npm run dev:memory     # terminal 1
npm run demo:block     # terminal 2
```

As duas rotas mostram a pior espera em torno de 1 segundo. Ou abra http://localhost:3000, clique em **Pedir o relatório pesado** e olhe a barra vermelha.

> 🇺🇸 Both routes show a worst wait of about 1 second. Or open http://localhost:3000, click **Ask for the heavy report** and look at the red bar.

**Comece por** / *start at:* [`src/http/app.ts`](../src/http/app.ts)

**Dica 1.** O comentário acima de `qualityReport` diz que ela não trava. É verdade? O que exatamente ela está **esperando**?

> 🇺🇸 **Hint 1.** The comment above `qualityReport` says it does not block. Is that true? What exactly is it **waiting** for?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

Você já escreveu a peça que resolve isto: `analyzeQualityInWorker`, em `src/reports/quality-in-worker.ts`. Falta a rota usar.

> 🇺🇸 You already wrote the piece that solves this: `analyzeQualityInWorker`. The route just does not use it yet.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

`async` não cria thread. O `await` só solta a thread quando existe algo para esperar fora dela, como banco ou rede. Uma conta não espera nada: ela **ocupa** a thread, com ou sem `async`. No worker, a conta roda em outra thread, e a principal só espera a mensagem. Apague também o comentário errado: comentário que mente é um bug.

> 🇺🇸 `async` does not create a thread. `await` only frees the thread when there is something to wait for outside it, such as a database or the network. A calculation waits for nothing: it **occupies** the thread, with or without `async`. In a worker, the calculation runs in another thread and the main one only waits for the message. Delete the wrong comment too: a comment that lies is a bug.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"O relatório era CPU na thread principal, e o `async` escondia isso. Medi o `/health` durante o relatório: ____ ms antes, ____ ms depois de mover para um worker thread. Se o usuário não precisasse da resposta na hora, eu usaria uma fila."

> 🇺🇸 "The report was CPU work on the main thread, and `async` was hiding it. I measured `/health` during the report: ____ ms before, ____ ms after moving it to a worker thread. If the user did not need the answer right away, I would use a queue."
</details>

**Pronto quando** `npm run next -- 1.2` ficar verde. / *Done when it is green.*

---

## ⭐ Chamado 1.3: O histórico afoga o banco no pico

> 💬 "Às 9h o banco recebe centenas de INSERTs de uma linha. Não era para gravar em lote?"
>
> 🇺🇸 **Ticket 1.3: The history floods the database at peak time.** "At 9 am the database gets hundreds of one-row INSERTs. Was it not supposed to write in batches?"

**Impacto no negócio.** No pico, o banco gasta a força gravando histórico em vez de criar chamadas. Tudo fica lento justo na melhor hora de vender.

> 🇺🇸 **Business impact.** At peak time, the database spends its strength writing history instead of creating calls. Everything gets slow at the best time to sell.

**Veja acontecer** / *see it happen*

```bash
npm run demo:history
```

500 eventos viram 500 `INSERT`s. A classe foi feita para juntar.

> 🇺🇸 500 events become 500 `INSERT`s. The class was made to group them.

**Comece por** / *start at:* [`src/history/call-history.ts`](../src/history/call-history.ts)

**Dica 1.** A gravação está marcada para "assim que der". Quando exatamente roda um `process.nextTick`? Volte ao desenho do event loop, lá em cima.

> 🇺🇸 **Hint 1.** The write is scheduled for "as soon as possible". When exactly does `process.nextTick` run? Go back to the event loop drawing above.

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

Existe uma função que só roda depois de **todos** os callbacks de I/O daquela volta. É a caixa `check` do desenho.

> 🇺🇸 There is a function that only runs after **all** the I/O callbacks of that turn. It is the `check` box in the drawing.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

500 respostas do banco chegam na mesma volta do event loop, cada uma no seu callback. O `nextTick` roda no fim de **cada** callback, então grava um por vez. O `setImmediate` roda na fase seguinte, quando os 500 já entraram na lista. Uma palavra muda 500 gravações para uma.

> 🇺🇸 500 database answers arrive in the same turn of the event loop, each one in its own callback. `nextTick` runs at the end of **each** callback, so it writes one at a time. `setImmediate` runs in the next phase, when all 500 are in the list. One word turns 500 writes into one.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Troquei nextTick por setImmediate para juntar os eventos da mesma volta. O preço: se o processo morrer antes de gravar, perco aquele lote. Para histórico eu aceito; para cobrança, não."

> 🇺🇸 "I replaced nextTick with setImmediate to group the events of the same turn. The price: if the process dies before writing, I lose that batch. I accept it for history, not for billing."
</details>

**Pronto quando** `npm run next -- 1.3` ficar verde. / *Done when it is green.*

---

## ⭐ Chamado 1.4: Uma planilha grande derruba a API

> 💬 "Subi minha lista de 2 milhões de contatos e o sistema saiu do ar para todo mundo."
>
> 🇺🇸 **Ticket 1.4: A big spreadsheet takes the API down.** "I uploaded my list of 2 million contacts and the system went down for everyone."

**Impacto no negócio.** Um cliente grande derruba o sistema de todos os outros. Em um serviço em nuvem, os clientes dividem os mesmos servidores.

> 🇺🇸 **Business impact.** One big customer takes the system down for all the others. In a cloud service, customers share the same servers.

**Veja acontecer** / *see it happen*

```bash
npm run demo:import    # 2 milhões de contatos / 2 million contacts
```

A memória a mais passa de 300 MB. Com um arquivo dez vezes maior, o processo morre. **Anote o número.**

> 🇺🇸 The extra memory goes over 300 MB. With a file ten times bigger, the process dies. **Write the number down.**

**Comece por** / *start at:* [`src/campaigns/import-csv.ts`](../src/campaigns/import-csv.ts)

**Dica 1.** Quantas vezes o arquivo inteiro existe na memória ao mesmo tempo? Conte as variáveis: `chunks`, o texto, `lines`, `calls`.

> 🇺🇸 **Hint 1.** How many times does the whole file exist in memory at the same time? Count the variables: `chunks`, the text, `lines`, `calls`.

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

**Esta é a peça para escrever do zero.** Apague o corpo de `importCsv` e escreva: 1. um `for await` que trata **cada pedaço na hora**; 2. separe por `\n` e guarde o último pedaço para a próxima volta, porque ele pode ser meia linha; 3. quando o lote chegar a `batchSize`, `await saveBatch(lote)` e comece outro; 4. no fim, trate a sobra e grave o último lote. Use `source.setEncoding('utf8')` para não cortar um acento ao meio.

> 🇺🇸 **This is the piece to write from scratch.** Delete the body of `importCsv` and write: 1. a `for await` that handles **each chunk right away**; 2. split by `\n` and keep the last piece for the next turn, because it may be half a line; 3. when the batch reaches `batchSize`, `await saveBatch(batch)` and start another; 4. at the end, handle the leftover and save the last batch. Use `source.setEncoding('utf8')` so an accented letter is not cut in half.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

Ler tudo antes de gravar faz a memória crescer com o arquivo. Com stream ela fica do mesmo tamanho para mil ou um milhão de linhas. E o `await saveBatch` dentro do `for await` faz mais uma coisa: enquanto o banco grava, ninguém pede o próximo pedaço. A leitura anda na velocidade do banco. Isso é **backpressure**.

> 🇺🇸 Reading everything before saving makes the memory grow with the file. With a stream it stays the same size for a thousand or a million lines. And `await saveBatch` inside the `for await` does one more thing: while the database writes, nobody asks for the next chunk. The reading goes at the speed of the database. That is **backpressure**.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"A importação guardava o arquivo inteiro. Reescrevi com stream e lotes: de ____ MB para ____ MB com 2 milhões de contatos. A parte difícil foi a linha cortada entre dois pedaços."

> 🇺🇸 "The import kept the whole file. I rewrote it with a stream and batches: from ____ MB to ____ MB with 2 million contacts. The hard part was the line cut between two chunks."
</details>

**Pronto quando** `npm run next -- 1.4` ficar verde. / *Done when it is green.*

---

## Chamado 1.5: Pago 10 linhas e 9 ficam paradas

> 💬 "Uma ligação demorada segura todas as outras linhas."
>
> 🇺🇸 **Ticket 1.5: I pay for 10 lines and 9 stay idle.** "One long call holds all the other lines."

**Impacto no negócio.** Linha parada é dinheiro parado: a empresa paga a linha e o atendente, e nenhum dos dois trabalha.

> 🇺🇸 **Business impact.** An idle line is idle money: the company pays for the line and the agent, and neither works.

**Veja acontecer** / *see it happen*

```bash
npm run next -- 1.5
```

Com 2 linhas, uma ligação longa impede que `b` e `c` comecem, mesmo com a outra linha livre.

> 🇺🇸 With 2 lines, one long call prevents `b` and `c` from starting, even with the other line free.

**Comece por** / *start at:* [`src/campaigns/run-with-lines.ts`](../src/campaigns/run-with-lines.ts)

**Dica 1.** O código monta grupos fixos. Quem o `Promise.all` de um grupo espera?

> 🇺🇸 **Hint 1.** The code makes fixed groups. Who does the `Promise.all` of a group wait for?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

Em vez de grupos, crie `lines` funções iguais. Cada uma é um `while` que pega o próximo item livre, até acabar. Guarde o resultado na posição do item. Se uma falhar, as outras não devem começar chamadas novas.

> 🇺🇸 Instead of groups, create `lines` equal functions. Each one is a `while` that takes the next free item until none is left. Store the result in the position of the item. If one fails, the others must not start new calls.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

`Promise.all` espera o mais lento do grupo. Com trabalhadores que buscam o próximo item, uma linha só fica parada quando não há mais nada a fazer. Repare: `next++` é seguro sem trava, porque não existe `await` entre ler e somar, e só uma thread roda o seu código.

> 🇺🇸 `Promise.all` waits for the slowest of the group. With workers that fetch the next item, a line is idle only when there is nothing left to do. Notice: `next++` is safe without a lock, because there is no `await` between reading and adding, and only one thread runs your code.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Troquei lotes fixos por um pool de trabalhadores. A concorrência máxima é a mesma, mas nenhuma linha espera a mais lenta."

> 🇺🇸 "I replaced fixed batches with a pool of workers. The maximum concurrency is the same, but no line waits for the slowest one."
</details>

**Pronto quando** `npm run next -- 1.5` ficar verde. / *Done when it is green.*

---

## Perguntas do CTO

Responda em voz alta antes de abrir. A fórmula: **definição curta, exemplo deste projeto, um trade-off.**

> 🇺🇸 **CTO questions.** Answer out loud before opening. The formula: **short definition, an example from this project, one trade-off.**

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
