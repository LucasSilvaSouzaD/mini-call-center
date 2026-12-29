import type { HistoryEntry } from '../history/call-history.js';
import type { Queryable } from './db.js';

/**
 * PRONTO. Grava muitos eventos do histórico com UM INSERT.
 * GIVEN. Stores many history events with ONE INSERT.
 */
export async function saveHistory(db: Queryable, entries: HistoryEntry[]): Promise<void> {
  await db.query(
    `INSERT INTO call_history (call_id, type, at)
     SELECT * FROM unnest($1::uuid[], $2::text[], $3::timestamptz[])`,
    [entries.map((e) => e.callId), entries.map((e) => e.type), entries.map((e) => e.at)],
  );
}
