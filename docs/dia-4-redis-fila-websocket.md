# Dia 4: Redis, fila (Bull) e WebSocket

O dia mais importante. A central liga de verdade, em outro processo, e tudo pode falhar no meio: a operadora, a rede, o próprio discador. **Falha não é exceção, é rotina.**

> 🇺🇸 **Day 4: Redis, queue (Bull) and WebSocket.** The most important day. The call center really dials, in another process, and everything can fail in the middle: the telephony company, the network, the dialer itself. **Failure is not an exception, it is routine.**

## Como trabalhar hoje

1. **Leia** a parte "Leia primeiro", uns 20 minutos, com o código aberto.
2. **Abra um chamado por vez.** Veja o problema acontecer com seus olhos antes de mexer.
3. **Escreva sua hipótese** em uma frase: "acho que acontece porque ____". Só então olhe a dica.
4. **Conserte e rode** `npm run watch` até ficar verde. Repita o comando que mostrava o problema.
5. **Explique em voz alta**, como se fosse para o CTO, ou me chame no chat e explique para mim.

> 🇺🇸 **How to work today.** 1. **Read** the "read first" part, about 20 minutes, with the code open. 2. **One ticket at a time.** See the problem happen before touching anything. 3. **Write your guess** in one sentence: "I think it happens because ____". Only then read the hint. 4. **Fix it and run** `npm run watch` until it is green. Repeat the command that showed the problem. 5. **Explain it out loud**, as if to the CTO.

## A ideia do dia

**Bull ou BullMQ?** A vaga cita Bull. Aqui usamos o **BullMQ**, a versão atual do mesmo time. As ideias são as
mesmas: fila, worker, tentativas, backoff. Se perguntarem, diga exatamente isso.

**Por que uma fila?** `POST /calls` responde em milissegundos, e a ligação acontece depois, em outro processo. Se
chegarem 10 mil de uma vez, elas esperam a vez em vez de derrubar o sistema.

**Backoff exponencial:** espere 1 s, depois 2 s. Se a operadora está com problema, insistir rápido piora.

**Idempotência:** fazer duas vezes tem o mesmo efeito que fazer uma.

**WebSocket:** uma conexão que fica aberta. O servidor avisa o navegador na hora, sem ele perguntar.

> 🇺🇸 **Bull or BullMQ?** The job mentions Bull. Here we use **BullMQ**, the current version by the same team, with the same ideas. **Why a queue?** `POST /calls` answers in milliseconds and the call happens later, in another process. If 10,000 arrive at once, they wait their turn. **Exponential backoff:** wait 1 s, then 2 s; insisting fast makes it worse. **Idempotency:** doing it twice has the same effect as doing it once. **WebSocket:** a connection that stays open, so the server tells the browser right away.

**O mesmo Redis, quatro usos** / *the same Redis, four uses*

| Uso | Para quê | Se perder o dado |
|---|---|---|
| fila / *queue* | chamadas a discar | ruim: ninguém disca / *bad* |
| cache | resumo do painel | nada: recalcula / *nothing* |
| Pub/Sub | avisar todos os servidores | um aviso a menos na tela / *one event less* |
| lista / *list* | dividir trabalho entre leitores | depende / *it depends* |

## Leia primeiro (20 min)

Esta parte já funciona. Leia nesta ordem, só para entender o caminho. Não procure os erros ainda.

> 🇺🇸 **Read first (20 min).** This part already works. Read it in this order, just to understand the path. Do not hunt for the bugs yet.

| Arquivo | O que faz | What it does |
|---|---|---|
| [`src/worker.ts`](../src/worker.ts) | o processo do discador, com todas as peças ligadas | the dialer process, with all the pieces connected |
| [`src/dialer/dial-queue.ts`](../src/dialer/dial-queue.ts) | como a chamada entra na fila | how a call enters the queue |
| [`src/dialer/dial-processor.ts`](../src/dialer/dial-processor.ts) | o que acontece com cada job, passo a passo | what happens to each job, step by step |
| [`src/realtime/live-calls.ts`](../src/realtime/live-calls.ts) | do Redis até o navegador | from Redis to the browser |
| [`src/infra/summary-cache.ts`](../src/infra/summary-cache.ts) | o cache do resumo | the summary cache |

---

## ⭐ Chamado 4.1: O cliente foi atendido e o telefone tocou de novo

> 💬 "Já falei com vocês há um minuto. Por que estão me ligando?"
>
> 🇺🇸 **Ticket 4.1: The customer was helped and the phone rang again.** "I talked to you a minute ago. Why are you calling me?"

**Impacto no negócio.** Ligar para quem acabou de ser atendido faz a empresa parecer desorganizada, e gasta linha e atendente à toa.

> 🇺🇸 **Business impact.** Calling someone who was just helped makes the company look disorganized, and wastes a line and an agent.

**Veja acontecer** / *see it happen*

```bash
npm run next -- 4.1
```

O mesmo job chega duas vezes e a operadora é acionada duas vezes.

> 🇺🇸 The same job arrives twice and the telephony company is called twice.

**Comece por** / *start at:* [`src/dialer/dial-processor.ts`](../src/dialer/dial-processor.ts)

**Dica 1.** Leia o começo do processador. O que ele faz com uma chamada que já está `answered`?

> 🇺🇸 **Hint 1.** Read the beginning of the processor. What does it do with a call that is already `answered`?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

Se o status já é final (`answered` ou `failed`), devolva `'skipped'` antes de qualquer coisa.

> 🇺🇸 If the status is already final (`answered` or `failed`), return `'skipped'` before anything else.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

A fila entrega **pelo menos uma vez**. Se o discador cai depois de ligar e antes de confirmar, o job volta. Não dá para impedir, então o processador precisa ser **idempotente**: fazer de novo não muda nada. Repare também que o código velho usava `Call.restore` para fugir das regras da classe: um desvio desses costuma esconder um bug.

> 🇺🇸 The queue delivers **at least once**. If the dialer dies after calling and before confirming, the job comes back. You cannot prevent it, so the processor must be **idempotent**: doing it again changes nothing. Notice too that the old code used `Call.restore` to escape the rules of the class: a detour like that usually hides a bug.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Exatamente uma vez não existe entre dois sistemas. Aceito pelo menos uma vez e faço o processador idempotente, com o status no banco como fonte da verdade."

> 🇺🇸 "Exactly once does not exist between two systems. I accept at least once and make the processor idempotent, with the status in the database as the source of truth."
</details>

**Pronto quando** `npm run next -- 4.1` ficar verde. / *Done when it is green.*

---

## ⭐ Chamado 4.2: Chamadas ficam "na fila" para sempre

> 💬 "Tem chamada de ontem na fila. Ninguém disca, e ela também não falha."
>
> 🇺🇸 **Ticket 4.2: Calls stay "queued" forever.** "There is a call from yesterday in the queue. Nobody dials it, and it does not fail either."

**Impacto no negócio.** Contato que ninguém liga é venda perdida, e ninguém fica sabendo: não há erro em lugar nenhum.

> 🇺🇸 **Business impact.** A contact nobody calls is a lost sale, and nobody finds out: there is no error anywhere.

**Veja acontecer** / *see it happen*

```bash
npm run dev                 # terminal 1
npm run dev:worker          # terminal 2
npm run demo:call -- 20     # terminal 3
```

Algumas chamadas param em `na fila, tentativas: 2`. Na tela, elas ficam na primeira coluna.

> 🇺🇸 Some calls stop at `queued, attempts: 2`. On the screen, they stay in the first column.

**Comece por** / *start at:* [`src/dialer/dial-queue.ts`](../src/dialer/dial-queue.ts)

**Dica 1.** Quantas vezes a **fila** tenta? Quantas vezes a **regra** da chamada permite? Quem desiste primeiro?

> 🇺🇸 **Hint 1.** How many times does the **queue** try? How many times does the **rule** of the call allow? Who gives up first?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

`MAX_ATTEMPTS` já existe em `src/domain/call.ts`. Use-o em `attempts`, em vez de um número solto.

> 🇺🇸 `MAX_ATTEMPTS` already exists in `src/domain/call.ts`. Use it in `attempts`, instead of a loose number.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

O discador devolve a chamada para `queued` e lança erro para a fila tentar de novo. Mas a fila só aceita 2 tentativas: ela desiste, e a chamada espera por um job que não existe mais. A mesma regra escrita em **dois lugares** sempre se separa um dia.

> 🇺🇸 The dialer puts the call back to `queued` and throws so the queue tries again. But the queue only accepts 2 attempts: it gives up, and the call waits for a job that no longer exists. The same rule written in **two places** always drifts apart one day.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"O domínio dizia 3 e a fila dizia 2. Deixei o domínio mandar. E faria uma rotina que procura chamadas paradas na fila há mais de alguns minutos, porque outro bug pode causar o mesmo sintoma."

> 🇺🇸 "The domain said 3 and the queue said 2. I let the domain rule. And I would add a job that looks for calls stuck in the queue for more than a few minutes, because another bug may cause the same symptom."
</details>

**Pronto quando** `npm run next -- 4.2` ficar verde. / *Done when it is green.*

---

## ⭐ Chamado 4.3: O discador reinicia e passa do limite de tentativas

> 💬 "O limite é 3 ligações por pessoa. Uma recebeu 4 no dia do deploy."
>
> 🇺🇸 **Ticket 4.3: The dialer restarts and goes over the attempt limit.** "The limit is 3 calls per person. One got 4 on deploy day."

**Impacto no negócio.** O limite de tentativas é uma promessa ao consumidor. Passar dele em cada deploy é um problema com data marcada.

> 🇺🇸 **Business impact.** The attempt limit is a promise to the consumer. Going over it on every deploy is a problem with a set date.

**Veja acontecer** / *see it happen*

```bash
npm run next -- 4.3
```

A chamada estava em `dialing` com 3 tentativas quando o discador morreu. O job voltou e ele ligou pela quarta vez.

> 🇺🇸 The call was `dialing` with 3 attempts when the dialer died. The job came back and it called a fourth time.

**Comece por** / *start at:* [`src/dialer/dial-processor.ts`](../src/dialer/dial-processor.ts)

**Dica 1.** **Esta é a peça para escrever do zero:** o que fazer com uma chamada encontrada em `dialing`. Se alguém a deixou assim, o discador anterior morreu no meio. Existem dois finais possíveis. Quais?

> 🇺🇸 **Hint 1.** **This is the piece to write from scratch:** what to do with a call found in `dialing`. If someone left it like that, the previous dialer died in the middle. There are two possible endings. Which ones?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

Apague o `Call.restore`. Se `status` é `dialing`: ainda pode tentar (`canRetry`)? Use `call.requeue()` e siga. Não pode? `call.fail('worker_crash')`, salve, publique `call.failed` e devolva `'failed'`.

> 🇺🇸 Delete the `Call.restore`. If `status` is `dialing`: can it still try (`canRetry`)? Use `call.requeue()` and go on. It cannot? `call.fail('worker_crash')`, save, publish `call.failed` and return `'failed'`.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

O discador salva `dialing` **antes** de ligar, justamente para deixar uma pista se morrer no meio. Sem isso, a chamada pareceria nunca discada. E usar os métodos da classe faz a regra do limite valer também na recuperação.

> 🇺🇸 The dialer saves `dialing` **before** calling, precisely to leave a clue if it dies in the middle. Without it, the call would look like it was never dialed. And using the methods of the class makes the limit apply to the recovery too.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

**Esta é uma ótima história para a entrevista.** "Se o discador morre no meio, não sei se o cliente atendeu. Escolhi contar aquela tentativa e tentar de novo dentro do limite. A outra escolha seria nunca ligar de novo: perde vendas, mas nunca incomoda. É uma decisão do negócio, não do código."

> 🇺🇸 **This is a great story for the interview.** "If the dialer dies in the middle, I do not know whether the customer answered. I chose to count that attempt and try again within the limit. The other choice is to never call again: it loses sales but never annoys. It is a business decision, not a code one."
</details>

**Pronto quando** `npm run next -- 4.3` ficar verde. / *Done when it is green.*

---

## ⭐ Chamado 4.4: Dois painéis, dois números diferentes

> 💬 "Desde que subimos o segundo servidor, cada painel mostra só metade dos avisos."
>
> 🇺🇸 **Ticket 4.4: Two dashboards, two different numbers.** "Since we added the second server, each dashboard shows only half of the events."

**Impacto no negócio.** O supervisor decide pelo painel: tira gente do almoço, pausa a campanha. Com metade dos avisos, ele decide errado.

> 🇺🇸 **Business impact.** The supervisor decides by the dashboard: calls people back from lunch, pauses the campaign. With half of the events, they decide wrong.

**Veja acontecer** / *see it happen*

```bash
npm run dev                 # terminal 1: painel em / dashboard at :3000
npm run dev:api2            # terminal 2: painel em / dashboard at :3001
npm run dev:worker          # terminal 3
npm run demo:call -- 10     # terminal 4
```

Abra os dois endereços lado a lado. Cada painel mostra avisos diferentes.

> 🇺🇸 Open both addresses side by side. Each dashboard shows different events.

**Comece por** / *start at:* [`src/realtime/live-calls.ts`](../src/realtime/live-calls.ts)

**Dica 1.** `LPUSH` e `BRPOP` são de uma **lista**. Quando um servidor tira um item dela, o que sobra para o outro?

> 🇺🇸 **Hint 1.** `LPUSH` and `BRPOP` belong to a **list**. When one server takes an item out of it, what is left for the other?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

Use Pub/Sub: `redis.publish(CHANNEL, texto)` de um lado; do outro, `subscriber.on('message', (canal, texto) => ...)` e `await subscriber.subscribe(CHANNEL)`.

> 🇺🇸 Use Pub/Sub: `redis.publish(CHANNEL, text)` on one side; on the other, `subscriber.on('message', (channel, text) => ...)` and `await subscriber.subscribe(CHANNEL)`.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

Lista **divide** o trabalho: um item, um leitor. Pub/Sub **copia** o aviso: todos os inscritos recebem. O WebSocket é uma conexão presa a **um** servidor, então cada servidor precisa saber de tudo para avisar os seus navegadores. A conexão que assina fica só para isso.

> 🇺🇸 A list **splits** the work: one item, one reader. Pub/Sub **copies** the event: every subscriber gets it. A WebSocket is a connection tied to **one** server, so each server must know everything to tell its own browsers. The subscribing connection is used only for that.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Com um servidor só, o bug não aparece. Ele nasceu quando escalamos. Pub/Sub não guarda mensagens: se o painel cair, ele busca o estado atual pela API ao reconectar. Se não pudesse perder nada, eu usaria Redis Streams."

> 🇺🇸 "With a single server the bug does not show up. It was born when we scaled. Pub/Sub does not store messages: if the dashboard goes down, it asks the API for the current state when it reconnects. If nothing could be lost, I would use Redis Streams."
</details>

**Pronto quando** `npm run next -- 4.4` ficar verde. / *Done when it is green.*

---

## Chamado 4.5: O painel mostra números velhos e cai com o Redis

> 💬 "O resumo está parado desde ontem. E quando o Redis cai, a tela inteira cai."
>
> 🇺🇸 **Ticket 4.5: The dashboard shows old numbers and goes down with Redis.** "The summary has not moved since yesterday. And when Redis goes down, the whole screen does."

**Impacto no negócio.** O gerente decide com números de ontem. E um acessório (o cache) derruba o principal.

> 🇺🇸 **Business impact.** The manager decides with yesterday's numbers. And an accessory (the cache) takes down the main thing.

**Veja acontecer** / *see it happen*

```bash
npm run next -- 4.5
```

A chave fica no Redis sem prazo de validade, e um erro do Redis vira erro da tela.

> 🇺🇸 The key stays in Redis with no expiration, and a Redis error becomes a screen error.

**Comece por** / *start at:* [`src/infra/summary-cache.ts`](../src/infra/summary-cache.ts)

**Dica 1.** São dois problemas. Se um `invalidate` se perder, quando o número velho sai do cache? E se o `get` rejeitar?

> 🇺🇸 **Hint 1.** There are two problems. If an `invalidate` is lost, when does the old number leave the cache? And what if `get` rejects?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

`set(chave, valor, 'EX', this.ttlSeconds)` resolve o primeiro. `.catch(() => null)` no `get` e no `set` resolve o segundo: Redis fora do ar é igual a "não achei".

> 🇺🇸 `set(key, value, 'EX', this.ttlSeconds)` solves the first. `.catch(() => null)` on `get` and `set` solves the second: Redis down is the same as "not found".
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

Este padrão é o **cache-aside**: olha no cache, senão busca no banco e guarda. O TTL é a rede de segurança: limita por quanto tempo um dado pode estar errado, mesmo quando todo o resto falha. E o cache é uma otimização: sem ele, o sistema fica mais lento, não quebrado.

> 🇺🇸 This pattern is **cache-aside**: look in the cache, otherwise fetch from the database and store it. The TTL is the safety net: it limits how long data can be wrong, even when everything else fails. And the cache is an optimization: without it, the system is slower, not broken.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Invalido nos eventos e deixo um TTL curto como garantia. Com o Redis fora, vou ao banco. O risco é todo mundo ir junto ao banco nessa hora; com muito volume, eu usaria um limite."

> 🇺🇸 "I invalidate on events and keep a short TTL as a guarantee. With Redis down, I go to the database. The risk is everyone going to the database at once; with high volume, I would add a limit."
</details>

**Pronto quando** `npm run next -- 4.5` ficar verde. / *Done when it is green.*

---

## Chamado 4.6: Recusei a ligação e ligaram mais duas vezes

> 💬 "Apertei "recusar". Isso não quer dizer "ligue de novo em um segundo"."
>
> 🇺🇸 **Ticket 4.6: I declined the call and they called twice more.** "I pressed "decline". That does not mean "call again in one second"."

**Impacto no negócio.** Insistir com quem recusou é o caminho mais curto para um bloqueio e uma reclamação.

> 🇺🇸 **Business impact.** Insisting with someone who declined is the shortest path to a block and a complaint.

**Veja acontecer** / *see it happen*

```bash
npm run next -- 4.6
```

A operadora devolve o código SIP 603, e o sistema trata como defeito da linha: tenta de novo.

> 🇺🇸 The telephony company returns SIP code 603, and the system treats it as a line failure: it tries again.

**Comece por** / *start at:* [`src/infra/legacy-trunk-adapter.ts`](../src/infra/legacy-trunk-adapter.ts), [`src/dialer/dial-processor.ts`](../src/dialer/dial-processor.ts)

**Dica 1.** São dois lugares: quem **traduz** o código da operadora e quem **decide** se vale tentar de novo. O tipo `DialResult` já conhece `'declined'`.

> 🇺🇸 **Hint 1.** There are two places: who **translates** the company's code and who **decides** whether to try again. The `DialResult` type already knows `'declined'`.

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

Um `case 603` no adapter. No processador, a condição para tentar de novo ganha `&& result.reason !== 'declined'`.

> 🇺🇸 A `case 603` in the adapter. In the processor, the retry condition gets `&& result.reason !== 'declined'`.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

Nem toda falha é igual. Ocupado e sem resposta são **temporárias**: tentar de novo ajuda. Recusada é **definitiva**: tentar de novo piora. O `default` do adapter escondia isso. E o adapter é uma **camada anticorrupção**: o número 603 fica nele, e o domínio só conhece a palavra `declined`.

> 🇺🇸 Not every failure is the same. Busy and no answer are **temporary**: trying again helps. Declined is **permanent**: trying again makes it worse. The adapter's `default` was hiding that. And the adapter is an **anti-corruption layer**: the number 603 stays in it, and the domain only knows the word `declined`.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Separo erro temporário de definitivo antes de configurar retry. Aqui, 603 vai direto para falha. O próximo passo seria uma lista de quem pediu para não ser contatado."

> 🇺🇸 "I separate temporary from permanent errors before setting up retries. Here, 603 goes straight to failure. The next step would be a list of people who asked not to be contacted."
</details>

**Pronto quando** `npm run next -- 4.6` ficar verde. / *Done when it is green.*

---

## Chamado 4.7: O discador leva 10 segundos para desligar

> 💬 "O deploy fica esperando e, no fim, mata o processo."
>
> 🇺🇸 **Ticket 4.7: The dialer takes 10 seconds to shut down.** "The deploy keeps waiting and, in the end, kills the process."

**Impacto no negócio.** Cada deploy demora mais, e a plataforma pode matar o discador no meio de uma ligação.

> 🇺🇸 **Business impact.** Every deploy takes longer, and the platform may kill the dialer in the middle of a call.

**Veja acontecer** / *see it happen*

```bash
npm run dev:worker     # terminal 1 (com a API ligada / with the API on)
npm run demo:call      # terminal 2; depois, Ctrl+C no discador / then Ctrl+C on the dialer
```

A ligação levou menos de um segundo, mas o processo demora até 10 para sair.

> 🇺🇸 The call took less than a second, but the process takes up to 10 to leave.

**Comece por** / *start at:* [`src/dialer/with-timeout.ts`](../src/dialer/with-timeout.ts)

**Dica 1.** `Promise.race` devolve o primeiro resultado. O que acontece com o perdedor?

> 🇺🇸 **Hint 1.** `Promise.race` returns the first result. What happens to the loser?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

Guarde o retorno do `setTimeout` e chame `clearTimeout` em um `finally`.

> 🇺🇸 Keep what `setTimeout` returns and call `clearTimeout` in a `finally`.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

`Promise.race` não cancela ninguém: o timer de 10 segundos continua marcado, e o Node não sai enquanto existe um timer ativo. Com milhares de chamadas, são milhares de timers na memória. O contrário também vale: se o tempo estourar, a **ligação** continua na operadora. Para cancelar de verdade, ela precisaria aceitar um `AbortSignal`.

> 🇺🇸 `Promise.race` cancels nobody: the 10-second timer is still scheduled, and Node does not exit while a timer is active. With thousands of calls, that is thousands of timers in memory. The opposite is also true: if the time runs out, the **call** goes on at the telephony company. To really cancel it, it would need to accept an `AbortSignal`.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"No desligamento paro de pegar jobs, espero os que estão no meio e fecho as conexões. O que atrasava era um timer esquecido, e não a ligação."

> 🇺🇸 "On shutdown I stop taking jobs, wait for the ones in progress and close the connections. What delayed it was a forgotten timer, not the call."
</details>

**Pronto quando** `npm run next -- 4.7` ficar verde. / *Done when it is green.*

---

## Perguntas do CTO

Responda em voz alta antes de abrir. A fórmula: **definição curta, exemplo deste projeto, um trade-off.**

> 🇺🇸 **CTO questions.** Answer out loud before opening. The formula: **short definition, an example from this project, one trade-off.**

Responda em voz alta antes de abrir. A fórmula: **definição curta, exemplo deste projeto, um trade-off.**

> 🇺🇸 **CTO questions.** Answer out loud before opening. The formula: **short definition, an example from this project,
> one trade-off.**

<details><summary><b>1.</b> Como garantir que o cliente não receba duas ligações?<br><i>How do you guarantee the customer does not get two calls?</i></summary>

🇧🇷 Em camadas. O id da chamada é o `jobId`, então enfileirar duas vezes cria um job só. O worker confere o status no banco antes de discar. E salvo `dialing` **antes** de ligar. Sobra uma janela pequena: se o worker morrer depois de discar e antes de salvar `answered`, não há como saber se tocou. Aí é escolha de negócio: repetir ou marcar para revisão. "Exatamente uma vez" com um sistema externo só existe se ele aceitar uma chave de idempotência.

🇺🇸 In layers: the call id is the job id, the worker checks the status first, and I save `dialing` before dialing. A small window remains if the worker dies after dialing. "Exactly once" with an external system needs an idempotency key on their side.
</details>

<details><summary><b>2.</b> A chamada foi salva no Postgres, mas o Redis caiu. E aí?<br><i>The call is saved in PostgreSQL, but Redis is down. What happens?</i></summary>

🇧🇷 É o problema da **escrita dupla**: dois sistemas sem uma transação em comum. A chamada fica `queued` no banco, mas ninguém disca. Solução simples: uma rotina que procura `queued` antigas e enfileira de novo; como o `jobId` é o mesmo, repetir é seguro. Solução mais forte: **Outbox**. No projeto isso ainda não está feito, e é a primeira melhoria que eu faria.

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

**WebSocket**

<details><summary><b>1.</b> WebSocket, SSE ou polling?<br><i>WebSocket, SSE or polling?</i></summary>

🇧🇷 Polling: o navegador pergunta de tempos em tempos; simples, serve para o que muda pouco. SSE: só o servidor fala, por HTTP comum, e o navegador reconecta sozinho. WebSocket: os dois falam, com pouca demora; a reconexão é por minha conta. Um painel que só mostra poderia usar SSE. A tela do atendente, que também manda ações, pede WebSocket.

🇺🇸 Polling is simple and fine for slow changes. SSE is server to browser only, and reconnects by itself. WebSocket goes both ways, but I handle reconnection. A read-only dashboard could use SSE.
</details>

<details><summary><b>2.</b> Agora são 3 servidores. O que quebra?<br><i>You now have 3 API servers. What breaks?</i></summary>

🇧🇷 Cada servidor só conhece os próprios clientes. Por isso o evento passa pelo Redis Pub/Sub e cada um repassa aos seus. O balanceador precisa aceitar o upgrade da conexão. E no deploy todos reconectam juntos, então o cliente espera um tempo crescente, com variação aleatória.

🇺🇸 Each server only knows its own clients, so events go through Redis Pub/Sub. The load balancer must support the upgrade, and clients reconnect with backoff and some randomness.
</details>

<details><summary><b>3.</b> O navegador perdeu a conexão por 10 segundos.<br><i>The browser lost the connection for 10 seconds.</i></summary>

🇧🇷 Os eventos desse intervalo se perderam. Ao reconectar, a tela busca o estado atual pela API e só depois segue pelos eventos. O evento é um aviso; a verdade está no PostgreSQL. A tela do projeto reconecta, mas ainda não busca esse estado.

🇺🇸 Those events are gone. On reconnect, load the current state from the API, then follow the events. The truth is in PostgreSQL. My demo page reconnects but does not do that yet.
</details>

## Palavras do dia

`dialer` discador · `to enqueue` enfileirar · `busy` ocupado · `to give up` desistir · `stalled` parado ·
`to deliver` entregar · `at least once` pelo menos uma vez · `source of truth` fonte da verdade ·
`to crash` cair · `to expire` expirar · `summary` resumo
