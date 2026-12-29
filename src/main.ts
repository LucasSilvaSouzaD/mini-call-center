import { SimpleCalls } from './application/simple-calls.js';
import { config } from './config.js';
import { createApp } from './http/app.js';

/**
 * A API. É o ÚNICO lugar que escolhe quais classes são usadas, e cresce com você:
 *   Dia 2  calls: new CallService(new InMemoryCallRepository(), events)
 *   Dia 3  troque InMemoryCallRepository por PostgresCallRepository
 *   Dia 4  events.on('call.created', ...) põe a chamada na fila
 * O fim de cada guia mostra a mudança do dia.
 *
 * The API. The ONLY place that chooses which classes are used, and it grows with you:
 *   Day 2  calls: new CallService(new InMemoryCallRepository(), events)
 *   Day 3  replace InMemoryCallRepository with PostgresCallRepository
 *   Day 4  events.on('call.created', ...) puts the call in the queue
 * The end of each guide shows the change of the day.
 */
const app = createApp({ calls: new SimpleCalls() });

const server = app.listen(config.port, () => {
  console.log(`API: http://localhost:${config.port}`);
});

// Termina as requisições em andamento antes de sair.
// Finishes the requests in progress before leaving.
function shutdown(): void {
  server.close();
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
