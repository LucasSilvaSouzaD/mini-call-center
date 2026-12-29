import { config } from '../src/config.js';
import { createPool } from '../src/infra/db.js';

const queries = {
  'Próximas chamadas para discar / Next calls to dial': `SELECT * FROM calls WHERE status = 'queued' ORDER BY created_at LIMIT 20`,
  'Histórico de um número / History of one number': `SELECT * FROM calls WHERE to_number = '+5511999999942' ORDER BY created_at DESC LIMIT 20`,
};

const pool = createPool(config.databaseUrl);
try {
  for (const [name, sql] of Object.entries(queries)) {
    const { rows } = await pool.query<{ 'QUERY PLAN': string }>(`EXPLAIN (ANALYZE, BUFFERS) ${sql}`);
    console.log(`\n# ${name}\n${rows.map((r) => r['QUERY PLAN']).join('\n')}`);
  }
} finally {
  await pool.end();
}
