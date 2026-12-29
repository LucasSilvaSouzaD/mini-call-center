// retrying = não deu certo, volta para a fila / did not work, back to the queue
export type CallEventType =
  | 'call.created'
  | 'call.dialing'
  | 'call.retrying'
  | 'call.answered'
  | 'call.failed';

export interface CallEvent {
  type: CallEventType;
  callId: string;
}

export type CallListener = (event: CallEvent) => void | Promise<void>;

/**
 * Quem cria a chamada só avisa "aconteceu". Quem se interessa, escuta. Padrão OBSERVER.
 * Whoever creates the call just announces it. Whoever cares, listens. OBSERVER pattern.
 */
export class CallEvents {
  private readonly listeners = new Map<CallEventType, Set<CallListener>>();

  constructor(
    private readonly onError: (error: unknown, event: CallEvent) => void = (error, event) =>
      console.error(`Listener of ${event.type} failed`, error),
  ) {}

  on(type: CallEventType, listener: CallListener): () => void {
    const group = this.listeners.get(type) ?? new Set<CallListener>();
    group.add(listener);
    this.listeners.set(type, group);
    return () => {
      group.delete(listener);
    };
  }

  async publish(event: CallEvent): Promise<void> {
    for (const listener of this.listeners.get(event.type) ?? []) {
      await listener(event);
    }
  }
}
