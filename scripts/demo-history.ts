// Um pico: 500 chamadas terminam quase juntas. Quantas gravações o banco recebe?
// A peak: 500 calls end almost together. How many writes does the database get?
import { setTimeout as sleep } from 'node:timers/promises';
import { CallHistory } from '../src/history/call-history.js';

const batches: number[] = [];
const history = new CallHistory(async (entries) => void batches.push(entries.length));

for (let i = 0; i < 500; i++) {
  setTimeout(() => history.add({ type: 'call.answered', callId: String(i) }), 10);
}
await sleep(100);
await history.flush();

const events = batches.reduce((sum, size) => sum + size, 0);
console.log(`Eventos / events:     ${events}`);
console.log(`INSERTs no banco:     ${batches.length}`);
console.log(`Maior lote / biggest: ${Math.max(...batches)}`);
