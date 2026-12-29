# O negócio: como uma central de chamadas ganha dinheiro

Leia isto antes do código. Quem entende o negócio faz perguntas melhores, e um CTO percebe na hora.

> 🇺🇸 **The business: how a call center makes money.** Read this before the code. Whoever understands the business
> asks better questions, and a CTO notices right away.

## Quem é quem

```mermaid
flowchart LR
  P[Plataforma<br>vende o sistema] -->|assinatura por atendente| E[Empresa cliente<br>vende, cobra, atende]
  E -->|contrata| A[Atendentes]
  A <-->|conversa| C[Consumidor<br>recebe a ligação]
  O[Operadora] -->|linhas e minutos| P
```

- A **plataforma** é o sistema na nuvem, como este projeto. Ela não fala com o consumidor.
- A **empresa cliente** usa a plataforma para vender, cobrar, marcar consultas ou dar suporte.
- O **atendente** conversa. É o maior custo de uma central: gente.
- O **consumidor** recebe a ligação. Se a experiência for ruim, ele bloqueia o número.
- A **operadora** faz o telefone tocar e cobra pelo uso.

> 🇺🇸 The **platform** is the cloud system, like this project. The **customer company** uses it to sell, collect
> debts, book appointments or give support. The **agent** talks, and is the biggest cost: people. The **consumer**
> gets the call; if the experience is bad, they block the number. The **telephony company** makes the phone ring and
> charges for it.

## De onde vem o dinheiro

| Quem | Ganha com | Perde com |
|---|---|---|
| **Plataforma** | assinatura mensal, em geral por atendente conectado, e às vezes minutos | sistema fora do ar, cliente que cancela |
| **Empresa cliente** | conversas que viram venda ou acordo | atendente parado, lista ruim, número bloqueado |

É um modelo comum neste mercado. Cada empresa tem os seus detalhes: **pergunte na entrevista como é na deles.**

> 🇺🇸 The **platform** earns a monthly subscription, usually per connected agent, and sometimes minutes. It loses with
> downtime and customers who cancel. The **customer company** earns with conversations that become a sale or an
> agreement. It loses with idle agents, bad lists and blocked numbers. This is a common model in this market. Every
> company has its own details: **ask in the interview how theirs works.**

**A conta que explica o discador.** Exemplo com números inventados: de 100 ligações, 30 são atendidas. Se o atendente
discasse à mão, passaria a maior parte do dia ouvindo "tu, tu, tu". O discador faz isso por ele e só entrega quem
atendeu. O atendente conversa mais, e a mesma equipe vende mais.

> 🇺🇸 **The math behind a dialer.** An example with made-up numbers: out of 100 calls, 30 are answered. If the agent
> dialed by hand, they would spend most of the day hearing a busy tone. The dialer does it for them and only hands
> over whoever answered. The agent talks more, and the same team sells more.

## Tipos de operação

| Tipo | O que é | O que importa |
|---|---|---|
| **Receptivo** (*inbound*) | o consumidor liga | atender rápido, distribuir bem |
| **Ativo** (*outbound*) | a empresa liga. É o deste projeto | falar com mais gente, sem incomodar |
| **Discador preditivo** | liga para **mais** pessoas do que há atendentes, apostando que nem todas atendem | se errar a aposta, alguém atende e não há ninguém: é o **abandono** |

> 🇺🇸 **Inbound:** the consumer calls; answer fast and distribute well. **Outbound:** the company calls, as in this
> project; talk to more people without annoying them. A **predictive dialer** calls **more** people than there are
> agents, betting that not all will answer. When the bet is wrong, someone answers and nobody is there: that is
> **abandonment**.

## Vocabulário: a língua do negócio está no código

| Negócio | No código | What it is |
|---|---|---|
| **Chamada** | `Call` | one request to talk to a number |
| **Campanha**: uma lista para ligar | `POST /campaigns` | a list of people to call |
| **Atendente** (também *agente*, *operador*) | `agents` | the person who talks |
| **Ramal**: o número interno | `extension` | the internal number |
| **Linha** ou **canal**: uma ligação por vez | `runWithLines` | one call at a time |
| **Tronco**: a ligação com a operadora | `LegacySipTrunk` | *trunk*, the link to the telephony company |
| **Discador** | `worker.ts` | the dialer |
| **Tentativa** | `attempts` | how many times it was dialed |
| **Distribuição** (em inglês, *ACD*) | `AgentSelector` | who gets the call |
| **Tabulação**: como a conversa terminou | não temos / *not here* | the result the agent writes down |

## Os números que o gerente olha

| Número | Pergunta | Problema deste projeto que estraga |
|---|---|---|
| **Taxa de contato** (atendidas ÷ discadas) | a lista é boa? | 2.1 e 4.2 |
| **Tempo médio de atendimento** (TMA, *AHT*) | quanto dura uma conversa? | |
| **Ocupação** (tempo falando ÷ tempo conectado) | os atendentes estão parados? | 1.5, 2.5 e 3.2 |
| **Abandono** | alguém atendeu e ficou sem ninguém? | 3.2 |
| **Nível de serviço** (*SLA*) | atendemos dentro do prazo? | 1.2 |

> 🇺🇸 **The numbers a manager watches.** Contact rate: answered ÷ dialed. Average handle time: how long a conversation
> lasts. Occupancy: talking time ÷ connected time. Abandonment: someone answered and nobody was there. Service level:
> did we answer in time? The last column shows which tickets of this project ruin each number.

## O que isso exige da engenharia

- **Picos.** Todos ligam no mesmo horário permitido, então a carga chega junta: 1.2, 1.3.
- **Muitos clientes no mesmo sistema.** Um não pode derrubar o outro: 1.4.
- **Nunca ligar em dobro.** É a reclamação que mais dói: 2.4, 3.4, 4.1, 4.3.
- **Respeitar o consumidor.** Horário, limite de tentativas, quem recusou: 4.3, 4.6, 5.1. Existem regras legais sobre
  isso, e elas mudam. Por isso ficam em um lugar só do código.
- **Tempo real.** O supervisor decide olhando o painel: 4.4, 4.5, 5.6.

> 🇺🇸 **What this demands from engineering.** *Peaks:* everyone calls during the same allowed hours. *Many customers in
> the same system:* one cannot take down another. *Never call twice.* *Respect the consumer:* hours, attempt limits,
> whoever declined; there are legal rules about it, and they change, so they live in one place in the code. *Real
> time:* the supervisor decides by looking at the dashboard.

## Perguntas que mostram que você entendeu

1. A maior parte dos clientes faz ativo, receptivo ou os dois?
2. Como vocês evitam que uma campanha enorme de um cliente atrase os outros?
3. O que acontece com as chamadas em andamento durante um deploy?
4. O discador é preditivo? Como vocês equilibram ritmo e abandono?

> 🇺🇸 **Questions that show you understood.** 1. Do most customers do outbound, inbound or both? 2. How do you keep one
> customer's huge campaign from delaying the others? 3. What happens to the calls in progress during a deploy? 4. Is
> the dialer predictive? How do you balance pace and abandonment?

## Explique em um minuto

Em voz alta, sem ler: "Uma empresa quer falar com 10 mil clientes. Ela sobe a lista, e ____. O discador ____. Quando
alguém atende, ____. O dinheiro vem de ____. O que mais pode dar errado é ____."

> 🇺🇸 Out loud, without reading: "A company wants to talk to 10,000 customers. It uploads the list, and ____. The dialer
> ____. When someone answers, ____. The money comes from ____. What can go most wrong is ____."
