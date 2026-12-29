import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { CallStatus } from '../../src/calls-api.js';
import {
  agentWorkload,
  claimQueuedCalls,
  recentCalls,
  callsByNumber,
  statusSummary,
  withTransaction,
} from '../../src/infra/call-queries.js';
import type { Queryable } from '../../src/infra/db.js';
import { createTestPool } from '../support/infra.js';

let pool: pg.Pool;
let agents: { id: number; extension: string }[];

beforeAll(async () => {
  pool = await createTestPool();
  agents = (await pool.query('SELECT id, extension FROM agents ORDER BY id')).rows;
});
beforeEach(() => pool.query('DELETE FROM calls'));
afterAll(() => pool?.end());

/** `minute` maior = mais recente. / A bigger `minute` = more recent. */
async function insertCall(status: CallStatus, agentIndex: number | null, minute = 0): Promise<string> {
  const id = randomUUID();
  const agentId = agentIndex === null ? null : agents[agentIndex]?.id;
  await pool.query(
    `INSERT INTO calls (id, from_number, to_number, status, agent_id, created_at)
     VALUES ($1, '1000', '1101', $2, $3, timestamptz '2027-01-04 09:00Z' + $4 * interval '1 minute')`,
    [id, status, agentId, minute],
  );
  return id;
}

describe('3.1 the dashboard makes one trip to the database', () => {
  it('recentCalls traz o nome do atendente em uma query só (sem N+1) | recentCalls brings the agent name with a single query (no N+1)', async () => {
    await insertCall('answered', 0, 1);
    await insertCall('queued', null, 3);
    await insertCall('answered', 1, 2);

    let queries = 0;
    const counting: Queryable = {
      query: (text, values) => {
        queries++;
        return pool.query(text, values);
      },
    };
    const calls = await recentCalls(counting, 2);

    expect(calls.map((c) => c.agentName)).toEqual([null, 'Bruno']);
    expect(calls[1]).toEqual({ id: expect.any(String), to: '1101', status: 'answered', agentName: 'Bruno' });
    expect(queries).toBe(1);
  });
});

describe('3.2 every agent is in the report', () => {
  it('agentWorkload conta as atendidas e mantém quem tem zero | agentWorkload counts answered calls and keeps agents with none', async () => {
    await insertCall('answered', 0);
    await insertCall('answered', 0);
    await insertCall('failed', 1);

    expect(await agentWorkload(pool)).toEqual([
      { agentId: agents[0]?.id, extension: '1001', answered: 2, lastCallAt: expect.any(Date) },
      { agentId: agents[1]?.id, extension: '1002', answered: 0, lastCallAt: null },
      { agentId: agents[2]?.id, extension: '1003', answered: 0, lastCallAt: null },
    ]);
  });
});

describe('base statusSummary', () => {
  it('statusSummary traz todos os status como número, mesmo com a tabela vazia | statusSummary returns every status as a number, also when the table is empty', async () => {
    expect(await statusSummary(pool)).toEqual({ total: 0, queued: 0, dialing: 0, answered: 0, failed: 0 });
    await insertCall('queued', null);
    await insertCall('answered', 0);
    await insertCall('answered', 1);
    expect(await statusSummary(pool)).toEqual({ total: 3, queued: 1, dialing: 0, answered: 2, failed: 0 });
  });
});

describe('3.4 locks: two workers, one queue', () => {
  it('reserva as mais antigas e marca como dialing | claims the oldest queued calls and marks them as dialing', async () => {
    await insertCall('queued', null, 9);
    const oldest = await insertCall('queued', null, 1);
    const second = await insertCall('queued', null, 2);
    await insertCall('answered', 0, 0);

    const claimed = await withTransaction(pool, (client) => claimQueuedCalls(client, 2));

    expect([...claimed].sort()).toEqual([oldest, second].sort());
    const { rows } = await pool.query('SELECT status, attempts FROM calls WHERE id = ANY($1::uuid[])', [claimed]);
    expect(rows).toEqual(Array(2).fill({ status: 'dialing', attempts: 1 }));
  });

  it('dois discadores ao mesmo tempo nunca pegam a mesma chamada | two dialers at the same time never take the same call', async () => {
    for (let i = 0; i < 6; i++) await insertCall('queued', null, i);

    // Segura os dois logo depois da leitura: é o pior momento possível.
    // Holds both right after the read: it is the worst possible moment.
    let readers = 0;
    const bothRead = async () => {
      readers++;
      const giveUp = Date.now() + 500;
      while (readers < 2 && Date.now() < giveUp) await new Promise((r) => setTimeout(r, 5));
    };
    const dialer = () =>
      withTransaction(pool, (client) => {
        let first = true;
        return claimQueuedCalls(
          {
            query: async (text, values) => {
              const result = await client.query(text, values);
              if (first) await bothRead();
              first = false;
              return result as never;
            },
          },
          3,
        );
      });
    const taken = (await Promise.all([dialer(), dialer()])).flat();

    const repeated = taken.length - new Set(taken).size;
    expect(repeated, 'chamadas que os dois pegaram / calls both took').toBe(0);
    expect(taken).toHaveLength(6);
  });

  it('o segundo não espera o primeiro: pula as trancadas | the second does not wait for the first: it skips the locked ones', async () => {
    for (let i = 0; i < 6; i++) await insertCall('queued', null, i);

    const first = await pool.connect();
    const second = await pool.connect();
    try {
      await first.query('BEGIN');
      await second.query('BEGIN');
      await second.query(`SET LOCAL lock_timeout = '1s'`); // esperar vira erro / waiting becomes an error
      const a = await claimQueuedCalls(first, 3); // ainda sem COMMIT... / not committed yet...
      const b = await claimQueuedCalls(second, 3); // ...e o outro segue / ...and the other goes on
      await first.query('COMMIT');
      await second.query('COMMIT');

      expect(a).toHaveLength(3);
      expect(b).toHaveLength(3);
      expect(new Set([...a, ...b]).size).toBe(6);
    } finally {
      await first.query('ROLLBACK');
      await second.query('ROLLBACK');
      first.release();
      second.release();
    }
  });
});

describe('3.5 history of one number', () => {
  it('traz só as chamadas daquele número, as novas primeiro | brings only the calls of that number, newest first', async () => {
    const old = await insertCall('failed', null, 1);
    const recent = await insertCall('answered', 0, 2);
    expect((await callsByNumber(pool, '1101')).map((c) => c.id)).toEqual([recent, old]);
    expect(await callsByNumber(pool, '9999')).toEqual([]);
  });

  it('um texto malicioso não traz as chamadas dos outros | a malicious text does not bring the calls of others', async () => {
    await insertCall('answered', 0);
    expect(await callsByNumber(pool, "x' OR '1'='1")).toEqual([]);
  });
});

describe('3.6 transactions', () => {
  // Um pool à parte: uma conexão presa aqui não atrapalha os outros testes.
  // A separate pool: a connection stuck here does not disturb the other tests.
  const taken: pg.PoolClient[] = [];
  const watched = () =>
    ({
      connect: async () => {
        const client = await pool.connect();
        taken.push(client);
        return client;
      },
    }) as pg.Pool;
  afterEach(() => {
    for (const client of taken.splice(0)) {
      try {
        client.release();
      } catch {
        // já devolvida, como deve ser / already given back, as it should be
      }
    }
  });

  const add = (client: pg.PoolClient) =>
    client.query(
      `INSERT INTO calls (id, from_number, to_number, status) VALUES (gen_random_uuid(), '1', '2', 'queued')`,
    );

  it('confirma e devolve o resultado | commits and returns the result', async () => {
    const result = await withTransaction(watched(), async (client) => {
      await add(client);
      return 'done';
    });
    expect(result).toBe('done');
    expect((await statusSummary(pool)).total).toBe(1);
  });

  it('desfaz tudo quando dá erro, e lança o erro de novo | rolls everything back on an error, and rethrows it', async () => {
    const run = withTransaction(watched(), async (client) => {
      await add(client);
      throw new Error('business error');
    });
    await expect(run).rejects.toThrow('business error');
    expect((await statusSummary(pool)).total).toBe(0);
  });

  it('devolve a conexão ao pool, dando certo ou errado | gives the connection back to the pool, on success and on error', async () => {
    const busy = () => pool.totalCount - pool.idleCount;
    await withTransaction(watched(), async () => 'ok');
    expect(busy(), 'presas depois do sucesso / stuck after success').toBe(0);
    await withTransaction(watched(), async () => Promise.reject(new Error('x'))).catch(() => {});
    expect(busy(), 'presas depois do erro / stuck after an error').toBe(0);
  });
});
