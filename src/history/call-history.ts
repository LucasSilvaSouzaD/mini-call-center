import type { CallEvent } from '../domain/call-events.js';

/** O evento e a hora em que aconteceu. / The event and the time it happened. */
export type HistoryEntry = CallEvent & { at: string };

/**
 * TAREFA 1.3: o histórico das chamadas. Em um pico chegam centenas de eventos quase
 * juntos; um INSERT para cada um sobrecarrega o banco. Junte os que chegam na mesma
 * volta do event loop e grave todos de uma vez.
 *   add      1. guarde { ...event, at: agora em ISO } em uma lista
 *            2. se ainda não há gravação marcada, marque UMA com setImmediate
 *   flush    1. pegue a lista e troque por uma vazia
 *            2. se havia algo, chame saveBatch; se falhar, chame onError
 *            3. só termine quando TODAS as gravações em andamento terminarem
 *               (o desligamento do sistema depende disso)
 *
 * TASK 1.3: the history of the calls. In a peak, hundreds of events arrive almost
 * together; one INSERT for each would overload the database. Group those that arrive in
 * the same turn of the event loop and store them all at once.
 *   add      1. keep { ...event, at: now in ISO } in a list
 *            2. if no write is scheduled yet, schedule ONE with setImmediate
 *   flush    1. take the list and replace it with an empty one
 *            2. if there was something, call saveBatch; if it fails, call onError
 *            3. only finish when ALL the writes in progress finish
 *               (shutting down the system depends on it)
 */
export class CallHistory {
  constructor(
    private readonly saveBatch: (entries: HistoryEntry[]) => Promise<void>,
    private readonly onError: (error: unknown, entries: HistoryEntry[]) => void = (error, entries) =>
      console.error(`Could not save ${entries.length} history entries`, error),
  ) {}

  add(event: CallEvent): void {
    throw new Error('TODO 1.3');
  }

  async flush(): Promise<void> {
    throw new Error('TODO 1.3');
  }
}
