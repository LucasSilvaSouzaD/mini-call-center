import type { CallEvent } from '../domain/call-events.js';

/** O evento e a hora em que aconteceu. / The event and the time it happened. */
export type HistoryEntry = CallEvent & { at: string };

/**
 * O histórico de tudo o que acontece. `add` não faz ninguém esperar: ele junta os eventos
 * que chegam juntos e grava um lote só.
 * The history of everything that happens. `add` makes nobody wait: it groups the events
 * that arrive together and stores a single batch.
 */
export class CallHistory {
  private entries: HistoryEntry[] = [];
  private scheduled = false;
  private writing: Promise<void> = Promise.resolve();

  constructor(
    private readonly saveBatch: (entries: HistoryEntry[]) => Promise<void>,
    private readonly onError: (error: unknown, entries: HistoryEntry[]) => void = (error, entries) =>
      console.error(`Could not save ${entries.length} history entries`, error),
  ) {}

  add(event: CallEvent): void {
    this.entries.push({ ...event, at: new Date().toISOString() });
    if (this.scheduled) return;
    this.scheduled = true;
    // Grava assim que der, para não atrasar o histórico.
    // Writes as soon as possible, so the history is not late.
    process.nextTick(() => void this.flush());
  }

  async flush(): Promise<void> {
    this.scheduled = false;
    if (this.entries.length > 0) {
      const batch = this.entries;
      this.entries = [];
      const write = this.write(batch);
      this.writing = Promise.all([this.writing, write]).then(() => undefined);
    }
    await this.writing;
  }

  private async write(batch: HistoryEntry[]): Promise<void> {
    try {
      await this.saveBatch(batch);
    } catch (error) {
      this.onError(error, batch);
    }
  }
}
