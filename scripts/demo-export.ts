// Exporta a tabela inteira duas vezes: com OFFSET (abaixo) e com o SEU exportCalls.
// Exports the whole table twice: with OFFSET (below) and with YOUR exportCalls.
import { config } from '../src/config.js';
import { createPool } from '../src/infra/db.js';
import { exportCalls } from '../src/infra/export-calls.js';

const PAGE = 10_000;
const pool = createPool(config.databaseUrl);

async function* withOffset(): AsyncGenerator<string> {
  for (let offset = 0; ; offset += PAGE) {
    const { rows } = await pool.query(
      `SELECT id, from_number, to_number, status, created_at
         FROM calls ORDER BY id LIMIT ${PAGE} OFFSET ${offset}`,
    );
    if (rows.length === 0) return;
    yield rows.map((r) => Object.values(r).join(',')).join('\n');
  }
}

async function measure(name: string, chunks: AsyncGenerator<string>): Promise<void> {
  const start = performance.now();
  for await (const _chunk of chunks) {
    // Um relatório real mandaria cada pedaço ao cliente. / A real one would send each chunk.
  }
  console.log(`${name.padEnd(12)} ${((performance.now() - start) / 1000).toFixed(1).padStart(6)} s`);
}

try {
  const { rows } = await pool.query<{ total: number }>('SELECT count(*)::int AS total FROM calls');
  console.log(`Exportando / Exporting: ${rows[0]?.total.toLocaleString('en-US')} chamadas / calls`);
  await measure('OFFSET', withOffset());
  await measure('seu / yours', exportCalls(pool, PAGE));
} finally {
  await pool.end();
}
