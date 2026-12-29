import type { Redis } from 'ioredis';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { SimpleCalls } from '../../src/application/simple-calls.js';
import { createApp } from '../../src/http/app.js';
import type { Reports } from '../../src/http/report-routes.js';
import { SUMMARY_KEY, SummaryCache } from '../../src/infra/summary-cache.js';
import { createTestRedis } from '../support/infra.js';

const summary = { total: 3, queued: 1, dialing: 0, answered: 2, failed: 0 };
let redis: Redis;
beforeAll(async () => {
  redis = await createTestRedis();
});
beforeEach(() => redis.flushdb());
afterAll(() => redis?.disconnect());

describe('4.5 SummaryCache (cache-aside)', () => {
  it('vai ao banco uma vez e depois responde pelo Redis | goes to the database once and then answers from Redis', async () => {
    const load = vi.fn(async () => summary);
    const cache = new SummaryCache(redis, load, 30);
    expect(await cache.get()).toEqual(summary);
    expect(await cache.get()).toEqual(summary);
    expect(load).toHaveBeenCalledOnce();
  });

  it('sempre guarda com prazo de validade | always stores with an expiration', async () => {
    await new SummaryCache(redis, async () => summary, 30).get();
    const ttl = await redis.ttl(SUMMARY_KEY);
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(30);
  });

  it('busca de novo depois de invalidar | loads again after being invalidated', async () => {
    const load = vi.fn(async () => summary);
    const cache = new SummaryCache(redis, load, 30);
    await cache.get();
    await cache.invalidate();
    await cache.get();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('responde mesmo com o Redis fora do ar | still answers when Redis is down', async () => {
    const down = async () => Promise.reject(new Error('ECONNREFUSED'));
    const cache = new SummaryCache({ get: down, set: down, del: down } as never, async () => summary, 30);
    expect(await cache.get()).toEqual(summary);
  });

  it('GET /reports/summary mostra o resumo | GET /reports/summary exposes it', async () => {
    const res = await request(createApp({ calls: new SimpleCalls(), reports: { summary: async () => summary } as unknown as Reports })).get(
      '/reports/summary',
    );
    expect(res.status).toBe(200);
    expect(res.body).toEqual(summary);
  });
});
