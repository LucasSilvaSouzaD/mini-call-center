export type CallEventType = 'call.created' | 'call.answered' | 'call.failed';

export interface CallEvent {
  type: CallEventType;
  callId: string;
}

export type CallListener = (event: CallEvent) => void | Promise<void>;

/**
 * TAREFA 2.4, OBSERVER: "aconteceu algo com a chamada". Quem avisa não sabe quem escuta:
 * a fila, o histórico, o cache e o painel vão se inscrever aqui.
 *   on       inscreve e devolve uma função que cancela a inscrição
 *   publish  chama todos os ouvintes daquele evento e espera todos terminarem; se um
 *            falhar (erro síncrono ou assíncrono), chame onError e siga com os outros
 *
 * TASK 2.4, OBSERVER: "something happened to the call". Whoever publishes does not know
 * who listens: the queue, the history, the cache and the dashboard will subscribe here.
 *   on       subscribes and returns a function that unsubscribes
 *   publish  calls every listener of that event and waits for all of them; if one fails
 *            (sync or async error), call onError and carry on with the others
 */
export class CallEvents {
  constructor(
    private readonly onError: (error: unknown, event: CallEvent) => void = (error, event) =>
      console.error(`Listener of ${event.type} failed`, error),
  ) {}

  on(type: CallEventType, listener: CallListener): () => void {
    throw new Error('TODO 2.4');
  }

  async publish(event: CallEvent): Promise<void> {
    throw new Error('TODO 2.4');
  }
}
