# Extras: painel ao vivo e avisos para outros sistemas

Duas peças pequenas, para depois das ⭐ do Dia 4. Atrasou? Leia só as perguntas do fim.

> 🇺🇸 **Extras: live dashboard and announcements to other systems.** Two small pieces, for after the ⭐ of Day 4.
> Late? Read only the questions at the end.

## A. Painel ao vivo, com WebSocket

**O que é na central:** o gerente abre uma página e vê as chamadas sendo atendidas, sem recarregar.

**HTTP:** o navegador pergunta, o servidor responde, fim. **WebSocket:** a conexão fica aberta e o servidor pode
falar primeiro.

**A pegadinha:** quem sabe que a chamada foi atendida é o discador, mas os navegadores estão ligados em *outro*
processo. O Redis Pub/Sub faz a ponte.

> 🇺🇸 *In the call center:* the manager opens a page and sees calls being answered, without reloading. **HTTP:** the
> browser asks, the server answers, the end. **WebSocket:** the connection stays open and the server can speak first.
> **The catch:** the dialer knows the call was answered, but the browsers are connected to *another* process. Redis
> Pub/Sub is the bridge.

```
discador ─▶ Redis Pub/Sub ─┬▶ servidor 1 ─▶ navegadores
 (dialer)                  └▶ servidor 2 ─▶ navegadores (browsers)
```

**Onde:** `src/realtime/live-calls.ts`. **Rode:** `npm run extra:ws` (com `npm run infra:up`).

1. **A.1** `LiveCalls`: enviar cada evento a todos os navegadores ligados.
2. **A.2** `publishCallEvent` e `onCallEvent`: levar o evento do discador até o servidor.

**Dicas:** os clientes ligados ficam em `sockets.clients`. Ponha um ouvinte de `'error'` em cada cliente: sem ele,
uma conexão quebrada pode derrubar o processo.

> 🇺🇸 1. **A.1** `LiveCalls`: send each event to every connected browser. 2. **A.2** `publishCallEvent` and
> `onCallEvent`: take the event from the dialer to the server. *Hints:* the connected clients are in
> `sockets.clients`. Add an `'error'` listener to each client: without it, one broken connection can crash the process.

**Veja ao vivo.** Em `src/worker.ts`, acrescente o import e uma linha dentro do `for` que já existe:

> 🇺🇸 **See it live.** In `src/worker.ts`, add the import and one line inside the existing `for`:

```ts
import { publishCallEvent } from './realtime/live-calls.js';

events.on(type, (event) => publishCallEvent(redis, event));
```

Ligue `npm run dev`, `npm run dev:worker` e `npm run demo:live`, abra <http://localhost:3001> e rode
`npm run demo:call -- 10`.

> 🇺🇸 Start `npm run dev`, `npm run dev:worker` and `npm run demo:live`, open that address and run
> `npm run demo:call -- 10`.

**Quebre:** pare o `demo:live`, crie duas chamadas e ligue de novo. A página reconecta, mas as duas não aparecem:
o Pub/Sub não guarda mensagens.

> 🇺🇸 **Break it:** stop `demo:live`, create two calls and start it again. The page reconnects, but the two are not
> there: Pub/Sub does not keep messages.

---

## B. Chamada encerrada, com RabbitMQ

**O que é na central:** a chamada terminou. A **cobrança** quer saber para cobrar, e os **relatórios** para contar.
Quem avisa não precisa conhecer nenhum dos dois.

> 🇺🇸 *In the call center:* the call ended. **Billing** wants to know, to charge, and **reports**, to count. Whoever
> announces it does not need to know either of them.

| | Bull | RabbitMQ |
|---|---|---|
| A ideia | "**faça** isto": uma tarefa | "isto **aconteceu**": um evento |
| Quem recebe | um worker | todas as filas interessadas |
| Aqui | ligar para o cliente | avisar que a chamada acabou |
| Já vem pronto | nova tentativa, backoff, atraso | rotas, várias linguagens |

> 🇺🇸 **Bull:** "**do** this", a task for one worker. **RabbitMQ:** "this **happened**", an event for every interested
> queue. RabbitMQ can handle tasks too; here we use what Bull does not do.

```
aviso ─▶ exchange "calls" ─┬─ call.answered ─▶ fila da cobrança / billing
                           └─ call.* ────────▶ fila de relatórios / reports
                                                  └ falhou / failed ▶ reports.dead
```

- **Exchange:** recebe e distribui. / *receives and distributes*
- **Binding:** "esta fila quer `call.*`". / *"this queue wants `call.*`"*
- **Ack:** "terminei, pode apagar". Sem ele, a mensagem volta. / *"done, delete it"; without it the message returns*
- **Fila de falhas:** onde ficam as mensagens que deram erro. / *dead queue: where failed messages wait*

**Onde:** `src/messaging/call-finished.ts`

```bash
npm run infra:extras     # liga o RabbitMQ / starts RabbitMQ
npm run extra:rabbit     # os testes / the tests
npm run demo:rabbit      # um evento, dois leitores / one event, two readers
```

Abra o painel em <http://localhost:15674> (guest / guest) e ache o seu exchange e as suas filas.

> 🇺🇸 Open the panel at that address (guest / guest) and find your exchange and your queues.

**Quebre:** dê o `ack` *antes* do handler. Quais testes falham? O que o cliente perdeu?

> 🇺🇸 **Break it:** call `ack` *before* the handler. Which tests fail? What did the customer lose?

## Perguntas do CTO

Responda em voz alta antes de abrir. A fórmula: **definição curta, exemplo deste projeto, um trade-off.**

> 🇺🇸 **CTO questions.** Answer out loud before opening. The formula: **short definition, an example from this project,
> one trade-off.**

<details><summary><b>1.</b> WebSocket, SSE ou polling?<br><i>WebSocket, SSE or polling?</i></summary>

🇧🇷 Polling: o navegador pergunta de tempos em tempos; simples, serve para o que muda pouco. SSE: só o servidor fala, por HTTP comum, e o navegador reconecta sozinho. WebSocket: os dois falam, com pouca demora; a reconexão é por minha conta. Um painel que só mostra poderia usar SSE. A tela do atendente, que também manda ações, pede WebSocket.

🇺🇸 Polling is simple and fine for slow changes. SSE is server to browser only, and reconnects by itself. WebSocket goes both ways, but I handle reconnection. A read-only dashboard could use SSE.
</details>

<details><summary><b>2.</b> Agora são 3 servidores. O que quebra?<br><i>You now have 3 API servers. What breaks?</i></summary>

🇧🇷 Cada servidor só conhece os próprios clientes. Por isso o evento passa pelo Redis Pub/Sub e cada um repassa aos seus. O balanceador precisa aceitar o upgrade da conexão. E no deploy todos reconectam juntos, então o cliente espera um tempo crescente, com variação aleatória.

🇺🇸 Each server only knows its own clients, so events go through Redis Pub/Sub. The load balancer must support the upgrade, and clients reconnect with backoff and some randomness.
</details>

<details><summary><b>3.</b> O navegador perdeu a conexão por 10 segundos.<br><i>The browser lost the connection for 10 seconds.</i></summary>

🇧🇷 Os eventos desse intervalo se perderam. Ao reconectar, a tela busca o estado atual pela API e só depois segue pelos eventos. O evento é um aviso; a verdade está no PostgreSQL. Minha página de demonstração reconecta, mas ainda não busca esse estado.

🇺🇸 Those events are gone. On reconnect, load the current state from the API, then follow the events. The truth is in PostgreSQL. My demo page reconnects but does not do that yet.
</details>

<details><summary><b>4.</b> Precisa de Bull e RabbitMQ juntos?<br><i>Do you need Bull and RabbitMQ together?</i></summary>

🇧🇷 Na maioria dos sistemas, não: cada um é mais uma peça para operar, e o RabbitMQ também faz filas de tarefas. Aqui usei os dois para aprender a diferença. Em um sistema real eu começaria com o que o time já opera e só somaria outro com um motivo claro, como vários serviços interessados no mesmo evento.

🇺🇸 Usually not: each one is one more thing to operate, and RabbitMQ can also handle tasks. I used both to learn the difference. In a real system I start with what the team already runs.
</details>

<details><summary><b>5.</b> A mesma mensagem chega duas vezes.<br><i>The same message arrives twice.</i></summary>

🇧🇷 Vai acontecer: se o processo morre depois de trabalhar e antes do ack, a mensagem volta. A cobrança guarda o id da chamada com uma restrição `UNIQUE` no banco; a segunda vez não muda nada. É a mesma idempotência do Bull.

🇺🇸 It will happen if the process dies between the work and the ack. Billing stores the call id with a `UNIQUE` constraint, so the second time changes nothing.
</details>

## Palavras

`broadcast` enviar para todos · `to bind` associar · `routing key` chave de rota · `dead letter` mensagem que falhou ·
`to acknowledge (ack)` confirmar · `billing` cobrança · `bridge` ponte · `durable` que sobrevive a reinício
