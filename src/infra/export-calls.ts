import type { Queryable } from './db.js';

export const CSV_HEADER = 'id,from,to,status,created_at\n';

interface ExportRow {
  id: string;
  from_number: string;
  to_number: string;
  status: string;
  created_at: Date;
}

/** O relatório inteiro em CSV, uma página do banco por vez. / The whole report as CSV, one page at a time. */
export async function* exportCalls(db: Queryable, pageSize: number): AsyncGenerator<string> {
  yield CSV_HEADER;

  for (let offset = 0; ; offset += pageSize) {
    const { rows } = await db.query<ExportRow>(
      `SELECT id, from_number, to_number, status, created_at
         FROM calls
        ORDER BY id
        LIMIT $1 OFFSET $2`,
      [pageSize, offset],
    );
    if (rows.length === 0) return;
    // Nenhuma destas colunas pode ter vírgula ou aspas, então não precisa escapar.
    // None of these columns can contain a comma or a quote, so no escaping is needed.
    yield rows
      .map((r) => `${r.id},${r.from_number},${r.to_number},${r.status},${r.created_at.toISOString()}\n`)
      .join('');
    if (rows.length < pageSize) return;
  }
}
