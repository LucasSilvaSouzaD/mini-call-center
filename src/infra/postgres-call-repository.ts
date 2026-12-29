import type { CallStatus } from '../calls-api.js';
import type { CallRepository } from '../domain/call-repository.js';
import { Call } from '../domain/call.js';
import type { Queryable } from './db.js';

interface CallRow {
  id: string;
  from_number: string;
  to_number: string;
  status: CallStatus;
  attempts: number;
  agent_id: number | null;
  failure_reason: string | null;
  created_at: Date;
}

const UUID = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

/** O repositório de verdade. O domínio não sabe que ele usa SQL. / The real one. The domain does not know about SQL. */
export class PostgresCallRepository implements CallRepository {
  constructor(private readonly db: Queryable) {}

  async save(call: Call): Promise<void> {
    const s = call.toSnapshot();
    await this.db.query(
      `INSERT INTO calls
         (id, from_number, to_number, status, attempts, agent_id, failure_reason, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (id) DO UPDATE
         SET status = EXCLUDED.status,
             attempts = EXCLUDED.attempts,
             agent_id = EXCLUDED.agent_id,
             failure_reason = EXCLUDED.failure_reason`,
      [s.id, s.from, s.to, s.status, s.attempts, s.agentId, s.failureReason, s.createdAt],
    );
  }

  async findById(id: string): Promise<Call | null> {
    // O PostgreSQL dá erro com uuid malformado; para quem chamou é só "não achei".
    // PostgreSQL throws on a malformed uuid; for the caller it is just "not found".
    if (!UUID.test(id)) return null;
    const { rows } = await this.db.query<CallRow>('SELECT * FROM calls WHERE id = $1', [id]);
    const row = rows[0];
    if (!row) return null;
    return Call.restore({
      id: row.id,
      from: row.from_number,
      to: row.to_number,
      status: row.status,
      attempts: row.attempts,
      agentId: row.agent_id,
      failureReason: row.failure_reason,
      createdAt: row.created_at.toISOString(),
    });
  }
}
