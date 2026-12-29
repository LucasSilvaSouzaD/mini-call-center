# Dia 2: regras, atendentes e avisos

Ontem a chamada era só um punhado de dados. Hoje ela vira um objeto com regras, e cada parte da central
ganha um lugar certo. No fim do dia você troca o miolo da API **sem mexer em nenhuma rota**.

> 🇺🇸 **Day 2: rules, agents and announcements.** Yesterday a call was just some data. Today it becomes an
> object with rules, and each part of the call center gets its place. At the end of the day you replace the
> inside of the API **without touching a single route**.

A vaga pede "conhecimento aprofundado de orientação a objetos". Espere mais que definições.

> 🇺🇸 The job asks for deep knowledge of object orientation. Expect more than definitions.

## A ideia

**Os quatro pilares, aqui**

| Pilar | Neste projeto | In this project |
|---|---|---|
| **Encapsulamento** | ninguém escreve `call.status = 'answered'` | nobody writes `call.status = 'answered'` |
| **Abstração** | `provider.dial()` esconde os códigos SIP | `provider.dial()` hides the SIP codes |
| **Polimorfismo** | `selector.pick()` funciona com qualquer estratégia | `selector.pick()` works with any strategy |
| **Herança** | `ValidationError extends DomainError`. Use pouco | use it rarely |

**Prefira composição a herança.** `CallService` *tem* um repositório; ele não *é* um. Herança prende a
classe filha a cada mudança da mãe. Composição deixa você trocar a peça.

> 🇺🇸 **Prefer composition over inheritance.** `CallService` *has* a repository; it *is* not one. Inheritance
> ties the child to every change in the parent. Composition lets you replace the piece.

**SOLID, aqui**

| | Regra | Neste projeto | In this project |
|---|---|---|---|
| **S** | um motivo para mudar | `Call` tem as regras; o repositório guarda; a rota fala HTTP | `Call` has the rules; the repository stores; the route speaks HTTP |
| **O** | estender sem editar | nova forma de escolher atendente = nova classe | a new way to choose an agent = a new class |
| **L** | uma peça substitui a outra | os **mesmos testes** rodam na memória e no PostgreSQL | the **same tests** run for memory and PostgreSQL |
| **I** | interfaces pequenas | `CallRepository` tem 2 métodos, não 15 | `CallRepository` has 2 methods, not 15 |
| **D** | depender de interfaces | `CallService` recebe o repositório; `main.ts` escolhe qual | `CallService` receives it; `main.ts` chooses which |

**Não confunda:** *inversão* de dependência é o princípio; *injeção* é a técnica de passar pelo
construtor. Não precisa de framework.

> 🇺🇸 **Do not confuse:** dependency *inversion* is the principle; *injection* is the technique of passing it
> through the constructor. You do not need a framework.

---

## ⭐ Tarefa 2.1: a chamada e suas regras

**O que é na central:** uma chamada falhada não pode "atender" depois; ninguém disca mais de 3 vezes. A
classe `Call` garante isso, não importa quem a use.

**Onde:** `src/domain/call.ts` (o desenho dos caminhos está no comentário)

**Passo a passo**
1. Guarde o estado como `private`, recebido no construtor.
2. Escreva `create`, `restore`, `id`, `status` e `toSnapshot`.
3. Crie um método privado `move(de, para)` que confere o status atual e muda, ou lança
   `InvalidTransitionError`.
4. Escreva `startDialing`, `answer`, `fail` e `requeue` usando o `move`. **Confira antes de mudar.**

**Pronto quando:** `npm run next -- 2.1` ficar verde.

> 🇺🇸 **Task 2.1: the call and its rules.** *In the call center:* a failed call cannot be "answered" later,
> and nobody dials more than 3 times. The `Call` class guarantees it, no matter who uses it. *Steps:*
> 1. Keep the state `private`, received in the constructor. 2. Write `create`, `restore`, `id`, `status` and
> `toSnapshot`. 3. Create a private method `move(from, to)` that checks the current status and changes it, or
> throws `InvalidTransitionError`. 4. Write `startDialing`, `answer`, `fail` and `requeue` with it. **Check
> before you change.**

---

## ⭐ Tarefa 2.2: repositório em memória

**O que é na central:** o lugar que guarda chamadas. Padrão **Repository**: quem usa não sabe se é um
`Map` ou o PostgreSQL. Esta versão deixa os testes rápidos; a do banco vem amanhã.

**Onde:** `src/infra/in-memory-call-repository.ts`

> 🇺🇸 **Task 2.2: in-memory repository.** *In the call center:* the place that stores calls. **Repository**
> pattern: whoever uses it does not know if it is a `Map` or PostgreSQL. This version keeps the tests fast;
> the database one comes tomorrow.

---

## ⭐ Tarefa 2.3: escolher o atendente

**O que é na central:** a chamada foi atendida; quem fala com o cliente? Pode ser em rodízio ou quem está
menos ocupado. Padrão **Strategy**: cada jeito é uma classe. Padrão **Factory**: o nome na configuração
vira a classe certa.

**Onde:** `src/domain/agent-selector.ts`

> 🇺🇸 **Task 2.3: choose the agent.** *In the call center:* the call was answered; who talks to the customer?
> It can be taking turns or the least busy one. **Strategy** pattern: each way is a class. **Factory**
> pattern: the name in the configuration becomes the right class.

---

## ⭐ Tarefa 2.4: avisos do que aconteceu

**O que é na central:** quando uma chamada é criada, a fila precisa saber, e o histórico também. Padrão
**Observer**: quem cria a chamada só avisa "foi criada". Quem se interessa, escuta.

**Onde:** `src/domain/call-events.ts`

**Dica:** um `Map` de tipo para um `Set` de ouvintes. Para pegar erro síncrono e assíncrono com um `try`
só, ponha `await listener(event)` dentro de uma função `async`.

> 🇺🇸 **Task 2.4: announcing what happened.** *In the call center:* when a call is created, the queue needs to
> know, and so does the history. **Observer** pattern: whoever creates the call only says "it was created".
> *Hint:* a `Map` from type to a `Set` of listeners. To catch sync and async errors with a single `try`, put
> `await listener(event)` inside an `async` function.

---

## Tarefa 2.5: conversar com a operadora antiga

**O que é na central:** a biblioteca da operadora usa callback e códigos numéricos (486 = ocupado). Padrão
**Adapter**: este arquivo traduz, e o resto da central nunca vê esses códigos. Trocou de operadora?
Escreve outro adapter.

**Onde:** `src/infra/legacy-trunk-adapter.ts`

> 🇺🇸 **Task 2.5: talk to the old telephony company.** *In the call center:* their library uses callbacks and
> numeric codes (486 = busy). **Adapter** pattern: this file translates, and the rest never sees those codes.
> A new company? Write another adapter.

---

## ⭐ Tarefa 2.6: juntar tudo

**O que é na central:** "criar uma chamada" do começo ao fim: aplica as regras, salva e avisa. Ele recebe
o repositório e os avisos pelo construtor: **injeção de dependência**.

**Onde:** `src/application/call-service.ts`

> 🇺🇸 **Task 2.6: put it all together.** *In the call center:* "create a call" from start to end: apply the
> rules, save and announce. It receives the repository and the events in the constructor: **dependency
> injection**.

**Agora ligue na API.** Em `src/main.ts`, troque a linha do `createApp` por:

> 🇺🇸 **Now plug it into the API.** In `src/main.ts`, replace the `createApp` line with:

```ts
const events = new CallEvents();
const app = createApp({ calls: new CallService(new InMemoryCallRepository(), events) });
```

Rode `npm run day1`: continua verde, e você não tocou em nenhuma rota. **Isso é SOLID na prática.**

> 🇺🇸 Run `npm run day1`: still green, and you did not touch a route. **That is SOLID in practice.**

## Quebre de propósito

1. No repositório em memória, guarde o objeto `Call` em vez do snapshot. Qual teste quebra, e por que isso
   importa com um banco de verdade?
2. Crie um `RandomSelector`. Quantas linhas que já existiam você mudou? Esse é o O do SOLID.

> 🇺🇸 **Break it.** 1. Store the `Call` object instead of the snapshot. Which test fails, and why does it
> matter with a real database? 2. Create a `RandomSelector`. How many existing lines did you change? That is
> the O in SOLID.

## Perguntas do CTO

Responda em voz alta antes de abrir. A fórmula: **definição curta, exemplo deste projeto, um trade-off.**

> 🇺🇸 **CTO questions.** Answer out loud before opening. The formula: **short definition, an example from this project,
> one trade-off.**

<details><summary><b>1.</b> Explique SOLID com algo que você escreveu.<br><i>Explain SOLID with something you wrote.</i></summary>

🇧🇷 Não recite as cinco. Escolha duas e mostre: "No meu projeto a regra da chamada não conhece banco. O `CallService` recebe um `CallRepository` no construtor: isso é o D. Escrevi uma versão em memória e outra em PostgreSQL, e o **mesmo** conjunto de testes roda nas duas: isso é o L. O ganho foi trocar o banco sem mexer nas rotas."

🇺🇸 Do not recite all five. Pick two and show them: `CallService` receives a `CallRepository` (D), and the same tests run for the in-memory and the PostgreSQL versions (L).
</details>

<details><summary><b>2.</b> Composição ou herança?<br><i>Composition or inheritance?</i></summary>

🇧🇷 Composição por padrão. Herança só quando existe um "é um" verdadeiro e estável, como as minhas classes de erro. Exemplo do problema: `PriorityCall extends Call` e `RecordedCall extends Call`; e uma chamada prioritária **e** gravada? Com composição são duas partes independentes.

🇺🇸 Composition by default. Inheritance only for a true and stable "is a", like my error classes. `PriorityCall` and `RecordedCall`: what about a call that is both?
</details>

<details><summary><b>3.</b> Por que não deixar <code>status</code> público?<br><i>Why not a public <code>status</code> field?</i></summary>

🇧🇷 Porque aí a regra se espalha: cada lugar que muda o status precisa lembrar quais transições valem, e um esquece. Com métodos, um estado inválido não acontece. O custo é um pouco mais de código, que não compensa em um cadastro simples.

🇺🇸 Because the rule would be spread everywhere and one place would forget it. With methods, an invalid state cannot happen. The cost is more code, not worth it in simple CRUD.
</details>

<details><summary><b>4.</b> Strategy ou um <code>if</code>?<br><i>Strategy or a simple <code>if</code>?</i></summary>

🇧🇷 Com duas opções que nunca mudam, `if`. Strategy vale quando as opções crescem, são escolhidas por configuração ou precisam de estado próprio, como o round robin, que lembra quem foi o último. Padrão é resposta a um problema, não enfeite.

🇺🇸 For two fixed options, an `if`. Strategy pays off when options grow, come from configuration or keep their own state, like round robin.
</details>

<details><summary><b>5.</b> Seu round robin com 3 servidores funciona?<br><i>Your round robin with 3 servers: does it work?</i></summary>

🇧🇷 Não perfeitamente. O contador vive na memória de cada processo, então cada servidor faz o próprio rodízio. Para um rodízio global eu usaria `INCR` no Redis, que é atômico. Dizer o limite da própria solução conta muitos pontos.

🇺🇸 Not perfectly: the counter lives in the memory of each process. For a global turn I would use `INCR` in Redis, which is atomic.
</details>

<details><summary><b>6.</b> Classe abstrata ou interface?<br><i>Abstract class or interface?</i></summary>

🇧🇷 Interface é só contrato e some na compilação do TypeScript, então não dá `instanceof`. Classe abstrata pode ter código comum. Começo pela interface, e só uso classe abstrata se houver código de verdade para compartilhar.

🇺🇸 An interface is only a contract and disappears when TypeScript compiles, so there is no `instanceof`. An abstract class can share code. I start with an interface.
</details>

<details><summary><b>7.</b> Seus eventos ficam em memória. E se o processo morrer?<br><i>Your events are in memory. What if the process dies?</i></summary>

🇧🇷 O evento se perde. Aqui a chamada fica salva como `queued`, então nada some, mas ela não vai para a fila. Duas soluções: uma rotina que procura chamadas `queued` antigas e enfileira de novo, ou o padrão **Outbox**: gravar o evento no banco na mesma transação da chamada.

🇺🇸 The event is lost, but the call stays `queued` in the database. Either a periodic job enqueues old queued calls again, or the **Outbox** pattern stores the event in the same transaction.
</details>

## Palavras do dia

`agent` atendente · `extension` ramal · `load` carga · `attempt` tentativa · `trunk` ligação com a
operadora · `listener` ouvinte · `to subscribe` inscrever-se · `to replace` substituir · `tie` empate ·
`to refuse` recusar · `to take turns` revezar
