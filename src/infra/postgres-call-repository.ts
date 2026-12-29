import type { CallRepository } from '../domain/call-repository.js';
import type { Call } from '../domain/call.js';
import type { Queryable } from './db.js';

/**
 * TAREFA 3.1: o mesmo contrato do repositório em memória, agora na tabela `calls`
 * (veja db/migrations/001_tables.sql).
 *   save      um INSERT ... ON CONFLICT (id) DO UPDATE
 *   findById  SELECT e depois Call.restore, trocando from_number por from etc.
 *   Sempre use $1, $2... Nunca ponha um valor dentro do texto do SQL.
 *   Id que não é uuid dá erro no PostgreSQL; aqui deve virar null.
 *
 * TASK 3.1: the same contract as the in-memory repository, now in the `calls` table
 * (see db/migrations/001_tables.sql).
 *   save      one INSERT ... ON CONFLICT (id) DO UPDATE
 *   findById  SELECT and then Call.restore, turning from_number into from, and so on
 *   Always use $1, $2... Never put a value inside the SQL text.
 *   An id that is not a uuid is an error in PostgreSQL; here it must become null.
 */
export class PostgresCallRepository implements CallRepository {
  constructor(private readonly db: Queryable) {}

  async save(call: Call): Promise<void> {
    throw new Error('TODO 3.1');
  }

  async findById(id: string): Promise<Call | null> {
    throw new Error('TODO 3.1');
  }
}
