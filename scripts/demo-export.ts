// Exporta a tabela inteira e mostra quanto levou cada décimo do caminho.
// Exports the whole table and shows how long each tenth of the way took.
import { config } from '../src/config.js';
import { createPool } from '../src/infra/db.js';
import { exportCalls } from '../src/infra/export-calls.js';

const pool = createPool(config.databaseUrl);
try {
  const { rows } = await pool.query<{ total: number }>('SELECT count(*)::int AS total FROM calls');
  const total = rows[0]?.total ?? 0;
  const page = Math.max(1, Math.min(10_000, Math.ceil(total / 100)));
  const pages = Math.max(1, Math.ceil(total / page));
  console.log(`Exportando / Exporting: ${total.toLocaleString('en-US')} chamadas / calls`);

  const start = performance.now();
  let mark = start;
  let done = -1; // o primeiro pedaço é o cabeçalho / the first chunk is the header
  for await (const _chunk of exportCalls(pool, page)) {
    done++;
    if (done > 0 && done % Math.ceil(pages / 10) === 0) {
      const now = performance.now();
      console.log(`${String(Math.round((done / pages) * 100)).padStart(4)}%  ${(now - mark).toFixed(0).padStart(6)} ms`);
      mark = now;
    }
  }
  console.log(`Total ${((performance.now() - start) / 1000).toFixed(1)} s`);
} finally {
  await pool.end();
}
