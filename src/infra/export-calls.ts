import type { Queryable } from './db.js';

export const CSV_HEADER = 'id,from,to,status,created_at\n';

/**
 * TAREFA 3.6: o relatório grande. Exporte todas as chamadas em CSV sem carregar a tabela
 * na memória.
 *   1. yield CSV_HEADER e depois um texto por página, com até `pageSize` chamadas
 *   2. cada página começa DEPOIS do último id da anterior:
 *        WHERE id > $1 ORDER BY id LIMIT $2
 *   3. sem OFFSET: ele lê e joga fora tudo o que pula, e cada página fica mais lenta
 *   4. created_at em ISO (toISOString)
 * `async function*` é um generator: só busca a próxima página quando alguém pede.
 *
 * TASK 3.6: the big report. Export every call as CSV without loading the table in memory.
 *   1. yield CSV_HEADER and then one text per page, with up to `pageSize` calls
 *   2. each page starts AFTER the last id of the page before
 *   3. no OFFSET: it reads and discards everything it skips, so each page is slower
 *   4. created_at in ISO (toISOString)
 * `async function*` is a generator: it only fetches the next page when asked.
 */
export async function* exportCalls(db: Queryable, pageSize: number): AsyncGenerator<string> {
  throw new Error('TODO 3.6');
}
