import { randomUUID } from 'node:crypto';
import type { CallSnapshot, CallStatus, NewCall } from '../calls-api.js';
import { InvalidTransitionError } from '../errors.js';
import { PhoneNumber } from './phone-number.js';

/** Quantas vezes ligamos para a mesma pessoa. / How many times we call the same person. */
export const MAX_ATTEMPTS = 3;

/**
 * Uma chamada e suas regras. No DDD, é a raiz do agregado: toda mudança passa por aqui.
 * A call and its rules. In DDD, it is the aggregate root: every change goes through here.
 *
 *   queued ──startDialing──▶ dialing ──answer──▶ answered (fim / end)
 *     ▲                        │ └─────fail────▶ failed   (fim / end)
 *     └───────requeue──────────┘
 */
export class Call {
  private constructor(private readonly state: CallSnapshot) {}

  static create(input: NewCall, now: Date = new Date()): Call {
    return new Call({
      id: randomUUID(),
      from: PhoneNumber.parse(input.from).value,
      to: PhoneNumber.parse(input.to).value,
      status: 'queued',
      attempts: 0,
      agentId: null,
      failureReason: null,
      createdAt: now.toISOString(),
    });
  }

  static restore(snapshot: CallSnapshot): Call {
    return new Call(snapshot);
  }

  get id(): string {
    return this.state.id;
  }

  get status(): CallStatus {
    return this.state.status;
  }

  get canRetry(): boolean {
    return this.state.attempts < MAX_ATTEMPTS;
  }

  startDialing(): void {
    this.move('queued', 'dialing');
    this.state.attempts++;
  }

  answer(agentId: number | null): void {
    this.state.status = 'answered';
    this.state.agentId = agentId;
  }

  requeue(): void {
    if (!this.canRetry) throw new InvalidTransitionError(this.state.status, 'queued');
    this.move('dialing', 'queued');
  }

  fail(reason: string): void {
    this.move('dialing', 'failed');
    this.state.failureReason = reason;
  }

  toSnapshot(): CallSnapshot {
    return this.state;
  }

  private move(from: CallStatus, to: CallStatus): void {
    if (this.state.status !== from) throw new InvalidTransitionError(this.state.status, to);
    this.state.status = to;
  }
}
