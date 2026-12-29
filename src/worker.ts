import { Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { config } from './config.js';
import { createDialProcessor } from './dialer/dial-processor.js';
import { DIAL_QUEUE, type DialJob } from './dialer/dial-queue.js';
import { withTimeout } from './dialer/with-timeout.js';
import { createAgentSelector } from './domain/agent-selector.js';
import { CallEvents } from './domain/call-events.js';
import { CallHistory } from './history/call-history.js';
import { agentWorkload, statusSummary } from './infra/call-queries.js';
import { createPool } from './infra/db.js';
import { saveHistory } from './infra/history-table.js';
import { LegacySipTrunk } from './infra/legacy-sip-trunk.js';
import { LegacyTrunkAdapter } from './infra/legacy-trunk-adapter.js';
import { PostgresCallRepository } from './infra/postgres-call-repository.js';
import { SummaryCache } from './infra/summary-cache.js';
import { publishCallEvent } from './realtime/live-calls.js';

/**
 * O DISCADOR: um processo separado da API. Ele pega as chamadas da fila e liga.
 * The DIALER: a separate process from the API. It takes calls from the queue and dials.
 */
const MAX_RING_MS = 10_000;

const pool = createPool(config.databaseUrl);
const redis = new Redis(config.redisUrl, { maxRetriesPerRequest: null });
redis.on('error', (error) => console.error('Redis', error.message));
const events = new CallEvents();
const history = new CallHistory((entries) => saveHistory(pool, entries));
const cache = new SummaryCache(redis, () => statusSummary(pool), 10);
const selector = createAgentSelector(process.env.AGENT_SELECTOR ?? 'least-busy');
const trunk = new LegacyTrunkAdapter(new LegacySipTrunk());

for (const type of ['call.answered', 'call.failed'] as const) {
  events.on(type, (event) => history.add(event));
  events.on(type, () => cache.invalidate());
}
// O painel ao vivo quer saber de cada passo. / The live dashboard wants to know every step.
for (const type of ['call.dialing', 'call.retrying', 'call.answered', 'call.failed'] as const) {
  events.on(type, (event) => publishCallEvent(redis, event));
}
events.on('call.answered', (event) => console.log(`✅ atendida / answered  ${event.callId}`));
events.on('call.failed', (event) => console.log(`❌ falhou / failed      ${event.callId}`));

const processDial = createDialProcessor({
  repository: new PostgresCallRepository(pool),
  provider: { dial: (call) => withTimeout(trunk.dial(call), MAX_RING_MS) },
  events,
  pickAgent: async () => {
    const agents = await agentWorkload(pool);
    const agent = selector.pick(
      agents.map((a) => ({ id: a.agentId, extension: a.extension, load: a.answered, lastCallAt: a.lastCallAt })),
    );
    return agent?.id ?? null;
  },
});

const worker = new Worker<DialJob>(DIAL_QUEUE, processDial, { connection: redis, concurrency: 5 });
worker.on('failed', (job, error) => {
  console.log(`🔁 de novo / retry      ${job?.data.callId}  ${error.message}  (${job?.attemptsMade})`);
});
worker.on('error', (error) => console.error('Worker error', error.message));
console.log('Discador esperando chamadas / Dialer waiting for calls');

async function shutdown(): Promise<void> {
  await worker.close(); // espera as ligações em andamento / waits for calls in progress
  await history.flush();
  redis.disconnect();
  await pool.end();
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
