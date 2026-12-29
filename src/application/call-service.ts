import type { CallsApi, CallSnapshot, NewCall } from '../calls-api.js';
import type { CallEvents } from '../domain/call-events.js';
import type { CallRepository } from '../domain/call-repository.js';

/**
 * TAREFA 2.6: o caso de uso "criar uma chamada". Crie, salve e SÓ ENTÃO avise
 * 'call.created'. Ele só conhece interfaces: amanhã funciona com PostgreSQL sem mudar
 * uma linha.
 *
 * TASK 2.6: the "create a call" use case. Create it, save it, and ONLY THEN publish
 * 'call.created'. It only knows interfaces: tomorrow it works with PostgreSQL without
 * changing a line.
 */
export class CallService implements CallsApi {
  constructor(
    private readonly repository: CallRepository,
    private readonly events: CallEvents,
  ) {}

  async create(input: NewCall): Promise<CallSnapshot> {
    throw new Error('TODO 2.6');
  }

  async findById(id: string): Promise<CallSnapshot | null> {
    throw new Error('TODO 2.6');
  }
}
