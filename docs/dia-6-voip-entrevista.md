# Dia 6: explicar em voz alta

Hoje não tem código novo. Os problemas estão resolvidos; falta você contar essa história bem. Releia antes
[o negócio](0-o-negocio.md).

> 🇺🇸 **Day 6: explain it out loud.** No new code today. The problems are solved; now you need to tell their story well.

## VoIP em dez minutos

Uma chamada tem duas partes: **sinalização** (tocar, atender, desligar) e **mídia** (a voz).

> 🇺🇸 A call has two parts: **signaling** (ring, answer, hang up) and **media** (the voice).

| Palavra | O que é | What it is |
|---|---|---|
| **SIP** | combina a chamada: `INVITE`, `180 Ringing`, `200 OK`, `BYE`. Parece HTTP | starts and ends the call. Looks like HTTP |
| **RTP** | leva a voz em pacotes pequenos, quase sempre por UDP | carries the voice in small packets, usually over UDP |
| **WebRTC** | voz direto no navegador, sempre criptografada | voice in the browser, always encrypted |
| **Codec** | comprime a voz: G.711, Opus | compresses the voice |
| **Tronco** | a ligação entre a empresa e a operadora | *trunk*: the line to the telephony company |
| **PBX** | a central: ramais, filas, transferências. Asterisk é um famoso | the switchboard |
| **URA** | "digite 1 para vendas" | *IVR*: "press 1 for sales" |
| **CDR** | o registro de cada chamada | the record of each call |

| Problema | O que é | O que a pessoa ouve | In English |
|---|---|---|---|
| **Latência** | tempo até chegar; bom abaixo de uns 150 ms em cada direção | um fala por cima do outro | time to arrive |
| **Jitter** | a latência varia. Um buffer resolve, mas soma atraso | voz picotada | latency that changes |
| **Perda** | pacotes que não chegam | falhas na voz | packets that never arrive |

O relatório do chamado 1.2 calcula exatamente o jitter.

> 🇺🇸 The report in ticket 1.2 calculates exactly the jitter.

**Por que UDP?** Na voz, atrasado é pior que perdido. O TCP pararia para reenviar, e a conversa travaria.

> 🇺🇸 **Why UDP?** For voice, late is worse than lost. TCP would stop to send it again.

**Seja honesto:** "Conheço os conceitos e fiz uma simulação. Ainda não operei VoIP em produção." Passa mais
confiança que fingir.

> 🇺🇸 **Be honest:** "I know the concepts and built a simulation. I have not operated VoIP in production." It builds
> more trust than pretending.

<details><summary><b>Pergunta:</b> desenhe um discador para 1 milhão de contatos.<br><i>Design a dialer for 1 million contacts.</i></summary>

🇧🇷 Comece **perguntando**: quantas linhas, em que horário, quantas tentativas, quantos atendentes? Depois:
1. Importar o CSV com stream, em lotes (chamado 1.4).
2. Pôr na fila só o que as linhas dão conta, nunca 1 milhão de uma vez.
3. Ligar com concorrência limitada, novas tentativas e idempotência (chamados 1.5, 4.1 e 4.3).
4. Conferir horário permitido e bloqueio **na hora de discar**, não só na importação.
5. Mandar os eventos para o painel e para um histórico particionado por mês.
6. Ajustar o ritmo aos atendentes livres: discar demais faz o cliente atender e não achar ninguém.

🇺🇸 Ask first: how many lines, hours, attempts, agents? Then stream the CSV in batches, enqueue only what the lines
can take, dial with limited concurrency, check hours and blocks at dialing time, keep a history partitioned by
month, and set the pace by the number of free agents.
</details>

## O projeto em 2 minutos

Preencha e grave a sua voz.

> 🇺🇸 The project in 2 minutes. Fill it in and record your voice.

"Estudando para trabalhar com telefonia, trabalhei em uma **mini central de chamadas** em Node, TypeScript,
PostgreSQL, Redis e React. A API salva a chamada e uma fila disca, de forma simulada, com até três tentativas.
A base veio pronta, com problemas de propósito, e o meu trabalho foi diagnosticar e consertar.

O mais interessante foi **____** (sugestão: *o discador que morre no meio da chamada*). O cliente via ____. Eu
achava que era ____, e descobri que era ____. Resolvi com ____, e um teste mostra que ____.

Também medi: com um relatório pesado na thread principal, a API travava por ____ ms; com worker thread, ____ ms.

Se eu tivesse mais uma semana, faria o **Outbox**, porque hoje, se o Redis cair logo depois de salvar, a chamada
fica esperando."

Conte só o que **você** diagnosticou e sabe defender. Dizer que a base veio pronta não diminui nada: no trabalho
também é assim, você chega em um sistema que já existe.

> 🇺🇸 "Studying to work with telephony, I worked on a **mini call center** in Node, TypeScript, PostgreSQL, Redis and
> React. The API saves the call and a queue dials it, in a simulated way, with up to three attempts. The base came
> ready, with problems on purpose, and my job was to diagnose and fix them. The most interesting one was ____. The
> customer saw ____. I thought it was ____ and found out it was ____. I also measured ____. With one more week, I
> would add the **Outbox** pattern." Only tell what **you** diagnosed and can defend. Real work is like that too:
> you join a system that already exists.

## Três histórias

Dos seus trabalhos reais, não deste projeto. Quatro frases cada: situação, tarefa, o que **eu** fiz e o
resultado, com número.

> 🇺🇸 Three stories from your real jobs, not from this project. Four sentences each: situation, task, what **I** did,
> and the result, with a number.

1. Um bug difícil. / *A hard bug.*
2. Uma discordância no time. / *A disagreement in the team.*
3. Algo que você melhorou. / *Something you improved.*

## Simulado de 45 minutos

Com cronômetro, em voz alta, sem consultar, gravando.

> 🇺🇸 A 45-minute mock interview. With a timer, out loud, no notes, recorded.

| Min | Pergunta |
|---|---|
| 0–3 | Fale sobre você. |
| 3–6 | Conte um projeto de que você se orgulha. |
| 6–10 | Por que uma API em Node pode travar? O que você faz? |
| 10–14 | Explique dois princípios do SOLID com código seu. |
| 14–18 | Uma query está lenta em produção. Passo a passo. |
| 18–22 | Dois discadores pegaram a mesma chamada. Como evitar? |
| 22–26 | O Redis caiu. O que acontece com o seu sistema? |
| 26–33 | Desenhe um discador para 1 milhão de contatos. |
| 33–36 | Como você decide o que testar? |
| 36–39 | Conte uma vez em que você discordou de alguém do time. |
| 39–41 | Qual a sua pretensão salarial? |
| 41–45 | Suas perguntas para o CTO. |

**Dê nota de 0 a 3 por resposta:** definição curta, exemplo real, trade-off. Revise só o que tirou 0 ou 1.

> 🇺🇸 **Score each answer 0 to 3:** short definition, real example, trade-off. Review only what scored 0 or 1.

**Quando não souber:** "Não usei ainda. Meu palpite é ____, e eu confirmaria assim: ____." E pare por aí.

> 🇺🇸 **When you do not know:** "I have not used it. My guess is ____, and I would confirm it by ____." Then stop.

## Perguntas para o CTO

- Qual é o maior desafio técnico da plataforma hoje: volume, latência ou evolução do código?
- Como é o caminho de uma mudança, do commit até a produção?
- O que vocês esperam que eu esteja fazendo sozinho depois de três meses?
- Como o time decide entre entregar uma funcionalidade e pagar dívida técnica?

> 🇺🇸 Questions for the CTO: the biggest technical challenge today; the path of a change from commit to production;
> what you should be doing alone after three months; how the team balances features and technical debt.

## Segunda de manhã

Só isto: seus números, os 2 minutos e as três histórias. Teste câmera, microfone e internet. Nada novo.

> 🇺🇸 **Monday morning.** Only this: your numbers, the 2 minutes and the three stories. Test the camera, the microphone
> and the internet. Nothing new.
