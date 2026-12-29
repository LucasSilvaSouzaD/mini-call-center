import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import type pg from 'pg';

const folder = path.resolve('db/migrations');

/**
 * PRONTO. Roda cada arquivo .sql uma vez, em ordem, cada um em uma transação.
 * GIVEN. Runs each .sql file once, in order, each one in a transaction.
 */
export async function migrate(pool: pg.Pool): Promise<string[]> {
  await pool.query('CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY)');
  const done = new Set(
    (await pool.query<{ name: string }>('SELECT name FROM migrations')).rows.map((r) => r.name),
  );
  const files = (await readdir(folder)).filter((f) => f.endsWith('.sql')).sort();
  const applied: string[] = [];

  for (const file of files) {
    if (done.has(file)) continue;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(await readFile(path.join(folder, file), 'utf8'));
      await client.query('INSERT INTO migrations (name) VALUES ($1)', [file]);
      await client.query('COMMIT');
      applied.push(file);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
  return applied;
}

/**
 * Apaga tudo deste banco. Só para dados locais de treino.
 * Deletes everything in this database. Local training data only.
 */
export async function resetDatabase(pool: pg.Pool): Promise<void> {
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
}
