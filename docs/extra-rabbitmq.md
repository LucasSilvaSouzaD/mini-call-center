# Extra: RabbitMQ, avisar outros sistemas

Só depois dos ⭐. A chamada acabou: a **cobrança** precisa saber, e os **relatórios** também. São sistemas separados, talvez em outra linguagem.

> 🇺🇸 **Extra: RabbitMQ, telling other systems.** Only after the ⭐. The call ended: **billing** needs to know, and so do **reports**. They are separate systems, maybe in another language.

## A ideia do dia

```
discador ─▶ exchange "calls" ─┬─ call.answered ─▶ fila da cobrança / billing queue
                              └─ call.*        ─▶ fila dos relatórios / reports queue
```

**Exchange** recebe a mensagem e decide para quais filas ela vai. **Ack** é o "terminei, pode apagar". **Dead letter**
é a fila de quem falhou, para alguém olhar depois.

> 🇺🇸 The **exchange** receives the message and decides which queues get it. **Ack** means "I am done, you may delete it". The **dead letter** queue holds what failed, for someone to look at later.

| | Bull | RabbitMQ |
|---|---|---|
| ideia / *idea* | uma **tarefa** para um worker / *a task for one worker* | um **fato** que vários querem saber / *a fact many want to know* |
| onde vive / *where* | biblioteca Node, no Redis / *Node library on Redis* | servidor próprio, qualquer linguagem / *own server, any language* |

## Leia primeiro (20 min)

Esta parte já funciona. Leia nesta ordem, só para entender o caminho. Não procure os erros ainda.

> 🇺🇸 **Read first (20 min).** This part already works. Read it in this order, just to understand the path. Do not hunt for the bugs yet.

| Arquivo | O que faz | What it does |
|---|---|---|
| [`src/messaging/call-finished.ts`](../src/messaging/call-finished.ts) | publicar e escutar | publish and listen |
| [`scripts/demo-rabbit.ts`](../scripts/demo-rabbit.ts) | um evento, dois leitores | one event, two readers |

---

## Chamado B: A cobrança perde chamadas

> 💬 "O sistema de cobrança caiu por 5 minutos e as chamadas desse período nunca foram cobradas."
>
> 🇺🇸 **Ticket B: Billing loses calls.** "The billing system was down for 5 minutes and the calls of that period were never charged."

**Impacto no negócio.** A empresa trabalhou e não recebeu. Ninguém percebe até fechar o mês.

> 🇺🇸 **Business impact.** The company worked and did not get paid. Nobody notices until the end of the month.

**Veja acontecer** / *see it happen*

```bash
npm run infra:extras
npm run next -- B
npm run demo:rabbit    # um evento, dois leitores / one event, two readers
```

A cobrança deu erro, e a mensagem sumiu.

> 🇺🇸 Billing failed, and the message vanished.

**Comece por** / *start at:* [`src/messaging/call-finished.ts`](../src/messaging/call-finished.ts)

**Dica 1.** `ack` quer dizer "terminei, pode apagar". Em que momento o código diz isso?

> 🇺🇸 **Hint 1.** `ack` means "I am done, you may delete it". At what moment does the code say that?

<details><summary><b>Dica 2, quase a resposta</b> <i>Hint 2, almost the answer</i></summary>

Chame o `handler` primeiro, dentro de um `try`. Deu certo: `channel.ack(message)`. Deu errado: `channel.nack(message, false, false)`, que manda para a fila de falhas em vez de repetir para sempre.

> 🇺🇸 Call the `handler` first, inside a `try`. It worked: `channel.ack(message)`. It failed: `channel.nack(message, false, false)`, which sends it to the dead queue instead of repeating forever.
</details>

<details><summary><b>Por que acontece (abra depois de resolver)</b> <i>Why it happens</i></summary>

Confirmar antes é entregar **no máximo uma vez**: se o processo cai, a mensagem se perde. Confirmar depois é **pelo menos uma vez**: ela pode repetir, e por isso a cobrança precisa ser idempotente. Para dinheiro, repetir e ignorar é melhor do que perder.

> 🇺🇸 Confirming first is delivering **at most once**: if the process dies, the message is lost. Confirming after is **at least once**: it may repeat, so billing must be idempotent. For money, repeating and ignoring is better than losing.
</details>

<details><summary><b>Como contar ao CTO</b> <i>How to tell the CTO</i></summary>

"Dou ack só depois de processar, e o que falha vai para uma dead letter queue com alerta. O Bull distribui trabalho para um worker; o RabbitMQ avisa vários sistemas do mesmo fato."

> 🇺🇸 "I ack only after processing, and what fails goes to a dead letter queue with an alert. Bull hands work to one worker; RabbitMQ tells several systems about the same fact."
</details>

**Pronto quando** `npm run next -- B` ficar verde. / *Done when it is green.*

---

## Perguntas do CTO

Responda em voz alta antes de abrir. A fórmula: **definição curta, exemplo deste projeto, um trade-off.**

> 🇺🇸 **CTO questions.** Answer out loud before opening. The formula: **short definition, an example from this project, one trade-off.**

<details><summary><b>4.</b> Precisa de Bull e RabbitMQ juntos?<br><i>Do you need Bull and RabbitMQ together?</i></summary>

🇧🇷 Na maioria dos sistemas, não: cada um é mais uma peça para operar, e o RabbitMQ também faz filas de tarefas. Aqui usei os dois para aprender a diferença. Em um sistema real eu começaria com o que o time já opera e só somaria outro com um motivo claro, como vários serviços interessados no mesmo evento.

🇺🇸 Usually not: each one is one more thing to operate, and RabbitMQ can also handle tasks. I used both to learn the difference. In a real system I start with what the team already runs.
</details>

<details><summary><b>5.</b> A mesma mensagem chega duas vezes.<br><i>The same message arrives twice.</i></summary>

🇧🇷 Vai acontecer: se o processo morre depois de trabalhar e antes do ack, a mensagem volta. A cobrança guarda o id da chamada com uma restrição `UNIQUE` no banco; a segunda vez não muda nada. É a mesma idempotência do Bull.

🇺🇸 It will happen if the process dies between the work and the ack. Billing stores the call id with a `UNIQUE` constraint, so the second time changes nothing.
</details>
