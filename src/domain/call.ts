import type { CallSnapshot, CallStatus, NewCall } from '../calls-api.js';

export const MAX_ATTEMPTS = 3;

/**
 * TAREFA 2.1: o coração da central. Toda regra sobre uma chamada mora aqui.
 *
 *   queued ──startDialing──▶ dialing ──answer──▶ answered   (fim / final)
 *     ▲                        │  │
 *     └────────requeue─────────┘  └────fail────▶ failed     (fim / final)
 *
 *   - startDialing soma 1 em attempts
 *   - requeue só vale se canRetry (attempts menor que MAX_ATTEMPTS)
 *   - qualquer outro caminho lança InvalidTransitionError e não muda nada
 *   - ninguém de fora muda o estado: sem setters, e toSnapshot() devolve uma cópia
 *
 * TASK 2.1: the heart of the call center. Every rule about a call lives here.
 *   - startDialing adds 1 to attempts
 *   - requeue is only valid if canRetry (attempts below MAX_ATTEMPTS)
 *   - any other path throws InvalidTransitionError and changes nothing
 *   - nobody outside changes the state: no setters, and toSnapshot() returns a copy
 */
export class Call {
  // Receba o estado aqui e guarde como private. / Receive the state here and keep it private.
  private constructor() {}

  /** Valida (ValidationError) e devolve uma chamada nova. / Validates and returns a new call. */
  static create(input: NewCall, now: Date = new Date()): Call {
    throw new Error('TODO 2.1');
  }

  /** Refaz uma chamada que veio do banco. Copie. / Rebuilds a call from the database. Copy it. */
  static restore(snapshot: CallSnapshot): Call {
    throw new Error('TODO 2.1');
  }

  get id(): string {
    throw new Error('TODO 2.1');
  }

  get status(): CallStatus {
    throw new Error('TODO 2.1');
  }

  get canRetry(): boolean {
    throw new Error('TODO 2.1');
  }

  startDialing(): void {
    throw new Error('TODO 2.1');
  }

  answer(agentId: number | null): void {
    throw new Error('TODO 2.1');
  }

  requeue(): void {
    throw new Error('TODO 2.1');
  }

  fail(reason: string): void {
    throw new Error('TODO 2.1');
  }

  toSnapshot(): CallSnapshot {
    throw new Error('TODO 2.1');
  }
}
