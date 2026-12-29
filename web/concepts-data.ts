/**
 * Os desenhos são só dados: cada quadro diz o que está em cada faixa.
 * "!" pinta de vermelho e "*" de verde.
 * The drawings are only data: each frame says what is in each lane.
 * "!" paints it red and "*" paints it green.
 */
export interface Frame {
  lanes: [name: string, ...items: string[]][];
  pt: string;
  en: string;
}
export interface Concept {
  id: string;
  pt: string;
  en: string;
  impactPt: string;
  impactEn: string;
  whyPt: string;
  whyEn: string;
  before: Frame[];
  after: Frame[];
}

const f = (pt: string, en: string, ...lanes: Frame['lanes']): Frame => ({ pt, en, lanes });

export const concepts: Concept[] = [
  {
    id: '1.2',
    pt: 'Um relatório congela a central',
    en: 'One report freezes the call center',
    impactPt: 'O gerente pede um relatório e ninguém mais consegue criar chamadas.',
    impactEn: 'The manager asks for a report and nobody else can create calls.',
    whyPt:
      'Uma thread só roda o seu JavaScript. async/await não cria outra: ele só solta a thread quando existe algo para ESPERAR, como banco ou rede. Uma conta não espera nada, ela ocupa a thread. A saída é mudar a conta de thread (worker) ou de processo (fila).',
    whyEn:
      'Only one thread runs your JavaScript. async/await does not create another: it only frees the thread when there is something to WAIT for, such as a database. A calculation waits for nothing, it occupies the thread. Move it to another thread (worker) or process (queue).',
    before: [
      f('Três pedidos chegam juntos.', 'Three requests arrive together.', ['Chegando / Arriving', 'relatório', 'nova chamada', 'nova chamada'], ['Thread principal / Main thread']),
      f('A thread pega o relatório. "async" na frente não muda nada.', 'The thread takes the report. "async" in front changes nothing.', ['Chegando / Arriving', 'nova chamada', 'nova chamada'], ['Thread principal / Main thread', '!relatório: 1 s de conta']),
      f('Os outros esperam. Até o /health parece morto.', 'The others wait. Even /health looks dead.', ['Chegando / Arriving', '!nova chamada', '!nova chamada', '!/health'], ['Thread principal / Main thread', '!ainda calculando']),
      f('Só agora os outros são atendidos, mais de 1 s depois.', 'Only now the others are answered, more than 1 s later.', ['Chegando / Arriving'], ['Thread principal / Main thread', 'nova chamada', 'nova chamada', '/health']),
    ],
    after: [
      f('Os mesmos três pedidos.', 'The same three requests.', ['Chegando / Arriving', 'relatório', 'nova chamada', 'nova chamada'], ['Thread principal / Main thread'], ['Worker']),
      f('A thread principal só entrega a conta ao worker.', 'The main thread only hands the calculation to the worker.', ['Chegando / Arriving', 'nova chamada', 'nova chamada'], ['Thread principal / Main thread', '*await worker'], ['Worker', 'relatório: 1 s de conta']),
      f('Enquanto isso, ela atende os outros.', 'Meanwhile, it answers the others.', ['Chegando / Arriving'], ['Thread principal / Main thread', '*nova chamada', '*nova chamada'], ['Worker', 'ainda calculando']),
      f('O worker avisa que acabou, e o relatório é respondido.', 'The worker says it is done, and the report is answered.', ['Chegando / Arriving'], ['Thread principal / Main thread', '*relatório pronto'], ['Worker']),
    ],
  },
  {
    id: '1.4',
    pt: 'A planilha gigante enche a memória',
    en: 'The giant spreadsheet fills the memory',
    impactPt: 'Um cliente sobe 1 milhão de contatos e a API cai para todos os clientes.',
    impactEn: 'One customer uploads 1 million contacts and the API goes down for all of them.',
    whyPt:
      'Ler tudo antes de gravar faz a memória crescer com o arquivo. Com stream, um pedaço por vez passa por ela. E o await na gravação segura a leitura quando o banco está lento: isso é backpressure.',
    whyEn:
      'Reading everything before saving makes the memory grow with the file. With a stream, one piece at a time goes through it. And awaiting the save holds the reading when the database is slow: that is backpressure.',
    before: [
      f('O arquivo começa a chegar.', 'The file starts to arrive.', ['Arquivo / File', '1', '2', '3', '4', '5', '6'], ['Memória / Memory'], ['Banco / Database']),
      f('Tudo é guardado na memória antes de gravar.', 'Everything is kept in memory before saving.', ['Arquivo / File', '5', '6'], ['Memória / Memory', '!1', '!2', '!3', '!4'], ['Banco / Database']),
      f('Um arquivo grande não cabe: o processo morre.', 'A big file does not fit: the process dies.', ['Arquivo / File'], ['Memória / Memory', '!1', '!2', '!3', '!4', '!5', '!6', '!sem memória'], ['Banco / Database']),
    ],
    after: [
      f('O arquivo começa a chegar.', 'The file starts to arrive.', ['Arquivo / File', '1', '2', '3', '4', '5', '6'], ['Memória / Memory'], ['Banco / Database']),
      f('Só um lote entra na memória.', 'Only one batch enters the memory.', ['Arquivo / File', '3', '4', '5', '6'], ['Memória / Memory', '*1', '*2'], ['Banco / Database']),
      f('O banco grava. A leitura espera por ele.', 'The database saves. The reading waits for it.', ['Arquivo / File', '3', '4', '5', '6'], ['Memória / Memory'], ['Banco / Database', '1', '2']),
      f('Vem o próximo lote. A memória nunca cresce.', 'The next batch comes. The memory never grows.', ['Arquivo / File', '5', '6'], ['Memória / Memory', '*3', '*4'], ['Banco / Database', '1', '2']),
    ],
  },
  {
    id: '2.4',
    pt: 'Um aviso com erro derruba o pedido',
    en: 'One failing listener kills the request',
    impactPt: 'O cliente recebe erro 500, tenta de novo, e a pessoa recebe duas ligações.',
    impactEn: 'The customer gets a 500, tries again, and the person gets two calls.',
    whyPt:
      'Quem publica o evento não pode depender de quem escuta. A chamada já está salva: um ouvinte com problema vai para o log, e os outros continuam. O preço é que alguém precisa cuidar do que falhou. Em produção, o padrão Outbox.',
    whyEn:
      'Whoever publishes the event cannot depend on who listens. The call is already saved: a broken listener goes to the log and the others go on. The price: someone must take care of what failed. In production, the Outbox pattern.',
    before: [
      f('A chamada é salva e o evento é publicado.', 'The call is saved and the event is published.', ['Banco / Database', '*chamada salva'], ['Ouvintes / Listeners', 'histórico', 'fila', 'painel'], ['Cliente / Customer', 'esperando']),
      f('A fila está fora do ar e lança um erro.', 'The queue is down and throws an error.', ['Banco / Database', '*chamada salva'], ['Ouvintes / Listeners', '*histórico', '!fila', 'painel'], ['Cliente / Customer', 'esperando']),
      f('O erro sobe até a rota. O painel nem é avisado.', 'The error goes up to the route. The dashboard is not even told.', ['Banco / Database', '!chamada salva'], ['Ouvintes / Listeners', '*histórico', '!fila', '!painel'], ['Cliente / Customer', '!500']),
    ],
    after: [
      f('A chamada é salva e o evento é publicado.', 'The call is saved and the event is published.', ['Banco / Database', '*chamada salva'], ['Ouvintes / Listeners', 'histórico', 'fila', 'painel'], ['Cliente / Customer', 'esperando']),
      f('A fila falha, sozinha. O erro vai para o log.', 'The queue fails, alone. The error goes to the log.', ['Banco / Database', '*chamada salva'], ['Ouvintes / Listeners', '*histórico', '!fila', '*painel'], ['Cliente / Customer', 'esperando']),
      f('O cliente recebe a resposta certa.', 'The customer gets the right answer.', ['Banco / Database', '*chamada salva'], ['Ouvintes / Listeners', '*histórico', '!fila: no log', '*painel'], ['Cliente / Customer', '*201']),
    ],
  },
  {
    id: '3.1',
    pt: 'A tela que faz 101 perguntas ao banco',
    en: 'The screen that asks the database 101 questions',
    impactPt: 'A tela do gerente demora, e piora a cada cliente novo.',
    impactEn: "The manager's screen is slow, and gets worse with every new customer.",
    whyPt:
      'Uma query para a lista e mais uma para cada linha: N+1. Cada uma é rápida, mas a viagem até o banco se repete. Um JOIN traz tudo em uma viagem só.',
    whyEn:
      'One query for the list and one more for each row: N+1. Each one is fast, but the trip to the database repeats. A JOIN brings everything in one trip.',
    before: [
      f('Uma query traz a lista de chamadas.', 'One query brings the list of calls.', ['Consultas / Queries', 'lista'], ['Tela / Screen', 'chamada 1', 'chamada 2', 'chamada 3']),
      f('Mais uma para o nome do primeiro atendente.', 'One more for the name of the first agent.', ['Consultas / Queries', 'lista', '!nome 1'], ['Tela / Screen', 'chamada 1: Ana', 'chamada 2', 'chamada 3']),
      f('E mais uma para cada linha. Com 100 linhas, 101 viagens.', 'And one more per row. With 100 rows, 101 trips.', ['Consultas / Queries', 'lista', '!nome 1', '!nome 2', '!nome 3'], ['Tela / Screen', 'chamada 1: Ana', 'chamada 2: Bruno', 'chamada 3: Ana']),
    ],
    after: [
      f('Uma query com JOIN pede tudo.', 'One query with a JOIN asks for everything.', ['Consultas / Queries', '*lista + nomes'], ['Tela / Screen']),
      f('E a tela já fica pronta. Uma viagem, com 3 ou 100 linhas.', 'And the screen is ready. One trip, with 3 or 100 rows.', ['Consultas / Queries', '*lista + nomes'], ['Tela / Screen', 'chamada 1: Ana', 'chamada 2: Bruno', 'chamada 3: Ana']),
    ],
  },
  {
    id: '3.4',
    pt: 'Dois discadores pegam a mesma chamada',
    en: 'Two dialers take the same call',
    impactPt: 'A mesma pessoa recebe duas ligações ao mesmo tempo. Ela reclama, e com razão.',
    impactEn: 'The same person gets two calls at the same time. They complain, and they are right.',
    whyPt:
      'Entre ler e marcar existe um intervalo, e os dois leem nele. FOR UPDATE tranca as linhas lidas. SKIP LOCKED faz o segundo pular as trancadas em vez de esperar.',
    whyEn:
      'There is a gap between reading and marking, and both read inside it. FOR UPDATE locks the rows. SKIP LOCKED makes the second one skip them instead of waiting.',
    before: [
      f('Quatro chamadas na fila e dois discadores.', 'Four calls in the queue and two dialers.', ['Fila / Queue', 'A', 'B', 'C', 'D'], ['Discador 1 / Dialer 1'], ['Discador 2 / Dialer 2']),
      f('Os dois leem ao mesmo tempo, antes de alguém marcar.', 'Both read at the same time, before anyone marks.', ['Fila / Queue', 'A', 'B', 'C', 'D'], ['Discador 1 / Dialer 1', 'A', 'B'], ['Discador 2 / Dialer 2', '!A', '!B']),
      f('A e B recebem duas ligações. C e D continuam esperando.', 'A and B get two calls. C and D are still waiting.', ['Fila / Queue', 'C', 'D'], ['Discador 1 / Dialer 1', '!liga A', '!liga B'], ['Discador 2 / Dialer 2', '!liga A', '!liga B']),
    ],
    after: [
      f('Quatro chamadas na fila e dois discadores.', 'Four calls in the queue and two dialers.', ['Fila / Queue', 'A', 'B', 'C', 'D'], ['Discador 1 / Dialer 1'], ['Discador 2 / Dialer 2']),
      f('O primeiro lê e tranca A e B.', 'The first one reads and locks A and B.', ['Fila / Queue', '*A trancada', '*B trancada', 'C', 'D'], ['Discador 1 / Dialer 1', '*A', '*B'], ['Discador 2 / Dialer 2']),
      f('O segundo pula as trancadas, sem esperar.', 'The second one skips the locked ones, without waiting.', ['Fila / Queue', '*A trancada', '*B trancada', '*C trancada', '*D trancada'], ['Discador 1 / Dialer 1', '*A', '*B'], ['Discador 2 / Dialer 2', '*C', '*D']),
    ],
  },
  {
    id: '4.1',
    pt: 'A fila entrega o mesmo job duas vezes',
    en: 'The queue delivers the same job twice',
    impactPt: 'O cliente já foi atendido e o telefone dele toca de novo.',
    impactEn: 'The customer was already helped and their phone rings again.',
    whyPt:
      'Toda fila séria entrega PELO MENOS uma vez: se o worker cai antes de avisar que terminou, o job volta. Então quem processa precisa ser idempotente: antes de agir, olhar no banco se já foi feito.',
    whyEn:
      'Every serious queue delivers AT LEAST once: if the worker dies before saying it is done, the job comes back. So the processor must be idempotent: before acting, check in the database whether it is already done.',
    before: [
      f('O job chega e o discador liga.', 'The job arrives and the dialer calls.', ['Fila / Queue'], ['Discador / Dialer', 'chamada A'], ['Telefone do cliente / Phone', 'toca']),
      f('Atendeu. Mas o worker cai antes de confirmar o job.', 'Answered. But the worker dies before confirming the job.', ['Fila / Queue', '!A de novo'], ['Discador / Dialer', '!caiu'], ['Telefone do cliente / Phone', '*atendida']),
      f('O job volta e o discador liga outra vez.', 'The job comes back and the dialer calls again.', ['Fila / Queue'], ['Discador / Dialer', '!chamada A'], ['Telefone do cliente / Phone', '*atendida', '!toca de novo']),
    ],
    after: [
      f('O job volta, como antes.', 'The job comes back, as before.', ['Fila / Queue', 'A de novo'], ['Discador / Dialer'], ['Telefone do cliente / Phone', '*atendida']),
      f('Antes de ligar, o discador olha o status no banco.', 'Before calling, the dialer checks the status in the database.', ['Fila / Queue'], ['Discador / Dialer', '*A já está "answered"'], ['Telefone do cliente / Phone', '*atendida']),
      f('Já foi feita: ele ignora. O telefone não toca.', 'Already done: it skips. The phone does not ring.', ['Fila / Queue'], ['Discador / Dialer', '*ignorada'], ['Telefone do cliente / Phone', '*atendida']),
    ],
  },
  {
    id: '4.4',
    pt: 'Metade dos painéis não atualiza',
    en: 'Half of the dashboards do not update',
    impactPt: 'Dois gerentes olham a mesma central e veem números diferentes.',
    impactEn: 'Two managers look at the same call center and see different numbers.',
    whyPt:
      'Em uma lista do Redis, cada item sai para UM leitor: ótimo para dividir trabalho. No Pub/Sub, todos os inscritos recebem uma cópia: é o que um aviso precisa. O preço: quem está desligado na hora perde o aviso.',
    whyEn:
      'In a Redis list, each item goes to ONE reader: great to split work. In Pub/Sub, every subscriber gets a copy: that is what an announcement needs. The price: whoever is off at that moment misses it.',
    before: [
      f('O discador põe dois avisos em uma lista.', 'The dialer puts two events in a list.', ['Lista no Redis / Redis list', 'aviso 1', 'aviso 2'], ['Servidor 1 / Server 1'], ['Servidor 2 / Server 2']),
      f('Cada servidor tira um da lista.', 'Each server takes one from the list.', ['Lista no Redis / Redis list'], ['Servidor 1 / Server 1', 'aviso 1'], ['Servidor 2 / Server 2', 'aviso 2']),
      f('Cada painel viu só metade.', 'Each dashboard saw only half.', ['Lista no Redis / Redis list'], ['Painel 1 / Dashboard 1', 'aviso 1', '!falta o 2'], ['Painel 2 / Dashboard 2', '!falta o 1', 'aviso 2']),
    ],
    after: [
      f('O discador publica em um canal.', 'The dialer publishes to a channel.', ['Canal no Redis / Redis channel', 'aviso 1', 'aviso 2'], ['Servidor 1 / Server 1'], ['Servidor 2 / Server 2']),
      f('Todos os inscritos recebem uma cópia.', 'Every subscriber gets a copy.', ['Canal no Redis / Redis channel'], ['Servidor 1 / Server 1', '*aviso 1', '*aviso 2'], ['Servidor 2 / Server 2', '*aviso 1', '*aviso 2']),
    ],
  },
];
