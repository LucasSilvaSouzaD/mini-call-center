import type { CallSnapshot } from '../calls-api.js';
import type { CallRepository } from '../domain/call-repository.js';
import { Call } from '../domain/call.js';

/** Para testes rápidos, sem banco. / For fast tests, without a database. */
export class InMemoryCallRepository implements CallRepository {
  // Snapshots, não objetos: mudança não salva não pode aparecer para os outros.
  // Snapshots, not objects: an unsaved change must not be visible to others.
  private readonly rows = new Map<string, CallSnapshot>();

  async save(call: Call): Promise<void> {
    this.rows.set(call.id, call.toSnapshot());
  }

  async findById(id: string): Promise<Call | null> {
    const row = this.rows.get(id);
    return row ? Call.restore(row) : null;
  }
}
