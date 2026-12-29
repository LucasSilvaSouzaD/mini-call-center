// Dois discadores esvaziam a mesma fila no PostgreSQL. Alguém recebeu duas ligações?
// Usa o banco dos testes, então as suas chamadas não mudam.
// Two dialers empty the same PostgreSQL queue. Did anyone get two calls?
// It uses the test database, so your calls do not change.
import { claimQueuedCalls, withTransaction } from '../src/infra/call-queries.js';
import { createTestPool } from '../tests/support/infra.js';

const CALLS = 60;
const pool = await createTestPool();
try {
  await pool.query(
    `INSERT INTO calls (id, from_number, to_number, status)
     SELECT gen_random_uuid(), '1000', '+5511999990000', 'queued' FROM generate_series(1, $1::int)`,
    [CALLS],
  );
  const dialed = new Map<string, number>();
  const dialer = async () => {
    while (true) {
      const ids = await withTransaction(pool, (client) => claimQueuedCalls(client, 10));
      if (ids.length === 0) return;
      for (const id of ids) dialed.set(id, (dialed.get(id) ?? 0) + 1);
    }
  };
  await Promise.all([dialer(), dialer()]);

  const twice = [...dialed.values()].filter((times) => times > 1).length;
  console.log(`Pessoas na fila / people in the queue:      ${CALLS}`);
  console.log(`Receberam mais de uma / got more than one:  ${twice}`);
} finally {
  await pool.end();
}
