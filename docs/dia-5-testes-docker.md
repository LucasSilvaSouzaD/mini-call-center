# Dia 5: confiar no código e entregar

A central já liga. Hoje você prova que ela funciona, coloca tudo em containers e faz o GitHub conferir cada
mudança por você.

> 🇺🇸 **Day 5: trust the code and ship it.** The call center already dials. Today you prove it works, put
> everything in containers and make GitHub check each change for you.

## A ideia

| Tipo de teste | Pergunta que responde | Neste projeto |
|---|---|---|
| **Unitário** | esta regra funciona? | `tests/day2/1-call.test.ts` |
| **Integração** | meu código e o PostgreSQL se entendem? | `tests/day3/2-queries.test.ts` |
| **Aceitação** | o cliente recebe o que pediu? | `tests/day5/acceptance.test.ts` |

> 🇺🇸 **Unit:** does this rule work? **Integration:** do my code and PostgreSQL agree? **Acceptance:** does the
> customer get what they asked for?

**Faça mock do que não é seu**, como a operadora. Não faça mock do seu SQL: uma query de mentira está sempre
"certa".

> 🇺🇸 **Mock what is not yours**, like the telephony company. Do not mock your SQL: a fake query is always
> "right".

**Imagem** é o pacote; **container** é a imagem rodando. Cada linha do Dockerfile é uma **camada** em cache:
se uma muda, todas as seguintes rodam de novo.

> 🇺🇸 An **image** is the package; a **container** is the image running. Each line of the Dockerfile is a cached
> **layer**: if one changes, all the next ones run again.

---

## ⭐ Tarefa 5.1: testes da regra de horário

**O que é na central:** é proibido ligar para clientes de madrugada ou no domingo. A regra está pronta em
`src/domain/dial-window.ts`. Agora **quem escreve os testes é você**.

**Onde:** `tests/day5/dial-window.test.ts`

**Passo a passo**
1. Leia a regra e liste os limites: 08:59, 09:00, 20:59, 21:00, sábado, domingo.
2. Escreva um teste para cada um. O erro quase sempre mora no limite.
3. Rode `npm run mutants`. Ele usa os seus testes contra 5 cópias quebradas da regra. Se uma escapar, um bug
   de verdade também escaparia.

> 🇺🇸 **Task 5.1: tests for the calling hours.** *In the call center:* calling customers at night or on Sunday is
> not allowed. The rule is ready in `src/domain/dial-window.ts`. Now **you write the tests**. *Steps:* 1. Read
> the rule and list the limits. 2. Write one test for each. Errors usually live at the limits. 3. Run
> `npm run mutants`: it uses your tests against 5 broken copies of the rule. If one gets away, a real bug would
> too.

---

## ⭐ Tarefa 5.2: a central inteira

**O que é na central:** um teste pronto que segue uma chamada do pedido até o atendente, passando por API,
banco, fila e discador. Você não escreve nada: ele fica verde quando as peças dos Dias 1 a 4 estão prontas.

> 🇺🇸 **Task 5.2: the whole call center.** A ready test that follows a call from the request to the agent, through
> the API, the database, the queue and the dialer. You write nothing: it turns green when the pieces from Days 1
> to 4 are done.

---

## ⭐ Tarefa 5.3: Dockerfile

**O que é na central:** o pacote que roda igual no seu Mac e no servidor.

**Onde:** crie o arquivo `Dockerfile` na raiz do projeto

**Passo a passo**
1. Estágio 1: `node:22-alpine`, copie `package.json` e `package-lock.json`, `npm ci`, **depois** o código e
   `npm run build`.
2. Estágio 2: só as dependências de produção, a pasta `dist` do estágio 1 e a pasta `db`.
3. `USER node` e `CMD ["node", "dist/main.js"]`.

**Dica:** erro de permissão ao subir? Use `COPY --chown=node:node`.

> 🇺🇸 **Task 5.3: Dockerfile.** *In the call center:* the package that runs the same on your Mac and on the server.
> *Where:* create `Dockerfile` in the project root. *Steps:* 1. Stage 1: `node:22-alpine`, copy the package files,
> `npm ci`, **then** the code and `npm run build`. 2. Stage 2: only production dependencies, `dist` from stage 1
> and the `db` folder. 3. `USER node` and `CMD ["node", "dist/main.js"]`. *Hint:* permission error? Use
> `COPY --chown=node:node`.

---

## Tarefa 5.4: API e discador no Compose

**O que é na central:** um comando sobe tudo.

**Onde:** `docker-compose.yml`

**Passo a passo**
1. Os dois serviços usam a mesma imagem; só o `command` muda.
2. Dentro do Compose, o endereço é o nome do serviço: `postgres:5432`, e não `localhost:5434`.
3. Antes da API, rode `node dist/migrate.js` para criar as tabelas.
4. Use `depends_on` com `condition: service_healthy`.

O teste só lê o texto do arquivo. A prova de verdade:

> 🇺🇸 **Task 5.4: API and dialer in Compose.** *In the call center:* one command starts everything. *Steps:* 1. Both
> services use the same image; only `command` changes. 2. Inside Compose the address is the service name:
> `postgres:5432`, not `localhost:5434`. 3. Before the API, run `node dist/migrate.js` to create the tables.
> 4. Use `depends_on` with `condition: service_healthy`. The test only reads the text of the file. The real proof:

```bash
docker compose up --build    # e em outro terminal / and in another terminal:
npm run demo:call -- 5
```

---

## Tarefa 5.5: testes automáticos no GitHub

**O que é na central:** ninguém publica uma mudança que quebra a central.

**Onde:** crie `.github/workflows/ci.yml`

**Passo a passo:** em cada push na `main` e em cada pull request, com `postgres` e `redis` como serviços nas
portas 5434 e 6380: `npm ci`, `npm run typecheck`, `npm test` e `npm run build`.

> 🇺🇸 **Task 5.5: automatic tests on GitHub.** *In the call center:* nobody ships a change that breaks it. *Where:*
> create `.github/workflows/ci.yml`. *Steps:* on each push to `main` and each pull request, with `postgres` and
> `redis` as services on ports 5434 and 6380: `npm ci`, `npm run typecheck`, `npm test` and `npm run build`.

---

## Quebre de propósito

Mude uma linha em `src/` e faça o build de novo. Quais passos dizem `CACHED`? Agora ponha o `COPY src` antes
do `npm ci` e repita.

> 🇺🇸 **Break it.** Change one line in `src/` and build again. Which steps say `CACHED`? Now put `COPY src` before
> `npm ci` and repeat.

## Perguntas do CTO

Responda em voz alta antes de abrir. A fórmula: **definição curta, exemplo deste projeto, um trade-off.**

> 🇺🇸 **CTO questions.** Answer out loud before opening. The formula: **short definition, an example from this project,
> one trade-off.**

<details><summary><b>1.</b> O que você testa e o que não testa?<br><i>What do you test, and what do you not?</i></summary>

🇧🇷 Testo regra de negócio, limites, erros e o caminho que dá dinheiro. Não testo getter nem a biblioteca dos outros. Cobertura mostra o que **não** foi testado, mas 100% não prova qualidade: um teste sem `expect` também conta. Por isso testei meus testes contra versões quebradas do código, a ideia do *mutation testing*.

🇺🇸 Business rules, limits, errors and the path that makes money. Coverage shows what is **not** tested, but does not prove quality. I ran my tests against broken versions of the code: the idea of mutation testing.
</details>

<details><summary><b>2.</b> Um teste falha só de vez em quando.<br><i>A test fails only sometimes.</i></summary>

🇧🇷 Quase sempre é relógio, ordem dos testes, estado compartilhado ou concorrência. Não resolvo com `sleep` nem repetindo até passar: espero por uma **condição** e isolo os dados. E às vezes o teste está certo, e o código tem mesmo uma condição de corrida.

🇺🇸 Usually time, order, shared state or concurrency. No `sleep`: wait for a **condition** and isolate the data. Sometimes the test is right and the code has a race condition.
</details>

<details><summary><b>3.</b> Por que dois estágios no Dockerfile?<br><i>Why two stages in the Dockerfile?</i></summary>

🇧🇷 O primeiro tem TypeScript e ferramentas de build. O final leva só o JavaScript e as dependências de produção: imagem menor e menos superfície de ataque. Também não roda como root, e o `CMD` chama o `node` direto para ele receber o `SIGTERM` e terminar as chamadas em andamento.

🇺🇸 The first stage has the build tools. The final one has only what runs: smaller and safer. It does not run as root, and `CMD` starts `node` directly so it receives `SIGTERM`.
</details>

<details><summary><b>4.</b> Como fazer deploy sem derrubar as chamadas?<br><i>How do you deploy without stopping the calls?</i></summary>

🇧🇷 Sobe a versão nova, espera o health check e só então tira a antiga. A antiga recebe `SIGTERM`, para de aceitar trabalho e termina o que começou: `server.close()` na API e `worker.close()` no Bull. As migrations precisam funcionar com as duas versões ao mesmo tempo: primeiro adiciona a coluna, depois usa, e só no fim remove a velha.

🇺🇸 Start the new version, wait for its health check, then stop the old one, which finishes its work after `SIGTERM`. Migrations must work with both versions: add first, remove later.
</details>

<details><summary><b>5.</b> O que tem em uma boa pipeline?<br><i>What is in a good pipeline?</i></summary>

🇧🇷 Em cada PR: `npm ci`, tipos, lint, testes com Postgres e Redis reais, build. Depois do merge: imagem, ambiente de teste, produção. Tem que ser rápida, senão as pessoas deixam de confiar nela. `npm ci` e não `npm install`, porque instala exatamente o que está no lockfile.

🇺🇸 On each PR: `npm ci`, types, lint, tests with real services, build. After the merge: image, staging, production. `npm ci` installs exactly the lockfile.
</details>

<details><summary><b>6.</b> Como saber se a produção está saudável?<br><i>How do you know production is healthy?</i></summary>

🇧🇷 Três sinais: métricas (tempo de resposta, erros, tamanho da fila), logs com o id da chamada e traces, que mostram o caminho entre serviços. Alerto pelo que o cliente sente, não por CPU alta. Uma meta de 99,9% permite cerca de 43 minutos fora do ar por mês.

🇺🇸 Metrics (response time, errors, queue size), logs with the call id, and traces. Alert on what the customer feels. 99.9% allows about 43 minutes down per month.
</details>

## Revisão rápida: TypeScript, React e CSS

Responda em uma frase cada. / 🇺🇸 Answer each in one sentence.

<details><summary><b>TypeScript:</b> <code>unknown</code> ou <code>any</code>? <code>type</code> ou <code>interface</code>? Ele valida em execução?<br><i>unknown or any? type or interface? Does it validate at runtime?</i></summary>

- `any` desliga a checagem; `unknown` obriga a verificar antes de usar.
- `interface` para contratos de objetos e classes; `type` também faz uniões, como `'queued' | 'dialing'`.
- Não valida em execução: os tipos somem na compilação. Por isso existe `isPhone()` na entrada da API.
- **União discriminada:** `DialResult`. O TypeScript só deixa ler `reason` quando `outcome` é `'failed'`.

> 🇺🇸 `any` turns checking off; `unknown` forces you to check first. `interface` for contracts; `type` also makes
> unions. No runtime validation: types disappear when compiled, which is why `isPhone()` exists. `DialResult` is a
> discriminated union: you can only read `reason` when `outcome` is `'failed'`.
</details>

<details><summary><b>React:</b> quando um componente renderiza de novo? Para que serve <code>useEffect</code>? E a <code>key</code>?<br><i>When does a component render again? What is useEffect for? And key?</i></summary>

- Renderiza quando o estado muda, quando o pai renderiza ou quando um contexto usado muda.
- `useEffect` sincroniza com algo de fora (WebSocket, timer) e devolve a limpeza.
- `key` dá identidade ao item. Usar o índice causa erro quando a lista muda de ordem.
- **Painel com 500 eventos por segundo:** agrupe as atualizações, por exemplo a cada 250 ms, e desenhe só as
  linhas visíveis.

> 🇺🇸 It renders when its state changes, its parent renders or a context it uses changes. `useEffect` syncs with
> something outside and returns the cleanup. `key` gives identity to an item; the index breaks when the order
> changes. For 500 events per second: group the updates and draw only the visible rows.
</details>

<details><summary><b>CSS/SASS:</b> Flexbox ou Grid? O que é especificidade? O que o SASS acrescenta?<br><i>Flexbox or Grid? What is specificity? What does SASS add?</i></summary>

- Flexbox para uma direção; Grid para linhas e colunas ao mesmo tempo.
- Especificidade: id vence classe, que vence elemento. Classes simples evitam guerra de `!important`.
- SASS traz aninhamento, mixins, funções e arquivos. O CSS atual já tem variáveis e aninhamento.

> 🇺🇸 Flexbox for one direction; Grid for rows and columns together. An id beats a class, which beats an element.
> SASS adds nesting, mixins, functions and files; modern CSS already has variables and nesting.
</details>

## Palavras do dia

`stage` estágio · `layer` camada · `to build` construir · `to ship` entregar · `healthy` saudável ·
`boundary` limite · `coverage` cobertura · `flaky test` teste instável · `runtime` execução · `to own` ser dono de
