import type pg from 'pg';
import type { CallStatus, StatusSummary } from '../calls-api.js';
import type { Queryable } from './db.js';

export interface AgentWorkload {
  agentId: number;
  extension: string;
  answered: number;
}

export interface RecentCall {
  id: string;
  to: string;
  status: CallStatus;
  agentName: string | null;
}

/**
 * TAREFA 3.2: chamadas atendidas por atendente, em ordem de id. Quem tem zero também
 * aparece. Qual JOIN? E o filtro de status vai no ON ou no WHERE? count() volta como
 * texto: use ::int.
 *
 * TASK 3.2: answered calls per agent, ordered by id. An agent with zero also appears.
 * Which JOIN? And does the status filter go in ON or in WHERE? count() comes back as
 * text: use ::int.
 */
export async function agentWorkload(db: Queryable): Promise<AgentWorkload[]> {
  throw new Error('TODO 3.2');
}

/**
 * TAREFA 3.2: todas as contagens em uma query só. Procure: count(*) FILTER (WHERE ...).
 * TASK 3.2: all the counts in one query. Look up: count(*) FILTER (WHERE ...).
 */
export async function statusSummary(db: Queryable): Promise<StatusSummary> {
  throw new Error('TODO 3.2');
}

/**
 * TAREFA 3.2: as chamadas mais recentes com o nome do atendente, em UMA query. Buscar o
 * atendente dentro de um laço seria o problema N+1.
 *
 * TASK 3.2: the most recent calls with the agent's name, in ONE query. Looking for the
 * agent inside a loop would be the N+1 problem.
 */
export async function recentCalls(db: Queryable, limit: number): Promise<RecentCall[]> {
  throw new Error('TODO 3.2');
}

/**
 * TAREFA 3.3: BEGIN, rode `work`, COMMIT e devolva o resultado. Se der erro: ROLLBACK e
 * lance o erro de novo. Em todos os casos: client.release(). Use UM client de
 * pool.connect(): com pool.query, cada comando pode cair em uma conexão diferente.
 *
 * TASK 3.3: BEGIN, run `work`, COMMIT and return the result. On an error: ROLLBACK and
 * throw it again. In every case: client.release(). Use ONE client from pool.connect():
 * with pool.query, each command may use a different connection.
 */
export async function withTransaction<T>(
  pool: pg.Pool,
  work: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  throw new Error('TODO 3.3');
}

/**
 * TAREFA 3.4: reserve as `limit` chamadas mais antigas da fila: marque como dialing, some
 * 1 em attempts e devolva os ids. Dois discadores nunca pegam a mesma chamada e nenhum
 * espera o outro: FOR UPDATE SKIP LOCKED.
 *
 * TASK 3.4: claim the `limit` oldest calls in the queue: mark them as dialing, add 1 to
 * attempts and return their ids. Two dialers never take the same call and neither waits
 * for the other: FOR UPDATE SKIP LOCKED.
 */
export async function claimQueuedCalls(client: Queryable, limit: number): Promise<string[]> {
  throw new Error('TODO 3.4');
}
