import { Queue, Worker } from 'bullmq';
import type { Redis } from 'ioredis';
import type pg from 'pg';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CallService } from '../../src/application/call-service.js';
import { createDialProcessor } from '../../src/dialer/dial-processor.js';
import { DIAL_QUEUE, enqueueDial, type DialJob } from '../../src/dialer/dial-queue.js';
import { CallEvents } from '../../src/domain/call-events.js';
import type { DialResult } from '../../src/domain/telephony-provider.js';
import { CallHistory } from '../../src/history/call-history.js';
import { createApp } from '../../src/http/app.js';
import { agentWorkload, statusSummary } from '../../src/infra/call-queries.js';
import { saveHistory } from '../../src/infra/history-table.js';
import { postgresReports } from '../../src/infra/postgres-reports.js';
import { PostgresCallRepository } from '../../src/infra/postgres-call-repository.js';
import { createTestPool, createTestRedis, waitFor } from '../support/infra.js';

// A central inteira, com PostgreSQL e Redis de verdade. Só a operadora é falsa,
// porque é a única parte que não é nossa.
// The whole call center, with real PostgreSQL and Redis. Only the telephony company
// is fake, because it is the one part we do not own.
let pool: pg.Pool;
let redis: Redis;
let queue: Queue<DialJob>;
let worker: Worker<DialJob>;
let app: ReturnType<typeof createApp>;
const results: DialResult[] = [
  { outcome: 'failed', reason: 'busy' },
  { outcome: 'failed', reason: 'no_answer' },
  { outcome: 'answered' },
];

beforeAll(async () => {
  pool = await createTestPool();
  redis = await createTestRedis();
  queue = new Queue<DialJob>(DIAL_QUEUE, { connection: redis });
  const repository = new PostgresCallRepository(pool);
  const events = new CallEvents();
  events.on('call.created', (event) => enqueueDial(queue, event.callId, 20));
  const history = new CallHistory((entries) => saveHistory(pool, entries));
  for (const type of ['call.created', 'call.answered'] as const) events.on(type, (e) => history.add(e));
  const processor = createDialProcessor({
    repository,
    events,
    provider: { dial: async () => results.shift() ?? { outcome: 'answered' } },
    pickAgent: async () => (await agentWorkload(pool))[0]?.agentId ?? null,
  });
  worker = new Worker<DialJob>(DIAL_QUEUE, processor, { connection: redis });
  app = createApp({ calls: new CallService(repository, events), reports: postgresReports(pool, () => statusSummary(pool)) });
});

afterAll(async () => {
  await worker?.close();
  await queue?.close();
  redis?.disconnect();
  await pool?.end();
});

describe('5.2 acceptance', () => {
  it('um número formatado, ocupado, sem resposta, e na terceira alguém atende | a formatted number, busy, no answer, and the third time someone answers', async () => {
    const created = await request(app).post('/calls').send({ from: '1000', to: '(11) 99999-0000' });
    expect(created.status).toBe(201);
    const getCall = async () => (await request(app).get(`/calls/${created.body.id}`)).body;

    await waitFor(async () => (await getCall()).status === 'answered');

    expect(await getCall()).toMatchObject({ attempts: 3, agentId: expect.any(Number) });
    expect((await request(app).get('/reports/summary')).body).toMatchObject({ total: 1, answered: 1 });

    // O histórico conta a mesma história. / The history tells the same story.
    const types = async () =>
      (await pool.query<{ type: string }>('SELECT type FROM call_history ORDER BY at, id')).rows.map((r) => r.type);
    await waitFor(async () => (await types()).length === 2);
    expect(await types()).toEqual(['call.created', 'call.answered']);
  });
});
