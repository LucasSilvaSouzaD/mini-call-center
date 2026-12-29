import type { Redis } from 'ioredis';
import type { StatusSummary } from '../calls-api.js';

export const SUMMARY_KEY = 'reports:summary';

/** Guarda o resumo do painel por alguns segundos. / Keeps the dashboard summary for a few seconds. */
export class SummaryCache {
  constructor(
    private readonly redis: Pick<Redis, 'get' | 'set' | 'del'>,
    private readonly load: () => Promise<StatusSummary>,
    private readonly ttlSeconds: number,
  ) {}

  async get(): Promise<StatusSummary> {
    const cached = await this.redis.get(SUMMARY_KEY);
    if (cached !== null) return JSON.parse(cached) as StatusSummary;

    const fresh = await this.load();
    await this.redis.set(SUMMARY_KEY, JSON.stringify(fresh));
    return fresh;
  }

  async invalidate(): Promise<void> {
    await this.redis.del(SUMMARY_KEY);
  }
}
