import type pg from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Queryable } from '../../src/infra/db.js';
import { CSV_HEADER, exportCalls } from '../../src/infra/export-calls.js';
import { createTestPool } from '../support/infra.js';
import { seedCalls } from '../support/seed.js';

let pool: pg.Pool;
let queries: string[];
let counting: Queryable;

beforeAll(async () => {
  pool = await createTestPool();
});
beforeEach(async () => {
  await pool.query('DELETE FROM calls');
  queries = [];
  counting = {
    query: (text, values) => {
      queries.push(text);
      return pool.query(text, values);
    },
  };
});
afterAll(() => pool?.end());

async function readAll(pageSize: number): Promise<string[]> {
  const chunks: string[] = [];
  for await (const chunk of exportCalls(counting, pageSize)) chunks.push(chunk);
  return chunks;
}

describe('3.6 exportCalls ', () => {
  it('sem chamadas, exporta só o cabeçalho | exports only the header when there are no calls', async () => {
    expect((await readAll(10)).join('')).toBe(CSV_HEADER);
  });

  it('escreve uma linha por chamada | writes one line per call', async () => {
    await pool.query(
      `INSERT INTO calls (id, from_number, to_number, status, created_at)
       VALUES ('0b0e7a0e-0000-4000-8000-000000000001', '1000', '+5511999990000', 'answered', '2027-01-04 17:00Z')`,
    );
    expect((await readAll(10)).join('')).toBe(
      `${CSV_HEADER}0b0e7a0e-0000-4000-8000-000000000001,1000,+5511999990000,answered,2027-01-04T17:00:00.000Z\n`,
    );
  });

  it.each([95, 100])('exporta %i chamadas, cada uma uma vez, em páginas de 10 | exports %i calls, each exactly once, in pages of 10', async (amount: number) => {
    await seedCalls(pool, amount);
    const chunks = await readAll(10);
    const ids = chunks
      .join('')
      .trimEnd()
      .split('\n')
      .slice(1)
      .map((line) => line.split(',')[0]);

    expect(ids).toHaveLength(amount);
    expect(new Set(ids).size).toBe(amount);
    for (const chunk of chunks) expect(chunk.trimEnd().split('\n').length).toBeLessThanOrEqual(10);
  });

  it('não usa OFFSET | does not use OFFSET', async () => {
    await seedCalls(pool, 30);
    await readAll(10);
    expect(queries.length).toBeGreaterThan(1);
    expect(queries.join(' ')).not.toMatch(/offset/i);
  });

  it('só busca a próxima página quando alguém pede | fetches the next page only when the reader asks for it', async () => {
    await seedCalls(pool, 100);
    const reader = exportCalls(counting, 10);
    await reader.next(); // cabeçalho / header
    await reader.next(); // primeira página / first page
    expect(queries).toHaveLength(1);
    await reader.return(undefined);
  });
});
