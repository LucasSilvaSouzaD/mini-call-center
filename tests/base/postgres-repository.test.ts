import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Call } from '../../src/domain/call.js';
import { PostgresCallRepository } from '../../src/infra/postgres-call-repository.js';
import { createTestPool } from '../support/infra.js';
import { repositoryContract } from '../support/repository-contract.js';

let pool: pg.Pool;
beforeAll(async () => {
  pool = await createTestPool();
});
afterAll(() => pool?.end());

describe('base PostgresCallRepository: same contract as the in-memory one', () => {
  repositoryContract(() => new PostgresCallRepository(pool));

  it('manda os valores como parâmetros, nunca dentro do SQL | sends values as parameters, never inside the SQL text', async () => {
    const sent: { text: string; values: unknown[] }[] = [];
    const spy = {
      query: async (text: string, values: unknown[] = []) => {
        sent.push({ text, values });
        return { rows: [], rowCount: 0 };
      },
    };
    const call = Call.create({ from: '1000', to: '+5511977776666' });
    await new PostgresCallRepository(spy as never).save(call);

    expect(sent.length).toBeGreaterThan(0);
    expect(sent.some((q) => q.values.includes('+5511977776666'))).toBe(true);
    expect(sent.some((q) => q.text.includes('+5511977776666'))).toBe(false);
  });
});
