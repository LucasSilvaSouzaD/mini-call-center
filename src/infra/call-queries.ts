import type pg from 'pg';
import type { CallStatus, StatusSummary } from '../calls-api.js';
import type { Queryable } from './db.js';

export interface AgentWorkload {
  agentId: number;
  extension: string;
  answered: number;
  lastCallAt: Date | null;
}

export interface RecentCall {
  id: string;
  to: string;
  status: CallStatus;
  agentName: string | null;
}

/** Quantas chamadas cada atendente pegou. / How many calls each agent took. */
export async function agentWorkload(db: Queryable): Promise<AgentWorkload[]> {
  const { rows } = await db.query<AgentWorkload>(
    `SELECT a.id AS "agentId", a.extension, count(c.id)::int AS answered,
            max(c.created_at) AS "lastCallAt"
       FROM agents a
       LEFT JOIN calls c ON c.agent_id = a.id
      WHERE c.status = 'answered'
      GROUP BY a.id
      ORDER BY a.id`,
  );
  return rows;
}

/** Quantas em cada status. / How many in each status. */
export async function statusSummary(db: Queryable): Promise<StatusSummary> {
  const { rows } = await db.query<StatusSummary>(
    `SELECT count(*)::int AS total,
            count(*) FILTER (WHERE status = 'queued')::int   AS queued,
            count(*) FILTER (WHERE status = 'dialing')::int  AS dialing,
            count(*) FILTER (WHERE status = 'answered')::int AS answered,
            count(*) FILTER (WHERE status = 'failed')::int   AS failed
       FROM calls`,
  );
  return rows[0] as StatusSummary;
}

/** As últimas chamadas, com o nome do atendente. / The latest calls, with the agent name. */
export async function recentCalls(db: Queryable, limit: number): Promise<RecentCall[]> {
  const { rows: calls } = await db.query<RecentCall & { agentId: number | null }>(
    `SELECT id, to_number AS "to", status, agent_id AS "agentId"
       FROM calls
      ORDER BY created_at DESC
      LIMIT $1`,
    [limit],
  );

  const result: RecentCall[] = [];
  for (const { agentId, ...call } of calls) {
    const agent = await db.query<{ name: string }>('SELECT name FROM agents WHERE id = $1', [agentId]);
    result.push({ ...call, agentName: agent.rows[0]?.name ?? null });
  }
  return result;
}

/** O histórico de um número. / The history of one number. */
export async function callsByNumber(db: Queryable, number: string): Promise<RecentCall[]> {
  const { rows } = await db.query<RecentCall>(
    `SELECT c.id, c.to_number AS "to", c.status, a.name AS "agentName"
       FROM calls c
       LEFT JOIN agents a ON a.id = c.agent_id
      WHERE c.to_number = '${number}'
      ORDER BY c.created_at DESC
      LIMIT 20`,
  );
  return rows;
}

/** Tudo ou nada: se `work` falhar, o banco volta ao que era. / All or nothing. */
export async function withTransaction<T>(
  pool: pg.Pool,
  work: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    client.release();
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}

/**
 * A fila reserva, só com PostgreSQL: separa as próximas chamadas para UM discador.
 * Use dentro de uma transação.
 * The backup queue, with PostgreSQL only: takes the next calls for ONE dialer.
 * Use it inside a transaction.
 */
export async function claimQueuedCalls(client: Queryable, limit: number): Promise<string[]> {
  const { rows } = await client.query<{ id: string }>(
    `SELECT id FROM calls
      WHERE status = 'queued'
      ORDER BY created_at
      LIMIT $1`,
    [limit],
  );
  const ids = rows.map((row) => row.id);
  await client.query(
    `UPDATE calls SET status = 'dialing', attempts = attempts + 1 WHERE id = ANY($1::uuid[])`,
    [ids],
  );
  return ids;
}
