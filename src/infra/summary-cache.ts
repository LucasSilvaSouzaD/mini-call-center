import type { Redis } from 'ioredis';
import type { StatusSummary } from '../calls-api.js';

export const SUMMARY_KEY = 'reports:summary';

/**
 * TAREFA 4.3: o resumo do painel (quantas na fila, atendidas...) é pedido o tempo todo.
 * Guarde no Redis por alguns segundos.
 *   get         procure no Redis; se não achar, use load() e guarde com 'EX', ttlSeconds.
 *               Se o Redis cair, responda pelo banco: mais lento, mas não quebrado
 *   invalidate  apague a chave
 *
 * TASK 4.3: the dashboard summary (how many queued, answered...) is requested all the
 * time. Keep it in Redis for a few seconds.
 *   get         look in Redis; if it is not there, use load() and store it with 'EX',
 *               ttlSeconds. If Redis is down, answer from the database: slower, not broken
 *   invalidate  delete the key
 */
export class SummaryCache {
  constructor(
    private readonly redis: Pick<Redis, 'get' | 'set' | 'del'>,
    private readonly load: () => Promise<StatusSummary>,
    private readonly ttlSeconds: number,
  ) {}

  async get(): Promise<StatusSummary> {
    throw new Error('TODO 4.3');
  }

  async invalidate(): Promise<void> {
    throw new Error('TODO 4.3');
  }
}
