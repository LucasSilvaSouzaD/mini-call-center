import type { Readable } from 'node:stream';
import type { NewCall } from '../calls-api.js';

export interface ImportResult {
  imported: number;
  rejected: number;
}

/**
 * TAREFA 1.5: importe uma campanha, um CSV com "de,para" por linha e sem cabeçalho. O
 * arquivo pode ter milhões de linhas: nunca guarde tudo na memória.
 *   1. source.setEncoding('utf8') e `for await (const chunk of source)`
 *   2. um pedaço pode acabar no meio de uma linha: guarde o resto para o próximo
 *   3. linha inválida conta em rejected; linha vazia é ignorada
 *   4. a cada `batchSize` chamadas, `await saveBatch(lote)`; no fim, o lote que sobrou
 * O await do passo 4 faz a leitura esperar o banco. Isso é backpressure.
 *
 * TASK 1.5: import a campaign, a CSV with "from,to" per line and no header. The file may
 * have millions of lines: never keep it all in memory.
 *   1. source.setEncoding('utf8') and `for await (const chunk of source)`
 *   2. a chunk may end in the middle of a line: keep the rest for the next one
 *   3. an invalid line counts in rejected; an empty line is ignored
 *   4. every `batchSize` calls, `await saveBatch(batch)`; at the end, the batch left over
 * The await in step 4 makes the reading wait for the database. That is backpressure.
 */
export async function importCsv(
  source: Readable,
  batchSize: number,
  saveBatch: (batch: NewCall[]) => Promise<void>,
): Promise<ImportResult> {
  throw new Error('TODO 1.5');
}
