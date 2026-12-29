import { Redis } from 'ioredis';
import pg from 'pg';
import { config } from '../../src/config.js';
import { createPool } from '../../src/infra/db.js';
import { migrate, resetDatabase } from '../../src/infra/migrations.js';

const TEST_DB = 'callcenter_test';

/**
 * Um banco limpo só para os testes, separado do que você usa no `npm run dev`.
 * A clean database just for the tests, separate from the one `npm run dev` uses.
 */
export async function createTestPool(): Promise<pg.Pool> {
  const admin = new pg.Client({ connectionString: config.databaseUrl });
  try {
    await admin.connect();
  } catch {
    throw new Error('PostgreSQL: npm run infra:up');
  }
  const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [TEST_DB]);
  if (exists.rowCount === 0) await admin.query(`CREATE DATABASE ${TEST_DB}`);
  await admin.end();

  const url = new URL(config.databaseUrl);
  url.pathname = `/${TEST_DB}`;
  const pool = createPool(url.toString());
  await resetDatabase(pool);
  await migrate(pool);
  return pool;
}

/**
 * O banco 15 do Redis: os testes nunca mexem nos dados do `npm run dev`.
 * Redis database 15: the tests never touch the data of `npm run dev`.
 */
export async function createTestRedis(): Promise<Redis> {
  const redis = new Redis(config.redisUrl, {
    db: 15,
    lazyConnect: true,
    maxRetriesPerRequest: null,
    retryStrategy: () => null,
  });
  redis.on('error', () => {});
  try {
    await redis.connect();
  } catch {
    throw new Error('Redis: npm run infra:up');
  }
  await redis.flushdb();
  return redis;
}

export async function waitFor(check: () => Promise<boolean> | boolean, ms = 8_000): Promise<void> {
  const deadline = Date.now() + ms;
  while (!(await check())) {
    if (Date.now() > deadline) throw new Error('Timed out waiting for the condition');
    await new Promise((r) => setTimeout(r, 25));
  }
}
