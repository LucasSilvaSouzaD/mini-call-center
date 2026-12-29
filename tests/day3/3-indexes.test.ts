import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestPool } from '../support/infra.js';
import { seedCalls } from '../support/seed.js';

let pool: pg.Pool;
beforeAll(async () => {
  pool = await createTestPool();
  await seedCalls(pool, 100_000);
});
afterAll(() => pool?.end());

async function planOf(sql: string): Promise<string> {
  const { rows } = await pool.query<{ 'QUERY PLAN': string }>(`EXPLAIN ${sql}`);
  return rows.map((r) => r['QUERY PLAN']).join('\n');
}

describe('3.5 indexes, with 100,000 calls', () => {
  it.each([
    ['próximas chamadas para discar', 'next calls to dial', `SELECT * FROM calls WHERE status = 'queued' ORDER BY created_at LIMIT 20`],
    [
      'histórico de um número',
      'history of one number',
      `SELECT * FROM calls WHERE to_number = '+5511999999942' ORDER BY created_at DESC LIMIT 20`,
    ],
  ])('%s: lê só as linhas necessárias, já em ordem | %s: reads only the rows it needs, already in order', async (_pt, _en, sql) => {
    const plan = await planOf(sql);
    expect(plan, 'ainda lê a tabela inteira / still reads the whole table').not.toContain('Seq Scan');
    expect(plan, 'ainda ordena depois de ler / still sorts after reading').not.toContain('Sort');
    expect(plan, 'ainda lê linhas para jogar fora / still reads rows only to discard them').not.toContain('Filter');
  });
});
