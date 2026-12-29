import { isPhone, type CallsApi, type CallSnapshot, type NewCall } from '../calls-api.js';
import { ValidationError } from '../errors.js';
import { randomUUID } from 'node:crypto'

/**
 * TAREFA 1.1: a primeira versão da central guarda as chamadas na memória, em um Map.
 *   create    1. confira from e to com isPhone(); se errado, lance ValidationError
 *             2. monte um CallSnapshot: id de randomUUID() (node:crypto), status
 *                'queued', attempts 0, agentId e failureReason null, e a data
 *             3. guarde no Map e devolva
 *   findById  devolva a chamada, ou null se não existir
 *
 * TASK 1.1: the first version of the call center keeps the calls in memory, in a Map.
 *   create    1. check from and to with isPhone(); if wrong, throw ValidationError
 *             2. build a CallSnapshot: id from randomUUID() (node:crypto), status
 *                'queued', attempts 0, agentId and failureReason null, and the date
 *             3. store it in the Map and return it
 *   findById  return the call, or null if it does not exist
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
