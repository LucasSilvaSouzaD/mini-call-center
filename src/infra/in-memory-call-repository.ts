import type { CallRepository } from '../domain/call-repository.js';
import type { Call } from '../domain/call.js';

/**
 * TAREFA 2.2: o repositório em memória. Guarde snapshots em um Map, não objetos Call:
 * em um banco de verdade, uma mudança que ninguém salvou não aparece para os outros.
 *
 * TASK 2.2: the in-memory repository. Keep snapshots in a Map, not Call objects: with a
 * real database, a change nobody saved is not visible to others.
 */
export class InMemoryCallRepository implements CallRepository {
  async save(call: Call): Promise<void> {
    throw new Error('TODO 2.2');
  }

  async findById(id: string): Promise<Call | null> {
    throw new Error('TODO 2.2');
  }
}
