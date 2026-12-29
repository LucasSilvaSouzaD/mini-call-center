import { Queue } from 'bullmq';
import express from 'express';
import { Redis } from 'ioredis';
import { CallService } from './application/call-service.js';
import { config } from './config.js';
import { DIAL_QUEUE, enqueueDial, type DialJob } from './dialer/dial-queue.js';
import { CallEvents } from './domain/call-events.js';
import { CallHistory } from './history/call-history.js';
import { createApp } from './http/app.js';
import { statusSummary } from './infra/call-queries.js';
import { createPool } from './infra/db.js';
import { saveHistory } from './infra/history-table.js';
import { PostgresCallRepository } from './infra/postgres-call-repository.js';
import { postgresReports } from './infra/postgres-reports.js';
import { SummaryCache } from './infra/summary-cache.js';
import { LiveCalls, onCallEvent, publishCallEvent } from './realtime/live-calls.js';

/**
 * A API. É o ÚNICO lugar que escolhe as classes de verdade e liga uma na outra.
 * Leia de cima para baixo: é o mapa do sistema.
 * The API. The ONLY place that chooses the real classes and connects them.
 * Read it from top to bottom: it is the map of the system.
 */
const pool = createPool(config.databaseUrl);
// Redis fora do ar: melhor falhar logo do que deixar a requisição esperando.
// Redis down: better to fail fast than to leave the request waiting.
const redis = new Redis(config.redisUrl, { maxRetriesPerRequest: 1 });
const subscriber = redis.duplicate({ maxRetriesPerRequest: null });
for (const connection of [redis, subscriber]) {
  connection.on('error', (error) => console.error('Redis', error.message));
}
const queue = new Queue<DialJob>(DIAL_QUEUE, { connection: redis });
queue.on('error', () => {}); // já mostrado acima / already shown above
const history = new CallHistory((entries) => saveHistory(pool, entries));
const cache = new SummaryCache(redis, () => statusSummary(pool), 10);

// Quem quer saber que uma chamada foi criada. / Who wants to know that a call was created.
const events = new CallEvents();
events.on('call.created', (event) => history.add(event));
events.on('call.created', (event) => enqueueDial(queue, event.callId));
events.on('call.created', () => cache.invalidate());
events.on('call.created', (event) => publishCallEvent(redis, event));

const app = createApp({
  calls: new CallService(new PostgresCallRepository(pool), events),
  reports: postgresReports(pool, () => cache.get()),
});
app.use(express.static('public')); // o painel em React / the React dashboard

const server = app.listen(config.port, () => {
  console.log(`API e painel / API and dashboard: http://localhost:${config.port}`);
});

const live = new LiveCalls(server);
await onCallEvent(subscriber, (event) => live.broadcast(event));

async function shutdown(): Promise<void> {
  subscriber.disconnect();
  await live.close();
  await new Promise((resolve) => server.close(resolve)); // termina as requisições / finishes requests
  await history.flush();
  await queue.close();
  redis.disconnect();
  await pool.end();
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
