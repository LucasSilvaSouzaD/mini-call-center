import { isPhone, type CallsApi, type CallSnapshot, type NewCall } from '../calls-api.js';
import { ValidationError } from '../errors.js';
import { randomUUID } from 'node:crypto'

/**
 * A central mais simples possível: as chamadas ficam na memória, em um Map.
 * É o que roda com `npm run dev:memory`, sem Docker.
 *
 * The simplest possible call center: the calls stay in memory, in a Map.
 * It is what runs with `npm run dev:memory`, without Docker.
 */
export class SimpleCalls implements CallsApi {
  private readonly calls = new Map<string, CallSnapshot>();

  async create(input: NewCall): Promise<CallSnapshot> {
    const {from, to} = input

    if (!isPhone(from) || !isPhone(to)) throw new ValidationError('from e to precisam ser telefones validos')

    const call: CallSnapshot = {
      id: randomUUID(),
      from,
      to,
      status: 'queued',
      attempts: 0,                         // ainda não discou nenhuma vez
      agentId: null,                       // nenhum atendente pegou
      failureReason: null,                 // ainda não falhou
      createdAt: new Date().toISOString(), // quando foi criada
    }

    this.calls.set(call.id, call);
    return call
  }

  async findById(id: string): Promise<CallSnapshot | null> {
    return this.calls.get(id) ?? null
  }
}
