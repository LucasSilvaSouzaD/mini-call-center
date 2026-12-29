# Dia 3: um banco rápido com muitos dados

Até ontem, reiniciar a API apagava tudo. Hoje as chamadas vão para o PostgreSQL. Você vai encher a tabela
com 100 mil linhas, ver uma consulta ficar lenta e consertar, **com números antes e depois**.

> 🇺🇸 **Day 3: a database that is fast with a lot of data.** Until yesterday, restarting the API erased
> everything. Today the calls go to PostgreSQL. You will fill the table with 100,000 rows, see a query get
> slow and fix it, **with numbers before and after**.

```bash
npm run infra:up       # Docker Desktop aberto / open
npm run db:migrate     # cria as tabelas / creates the tables
npm run db:seed        # 100 mil chamadas de mentira / 100,000 fake calls
```

## A ideia

**JOIN.** `INNER JOIN` mantém só o que combina. `LEFT JOIN` mantém tudo da esquerda, com `NULL` onde não há
par. Pegadinha: um filtro da tabela da direita no `WHERE` joga essas linhas fora.

> 🇺🇸 `INNER JOIN` keeps only what matches. `LEFT JOIN` keeps everything on the left, with `NULL` where there
> is no pair. Trap: a filter on the right table in `WHERE` throws those rows away.

**Índice.** Como o de um livro: achar fica rápido, mas cada escrita precisa atualizá-lo. Em um índice
`(a, b)`, primeiro a coluna comparada com `=`, depois a da ordenação.

> 🇺🇸 **Index.** Like in a book: finding is fast, but every write must update it. In an index `(a, b)`, put
> the column compared with `=` first, then the one you order by.

**Transação:** tudo ou nada. **Lock:** enquanto uma transação muda uma linha, a outra espera.
`FOR UPDATE SKIP LOCKED` diz "não espere, me dê a próxima livre", perfeito para uma fila.

> 🇺🇸 **Transaction:** all or nothing. **Lock:** while one transaction changes a row, another waits.
> `FOR UPDATE SKIP LOCKED` says "do not wait, give me the next free one", perfect for a queue.

**N+1:** uma query para a lista e mais uma para cada item. Com 100 chamadas, 101 queries.

> 🇺🇸 **N+1:** one query for the list and one more for each item. With 100 calls, 101 queries.

**Como ler o `EXPLAIN ANALYZE`**

| Você vê | Significa | It means |
|---|---|---|
| `Seq Scan` | leu a tabela toda; ruim só se ela for grande | read the whole table; bad only if it is big |
| `Rows Removed by Filter` | leu e jogou fora | read and thrown away |
| `Index Scan` | foi direto nas linhas | went straight to the rows |
| `Sort` | precisou ordenar | had to sort |
| estimativa longe do real | estatística velha: rode `ANALYZE` | old statistics: run `ANALYZE` |

---

## ⭐ Tarefa 3.1: guardar as chamadas no PostgreSQL

**O que é na central:** a versão de verdade do repositório de ontem. Os **mesmos testes** rodam nas duas.

**Onde:** `src/infra/postgres-call-repository.ts`

**Passo a passo**
1. Leia `db/migrations/001_tables.sql`.
2. `save`: um `INSERT ... ON CONFLICT (id) DO UPDATE`. `EXCLUDED.status` é o valor que você tentou inserir.
3. `findById`: `SELECT`, troque os nomes das colunas e use `Call.restore`. `created_at` volta como `Date`.

> 🇺🇸 **Task 3.1: store the calls in PostgreSQL.** *In the call center:* the real version of yesterday's
> repository. The **same tests** run for both. *Steps:* 1. Read `db/migrations/001_tables.sql`. 2. `save`: one
> `INSERT ... ON CONFLICT (id) DO UPDATE`; `EXCLUDED.status` is the value you tried to insert. 3. `findById`:
> `SELECT`, rename the columns and use `Call.restore`. `created_at` comes back as a `Date`.

---

## ⭐ Tarefa 3.2: consultas do painel

**O que é na central:** o painel do gerente. Quantas chamadas cada atendente pegou, quantas há em cada
status e quais são as mais recentes.

**Onde:** `src/infra/call-queries.ts`

**Dicas:** `count(c.id)` ignora `NULL`; `count(*)` contaria 1 para quem não tem chamadas. `AS "agentId"`
precisa das aspas, senão o PostgreSQL deixa tudo minúsculo.

> 🇺🇸 **Task 3.2: dashboard queries.** *In the call center:* the manager's dashboard: how many calls each agent
> took, how many are in each status, and the most recent ones. *Hints:* `count(c.id)` ignores `NULL`;
> `count(*)` would count 1 for an agent with no calls. `AS "agentId"` needs the quotes.

---

## Tarefa 3.3: tudo ou nada

**O que é na central:** se algo falhar no meio de uma operação, o banco volta ao que era. Você escreve a
função que cuida disso, e a próxima tarefa a usa.

**Onde:** `src/infra/call-queries.ts`, função `withTransaction`

> 🇺🇸 **Task 3.3: all or nothing.** *In the call center:* if something fails in the middle, the database goes
> back to what it was. You write the function that takes care of it, and the next task uses it.

---

## Tarefa 3.4: dois discadores, nenhuma ligação repetida

**O que é na central:** com dois discadores ligados, os dois olham a fila ao mesmo tempo. Sem cuidado, **o
cliente recebe duas ligações**. No projeto quem cuida da fila é o Bull; aqui você faz só com PostgreSQL,
para saber comparar os dois na entrevista.

**Onde:** `src/infra/call-queries.ts`, função `claimQueuedCalls`

**Dica:** `WHERE id = ANY($1::uuid[])` aceita um array do JavaScript.

> 🇺🇸 **Task 3.4: two dialers, no repeated call.** *In the call center:* with two dialers on, both look at the
> queue at the same time. Without care, **the customer gets two calls**. In the project, Bull takes care of
> the queue; here you do it with PostgreSQL alone, so you can compare both in the interview. *Hint:*
> `WHERE id = ANY($1::uuid[])` accepts a JavaScript array.

---

## ⭐ Tarefa 3.5: índices para 100 mil chamadas

**O que é na central:** duas consultas rodam o tempo todo: "quais as próximas para discar?" e "qual o
histórico deste número?". Sem índice, cada uma lê a tabela inteira.

**Onde:** `db/migrations/002_indexes.sql`

**Passo a passo**
1. **Antes de escrever**, rode `npm run db:explain` e anote os dois tempos no COMECE-AQUI.
2. Escreva os dois índices. Um índice **parcial** tem um `WHERE` no fim.
3. Recrie tudo e compare:

> 🇺🇸 **Task 3.5: indexes for 100,000 calls.** *In the call center:* two queries run all the time: "which are
> the next to dial?" and "what is the history of this number?". Without an index, each one reads the whole
> table. *Steps:* 1. **Before writing**, run `npm run db:explain` and write down both times. 2. Write the two
> indexes. A **partial** index has a `WHERE` at the end. 3. Recreate everything and compare:

```bash
npm run db:reset && npm run db:seed && npm run db:explain
```

---

## Tarefa 3.6: exportar o relatório grande

**O que é na central:** o cliente quer todas as chamadas em CSV, e são 1 milhão. O jeito comum, com
`OFFSET`, fica mais lento a cada página, porque o banco lê e joga fora tudo o que pula. Você começa cada
página **depois do último id** da anterior.

**Onde:** `src/infra/export-calls.ts`

**Meça.** A parte com `OFFSET` demora mesmo: é essa a lição.

> 🇺🇸 **Task 3.6: export the big report.** *In the call center:* the customer wants every call as CSV, and there
> are 1 million. The common way, with `OFFSET`, gets slower on each page, because the database reads and
> discards everything it skips. You start each page **after the last id** of the one before. **Measure it.**
> The `OFFSET` part does take long: that is the lesson.

```bash
npm run db:reset && npm run db:seed -- 1000000 && npm run demo:export
```

---

## Ligue na API

Em `src/main.ts`, crie o pool e troque o repositório. Crie uma chamada, reinicie a API e busque de novo:
ela continua lá.

> 🇺🇸 **Plug it into the API.** In `src/main.ts`, create the pool and replace the repository. Create a call,
> restart the API and read it again: it is still there.

```ts
const pool = createPool(config.databaseUrl);
const calls = new CallService(new PostgresCallRepository(pool), events);
```

## Quebre de propósito

1. Na 3.4, tire só o `SKIP LOCKED`: o segundo discador espera o primeiro. Agora tire o `FOR UPDATE` inteiro:
   os dois leem as **mesmas** chamadas, e o segundo só espera no `UPDATE`. O teste corta com um timeout. Em
   produção, o que aconteceria depois do primeiro `COMMIT`?
2. Na 3.2, mude o filtro de status do `ON` para o `WHERE`. Quem sumiu?

> 🇺🇸 **Break it.** 1. In 3.4, remove only `SKIP LOCKED`: the second dialer waits for the first. Now remove the
> whole `FOR UPDATE`: both read the **same** calls, and the second only waits at the `UPDATE`. The test stops it
> with a timeout. In production, what would happen after the first `COMMIT`? 2. In 3.2, move the status filter
> from `ON` to `WHERE`. Who disappeared?

## Perguntas do CTO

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
