import pg from 'pg';

/**
 * Qualquer coisa que roda uma query: o pool ou um client em uma transação.
 * Anything that runs a query: the pool or one client inside a transaction.
 */
export interface Queryable {
  query<R extends pg.QueryResultRow = pg.QueryResultRow>(
    text: string,
    values?: unknown[],
  ): Promise<pg.QueryResult<R>>;
}

export function createPool(connectionString: string, max = 10): pg.Pool {
  const pool = new pg.Pool({ connectionString, max });
  // Sem isto, uma conexão parada que cai derrubaria o processo.
  // Without this, an idle connection that drops would crash the process.
  pool.on('error', (error) => console.error('Idle PostgreSQL client error', error.message));
  return pool;
}
