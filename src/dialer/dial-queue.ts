import type { Queue } from 'bullmq';

export const DIAL_QUEUE = 'dial';

/** Só o id: o worker lê os dados atuais no banco. / Only the id: the worker reads fresh data. */
export interface DialJob {
  callId: string;
}

/**
 * TAREFA 4.2: ponha a chamada na fila com queue.add(nome, dados, opções):
 *   - jobId igual ao id da chamada: enfileirar duas vezes cria um job só
 *   - MAX_ATTEMPTS tentativas, com backoff exponencial de `backoffMs`
 *   - removeOnComplete e removeOnFail, para não ficar no Redis para sempre
 *
 * TASK 4.2: put the call in the queue with queue.add(name, data, options):
 *   - jobId equal to the call id: enqueuing twice creates a single job
 *   - MAX_ATTEMPTS attempts, with exponential backoff of `backoffMs`
 *   - removeOnComplete and removeOnFail, so it does not stay in Redis forever
 */
export async function enqueueDial(
  queue: Queue<DialJob>,
  callId: string,
  backoffMs = 1_000,
): Promise<void> {
  throw new Error('TODO 4.2');
}
