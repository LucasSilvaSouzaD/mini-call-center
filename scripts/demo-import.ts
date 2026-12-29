// Importa 2 milhões de contatos de mentira e mostra o pico de memória.
// Imports 2 million fake contacts and shows the peak memory.
//   npm run demo:import               2 milhões / 2 million
//   npm run demo:import -- 200000     quantos quiser / as many as you want
import { Readable } from 'node:stream';
import { importCsv } from '../src/campaigns/import-csv.js';

const contacts = Number(process.argv[2] ?? 2_000_000);
const LINES = 1_000;

function* spreadsheet() {
  const piece = Buffer.from('1000,+5511999990000\n'.repeat(LINES));
  for (let sent = 0; sent < contacts; sent += LINES) yield piece;
}

const base = process.memoryUsage().rss;
let peak = base;
const measure = () => (peak = Math.max(peak, process.memoryUsage().rss));

let saved = 0;
const start = performance.now();
const result = await importCsv(Readable.from(spreadsheet()), 1_000, async () => {
  if (saved++ % 50 === 0) measure();
  await new Promise((resolve) => setImmediate(resolve)); // o banco / the database
});
measure();
console.log(result);
console.log(`Memória a mais / extra memory: ${Math.round((peak - base) / 1024 / 1024)} MB`);
console.log(`Tempo / time: ${((performance.now() - start) / 1000).toFixed(1)} s`);
