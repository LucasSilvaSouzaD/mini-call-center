# Dia 2: OOP, SOLID e DDD, regras no lugar certo

Hoje as reclamações são sobre **regras quebradas**: status impossível, telefone recusado, chamada mal distribuída. A pergunta do dia é sempre a mesma: **de quem é essa regra?**

> 🇺🇸 **Day 2: OOP, SOLID and DDD, rules in the right place.** Today the complaints are about **broken rules**: an impossible status, a refused phone number, badly distributed calls. The question of the day is always the same: **who owns this rule?**

## Como trabalhar hoje

1. **Leia** a parte "Leia primeiro", uns 20 minutos, com o código aberto.
2. **Abra um chamado por vez.** Veja o problema acontecer com seus olhos antes de mexer.
3. **Escreva sua hipótese** em uma frase: "acho que acontece porque ____". Só então olhe a dica.
4. **Conserte e rode** `npm run watch` até ficar verde. Repita o comando que mostrava o problema.
5. **Explique em voz alta**, como se fosse para o CTO, ou me chame no chat e explique para mim.

> 🇺🇸 **How to work today.** 1. **Read** the "read first" part, about 20 minutes, with the code open. 2. **One ticket at a time.** See the problem happen before touching anything. 3. **Write your guess** in one sentence: "I think it happens because ____". Only then read the hint. 4. **Fix it and run** `npm run watch` until it is green. Repeat the command that showed the problem. 5. **Explain it out loud**, as if to the CTO.

## A ideia do dia

**Os quatro pilares, aqui** / *the four pillars, here*

| Pilar | Neste projeto | In this project |
|---|---|---|
| **Encapsulamento** | ninguém escreve `call.status = 'answered'` | nobody writes `call.status = 'answered'` |
| **Abstração** | `provider.dial()` esconde os códigos SIP | `provider.dial()` hides the SIP codes |
| **Polimorfismo** | `selector.pick()` funciona com qualquer estratégia | `selector.pick()` works with any strategy |
| **Herança** | `ValidationError extends DomainError`. Use pouco | use it rarely |

**SOLID, aqui** / *SOLID, here*

| | Regra | Neste projeto | In this project |
|---|---|---|---|
| **S** | um motivo para mudar | `Call` tem as regras; o repositório guarda; a rota fala HTTP | `Call` has the rules; the repository stores; the route speaks HTTP |
| **O** | estender sem editar | nova forma de distribuir = nova classe (2.5) | a new way to distribute = a new class (2.5) |
| **L** | uma peça substitui a outra | os **mesmos testes** rodam na memória e no PostgreSQL | the **same tests** run on memory and PostgreSQL |
| **I** | interfaces pequenas | `CallRepository` tem 2 métodos, não 15 | `CallRepository` has 2 methods, not 15 |
| **D** | depender de interfaces | `CallService` recebe o repositório; `main.ts` escolhe qual | `CallService` receives it; `main.ts` chooses which |

**DDD, aqui.** DDD é escrever o código com as palavras do negócio e pôr cada regra em quem é dono dela.

> 🇺🇸 **DDD, here.** DDD is writing the code with the words of the business and putting each rule in its owner.

| Palavra | O que é | Neste projeto | What it is |
|---|---|---|---|
| **Linguagem ubíqua** | o time e o código usam as mesmas palavras | `dialing`, `agent`, `campaign`. Veja [o negócio](0-o-negocio.md) | team and code use the same words |
| **Entidade** | tem id e muda com o tempo | `Call` | has an id and changes over time |
| **Raiz do agregado** | a única porta para mudar | `Call`: ninguém mexe no estado por fora | the only door to change it |
| **Value Object** | sem id, imutável, igual pelo valor | `PhoneNumber` (2.3) | no id, immutable, equal by value |
| **Repositório** | guarda e devolve agregados | `CallRepository` | stores and returns aggregates |
| **Evento de domínio** | algo que já aconteceu | `call.answered` | something that already happened |
| **Serviço de domínio** | regra que não é de uma entidade só | `AgentSelector` | a rule that belongs to no single entity |
| **Serviço de aplicação** | coordena, sem regra | `CallService` | coordinates, without rules |
| **Camada anticorrupção** | traduz o mundo de fora | `LegacyTrunkAdapter` | translates the outside world |

**Não confunda:** *inversão* de dependência é o princípio; *injeção* é a técnica de passar pelo construtor.

> 🇺🇸 **Do not mix them up:** dependency *inversion* is the principle; *injection* is the technique of passing it through the constructor.

## Leia primeiro (20 min)

Esta parte já funciona. Leia nesta ordem, só para entender o caminho. Não procure os erros ainda.

> 🇺🇸 **Read first (20 min).** This part already works. Read it in this order, just to understand the path. Do not hunt for the bugs yet.

| Arquivo | O que faz | What it does |
|---|---|---|
| [`src/domain/call.ts`](../src/domain/call.ts) | o coração: a chamada e os caminhos que ela pode seguir | the heart: the call and the paths it can take |
| [`src/application/call-service.ts`](../src/application/call-service.ts) | 15 linhas que coordenam: criar, salvar, avisar | 15 lines that coordinate: create, save, announce |
| [`src/domain/call-events.ts`](../src/domain/call-events.ts) | quem quer saber, escuta (Observer) | whoever cares, listens (Observer) |
| [`src/domain/agent-selector.ts`](../src/domain/agent-selector.ts) | quem atende? (Strategy e Factory) | who takes the call? (Strategy and Factory) |
| [`src/infra/legacy-trunk-adapter.ts`](../src/infra/legacy-trunk-adapter.ts) | a biblioteca velha escondida (Adapter) | the old library, hidden (Adapter) |
| [`src/main.ts`](../src/main.ts) | onde todas as peças se encontram | where all the pieces meet |

---

## ⭐ Chamado 2.1: Uma chamada que falhou aparece como atendida

> 💬 "O relatório diz que atendi um cliente que nunca atendeu o telefone. E fui cobrado por isso."
>
> 🇺🇸 **Ticket 2.1: A failed call shows up as answered.** "The report says I talked to a customer who never picked up. And I was charged for it."

**Impacto no negócio.** O cliente é cobrado por uma conversa que não existiu, e o relatório perde a confiança.

> 🇺🇸 **Business impact.** The customer is charged for a conversation that never happened, and nobody trusts the report anymore.

**Veja acontecer** / *see it happen*

```bash
npm run next -- 2.1
```

A chamada falhou, alguém chamou `answer()`, e ela virou atendida sem reclamar.

> 🇺🇸 The call failed, someone called `answer()`, and it became answered without a complaint.

**Comece por** / *start at:* [`src/domain/call.ts`](../src/domain/call.ts)

**Dica 1.** Compare `answer()` com os três métodos vizinhos. O que eles fazem que ela não faz?

> 🇺🇸 **Hint 1.** Compare `answer()` with the three methods next to it. What do they do that it does not?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

`this.move('dialing', 'answered')` confere o status atual antes de mudar.

> 🇺🇸 `this.move('dialing', 'answered')` checks the current status before changing it.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

A chamada é uma **máquina de estados**: só alguns caminhos existem. Se a regra mora dentro da classe, nenhum código, hoje ou daqui a um ano, consegue quebrar. Se mora em quem chama, um dia alguém esquece. Em DDD isso é uma **invariante**: algo que precisa ser verdade sempre.

> 🇺🇸 The call is a **state machine**: only some paths exist. If the rule lives inside the class, no code, today or a year from now, can break it. If it lives in the callers, one day someone forgets. In DDD this is an **invariant**: something that must always be true.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Toda mudança de status passa por um método só, que confere a transição. Assim um estado impossível não é representável por acidente."

> 🇺🇸 "Every status change goes through a single method that checks the transition. So an impossible state cannot happen by accident."
</details>

**Pronto quando** `npm run next -- 2.1` ficar verde. / *Done when it is green.*

---

## ⭐ Chamado 2.2: O status muda sem ninguém salvar

> 💬 "A chamada mudou de status sozinha. Não há nada no código que faça isso."
>
> 🇺🇸 **Ticket 2.2: The status changes without anyone saving.** "The call changed status by itself. Nothing in the code does that."

**Impacto no negócio.** Ninguém confia no que vê: a tela mostra um status que nunca foi salvo.

> 🇺🇸 **Business impact.** Nobody trusts what they see: the screen shows a status that was never saved.

**Veja acontecer** / *see it happen*

```bash
npm run next -- 2.2
```

Mudar a **cópia** mudou a chamada de verdade.

> 🇺🇸 Changing the **copy** changed the real call.

**Comece por** / *start at:* [`src/domain/call.ts`](../src/domain/call.ts)

**Dica 1.** `toSnapshot()` devolve uma foto ou a própria chamada? E `restore()` guarda uma cópia ou o objeto de quem chamou?

> 🇺🇸 **Hint 1.** Does `toSnapshot()` return a photo or the call itself? And does `restore()` keep a copy or the caller's own object?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

`{ ...objeto }` cria um objeto novo com os mesmos valores. São dois lugares.

> 🇺🇸 `{ ...object }` creates a new object with the same values. There are two places.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

Em JavaScript, objetos passam por **referência**: devolver `this.state` é entregar a chave de casa. `private` protege o nome, não o objeto. Copiar na entrada e na saída é o que garante o encapsulamento. A cópia com `...` é rasa: aqui basta, porque todos os campos são valores simples.

> 🇺🇸 In JavaScript, objects are passed by **reference**: returning `this.state` is handing over the house key. `private` protects the name, not the object. Copying on the way in and out is what guarantees encapsulation. The `...` copy is shallow: enough here, because every field is a simple value.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"O private do TypeScript não bastava, porque a referência vazava. Copio na fronteira. É barato aqui, e com objetos aninhados eu precisaria de cópia profunda ou imutabilidade."

> 🇺🇸 "TypeScript's private was not enough, because the reference leaked. I copy at the boundary. It is cheap here, and with nested objects I would need a deep copy or immutability."
</details>

**Pronto quando** `npm run next -- 2.2` ficar verde. / *Done when it is green.*

---

## ⭐ Chamado 2.3: A planilha do cliente é toda recusada

> 💬 "Meus telefones estão como (11) 99999-0000. O sistema recusou todos."
>
> 🇺🇸 **Ticket 2.3: The customer's spreadsheet is fully rejected.** "My phones look like (11) 99999-0000. The system refused them all."

**Impacto no negócio.** O cliente comprou o sistema para usar a lista que já tem. Se ela não entra, ele cancela. E o mesmo telefone escrito de dois jeitos vira duas pessoas, que recebem o dobro de ligações.

> 🇺🇸 **Business impact.** The customer bought the system to use the list they already have. If it does not get in, they cancel. And the same phone written in two ways becomes two people, who get twice the calls.

**Veja acontecer** / *see it happen*

```bash
npm run dev:memory     # terminal 1
curl -X POST localhost:3000/campaigns -H 'content-type: text/csv' --data-binary @data/planilha-do-cliente.csv
```

A resposta é `{"imported":0,"rejected":5}`. Só a última linha deveria ser recusada.

> 🇺🇸 The answer is `{"imported":0,"rejected":5}`. Only the last line should be refused.

**Comece por** / *start at:* [`src/domain/phone-number.ts`](../src/domain/phone-number.ts)

**Dica 1.** **Esta é a peça para escrever do zero:** o corpo de `tryParse`. Escreva as regras em português antes do código. O que é só enfeite? O que muda o número?

> 🇺🇸 **Hint 1.** **This is the piece to write from scratch:** the body of `tryParse`. Write the rules in words before the code. What is only decoration? What changes the number?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

1. tire espaço, ponto, traço e parênteses com `replace(/[\s().-]/g, '')`; 2. se sobrou algo que não é dígito (fora um `+` no começo), é inválido; 3. com `+`: de 8 a 15 dígitos, e pronto; 4. de 3 a 5 dígitos: ramal, fica igual; 5. 10 ou 11 dígitos: DDD e número, falta o `+55`; 6. 12 ou 13 começando com `55`: falta só o `+`; 7. o resto é inválido.

> 🇺🇸 1. remove spaces, dots, dashes and parentheses with `replace(/[\s().-]/g, '')`; 2. if anything but digits is left (except a leading `+`), it is invalid; 3. with `+`: 8 to 15 digits, done; 4. 3 to 5 digits: an extension, unchanged; 5. 10 or 11 digits: area code and number, `+55` is missing; 6. 12 or 13 starting with `55`: only the `+` is missing; 7. anything else is invalid.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

Um telefone não é "uma string qualquer": ele tem formato e regra. Quando o conceito ganha uma classe, a regra mora em **um** lugar, e a API e a importação ganham a novidade sem mudar nenhuma linha. Isso é um **Value Object**: sem id, imutável, igual pelo valor.

> 🇺🇸 A phone number is not "just a string": it has a format and a rule. When the concept gets a class, the rule lives in **one** place, and the API and the import get the news without changing a line. That is a **Value Object**: no id, immutable, equal by value.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Normalizo na entrada, para o banco ter um formato só. Assim a busca e o bloqueio por número funcionam. Não usei uma biblioteca porque o caso é pequeno; para números do mundo todo, usaria a libphonenumber."

> 🇺🇸 "I normalize on the way in, so the database has a single format. Then searching and blocking by number work. I did not use a library because the case is small; for numbers worldwide, I would use libphonenumber."
</details>

**Pronto quando** `npm run next -- 2.3` ficar verde. / *Done when it is green.*

---

## ⭐ Chamado 2.4: Deu erro 500, tentei de novo, ligaram duas vezes

> 💬 "O Redis caiu por um minuto. As chamadas foram salvas, mas a API respondeu erro."
>
> 🇺🇸 **Ticket 2.4: Got a 500, tried again, they called twice.** "Redis was down for a minute. The calls were saved, but the API answered with an error."

**Impacto no negócio.** A pessoa recebe duas ligações pela mesma venda. E um problema no painel, que é acessório, para o que dá dinheiro.

> 🇺🇸 **Business impact.** The person gets two calls for the same sale. And a problem in the dashboard, an accessory, stops what makes money.

**Veja acontecer** / *see it happen*

```bash
npm run dev                         # terminal 1
docker compose stop redis           # terminal 2
curl -i -X POST localhost:3000/calls -H 'content-type: application/json' -d '{"from":"1000","to":"1101"}'
docker compose start redis          # não esqueça / do not forget
```

A resposta é 500, mas a chamada está no banco.

> 🇺🇸 The answer is 500, but the call is in the database.

**Comece por** / *start at:* [`src/domain/call-events.ts`](../src/domain/call-events.ts)

**Dica 1.** Em `publish`, o que acontece com os ouvintes seguintes quando um lança erro? E com quem publicou?

> 🇺🇸 **Hint 1.** In `publish`, what happens to the next listeners when one throws? And to whoever published?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

Ponha um `try/catch` em volta de **cada** ouvinte, com o `await` dentro. O construtor pode receber um `onError`, que por padrão usa `console.error`. Para não somar os tempos, chame todos com `Promise.all`.

> 🇺🇸 Put a `try/catch` around **each** listener, with the `await` inside. The constructor can receive an `onError` that uses `console.error` by default. To avoid adding up the times, call them all with `Promise.all`.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

No **Observer**, quem publica não conhece quem escuta, então não pode depender deles. A chamada já foi salva: é tarde para dizer "deu erro". O preço é real: com a fila fora do ar, essa chamada fica `queued` e ninguém disca. O conserto completo é o padrão **Outbox**: salvar o evento na mesma transação da chamada, e outro processo o entrega depois.

> 🇺🇸 In the **Observer** pattern, the publisher does not know the listeners, so it cannot depend on them. The call is already saved: it is too late to say "error". The price is real: with the queue down, this call stays `queued` and nobody dials it. The complete fix is the **Outbox** pattern: store the event in the same transaction as the call, and another process delivers it later.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Isolei os ouvintes, mas isso troca um erro visível por um silencioso. Por isso o próximo passo seria um Outbox para o evento que vai para a fila."

> 🇺🇸 "I isolated the listeners, but that trades a visible error for a silent one. That is why the next step would be an Outbox for the event that goes to the queue."
</details>

**Pronto quando** `npm run next -- 2.4` ficar verde. / *Done when it is green.*

---

## ⭐ Chamado 2.5: A atendente nova recebe todas as chamadas

> 💬 "A Carla começou hoje e não para um minuto. A Ana e o Bruno estão parados."
>
> 🇺🇸 **Ticket 2.5: The new agent gets every call.** "Carla started today and never stops. Ana and Bruno are idle."

**Impacto no negócio.** A atendente nova se esgota, os outros ficam parados, e os clientes esperam. Distribuir bem é uma das coisas que uma central vende.

> 🇺🇸 **Business impact.** The new agent burns out, the others are idle, and customers wait. Good distribution is one of the things a call center platform sells.

**Veja acontecer** / *see it happen*

```bash
npm run next -- 2.5
```

A estratégia `least-busy` escolhe quem atendeu **menos no total**. Quem chegou hoje tem zero, então recebe tudo até alcançar os outros. A estratégia `longest-idle` ainda não existe.

> 🇺🇸 The `least-busy` strategy picks whoever answered **fewer in total**. Whoever started today has zero, so they get everything until they catch up. The `longest-idle` strategy does not exist yet.

**Comece por** / *start at:* [`src/domain/agent-selector.ts`](../src/domain/agent-selector.ts)

**Dica 1.** O que é justo: quem atendeu menos na vida ou quem está **há mais tempo parado**? O dado já existe: `lastCallAt`. `null` quer dizer que ainda não atendeu ninguém.

> 🇺🇸 **Hint 1.** What is fair: whoever answered less in their life or whoever has been **idle the longest**? The data is there: `lastCallAt`. `null` means they have not taken a call yet.

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

Crie `LongestIdleSelector`, com a mesma interface, e registre `'longest-idle'` em `strategies`. Percorra a lista com `reduce` e guarde o de menor data; trate `null` como a menor de todas. Use `<`, e não `<=`, para o empate ficar com o primeiro.

> 🇺🇸 Create `LongestIdleSelector`, with the same interface, and register `'longest-idle'` in `strategies`. Go through the list with `reduce` and keep the smallest date; treat `null` as the smallest of all. Use `<`, not `<=`, so a tie keeps the first.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

Você somou um comportamento **sem editar** as outras estratégias nem o discador: isso é o **O** do SOLID. E `reduce` passa uma vez pela lista, O(n); ordenar custaria O(n log n) e, com `sort()`, ainda mudaria a lista de quem chamou.

> 🇺🇸 You added behavior **without editing** the other strategies or the dialer: that is the **O** in SOLID. And `reduce` goes through the list once, O(n); sorting would cost O(n log n) and `sort()` would also change the caller's list.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Cada forma de distribuir é uma classe com a mesma interface, escolhida por configuração. Assim cada cliente pode ter a sua. Hoje uso a hora em que a chamada foi criada; em produção usaria a hora em que ela terminou, e só entre atendentes disponíveis."

> 🇺🇸 "Each way of distributing is a class with the same interface, chosen by configuration. So each customer can have their own. Today I use the time the call was created; in production I would use the time it ended, and only among available agents."
</details>

**Pronto quando** `npm run next -- 2.5` ficar verde. / *Done when it is green.*

---

## Perguntas do CTO

Responda em voz alta antes de abrir. A fórmula: **definição curta, exemplo deste projeto, um trade-off.**

> 🇺🇸 **CTO questions.** Answer out loud before opening. The formula: **short definition, an example from this project, one trade-off.**

Responda em voz alta antes de abrir. A fórmula: **definição curta, exemplo deste projeto, um trade-off.**

> 🇺🇸 **CTO questions.** Answer out loud before opening. The formula: **short definition, an example from this project,
> one trade-off.**

<details><summary><b>1.</b> Explique SOLID com algo que você escreveu.<br><i>Explain SOLID with something you wrote.</i></summary>

🇧🇷 Não recite as cinco. Escolha duas e mostre: "No meu projeto a regra da chamada não conhece banco. O `CallService` recebe um `CallRepository` no construtor: isso é o D. Existe uma versão em memória e outra em PostgreSQL, e o **mesmo** conjunto de testes roda nas duas: isso é o L. O ganho foi trocar o banco sem mexer nas rotas."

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
