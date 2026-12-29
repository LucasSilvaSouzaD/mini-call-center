# Dia 3: PostgreSQL, rápido e correto

A central cresceu. Telas lentas, relatório errado e uma pessoa que recebeu duas ligações. **Meça antes e depois** de cada conserto: número medido vale mais que definição.

> 🇺🇸 **Day 3: PostgreSQL, fast and correct.** The call center grew. Slow screens, a wrong report and a person who got two calls. **Measure before and after** each fix: a measured number is worth more than a definition.

## Como trabalhar hoje

1. **Leia** a parte "Leia primeiro", uns 20 minutos, com o código aberto.
2. **Abra um chamado por vez.** Veja o problema acontecer com seus olhos antes de mexer.
3. **Escreva sua hipótese** em uma frase: "acho que acontece porque ____". Só então olhe a dica.
4. **Conserte e rode** `npm run watch` até ficar verde. Repita o comando que mostrava o problema.
5. **Explique em voz alta**, como se fosse para o CTO, ou me chame no chat e explique para mim.

> 🇺🇸 **How to work today.** 1. **Read** the "read first" part, about 20 minutes, with the code open. 2. **One ticket at a time.** See the problem happen before touching anything. 3. **Write your guess** in one sentence: "I think it happens because ____". Only then read the hint. 4. **Fix it and run** `npm run watch` until it is green. Repeat the command that showed the problem. 5. **Explain it out loud**, as if to the CTO.

## A ideia do dia

**JOIN.** `INNER JOIN` mantém só o que combina. `LEFT JOIN` mantém tudo da esquerda, com `NULL` onde não há par.

**Índice.** Como o de um livro: achar fica rápido, mas cada escrita precisa atualizá-lo.

**Transação:** tudo ou nada. **Trava** (*lock*): enquanto uma transação muda uma linha, a outra espera.

**Migration:** um arquivo SQL que muda o banco, rodado uma vez só, na ordem.

> 🇺🇸 **JOIN.** `INNER JOIN` keeps only what matches. `LEFT JOIN` keeps everything on the left, with `NULL` where there is no match. **Index.** Like the one in a book: finding is fast, but every write must update it. **Transaction:** all or nothing. **Lock:** while one transaction changes a row, the other waits. **Migration:** an SQL file that changes the database, run only once, in order.

**Como ler o `EXPLAIN ANALYZE`** / *how to read it*

| Você vê | Significa | It means |
|---|---|---|
| `Seq Scan` | leu a tabela toda; ruim só se ela for grande | read the whole table; bad only if it is big |
| `Rows Removed by Filter` | leu e jogou fora | read and thrown away |
| `Index Scan` | foi direto nas linhas | went straight to the rows |
| `Sort` | precisou ordenar | had to sort |
| estimativa longe do real | estatística velha: rode `ANALYZE` | old statistics: run `ANALYZE` |

## Leia primeiro (20 min)

Esta parte já funciona. Leia nesta ordem, só para entender o caminho. Não procure os erros ainda.

> 🇺🇸 **Read first (20 min).** This part already works. Read it in this order, just to understand the path. Do not hunt for the bugs yet.

| Arquivo | O que faz | What it does |
|---|---|---|
| [`db/migrations/001_tables.sql`](../db/migrations/001_tables.sql) | as três tabelas | the three tables |
| [`src/infra/postgres-call-repository.ts`](../src/infra/postgres-call-repository.ts) | salvar e buscar uma chamada, com `ON CONFLICT` | save and find a call, with `ON CONFLICT` |
| [`src/infra/call-queries.ts`](../src/infra/call-queries.ts) | as consultas do painel. Quase todo problema de hoje está aqui | the dashboard queries. Most of the problems of today are here |
| [`src/infra/export-calls.ts`](../src/infra/export-calls.ts) | o relatório grande, em páginas | the big report, in pages |
| [`src/http/report-routes.ts`](../src/http/report-routes.ts) | a rota `/reports/calls.csv` manda o arquivo com `pipeline` | the `/reports/calls.csv` route sends the file with `pipeline` |

---

## ⭐ Chamado 3.1: A tela de chamadas recentes está lenta

> 💬 "A tela carregava na hora. Hoje leva segundos."
>
> 🇺🇸 **Ticket 3.1: The recent calls screen is slow.** "The screen used to load instantly. Today it takes seconds."

**Impacto no negócio.** O gerente abre essa tela o dia todo. Com mais clientes, cada um espera mais.

> 🇺🇸 **Business impact.** The manager opens this screen all day. With more customers, each one waits longer.

**Veja acontecer** / *see it happen*

```bash
npm run next -- 3.1
```

O teste pede 2 chamadas e conta 3 queries. A tela pede 20 e faz 21.

> 🇺🇸 The test asks for 2 calls and counts 3 queries. The screen asks for 20 and makes 21.

**Comece por** / *start at:* [`src/infra/call-queries.ts`](../src/infra/call-queries.ts)

**Dica 1.** Procure um `await` dentro de um `for`.

> 🇺🇸 **Hint 1.** Look for an `await` inside a `for`.

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

Um `LEFT JOIN agents a ON a.id = c.agent_id` traz o nome junto. Por que `LEFT`? Pense na chamada que ainda está na fila.

> 🇺🇸 A `LEFT JOIN agents a ON a.id = c.agent_id` brings the name along. Why `LEFT`? Think of a call that is still in the queue.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

Cada query é rápida, mas a **viagem** até o banco se repete. Em outra máquina, com 1 ms por viagem, 100 linhas somam 100 ms só de rede. O nome disso é **N+1**, e ORMs criam sem você perceber.

> 🇺🇸 Each query is fast, but the **trip** to the database repeats. On another machine, at 1 ms per trip, 100 rows add 100 ms of network alone. This is called **N+1**, and ORMs create it without you noticing.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Era N+1: 21 queries para uma tela. Um LEFT JOIN resolveu com uma. Para pegar isso antes, conto as queries no teste."

> 🇺🇸 "It was N+1: 21 queries for one screen. A LEFT JOIN solved it with one. To catch it earlier, I count the queries in the test."
</details>

**Pronto quando** `npm run next -- 3.1` ficar verde. / *Done when it is green.*

---

## ⭐ Chamado 3.2: Os atendentes somem e ninguém recebe chamadas

> 💬 "Cadastrei três atendentes. Quem ainda não atendeu não aparece, e por isso nunca recebe a primeira."
>
> 🇺🇸 **Ticket 3.2: The agents vanish and nobody gets calls.** "I registered three agents. Whoever has no calls yet is not listed, so they never get the first one."

**Impacto no negócio.** Atendente contratado e parado custa salário. E sem ninguém na lista, a chamada atendida fica sem dono: o cliente diz "alô" e não há quem responda.

> 🇺🇸 **Business impact.** An agent who is hired and idle costs a salary. And with nobody in the list, the answered call has no owner: the customer says "hello" and nobody replies.

**Veja acontecer** / *see it happen*

```bash
npm run dev            # terminal 1
npm run dev:worker     # terminal 2
curl localhost:3000/reports/agents
```

Com o banco novo, a lista vem vazia. Na tela, as chamadas atendidas aparecem com `atendente ?`.

> 🇺🇸 With a new database, the list is empty. On the screen, answered calls show `agent ?`.

**Comece por** / *start at:* [`src/infra/call-queries.ts`](../src/infra/call-queries.ts)

**Dica 1.** A query usa `LEFT JOIN`, então deveria manter todo mundo. Quem está jogando as linhas fora depois?

> 🇺🇸 **Hint 1.** The query uses `LEFT JOIN`, so it should keep everyone. Who is throwing rows away afterwards?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

Para quem não tem chamadas, `c.status` é `NULL`, e `NULL = 'answered'` não é verdadeiro. Leve essa condição do `WHERE` para o `ON`.

> 🇺🇸 For those without calls, `c.status` is `NULL`, and `NULL = 'answered'` is not true. Move that condition from `WHERE` to `ON`.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

O `ON` decide **o que combina**; o `WHERE` decide **o que fica**, depois do JOIN. Um filtro da tabela da direita no `WHERE` transforma o `LEFT JOIN` em `INNER JOIN`. E `count(c.id)` conta zero para quem só tem `NULL`; `count(*)` contaria um.

> 🇺🇸 `ON` decides **what matches**; `WHERE` decides **what stays**, after the JOIN. A filter on the right table in `WHERE` turns a `LEFT JOIN` into an `INNER JOIN`. And `count(c.id)` counts zero for `NULL`; `count(*)` would count one.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"O filtro no WHERE anulava o LEFT JOIN. O efeito era pior que um relatório errado: quem tinha zero chamadas nunca era escolhido, então continuava com zero."

> 🇺🇸 "The filter in WHERE cancelled the LEFT JOIN. The effect was worse than a wrong report: whoever had zero calls was never chosen, so they stayed at zero."
</details>

**Pronto quando** `npm run next -- 3.2` ficar verde. / *Done when it is green.*

---

## ⭐ Chamado 3.3: O banco lê 100 mil linhas para achar 20

> 💬 "A CPU do banco vive em 90%, e a fila anda cada vez mais devagar."
>
> 🇺🇸 **Ticket 3.3: The database reads 100,000 rows to find 20.** "The database CPU is always at 90%, and the queue gets slower and slower."

**Impacto no negócio.** O discador pergunta "quem é o próximo?" o tempo todo. Se cada pergunta lê a tabela inteira, a central liga cada vez menos conforme cresce.

> 🇺🇸 **Business impact.** The dialer asks "who is next?" all the time. If each question reads the whole table, the call center calls less and less as it grows.

**Veja acontecer** / *see it happen*

```bash
npm run db:seed        # 100 mil chamadas / 100,000 calls
npm run db:explain
```

`Seq Scan` e um tempo para cada consulta. **Anote os dois.**

> 🇺🇸 `Seq Scan` and a time for each query. **Write both down.**

**Comece por** / *start at:* [`db/migrations/002_indexes.sql`](../db/migrations/002_indexes.sql)

**Dica 1.** **Esta é a peça para escrever do zero:** dois `CREATE INDEX`. Primeiro a coluna do `=`, depois a do `ORDER BY`. E, na primeira consulta, só 1% das linhas interessa: o índice precisa guardar as outras 99%?

> 🇺🇸 **Hint 1.** **This is the piece to write from scratch:** two `CREATE INDEX`. First the `=` column, then the `ORDER BY` one. And in the first query only 1% of the rows matter: does the index need to store the other 99%?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

A primeira pede um índice **parcial**: `CREATE INDEX nome ON calls (coluna) WHERE ...`. A segunda pede um índice **composto**, com duas colunas e `DESC`. Depois de escrever, recrie o banco: `npm run db:reset`, `npm run db:seed`, `npm run db:explain`. Uma migration que já rodou não roda de novo.

> 🇺🇸 The first needs a **partial** index: `CREATE INDEX name ON calls (column) WHERE ...`. The second needs a **composite** index, with two columns and `DESC`. After writing it, recreate the database: `npm run db:reset`, `npm run db:seed`, `npm run db:explain`. A migration that already ran does not run again.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

O índice é uma lista já ordenada que aponta para as linhas. Com as colunas na ordem certa, o banco vai direto ao ponto e lê 20 linhas, sem ordenar nada. O preço: cada `INSERT` também atualiza os índices. Por isso não se cria um para cada coluna.

> 🇺🇸 An index is an already sorted list that points to the rows. With the columns in the right order, the database goes straight to the spot and reads 20 rows, sorting nothing. The price: every `INSERT` also updates the indexes. That is why you do not create one per column.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Medi antes: ____ ms com Seq Scan. Com um índice parcial para a fila, ____ ms. Em produção eu criaria com CONCURRENTLY, para não travar a escrita na tabela."

> 🇺🇸 "I measured first: ____ ms with a Seq Scan. With a partial index for the queue, ____ ms. In production I would create it with CONCURRENTLY, so it does not block writes to the table."
</details>

**Pronto quando** `npm run next -- 3.3` ficar verde. / *Done when it is green.*

---

## ⭐ Chamado 3.4: Dois discadores ligaram para a mesma pessoa

> 💬 "Ligamos o segundo discador e os clientes começaram a receber ligação em dobro."
>
> 🇺🇸 **Ticket 3.4: Two dialers called the same person.** "We turned on the second dialer and customers started getting double calls."

**Impacto no negócio.** Ligar duas vezes ao mesmo tempo irrita quem compra e pode virar reclamação formal contra o cliente da plataforma.

> 🇺🇸 **Business impact.** Calling twice at the same time annoys the buyer and may become a formal complaint against the platform's customer.

**Veja acontecer** / *see it happen*

```bash
npm run demo:claim
```

Dois discadores, 60 pessoas, e algumas recebem mais de uma ligação. Rode de novo: o número muda, porque depende do momento.

> 🇺🇸 Two dialers, 60 people, and some get more than one call. Run it again: the number changes, because it depends on timing.

**Comece por** / *start at:* [`src/infra/call-queries.ts`](../src/infra/call-queries.ts)

**Dica 1.** No projeto, quem cuida da fila é o Bull. Esta função é a fila reserva, só com PostgreSQL. Entre o `SELECT` e o `UPDATE` existe um intervalo. O que o outro discador lê nesse momento?

> 🇺🇸 **Hint 1.** In this project, Bull takes care of the queue. This function is the backup queue, with PostgreSQL only. Between the `SELECT` and the `UPDATE` there is a gap. What does the other dialer read at that moment?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

`FOR UPDATE` no fim do `SELECT` tranca as linhas lidas até o fim da transação. Só isso faria o segundo discador esperar. `SKIP LOCKED` faz ele pular as trancadas.

> 🇺🇸 `FOR UPDATE` at the end of the `SELECT` locks the rows until the transaction ends. That alone would make the second dialer wait. `SKIP LOCKED` makes it skip the locked ones.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

Isso é uma **condição de corrida**: ler, decidir e escrever não é uma operação só. Nenhum `if` no Node resolve, porque são dois processos. A trava precisa estar no lugar que os dois dividem: o banco.

> 🇺🇸 This is a **race condition**: read, decide and write is not a single operation. No `if` in Node solves it, because there are two processes. The lock must be in the place both share: the database.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Com FOR UPDATE SKIP LOCKED o PostgreSQL vira uma fila simples e transacional. Prefiro o Bull quando preciso de backoff, agendamento e muito volume; prefiro o banco quando o job precisa ser salvo junto com o dado."

> 🇺🇸 "With FOR UPDATE SKIP LOCKED, PostgreSQL becomes a simple, transactional queue. I prefer Bull when I need backoff, scheduling and high volume; I prefer the database when the job must be saved together with the data."
</details>

**Pronto quando** `npm run next -- 3.4` ficar verde. / *Done when it is green.*

---

## Chamado 3.5: A busca mostrou chamadas de outros números

> 💬 "Um teste de segurança digitou um texto estranho na busca e viu tudo."
>
> 🇺🇸 **Ticket 3.5: The search showed calls of other numbers.** "A security test typed a strange text in the search and saw everything."

**Impacto no negócio.** Um cliente vê as chamadas de outro. É vazamento de dados pessoais, o tipo de falha que encerra contratos.

> 🇺🇸 **Business impact.** One customer sees the calls of another. It is a personal data leak, the kind of failure that ends contracts.

**Veja acontecer** / *see it happen*

```bash
curl "localhost:3000/reports/by-number?to=x'%20OR%20'1'='1"
```

O número `x' OR '1'='1` não existe, e mesmo assim vem a lista de todo mundo.

> 🇺🇸 The number `x' OR '1'='1` does not exist, and yet everyone's list comes back.

**Comece por** / *start at:* [`src/infra/call-queries.ts`](../src/infra/call-queries.ts)

**Dica 1.** Escreva em um papel o SQL final depois que o texto entra nele. Quem fechou as aspas?

> 🇺🇸 **Hint 1.** Write on paper the final SQL after the text gets into it. Who closed the quotes?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

Use `$1` no SQL e mande o valor separado: `db.query(sql, [number])`. É o que todas as outras consultas do arquivo fazem.

> 🇺🇸 Use `$1` in the SQL and send the value separately: `db.query(sql, [number])`. Every other query in the file does that.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

Ao colar o texto, o dado virou **código**. Com parâmetro, o banco recebe o comando e o valor por caminhos separados, e o valor nunca é lido como SQL. Escapar aspas na mão não é solução: sempre falta um caso.

> 🇺🇸 By gluing the text, data became **code**. With a parameter, the database receives the command and the value separately, and the value is never read as SQL. Escaping quotes by hand is not a solution: there is always a missing case.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Era SQL injection. Sempre parametrizo. Onde não dá, como nome de coluna em um ORDER BY, escolho de uma lista fixa."

> 🇺🇸 "It was SQL injection. I always use parameters. Where that is impossible, such as a column name in ORDER BY, I pick from a fixed list."
</details>

**Pronto quando** `npm run next -- 3.5` ficar verde. / *Done when it is green.*

---

## Chamado 3.6: Depois de alguns erros, a API para

> 💬 "Sempre depois de uns 10 erros, nada mais responde. Reiniciar resolve."
>
> 🇺🇸 **Ticket 3.6: After some errors, the API stops.** "Always after some 10 errors, nothing answers. A restart fixes it."

**Impacto no negócio.** A central para de repente, e "reiniciar resolve" vira rotina de madrugada.

> 🇺🇸 **Business impact.** The call center stops all of a sudden, and "a restart fixes it" becomes a nightly routine.

**Veja acontecer** / *see it happen*

```bash
npm run next -- 3.6
```

Depois de um erro, uma conexão fica presa. O pool tem 10: no décimo erro, acabou.

> 🇺🇸 After an error, a connection stays stuck. The pool has 10: at the tenth error, it is over.

**Comece por** / *start at:* [`src/infra/call-queries.ts`](../src/infra/call-queries.ts)

**Dica 1.** Siga o caminho do erro linha por linha. Em que momento a conexão volta para o pool?

> 🇺🇸 **Hint 1.** Follow the error path line by line. At what moment does the connection go back to the pool?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

`finally` roda nos dois casos, com `return` ou com `throw`. Ponha `client.release()` lá, uma vez só.

> 🇺🇸 `finally` runs in both cases, with `return` or with `throw`. Put `client.release()` there, only once.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

O pool empresta conexões. Quem não devolve causa um **vazamento**, e os próximos pedidos esperam para sempre, sem erro no log. Todo recurso emprestado (conexão, arquivo, trava) pede `finally`.

> 🇺🇸 The pool lends connections. Whoever does not return them causes a **leak**, and the next requests wait forever, with no error in the log. Every borrowed resource (connection, file, lock) needs a `finally`.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"A pista era o número: parava sempre depois de 10 erros, e o pool tem 10. Além do finally, eu configuraria connectionTimeoutMillis, para falhar com um erro claro em vez de esperar para sempre."

> 🇺🇸 "The clue was the number: it always stopped after 10 errors, and the pool has 10. Besides the finally, I would set connectionTimeoutMillis, to fail with a clear error instead of waiting forever."
</details>

**Pronto quando** `npm run next -- 3.6` ficar verde. / *Done when it is green.*

---

## Chamado 3.7: A exportação começa rápida e vai parando

> 💬 "Exportar 1 milhão de chamadas leva mais de meia hora em alguns clientes."
>
> 🇺🇸 **Ticket 3.7: The export starts fast and slows to a crawl.** "Exporting 1 million calls takes over half an hour for some customers."

**Impacto no negócio.** Clientes grandes exportam tudo no fim do mês. O relatório que não termina pesa no banco de todos.

> 🇺🇸 **Business impact.** Big customers export everything at the end of the month. A report that never ends weighs on everyone's database.

**Veja acontecer** / *see it happen*

```bash
npm run db:seed -- 300000
npm run demo:export
```

Cada décimo do arquivo demora mais que o anterior. Compare o primeiro com o último.

> 🇺🇸 Each tenth of the file takes longer than the previous one. Compare the first with the last.

**Comece por** / *start at:* [`src/infra/export-calls.ts`](../src/infra/export-calls.ts)

**Dica 1.** Para entregar a página 100, o que o banco faz com as 99 anteriores?

> 🇺🇸 **Hint 1.** To deliver page 100, what does the database do with the previous 99?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

Em vez de "pule 990 mil linhas", diga "continue **depois deste id**": `WHERE id > $1 ORDER BY id LIMIT $2`. Guarde o id da última linha a cada página. Comece com um uuid só de zeros.

> 🇺🇸 Instead of "skip 990,000 rows", say "continue **after this id**": `WHERE id > $1 ORDER BY id LIMIT $2`. Keep the id of the last row of each page. Start with a uuid of zeros.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

`OFFSET` lê e joga fora tudo o que vem antes, então cada página custa mais. A paginação por chave (**keyset**) entra direto no ponto certo do índice, e todas custam o mesmo. Repare também no `async function*`: a rota só busca a próxima página quando o navegador consumiu a anterior. É backpressure de novo, agora na saída.

> 🇺🇸 `OFFSET` reads and throws away everything before it, so each page costs more. **Keyset** pagination enters right at the correct point of the index, and every page costs the same. Notice the `async function*` too: the route only fetches the next page when the browser has consumed the previous one. It is backpressure again, now on the way out.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Exportar ficou linear: de ____ s para ____ s. O preço do keyset é não poder pular direto para a página 57, mas uma exportação não precisa disso."

> 🇺🇸 "The export became linear: from ____ s to ____ s. The price of keyset is that you cannot jump straight to page 57, but an export does not need that."
</details>

**Pronto quando** `npm run next -- 3.7` ficar verde. / *Done when it is green.*

---

## Perguntas do CTO

Responda em voz alta antes de abrir. A fórmula: **definição curta, exemplo deste projeto, um trade-off.**

> 🇺🇸 **CTO questions.** Answer out loud before opening. The formula: **short definition, an example from this project, one trade-off.**

Responda em voz alta antes de abrir. A fórmula: **definição curta, exemplo deste projeto, um trade-off.**

> 🇺🇸 **CTO questions.** Answer out loud before opening. The formula: **short definition, an example from this project,
> one trade-off.**

<details><summary><b>1.</b> Uma query está lenta. O que você faz?<br><i>A query is slow. What do you do?</i></summary>

🇧🇷 `EXPLAIN (ANALYZE, BUFFERS)` com dados parecidos com os de produção. Procuro `Seq Scan` em tabela grande, muitas linhas removidas por filtro, `Sort` e estimativa longe do real. Aí decido: índice, reescrever a query, trazer menos colunas. E meço de novo. No meu projeto, com 100 mil chamadas, caiu de ____ ms para ____ ms.

🇺🇸 `EXPLAIN (ANALYZE, BUFFERS)` with realistic data. Look for a `Seq Scan` on a big table, many rows removed by filter, a `Sort`, or a bad estimate. Change one thing and measure again.
</details>

<details><summary><b>2.</b> Por que não indexar tudo?<br><i>Why not index every column?</i></summary>

🇧🇷 Cada índice deixa `INSERT` e `UPDATE` mais lentos e ocupa disco e memória. Em uma tabela de chamadas, que recebe escrita o tempo todo, isso pesa. Usei um índice **parcial** só para as chamadas `queued`: cerca de 1% das linhas.

🇺🇸 Each index makes writes slower and takes space. For queued calls I used a **partial** index, which holds only about 1% of the rows.
</details>

<details><summary><b>3.</b> Quando o Postgres ignora o índice?<br><i>When does PostgreSQL ignore your index?</i></summary>

🇧🇷 Quando a query traz boa parte da tabela, quando a tabela é pequena, quando há função na coluna (`lower(email)` precisa de índice de expressão), em `LIKE '%abc'`, ou com estatísticas velhas. Ler tudo às vezes é mesmo mais barato.

🇺🇸 When the query returns much of the table, the table is small, there is a function on the column, `LIKE '%abc'`, or the statistics are old. A full scan is sometimes cheaper.
</details>

<details><summary><b>4.</b> Dois workers pegam a mesma chamada. Como evitar?<br><i>Two workers take the same call. How do you avoid it?</i></summary>

🇧🇷 `SELECT ... FOR UPDATE SKIP LOCKED` dentro de uma transação, e mudo o status antes do commit. Sem lock, os dois leem `queued` ao mesmo tempo. Só com `FOR UPDATE` fica correto, mas um espera o outro. Testei com duas transações abertas ao mesmo tempo.

🇺🇸 `SELECT ... FOR UPDATE SKIP LOCKED` in a transaction, changing the status before the commit. With `FOR UPDATE` alone it is correct, but one worker waits for the other.
</details>

<details><summary><b>5.</b> O que é ACID? E níveis de isolamento?<br><i>What is ACID? And isolation levels?</i></summary>

🇧🇷 Atomicidade (tudo ou nada), Consistência (as regras do banco valem), Isolamento (transações não se atrapalham) e Durabilidade (depois do commit, não se perde). O padrão do Postgres é **Read Committed**: cada comando vê o que já foi confirmado. `Repeatable Read` mantém a mesma foto na transação toda. `Serializable` é o mais seguro, e a aplicação precisa repetir a transação em caso de conflito.

🇺🇸 Atomicity, Consistency, Isolation, Durability. PostgreSQL uses **Read Committed** by default. `Repeatable Read` keeps one snapshot. `Serializable` is the safest, and the application must retry on conflict.
</details>

<details><summary><b>6.</b> O que é um deadlock?<br><i>What is a deadlock?</i></summary>

🇧🇷 A espera B e B espera A. O Postgres percebe e cancela uma das duas. Para evitar: travar as linhas sempre na mesma ordem, transações curtas e nunca chamar uma API externa com a transação aberta. E repetir a que foi cancelada.

🇺🇸 A waits for B and B waits for A. PostgreSQL cancels one. Lock rows in the same order, keep transactions short, never call an external API inside one, and retry.
</details>

<details><summary><b>7.</b> A tabela de chamadas tem 500 milhões de linhas. E agora?<br><i>The calls table has 500 million rows. And now?</i></summary>

🇧🇷 Particionar por mês: consultas recentes leem só uma partição, e apagar dados antigos vira remover uma partição, em vez de um `DELETE` enorme. Relatórios pesados vão para uma réplica de leitura ou uma tabela já resumida. Diga com honestidade se nunca fez em produção: "ainda não operei esse volume; eu começaria por aqui".

🇺🇸 Partition by month, so recent queries read one partition and old data leaves by dropping a partition. Heavy reports go to a read replica or a summary table. Be honest if you have not done it in production.
</details>

<details><summary><b>8.</b> Exporte um relatório com 1 milhão de linhas.<br><i>Export a report with 1 million rows.</i></summary>

🇧🇷 Três cuidados. **Memória:** nunca trazer tudo de uma vez; leio em páginas e mando em stream, com backpressure. **Banco:** nada de `OFFSET`, que lê e descarta tudo o que pula; uso *keyset*, `WHERE id > último ORDER BY id LIMIT n`, que vai direto pelo índice. **Usuário:** se demorar, vira job na fila e ele recebe um link. No meu teste, 1 milhão de linhas caiu de ____ s para ____ s. O limite: páginas são queries separadas, então dados novos podem entrar no meio; se precisar de uma foto exata, uso uma transação `Repeatable Read`.

🇺🇸 Memory: read in pages and stream. Database: no `OFFSET`, which reads and discards what it skips; use *keyset* pagination on an indexed column. User: if it takes long, make it a queue job and send a link. For an exact snapshot, use a `Repeatable Read` transaction.
</details>

## Palavras do dia

`row` linha da tabela · `to claim` reservar para si · `lock` trava · `to skip` pular ·
`to roll back` desfazer · `to release` liberar · `seed` dados iniciais · `workload` carga de trabalho ·
`page` página · `oldest` mais antigo · `to discard` descartar
