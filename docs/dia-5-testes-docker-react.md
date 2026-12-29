# Dia 5: testes, Docker, CI e React

A central está consertada. Hoje você garante que ela **continua** consertada, entrega em um container e arruma a tela.

> 🇺🇸 **Day 5: tests, Docker, CI and React.** The call center is fixed. Today you make sure it **stays** fixed, ship it in a container and repair the screen.

## Como trabalhar hoje

1. **Leia** a parte "Leia primeiro", uns 20 minutos, com o código aberto.
2. **Abra um chamado por vez.** Veja o problema acontecer com seus olhos antes de mexer.
3. **Escreva sua hipótese** em uma frase: "acho que acontece porque ____". Só então olhe a dica.
4. **Conserte e rode** `npm run watch` até ficar verde. Repita o comando que mostrava o problema.
5. **Explique em voz alta**, como se fosse para o CTO, ou me chame no chat e explique para mim.

> 🇺🇸 **How to work today.** 1. **Read** the "read first" part, about 20 minutes, with the code open. 2. **One ticket at a time.** See the problem happen before touching anything. 3. **Write your guess** in one sentence: "I think it happens because ____". Only then read the hint. 4. **Fix it and run** `npm run watch` until it is green. Repeat the command that showed the problem. 5. **Explain it out loud**, as if to the CTO.

## A ideia do dia

| Tipo de teste | Pergunta que responde | Neste projeto |
|---|---|---|
| **Unitário** / *unit* | esta regra funciona? | `tests/day2/1-call.test.ts` |
| **Integração** / *integration* | meu código e o PostgreSQL se entendem? | `tests/day3/1-queries.test.ts` |
| **Aceitação** / *acceptance* | o cliente recebe o que pediu? | `tests/day5/acceptance.test.ts` |

**Faça mock do que não é seu**, como a operadora. Não faça mock do seu SQL: uma query de mentira está sempre
"certa".

**Imagem** é o pacote; **container** é a imagem rodando. Cada linha do Dockerfile é uma **camada** em cache.

**React:** a tela é uma função do estado. `useEffect` serve para falar com o que está **fora** do React: uma
conexão, um timer.

> 🇺🇸 **Mock what you do not own**, such as the telephony company. Do not mock your SQL: a fake query is always "right". An **image** is the package; a **container** is the image running. Each Dockerfile line is a cached **layer**. **React:** the screen is a function of the state. `useEffect` is for talking to what is **outside** React: a connection, a timer.

## Leia primeiro (20 min)

Esta parte já funciona. Leia nesta ordem, só para entender o caminho. Não procure os erros ainda.

> 🇺🇸 **Read first (20 min).** This part already works. Read it in this order, just to understand the path. Do not hunt for the bugs yet.

| Arquivo | O que faz | What it does |
|---|---|---|
| [`src/domain/dial-window.ts`](../src/domain/dial-window.ts) | a regra de horário, sem nenhum teste | the calling hours rule, with no tests |
| [`tests/day5/acceptance.test.ts`](../tests/day5/acceptance.test.ts) | a central inteira em um teste | the whole call center in one test |
| [`Dockerfile`](../Dockerfile) | funciona, mas | it works, but |
| [`web/call-center.tsx`](../web/call-center.tsx) | a tela da central | the call center screen |
| [`web/use-live-calls.ts`](../web/use-live-calls.ts) | um *hook* que abre o WebSocket | a *hook* that opens the WebSocket |

---

## ⭐ Chamado 5.1: Ninguém testa a regra de horário

> 💬 "Alguém trocou um < por <= e ligamos às 21h. Nenhum teste avisou."
>
> 🇺🇸 **Ticket 5.1: Nobody tests the calling hours.** "Someone changed a < to <= and we called at 9 pm. No test complained."

**Impacto no negócio.** Ligar fora do horário permitido gera multa e reclamação para o cliente da plataforma.

> 🇺🇸 **Business impact.** Calling outside the allowed hours brings fines and complaints to the platform's customer.

**Veja acontecer** / *see it happen*

```bash
npm run next -- 5.1
npm run mutants        # depois de escrever / after writing
```

Os três testes ainda são só um título (`it.todo`).

> 🇺🇸 The three tests are still only titles (`it.todo`).

**Comece por** / *start at:* [`tests/day5/dial-window.test.ts`](../tests/day5/dial-window.test.ts), [`src/domain/dial-window.ts`](../src/domain/dial-window.ts)

**Dica 1.** **Esta é a peça para escrever do zero.** Leia a regra em `src/domain/dial-window.ts` e liste os limites: 08:59, 09:00, 20:59, 21:00, sábado, domingo. O erro quase sempre mora no limite.

> 🇺🇸 **Hint 1.** **This is the piece to write from scratch.** Read the rule in `src/domain/dial-window.ts` and list the limits: 08:59, 09:00, 20:59, 21:00, Saturday, Sunday. The bug almost always lives at the limit.

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

São Paulo é UTC-3: `new Date('2027-01-04T12:00:00Z')` é segunda às 09:00. Com `it.each`, cada caso é uma linha: nome, data, resultado esperado.

> 🇺🇸 São Paulo is UTC-3: `new Date('2027-01-04T12:00:00Z')` is Monday at 09:00. With `it.each`, each case is one line: name, date, expected result.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

`npm run mutants` roda os seus testes contra 5 cópias quebradas da regra. Se uma passar, um bug de verdade também passaria. Isso mede a **qualidade** dos testes; a cobertura só mede quais linhas rodaram.

> 🇺🇸 `npm run mutants` runs your tests against 5 broken copies of the rule. If one passes, a real bug would pass too. This measures the **quality** of the tests; coverage only measures which lines ran.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Testo os limites, não o meio. E passo a data como parâmetro: uma função que lê o relógio sozinha só pode ser testada na hora certa."

> 🇺🇸 "I test the limits, not the middle. And I pass the date as a parameter: a function that reads the clock by itself can only be tested at the right time."
</details>

**Pronto quando** `npm run next -- 5.1` ficar verde. / *Done when it is green.*

---

## ⭐ Chamado 5.2: A prova final: a central inteira

> 💬 "Uma chamada, do pedido até o atendente. Fica verde quando os ⭐ dos Dias 1 a 4 estão resolvidos."
>
> 🇺🇸 **Ticket 5.2: The final proof: the whole call center.** "One call, from the request to the agent. It turns green when the ⭐ of Days 1 to 4 are solved."

**Impacto no negócio.** Se este teste passa, o cliente recebe o que pagou.

> 🇺🇸 **Business impact.** If this test passes, the customer gets what they paid for.

**Veja acontecer** / *see it happen*

```bash
npm run next -- 5.2
```

Uma chamada com número formatado dá ocupado, depois sem resposta, e na terceira alguém atende. Nada para escrever: ele junta 2.3, 3.2 e 4.2.

> 🇺🇸 A call with a formatted number is busy, then gets no answer, and the third time someone picks up. Nothing to write: it brings together 2.3, 3.2 and 4.2.

**Dica 1.** Se estiver vermelho, resolva os chamados ⭐ que faltam e volte.

> 🇺🇸 **Hint 1.** If it is red, solve the missing ⭐ tickets and come back.

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

Só a operadora é falsa, porque é a única parte que não é nossa. Banco e Redis são de verdade.

> 🇺🇸 Only the telephony company is fake, because it is the only part we do not own. The database and Redis are real.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

Ele prova que as **ligações** entre as peças funcionam, coisa que nenhum teste unitário mostra. Em troca, é mais lento e, quando falha, não diz onde. Por isso há poucos assim e muitos unitários.

> 🇺🇸 It proves that the **connections** between the pieces work, which no unit test shows. In exchange, it is slower and does not say where it failed. That is why there are few of these and many unit tests.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Tenho muitos unitários nas regras, integração com banco de verdade nas queries e um teste de aceitação no caminho que dá dinheiro."

> 🇺🇸 "I have many unit tests on the rules, integration with a real database on the queries, and one acceptance test on the path that makes money."
</details>

**Pronto quando** `npm run next -- 5.2` ficar verde. / *Done when it is green.*

---

## ⭐ Chamado 5.3: A imagem é enorme e roda como root

> 💬 "Cada mudança de uma linha reinstala tudo, e o container demora a parar."
>
> 🇺🇸 **Ticket 5.3: The image is huge and runs as root.** "Every one-line change reinstalls everything, and the container is slow to stop."

**Impacto no negócio.** Deploy lento é correção lenta. E, rodando como root, uma falha na aplicação dá mais poder a quem invadir.

> 🇺🇸 **Business impact.** A slow deploy is a slow fix. And running as root, a flaw in the application gives more power to an intruder.

**Veja acontecer** / *see it happen*

```bash
docker build -t central . && docker images central
docker run --rm central whoami
```

A imagem passa de 1 GB e o usuário é `root`. Mude um espaço em `src/` e construa de novo: ele reinstala tudo.

> 🇺🇸 The image is over 1 GB and the user is `root`. Change a space in `src/` and build again: it reinstalls everything.

**Comece por** / *start at:* [`Dockerfile`](../Dockerfile)

**Dica 1.** Cada linha do Dockerfile é uma **camada** em cache. Se uma muda, todas as seguintes rodam de novo. O que muda mais: o código ou o `package.json`?

> 🇺🇸 **Hint 1.** Each line of the Dockerfile is a cached **layer**. If one changes, all the following ones run again. What changes more often: the code or `package.json`?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

**Dois estágios.** 1: `FROM node:22-alpine AS build`, copie `package*.json`, `npm ci`, depois `tsconfig*.json`, `src`, `web` e `public`, e `npm run build`. 2: outro `FROM node:22-alpine`, `npm ci --omit=dev`, `COPY --from=build` de `dist` e `public`, a pasta `db`, `USER node` e `CMD ["node", "dist/main.js"]`. Erro de permissão? `COPY --chown=node:node`.

> 🇺🇸 **Two stages.** 1: `FROM node:22-alpine AS build`, copy `package*.json`, `npm ci`, then `tsconfig*.json`, `src`, `web` and `public`, and `npm run build`. 2: another `FROM node:22-alpine`, `npm ci --omit=dev`, `COPY --from=build` of `dist` and `public`, the `db` folder, `USER node` and `CMD ["node", "dist/main.js"]`. Permission error? `COPY --chown=node:node`.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

O segundo estágio só leva o que roda em produção: sem TypeScript, testes nem compilador. E com `CMD npm start` o processo principal é um shell, que não repassa o `SIGTERM`: o Docker espera 10 segundos e mata tudo, no meio das ligações.

> 🇺🇸 The second stage only carries what runs in production: no TypeScript, tests or compiler. And with `CMD npm start` the main process is a shell, which does not pass on `SIGTERM`: Docker waits 10 seconds and kills everything, in the middle of the calls.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"A imagem foi de ____ para ____ MB, e o build com cache de ____ para ____ s. O mais importante foi o node receber o SIGTERM, porque é o que faz o desligamento funcionar."

> 🇺🇸 "The image went from ____ to ____ MB, and the cached build from ____ to ____ s. The most important part was node receiving SIGTERM, because that is what makes the shutdown work."
</details>

**Pronto quando** `npm run next -- 5.3` ficar verde. / *Done when it is green.*

---

## Chamado 5.4: A API morre ao subir com o Compose

> 💬 "Na primeira vez dá ECONNREFUSED. Na segunda, funciona."
>
> 🇺🇸 **Ticket 5.4: The API dies when Compose starts.** "The first time it fails with ECONNREFUSED. The second time, it works."

**Impacto no negócio.** Quem chega no time perde a manhã, e em produção o mesmo erro aparece como "às vezes não sobe".

> 🇺🇸 **Business impact.** A new team member loses a morning, and in production the same error shows up as "sometimes it does not start".

**Veja acontecer** / *see it happen*

```bash
docker compose down && docker compose up --build
```

A API pode morrer com `ECONNREFUSED`, porque o PostgreSQL ainda estava abrindo.

> 🇺🇸 The API may die with `ECONNREFUSED`, because PostgreSQL was still starting.

**Comece por** / *start at:* [`docker-compose.yml`](../docker-compose.yml)

**Dica 1.** `depends_on` com uma lista espera o container **ligar**. O banco ligado já aceita conexões?

> 🇺🇸 **Hint 1.** `depends_on` with a list waits for the container to **start**. Does a started database already accept connections?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

Troque a lista por `postgres: { condition: service_healthy }`. Dê um `healthcheck` à API (`wget -qO- http://127.0.0.1:3000/health`) e faça o worker esperar por ela, porque é ela que cria as tabelas.

> 🇺🇸 Replace the list with `postgres: { condition: service_healthy }`. Give the API a `healthcheck` (`wget -qO- http://127.0.0.1:3000/health`) and make the worker wait for it, because the API creates the tables.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

Ligado não é o mesmo que pronto. O `healthcheck` pergunta ao serviço se ele atende. Mesmo assim, em produção o banco pode cair **depois**: a aplicação também precisa saber reconectar.

> 🇺🇸 Started is not the same as ready. The `healthcheck` asks the service whether it answers. Even so, in production the database may go down **later**: the application must also know how to reconnect.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Uso healthcheck para a ordem de subida, mas não confio só nele: a conexão precisa ter nova tentativa, porque o banco pode reiniciar a qualquer hora."

> 🇺🇸 "I use health checks for the startup order, but I do not rely on them alone: the connection needs retries, because the database can restart at any time."
</details>

**Pronto quando** `npm run next -- 5.4` ficar verde. / *Done when it is green.*

---

## Chamado 5.5: Um pull request quebrado entrou na main

> 💬 "Ninguém rodou os testes. O GitHub podia fazer isso sozinho."
>
> 🇺🇸 **Ticket 5.5: A broken pull request got into main.** "Nobody ran the tests. GitHub could do it by itself."

**Impacto no negócio.** O erro que o computador pegaria em um minuto chega ao cliente.

> 🇺🇸 **Business impact.** The error a computer would catch in a minute reaches the customer.

**Veja acontecer** / *see it happen*

```bash
npm run next -- 5.5
```

O arquivo `.github/workflows/ci.yml` não existe.

> 🇺🇸 The file `.github/workflows/ci.yml` does not exist.

**Comece por** / *start at:* [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)

**Dica 1.** Escreva o que você faz à mão antes de um commit: instalar, conferir os tipos, testar, fazer o build.

> 🇺🇸 **Hint 1.** Write down what you do by hand before a commit: install, check the types, test, build.

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

Um job com `services` para `postgres:17-alpine` (porta 5434) e `redis:7-alpine` (6380), e os passos `actions/checkout`, `actions/setup-node`, `npm ci`, `npm run typecheck`, `npm test` e `npm run build`. O arquivo inteiro está em `solutions/`.

> 🇺🇸 A job with `services` for `postgres:17-alpine` (port 5434) and `redis:7-alpine` (6380), and the steps `actions/checkout`, `actions/setup-node`, `npm ci`, `npm run typecheck`, `npm test` and `npm run build`. The whole file is in `solutions/`.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

A verificação só vale se for **obrigatória**: no GitHub, proteja a `main` para exigir o CI verde. Se o `git push` reclamar de permissão `workflow`, renove o login com `gh auth refresh -s workflow`. Deixe este para o fim: com chamados abertos, o CI fica vermelho, e está certo.

> 🇺🇸 The check is only worth it if it is **required**: on GitHub, protect `main` to demand a green CI. If `git push` complains about the `workflow` permission, refresh the login with `gh auth refresh -s workflow`. Leave this one for last: with open tickets, the CI is red, and that is correct.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Todo pull request roda tipos, testes com banco de verdade e build. Os rápidos primeiro, para falhar cedo."

> 🇺🇸 "Every pull request runs types, tests with a real database and the build. The fast ones first, to fail early."
</details>

**Pronto quando** `npm run next -- 5.5` ficar verde. / *Done when it is green.*

---

## ⭐ Chamado 5.6: Cada aviso aparece duas vezes na tela

> 💬 "O painel conta em dobro, e o servidor tem mais conexões do que pessoas."
>
> 🇺🇸 **Ticket 5.6: Each event shows up twice on the screen.** "The dashboard shows everything twice, and the server has more connections than people."

**Impacto no negócio.** O supervisor vê o dobro do movimento. E cada pessoa que abre o painel custa duas conexões no servidor.

> 🇺🇸 **Business impact.** The supervisor sees twice the activity. And each person who opens the dashboard costs two connections on the server.

**Veja acontecer** / *see it happen*

```bash
npm run dev            # terminal 1
npm run dev:worker     # terminal 2; clique em / click "Ligar para 1 cliente"
```

Na lista de avisos, cada linha aparece duas vezes.

> 🇺🇸 In the list of events, each line shows up twice.

**Comece por** / *start at:* [`web/use-live-calls.ts`](../web/use-live-calls.ts)

**Dica 1.** O `StrictMode` monta cada componente duas vezes em desenvolvimento, de propósito. O que o `useEffect` abre e nunca fecha?

> 🇺🇸 **Hint 1.** `StrictMode` mounts each component twice in development, on purpose. What does the `useEffect` open and never close?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

Devolva uma função no fim do `useEffect`. Ela precisa: marcar que parou, cancelar o timer de reconexão e fechar o socket. E o `onclose` não pode reconectar se você fechou de propósito. Compare com `use-heartbeat.ts`, que limpa direito.

> 🇺🇸 Return a function at the end of the `useEffect`. It must: mark that it stopped, cancel the reconnection timer and close the socket. And `onclose` must not reconnect if you closed it on purpose. Compare with `use-heartbeat.ts`, which cleans up properly.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

Todo efeito que **abre** algo (conexão, timer, ouvinte) precisa **fechar**. Tirar o `StrictMode` esconderia o sintoma, mas a conexão continuaria vazando toda vez que alguém troca de aba na tela. Ele existe justamente para mostrar isso cedo.

> 🇺🇸 Every effect that **opens** something (connection, timer, listener) must **close** it. Removing `StrictMode` would hide the symptom, but the connection would still leak every time someone changes tabs. It exists precisely to show this early.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Não tirei o StrictMode: ele mostrou um vazamento de verdade. Todo useEffect meu que abre algo devolve a limpeza."

> 🇺🇸 "I did not remove StrictMode: it showed a real leak. Every useEffect of mine that opens something returns the cleanup."
</details>

**Pronto quando** `npm run next -- 5.6` ficar verde. / *Done when it is green.*

---

## Perguntas do CTO

Responda em voz alta antes de abrir. A fórmula: **definição curta, exemplo deste projeto, um trade-off.**

> 🇺🇸 **CTO questions.** Answer out loud before opening. The formula: **short definition, an example from this project, one trade-off.**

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
- Não valida em execução: os tipos somem na compilação. Por isso existe `PhoneNumber` na entrada da API.
- **União discriminada:** `DialResult`. O TypeScript só deixa ler `reason` quando `outcome` é `'failed'`.

> 🇺🇸 `any` turns checking off; `unknown` forces you to check first. `interface` for contracts; `type` also makes
> unions. No runtime validation: types disappear when compiled, which is why `PhoneNumber` exists. `DialResult` is a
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
