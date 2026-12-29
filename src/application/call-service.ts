import type { CallsApi, CallSnapshot, NewCall } from '../calls-api.js';
import type { CallEvents } from '../domain/call-events.js';
import type { CallRepository } from '../domain/call-repository.js';
import { Call } from '../domain/call.js';

/**
 * O caso de uso "pedir uma chamada". Ele só coordena: as regras moram em Call, e quem
 * guarda e quem escuta chegam de fora.
 * The "request a call" use case. It only coordinates: the rules live in Call, and who
 * stores and who listens come from outside.
 */
export class CallService implements CallsApi {
  constructor(
    private readonly repository: CallRepository,
    private readonly events: CallEvents,
  ) {}

  async create(input: NewCall): Promise<CallSnapshot> {
    const call = Call.create(input);
    await this.repository.save(call);
    // Só depois de salvar: um ouvinte pode buscar a chamada na hora.
    // Only after saving: a listener may look for the call right away.
    await this.events.publish({ type: 'call.created', callId: call.id });
    return call.toSnapshot();
  }

  async findById(id: string): Promise<CallSnapshot | null> {
    return (await this.repository.findById(id))?.toSnapshot() ?? null;
  }
}
