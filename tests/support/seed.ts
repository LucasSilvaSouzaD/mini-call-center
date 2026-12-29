import type pg from 'pg';

/**
 * Chamadas de mentira: ~1% na fila, 1% discando, 78% atendidas e 20% com falha.
 * Fake calls: ~1% queued, 1% dialing, 78% answered and 20% failed.
 */
export async function seedCalls(pool: pg.Pool, amount: number): Promise<void> {
  await pool.query(
    `INSERT INTO calls (id, from_number, to_number, status, attempts, agent_id, created_at)
     SELECT gen_random_uuid(),
            '1000',
            '+5511' || lpad((n % 50)::text, 9, '9'),
            CASE WHEN n % 100 = 0 THEN 'queued'
                 WHEN n % 100 = 1 THEN 'dialing'
                 WHEN n % 100 < 80 THEN 'answered'
                 ELSE 'failed' END,
            1,
            CASE WHEN n % 100 BETWEEN 2 AND 79
                 THEN (SELECT min(id) FROM agents) + n % 2 END,
            now() - n * interval '1 minute'
       FROM generate_series(1, $1::int) AS n`,
    [amount],
  );
  await pool.query('ANALYZE calls');
}
