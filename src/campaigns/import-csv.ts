import type { Readable } from 'node:stream';
import type { NewCall } from '../calls-api.js';
import { PhoneNumber } from '../domain/phone-number.js';

export interface ImportResult {
  imported: number;
  rejected: number;
}

/**
 * Lê uma lista de contatos e entrega em lotes para saveBatch.
 * Reads a list of contacts and hands it to saveBatch in batches.
 */
export async function importCsv(
  source: Readable,
  batchSize: number,
  saveBatch: (batch: NewCall[]) => Promise<void>,
): Promise<ImportResult> {
  const chunks: Buffer[] = [];
  for await (const chunk of source) chunks.push(chunk);
  const lines = Buffer.concat(chunks).toString('utf8').split('\n');

  const calls: NewCall[] = [];
  let rejected = 0;
  for (const line of lines) {
    if (line.trim() === '') continue;
    const [a, b, ...extra] = line.split(',').map((column) => column.trim());
    const from = PhoneNumber.tryParse(a);
    const to = PhoneNumber.tryParse(b);
    if (!from || !to || extra.length > 0) rejected++;
    else calls.push({ from: from.value, to: to.value });
  }

  for (let i = 0; i < calls.length; i += batchSize) {
    await saveBatch(calls.slice(i, i + batchSize));
  }
  return { imported: calls.length, rejected };
}
