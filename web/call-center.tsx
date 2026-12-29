import { useEffect, useState } from 'react';
import { useHeartbeat } from './use-heartbeat.js';
import { useLiveCalls, type LiveEvent } from './use-live-calls.js';

interface Call {
  id: string;
  to: string;
  status: 'queued' | 'dialing' | 'answered' | 'failed';
  attempts: number;
  agentId: number | null;
  failureReason: string | null;
}
interface Agent {
  agentId: number;
  extension: string;
  answered: number;
}
interface LogLine extends LiveEvent {
  key: number;
}

const columns = [
  ['queued', 'Na fila', 'Queued', 'Esperando uma linha livre.', 'Waiting for a free line.'],
  ['dialing', 'Discando', 'Dialing', 'O telefone do cliente está tocando.', "The customer's phone is ringing."],
  ['answered', 'Atendida', 'Answered', 'Um atendente assumiu. É aqui que a central ganha.', 'An agent took it. This is where the business earns.'],
  ['failed', 'Falhou', 'Failed', 'Ocupado, sem resposta ou recusada.', 'Busy, no answer or declined.'],
] as const;

const eventNames: Record<string, string> = {
  'call.created': 'criada / created',
  'call.dialing': 'discando / dialing',
  'call.retrying': 'vai tentar de novo / will try again',
  'call.answered': 'atendida / answered',
  'call.failed': 'falhou / failed',
};
let nextKey = 0;

async function getJson<T>(url: string): Promise<T | null> {
  const res = await fetch(url).catch(() => null);
  return res?.ok ? ((await res.json()) as T) : null;
}

export function CallCenter() {
  const [calls, setCalls] = useState<Record<string, Call>>({});
  const [agents, setAgents] = useState<Agent[]>([]);
  const [log, setLog] = useState<LogLine[]>([]);
  const [report, setReport] = useState<string>('');
  const waits = useHeartbeat();

  const keep = (call: Call) => setCalls((old) => ({ ...old, [call.id]: call }));

  async function refreshAgents() {
    const list = await getJson<Agent[]>('/reports/agents');
    if (list) setAgents(list);
  }
  useEffect(() => void refreshAgents(), []);

  const connected = useLiveCalls(async (event) => {
    setLog((old) => [{ ...event, key: nextKey++ }, ...old].slice(0, 30));
    const call = await getJson<Call>(`/calls/${event.callId}`);
    if (call) keep(call);
    if (event.type === 'call.answered') void refreshAgents();
  });

  async function dial(amount: number) {
    await Promise.all(
      Array.from({ length: amount }, async () => {
        const to = `+55119${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`;
        const res = await fetch('/calls', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ from: '1000', to }),
        });
        if (res.ok) {
          const call = (await res.json()) as Call;
          // Um aviso do WebSocket pode ter chegado antes desta resposta.
          // A WebSocket event may have arrived before this response.
          setCalls((old) => ({ [call.id]: call, ...old }));
        }
      }),
    );
  }

  async function heavyReport() {
    setReport('Calculando... / Calculating...');
    const start = performance.now();
    const result = await getJson<{ good: number; bad: number }>('/reports/quality?calls=1000000');
    const seconds = ((performance.now() - start) / 1000).toFixed(1);
    setReport(
      result
        ? `Pronto em ${seconds} s. Olhe a barra mais alta: foi quanto TODOS esperaram. / Done. Look at the highest bar: that is how long EVERYONE waited.`
        : 'A API não respondeu / The API did not answer',
    );
  }

  const list = Object.values(calls);
  const worst = Math.max(0, ...waits);

  return (
    <main>
      <p role="status" className={connected ? 'ok' : 'bad'}>
        {connected
          ? 'Ao vivo: os avisos chegam por WebSocket / Live: events arrive by WebSocket'
          : 'Sem WebSocket. No modo memória é normal: ninguém disca. / No WebSocket. Normal in memory mode: nobody dials.'}
      </p>

      <div className="actions">
        <button onClick={() => dial(1)}>Ligar para 1 cliente <i>Call 1 customer</i></button>
        <button onClick={() => dial(10)}>Ligar para 10 <i>Call 10</i></button>
        <button onClick={heavyReport}>Pedir o relatório pesado <i>Ask for the heavy report</i></button>
      </div>

      <section>
        <h2>A API está respondendo? <i>Is the API answering?</i></h2>
        <div className="beats" role="img" aria-label={`Pior espera / worst wait: ${worst} ms`}>
          {waits.map((ms, i) => (
            <span key={i} className={ms > 200 ? 'slow' : ''} style={{ height: `${Math.min(100, 4 + ms / 10)}%` }} />
          ))}
        </div>
        <p>
          Cada barra é um pedido a <code>/health</code>. Pior espera: <b>{worst} ms</b>.{' '}
          <i>Each bar is one request to /health. Worst wait: {worst} ms.</i>
        </p>
        {report && <p>{report}</p>}
      </section>

      <section className="board">
        {columns.map(([status, pt, en, whyPt, whyEn]) => {
          const here = list.filter((call) => call.status === status);
          return (
            <div key={status} className={`column ${status}`}>
              <h2>{pt} <i>{en}</i> <b>{here.length}</b></h2>
              <p>{whyPt} <i>{whyEn}</i></p>
              <ul>
                {here.slice(-8).map((call) => (
                  <li key={call.id}>
                    {call.to}
                    <small>
                      tentativa / attempt {call.attempts}
                      {call.failureReason && ` · ${call.failureReason}`}
                      {status === 'answered' && ` · atendente / agent ${call.agentId ?? '?'}`}
                    </small>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>

      <section>
        <h2>Atendentes <i>Agents</i></h2>
        {agents.length === 0 && <p>Ninguém na lista. Ligue o banco (npm run dev) ou veja o chamado 3.2. <i>Nobody listed. Turn on the database or see ticket 3.2.</i></p>}
        <ul className="agents">
          {agents.map((agent) => (
            <li key={agent.agentId}>ramal / ext. {agent.extension}: <b>{agent.answered}</b></li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Avisos <i>Events</i></h2>
        <ol className="log" aria-label="Avisos / Events">
          {log.map((line) => (
            <li key={line.key}>{line.callId.slice(0, 8)} {eventNames[line.type] ?? line.type}</li>
          ))}
        </ol>
      </section>
    </main>
  );
}
